// 画心坐标。1 单位相当于参考卷局部的两像素。
const W = 1280, H = 800;
let C, S, seed;
const PI = Math.PI, tau = PI*2;
const clamp = (x,a=0,b=1)=>x<a?a:x>b?b:x;
const mix = (a,b,t)=>a+(b-a)*t;
const ease = x=>x*x*(3-2*x);

function rnd() {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0;
  return seed / 4294967296;
}
const rand = (a,b)=>mix(a,b,rnd());
const bell = ()=>rnd()+rnd()+rnd()-1.5;
const choose = a=>a[Math.floor(rnd()*a.length)];
const sign = ()=>rnd()<.5?-1:1;

const noiseGrid = new Float32Array(512*512);
function noise(x,y) {
  const i=Math.floor(x), j=Math.floor(y);
  const u=ease(x-i), v=ease(y-j);
  const a=i&511, b=(i+1)&511, c=(j&511)*512, d=((j+1)&511)*512;
  return mix(mix(noiseGrid[c+a],noiseGrid[c+b],u),mix(noiseGrid[d+a],noiseGrid[d+b],u),v);
}

function canvas(w,h) {
  if(typeof OffscreenCanvas!=='undefined') return new OffscreenCanvas(w,h);
  const el=document.createElement('canvas');
  el.width=w; el.height=h;
  return el;
}
function context(el) {
  const c=el.getContext('2d',{willReadFrequently:true});
  c.scale(S,S);
  c.lineCap=c.lineJoin='round';
  return c;
}
function gradient(y1,y2,stops,x1=0,x2=0) {
  const g=C.createLinearGradient(x1,y1,x2,y2);
  stops.forEach((s,i)=>typeof s==='string'?g.addColorStop(i/(stops.length-1),s):g.addColorStop(...s));
  return g;
}
function path(p,closed=false,smooth=0) {
  if(p instanceof Path2D) return p;
  if(typeof p==='string') return new Path2D(p);
  const g=new Path2D();
  g.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2) {
    if(smooth) {
      const b=i-2, a=Math.max(0,i-4), d=Math.min(i+2,p.length-2), k=smooth/6;
      g.bezierCurveTo(p[b]+k*(p[i]-p[a]),p[b+1]+k*(p[i+1]-p[a+1]),
        p[i]-k*(p[d]-p[b]),p[i+1]-k*(p[d+1]-p[b+1]),p[i],p[i+1]);
    } else g.lineTo(p[i],p[i+1]);
  }
  if(closed) g.closePath();
  return g;
}
function wash(p,color,alpha=1,smooth=0) {
  C.fillStyle=color; C.globalAlpha=clamp(alpha);
  C.fill(path(p,true,smooth));
}
function pen(p,color='#302519',w=.5,alpha=1,smooth=0) {
  C.strokeStyle=color; C.lineWidth=w; C.globalAlpha=clamp(alpha);
  C.stroke(path(p,false,smooth));
}
function spot(x,y,w,h,color,alpha=1,angle=0) {
  C.fillStyle=color; C.globalAlpha=clamp(alpha);
  C.beginPath(); C.ellipse(x,y,w,h,angle,0,tau); C.fill();
}
function inShape(p,paint) {
  C.save(); C.clip(path(p,true)); paint(); C.restore();
}
// 勾笔以中段最重，头尾收细。小笔触可指定落笔或提笔方向。
function tip(p,ink='#30271a',w=.7,alpha=1,start=.16,end=.03) {
  const q=[],r=[];
  for(let i=0;i<p.length;i+=2) {
    const a=Math.max(0,i-2), b=Math.min(p.length-2,i+2);
    const dx=p[b]-p[a], dy=p[b+1]-p[a+1], t=i/(p.length-2);
    const pressure=p.length===4?.85:i===0?start:i===p.length-2?end:
      (.38+.65*Math.sin(t*PI))*rand(.66,1.22);
    const k=w*.5*pressure/(Math.hypot(dx,dy)||1);
    q.push(p[i]-dy*k,p[i+1]+dx*k);
    r.unshift(p[i]+dy*k,p[i+1]-dx*k);
  }
  wash(q.concat(r),ink,alpha,.6);
}
function spray(x,y,rx,ry,color,alpha=1,angle=0) {
  C.save(); C.translate(x,y); C.rotate(angle); C.scale(rx,ry);
  const g=C.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color); g.addColorStop(1,color+'00');
  C.fillStyle=g; C.globalAlpha=clamp(alpha);
  C.fillRect(-1,-1,2,2); C.restore();
}

// 沿手定的折线行笔，间隔约为 step，提供笔锋处的切线方向。
function along(p,step,draw) {
  let left=0;
  for(let i=2;i<p.length;i+=2) {
    const x=p[i-2], y=p[i-1], dx=p[i]-x, dy=p[i+1]-y, len=Math.hypot(dx,dy);
    for(;left<len;left+=step*rand(.58,1.46)) draw(x+left*dx/len,y+left*dy/len,dx/len,dy/len);
    left-=len;
  }
}
// 用不规则墨点形成局部的簇，不在整条山脊上均匀排点。
function moss(x,y,k,count,alpha=1,color='#17231b') {
  for(let i=0;i<count;i++) {
    const a=rand(0,tau), r=k*rnd();
    spot(x+r*Math.cos(a),y+r*.57*Math.sin(a),rand(.16,.7)*k**.38,
      rand(.12,.53)*k**.38,color,alpha*rand(.43,1),rand(-1,1));
  }
}
function freckle(p,k=1,density=.7,strength=.8) {
  along(p,1.6*k,(x,y)=>{
    if(rnd()<density) moss(x,y+bell()*k,rand(.65,2.9)*k,rand(3,12),strength);
  });
}
