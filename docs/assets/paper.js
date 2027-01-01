'use strict';
const sheets={
'A-00':{previous:'R21',remark:'件 11、12 与对应轮毂端面和轴肩的名义位置重合，仍需核实能否压紧轮毂。',areas:[
 ['合箱螺栓与端盖','检查螺母轮廓、紧固件投影和箱盖的剖开范围。',[345,111,480,193],'nutMain'],
 ['输出端与闷盖','输入密封段已统一为 Φ25。低速盖按 Φ114 孔圈复核，输出键高出轴面 3.5 mm。',[207,436,357,556],'outlet'],
 ['两级齿轮啮合','补被遮齿顶虚线，保留原齿顶和齿根的位置。',[63,338,373,472],'mesh']]},
'A-01':{previous:'R25',remark:'沿用原课设的试选值。齿部精度、热处理、轴肩圆角和倒角仍需确认。',areas:[
 ['轴径和基准','⌀36 k6 在外列，⌀30 k6 在内列。合入原图的上下偏差和基准。',[154,39,415,236],'key'],
 ['A-A 剖切与断面','纠正断面中心相对槽心左偏 33 mm，剖切标记上下对齐。',[263,62,487,508],'section'],
 ['几何公差与粗糙度','恢复 7 个几何公差框、3 个基准和 12 处粗糙度标记。',[337,11,745,278],'geo']]},
'A-02':{previous:'R21',remark:'键 10 × 8 × 30。轮毂宽 38 与轴段同长，夹紧条件还需结合件 11 核定。',areas:[
 ['键槽和孔径','孔径 ⌀36 H7，槽宽 10 JS9。槽宽尺寸线与对称度框共线。',[498,9,753,349],'bore'],
 ['齿顶跳动引线','引线接至公差框侧边中点，移除重复的节线。',[50,17,399,328],'geo'],
 ['槽底尺寸偏差','将 39.3 的偏差组外移，给端视图留出读数位置。',[512,146,752,270],'end']]},
'B-00':{previous:'九图修订版',remark:'输入键凸出 2.5，输出键凸出 4。低速端盖按 Φ130 孔圈投影。件 16 轴向退让 1，径向单边 0.5。',areas:[
 ['件 12 引线','改变引线走向，绕开螺母和螺钉，落点位于高速轴闷盖内。',[35,55,162,181],'nutMain'],
 ['纵剖与合箱孔','小齿轮轴按纵剖表达，拆盖面保留 10 处合箱孔。',[34,245,377,493],'plan'],
 ['油口与细部','区分旋入和外露螺纹，调整局部剖边界和标题。',[493,123,644,237],'oil']]},
'B-01':{previous:'R25',remark:'沿用键 14 × 9 × 40。槽宽公差和几何公差仍待核定，未套用 A 组数值。',areas:[
 ['装轮段 ⌀45 k6','按原注补上偏差 +0.018、下偏差 +0.002。保留轴径分列。',[140,23,426,244],'key'],
 ['键槽断面','槽宽 14，槽底至对边 39.5。补注两侧面粗糙度。',[274,326,486,502],'section'],
 ['齿轮与轴肩','按原注添加粗糙度，保留轴段长 48 和齿宽 62。',[349,53,717,313],'shaftGear']]},
'B-02':{previous:'九图修订版',remark:'轮毂宽 46。键槽宽度公差、相对孔轴线的跳动和热处理仍需核定。',areas:[
 ['轮孔与基准','⌀45 H7 标出上偏差 +0.025、下偏差 0，基准指向轮孔。',[477,117,724,351],'bore'],
 ['孔口键槽','纵向尺寸 48.8 保留一位小数，两槽侧共用 Ra 3.2。',[459,14,752,234],'end'],
 ['轮缘剖面','恢复 0.50 / 0.25 mm 粗细笔宽，区分轮廓和剖面线。',[49,11,343,347],'axial']]},
'C-00':{previous:'R21',remark:'件 19 键长 100，距油封 4，距倒角 4.5。件 29、30 的名义退让均为零。',areas:[
 ['件 19 与油封','俯剖和侧视均为 100 mm，键槽随键定位。轴伸和油封位置不变。',[195,247,321,374],'outlet'],
 ['输出端侧视','键顶高出轴面 4，靠箱端 4 用虚线表示。低速盖孔圈 Φ144，按毂径 Φ95 试配，径向净距 16.9。',[395,98,483,190],'side'],
 ['闷盖和堵头','删除闷盖镜像粗缝，续通轴线，区分孔壁与栓杆。',[29,297,392,491],'plan']]},
'C-01':{previous:'R25',remark:'键 14 × 9 × 46 沿用试选，规格、槽宽公差和两侧止挡需一并复核。',areas:[
 ['装轮段 ⌀50 k6','外列 ⌀50、内列 ⌀45。补回装轮段上下偏差和粗糙度。',[71,16,425,243],'key'],
 ['A-A 键槽断面','槽宽 14，槽底至对边 44.5。补注两侧面粗糙度。',[277,327,486,500],'section'],
 ['轴向尺寸链','全长 272，装轮段 55，轮毂 54。核对轴肩与隔套的关系。',[115,192,705,336],'chain']]},
'C-02':{previous:'九图修订版',remark:'轮毂宽 54。槽宽及几何公差、齿部精度与热处理仍需设计确认。',areas:[
 ['轮孔 ⌀50 H7','补原技术要求中已有的孔轴线基准和上下偏差。',[471,120,755,351],'bore'],
 ['槽底至孔对边','保留 53.8 的小数，按 ⌀82 轮毂位置调整双引线。',[465,12,766,243],'end'],
 ['轮缘与腹板','核对轮缘、腹板剖面和 0.50 / 0.25 mm 粗细线。',[51,10,343,344],'axial']]}
};
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const box=$('#frame'),pic=$('#now'),old=$('#then');
let sheet='',g='',r=0,z=1,cx=400,cy=282,choice=-1,version='new',serial=0;
const bound=(x,m,M)=>Math.max(m,Math.min(x,M));
const height=()=>800*(r?297/420:594/841);
const unit=()=>Math.min((box.clientWidth-20)/800,(box.clientHeight-19)/height());
function render(){
 const w=box.clientWidth,h=box.clientHeight,k=unit()*z,y=height();
 if(!(w&&h&&k))return;
 const mx=Math.min(w*.32/k,400),my=Math.min(h*.32/k,y/2);
 cx=z===1?400:bound(cx,mx,800-mx);cy=z===1?y/2:bound(cy,my,y-my);
 for(const im of [pic,old]){
   im.style.width=800*k+'px';im.style.height=y*k+'px';im.style.left=w/2-cx*k+'px';im.style.top=h/2-cy*k+'px';
 }
 $('#ratio').textContent=Math.round(z*100)+'%';
 $('#less').disabled=z<=1.0001;$('#more').disabled=z>=20;
 $('#wide').textContent=$('#viewer').classList.contains('wide')?'退出放大':'放大窗口';
 $$('#picks button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===choice)));
 $('#groupZip').href='R27-'+g+'.zip';$('#groupZip').textContent=g+' 组图纸包 ↓';
}
function zoom(change,at=[box.clientWidth/2,box.clientHeight/2]){
 const m=bound(z*change,1,20),s=(1/z-1/m)/unit();
 cx+=(at[0]-box.clientWidth/2)*s;cy+=(at[1]-box.clientHeight/2)*s;z=m;choice=-1;render();
}
function focusArea(i){
 choice=i;
 if(i<0){z=1;cx=400;cy=height()/2}
 else{
  const [a,b,c,d]=sheets[sheet].areas[i][2];
  cx=(a+c)/2;cy=(b+d)/2;z=bound(.943*Math.min(box.clientWidth/(c-a),box.clientHeight/(d-b))/unit(),1,20);
 }
 render();
}
function revision(ed){
 version=ed;const prior=ed==='old';
 pic.hidden=prior;old.hidden=!prior;
 $('#stamp').textContent='上版 · '+sheets[sheet].previous;$('#stamp').hidden=!prior;
 $$('[data-ed]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ed===ed)));
}
function publish(group,row,area=-1){
 const hash='#'+group+'-'+row+(area<0?'':'-'+area);
 if(location.hash!==hash)location.hash=hash;
 else openPaper();
}
function openPaper(){
 const found=location.hash.match(/^#([ABC])-([012])(?:-([012]))?$/);
 g=found?found[1]:'A';r=found?Number(found[2]):0;
 sheet=g+'-0'+r;const data=sheets[sheet];
 const n=++serial;
 const directory='01-三组图纸/'+g+'组/';
 $('#no').textContent=sheet;
 $('#format').textContent=r?('A3 · 1∶'+r):('A1 · 1∶'+(g==='A'?'1.5':'2'));
 $('#name').textContent=['两级直齿减速器总装','中间齿轮轴','高速级大齿轮'][r];
 $('#note').textContent=data.remark;
 $('#scaleNote').textContent=(r===0?(g==='A'?'DXF 主图实尺，输入轴侧视断开。':'DXF 主视图按纸面 1∶2，读标注实值。'):'DXF 为毫米实尺。')+' 上版来自'+data.previous+'。';
 $('#pdf').href=directory+sheet+'.pdf';$('#dxf').href=directory+sheet+'.dxf';
 $('#groupPdf').href=directory+g+'组三张.pdf';
 $('#picks').replaceChildren();
 data.areas.forEach(([t,d],i)=>{
   const b=document.createElement('button');
   b.innerHTML='<b>'+t+'</b><span>'+d+'</span>';b.title='放大查看，再点恢复全图';
   b.onclick=()=>{focusArea(choice===i?-1:i);box.focus({preventScroll:true});if(innerWidth<=910)$('#viewer').scrollIntoView({block:'nearest'})};
   $('#picks').append(b);
 });
 $$('[data-g]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===g)));
 $$('[data-r]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.r===r)));
 $('#pending').textContent='正在打开图纸…';$('#pending').hidden=false;
 pic.alt=sheet+' 最新图纸';old.alt=sheet+' 上版图纸';
 pic.src='assets/paper/'+sheet+'.svg';old.src='assets/paper/'+sheet+'-old.svg';
 revision('new');focusArea(found&&found[3]?Number(found[3]):-1);
 Promise.all([pic.decode(),old.decode()]).then(()=>{if(n===serial)$('#pending').hidden=true}).catch(()=>{if(n===serial)$('#pending').textContent='图纸载入失败，请打开单页 PDF。'});
}
$$('[data-g]').forEach(b=>b.onclick=()=>publish(b.dataset.g,r));
$$('[data-r]').forEach(b=>b.onclick=()=>publish(g,Number(b.dataset.r)));
$$('[data-ed]').forEach(b=>b.onclick=()=>{revision(b.dataset.ed);box.focus({preventScroll:true})});
$('#less').onclick=()=>zoom(.8);$('#more').onclick=()=>zoom(1.25);
$('#fit').onclick=()=>focusArea(-1);
$('#wide').onclick=()=>{const on=$('#viewer').classList.toggle('wide');document.body.classList.toggle('expanded',on);$('#wide').setAttribute('aria-pressed',String(on));render()};
const local=e=>{const t=box.getBoundingClientRect();return [e.clientX-t.left,e.clientY-t.top]};
box.onwheel=e=>{e.preventDefault();zoom(Math.exp(bound(-.0015*e.deltaY,-.5,.5)),local(e))};
box.ondblclick=e=>{if(z===1)zoom(2.4,local(e));else focusArea(-1)};
const store=new Map();
box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);store.set(e.pointerId,local(e));box.classList.add('drag')};
box.onpointermove=e=>{
 if(!store.has(e.pointerId))return;
 const [a,b]=store.get(e.pointerId),[x,y]=local(e);store.set(e.pointerId,[x,y]);
 if(store.size===2){
   const [j,l]=[...store].find(([id])=>id!==e.pointerId)[1];
   zoom(Math.max(Math.hypot(x-j,y-l),5)/Math.max(Math.hypot(a-j,b-l),5),[(a+j)/2,(b+l)/2]);
 }
 if(z>1){
   const f=unit()*z*store.size;cx-=(x-a)/f;cy-=(y-b)/f;choice=-1;render();
 }
};
box.onpointercancel=box.onpointerup=e=>{store.delete(e.pointerId);if(!store.size)box.classList.remove('drag')};
let back=false;
function release(){if(back){revision('new');back=false}}
window.addEventListener('blur',release);
window.onkeyup=e=>{if(e.code==='Space')release()};
window.onkeydown=e=>{
 if(e.key==='Escape'&&$('#viewer').classList.contains('wide')){$('#wide').click();return}
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'&&!e.altKey&&!e.ctrlKey){
  if(!e.repeat&&version==='new'){back=true;revision('old')}e.preventDefault();return;
 }
 if(e.target!==box)return;
 const shift={ArrowDown:[0,50],ArrowUp:[0,-50],ArrowRight:[50,0],ArrowLeft:[-50,0]}[e.key];
 if(shift){cx+=shift[0]/(unit()*z);cy+=shift[1]/(unit()*z);choice=-1;render()}
 else if(['+','='].includes(e.key))zoom(1.25);else if(e.key==='-')zoom(.8);else if(e.key==='0')focusArea(-1);else return;
 e.preventDefault()
};
new ResizeObserver(()=>{if(choice>=0)focusArea(choice);else render()}).observe(box);
window.onhashchange=()=>{openPaper();window.scrollTo(0,0)};
openPaper();
