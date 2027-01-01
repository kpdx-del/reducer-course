'use strict';
const $=id=>document.getElementById(id);
const txt=(id,value)=>{$(id).textContent=value};
const tick=(x,y,s,anchor='middle',color='#203c46',fontsize=17,weight=550)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+anchor+'" font-size="'+fontsize+'" font-weight="'+weight+'">'+s+'</text>';
const line=(x1,y1,x2,y2,color='#81969c',other='')=>'<line x1="'+x1+'" x2="'+x2+'" y1="'+y1+'" y2="'+y2+'" stroke="'+color+'" stroke-width="1.5" '+other+'/>';
const rect=(x,y,w,h,fill,other='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+other+'/>';
const signed=n=>n===0?'0':(n>0?'+':'−')+Math.abs(n);
const red='#a63614',green='#00675e',orange='#a35118',hint='#526b73',ink='#203c46';
const scale=t=>58+(t-145)*6;
function ruler(start,len){
 const stop=start+len;
 let svg='<title>完整轴径区间 155 到 263.5。键从 '+start+' 到 '+stop+'。</title>';
 svg+=rect(58,51,60,32,'#deac79')+rect(118,51,651,32,'#c6e9dc')+rect(769,51,9,32,'#deac79');
 svg+=tick(88,36,'油封 10','middle',orange)+tick(443,36,'完整圆柱面 108.5','middle',green,18)+tick(774,36,'倒角 1.5','middle',orange);
 for(const t of [145,155,263.5,265]){
  const x=scale(t);
  svg+=line(x,48,x,252,[155,263.5].includes(t)?'#a6693f':'#97acb0','stroke-dasharray="4,4"');
  svg+=tick(x,278,t===263.5?'263.5':String(t),t===263.5?'end':t===265?'start':'middle',hint,17);
 }
 for(const [a,b,y,name]of [[147,265,131,'旧图'],[start,stop,216,start===159&&len===100?'修订':'试排']]){
  let x=scale(a),w=scale(b)-x;
  const id='clip'+y;
  svg+='<clipPath id="'+id+'">'+rect(x,y-15,w,30,'white','rx="15"')+'</clipPath>';
  svg+='<g clip-path="url(#'+id+')">'+rect(x,y-15,w,30,y===131?'#647b84':'#00675e')+rect(58,y-15,60,30,'#b74620')+rect(769,y-15,9,30,'#b74620')+'</g>';
  svg+=tick((scale(a)+scale(b))/2,y+6,name+'　'+(b-a)+' mm','middle','#fff',17,650);
  svg+=tick(x,y-22,String(a),'start',ink,16)+tick(x+w,y-22,String(b),'end',ink,16);
  for(const [s,t,value,align] of [[a,155, a-155,'start'],[263.5,b,263.5-b,'end']]){
   const pos=align==='start'?scale(155):scale(263.5);
   svg+=tick(pos,y+36,signed(value),align,value<=0?red:green,16,660);
   if(value>0)svg+=line(scale(t),y,scale(s),y,green);
  }
 }
 return svg;
}
function render(){
 const len=Number($('len').value);
 $('start').max=String(265-len);
 const start=Number($('start').value),stop=start+len;
 const left=start-155,right=263.5-stop;
 const original=len===118&&start===147;
 const risk=left<0||right<0,touch=!risk&&Math.min(left,right)===0;
 for(const b of document.querySelectorAll('[data-preset]'))b.setAttribute('aria-pressed',b.dataset.preset==='original'?original:len===100&&start===159);
 txt('lenVal',len+' mm');txt('startVal',start+' mm');
 $('ruler').innerHTML=ruler(start,len);
 txt('which',original?'C-00　旧图':len===100&&start===159?'C-00　修订图':'C-00　几何试排');
 txt('verdict',risk?(left<0&&right<0?'两端都有重叠':left<0?'进入油封轴向范围':'进入倒角范围'):touch?'名义贴边，余量为零':'两端都有名义余量');
 txt('interval',start+' ～ '+stop+' mm');
 for(const [key,d] of [['firstGap',left],['secondGap',right]]){
  txt(key,signed(d)+' mm');$(key).className=d<=0?'red':'mint';
 }
 $('tip').className=risk||touch?'warn':'positive';
 txt('tip',len>108.5?'键比完整圆柱面长 '+(len-108.5)+' mm。只移动键无法消除重叠。':risk?'可在 155 至 '+(263.5-len)+' mm 之间试移起点。实际还要预留端部间隙。':touch?'尚无公差和倒角过渡余地。请留出端部间隙。':'仅表示轴向空间可容纳。需要重新核算键的承载能力、配合件长度和密封条件。');
}
for(const id of ['len','start'])$(id).addEventListener('input',render);
for(const btn of document.querySelectorAll('[data-preset]'))btn.addEventListener('click',()=>{
 const orig=btn.dataset.preset==='original';
 $('len').value=orig?118:100;$('start').max=orig?147:165;$('start').value=orig?147:159;render();
});
const seats={
 A11:[36,0,0,36,'件 11 名义上与轴肩、轮毂端面齐平。输出侧件 12 类似，需核实隔套能否压实轮毂。'],
 B16:[45,2,3,46,'沉孔避开伸出的轴段，名义上留有轴向和径向空间。实际压紧仍需结合公差判断。'],
 C29:[50,1,1,50,'件 29 长 48。隔套内台阶恰好贴肩，需核实肩部圆角、内台阶退让和轴向公差。'],
 C30:[72,1,1,72,'件 30 长 40。隔套内台阶恰好贴肩，需核实轴肩退让。另一侧长 11 的隔套是件 33。']
};
function scheme(d,e,h,D){
 const shoulder=275-e*22,lip=275-h*22,y=130-(D-d)*11;
 let s='<title>轴段直径 '+d+'，隔套沉孔深 '+h+'，伸出 '+e+'</title>';
 s+='<g stroke="#314e58" stroke-width="1.9" stroke-linejoin="round">';
 s+=rect(275,29,173,101,'#cadbe0');
 s+='<path fill="#a1cebf" d="M23 29 H275 V'+y+' H'+lip+' V186 H23Z"/>';
 s+='<path fill="#b8c5ce" d="M23 186 H'+shoulder+' V130 H448 V232 H23Z"/></g>';
 s+=tick(107,83,'隔套','middle',ink,19)+tick(361,82,'轮毂','middle',ink,19)+tick(355,190,'轴　Ø'+d,'middle',ink,19);
 s+=line(12,214,457,214,'#69818c','stroke-dasharray="25 5 3 5"');
 if(h>e){
  s+=rect(lip+1,y+1,shoulder-lip-2,185-y,'#f1b471')+rect(shoulder,y+1,275-shoulder,128-y,'#f1b471')+
  line(154,137,lip+8,152,orange)+tick(144,139,'轴向余 '+(h-e),'end',ink);
  s+=line(208,79,255,123,orange)+tick(206,63,'单边 '+(D-d)/2,'middle',ink,16);
 }else{
  s+=line(shoulder,130,shoulder,185,red,'style="stroke-width:4px"');
  if(h)s+=line(shoulder,130,275,130,red,'style="stroke-width:4px"');
  s+=line(180,134,shoulder,154,red)+tick(172,132,'名义贴肩','end',ink);
 }
 s+=line(275,12,275,27,'#5b7480')+tick(275,255,'轴肩局部放大　·　单位 mm','middle',hint,15);
 return s;
}
function seat(k){
 const [d,e,h,D,note]=seats[k],a=h-e,radial=(D-d)/2;
 for(const b of document.querySelectorAll('[data-s]'))b.setAttribute('aria-pressed',b.dataset.s===k);
 txt('sid',k.charAt(0)+' 组　件 '+k.slice(1));
 txt('ext',e+' mm');txt('bore',h?'Ø'+D+' 深 '+h:'图中未见沉孔');
 txt('axial',a+' mm');txt('radial',h?radial+' mm':'不适用');
 txt('seatNote',note);
 $('seatPaper').href='index.html#'+k[0]+'-0';
 $('seatPic').src='assets/contacts/'+k+'.png';$('seatPic').alt=k+' 总装剖视图中的轴肩';
 $('scheme').innerHTML=scheme(d,e,h,D);
}
for(const b of document.querySelectorAll('[data-s]'))b.addEventListener('click',()=>seat(b.dataset.s));
render();
seat(Object.hasOwn(seats,location.hash.slice(1))?location.hash.slice(1):'B16');