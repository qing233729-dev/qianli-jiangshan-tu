function waters(){
  const pool=(x0,x1,z0,z1,h)=>river.quad([x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1],'#abc584',5);
  pool(-615,615,-615,615,0);
  pool(-17,13,-43,7.08,2.45);
  pool(-15,15,7,12.14,1.17);
  const foam=(x,y,z,r,n)=>{
    for(let j=0;j<n;j++) {
      const p=[x+range(-r,r),y,z+range(-r*.34,r*.58)];
      sprite(hazeMesh,p,range(.26,.96)*min(1,r),'#ffefc4',7,range(0,9),.44);
    }
    for(let j=0;j<n/3;j++){
      const p=[x+range(-r,r),y+.22,z+range(-.21,.52)];
      sprite(hazeMesh,p,range(.63,1.62)*min(1,r),'#ffeccc',11,range(0,8),1);
    }
  };
  function fall3D(x,z,y,h,w,out){
    // 水帘的横向偏移遵循抛体轨迹，沿流向给出独立的时间坐标。
    for(let k=0;k<2;k++){
      solid.grid(24,20,(u,v)=>{
        const Y=y-v*v*(h+.28);
        const X=x+(u-.5)*w*(1+.3*v*v)+v*.19*sin(6*u);
        const Z=z+out*v+.094*sin(u*15+.31*v)+.064*cos(u*27)+.13*k;
        const c=blend(rgb('#669583'),rgb('#ffedbb'),.58+.18*sin(37*u)+.24*cos(17*u)+.21*v);
        return solid.point([X,Y,Z],c,u+.07*k,v,4,h);
      });
    }
    foam(x,y-h,z+out,w*.73,h>5?68:29);
  }
  for(const [x,w,h] of falls){
    solid.quad([x-w/2,h,-46],[x+w/2,h,-46],[x+w/2,h,-41.35],[x-w/2,h,-41.35],'#becb9c',5);
    fall3D(x,-41.42,h,h-2.45,w,4.86);
  }
  for(const [z,y,h,centers] of [[7,2.45,1.28,[-6.1,.22,6.65]],[12.08,1.17,1.17,[-5.12,4.12]]]){
    for(const x of centers)fall3D(x,z,y,h,z===7?4.82:5.9,1.26);
    box(0,y*.5-.12,z-.13,28,y,.31,'#6a5930');
    for(let i=-14;i<=14;i+=1.12){
      if(centers.every(x=>abs(i-x)>(z===7?2.14:2.87)))
        stone(i,y-h-.31,z+.48,range(1.53,2.76),range(h+.42,h+2.52));
    }
  }
  foam(wheel[0],0,wheel[2],1.6,27);
}
function riverStones(){
  for(let j=0;j<410;j++){
    const x=range(-117,106),z=range(-30,36),y=height(x,z);
    if(y<-1.31||y>3.1||abs(z)<2.2&&abs(x)<15||abs(x+79)<9&&abs(z)<8)continue;
    const r=range(.63,3.33);
    stone(x,-.39,z,r,r*range(.62,1.44),range(.78,1.48));
  }
  for(let j=0;j<65;j++){
    const z=range(-37,-1),x=pick([-1,1])*range(5.89,10.51)-5*smooth(0,-40,z);
    const r=range(.51,2.6);
    stone(x,2.12,z,r,r*range(.75,1.67));
  }
  for(const [x,w,h] of [[-13.1,5.8,30.7],[-5.34,1.74,28.13],[.99,4.9,29.82]]){
    mountain(x,-43.23,h,1.36*w,3.4,'moss',0,0,0,1);
    for(let j=0;j<7;j++)sprite(solid,[x+range(-w,w)*.074,h-.42,-43.07],range(.3,.74),'#374331',3,unit()*6,.64);
  }
  for(let i=0;i<60;i++) {
    const z=range(3.4,20),r=range(.39,1.25);
    const x=-79-.11*max(z-3,0)+pick([-1,1])*(5.39+.19*max(z-10,0));
    stone(x,-.17,z,r,r*range(.51,1.33));
  }
  // 浅滩石分组点缀，只取临水的低处，不覆盖行走路线。
  const saved=state;
  for(let i=0;i<640;i++){
    const x=range(-105,98),z=range(16,42),y=height(x,z);
    if(y<-.95||y>.6||abs(x)<16||roadDist(x,z)<3)continue;
    const size=range(.45,1.2);
    for(let j=0;j<3;j++){
      const u=x+size*range(-.96,.96),v=z+size*range(-.74,.74),r=size*(1-.24*j);
      stone(u,-.35,v,r,r*range(.75,1.25),.81);
    }
  }
  state=saved;
}
function scenery(){
  state=1113;blocks.length=0;trunks.length=0;tufts.length=0;
  solid=mesh();river=mesh();hazeMesh=mesh();
  terrain();ranges();heights(solid);riverStones();waters();heights(solid);
  bridge();mill();grove3D();boatsAndBirds();
  const batches=[solid,river,hazeMesh];
  solid=river=hazeMesh=null;
  return batches;
}
