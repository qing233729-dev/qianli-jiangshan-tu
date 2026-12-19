(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const view=$('view'), sheet=$('sheet'), mount=$('mount'), loading=$('loading');
  const dots=[...document.querySelectorAll('nav button')], locator=$('locator');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cameras=[[640,400,1],[688,185,2.44],[580,540,4.28],[641,689,4.21],[182,681,5.1],[412,720,3.9]];
  const cam={x:640,y:400,z:1};
  let touring=false,started=false,flat=false,flatPlaying=false,flatRaf=0,flatAt=0,flatLast=0,nextSpot=0;
  let vw,vh,fit,frame=0,selected=0,dimensions=0;
  const zoomMax=()=>Math.max(8,Math.min(18,4/fit));
  function limit(c) {
    c.z=clamp(c.z,1,zoomMax());
    const rx=Math.min(W/2,vw/(2*fit*c.z)),ry=Math.min(H/2,vh/(2*fit*c.z));
    c.x=clamp(c.x,rx,W-rx); c.y=clamp(c.y,ry,H-ry);
    return c;
  }
  function draw() {
    limit(cam);
    const k=fit*cam.z, w=W*k,h=H*k;
    const left=vw/2-cam.x*k, top=vh/2-cam.y*k;
    Object.assign(mount.style,{width:w+'px',height:h+'px',transform:'translate('+left+'px,'+top+'px)'});
    $('percent').textContent=Math.round(cam.z*100)+'%';
    $('less').disabled=cam.z<=1.001; $('more').disabled=cam.z>=zoomMax()-.001;
    const r=locator.querySelector('i').style;
    r.left=100*clamp(-left/w)+'%'; r.top=100*clamp(-top/h)+'%';
    r.width=100*clamp(vw/w)+'%'; r.height=100*clamp(vh/h)+'%';
    dots.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===(cam.z===1?0:selected))));
  }
  function resize(){
    cancelAnimationFrame(frame);
    vw=view.clientWidth; vh=view.clientHeight;
    fit=Math.max(.03,Math.min((vw-10)/W,(vh-10)/H));
    if(!dimensions++ && vh>vw*1.15) {
      cam.z=Math.min(3.6,(vh-10)/H/fit);
      selected=-1;
    }
    draw();
  }
  function set(target,id=-1,duration=0){
    if(flat)stopFlat();
    selected=id;
    limit(target);
    cancelAnimationFrame(frame);
    if(!duration||reduced.matches){Object.assign(cam,target);draw();return}
    const origin={...cam}, start=performance.now();
    function step(now){
      const u=clamp((now-start)/duration),t=ease(u);
      cam.x=mix(origin.x,target.x,t); cam.y=mix(origin.y,target.y,t);
      cam.z=origin.z*Math.pow(target.z/origin.z,t);
      draw();
      if(u<1) frame=requestAnimationFrame(step);
    }
    frame=requestAnimationFrame(step);
  }
  function locate(i){
    const [x,y,z]=cameras[i];
    set({x,y,z:i?Math.min(zoomMax(),z*Math.max(1,Math.min(2.2,vh/vw*1.25))):1},i,540);
  }
  function zoom(z,u=vw/2,v=vh/2,ms=0){
    z=clamp(z,1,zoomMax());
    const k=(1/cam.z-1/z)/fit;
    set({z,x:cam.x+(u-vw/2)*k,y:cam.y+(v-vh/2)*k},-1,ms);
  }
  dots.forEach((b,i)=>{b.onclick=()=>locate(i);b.title=b.textContent+' ('+i+')'});
  $('more').onclick=()=>zoom(cam.z*1.35,vw/2,vh/2,180);
  $('less').onclick=()=>zoom(cam.z/1.35,vw/2,vh/2,180);
  $('percent').onclick=()=>locate(0);
  $('notes').onclick=()=>$('info').showModal();
  $('info').onclick=e=>{
    const r=$('info').getBoundingClientRect();
    if(e.target===$('info')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) $('info').close();
  };
  function quiet(on) {
    document.body.classList.toggle('quiet',on);
    $('show').classList.remove('dim');
    if(on) setTimeout(()=>$('show').classList.add('dim'),2400);
    resize();
  }
  $('show').onclick=()=>quiet(false); $('hide').onclick=()=>quiet(true);

  view.addEventListener('wheel',e=>{
    e.preventDefault();
    const b=view.getBoundingClientRect();
    const dy=e.deltaY*(e.deltaMode?18:1);
    zoom(cam.z*Math.exp(-clamp(dy,-180,180)*.00159),e.clientX-b.left,e.clientY-b.top);
  },{passive:false});
  function doubleAt(x,y){
    if(cam.z>=2.4) locate(0); else zoom(3.6,x,y,340);
  }
  const active=new Map();
  let grip,tap;
  function contact(){
    const [a,b=a]=active.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1};
  }
  function grab(){
    if(active.size===0){grip=null;return}
    const g=contact();
    grip={...g,start:performance.now(),z:cam.z,px:cam.x+(g.x-vw/2)/(cam.z*fit),py:cam.y+(g.y-vh/2)/(cam.z*fit),moved:active.size>1};
  }
  function point(e){
    const r=view.getBoundingClientRect();
    return {x:e.clientX-r.left,y:e.clientY-r.top};
  }
  view.onpointerdown=e=>{
    if(e.button!==0) return;
    e.preventDefault();
    cancelAnimationFrame(frame);
    view.setPointerCapture(e.pointerId);
    active.set(e.pointerId,point(e)); view.classList.add('held');
    grab();
  };
  view.onpointermove=e=>{
    if(!active.has(e.pointerId)||!grip) return;
    active.set(e.pointerId,point(e));
    const g=contact();
    if(!grip.moved&&Math.hypot(g.x-grip.x,g.y-grip.y)<3) return;
    grip.moved=true;
    const z=clamp(grip.z*g.d/grip.d,1,zoomMax());
    set({x:grip.px-(g.x-vw/2)/(z*fit),y:grip.py-(g.y-vh/2)/(z*fit),z});
  };
  function release(e){
    if(!active.delete(e.pointerId)) return;
    const now=performance.now();
    if(e.type==='pointerup'&&grip&&!grip.moved&&now-grip.start<350){
      if(tap&&now-tap.t<340&&Math.hypot(tap.x-grip.x,tap.y-grip.y)<29){
        doubleAt(grip.x,grip.y); tap=null;
      } else tap={t:now,x:grip.x,y:grip.y};
    } else tap=null;
    if(!active.size) view.classList.remove('held');
    grab(); if(grip) grip.moved=true;
  }
  view.onpointerup=view.onpointercancel=view.onlostpointercapture=release;
  function moveTo(e){
    const b=locator.getBoundingClientRect();
    const z=cam.z<1.1?2.7:cam.z;
    set({z,x:W*(e.clientX-b.left)/b.width,y:H*(e.clientY-b.top)/b.height});
  }
  locator.onpointerdown=e=>{locator.setPointerCapture(e.pointerId);moveTo(e)};
  locator.onpointermove=e=>{if(locator.hasPointerCapture(e.pointerId))moveTo(e)};
  window.addEventListener('keydown',e=>{
    if(touring||$('info').open||e.ctrlKey||e.metaKey||e.altKey) return;
    const key=e.key.toLowerCase();
    if(key==='t') $('enter').click();
    else if(flat&&key==='escape')stopFlat();
    else if(flat&&key===' ')$('flatPlay').click();
    else if(key==='h') quiet(!document.body.classList.contains('quiet'));
    else if(key==='escape') quiet(false);
    else if(/^[0-5]$/.test(key)) locate(Number(key));
    else if(key==='+'||key==='=') zoom(cam.z*1.22);
    else if(key==='-') zoom(cam.z/1.22);
    else if(key.startsWith('arrow')) {
      const d=66/fit/cam.z;
      set({x:cam.x+d*((key==='arrowright')-(key==='arrowleft')),
        y:cam.y+d*((key==='arrowdown')-(key==='arrowup')),z:cam.z});
    } else return;
    e.preventDefault();
  });
  addEventListener('resize',resize); resize();

  const save=$('save');
  const labels=['铺绢 · 远岫','积墨 · 层峦','设色 · 村舍','分水 · 双瀑','点景 · 林岸','收笔 · 绢纹'];
  const small=matchMedia('(pointer:coarse) and (max-width:1100px)').matches;
  const scale=small?2:4;
  let didShow=false;
  function report(i,s){
    if(!didShow){
      $('wash').textContent=labels[i]; loading.querySelector('progress').value=i+.4;
    } else if(s>1.25) $('size').textContent='细绘 '+Math.round((i+1)*100/7)+'%';
  }
  function show(bitmap,s,done){
    sheet.width=bitmap.width;sheet.height=bitmap.height;
    sheet.getContext('2d',{alpha:false}).drawImage(bitmap,0,0);
    if(bitmap.close) bitmap.close();
    const mini=$('mini');
    mini.getContext('2d').drawImage(sheet,0,0,mini.width,mini.height);
    mount.style.visibility='visible';loading.style.display='none';
    didShow=true; document.body.dataset.state=done?'ready':'preview';
    if(done) {
      $('size').textContent=sheet.width+' × '+sheet.height;
      save.disabled=false;
      save.title='存画 · '+sheet.width+' × '+sheet.height+' PNG';
    }
  }
  save.onclick=()=>{
    save.disabled=true;
    $('size').textContent='正在保存';
    sheet.toBlob(blob=>{
      save.disabled=false;
      if(!blob){$('size').textContent='保存失败，请重试';return}
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download='千里江山图-双瀑溪桥.png'; a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      $('size').textContent=sheet.width+' × '+sheet.height;
    },'image/png');
  };
  async function fallback(){
    try {
      await paint(2,i=>report(i,2),surface=>show(surface,2,true),true);
    } catch(e) {
      if(!didShow) $('wash').textContent='绘制失败，请刷新重试';
      else {$('size').textContent='预览画幅';save.disabled=false}
      console.error(e);
    }
  }
  function start(){
    if(started)return;
    started=true;
    if(!window.Worker||!window.OffscreenCanvas) return fallback();
    const blob=new Blob([$('painter').textContent],{type:'text/javascript'});
    const url=URL.createObjectURL(blob);
    try{
      const worker=new Worker(url);
      worker.onmessage=({data})=>{
        if(data.bitmap) show(data.bitmap,data.s,data.s===scale);
        else report(data.step,data.s);
      };
      worker.onerror=()=>{worker.terminate();fallback()};
      worker.postMessage(scale);
    }catch{fallback()}
    finally{URL.revokeObjectURL(url)}
  }
  // 浏览器不具备三维上下文时，在原作上连续游览，所有静态操作仍保留。
  const flatRoute=[[640,400,1],[706,165,2.79],[643,348,3.19],[574,557,4.4],
    [641,682,5],[615,741,5.8],[403,721,4.12],[181,680,5],[238,626,3.2],[640,400,1]];
  function flatTick(now){
    if(!flat)return;
    if(flatPlaying&&didShow&&flatLast&&!document.hidden)flatAt+=clamp((now-flatLast)/8500,0,.02);
    flatLast=now;
    const step=flatAt%(flatRoute.length-1),i=Math.floor(step),t=ease(step-i);
    const [x,y,z]=flatRoute[i].map((n,k)=>mix(n,flatRoute[i+1][k],t));
    Object.assign(cam,{x,y,z});draw();
    if(flatPlaying)flatRaf=requestAnimationFrame(flatTick);
  }
  function stopFlat(){
    flat=flatPlaying=false;$('flatTrip').hidden=true;cancelAnimationFrame(flatRaf);
  }
  $('flatPlay').onclick=()=>{
    flatPlaying=!flatPlaying;flatLast=0;cancelAnimationFrame(flatRaf);
    $('flatPlay').textContent=flatPlaying?'暂停':'继续';
    if(flatPlaying)flatRaf=requestAnimationFrame(flatTick);
  };
  $('flatStop').onclick=stopFlat;
  function exit(){
    if(location.hash==='#tour'){
      if(history.state?.fromPainting) history.back();
      else history.replaceState(null,'',location.href.split('#')[0]);
    }
    tour.close();touring=false;resize();start();$('enter').focus({preventScroll:true});
  }
  const tour=createTour($,exit,()=>{
    exit();
    flat=true;flatPlaying=!reduced.matches;flatAt=flatLast=0;selected=-1;
    $('flatTrip').hidden=false;$('flatPlay').textContent=flatPlaying?'暂停':'继续';
    flatRaf=requestAnimationFrame(flatTick);
  });
  function navigate(){
    if(location.hash==='#tour'){
      if(touring)return;
      if($('info').open)$('info').close();
      stopFlat();cancelAnimationFrame(frame);
      touring=true;tour.open(nextSpot);nextSpot=0;
    }else if(touring)exit();
    else start();
  }
  $('enter').onclick=()=>{
    nextSpot=Math.max(0,selected);
    history.pushState({fromPainting:true},'','#tour');
    navigate();
  };
  addEventListener('hashchange',navigate);
  navigate();
})();
