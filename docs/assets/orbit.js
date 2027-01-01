'use strict';
class Orbit {
  constructor(canvas,onsize,pick) {
    this.canvas=canvas;this.onsize=onsize;this.pick=pick;this.objects=[];this.seq=0;this.frame=0;
    this.v={W:1,H:1,U:1,X:0,Y:0,D:1};this.theta=-.275;this.phi=1.07;
    this.center=[0,145,0];this.scale=1;this.move=[0,0];
    this.install();this.gestures();
    this.ro=new ResizeObserver(()=>this.refresh(true));this.ro.observe(this.canvas.parentNode);
  }
  install() {
    const el=this.canvas;
    const api=new URLSearchParams(location.search).get('cpu')?null:el.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
    if(api) {
      this.draw=hardware(el,api);this.mode='WebGL2';
      el.addEventListener('webglcontextlost',e=>{e.preventDefault();this.mode='恢复中';this.onsize(this)},{once:true});
      el.addEventListener('webglcontextrestored',()=>{this.install();this.invalidate()},{once:true});
    }else{
      const ctx=el.getContext('2d',{alpha:true});
      if(!ctx)throw Error('未能启动画布');
      this.draw=(v,it)=>scan(v,it,ctx);this.mode='CPU';
    }
  }
  basis(){
    const ct=Math.cos(this.theta),st=Math.sin(this.theta),cp=Math.cos(this.phi),sp=Math.sin(this.phi);
    return [[-st,ct,0],[-ct*sp,-st*sp,cp],[ct*cp,st*cp,sp]];
  }
  set(objects,reset=true,dir='iso',bounds=null) {
    if(!objects.length)throw Error('当前选择没有三维实体');
    this.objects=objects;
    if(!reset){this.invalidate();return}
    this.bounds=bounds;
    this.dir=dir;this.angle(dir);this.home();
  }
  angle(key) {
    const angles={iso:[-.29,1.06],side:[-Math.PI/2,0],top:[0,Math.PI/2],front:[0,0],back:[Math.PI,0],end:[.035,.07],layout:[-.28,.62],nut:[-.39,-.15],xray:[-.39,.31],drive:[-.215,.94],spindle:[-.47,.34],rollingCut:[-.61,1.04],spread:[-1.2,.43],clearance:[-.90,.52]};
    [this.theta,this.phi]=angles[key]||angles.iso;
  }
  home(restore=true) {
    if(restore)this.angle(this.dir);
    this.move=[0,0];this.scale=1;
    const boxes=this.bounds?[this.bounds]:this.objects.filter(a=>!a.patch).map(a=>shifted(shells[a.source||a.id].box,a.d||[0,0,0]));
    this.center=center3(combineBox(boxes));
    // Use one fixed projected envelope until a deliberate new view/fit command.
    let ax=0,ay=0;const [r,u]=this.basis();
    for(const b of boxes)for(const pt of corners(b)){
      const x=sub3(pt,this.center);
      ax=Math.max(ax,Math.abs(dot(x,r)));ay=Math.max(ay,Math.abs(dot(x,u)));
    }
    const min=this.flat?.001:1;
    this.size=[Math.max(min,ax*2),Math.max(min,ay*2)];this.refresh(true);
  }
  view(dir){this.angle(dir);this.home(false)}
  refresh(resized) {
    const el=this.canvas,v=this.v;
    v.W=el.clientWidth;v.H=el.clientHeight;
    if(!v.W||!v.H||!this.size)return;
    if(resized){
      v.D=Math.min(this.mode==='CPU'?1.15:2,devicePixelRatio||1);
      const w=Math.round(v.W*v.D),h=Math.round(v.H*v.D);
      if(el.width!==w||el.height!==h){el.width=w;el.height=h}
      this.unit=Math.min((v.W-30)/this.size[0],(v.H-32)/this.size[1])*.958;
    }
    v.U=this.unit*this.scale;v.X=v.W/2+this.move[0];v.Y=v.H/2+this.move[1];
    this.invalidate();
  }
  invalidate(){
    if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.paint()});
  }
  paint(){
    if(!this.size||this.mode==='恢复中'||!this.v.W||!this.v.H)return;
    const basis=this.basis(),pivot=this.center;
    const items=this.objects.map(a=>{
      const m=shells[a.source||a.id],c=Math.cos(a.angle||0),s=Math.sin(a.angle||0),y=a.axis||0;
      const offset=sub3(add3(a.d||[0,0,0],[0,y*(1-c),-y*s]),pivot);
      const r=basis.flatMap(([i,j,k])=>[i,j*c+k*s,k*c-j*s]),o=basis.map(b=>dot(offset,b));
      return {id:a.id,sub:a.sub,r,o,col:tint(a.col||parts[a.id].col),m,patch:!!a.patch};
    });
    this.draw(this.v,items);this.items=items;this.seq++;this.onsize(this);
  }
  magnify(factor,x=this.v.W/2,y=this.v.H/2) {
    if(!this.size)return;
    const v=this.v,s=clamp(this.scale*factor,.22,240),ratio=s/this.scale;
    this.move[0]+=(x-v.X)*(1-ratio);this.move[1]+=(y-v.Y)*(1-ratio);
    this.scale=s;this.refresh(false);
  }
  gestures() {
    const c=this.canvas,pointers=new Map();let moved=false,pan=false,start;
    const local=e=>{let b=c.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
    c.oncontextmenu=e=>e.preventDefault();
    c.onwheel=e=>{e.preventDefault();this.magnify(Math.exp(clamp(-.0013*e.deltaY,-.5,.5)),...local(e))};
    c.onpointerdown=e=>{
      c.setPointerCapture(e.pointerId);
      start=local(e);pointers.set(e.pointerId,start);pan=e.shiftKey||e.button!==0; moved=pointers.size>1;
      c.classList.add('drag');
    };
    c.onpointermove=e=>{
      if(!pointers.has(e.pointerId))return;
      const next=local(e),last=pointers.get(e.pointerId);pointers.set(e.pointerId,next);
      const dx=next[0]-last[0],dy=next[1]-last[1];
      if(!moved&&Math.hypot(start[0]-next[0],start[1]-next[1])<2)return;
      moved=true;
      if(pointers.size===2) {
        const other=Array.from(pointers.entries()).find(a=>a[0]!==e.pointerId)[1];
        const dis=p=>Math.max(Math.hypot(p[0]-other[0],p[1]-other[1]),5);
        this.magnify(dis(next)/dis(last),(last[0]+other[0])/2,(last[1]+other[1])/2);
        this.move[0]+=dx/2;this.move[1]+=dy/2;
      }else if(pan||this.flat){this.move[0]+=dx;this.move[1]+=dy}
      else{this.theta-=dx*.009;this.phi+=dy*.009}
      this.refresh(false);
    };
    c.onpointerup=e=>{
      if(!pointers.has(e.pointerId))return;
      pointers.delete(e.pointerId);if(!pointers.size)c.classList.remove('drag');
      if(!moved&&!pan&&this.items){
        const pt=local(e).map(x=>x*this.v.D),item=scan(this.v,this.items,null,...pt,true);
        if(item)this.pick(item.id,item.sub);
      }
    };
    c.onpointercancel=e=>{pointers.delete(e.pointerId);c.classList.remove('drag')};
    c.ondblclick=()=>this.home();
  }
}
