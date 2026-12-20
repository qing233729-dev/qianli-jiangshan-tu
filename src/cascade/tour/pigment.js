// 云气、颗粒及点叶纹理。山石、水纹和绢丝使用两处游览共用的笔触。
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
  // Unit 1 is the shared packed stroke texture, uploaded by the renderer.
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
  return [g.canvas,null,l.canvas];
}
