// 入画使用自己的随机序列，不改变绢本临摹中的任何一笔。
const {sin,cos,hypot,pow,abs,max,min,atan2,sqrt,floor}=Math;
let state=1113;
const unit=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
const range=(a,b)=>mix(a,b,unit()), pick=list=>list[floor(unit()*list.length)];
const smooth=(a,b,v)=>ease(clamp((v-a)/(b-a)));
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,b)=>[a[0]*b,a[1]*b,a[2]*b];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(hypot(...a)||1));
const blend=(a,b,k)=>add(mul(a,1-k),mul(b,k));
const colors=new Map();
function rgb(v){
  if(typeof v!=='string')return v;
  if(!colors.has(v)) colors.set(v,[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255));
  return colors.get(v);
}
const tint=(v,k)=>mul(rgb(v),k);
const noiseTable=Float32Array.from({length:256*256},()=>range(-1,1));
function grain(x,y,period=256) {
  const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j),mask=period-1;
  const a=i&mask,b=(i+1)&mask,c=(j&mask)*256,d=((j+1)&mask)*256;
  return mix(mix(noiseTable[a+c],noiseTable[b+c],u),mix(noiseTable[a+d],noiseTable[b+d],u),v);
}

// 同一批顶点同时供正景、倒影和投影使用。纹理坐标之外保留一个材质号和一个形变参数。
function mesh() {
  const verts=[],index=[];
  function point(p,c,u=0,v=0,k=0,w=0) {
    const i=verts.length/10;
    c=rgb(c);
    verts.push(p[0],p[1],p[2],c[0],c[1],c[2],u,v,k,w);
    return i;
  }
  function patch(a,b,c,d) {index.push(a,b,d,b,c,d)}
  function quad(a,b,c,d,tone,k=0,w=0,s=1,t=1) {
    const i=point(a,tone,0,0,k,w);
    point(b,tone,s,0,k,w);point(c,tone,s,t,k,w);point(d,tone,0,t,k,w);
    patch(i,i+1,i+2,i+3);
  }
  function grid(m,n,f){
    for(let j=0;j<=n;j++) for(let i=0;i<=m;i++){
      const h=f(i/m,j/n,i,j);
      if(i&&j)patch(h-2-m,h-1-m,h,h-1);
    }
  }
  return {verts,index,point,patch,quad,grid};
}

// 木构件的长向纹理和横截面都沿着实际的梁柱方向。
let solid,river,hazeMesh,material=0;
function pole(a,b,r,c,r2=r,n=5) {
  const d=sub(b,a),length=hypot(...d);
  const u=norm(cross(d,abs(d[1])>.92*length?[0,0,1]:[0,1,0])),v=norm(cross(u,d));
  const off=i=>add(mul(u,cos(tau*i/n)),mul(v,sin(tau*i/n)));
  for(let i=0;i<n;i++) {
    const f=off(i),g=off(i+1),lit=.86+.15*(f[1]-f[0])+.07*f[2];
    solid.quad(add(a,mul(f,r)),add(a,mul(g,r)),add(b,mul(g,r2)),add(b,mul(f,r2)),
        tint(c,lit),material,0,2*r,length);
  }
}
function plank(a,b,width,h,c,axis) {
  const d=norm(sub(b,a)),l=hypot(...sub(b,a));
  const side=mul(axis||norm(cross(d,abs(d[1])>.97?[0,0,1]:[0,1,0])),width/2);
  const up=mul(norm(cross(side,d)),h/2);
  const corners=[sub(up,side),add(up,side),sub(side,up),mul(add(up,side),-1)];
  for(let j=0;j<4;j++) {
    const f=corners[j],g=corners[(j+1)%4];
    solid.quad(add(a,f),add(a,g),add(b,g),add(b,f),tint(c,[1.11,.84,.58,.92][j]),material,0,j%2?h:width,l);
  }
  for(const p of [a,b]) solid.quad(...corners.map(f=>add(p,f)),tint(c,.75),material,0,width,h);
}
function box(x,y,z,w,h,d,c) {
  plank([x-w/2,y,z],[x+w/2,y,z],d,h,c);
}
function sprite(batch,p,r,c,k,w=0,stretch=1){
  const i=batch.point(p,c,-r,-r*stretch,k,w);
  batch.point(p,c,r,-r*stretch,k,w); batch.point(p,c,r,r*stretch,k,w);
  batch.point(p,c,-r,r*stretch,k,w);batch.patch(i,i+1,i+2,i+3);
}
