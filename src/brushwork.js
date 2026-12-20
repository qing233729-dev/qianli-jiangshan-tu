// One repeating, seed-stable set of washes for both landscapes. Channels
// are data, not opacity. Upload the bytes directly to avoid premultiplication.
// R: pigment pooling, G: tapered rock strokes, B: paired ripples, A: silk.
function makeBrushwork(gl) {
  const N=1024, tau=2*Math.PI, bytes=new Uint8ClampedArray(N*N*4);
  let seed=111312;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*random();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=N;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  function clear() {
    ctx.globalAlpha=1;
    ctx.fillStyle='#888';
    ctx.fillRect(0,0,N,N);
  }
  function store(channel) {
    const pixels=ctx.getImageData(0,0,N,N).data;
    for(let i=0;i<pixels.length;i+=4)bytes[i+channel]=pixels[i];
  }
  // Narrow at both ends. All wrapped copies share the same sampled path.
  function stroke(path, width, ink, strength, horizontal=false) {
    ctx.fillStyle=ink;
    ctx.globalAlpha=strength;
    const mid=path.length-1;
    ctx.beginPath();
    let left=N,right=0,top=N,bottom=0;
    for(const [x,y] of path) {
      left=Math.min(left,x-width);right=Math.max(right,x+width);
      top=Math.min(top,y-width);bottom=Math.max(bottom,y+width);
    }
    for(let ox=right>N?-N:0;ox<=(left<0?N:0);ox+=N) {
      for(let oy=bottom>N?-N:0;oy<=(top<0?N:0);oy+=N) {
        for(let i=0;i<=2*mid;i++) {
          const j=mid-Math.abs(mid-i), p=path[j];
          const v=j/mid, d=(i<mid?1:-1)*width*2*v*(1-v);
          const x=p[0]+ox+(horizontal?0:d), y=p[1]+oy+(horizontal?d:0);
          if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.closePath();
      }
    }
    ctx.fill();
  }
  clear();
  for(let i=0;i<1650;i++){
    const x=range(0,N), y=range(0,N), bend=range(-32,32), h=range(42,358);
    const path=Array.from({length:11},(_,j)=>{
      const t=j/10;
      return [x+bend*(.4*Math.sin(t*6)+t)+range(-2,2),y+t*h];
    });
    stroke(path,range(1.1,22),random()<.58?'#231c18':'#ffefd0',range(.06,.28));
  }
  // Successive rock shoulders. Dark double hooks on one side, a broken light
  // edge on the other, with pooled dots at occasional junctions.
  for(let i=0;i<112;i++) {
    const x=range(0,N), y=range(0,N), reach=range(24,87), fall=range(56,243);
    const wind=range(-33,29);
    for (let n=0;n<5;n++) {
      for (const side of [-1,1]){
        const w=side*reach*range(.27,.94),h=fall*range(.37,1.2);
        const line=Array.from({length:13},(_,j)=>{
          const t=j/12;
          return [x+wind*t+w*(1-(1-t)**3)+range(-1.4,1.4),
                  y+n*range(8,10)+h*(t**1.45)+range(-1.7,1.7)];
        });
        stroke(line,range(4.6,17),'#120e0b',.23);
        stroke(line,range(1,3.8),'#100e0a',range(.45,.91));
        stroke(line.map(([u,v])=>[u+side*2.7,v-1.6]),range(.8,3),'#fff5ca',.68);
      }
    }
    for(let j=0;j<range(6,23);j++){
      ctx.fillStyle=j%4?'#16130c':'#fff';
      ctx.globalAlpha=range(.39,.91);
      ctx.beginPath();
      ctx.ellipse(x+range(-23,23),y+range(-11,10),range(1,4),range(.9,3),range(-1,1),0,tau);
      ctx.fill();
    }
  }
  store(1);
  clear();
  for(let i=0;i<1440;i++){
    const x=range(0,N),y=range(0,N),span=range(36,188);
    const phase=range(0,tau),drift=range(-7,7);
    const p=Array.from({length:16},(_,j)=>{
      const t=j/15;
      return [x+t*span,y+Math.sin(t*6+phase)*2.4+t*drift+range(-.35,.35)];
    });
    stroke(p,range(1.1,4.4),'#221a11',range(.34,.81),true);
    stroke(p.map(([a,b])=>[a,b-2.6]),range(.9,3.3),'#fff',range(.38,.9),true);
  }
  store(2);

  // Periodic interpolated dye pools, from a few large bleeds down to flecks.
  const wash=new Float32Array(N*N).fill(128);
  for(let grid=8, amplitude=68;grid<=512;grid*=2,amplitude*=.74){
    const samples=Float32Array.from({length:grid*grid},()=>range(-amplitude,amplitude));
    const step=N/grid;
    for(let y=0;y<N;y++) {
      const row=Math.floor(y/step), a=row*grid,b=((row+1)%grid)*grid;
      const v=(y%step)/step, t=v*v*(3-2*v);
      for(let x=0;x<grid;x++) {
        const next=(x+1)%grid;
        const l=samples[a+x]*(1-t)+samples[b+x]*t;
        const r=samples[a+next]*(1-t)+samples[b+next]*t;
        for(let i=0;i<step;i++){
          const u=i/step;
          wash[y*N+x*step+i]+=l+(r-l)*u*u*(3-2*u);
        }
      }
    }
  }
  const warp=Float32Array.from({length:N},()=>range(-17,17));
  const weft=Float32Array.from({length:N},()=>range(-19,19));
  for(let y=0;y<N;y++) for(let x=0;x<N;x++) {
    const i=y*N+x;
    const raised=(x^y)&1;
    const yarn=raised?warp[x]+8:weft[y]-8;
    bytes[4*i]=wash[i]+range(-11,11);
    bytes[4*i+3]=128+yarn+warp[x]*.42+weft[y]*.47+(wash[i]-128)*.25+range(-42,42);
  }
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bytes.buffer));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  return tex;
}
