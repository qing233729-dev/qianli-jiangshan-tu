const bridgeY=x=>6+1.44*max(0,1-(x/15)**2);
const wheel=[-81,2.61,1.85],falls=[[-7.9,2.57,27.8],[-3.2,1.84,27.25]];
const road=[[-68,1],[-64,3],[-60,8],[-52,11],[-46,14.7],[-36,16.4],[-28,13],[-22,6],[-18,1],[-15,0],
            [15,0],[19,0],[22,2],[27,6],[35,10],[44,11],[51,7],[57,1],[60,-7],[67,-12],[75,-12]];
const roadDist=(x,z)=>{
  let d=Infinity;
  for(let i=1;i<road.length;i++){
    const [a,b]=road[i-1],[c,e]=road[i];
    if(x<min(a,c)-6||x>max(a,c)+6) continue;
    const u=c-a,v=e-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v));
    d=min(d,(x-a-u*t)**2+(z-b-v*t)**2);
  }
  return sqrt(d);
};
function bank(x,z){
  const shore=26+4*sin(x*.16)+4*cos(x*.093)+8*sin(.08*x)**2+3*grain(x/10,z/8);
  const bay=abs(x+smooth(2,-40,z)*5)-10.75-sin(z*.23)-max(0,z-5)*.34+.83*grain(x/3,z/4);
  const canal=abs(x+79+.11*max(z-3,0))-6.5-.23*max(z-10,0)+.64*sin(z*.53);
  const d=min(shore-z,max(bay,-z-43),max(canal,-z-11),133-abs(x));
  let top=5.95+(1.9*grain(x/19,z/14)+.46*grain(x/5,z/6)+.24*grain(x*.7,z*.7))
    *smooth(1.2,5,roadDist(x,z))*smooth(0,6,abs(x)-15+abs(z));
  if(abs(x+79)<28&&abs(z)<22)top=mix(5.9,top,smooth(14,22,max(abs(x+79)*.75,abs(z))));
  top-=smooth(8,32,z)*2.8*smooth(1,5,roadDist(x,z));
  return mix(-2.3,top,smooth(-2,2.84,d));
}

// 同步栅格化可碰撞的三角形。在山顶、断崖和坡脚使用与画面相同的表面高度。
const pitch=4,cols=280*pitch+1,rows=172*pitch+1;
const groundY=new Float32Array(rows*cols);
function heights(m){
  groundY.fill(-2);
  const v=m.verts;
  for(let i=0;i<m.index.length;i+=3) {
    const a=m.index[i]*10,b=m.index[i+1]*10,c=m.index[i+2]*10;
    const x=(v[a]+140)*pitch,z=(v[a+2]+108)*pitch,u=(v[b]-v[a])*pitch,r=(v[b+2]-v[a+2])*pitch;
    const s=(v[c]-v[a])*pitch,t=(v[c+2]-v[a+2])*pitch,det=u*t-r*s;
    if(abs(det)<.00001)continue;
    const xmin=max(0,Math.ceil(x+min(0,u,s))),xmax=min(cols-1,floor(x+max(0,u,s)));
    const zmin=max(0,Math.ceil(z+min(0,r,t))),zmax=min(rows-1,floor(z+max(0,r,t)));
    for(let j=zmin;j<=zmax;j++)for(let k=xmin;k<=xmax;k++){
      const f=((k-x)*t-(j-z)*s)/det,g=((j-z)*u-(k-x)*r)/det;
      if(f>=-.00001&&g>=-.00001&&f+g<1.00001){
        const h=v[a+1]+(v[b+1]-v[a+1])*f+(v[c+1]-v[a+1])*g;
        const id=j*cols+k;
        groundY[id]=max(groundY[id],h);
      }
    }
  }
}
function height(x,z){
  const u=(x+140)*pitch,v=(z+108)*pitch;
  if(u<0||v<0||u>=cols-1||v>=rows-1)return -2;
  const i=floor(v)*cols+floor(u),a=u-floor(u),b=v-floor(v);
  return mix(mix(groundY[i],groundY[i+1],a),mix(groundY[i+cols],groundY[i+cols+1],a),b);
}
function terrain(){
  solid.grid(360,220,(u,v)=>{
    const x=mix(-144,144,u),z=mix(-116,60,v),h=bank(x,z),d=roadDist(x,z);
    const light=(bank(x+.24,z)-bank(x-.24,z))*.14;
    const g=.52+.33*grain(x/7,z/6)+.17*grain(x*.33,z*.36);
    const grass=blend(rgb('#486538'),rgb('#ada64c'),g);
    let color=blend(rgb('#88532f'),rgb('#c99556'),smooth(-2,4.7,h));
    color=blend(color,grass,smooth(2.6,5.45,h+sin(.28*z)*.5));
    color=blend(color,rgb('#dbb577'),(1-smooth(.72,1.8,d+grain(x,z)*.34))*smooth(12,15,abs(x)));
    return solid.point([x,h,z],mul(color,.98+light+.08*grain(x*.28,z)),x,z,2);
  });
}

function mountain(x,z,h,rx,rz,name='blue',tilt=0,back=0,y=-2,detail=1) {
  const colors=pigments[name].map(rgb);
  const offset=range(0,48),a=range(0,tau),curl=range(-1,1);
  const n=detail===2?46:detail?30:10, m=detail===2?38:detail?24:7;
  const steps=[0,.11,.27,.53,.78,1];
  solid.grid(n,m,(u,v,i,j)=>{
    const ang=u*tau,dx=cos(ang),dz=sin(ang);
    const rough=grain(dx*3+offset+v*2,dz*3+v*1.75);
    const ridge=.105*sin(5*ang+v*3+a)+.054*sin(9*ang-1.8*v)+.031*sin(17*ang+a+v*4);
    const tall=detail?smooth(12,36,h):0;
    const shelf=Math.exp(-(((v-.28-.13*cos(a))/.111)**2));
    const cap=(.74+.26*sin(a*8))*.32;
    const r=(pow(v,.62-cap*tall)*.71+pow(v,2.42)*.29)*
      (1+ridge+.15*rough+.036*grain(dx*9+offset,dz*9+v*6)+tall*shelf*(.16+.17*cos(ang+a)));
    const run=sin(v*PI);
    const X=x+tilt*(1-v)+rx*(r*dx+.16*curl*run+.079*sin(9*v+a)*run);
    const Z=z+back*(1-v)+rz*(r*dz+.11*run*cos(a+v*4));
    const Y=y+h*(1-v+.045*run*grain(dx*2+v*5,dz*2+offset)+.011*run*grain(dx*7+v*22,dz*9));
    const f=clamp(v+.092*rough+.11*ridge-.054*sin(ang*4+a+v*6)+.082*dx-.048*run,0,.999);
    let layer=0;
    while(f>steps[layer+1])layer++;
    let color=blend(colors[layer],colors[layer+1],smooth(steps[layer],steps[layer+1],f));
    const light=.995-.138*dx+.05*dz+.073*rough+.097*sin(5*ang+v*3+a)+.062*sin(9*ang-1.8*v)+.034*sin(17*ang+a+v*4);
    color=mul(color,light+.04*grain(dx*13,dz*13+v*11));
    if(detail&&v<.71&&i>0&&j>0&&(rough>.43||ridge>.085||j<=2)&&
       grain(dx*4+offset+v*7,dz*3+v*5)>(j<=2?.07:.23)&&grain(i*8,j*6)>-.12)
      tufts.push([[X,Y,Z],min(h*.021,.73)*(.76+.37*sin(i*7+j)),color]);
    return solid.point([X,Y,Z],color,u*(detail===2?3:detail?2:1),v,1);
  });
}

function ranges() {
  // 远山收束水际四周，主峰稍偏东，双瀑从主峰前的石台落下。
  for(let i=0;i<70;i++){
    const a=i*2.4,r=range(210,345);
    mountain(cos(a)*r,sin(a)*r,range(30,106),range(32,90),range(35,72),pick(['haze','cloud','teal']),range(-20,20),0,-8,0);
  }
  for(const [x,z,h,w,d,color,l,b=0] of [
    [18,-108,109,49,40,'pale',8], [2,-92,96,41,32,'teal',3], [13,-81,91,39,34,'lapis',-3],
    [31,-79,87,26,34,'moss',-7], [6,-76,80,24,34,'deep',-2],[20,-66,76,30,27,'teal',0],
    [10,-62,70,28,24,'moss',3],[-9,-68,60,25,24,'blue',8],
    [-32,-67,55,26,24,'jade',6], [-56,-78,60,35,30,'cloud',-7],[-64,-103,72,32,28,'teal',6],
    [61,-84,51,24,25,'cloud',-4], [80,-62,43,24,28,'pale',2],
    [-102,-60,52,33,34,'blue',-2],[-90,-46,45,25,23,'teal',-6],[-77,-36,27,16,15,'moss',-1],
    [-116,-31,34,22,28,'jade',4],[-102,1,29,16,22,'teal',-3],[-111,21,22,21,18,'moss',-2],
    [-56,-26,26,17,21,'pale',-4],[-61,-14,21,14,16,'blue',2],[-49,-16,34,21,22,'teal',1],
    [-36,-28,44,22,19,'blue',4],[-39,-22,40,17,24,'moss',-2],[-39,-6,29,20,20,'lapis',-1],
    [-26,-11,25,12,16,'teal',3],[-27,-33,38,15,16,'jade',0],[-21,-46,33,13,15,'teal',-3],
    [11,-42,32,16,19,'moss',1],[28,-39,55,25,26,'blue',-5],[27,-30,48,23,22,'teal',-2],
    [19,-23,29,13,17,'pale',-2],[33,-16,40,20,22,'jade',-3],[38,-8,23,11,15,'blue',2],
    [49,-26,28,17,22,'teal',3],[67,13,26,14,18,'jade',1],[77,11,19,12,18,'teal',-2],
    [87,-9,38,18,24,'blue',-3],[93,-4,34,18,23,'moss',4],[112,-2,23,20,21,'teal',1],
    [34,27,22,11,13,'lime',-2],[29,33,14,9,11,'blue',0],[-58,28,14,12,10,'teal',-1],
    [102,82,21,25,24,'teal',-2],[-98,90,22,21,21,'blue',2],[66,114,18,35,20,'jade',4]
  ])mountain(x,z,h,w,d,color,l,b,-2,h>36?2:1);

  for(const p of [[-15.8,-39.4,33,8.4,9,'jade',-1], [3.7,-39.8,30,8.5,8.1,'teal',2],
                    [-11.92,-38,23,5.4,6.6,'moss',-1], [1.8,-39,21,5.51,6.98,'gold',1]])
    mountain(...p);
  // 岩唇前倾，中央留出两线瀑水。
  solid.grid(60,36,(u,v)=>{
    const x=-23+u*36,ledge=27.6+.26*cos(x*.72);
    const z=-43.2+1.08*grain(x*.7,v*2)+.6*sin(x*1.64+v*3)+3.9*(1-v)**5;
    const c=blend(rgb('#774021'),rgb('#b89c57'),.48+.32*sin(x*1.72+v*5));
    return solid.point([x,mix(.2,ledge,v),z],tint(c,.88+.21*grain(x,v*2)),u*1.5,1-v,1);
  });
  solid.grid(60,14,(u,v)=>{
    const x=-23+u*36,z=-58+v*15.1;
    return solid.point([x,27.6+.26*cos(x*.72),z+(.99*grain(x*.7,2)+.6*sin(x*1.64+3))*v],
        '#96874b',x,z,2);
  });
}
function stone(x,y,z,r,h,s=1,name=pick(['blue','moss','teal','jade','pale'])) {
  mountain(x,z,h*1.14,r,s*r,name,r*range(-.27,.27),0,y-.14*h,0);
}
