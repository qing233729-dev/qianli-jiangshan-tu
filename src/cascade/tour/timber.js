const blocks=[],trunks=[];
const inkwood='#40271b',redwood='#864429',cedar='#ae7140',rail='#794229',tile='#3b3430',ivory='#ecd394';
function baluster(a,b,h,n) {
  const at=(t,y)=>add(blend(a,b,t),[0,y,0]);
  for(let i=0;i<=n;i++){
    const f=i/n;
    plank(at(f,-.2),at(f,h),.105,.105,rail);
    plank(at(f,h-.018),at(f,h+.06),.14,.14,cedar);
    pole(at(f,h+.06),at(f,h+.143),.094,rail,.02,6);
    if(i<n){
      plank(at(f,h*.86),at((i+1)/n,h*.86),.09,.084,cedar);
      plank(at(f,h*.29),at((i+1)/n,h*.29),.065,.059,rail);
      for(let j=1;j<=3;j++)plank(at(f+j/(4*n),h*.30),at(f+j/(4*n),h*.86),.036,.036,rail);
    }
  }
}
function bridge(){
  for(let j=0;j<120;j++){
    const x=-14.875+.25*j,y=bridgeY(x);
    plank([x,y-.07,-1.54],[x,y-.07,1.54],.244,.14,tint('#be8551',range(.81,1.08)));
    if(j%2)for(const z of [-1.06,1.06])box(x,y+.001,z,.038,.009,.038,inkwood);
  }
  for(let j=0;j<20;j++){
    const x=-15+1.5*j;
    for(const s of [-1,1]){
      const a=[x,bridgeY(x),s*1.36],b=[x+1.5,bridgeY(x+1.5),s*1.36];
      baluster(a,b,1.04,1);
      for(const z of [1.12,.46])plank([x,a[1]-.26,z*s],[x+1.5,b[1]-.26,z*s],.23,.32,inkwood);
    }
  }
  for(let i=-2;i<=2;i++){
    const x=i*5.55,y=bridgeY(x);
    for(const s of [-1,1]){
      const z=1.01*s;
      pole([x,-.7,z*1.17],[x,y-.23,z],.25,inkwood,.173,8);
      for(const f of [-1,1])plank([x,y-2.43,z],[x+f*1.96,bridgeY(x+f*1.96)-.33,z],.14,.15,rail);
      for(let m=0;m<4;m++)pole([x,y-.9-m*.069,z],[x,y-.85-m*.069,z],.224,'#bd955c',.225,9);
    }
    for(const y0 of [y-.52,y-2.35])plank([x,y0,-1.76],[x,y0,1.76],.32,.27,redwood);
  }
}

// 歇山屋面由两坡与收分的山面拼合。檐口挑起，屋脊、椽子和瓦垄分别落笔。
function roof(x,y,z,w,d,h,bleached=false) {
  const half=w*.5,deep=d*.5,hip=min(half*.42,deep*.81);
  const tone=bleached?'#705137':tile;
  const pt=(s,t,side)=>{
    const k=1-t;
    return [x+s*(half-hip*k*k),y+h*(.16*k+.84*k*k)+.55*pow(abs(s),4)*(.66+t*.42),z+side*deep*t];
  };
  function panels(p,n){
    solid.grid(n,9,(u,v,i)=>{
      const k=u*2-1;
      return solid.point(p(k,v),tint(tone,.91+v*.29+.12*sin(i*7.7)),u*n,v*deep,10);
    });
    for(let i=0;i<=n;i++){
      const f=i/n*2-1;
      const c=abs(f)>.999?'#ac8351':tint(tone,range(1.12,1.64));
      for(let j=0;j<4;j++)pole(p(f,j/4),p(f,(j+1)/4),.052,c,.053,4);
      if(i<n) {
        plank(add(p(f,1),[0,-.09,0]),add(p(f+2/n,1),[0,-.09,0]),.109,.19,inkwood);
        if(i%2===0)plank(add(p(f,.61),[0,-.2,0]),add(p(f,1),[0,-.19,0]),.104,.12,cedar);
      }
    }
  }
  for(const s of [-1,1]){
    panels((u,v)=>pt(u,v,s),Math.ceil(w/.3));
    panels((u,v)=>{
      const q=pt(s,v,1);
      return [q[0],q[1]-.55*(1-u*u)*v*v,q[2]*u+z*(1-u)];
    },Math.ceil(d/.31));
  }
  for(let i=-8;i<8;i++)plank(pt(i/8,0,1),pt((i+1)/8,0,1),.22,.23,tint(tone,1.45));
  for(let s of [-1,1]){
    const a=pt(s,0,1);pole(a,add(a,[s*.28,.34,0]),.16,tone,.047,6);
  }
}
function house(x,y,z,w,d,h=3.5,small=false) {
  blocks.push([x,z,w*.5+.4,d*.5+.4,y+h+min(w,d)*.47+.9]);
  box(x,y+.165,z,w+.6,.33,d+.47,'#685339');
  box(x,y+h*.48,z,w,h*.92,d,small?'#d1ac76':'#eed399');
  box(x,y+h-.29,z,w+.66,.43,d+.66,inkwood);
  box(x,y+h-.22,z,w+.78,.16,d+.76,redwood);
  for(const s of [-1,1]){
    const front=z+s*(d/2+.07);
    const n=w>11?5:3,span=w/n;
    for(let i=0;i<=n;i++){
      const a=x-w/2+span*i;
      plank([a,y+.18,front],[a,y+h+.12,front],.17,.2,redwood);
      box(a,y+.22,front,.33,.32,.34,'#655941');
      box(a,y+h-.46,front,.6,.17,.41,cedar);
      box(a,y+h-.30,front,.83,.16,.55,rail);
      if(i===n)continue;
      const door=i===(n>>1),base=y+(door?.25:.96),top=y+h-.74,wh=top-base,mid=base+wh*.5;
      box(a+span*.5,mid,front,span-.34,wh,.052,inkwood);
      const face=front+s*.057;
      for(let k=1;k<10;k++)box(a+.17+k*(span-.34)/10,mid,face,.052,wh,.075,k===5?cedar:'#a26a40');
      for(const yy of [base,mid+.11,top])box(a+span*.5,yy,face,span-.25,.084,.09,rail);
      if(door){
        box(a+span*.5,base+wh*.2,face,span-.36,wh*.4,.08,rail);
        box(a+span*.5,base+wh*.2,face+s*.04,.049,wh*.4,.04,inkwood);
      }
    }
    const end=x+s*(w/2+.03);
    for(let i=0;i<4;i++)box(end,y+h*.51,z-d/2+i*d/3,.14,h,.15,redwood);
    box(end,y+h*.57,z,.15,h*.36,d*.28,inkwood);
    for(let i=-2;i<=2;i++)box(end+s*.09,y+h*.57,z+i*d*.048,.06,h*.38,.06,cedar);
  }
  roof(x,y+h,z,w+2.08,d+1.98,.44*min(w,d),small);
}

function mill(){
  const [x,y,z]=wheel;
  // 栈廊横过水渠，上轮缘旁让出轮叶的空间。
  for(let i=-6;i<=6;i++){
    const u=-79+1.53*i;
    for(let k=0;k<2;k++){
      const v=-.75-6.9*k;
      if(i%2===0){
        pole([u,-1,v],[u,5.86,v],.202,inkwood,.181,8);
        plank([u,3.18,v],[u+(i<5?1.7:-1.7),5.64,v],.17,.14,redwood);
      }
    }
  }
  box(-79,5.4,-4.5,20,.63,8.7,rail);
  for(let i=0;i<80;i++)box(-88.875+i*.25,5.83,-3.97,.24,.31,9.81,tint(cedar,range(.81,1.09)));
  house(-79,6,-4.8,15.7,5.81,3.58);
  baluster([-89,6,.82],[-69,6,.82],.94,13);
  pole([x,y,-2],[x,y,z+.96],.26,inkwood,.26,12);
  for(const s of [-1,1])plank([x+s*2.21,5.4,.1],[x,y,z-.77],.23,.27,rail);
  material=6;
  const at=(a,r,f)=>[x+r*cos(a),y+r*sin(a),z+f];
  for(let i=0;i<28;i++){
    const a=tau*i/28,b=tau*(i+1)/28;
    for(const s of [-.49,.49]){
      for(const r of [2.22,2.71])plank(at(a,r,s),at(b,r,s),.142,.128,cedar,[0,0,1]);
      plank(at(a,.21,s*.69),at(a,2.7,s),.094,.115,rail,[0,0,1]);
    }
    plank(at(a,2.28,0),at(a+.045,2.89,0),1.05,.145,tint(cedar,range(.8,1.04)),[0,0,1]);
  }
  pole(at(0,0,-.62),at(0,0,.62),.48,cedar,.48,14);
  material=0;
  for(const p of [[-64,5.9,-5,7.1,4.7],[-69,6,-15,8,5.6],[-91,5.9,-12,8.8,5],
                    [65,6,-20,7.7,5.7],[73,6,-18,6.8,4.66],[54,5.9,18,7.86,5.9]]) {
    const [a,b,c,w,d]=p;
    box(a,b-1.6,c,w+.36,3.2,d+.42,'#886340');
    house(a,b,c,w,d,2.88,true);
  }
}
