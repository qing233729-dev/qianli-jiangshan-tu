// 相机和视线落点各走一根三次样条。最后一段接回第一段，循江往复。
const degree=PI/180,eyeLevel=1.62;
function aim(a,b,c,x,y,z,fov=62){
  return {x:a,y:b,z:c,yaw:atan2(x-a,c-z),pitch:atan2(y-b,hypot(a-x,c-z)),fov:fov*degree};
}
const scenes=[
  [5,31,90,0,27,-12,56],
  [-3,40,-15,12,62,-71,62],
  [-1.4,8,-7,-5.3,14.6,-39,60],
  [-13,bridgeY(-13)+eyeLevel,0,14,8.25,0,68],
  [-76,5.25,14.3,-79,5.35,0,64],
  [-38,7.57,16,-56,7.2,11,65]
];
const route=[
  // 秒、景点、视点、注视点、垂直视角
  [0,0,...scenes[0]],
  [7,0, 2,20,63,  -1,20,-15,55],
  [14,3,-4,10.7,31,  0,9.6,-3,57],
  [19,3,-2.6,8.4,14, -1,8.6,-4,65],
  [23,3,0,10.1,1, -3,10.8,-28,65],
  [28,2,-1.6,7,-14, -5,13,-40,66],
  [33,2,-3.7,9.8,-24, -5.7,15,-40,68],
  [39,2,-7,23,-22, -5.7,25,-41,65],
  [46,1,-5,42,-16, 10,63,-74,61],
  [54,1,-23,58,-10, 12,66,-76,58],
  [61,1,-51,57,-3, 1,46,-62,59],
  [67,5,-64,44,21, -45,13,-8,61],
  [73,5,-72,26,36, -66,5,3,57],
  [79,4,-78,10,29, -79,5,-1,55],
  [85,4,-78,5.3,14.8, -80,5.4,.2,62],
  [89,4,-80,4,10.4, -81,3.69,1,64],
  [95,4,-82,7.8,20, -79,6,0,64],
  [101,5,-78,12,41, -53,7,11,63],
  [108,5,-55,13.4,55, -27,11,8,59],
  [116,0,-26,21,73, -6,23,-10,57],
  [124,0,...scenes[0]]
];
const duration=route.at(-1)[0];
function guide(t){
  t=(t%duration+duration)%duration;
  const i=route.findIndex(r=>r[0]>t)-1,n=route.length-1;
  const a=route[(i+n-1)%n],b=route[i],c=route[i+1],d=route[(i+2)%n];
  const span=c[0]-b[0],f=(t-b[0])/span;
  const p=b.slice(2).map((v,j)=>{
    const k=j+2,delta=c[k]-v;
    const start=span*(c[k]-a[k])/(c[0]-a[0]+(i===0?duration:0));
    const end=span*(d[k]-v)/(d[0]-b[0]+(i===n-1?duration:0));
    return v+delta*ease(f)+f*(1-f)*((1-f)*start-f*end);
  });
  return {...aim(...p),stop:f<.56?b[1]:c[1]};
}
function deck(x,z){
  if(abs(x)<=15.25&&abs(z)<1.12)return bridgeY(x);
  if(x>=-89&&x<=-69&&z>=-8.36&&z<=.56)return 6;
  return null;
}
const inBox=(x,z,[a,b,w,d],margin=0)=>abs(x-a)<w+margin&&abs(z-b)<d+margin;
function walkFloor(x,z){
  if(blocks.some(b=>inBox(x,z,b,.09)))return null;
  const plank=deck(x,z);
  if(plank!==null)return plank;
  if(abs(x)<15.22&&abs(z)<1.81||x>-89.2&&x<-68.8&&z>.55&&z<1.16)return null;
  if(trunks.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r))return null;
  const h=height(x,z);
  if(h<3.12||h>9.6||steep(x,z,h))return null;
  return h;
}
function land(cam) {
  // 在步行范围外切换时，寻找最近的岸路、桥面或栈廊落脚点。
  const level=walkFloor(cam.x,cam.z);
  if(level!==null){
    cam.y=level+eyeLevel;
  }else{
    let best=Infinity,foot;
    for(const [x,z] of [[clamp(cam.x,-88.5,-69),0],...road]){
      const d=hypot(cam.x-x,cam.z-z);
      const y=walkFloor(x,z);
      if(d<best&&y!==null){foot={x,z,y:y+eyeLevel};best=d}
    }
    const bx=clamp(cam.x,-14.5,14.5);
    if(hypot(cam.x-bx,cam.z)<best)foot={x:bx,z:0,y:bridgeY(bx)+eyeLevel};
    Object.assign(cam,foot);
  }
  cam.pitch=clamp(cam.pitch,-.26,.26);cam.fov=68*degree;
}
function flightFloor(x,z){
  let h=max(height(x,z),x>-17&&x<13&&z<7.1&&z>-43?2.45:z<12.15&&z>=7&&abs(x)<15?1.17:0);
  if(abs(x)<15.66&&abs(z)<1.96)h=max(h,bridgeY(x)+1.08);
  if(abs(x+79)<10.36&&z<1.28&&z>-8.56)h=max(h,7.1);
  for(const box of blocks)if(inBox(x,z,box,1.02))h=max(h,box[4]);
  if(abs(z-wheel[2])<1.1&&abs(x-wheel[0])<3.23)h=max(h,5.7);
  return h+.94;
}
function travel(cam,mode,dx,dy,dz){
  const count=Math.ceil(hypot(dx,dy,dz)/.105);
  for(let i=0;i<count;i++){
    const x=clamp(cam.x+dx/count,-116,116),z=clamp(cam.z+dz/count,-98,114);
    if(mode==='walk'){
      for(const [a,b] of [[x,z],[x,cam.z],[cam.x,z]]){
        const floor=walkFloor(a,b);
        if(floor===null||abs(floor+eyeLevel-cam.y)>.25)continue;
        cam.x=a;cam.z=b;cam.y=floor+eyeLevel;break;
      }
    }else{
      const y=clamp(cam.y+dy/count,.94,126);
      // 平缓的坡面随地形抬升，陡壁与屋檐处允许贴边平移。
      for(const [a,b] of [[x,z],[x,cam.z],[cam.x,z],[cam.x,cam.z]]){
        const floor=flightFloor(a,b);
        if(floor>y+.45&&(a!==cam.x||b!==cam.z))continue;
        cam.x=a;cam.z=b;cam.y=max(y,floor);break;
      }
    }
  }
}
