'use strict';
const el=s=>document.getElementById(s);
const captions=document.querySelectorAll('#views figcaption');
const modal=el('zoom');
let pos=1,side=0;
const jump=i=>{if(i>=1&&i<=8)location.hash=String(i)};
const controls=Object.values(checklist).map(row=>{
 const btn=document.createElement('button'),number=document.createElement('span');
 number.textContent=String(row.n).padStart(2,'0');btn.append(number,row.short);btn.type='button';
 btn.onclick=()=>jump(row.n);el('issues').append(btn);return btn;
});
function link(title,url) {
 const a=document.createElement('a');
 a.href=url;a.target='_blank';a.rel='noreferrer noopener';a.textContent=title;return a;
}
function show() {
 pos=/^#[1-8]$/.test(location.hash)?+location.hash.slice(1):1;
 const row=checklist[pos];
 document.title='图 '+pos+' · '+row.title+' · R27';
 controls.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(pos===i+1)));
 el('id').textContent=row.sheet;
 el('question').textContent=row.title;
 el('verdict').textContent=row.verdict;
 el('verdict').classList.toggle('amend',[1,2,3,7].includes(pos));
 el('reason').textContent=row.reason;
 el('action').textContent=row.work;
 el('sheetlink').href='index.html#'+row.sheet[0]+'-'+row.sheet.at(-1);
 el('sourcepdf').href='01-三组图纸/'+row.sheet[0]+'组/'+row.sheet+'.pdf';
 el('sourcepdf').target='_blank';el('sourcepdf').rel='noopener';
 el('booklet').href='八处画法与国标.pdf#page='+row.printpage;
 el('references').replaceChildren();
 for(const ref of row.sources) {
  const holder=document.createElement('span');holder.append(link(ref.label,ref.uri));
  if(ref.official) {
   const detail=document.createElement('small');detail.append('（',link('标准信息',ref.official),'）');holder.append(detail);
  }
  el('references').append(holder);
 }
 [el('first'),el('last')].forEach((pic,i)=>{
  pic.src=row.pictures[i];pic.alt=row.sheet+' · '+row.captions[i];
  pic.parentNode.setAttribute('aria-label','放大'+pic.alt);
  captions[i].textContent=row.captions[i];
 });
 el('prev').disabled=pos===1;el('next').disabled=pos===8;
 if(modal.open)zoom(side);
}
function zoom(i) {
 side=i;const row=checklist[pos];
 el('big').src=row.pictures[side];el('big').alt=row.captions[side];el('enlarged').textContent='图 '+pos+' · '+row.captions[side];
 el('flip').textContent=pos===8?(side?'看断面':'看箭尖'):(side?'看原图':'看修订稿');
 if(!modal.open)modal.showModal();
}
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>zoom(+b.dataset.column));
el('flip').onclick=()=>zoom(1-side);
el('close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
el('prev').onclick=()=>jump(pos-1);
el('next').onclick=()=>jump(pos+1);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();
  const right=e.key==='ArrowRight';
  if(modal.open)zoom(Number(right));else jump(pos+(right?1:-1));
 }else if(!modal.open&&/^[1-8]$/.test(e.key))jump(+e.key);
});
window.addEventListener('hashchange',show);show();
