"""Read back three landscape course sheets. Requires trusted Chimo + ezdxf."""
import argparse
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import re
import sys

import ezdxf

ROLES = ("assembly", "shaft", "gear")
PAPER = {"A1": (841, 594, 10), "A3": (420, 297, 5)}


def number(x):
    if type(x) not in (float, int) or not math.isfinite(x) or x <= 0:
        raise ValueError(f"expected positive finite number, got {x!r}")
    return x


def pairs(items):
    obj = {}
    for k, v in items:
        if k in obj:
            raise ValueError(f"duplicate field: {k}")
        obj[k] = v
    return obj


def check_sheet(path, spec, audit):
    doc = ezdxf.readfile(path)
    m = doc.modelspace()
    k = number(spec["units_per_paper_mm"])
    w, h, pad = PAPER[spec["paper"]]
    issues, lines, labels, short = [], [], [], []
    from drawing_checks import annotation_data
    from drawing_layout import layout_data
    marks = {name: [] for name in ("frame", "datum", "roughness")}
    weights = []
    for e in m:
        d = e.dxf
        layer = doc.layers.get(d.layer)
        if d.get("invisible", 0) or layer.is_off() or layer.is_frozen() or not layer.dxf.plot:
            continue
        if e.dxftype() == "HATCH" and len(e.paths) > 1:
            # A valid inner loop can be suppressed by OUTER or IGNORE.
            # Check which paths the renderer uses. A skipped path merits review.
            used = {id(loop) for loop in e.paths.rendering_paths(d.hatch_style)}
            skipped = [i for i, loop in enumerate(e.paths, 1) if id(loop) not in used]
            if skipped:
                issues.append(["HATCH_SKIPPED_BOUNDARY", d.handle, d.hatch_style, skipped])
        if e.dxftype() in {"LINE", "LWPOLYLINE"} or (e.dxftype()=="POLYLINE" and e.is_2d_polyline):
            for seg in ([e] if e.dxftype()=="LINE" else e.virtual_entities()):
                if seg.dxftype() != "LINE":
                    continue  # never count an arc chord as a straight frame edge
                a, b = sorted((round(v.x/k, 4), round(v.y/k, 4)) for v in (seg.dxf.start, seg.dxf.end))
                lines.append((d.layer, *a, *b))
                weights.append(layer.dxf.lineweight if d.lineweight == -1 else d.lineweight)
        meta, group = annotation_data(e), layout_data(e)
        if not isinstance(meta, dict) or not isinstance(group, dict):
            raise ValueError(f"bad annotation data at {d.handle}")
        if meta.get("kind") in ("datum","frame"):
            marks[meta["kind"]].append(d.handle)
        if group.get("role") == "roughness":
            marks["roughness"].append(d.handle)
            for handle in group.get("members", []):
                member = doc.entitydb.get(handle)
                if member is None or not member.is_alive:
                    issues.append(["SYMBOL_MEMBER_MISSING", d.handle, handle])
                elif member.dxftype()=="TEXT" and 90.01 < member.dxf.rotation % 360 < 270.01:
                    issues.append(["CHECK_RA_DIRECTION", handle, member.dxf.rotation])
        if e.dxftype() in {"TEXT", "MTEXT"}:
            text = e.plain_text()
            labels.append(text)
            height = d.height if e.dxftype() == "TEXT" else d.char_height
            if re.search(r"[\u3400-\u9fff]", text) and height/k < 3.5 - 1e-6:
                short.append(d.handle)

    def covers(x, y, X, Y, min_weight=None):
        # One visible straight segment per edge. Unit of DXF lineweight is 0.01 mm.
        for weight, (_, a, b, c, d) in zip(weights, lines):
            if min_weight is not None and weight < min_weight:
                continue
            if x == X and abs(a-x) < .05 and abs(c-x) < .05 and b <= y+.05 and d >= Y-.05:
                return True
            if y == Y and abs(b-y) < .05 and abs(d-y) < .05 and a <= x+.05 and c >= X-.05:
                return True
        return False

    for tag, segments in [
        ("FRAME", [(25,pad,w-pad,pad), (25,h-pad,w-pad,h-pad),
                   (25,pad,25,h-pad), (w-pad,pad,w-pad,h-pad)]),
        ("MIDMARK", [(.5,h/2,30,h/2), (w-pad-5,h/2,w-.5,h/2),
                     (w/2,.5,w/2,pad+5), (w/2,h-pad-5,w/2,h-.5)]),
    ]:
        for i, edge in enumerate(segments):
            if not covers(*edge):
                issues.append([tag, i])
            elif tag == "MIDMARK" and not covers(*edge, min_weight=50):
                issues.append(["CHECK_MIDMARK_PEN", i])
    if "title" in spec:
        left, top = map(number, spec["title"])
        if not covers(left,pad,left,top) or not covers(left,top,w-pad,top):
            issues.append(["TITLE"])
        if "table_top" in spec:
            high = number(spec["table_top"])
            if high <= top or not covers(left,top,left,high) or not covers(left,high,w-pad,high):
                issues.append(["TABLE_ALIGNMENT"])
    if short:
        issues.append(["CJK_HEIGHT", len(short)])
    repeat = sum(n-1 for n in Counter(lines).values())
    if repeat:
        issues.append(["REPEATED_LINE", repeat])
    dims = {e.dxf.handle: e for e in m.query("DIMENSION")}
    if not dims:
        issues.append(["NO_NATIVE_DIM"])
    if spec.get("paper") == "A3":
        for kind, handles in marks.items():
            if not handles:
                issues.append(["CHECK_SYMBOL", kind])
        # This is a prompt to check the inspection method, not a standard or a pass.
        clean = ["".join(label.split()) for label in labels]
        if any(re.search(r"(?:理论公法线|公法线(?:基值|基本值|理论值))", t) for t in clean):
            issues.append(["VERIFY_SPAN_LIMITS"])
    overrides = [e.dxf.handle for e in dims.values() if "<>" not in (e.dxf.text or "<>")]
    if overrides:
        issues.append(["CHECK_DIM_TEXT", overrides])
    readings = {}
    for name, entry in spec.get("measure", {}).items():
        handle, target = entry
        e = dims.get(handle)
        if e is None or e.dimtype not in (0, 1):
            issues.append(["MISSING_LINEAR_DIM", name, handle])
            continue
        actual = float(e.get_measurement())
        readings[name] = actual
        if not math.isclose(actual, number(target), rel_tol=0, abs_tol=.00001):
            issues.append(["DIM_VALUE", name, actual, target])
        if "<>" not in (e.dxf.text or "<>"):
            issues.append(["DIM_OVERRIDE", name])
    result = audit(m)
    integrity = doc.audit()
    if integrity.has_errors or integrity.fixes:
        issues.append(["DXF_AUDIT", len(integrity.errors), len(integrity.fixes)])
    return dict(file=path.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                dimensions=len(dims), readings=readings, issues=issues, symbol_handles=marks,
                small_text_handles=short, chimo=result), labels


def review(manifest, audit):
    cfg = json.loads(manifest.read_text(encoding="utf-8-sig"), object_pairs_hook=pairs)
    if set(cfg["sheets"]) != set(ROLES):
        raise ValueError("expected assembly, shaft and gear")
    from drawing_checks import check_dimension_chain
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from review_features import review as probe, check_projection
    docs, captions, issues = {}, {}, []
    for role, spec in cfg["sheets"].items():
        path = (manifest.parent / spec["file"]).resolve()
        if not path.is_relative_to(manifest.parent) or path.suffix.lower() != ".dxf":
            raise ValueError("DXF outside project or wrong extension")
        docs[role], captions[role] = check_sheet(path, spec, audit)
        model = ezdxf.readfile(path).modelspace()
        if role == "assembly":
            if "projection" in spec:
                projection = check_projection(model, spec["projection"])
                docs[role]["projection"] = projection
                docs[role]["issues"].extend(projection["issues"])
            else:
                docs[role]["issues"].append(["CHECK_PROJECTION"])
        features = probe(role, model, spec.get("features"), check_dimension_chain)
        docs[role]["features"] = features
        docs[role]["issues"].extend(features["issues"])
    if len({v["sha256"] for v in docs.values()}) != 3:
        issues.append(["DUPLICATE_SHEET"])
    for field, unit in (("F","N"), ("v","m/s"), ("D","mm")):
        target = number(cfg["given"][field])
        pattern = rf"(?<![A-Za-z]){field}\s*[=＝]\s*([+-]?\d+(?:[.]\d+)?)\s*{unit}(?![a-zA-Z])"
        values = [float(s) for t in captions["assembly"] for s in re.findall(pattern, t)]
        if not values or any(not math.isclose(t, target, abs_tol=1e-8, rel_tol=0) for t in values):
            issues.append(["GIVEN", field, target, values])
    s, g = (docs[r]["readings"] for r in ("shaft", "gear"))
    for item in ("bore", "slot"):
        if item not in s or item not in g or abs(s[item]-g[item]) > .00001:
            issues.append(["PAIR", item])
    key = cfg["key"]
    b, height = number(key["width"]), number(key["height"])
    for part in (s,g):
        if abs(part.get("slot", 0)-b) > .00001:
            issues.append(["KEY_WIDTH", b, part.get("slot")])
    item = key.get("assembly_item")
    if item:
        key_feature = cfg["sheets"]["assembly"].get("features",{}).get("keys",{}).get(item)
        if not key_feature or list(key_feature["size"][:2]) != [b, height]:
            issues.append(["KEY_SPEC_MISMATCH", item])
        sample = docs["assembly"]["features"]["probes"].get(item)
        drawn = sample.get("height") if isinstance(sample,dict) else None
        if drawn is None:
            issues.append(["CHECK_ASSEMBLY_KEY",item])
        elif abs(drawn-height) > .002:
            issues.append(["KEY_HEIGHT",drawn,height])
        if "drawn_height" in key and drawn is not None and abs(number(key["drawn_height"])-drawn) > .002:
            issues.append(["STALE_KEY_INPUT",item])
    else:
        issues.append(["CHECK_ASSEMBLY_KEY"])
        if "drawn_height" in key and abs(number(key["drawn_height"])-height) > .00001:
            issues.append(["KEY_HEIGHT", key["drawn_height"], height])
    gap = None
    if all("opposite" in p and "bore" in p for p in (s,g)):
        ts, th = s["bore"]-s["opposite"], g["opposite"]-g["bore"]
        gap = round(ts+th-height, 6)
        if min(ts,th,gap) <= 0:
            issues.append(["KEY_DEPTH", ts, th, gap])
    else:
        issues.append(["MISSING_OPPOSITE"])
    return {"status":"review", "nominal_gap_mm":gap, "issues":issues, "sheets":docs,
            "limits":"Selected regions only. Review fits, section boundaries, sight direction, PDF, BOM associations and course requirements manually."}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    for name in ("chimo", "manifest", "out"):
        ap.add_argument("--"+name, required=True, type=Path)
    args = ap.parse_args()
    scripts = args.chimo.resolve() / "scripts"
    if not (scripts/"drawing_checks.py").is_file():
        ap.error("select the trusted cad-coder root")
    sys.path.insert(0, str(scripts))
    from drawing_checks import audit_drawing
    report = review(args.manifest.resolve(), audit_drawing)
    with args.out.open("x", encoding="utf-8") as fp:
        json.dump(report, fp, indent=2, ensure_ascii=False)
    print("review", len(report["issues"]), {k:(len(v["issues"]),len(v["chimo"])) for k,v in report["sheets"].items()})
    return 1 if report["issues"] or any(v["issues"] or v["chimo"] for v in report["sheets"].values()) else 0


if __name__ == "__main__":
    raise SystemExit(main())

