'use strict';
// All coordinates are assembly millimetres. Each visible occurrence can also be picked.
function decode(s,T) {
  const t=atob(s),a=new Uint8Array(t.length);
  for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);
  return new T(a.buffer);
}
for (const m of Object.values(shells)) {
  m.p=decode(m.p,Float32Array);m.n=decode(m.n,Int8Array);m.i=decode(m.i,m.fmt===2?Uint16Array:Uint32Array);
  if(m.v*3!==m.p.length||m.n.length!==m.p.length||m.i.length!==m.tri*3)throw Error('模型内存校验未通过');
}
function tint(hex){let n=parseInt(hex,16);return [(n>>16)&255,(n>>8)&255,n&255]}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const add3=(a,b)=>a.map((v,i)=>v+b[i]);
const sub3=(a,b)=>a.map((v,i)=>v-b[i]);
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a));
const center3=b=>[0,1,2].map(i=>(b[i]+b[i+3])/2);
function corners(b) {
  return Array.from({length:8},(_,j)=>[b[j&1?3:0],b[j&2?4:1],b[j&4?5:2]]);
}
function shifted(b,d) {return b.map((v,i)=>v+d[i%3])}
function combineBox(boxes){
  if(!boxes.length)throw Error('请选择有效实体');
  return Array.from({length:6},(_,i)=>(i<3?Math.min:Math.max)(...boxes.map(b=>b[i])));
}
function hardware(canvas,gl){
  const program=gl.createProgram();
  function shader(type,code) {
    const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,'#version 300 es\n'+[
    'layout(location=0) in vec3 pos; layout(location=1) in vec3 normal;',
    'uniform mat3 r;uniform vec3 off;uniform vec4 scale;out vec3 n;',
    'void main(){vec3 p=r*pos+off;gl_Position=vec4(p.xy*scale.xy+scale.zw,-p.z/4800.0,1.0);n=r*normal;}'
  ].join('\n'));
  shader(gl.FRAGMENT_SHADER,'#version 300 es\n'+[
    'precision highp float; in vec3 n;uniform vec3 col;uniform float force;out vec4 result;',
    'void main(){vec3 a=normalize(n);float key=max(dot(a,vec3(-.442,.639,.630)),0.0);',
    'float rim=pow(1.-clamp(a.z,0.,1.),2.);float sp=pow(max(0.,dot(a,vec3(-.247,.326,.912))),36.);',
    'vec3 rgb=col*(.47+.6*key+.11*max(a.x,0.))+vec3(.045,.07,.106)*rim+sp*.235;',
    'result=vec4(mix(rgb,col,force),1.0);}'
  ].join('\n'));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u=Object.fromEntries(['r','off','col','scale','force'].map(k=>[k,gl.getUniformLocation(program,k)]));
  function upload(m) {
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    for (const [k,a,typ,norm] of [[0,m.p,gl.FLOAT,false],[1,m.n,gl.BYTE,true]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,typ,norm,0,0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW);
    return vao;
  }
  const arrays=new Map();gl.clearColor(0,0,0,0);
  return function draw(state,items){
    const {W,H,D,U,X,Y}=state;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    gl.uniform4f(u.scale,2*U/W,2*U/H,2*X/W-1,1-2*Y/H);
    for(const {m,r,o,col,patch}of items) {
      if (patch) {gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)}
      if (!arrays.has(m))arrays.set(m,upload(m));
      gl.bindVertexArray(arrays.get(m));
      gl.uniformMatrix3fv(u.r,false,[r[0],r[3],r[6],r[1],r[4],r[7],r[2],r[5],r[8]]);
      gl.uniform3fv(u.off,o);gl.uniform3f(u.col,col[0]/255,col[1]/255,col[2]/255);
      gl.uniform1f(u.force,patch?.94:0);
      gl.drawElements(gl.TRIANGLES,m.i.length,m.fmt===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,0);
    }
  };
}
// Shared projection for Canvas fallback and exact triangle picking in both renderers.
function projectVertices(item,v,shade) {
  const {m,r,o}=item,p=m.p,n=m.n,U=v.U*v.D,x0=(v.X+o[0]*v.U)*v.D,y0=(v.Y-o[1]*v.U)*v.D;
  const a=m.cache||(m.cache=new Float32Array(m.v*4));
  for(let i=0,j=0;i<p.length;i+=3,j+=4) {
    let x=p[i],y=p[i+1],z=p[i+2];
    a[j]=x0+U*(x*r[0]+y*r[1]+z*r[2]);
    a[j+1]=y0-U*(x*r[3]+y*r[4]+z*r[5]);
    a[j+2]=o[2]+x*r[6]+y*r[7]+z*r[8];
    if(shade) {
      x=n[i]/127;y=n[i+1]/127;z=n[i+2]/127;
      const nx=x*r[0]+y*r[1]+z*r[2],ny=x*r[3]+y*r[4]+z*r[5],nz=x*r[6]+y*r[7]+z*r[8];
      const k=Math.max(0,-.442*nx+.639*ny+.630*nz),sp=Math.max(0,-.247*nx+.326*ny+.912*nz);
      const w=sp*sp,f=w*w,g=f*f,h=g*g;
      a[j+3]=.47+.6*k+.11*Math.max(nx,0)+.42*h*h*f+.07*(1-nz)*(1-nz);
    }
  }
  return a;
}
function scan(v,items,ctx,px,py,whole=false){
  const render=!!ctx,w=Math.round(v.W*v.D),h=Math.round(v.H*v.D);
  let image,colors,depth,hit=null,front=-1e10;
  if(render) {
    const img=v.image;
    if(!img||img.width!==w||img.height!==h) {
      v.image=ctx.createImageData(w,h);v.depth=new Float32Array(w*h);
    }
    image=v.image;colors=new Uint32Array(image.data.buffer);colors.fill(0);depth=v.depth;depth.fill(-1e10);
  }
  for(const item of items) {
    const {m,col,patch}=item,f=m.i,a=projectVertices(item,v,render);
    const cr=col[0],cg=col[1],cb=col[2];
    for(let i=0;i<f.length;i+=3) {
      let ia=4*f[i],ib=4*f[i+1],ic=4*f[i+2];
      let ax=a[ia],ay=a[ia+1],bx=a[ib],by=a[ib+1],cx=a[ic],cy=a[ic+1];
      let axb=bx-ax,ayb=by-ay,axc=cx-ax,ayc=cy-ay,den=axb*ayc-axc*ayb;
      if(den>=0&&!patch||Math.abs(den)<1e-9)continue;
      if(!render){
        let u=((px-ax)*ayc-(py-ay)*axc)/den,b=(axb*(py-ay)-ayb*(px-ax))/den;
        if(u<0||b<0||u+b>1)continue;
        let z=a[ia+2]*(1-u-b)+a[ib+2]*u+a[ic+2]*b;
        if(z>front||patch){front=z;hit=whole?item:item.id}
        continue;
      }
      const x1=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),y1=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),
        x2=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),y2=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
      if(x1>x2||y1>y2)continue;
      const ux=ayc/den,uy=-axc/den,bxx=-ayb/den,byy=axb/den,z0=a[ia+2],dz1=a[ib+2]-z0,dz2=a[ic+2]-z0,
        l0=a[ia+3],dl1=a[ib+3]-l0,dl2=a[ic+3]-l0;
      for(let y=y1;y<=y2;y++) {
        let u=ux*(x1+.5-ax)+uy*(y+.5-ay),b=bxx*(x1+.5-ax)+byy*(y+.5-ay),pos=w*y+x1;
        for(let x=x1;x<=x2;x++,pos++,u+=ux,b+=bxx){
          if(u<-.000001||b<-.000001||u+b>1.000001)continue;
          const z=z0+u*dz1+b*dz2;
          if(z<=depth[pos]&&!patch)continue;
          depth[pos]=z;
          const intensity=patch?1:l0+u*dl1+b*dl2;
          colors[pos]=(255<<24)|(Math.min(255,cb*intensity)<<16)|(Math.min(255,cg*intensity)<<8)|Math.min(255,cr*intensity);
        }
      }
    }
  }
  if(render)ctx.putImageData(image,0,0);
  return hit;
}
