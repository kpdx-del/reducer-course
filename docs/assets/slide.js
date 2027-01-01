'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const config={
 candidate:['JS-T-B','背腔尺寸','试选',[['盲腔深度','30 mm'],['腔顶剩余厚度','33 mm'],['横筋宽','28 mm'],['斜筋最窄处','21.96 mm'],['平面转角 / 腔底','R10 / R2']],'97 × 144 mm 是圆角前的三角形直角边。圆角后单腔开口的外接尺寸约为 88.21 × 121.26 mm。','蓝绿色为背腔，颜色仅区分几何。'],
 before:['R26  /  JS-T','原件尺寸','基线',[['主体','299 × 400 × 63'],['T 槽中心距','178 mm'],['槽口宽 / 内腔宽','10.5 / 18 mm'],['两挡块内距','364 mm'],['原件体积','7,166.30 cm³']],'此处读取 R26 单件。原件与 B 之间可以保持同一视角来回切换。','原件背面无盲腔。'],
 section:['B  /  Y +100','剖切位置','实切',[['距 Y 最小端','100 mm'],['腔深 / 顶厚','30 / 33 mm'],['槽底余厚','27 mm'],['背腔直壁','28 mm'],['腔底过渡','R2']],'橙色是剖切面。沿长度方向切去前 100 mm 用于观察，下载的单件仍为完整实体。','橙色为截面，蓝绿色为盲腔。'],
 keep:['K01 · K02 · K03','保留体与小面','研究用',[['保留体','3 个'],['顶面保留层','8 mm'],['横筋 / 斜筋保留芯','14 / 10 mm'],['载荷小面','8 × 512 mm²'],['固定面','2 × 12,000 mm²']],'核对面位置请切正面或点下方分组按钮。研究保留芯是后续求解必须保留的区域，单件筋宽见「方案 B」。','橙色为加载小面，蓝色为两侧底部的固定区域。']
};
const angles={iso:[-.49,-2.19],flat:[-Math.PI/2,-Math.PI/2],top:[-Math.PI/2,Math.PI/2],side:[-Math.PI/2,0],section:[-1.22,-.54],frontal:[-1.2,1.05]};
let mode='candidate',face='NONE',dir='iso',plate;
const palette={body:'acc1cc',wall:'2a727d',floor:'54afaa',cut:'e7a264',slot:'476777',stop:'50788b'};
function models(){
 return Object.keys(shells).filter(k=>mode==='keep'?/^(keep|base)/.test(k):k.startsWith(mode+'_')).map(id=>{
  const kind=id.split('_')[1],key=id.startsWith('base')?'BASE'+id[4]:kind;
  const selected=face!=='NONE' && key.startsWith(face);
  let col=mode==='keep'?(key==='body'?'97bcb2':(kind==='slot'||kind==='stop')?palette[kind]:selected?'ff9b27':face!=='NONE'?'8eacb4':key.startsWith('P')?'eb8b36':'427886'):palette[kind];
  return {id,col};
 });
}
function label(obj,k){
 const t=patches[k];const coords=sub3(t.point,obj.center),m=obj.basis();
 if(m[2][2]*t.sign<.80)return;
 const x=obj.v.X+dot(m[0],coords)*obj.v.U,y=obj.v.Y-dot(m[1],coords)*obj.v.U;
 if(y<14||y>obj.v.H-12||x<17||x>obj.v.W-17)return;
 const node=document.createElement('span');node.className='marker'+(face!=='NONE'?' highlight':'');node.textContent=k;
 let sx=0,sy=0;
 if(k.startsWith('P')){
   sy=(k.endsWith('L')?-1:1)*(16*obj.v.U+14);
 }
 node.style.left=x+sx+'px';node.style.top=y+sy+'px';$('#leaders').append(node);
}
function onView(obj){
 $('#leaders').replaceChildren();
 if(mode==='keep')for(const k in patches)if(face==='NONE'||k.startsWith(face))label(obj,k);
 const len=[.1,.2,.5,1,2,5,10,20,25,50,100,200,500,1000].filter(z=>z*obj.v.U<Math.min(118,obj.v.W*.31)).pop()||.1;
 $('#scale span').style.width=len*obj.v.U+'px';$('#scale small').textContent=len+' mm';
 $('[data-view="iso"]').parentElement.querySelectorAll('button').forEach(b=>{
  let a=angles[b.dataset.view];b.setAttribute('aria-pressed',String(Math.abs(obj.theta-a[0])<1e-8&&Math.abs(obj.phi-a[1])<1e-8));
 });
}
function angle(k){
 dir=k;
 const view=(dir==='iso'&&mode==='section')?'section':dir==='iso'&&mode==='keep'?'frontal':dir;
 [plate.theta,plate.phi]=angles[view];plate.home(false);
}
function reset(){angle(mode==='keep'?'top':'iso')}
function setMode(m){
 const previous=mode;
 if(m===previous&&plate.size)return;
 mode=m;face='NONE';
 const [tag,title,badge,stats,note,tip]=config[m];$('#camera').textContent=tag;
 $('#rightTitle').textContent=title;$('#classLabel').textContent=badge;
 $('#list').innerHTML=stats.map(([n,v])=>'<div><dt>'+n+'</dt><dd>'+v+'</dd></div>').join('');
 $('#modeNote').textContent=note;$('#modelHint').textContent=tip;
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));
 const locked=plate.size&&['candidate','before'].includes(m)&&['candidate','before'].includes(previous);
 const box=[-24,-743.035,-195,275,-343.035,-124];
 if(m==='section')box[1]+=100;
 plate.bounds=box;
 plate.set(models(),false);
 if(!locked)reset();
 $('#faceMenu').hidden=m!=='keep';$('#which').textContent='正对安装面看，L、R 分别在同一槽口的左右。';
 $$('[data-face]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.face===face)));
}
function faceChoice(k){
 face=k;
 $$('[data-face]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.face===face)));
 const keys=Object.keys(patches).filter(t=>t.startsWith(k)).sort();
 $('#which').textContent=keys.length?keys.join('、')+'　每面 '+patches[keys[0]].area.toLocaleString('en-US')+' mm²':'按名称核对位置，点小面可单选。';
 plate.set(models(),false);angle(k.startsWith('BASE')?'flat':'top');
}
plate=new Orbit($('#view'),onView,id=>{
 if(mode!=='keep')return;
 if(id.startsWith('keep_P'))faceChoice(id.split('_')[1]);
 else if(id.startsWith('base'))faceChoice('BASE');
});
plate.canvas.ondblclick=reset;
$$('[data-view]').forEach(b=>b.onclick=()=>angle(b.dataset.view));
$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$$('[data-face]').forEach(b=>b.onclick=()=>faceChoice(b.dataset.face));
$('#home').onclick=reset;
$('#plus').onclick=()=>plate.magnify(1.2);$('#minus').onclick=()=>plate.magnify(1/1.2);
$('#view').onkeydown=e=>{
 const a={ArrowDown:[0,.09],ArrowUp:[0,-.09],ArrowRight:[.09,0],ArrowLeft:[-.09,0]}[e.key];
 if(a){plate.theta+=a[0];plate.phi+=a[1];plate.refresh(false)}
 else if(['=','+'].includes(e.key))plate.magnify(1.2);else if(e.key==='-')plate.magnify(1/1.2);else if(e.key==='0')reset();else return;
 e.preventDefault();
};
setMode('candidate');
