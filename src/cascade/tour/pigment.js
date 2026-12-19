// 四种小幅笔触都在启动时生成。山石笔路顺母线展开，头尾相接。
function paintTiles() {
  const tile=n=>{const c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d')};
  const N=512,g=tile(N),img=g.createImageData(N,N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=(y*N+x)*4;
    let f=0;
    for(let j=8,p=.58;j<=256;j*=2,p*=.63)f+=p*grain(x/N*j,y/N*j,j);
    img.data[i]=128+f*105;
    img.data[i+1]=128+grain(x/4,y/4,128)*125;
    img.data[i+2]=unit()*255;
    img.data[i+3]=255;
  }
  g.putImageData(img,0,0);
  const b=tile(1024);
  b.fillStyle='#808080'; b.fillRect(0,0,1024,1024);
  function stroke(line,w,tone,a,off=0){
    b.fillStyle=tone;b.globalAlpha=a;
    b.beginPath();
    for(let side of [1,-1])for(let i=0;i<line.length;i++) {
      const idx=side===1?i:line.length-1-i;
      const [x,y]=line[idx],dx=w*sin(idx/(line.length-1)*PI)*side*.5+off;
      b.lineTo(x+dx,y);
    }
    b.fill();
  }
  for(let i=0;i<2250;i++){
    const x=range(-80,1104),y=range(-320,1000),h=range(50,520),dx=range(-59,50);
    const p=Array.from({length:14},(_,j)=>{
      const f=j/13;
      return [x+dx*f+grain(x/24,(y+f*h)/170)*19+range(-1.3,1.3),y+f*h];
    });
    stroke(p,pick([range(.8,4),range(6,32)]),pick(['#090909','#fff']),range(.04,.18));
  }
  for(let i=0;i<145;i++){
    const u=range(-30,1050),v=range(-90,965),span=range(40,200);
    let k=0;
    for(let n=0;n<range(2,6);n++){
      k+=range(3,13);
      for(const s of [-1,1]){
        const h=range(.28,.99)*span,w=s*range(8,46);
        const line=Array.from({length:10},(_,j)=>{
          const f=j/9;
          return [u+w*(1-pow(1-f,2))+grain(u,v+f*4)*6+range(-2,2),v+k+h*pow(f,1.18)+range(-3,3)];
        });
        stroke(line,range(3,13),'#080808',.20);
        stroke(line,range(1.1,3.6),'#030303',range(.45,.87));
        stroke(line,range(.7,2.2),'#fff',.48,range(1.5,4));
      }
    }
    for(let j=0;j<18;j++) {
      b.fillStyle=j%5?'#000':'#fff';b.globalAlpha=range(.26,.86);b.beginPath();
      b.ellipse(u+range(-16,16),v+range(-6,10),range(.8,4),range(.9,3),range(-1,1),0,tau);b.fill();
    }
  }
  for(let i=0;i<24000;i++){
    b.globalAlpha=range(.02,.31);b.fillStyle=unit()<.53?'#151515':'#fff';
    b.fillRect(unit()*1024,unit()*1024,range(.5,2.1),range(.6,4.5));
  }
  // 每团树叶用小枝连接，叶片分墨底、石绿、提白三层。
  const l=tile(256);
  for(let i=0;i<30;i++) {
    const a=i*2.4,r=sqrt(unit())*95,x=128+r*cos(a),y=128+r*sin(a)*.84;
    l.lineWidth=1.4;l.strokeStyle='#403029';
    l.beginPath();l.moveTo(128,136);l.quadraticCurveTo(x-9,y+24,x,y);l.stroke();
    for(let j=0;j<46;j++){
      const q=unit()*tau,f=sqrt(unit()),u=x+cos(q)*f*31,v=y+sin(q)*f*23;
      const size=range(2.1,8),turn=range(-1.7,1.7);
      l.fillStyle='#171f19';l.beginPath();l.ellipse(u,v,size,size*.64,turn,0,tau);l.fill();
      l.fillStyle=pick(['#4f6052','#797666','#a2ac8d','#c8b875','#989c79','#f9eabb']);
      l.beginPath();l.ellipse(u,v-1,size*.78,size*.44,turn,0,tau);l.fill();
    }
  }
  return [g.canvas,b.canvas,l.canvas];
}
