// 地图从同一份高程表上色，在图上用朱砂标出朝向。坐标范围特意留出江面。
const mapX=x=>300+x*2.18,mapZ=z=>252+z*2.12;
const markers=[[7,79],[16,-83],[-6,-35],[0,1],[-80,0],[-40,16]];
function makeMap(el) {
  const background=document.createElement('canvas');
  background.width=600;background.height=520;
  const c=background.getContext('2d');
  const layer=c.createImageData(600,520);
  for(let v=0;v<520;v++)for(let u=0;u<600;u++){
    const x=(u-300)/2.18,z=(v-252)/2.12,i=(v*600+u)*4;
    const h=height(x,z),water=h<(abs(x)<12&&z<7?2.45:0);
    let tone=water?rgb('#b6b886'):blend(rgb('#d1aa6e'),rgb('#788649'),smooth(2.4,7,h));
    if(h>7)tone=blend(tone,rgb('#357386'),smooth(7,40,h));
    const relief=clamp((height(x+.65,z+.34)-h)/4,-.27,.27);
    for(let j=0;j<3;j++)layer.data[i+j]=255*tone[j]*(1+relief+grain(u,v)*.071);
    layer.data[i+3]=255;
  }
  c.putImageData(layer,0,0);
  function trace(pts,color,w,dash=[]){
    c.beginPath();c.setLineDash(dash);
    pts.forEach(([x,z])=>c.lineTo(mapX(x),mapZ(z)));
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  const line=[];
  for(let i=0;i<=duration;i++){const {x,z}=guide(i);line.push([x,z])}
  trace(road,'#fae7af',5);trace(line,'#fff6d9',2,[7,5]);
  trace([[-15,0],[15,0]],'#6e3623',6);
  c.font='26px SimSun,serif';
  c.textAlign='center';c.textBaseline='middle';
  for(const [i,[x,z]] of markers.entries()){
    const a=mapX(x),b=mapZ(z);
    c.fillStyle='#11261ee5';c.fillRect(a-37,b-21,74,42);
    c.fillStyle='#f7dfaa';c.fillText(spots[i].textContent,a,b+1);
  }
  c.fillStyle='#23271c';c.fillText('北',557,55);
  c.beginPath();c.moveTo(557,9);c.lineTo(548,34);c.lineTo(557,29);c.lineTo(566,34);c.fill();
  const g=el.getContext('2d');
  el.onclick=e=>{
    const b=el.getBoundingClientRect(),x=(e.clientX-b.left)*600/b.width,z=(e.clientY-b.top)*520/b.height;
    const i=markers.findIndex(([a,d])=>abs(x-mapX(a))<42&&abs(z-mapZ(d))<28);
    if(i>=0){visit(i);chart(false)}
  };
  return cam=>{
    g.drawImage(background,0,0);
    g.save();g.translate(mapX(cam.x),mapZ(cam.z));g.rotate(cam.yaw);
    g.beginPath();g.moveTo(0,-19);g.lineTo(-12,12);g.lineTo(0,7);g.lineTo(12,12);g.closePath();
    g.fillStyle='#b43317';g.fill();g.lineWidth=3;g.strokeStyle='#ffebc2';g.stroke();g.restore();
  };
}

// 水声由带通噪声叠成。离水越近，高频的水花越明显。
function soundscape(){
  const ctx=new AudioContext(),master=ctx.createGain();
  master.gain.value=.43;master.connect(ctx.destination);
  const buffer=ctx.createBuffer(2,ctx.sampleRate*3,ctx.sampleRate);
  for(let i=0;i<2;i++){
    const channel=buffer.getChannelData(i);
    for(let j=0;j<channel.length;j++)channel[j]=range(-1,1);
  }
  function voice(f) {
    const src=ctx.createBufferSource(),pass=ctx.createBiquadFilter(),vol=ctx.createGain();
    src.buffer=buffer;src.loop=true;pass.type='bandpass';pass.frequency.value=f;pass.Q.value=.42;
    vol.gain.value=.01;src.connect(pass);pass.connect(vol);vol.connect(master);src.start(0,unit()*2);
    return vol.gain;
  }
  const low=voice(180),stream=voice(1140),fine=voice(4300);
  return {ctx,update({x,y,z},t){
    const distance=min(hypot(x+5,(y-9)*.65,z+36),hypot(x,y-2,z-9)*1.65,hypot(x+81,y-2,z-2)*2.1);
    const power=1/(1+.013*distance*distance);
    low.setTargetAtTime(.11+.36*power,ctx.currentTime,.43);
    stream.setTargetAtTime(.032+.18*power,ctx.currentTime,.26);
    fine.setTargetAtTime(.006+(.049+.013*sin(t*4.1))*power,ctx.currentTime,.34);
  }};
}
