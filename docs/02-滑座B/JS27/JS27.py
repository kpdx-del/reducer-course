"""JS-T-B-Study only. Select existing geometry for inspection in Fusion's Design workspace."""
import json
import math
from pathlib import Path
class Mismatch(ValueError):
    pass

def require(test,message):
    if not test:raise Mismatch(message)

def items(xs):
    return [xs.item(i)for i in range(xs.count)]

def xyz(p):
    return [a*10 for a in (p.x,p.y,p.z)]

def fits(seq,ref,tol):
    return len(seq)==len(ref) and all(math.isfinite(x)and abs(x-y)<tol for x,y in zip(seq,ref))

def match(rows,parts):
    require(len(rows)==len(parts)==8,'本工具只识别 JS-T-B-Study 的八实体版本。请先退出建模命令并确认文件。')
    groups={}
    for obj,xyz6,mm3 in rows:
        ids=[k for k,val in parts.items()if fits(xyz6,val['box'],0.01) and math.isfinite(mm3) and abs(mm3/val['volume']-1.)<1e-4]
        require(len(ids)==1,'无法同时按位置和体积识别此实体。请检查单位、版本和是否做了合并。')
        name=ids[0]
        require(name not in groups,'检测到重复实体 '+name)
        groups[name]=obj
    return groups

def identify(design,accuracy,ref):
    root=design.rootComponent
    solidlist=items(root.bRepBodies)
    for occ in items(root.allOccurrences):solidlist.extend(items(occ.bRepBodies))
    rows=[]
    for b in solidlist:
        require(b.isValid and b.isSolid,'需要八个有效实体。')
        box=b.preciseBoundingBox
        props=b.getPhysicalProperties(accuracy)
        require(box and props,'无法读取精确边界或体积。')
        rows.append((b,xyz(box.minPoint)+xyz(box.maxPoint),1000*props.volume))
    return match(rows,ref['parts'])

def locate(objects,ref):
    found={}
    for owner,body in objects.items():
        if not owner.startswith('K'):continue
        for face in items(body.faces):
            for name,q in ref['faces'].items():
                if owner!=q['owner'] or abs(face.area*100-q['area'])>.001:continue
                if not fits(xyz(face.centroid),q['point'],.001):continue
                ok,v=face.evaluator.getNormalAtPoint(face.pointOnFace)
                require(ok and v.z*q['sign']>.99999,name+' 的面法向不一致。')
                require(name not in found,'出现重复面 '+name)
                found[name]=face
    missing=sorted(set(ref['faces'])-set(found))
    require(not missing,'缺少独立选面 '+', '.join(missing)+'。请确认导入没有合并共面分界。')
    return found

def options(objects,faces):
    choices={name:[obj] for name,obj in faces.items()}
    for n in ['P1','P2','P3','P4']:
        choices[n]=[faces[n+'L'],faces[n+'R']]
    choices['BASE']=[faces['BASE1'],faces['BASE2']]
    for letter in 'KOS':
        choices[letter]=[v for k,v in sorted(objects.items()) if k.startswith(letter)]
    return choices

def run(context):
    import adsk.core as C
    import adsk.fusion as F
    app=C.Application.get()
    ui=app.userInterface
    title='JS27 · 滑座 B 选面定位'
    try:
        design=F.Design.cast(app.activeProduct)
        require(design,'请在设计工作空间打开 JS-T-B-Study.step。')
        ref=json.loads(Path(__file__).with_name('expected.json').read_text('utf8'))
        bodies=identify(design,F.CalculationAccuracy.VeryHighCalculationAccuracy,ref)
        faces=locate(bodies,ref)
        mapping=options(bodies,faces)
        prompt=('已识别 8 个实体和 10 个选面。输入目标后仅替换当前高亮。按取消保留原选择。\n\n'
                'P1、P2、P3、P4  每次选择一对小面，也可单选 P1L 等\n'
                'BASE  两个固定面，可单选 BASE1 或 BASE2\n'
                'K  三个保留体      O  四个障碍体      S  起始体\n\n'
                '先显示要检查的实体。小面被挡时，可先取消并隐藏 O 和 S。\n'
                '本工具不创建载荷、约束或云任务。')
        target,cancelled=ui.inputBox(prompt,title,'P1')
        if cancelled:return
        key=target.strip().upper()
        require(key in mapping,'未识别该名称，原选择已保留。')
        active=ui.activeSelections
        chosen=mapping[key]
        require(all(x and x.isValid for x in chosen),'几何引用已无效。')
        prior=[s.entity for s in items(active)]
        active.clear()
        try:
            for item in chosen:
                require(active.add(item),'选择未被 Fusion 接受，请检查实体可见性与选择过滤器。')
            require(active.count==len(chosen),'高亮数量与目标数量不一致。')
        except (RuntimeError,Mismatch):
            active.clear()
            for obj in prior:
                if obj and obj.isValid:active.add(obj)
            raise
    except (Mismatch,RuntimeError,OSError,KeyError,TypeError,ValueError,AttributeError) as err:
        ui.messageBox(str(err),title)
