"""Local, millimetre model-space probes for reviewer-selected course drawing features."""
from collections import defaultdict
import math
import re

EPS = 0.002  # CAD coordinate coincidence, never a fit or manufacturing tolerance


def finite(seq, count):
    if len(seq) != count or not all(type(v) in (int, float) and math.isfinite(v) for v in seq):
        raise ValueError(f"expected {count} finite coordinates")
    return seq


def rectangle(bounds):
    a, b, c, d = finite(bounds, 4)
    if a >= c or b >= d:
        raise ValueError("expected lower left then upper right")
    return a, b, c, d


def inside(x, y, rect):
    a, b, c, d = rect
    return a <= x <= c and b <= y <= d


def segment(e):
    a, b = e.dxf.start, e.dxf.end
    return a.x, a.y, b.x, b.y


def axis_lines(lines, vertical):
    for e in lines:
        x, y, u, v = segment(e)
        if not vertical:
            x, y, u, v = y, x, v, u
        if abs(x-u) <= EPS and abs(v-y) > EPS:
            yield x, min(y, v), max(y, v), e.dxf.handle


def axial(msp, profile, check_chain, report):
    # This profile selects one projection. Never union dimensions from a removed section.
    rect = rectangle(profile["projection"])
    edges, controlled = [], []
    for e in msp.query("DIMENSION"):
        if e.dimtype not in (0, 1):
            continue
        a, b = e.dxf.defpoint2, e.dxf.defpoint3
        if not all(inside(pt.x, pt.y, rect) for pt in (a,b)):
            continue
        if abs(a.x-b.x) < EPS or abs(abs(a.x-b.x)-e.get_measurement()) > EPS:
            continue
        label = "".join(t.dxf.text for t in e.virtual_entities() if t.dxftype() in ("TEXT","MTEXT")).strip()
        ref = label.startswith("(") and label.endswith(")")
        value = float(e.get_measurement())
        if not re.fullmatch(r"\d+(?:\.\d+)?",label.strip("()")) or abs(float(label.strip("()"))-value)>EPS:
            report["issues"].append(["AXIAL_LABEL_REVIEW",e.dxf.handle,label])
        u, v = sorted((round(a.x,5),round(b.x,5)))
        edges.append(dict(start=str(u), end=str(v), value=value, reference=ref, handle=e.dxf.handle))
        if not ref:
            controlled.append((u,v))
    edges.sort(key=lambda item:item["reference"])
    report["axial"] = edges
    if not edges:
        report["issues"].append(["AXIAL_NOT_READ"])
    for result in check_chain(edges):
        report["issues"].append([result["code"],result["message"]])
    for name, coords in profile["direct"].items():
        a, b = sorted(finite(coords, 2))
        if not any(abs(u-a)<EPS and abs(v-b)<EPS for u,v in controlled):
            report["issues"].append(["DIRECT_DIM",name,a,b])


def check_projection(msp, spec):
    """Front bearing circles vs plan axes and a side axis, for aligned views only."""
    xs = finite(spec["x"], 3)
    y, lo, hi, left, right = finite([spec["y"], *spec["plan_y"], *spec["side_x"]], 5)
    if not (xs[0] < xs[1] < xs[2] < left < right and lo < hi < y):
        raise ValueError("expected front above plan and side on the right")
    layers = spec["center_layers"]
    if not isinstance(layers,list) or not layers or not all(isinstance(s,str) and s for s in layers):
        raise ValueError("name actual centerline layers")
    def visible(e):
        layer = msp.doc.layers.get(e.dxf.layer)
        return not (layer.is_off() or layer.is_frozen() or e.dxf.get("invisible",0)) and layer.dxf.plot
    lines = [e for e in msp.query("LINE") if e.dxf.layer in layers and visible(e)]
    circles = [e for e in msp.query("CIRCLE") if visible(e)]
    front, plan, issues = [], [], []
    for i,x in enumerate(xs,1):
        found = [e for e in circles if math.hypot(e.dxf.center.x-x, e.dxf.center.y-y) <= EPS]
        front.append([e.dxf.handle for e in found])
        if len({round(c.dxf.radius,5) for c in found}) < 2:
            issues.append(["CHECK_FRONT_AXIS", i])
        plan.append([h for v,a,b,h in axis_lines(lines,True)
                     if abs(x-v) <= EPS and a <= lo+EPS and b >= hi-EPS])
        if not plan[-1]:
            issues.append(["CHECK_PLAN_AXIS", i])
    side = [h for v,a,b,h in axis_lines(lines,False)
            if abs(y-v) <= EPS and a <= left+EPS and b >= right-EPS]
    if not side:
        issues.append(["CHECK_SIDE_AXIS"])
    return dict(front=front, plan=plan, side=side, issues=issues)


def review(role, msp, profile, check_chain):
    result = {"role":role, "issues":[], "probes":{}}
    issues = result["issues"]
    if not profile:
        issues.append(["FEATURE_SCOPE_MISSING",role])
        return result
    def visible(e):
        layer = msp.doc.layers.get(e.dxf.layer)
        return not (layer.is_off() or layer.is_frozen() or e.dxf.get("invisible",0)) and layer.dxf.plot
    lines = [e for e in msp.query("LINE") if visible(e)]
    vertical = list(axis_lines(lines,True))
    horizontal = list(axis_lines(lines,False))
    unknown=set(profile)-{"axial","hatch_layers","sections","edges","keys","unique","exact_edges","full_circles","centered"}
    if unknown:
        raise ValueError(f"unknown feature fields: {sorted(unknown)}")
    required = {"assembly": ("keys", "sections"), "shaft": ("axial",), "gear": ("edges", "sections")}
    for field in required[role]:
        if not profile.get(field):
            issues.append(["FEATURE_SCOPE_MISSING", role, field])
    names = [item["name"] for item in profile.get("unique", [])]
    for field in ("sections", "keys", "edges", "exact_edges", "full_circles", "centered"):
        names.extend(profile.get(field, {}))
    if len(names) != len(set(names)):
        raise ValueError("duplicate probe name in a sheet")
    labels = defaultdict(list)
    for e in msp.query("TEXT MTEXT"):
        if visible(e):
            labels["".join(e.plain_text().split()).replace("x","×")].append(e)
    for name, rule in profile.get("full_circles",{}).items():
        x,y,r = finite(rule,3)
        if r <= 0:
            raise ValueError("expected positive radius")
        ids = [e.dxf.handle for e in msp.query("CIRCLE") if visible(e) and
               math.hypot(e.dxf.center.x-x,e.dxf.center.y-y) <= EPS and abs(e.dxf.radius-r)<=EPS]
        result["probes"][name] = ids
        if len(ids)!=1:
            issues.append(["CHECK_END_CIRCLE",name,len(ids)])
    for name, rule in profile.get("exact_edges",{}).items():
        x,y,u,v = finite(rule["ends"],4)
        if math.hypot(x-u,y-v)<=EPS:
            raise ValueError("expected a nonzero edge")
        ids = []
        for e in lines:
            if "layer" in rule and e.dxf.layer!=rule["layer"]:
                continue
            a,b,c,d = segment(e)
            if min(max(abs(a-x),abs(b-y),abs(c-u),abs(d-v)),
                   max(abs(a-u),abs(b-v),abs(c-x),abs(d-y))) <= EPS:
                ids.append(e.dxf.handle)
        result["probes"][name] = ids
        if len(ids)!=1:
            issues.append(["CHECK_EXACT_EDGE",name,len(ids)])
    for name, rule in profile.get("centered",{}).items():
        note = "".join(rule["note"].split())
        dims = rule["dimensions"]
        if not note or len(set(dims))<2:
            raise ValueError("require a centering note and distinct axial dimensions")
        centers = []
        for tag in dims:
            entity = msp.doc.entitydb.get(tag)
            if entity is None or entity.dxftype()!="DIMENSION" or entity.dimtype not in (0,1) or entity.dxf.owner!=msp.layout_key or not visible(entity):
                raise ValueError(f"check centering dimension handle {tag}")
            a,b = entity.dxf.defpoint2.x,entity.dxf.defpoint3.x
            if abs(a-b)<=EPS or abs(abs(a-b)-entity.get_measurement())>EPS:
                raise ValueError("expected horizontal widths in one axial section")
            centers.append((a+b)/2)
        texts = [e.dxf.handle for label,group in labels.items() if note in label for e in group]
        result["probes"][name] = {"center_x":centers,"note":texts}
        if max(centers)-min(centers)>EPS or not texts:
            issues.append(["CHECK_CENTERING",name])
    if "axial" in profile:
        axial(msp,profile["axial"],check_chain,result)
    for item in profile.get("unique",[]):
        boxes = [rectangle(b) for b in item["regions"]]
        hits = [e.dxf.handle for e in labels[item["label"]] if any(
            inside(e.dxf.insert.x,e.dxf.insert.y,box) for box in boxes)]
        result["probes"][item["name"]] = hits
        if len(hits)!=1:
            issues.append(["DIM_OCCURRENCES",item["name"],len(hits)])
    layers = set(profile.get("hatch_layers",[]))
    for name, rule in profile.get("sections",{}).items():
        if not layers or rule["want"] not in ("cut","clear"):
            raise ValueError("declare LINE hatch layers and cut or clear")
        rect = rectangle(rule["region"])
        ids = []
        for e in lines:
            if e.dxf.layer not in layers:
                continue
            x,y,u,v = segment(e)
            if abs(x-u) > EPS and abs(y-v) > EPS and inside((x+u)/2,(y+v)/2,rect):
                ids.append(e.dxf.handle)
        result["probes"][name] = ids
        if rule["want"]=="cut" and len(ids)<2:
            issues.append(["SECTION_NOT_SEEN",name,len(ids)])
        if rule["want"]=="clear" and ids:
            issues.append(["CHECK_UNWANTED_HATCH",name,len(ids)])
    for name, key in profile.get("keys",{}).items():
        lo, hi = sorted(finite(key["ends"],2))
        center, scale = finite([key["around"],key["model_per_unit"]],2)
        width,height,length = finite(key["size"],3)
        if min(scale,width,height,length,hi-lo)<=0:
            raise ValueError("invalid key geometry")
        # Identify the two long lines by axial endpoints. A width measured on an end
        # view is NOT the key height. Ambiguous outlines require manual inspection.
        rows = [(x,tag) for x,a,b,tag in vertical if abs(a-lo)<EPS and abs(b-hi)<EPS
                and abs(x-center) <= height/scale+EPS]
        expected = "×".join(f"{n:g}" for n in [width,height,length])
        result["probes"][name] = {"sides":rows,"spec":expected}
        if not labels[expected]:
            issues.append(["BOM_KEY_SPEC",name,expected])
        coords = sorted(set(x for x,_ in rows))
        if len(coords)!=2:
            issues.append(["KEY_OUTLINE",name,len(coords)])
            continue
        x1,x2=coords
        for level in (lo,hi):
            if not any(abs(y-level)<EPS and abs(u-x1)<EPS and abs(v-x2)<EPS for y,u,v,_ in horizontal):
                issues.append(["KEY_END",name,level])
        drawn=round((x2-x1)*scale,5)
        result["probes"][name]["height"]=drawn
        if abs(drawn-height)>EPS or abs((hi-lo)*scale-length)>EPS:
            issues.append(["KEY_GEOMETRY",name,drawn,height])
    for name, rule in profile.get("edges",{}).items():
        x,y,u,v=finite(rule,4)
        if abs(x-u)<EPS:
            pos,a,b,pool=x,min(y,v),max(y,v),vertical
        elif abs(y-v)<EPS:
            pos,a,b,pool=y,min(x,u),max(x,u),horizontal
        else:
            raise ValueError("edge probes require an axial or radial LINE")
        if b-a<=EPS:
            raise ValueError("zero-length edge")
        hits=[tag for s,start,end,tag in pool if abs(s-pos)<EPS and start<=a+EPS and end>=b-EPS]
        result["probes"][name]=hits
        if not hits:
            issues.append(["EDGE_COVERAGE",name])
    return result

