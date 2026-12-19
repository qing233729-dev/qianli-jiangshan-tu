const timber='#301c10', tile='#201d18', plaster='#e0be7e';

function roof(x,y,w,h,light=false) {
  const r=x+w,dx=Math.min(w*.23,h*1.17), dark=light?'#655237':tile;
  const p=[x-.9,y-.7,x+w*.32,y+.19,r-2,y-.25,r+1,y-.96,r-dx+.8,y-h-.35,
    x+dx-.6,y-h,x-.9,y-.7];
  wash(p,gradient(y-h,y,light?['#a78b54','#785532']:['#312b21','#191a16','#272217']));
  pen(p,dark,.62,.96);
  for(let j=x+1;j<r;j+=rand(.54,1.24)) {
    const t=(j-x)/w;
    pen([x+dx+(w-2*dx)*t,y-h,j,y-.52],choose(['#0f1512','#bda36c','#302219']),.28,rand(.32,.86));
  }
  pen([x-1,y-.7,x+w*.41,y+.25,r-.75,y-.06,r+.95,y-.86],dark,.72,1,.49);
  pen([x,y+.28,r-1,y+.6],'#d8ad62',.24);
  pen([x+dx-1.38,y-h-1.11,x+dx-.1,y-h-.21,r-dx,y-h-.5,r-dx+.93,y-h-1.43],timber,.58);
  pen([x+dx,y-h-.67,r-dx,y-h-1],'#c7a566',.28);
}
function hut(x,y,w,h,mode=0) {
  const k=h*.45, r=x+w, d=w*.12;
  wash([x+d,y-k-1,r-d,y-k-1,r-d,y,x+d,y],mode===1?'#977140':plaster);
  wash([x+d,y-k-1,x+w*.29,y-k-1,x+w*.29,y,x+d,y],'#805634',.84);
  for(const u of [x+d,x+w*.29,r-d,x+w*.68]){
    pen([u,y-k,u,y+1],timber,.64);
    pen([u+.56,y-k,u+.56,y],'#d29352',.32);
  }
  for(const z of [y-k+.77,y-1,y]) pen([x+d-1,z,r-d+1,z],timber,.47);
  const px=x+w*.38;
  if(mode!==1){
    wash([px,y-k*.66,px+w*.18,y-k*.66,px+w*.18,y,px,y],timber);
    for(let j=0;j<5;j++) pen([px+j*w*.033,y-k*.66,px+j*w*.033,y],'#bc9655',.23);
    pen([r-w*.3,y-k*.55,r-w*.18,y-k*.55],timber,k*.29);
  }
  roof(x,y-k,w,h*.43,mode===2);
  if(mode===1){
    pen([x+.6,y-k,x+w*.19,y-h*.79,x+w*.34,y-k],'#130f0b',.88);
    pen([x+w*.21,y-k,x+w*.21,y-h*.71],timber,.56);
  }
}

// 薄雾里只看得见屋脊，远处以单线界画。
function hamlet(){
  seed=416;
  const a='#523119';
  for(const [x,y,w] of [[863,424,18],[897,426,38],[846,445,38],[865,437,28],[904,444,45],
      [928,438,24],[958,438,31],[942,450,32],[851,454,34],[880,455,55],[885,467,36],[827,459,31]]) {
    const h=rand(3.5,6.2);
    const p=[x,y,x+8,y-h,x+w-5,y-h-.6,x+w,y-1,x,y];
    wash(p,'#84623d',.41);
    pen(p,a,.59,.81);
    pen([x+7,y-h-1.4,x+8,y-h,x+16,y-.5],a,.65,.79);
    pen([x+2,y+1.34,x+w-1,y+.4],a,.36,.83);
    for(let i=0;i<5;i++) pen([x+w*i/5+3,y+1,x+w*i/5+3,y+rand(3.4,7)],a,.44,.61);
    for(let i=0;i<13;i++){
      const u=rand(x-4,x+w+4);
      moss(u,y+rand(3,9),rand(.4,2.5),6,.28,'#432615');
    }
  }
  for(let j=0;j<5;j++) grove([836+j*34,447+bell()*10,857+j*34,449+bell()*10],8,1.94,.34);
  spray(934,449,112,41,'#c6964f',.24);
  spray(944,444,118,55,'#ba955c',.21);
  spray(873,472,62,23,'#e2b368',.37);
}
function fence(p,h=3,dx=3.7) {
  const col='#362619';
  along(p,dx,(x,y)=>{
    pen([x,y+.12,x+bell()*.44,y-h-.65],col,.42,.94);
    pen([x+.37,y,x+.37,y-h-.55],'#d2ad6d',.25,.8);
  });
  for(const q of [h,h*.53]) {
    const rail=p.map((v,i)=>v-(i%2?q:0));
    pen(rail,col,.66,.94);
    pen(rail.map((v,i)=>v-(i%2?.29:0)),'#deb66e',.21,.88);
  }
}
function walker(x,y,h,coat='#d8bd81',walking=1) {
  C.save(); C.translate(x,y); C.scale(walking*h/7,h/7);
  pen([-.36,-2,-.85,-.14,-1.3,0],soot,.56);
  pen([.26,-2,.7,-.27,1.32,-.08],soot,.52);
  const p=[-.8,-5,-1.36,-1.43,.27,-1.34,.96,-1.7,.51,-3.86,1.3,-3,-.08,-5];
  wash(p,coat); pen(p,soot,.26);
  spot(.18,-5.63,.66,.88,'#b97e4a');
  spot(.09,-6.13,.91,.49,soot);
  spot(-.34,-6.64,.33,.3,soot);
  pen([.85,-3.17,1.57,-3.72,1.84,-.08],soot,.29);
  C.restore();
}

function mill(){
  // 河道两侧的引水石堤
  const dam=[134,682,182,678,229,678,214,706,198,709,166,709,167,698,136,694];
  wash(dam,gradient(680,711,['#211c10','#3b2f18','#142114']));
  pen(dam,timber,.7);
  for(let i=0;i<60;i++){
    const x=rand(135,213),y=rand(686,705);
    tip([x-9,y,x,y+bell(),x+6,y],'#d39a4c',.48,.34);
  }
  // 水轮在屋檐阴影之下。偏斜的桨板与轮圈分别勾线。
  C.save(); C.translate(180,699); C.transform(.63,.06,-.15,1,0,0);
  for(let j=0;j<17;j++){
    C.rotate(tau/17);
    pen([0,0,0,10.4],'#bd8546',.65,.92);
    pen([.67,0,.67,10.4],'#1b170e',.64,.98);
    wash([-.6,9.8,1,9.8,2,12.22,-1.43,12.22],'#876233');
    pen([-1.3,11.5,2.16,11.5],'#e4bd7b',.55);
  }
  for(const r of [8.53,10.2,1.66]){
    C.beginPath(); C.arc(0,0,r,0,tau);
    C.strokeStyle='#d7a66a'; C.lineWidth=.71; C.stroke();
  }
  C.restore();
  for(let j=0;j<4;j++) ripples(181,708+j*.7,24-j*3,.49);
  for(let u of [157,162,170,189,206,222,235]) {
    pen([u,683,u+bell()*.69,708-rand(1,4)],timber,1);
    pen([u-.39,683,u-.45,703],'#d1a660',.28,.83);
  }
  pen([146,684.21,235,685],timber,2.6);
  pen([146,683.4,236,684.18],'#dfbd81',1.2);
  pen([158,687,209,686],timber,1.42);
  pen([195,703,205,686,210,702],timber,1.31);
  hut(126,686,26,13,2);
  hut(143,682,29,17);
  hut(199,682,36,15,2);
  hut(232,686,32,18,1);
  hut(152,683,67,24,1);
  for(let u of [170,175,197,204]) pen([u,671,u,682],timber,.63);
  wash([179,675,193,675,193,681,179,681],'#443222');
  for(let j=0;j<10;j++) pen([180+j*1.35,675,180+j*1.35,681],'#bc8a4c',.36);
  walker(176,682,6.3,'#eff1bf');
  walker(205,684,6,'#b5734c',-1);
  fence([149,684,188,684,243,684.5],3,4.1);
  // 倒垂到岸边的提罾架
  pen([208,703,221,683,226,708],timber,.79);
  pen([209,700,217,696,226,700],timber,.35);
  pen([216,681,220,681,233,709],timber,.53);
}

function bridge() {
  // 木便桥从树丛探出，桥身随山路缓缓抬升。
  const deck=[575,686,591,685,603,682,615,676,629,669,647,663,659,661,680,661,698,659,707,655];
  for(const [x,y,z] of [[589,685,697],[604,682,697],[622,673,707],[647,663,696],[664,661,691],[689,660,678],[700,658,671]]) {
    for(const d of [0,4.2]) {
      pen([x+d,y,x+d+bell()*.65,z],timber,1.04);
      pen([x+d-.51,y+1,x+d-.49,z-.58],'#ebba76',.36,.86);
    }
    pen([x-2,y+5,x+7,y+7],timber,1);
    pen([x-2.9,y+1.77,x+1,y+5.55,x+5,y+.13],timber,.69);
  }
  pen(deck,'#412c1a',2.42,1,.58);
  pen(deck.map((v,i)=>v-(i%2?.77:0)),'#dcb678',1.06,1,.58);
  along(deck,2,(x,y)=>pen([x-.55,y+.51,x,y-.53],'#302415',.43));
  fence(deck,2.24,4.3);
  walker(606,680,8.43,'#edd6a3',1);
  walker(655,661,8.4,'#b2764d',-1);
  walker(662,660,7.7,'#cdcd98',-1);
}
function skiff(x,y,w) {
  C.save(); C.translate(x,y); C.scale(w/32,w/32);
  wash('M-16 -6 Q-10 -3 16 -5 L10 -.6 Q-12 3 -16 -6Z','#b28550');
  pen('M-16 -6 Q-10 -3 16 -5 L10 -.6 Q-12 3 -16 -6Z','#302118',.68);
  pen('M-14 -4 Q0 0 14 -4','#473420',.85);
  pen('M-13 -2.3 Q-1 1.6 11 -2','#d9b779',.6);
  for(let i=-9;i<9;i+=3) pen([i,-4,i-.4,-2.6],timber,.49);
  C.restore();
  ripples(x,y,w*1.5,.54);
}
