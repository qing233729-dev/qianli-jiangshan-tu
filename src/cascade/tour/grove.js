// 枝干在空间里逐级变细。每丛点叶都固定在自己的枝头。
const tufts=[];
function steep(x,z,h){
  return [[.49,0],[-.49,0],[0,.49],[0,-.49]].some(([u,v])=>abs(height(x+u,z+v)-h)>.49);
}
function pine(x,z,h,amber=false) {
  const y=height(x,z)-.28;
  if(y<2.9||y>9.4||steep(x,z,y+.28)||abs(x)<15&&abs(z)<2.7||roadDist(x,z)<1.94||
    blocks.some(([a,b,r,t])=>abs(x-a)<r+1.4&&abs(z-b)<t+1.38))return;
  trunks.push([x,z,.24+h*.027]);
  const bark=pick(['#342115','#3e281c','#2c251c']);
  const leaf=rgb(amber?pick(['#cc7638','#c79044','#a8482b']):pick(['#49784b','#526d36','#357462','#407155','#254a35']));
  const lean=range(-.22,.22),turn=range(0,tau);
  const trunk=t=>[x+h*((lean+.04*sin(9*t))*t),y+h*t,z+h*.059*sin(7*t)];
  const near=h>4&&abs(x)<92&&z>-28;
  const n=near?7:4;
  for(let i=0;i<n;i++)pole(trunk(i/n),trunk((i+1)/n),h*(.036-.029*i/n),bark,h*(.036-.029*(i+1)/n),near?6:3);
  if(near)for(let i=0;i<5;i++){
    const a=i*tau/5;
    const u=x+cos(a)*.78,v=z+sin(a)*.78;
    pole(trunk(.14),[u,min(y-.1,height(u,v)-.31),v],h*.022,bark,.04,4);
  }
  for(let i=0;i<n;i++){
    const u=.38+i*.57/n,a=i*2.399+turn;
    const base=trunk(u),d=h*range(.21,.44)*(1-.46*i/n);
    const tip=add(base,[d*cos(a),h*range(.13,.29),d*sin(a)]);
    const fork=add(blend(base,tip,.55),[.09,h*.04,-.1]);
    pole(base,fork,.016*h,bark,.011*h,4);
    pole(fork,tip,.011*h,bark,.002*h,3);
    const clump=p=>sprite(solid,p,h*range(.138,.216),mul(leaf,range(.78,1.46)),3,range(0,6),range(.43,.78));
    clump(tip);
    if(near)for(const s of [-1,1]) {
      const q=add(fork,[h*.17*cos(a+s*1.1),h*range(.06,.2),h*.17*sin(a+s*1.1)]);
      pole(fork,q,h*.008,bark,.011,3);clump(q);
    }
  }
  sprite(solid,trunk(1),h*.17,mul(leaf,1.29),3,unit()*6,.81);
}
function grove3D() {
  for(const [p,r,tone] of tufts) {
    const color=blend(rgb(pick(['#123428','#313b1a','#264233','#28593b'])),tone,.28);
    const tall=unit()<.18&&r>.38, a=unit()*tau;
    const top=tall?add(p,[r*.31,1.5*r,r*.07]):p;
    if(tall)pole(add(p,[0,-.09,0]),top,r*.068,'#35301d',r*.017,3);
    for(let j=-1;j<=1;j++){
      const d=j*r*range(.29,.81);
      const q=add(top,[d*cos(a),r*range(-.06,.47)-abs(d)*.35,d*sin(a)]);
      sprite(solid,q,r*range(.38,.89),color,3,unit()*6,range(.49,.97));
    }
  }
  // 改动山脊苔点不会挪动山脚的树和游船。
  state=11130;
  // 贴着坡脚的小树与矮灌木，留出桥和转轮的视线。
  for(let i=0;i<290;i++){
    const x=range(-94,92),z=range(-26,28),y=height(x,z);
    if(y<3.84||y>12||roadDist(x,z)<2.14||abs(x+79)<10&&z<5||
       blocks.some(b=>inBox(x,z,b,1))||steep(x,z,y))continue;
    const h=range(.67,2.53);
    const top=[x+.07,y+h,z+.13];
    pole([x,y-.16,z],top,.05,'#352919',.013,3);
    for(let j=-1;j<=1;j++)
      sprite(solid,add(top,[j*h*.23,-abs(j)*.26*h,0]),h*.38,pick(['#446438','#21482c','#356946']),3,unit()*6,.81);
  }
  for(const row of [
    [-21,-2.72,-17,-2.6,3,6],[-23,14,-16,5,4,7],[-23,-12,-14,-6,6,6],
    [17,-1.9,21,-3.1,3,5.7],[15,4,21,9,3,6.9],[21,10,24,22,4,6],
    [47,2,64,-14,7,6],[50,20,68,25,9,6.8],[58,-22,86,-28,11,5.3],
    [-64,7,-54,17,5,5],[-67,9,-62,23,6,5.8],[-53,21,-27,19,10,6.2],
    [-68,-20,-87,-19,7,5.5],[-90,5,-94,21,7,5],[-73,7,-77,23,5,5],
    [-15,-11,-20,-39,12,5],[12,-10,8,-40,13,4],[-12,-37,-17,-29,6,6]
  ]){
    const [x,z,a,b,n,h]=row;
    for(let i=0;i<n;i++)pine(mix(x,a,i/n)+range(-1.26,1.26),mix(z,b,i/n)+range(-.91,.91),h*range(.78,1.24),unit()<.14);
  }
  for(let i=0;i<275;i++){
    const x=range(-117,117),z=range(-48,29);
    if(abs(x)<23&&z>-14||abs(x+79)<14&&z>-11)continue;
    pine(x,z,range(2,4.48));
  }
  for(let j=0;j<490;j++){
    const x=range(-100,89),z=range(-21,27),y=height(x,z),d=roadDist(x,z);
    if(y<2.42||y>10||steep(x,z,y)||d<1.65||abs(x+79)<12&&z<1||abs(x)<15&&abs(z)<3)continue;
    const sz=range(.26,1.17);
    sprite(solid,[x,y+.13,z],sz,pick(['#778039','#476231','#485627','#7b9a54']),3,unit()*6,.62);
    if(d>6)continue;
    for(let k=0;k<6;k++) {
      const p=[x+range(-.41,.41),y-.103,z+range(-.31,.31)];
      const t=add(p,[range(-.13,.13),range(.22,.66),range(-.16,.16)]);
      const c=pick(['#6e783a','#76753b','#a09140','#4f6329']);
      pole(p,t,.013,c,.006,3);
      pole(t,add(t,[.04,.08,0]),.048,pick(['#f5cf70','#ffffc6','#d68430']),.014,4);
    }
  }
}

function boatsAndBirds(){
  // 江上篷船，舱顶竹篾分道压缝，舟身两个端点向上抬。
  function boat(x,z,size,sail){
    const p=(a,b,c)=>[x+a*size,b*size,z+c*size];
    const side=(s,t)=>p(s*3.68,.66+.67*s**4,t*(1-s**4)*.92);
    for(let i=-8;i<8;i++) {
      const a=i/8,b=(i+1)/8;
      for(const s of [-1,1]) {
        solid.quad(side(a,s),side(b,s),p(b*3.21,-.19,.46*s*(1-b**4)),p(a*3.21,-.19,.46*s*(1-a**4)),rail,9);
        pole(side(a,s),side(b,s),size*.069,cedar,.067,4);
      }
      solid.quad(side(a,-1),side(b,-1),side(b,1),side(a,1),inkwood,9);
    }
    const arch=(a,t)=>p(a,.63+1.08*sin(t),.82*cos(t));
    for(let i=0;i<12;i++){
      const a=i*PI/12,b=(i+1)*PI/12;
      solid.quad(arch(-1.76,a),arch(.81,a),arch(.81,b),arch(-1.76,b),tint('#c09153',.75+.31*sin(a)),9);
      for(const v of [-1.76,-.93,-.06,.81])pole(arch(v,a),arch(v,b),size*.039,inkwood,.039*size,4);
    }
    pole(p(1.7,1.52,0),p(.3,-.13,1.85),size*.05,cedar);
    if(sail){
      pole(p(1,.4,0),p(1,6.7,0),.082,rail);
      for(let i=0;i<8;i++){
        const a=i/8,b=(i+1)/8;
        const end=t=>p(1-2.74+t*.62,2.23+t*3.89,.92-.22*t);
        const base=t=>p(1,2+t*4.26,0);
        solid.quad(base(a),base(b),end(b),end(a),ivory,9);
        pole(base(a),end(a),.026,cedar);
      }
    } else {
      // 船头执篙者
      pole(p(1.79,.66,0),p(1.68,1.68,0),.33*size,'#699388',.195*size,9);
      pole(p(1.68,1.64,0),p(1.64,1.99,0),size*.132,'#ad633e',size*.132,7);
      pole(p(1.65,1.91,0),p(1.65,2.18,0),size*.39,'#dfb364',.016,12);
      for(const s of [-1,1])pole(p(1.67,1.53,.15*s),p(1.34,1.31,.27),.13*size,'#588072',.06,6);
    }
  }
  material=9;
  boat(-20,43,1.17,false);boat(-80,24,.94,false);
  boat(13,70,1.38,true);boat(-55,87,1.45,true);boat(63,61,1.15,false);
  material=0;
  for(let i=0;i<21;i++){
    const x=range(-15,15),z=range(-7,7),y=range(-4,4);
    for(const s of [-1,1]){
      const joint=(u,v,w)=>solid.point([x+u,y+v,z+w],'#262323',u,w,8,i);
      const a=joint(0,0,-.72),b=joint(.52*s,.28,.02),c=joint(.85*s,-.07,.24),d=joint(.32*s,.08,.2),e=joint(0,.03,.34);
      solid.index.push(a,b,d,a,d,e,b,c,d);
    }
  }
}
