const panel=$('tour'),surface=$('world'),spots=[...$('tourSpots').children],scrub=$('scrub'),help=$('tourHelp');
const compact=matchMedia('(pointer:coarse) and (max-width:1100px)').matches;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let live=false,render,drawMap,raf=0,previous=0,at=0,time=0,mode='',cam={},stop=-1,noticeTimer;
let audio,audible=false,quality=1,slowTime=0,frames=0,sample=0;
const held=new Set(),pointers=new Map();
const stick={x:0,y:0},velocity={x:0,y:0,z:0};
let rise=0,sway=0,grab=null,stickId=null;
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
function notice(text,ms=3900){
  clearTimeout(noticeTimer);
  const el=$('tourNotice');
  el.textContent=text;el.style.opacity='1';
  noticeTimer=setTimeout(()=>el.style.opacity='0',ms);
}
function mark(i){
  if(i===stop)return;
  stop=i;spots.forEach((button,j)=>pressed(button,i===j));
}
function stopVelocity(){velocity.x=velocity.y=velocity.z=0}
function setMode(next){
  mode=panel.dataset.mode=next;
  const guided=mode==='guide';
  pressed($('playTour'),guided);pressed($('walk'),mode==='walk');pressed($('fly'),mode==='fly');
  $('playTour').querySelector('span').textContent=guided?'暂停':mode==='paused'?'继续':'导览';
  $('timeline').hidden=!(guided||mode==='paused');
  stopVelocity();
}
function visit(i){
  at=[0,46,28,23,85,108][i];
  cam=aim(...scenes[i]);
  setMode(i===3||i===5?'walk':'fly');
  mark(i);
  notice(['江上远眺','石青主峰','峡中双瀑','溪桥 · 往前过桥，向左看瀑','水磨 · 可切换徒步上岸','岸林 · 沿土路走向水磨'][i],2800);
}
function progress(){
  const c=guide(at);
  cam=c;mark(c.stop);
  const clock=floor(at),label=floor(clock/60)+':'+String(clock%60).padStart(2,'0');
  if($('guideTime').textContent!==label)$('guideTime').textContent=label;
  if(+scrub.value!==Math.round(at*10)/10)scrub.value=at;
  scrub.style.setProperty('--progress',100*at/duration+'%');
}
function toggle(){
  if(mode==='guide'){setMode('paused');return}
  if(mode!=='paused'&&stop<0){
    let d=Infinity;
    for(const [t,,x,y,z] of route){
      const dist=hypot(x-cam.x,y-cam.y,z-cam.z);
      if(dist<d){d=dist;at=t}
    }
  }
  setMode('guide');progress();
}
function walk(){
  if(mode==='walk')return;
  if(cam.z>46&&abs(cam.x)<46||cam.y>32||cam.z<-17&&abs(cam.x)<14)return visit(3);
  land(cam);setMode('walk');mark(-1);
  notice(compact?'左手移动，右手拖动看四周':'沿路步行 · WASD 移动，Shift 加速');
}
function fly(){
  if(mode==='fly')return;
  setMode('fly');mark(-1);
  notice(compact?'用右侧箭头升降，拖动看四周':'自由飞览 · E 升，Q 降，Shift 加速');
}
function takeOver(){
  if(mode==='guide'||mode==='paused')setMode('fly');
  mark(-1);$('tourNotice').style.opacity='0';
}
function chart(show){
  if(show&&!drawMap)drawMap=makeMap($('tourMap'));
  $('mapPanel').hidden=!show;pressed($('chart'),show);
}
function clean(show){
  panel.classList.toggle('clear',show);
  if(show){chart(false);releaseInputs();surface.focus({preventScroll:true})}
}
function releaseStick(){
  stick.x=stick.y=0;stickId=null;
  $('joystick').firstElementChild.style.transform='';
}
function releaseInputs(){
  pointers.clear();held.clear();rise=0;grab=null;releaseStick();stopVelocity();
}
function soundState(){
  if(!audio)return;
  if(live&&audible&&!document.hidden)audio.ctx.resume().catch(()=>notice('浏览器未能启用水声'));
  else audio.ctx.suspend();
}
$('sound').onclick=()=>{
  try{
    if(!audio)audio=soundscape();
    audible=!audible;pressed($('sound'),audible);
    $('sound').title=audible?'关闭水声':'开启水声';soundState();
  }catch{notice('此浏览器未能启用音频')}
};
$('playTour').onclick=toggle;$('walk').onclick=walk;$('fly').onclick=fly;
$('leave').onclick=exit;
$('chart').onclick=()=>chart($('mapPanel').hidden);
$('clearView').onclick=()=>clean(true);$('restoreTour').onclick=()=>clean(false);
$('guideHelp').onclick=()=>{releaseInputs();help.showModal()};
help.onclick=e=>{
  const r=help.getBoundingClientRect();
  if(e.target===help&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))help.close();
};
spots.forEach((button,i)=>{
  button.title=button.textContent+' ('+i+')';
  button.onclick=()=>visit(i);
});
scrub.oninput=()=>{at=+scrub.value;progress()};
scrub.onchange=()=>surface.focus({preventScroll:true});

function update(dt){
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
  const turn=axis('arrowright','arrowleft'),tilt=axis('arrowup','arrowdown');
  let u=stick.x+axis('d','a'),v=-stick.y+axis('w','s'),w=rise+axis('e','q');
  if(turn||tilt||u||v||w)takeOver();
  if(mode==='guide'){
    at=(at+dt)%duration;progress();
    return;
  }
  if(mode==='paused')return;
  cam.yaw+=dt*turn*1.55;
  cam.pitch=clamp(cam.pitch+dt*tilt*1.26,-1.44,1.44);
  const flying=mode==='fly',fast=held.has('shift');
  const power=(flying?(fast?25:8.4):(fast?5.2:2.74))/max(1,hypot(u,v,w));
  const k=1-Math.exp(-dt*14),p=flying?cam.pitch:0;
  velocity.x=mix(velocity.x,(u*cos(cam.yaw)+v*sin(cam.yaw)*cos(p))*power,k);
  velocity.z=mix(velocity.z,(u*sin(cam.yaw)-v*cos(cam.yaw)*cos(p))*power,k);
  velocity.y=mix(velocity.y,flying?(v*sin(p)+w)*power:0,k);
  const step=hypot(velocity.x,velocity.z)*dt;
  if(step>.00001||abs(velocity.y)>.001){
    const x=cam.x,z=cam.z;
    travel(cam,mode,velocity.x*dt,velocity.y*dt,velocity.z*dt);
    if(!flying)sway+=hypot(x-cam.x,z-cam.z)*4.38;
  }
}
function tick(now){
  if(!live||document.hidden)return;
  const delta=previous?(now-previous)*.001:0;
  previous=now;
  const dt=min(.1,delta);
  if(!help.open){
    update(mode==='guide'?min(.35,delta):dt);time+=dt;
    const bob=mode==='walk'&&!reduce.matches ? .027*sin(sway)*min(1,hypot(velocity.x,velocity.z)/2) : 0;
    render({...cam,y:cam.y+bob},time,quality);
    if(!$('mapPanel').hidden)drawMap(cam);
    if(audible&&frames%6===0)audio.update(cam,time);
    if(delta>0&&delta<.5){
      sample+=delta;frames++;
      if(sample>2.1){
        const fps=frames/sample;
        if(fps<34&&quality>.59){quality=max(.57,quality-.15);slowTime=0}
        else if(fps>54&&quality<1&&(slowTime+=sample)>8){quality=min(1,quality+.1);slowTime=0}
        frames=sample=0;
      }
    }
  }
  raf=requestAnimationFrame(tick);
}
function bindHold(id,direction){
  const control=$(id);
  control.onpointerdown=e=>{
    e.preventDefault();control.setPointerCapture(e.pointerId);
    takeOver();rise=direction;
  };
  control.onpointerup=control.onpointercancel=control.onlostpointercapture=()=>{rise=0};
}
bindHold('rise',1);bindHold('drop',-1);
const joy=$('joystick');
function dragStick(e){
  if(stickId!==e.pointerId)return;
  const r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const d=max(29,hypot(x,y));stick.x=x/d;stick.y=y/d;
  joy.firstElementChild.style.transform='translate('+stick.x*29+'px,'+stick.y*29+'px)';
}
joy.onpointerdown=e=>{
  e.preventDefault();stickId=e.pointerId;joy.setPointerCapture(stickId);takeOver();dragStick(e);
};
joy.onpointermove=dragStick;joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=releaseStick;
function grip(){
  if(!pointers.size){grab=null;return}
  const [p,q=p]=pointers.values();
  grab={x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:max(1,hypot(q.x-p.x,q.y-p.y)),...angles()};
}
function angles(){return {yaw:cam.yaw,pitch:cam.pitch,fov:cam.fov}}
surface.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return;
  e.preventDefault();surface.focus({preventScroll:true});surface.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});grip();
};
surface.onpointermove=e=>{
  if(!pointers.has(e.pointerId)||!grab)return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const [p,q=p]=pointers.values(),dx=(p.x+q.x)/2-grab.x,dy=(p.y+q.y)/2-grab.y;
  if(p===q&&hypot(dx,dy)<2)return;
  takeOver();
  const k=2.26*grab.fov/min(surface.clientWidth,surface.clientHeight);
  cam.yaw=grab.yaw+dx*k;cam.pitch=clamp(grab.pitch-dy*k,-1.44,1.44);
  if(p!==q)cam.fov=clamp(grab.fov*grab.d/max(1,hypot(q.x-p.x,q.y-p.y)),.42,1.52);
};
surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>{pointers.delete(e.pointerId);grip()};
surface.addEventListener('wheel',e=>{
  e.preventDefault();takeOver();
  cam.fov=clamp(cam.fov*Math.exp(clamp(e.deltaY*(e.deltaMode?18:1),-200,200)*.00144),.42,1.52);
},{passive:false});

const moves=['arrowup','arrowdown','arrowleft','arrowright','a','s','w','d','e','q','shift'];
addEventListener('keydown',e=>{
  if(!live||help.open||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(e.target===scrub&&k.startsWith('arrow'))return;
  if(moves.includes(k)){
    if((k==='q'||k==='e')&&mode==='walk')fly();
    held.add(k);
  }else if(e.repeat)return;
  else if(k==='escape'){
    if(panel.classList.contains('clear'))clean(false);
    else if(!$('mapPanel').hidden)chart(false);
    else exit();
  }else if(k==='h')clean(!panel.classList.contains('clear'));
  else if(k==='m')chart($('mapPanel').hidden);
  else if(k===' ')toggle();
  else if(k==='f')mode==='walk'?fly():walk();
  else if(/^[0-5]$/.test(k))visit(+k);
  else return;
  e.preventDefault();
});
addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
addEventListener('blur',releaseInputs);
document.addEventListener('visibilitychange',()=>{
  if(!live)return;
  releaseInputs();soundState();cancelAnimationFrame(raf);previous=0;
  if(!document.hidden)raf=requestAnimationFrame(tick);
});
let opening=0;
function close(){
  opening++;live=false;cancelAnimationFrame(raf);soundState();releaseInputs();
  if(help.open)help.close();
  panel.hidden=true;document.body.classList.remove('in-tour');
  for(const el of document.querySelectorAll('body > header,body > footer,#view,#show'))el.inert=false;
}
function open(index){
  const serial=++opening;
  panel.hidden=false;$('tourLoading').hidden=false;
  document.body.classList.add('in-tour');
  for(const el of document.querySelectorAll('body > header,body > footer,#view,#show'))el.inert=true;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(serial!==opening)return;
    try{
      if(!render){
        const gl=surface.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
        if(!gl||gl.isContextLost())return fallback();
        render=renderer(gl,compact);
      }
      live=true;time=at=previous=0;sample=frames=0;
      clean(false);chart(false);
      surface.focus({preventScroll:true});soundState();
      if(index>0||reduce.matches)visit(max(index,0));
      else {
        setMode('guide');progress();
        notice(compact?'拖动转向 · 左侧摇杆移动':'拖动转向 · WASD 移动 · 滚轮拉近 · 空格暂停',5900);
      }
      render(cam,time,quality);$('tourLoading').hidden=true;
      raf=requestAnimationFrame(tick);
    }catch(e){console.warn('入画',e);fallback()}
  }));
}
surface.addEventListener('webglcontextlost',e=>{
  e.preventDefault();render=drawMap=null;
  if(live)fallback();
});
return {open,close};
