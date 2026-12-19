// 数种点叶。树冠从末梢向外簇生，近树另添根爪、复勾与断枝。
const leaves=[
  ['#13211b','#1a2a1d','#202917','#375133','#73814a'],
  ['#1b3027','#243d2b','#365237','#55754c','#95ad6d'],
  ['#2b2013','#312617','#554221','#776134','#a67738'],
  ['#15251e','#365c49','#527e5a','#91bb80','#c7d79b'],
  ['#19190e','#1c1e10','#23240c','#212716','#393b16']
];
function tree(x,y,H,kind=0,force=1,lean=0) {
  const bark=choose(['#291911','#261915','#332016','#181612']);
  const a=clamp(H/39,.17,1.66), thick=H*rand(.025,.056);
  const leaf=leaves[kind];
  const u=lean+H*rand(-.16,.16),v=rand(-1,1)*H*.09;
  const tx=x+u,ty=y-H;
  const trunk=[x+rand(-.08,.08)*H,y+.36*a,x,y,x+v*.55,y-H*.19,x+v*.4+u*.37,y-H*.44,
    x+u*.62-v*.3,y-H*.66,tx+v*.34,y-H*.85,tx,ty];
  tip(trunk,bark,thick*1.37,force,.79,.13);
  pen(trunk,bark,.3+thick*.26,force,.38);
  if(H>23) {
    pen(trunk.slice(0,10).map((q,i)=>q-(i%2?0:thick*.32)),'#cd964d',.29,force*.8,.66);
    for(let j=0;j<3;j++) tip([x+v*.41,y-H*.14,x+bell()*a,y-H*.02,x+rand(-4,4)*a,y+rand(-.78,.88)*a],bark,thick*.74,force,.36);
  }
  function tuft(px,py,size) {
    if(rnd()<.08) return;
    const many=Math.max(4,size*5);
    for(let j=0;j<many;j++){
      const z=rnd(),t=rand(0,tau);
      const dx=px+Math.cos(t)*size*z,dy=py+Math.sin(t)*size*z*.7;
      const light=(py-dy)/size+rnd();
      const idx=light<.54?rnd()*2:light<1?rnd()*3:2+rnd()*3;
      const r=rand(.22,.87)*Math.sqrt(size*.47);
      spot(dx,dy,r,r*rand(.43,.94),leaf[idx|0],force*rand(.62,1),rand(-1.6,1.6));
      if(H>27 && j%3===0) spot(dx+.37*a,dy-.31*a,r*.64,r*.38,leaf[3],force*.86);
    }
  }
  const b=H>24?8:H>10?5:3;
  for(let j=0;j<b;j++) {
    const side=j%2?1:-1;
    let i=j<2?6:j<5?8:10;
    const x0=trunk[i], y0=trunk[i+1];
    const dx=H*side*rand(.108,.39)*(1-.38*j/b);
    const dy=H*rand(.14,.38)*(1-.42*j/b);
    const ax=x0+dx*rand(.26,.65), ay=y0-dy*rand(.42,.72);
    const bp=[x0,y0,x0+dx*.2,y0-dy*.35,ax,ay,x0+dx*.8,y0-.71*dy,x0+dx,y0-dy];
    tip(bp,bark,.26+thick*.61,force,.97,.13);
    pen(bp,bark,.18+a*.15,force,.6);
    for(let k=0;k<(H>16?3:1);k++) {
      const xx=k?ax:x0+dx, yy=k?ay:y0-dy;
      const ex=xx+rand(-.15,.18)*H,ey=yy-rand(.025,.186)*H;
      pen([xx,yy,xx+(ex-xx)*.48+bell()*a,yy+(ey-yy)*.7,ex,ey],bark,rand(.19,.51)*Math.sqrt(a),force);
      if(k===0||H>28) tuft(ex,ey,rand(1.48,4.6)*a);
    }
    tuft(x0+dx,y0-dy,rand(1.8,5)*a);
  }
  tuft(tx,ty,rand(2.4,4.9)*a);
  if(H>24) {
    tip([x-6*a,y,x,y+.89*a,x+8*a,y+bell()*.56],bark,.98*a,.77*force);
    moss(x,y,rand(.93,2.1)*a,6,.65*force);
  }
}
function grove(p,h=13,step=3,alpha=.9,kind=-1) {
  along(p,step,(x,y)=>{
    const k=h*rand(.48,1.18);
    tree(x,y+bell()*Math.min(2,h*.1),k,kind<0?choose([0,0,0,1,2,4]):kind,alpha);
  });
}
function fringe(p,scale=1,density=.88,kind=-1) {
  along(p,scale*1.8,(x,y)=>{
    if(rnd()<density) {
      const h=rand(2.3,7.8)*scale;
      tree(x,y+1.5*scale+bell(),h,kind<0?choose([0,1,2,4,4]):kind,rand(.64,1));
      if(rnd()<.89) moss(x,y-rand(1,4)*scale,scale*2.1,rand(3,12),.83);
    }
  });
  freckle(p,1.32*scale,density*.65,.73);
}
function ripples(x,y,w,k=1) {
  for(let j=0;j<w*.64;j++){
    const t=rand(-.98,.98), xx=x+w*.5*t,yy=y+bell()*k*3.5;
    const l=rand(1.7,8.5)*k;
    tip([xx-l,yy+.4,xx,yy+bell()*.53,xx+l*rand(.2,1.4),yy],choose(['#182518','#292614','#dac783','#464027']),rand(.23,.83)*k,rand(.37,.89));
  }
}
function rock(x,y,w,h,key='blue',wet=false) {
  const c=pigments[key], cx=x+w*rand(-.22,.22);
  const p=[x-w*.55,y-1,x-w*rand(.33,.5),y-h*rand(.33,.64),cx-w*rand(.08,.23),y-h*rand(.69,1.01),cx,y-h,
    cx+w*rand(.07,.21),y-h*rand(.65,1.05),x+w*rand(.31,.48),y-h*rand(.35,.71),x+w*.52,y-1,
    x+w*.23,y+bell()*1.6,x-w*.15,y+bell()*1.5];
  const shape=path(p,true,rand(.57,1.16));
  wash(shape,gradient(y-h,y,[[0,c[0]],[.22,c[1]],[.52,c[2]],[.79,c[3]],[1,c[5]]]));
  inShape(shape,()=>{
    const d=sign();
    for(let j=0;j<6;j++) {
      const a=w*.036*j*d;
      wash([cx+a,y-h*1.12,cx+a+d*w*.15,y-h*.59,x+a+w*d*.31,y,
        x+w*d,y+3,x+w*d,y-h*1.12],j%2?'#222919':'#031e30',.14,.65);
    }
    for(let j=0;j<w*.38;j++) {
      const a=rand(-.5,.5)*w;
      tip([cx+a*.4,y-h,cx+a*.8+bell()*1.3,y-h*.6,x+a+bell()*2,y-h*.32,x+a,y+1],
        choose(['#112b38','#372419','#f9d394']),rand(.18,1.06),rand(.13,.54));
    }
    tip([cx-w*.26,y-h*.48,cx-w*.08,y-h*.72,cx,y-h*.77,cx+w*.16,y-h*.56,cx+w*.27,y-h*.22],
      '#102019',rand(.33,.93),.68);
  });
  pen(shape,'#251f18',rand(.31,.57),.58);
  tip([x-w*.61,y-.35,x-w*.29,y-h*.05,x+w*.14,y+.74,x+w*.68,y+bell()], '#342514',rand(.66,2.06),.65);
  if(w>14) moss(cx,y-h+1,1.37,rand(3,7),.75);
  if(wet) ripples(x,y+.36,w*1.73);
}
function gravel(p,minW,maxW,wet=false,palette=['blue','teal','moss','pale']) {
  along(p,.56*(minW+maxW)*.63,(x,y)=>{
    const w=rand(minW,maxW);
    rock(x,y+bell()*2,w,rand(.26,.78)*w,choose(palette),wet);
  });
}

// 冲沟和沙岸处密集的赭石皴。上沿另加草皮，反复描极细的褐边。
function bluff(rim,foot,depth=22,key='sand') {
  const y=rim.filter((v,i)=>i%2);
  const shape=path(rim.concat(foot),true,.55);
  const c=pigments[key];
  wash(shape,gradient(Math.min(...y),Math.max(...y)+depth,[c[2],c[4],c[5]]));
  inShape(shape,()=>{
    along(rim,.84,(x,y)=>{
      const z=rand(-6,7)+noise(x*.09,y*.12)*9, l=rand(.34,1.4)*depth;
      const p=[x,y-2,x+z*.21+bell(),y+l*.2,x+z*.54+bell()*2,y+l*.52,x+z+bell()*3,y+l];
      tip(p,choose(['#53260c','#391d0b','#e5bb6c','#a96831']),rand(.26,1.89),rand(.14,.51),rand(.4,1),.1);
    });
    for(let j=0;j<6;j++) pen(rim.map((v,i)=>v+(i%2?j+bell():0)),'#3c2814',rand(.24,2.7),rand(.08,.24),.65);
  });
  pen(shape,'#3e2b17',.71,.84);
  freckle(rim,.84,.61,.6);
}
function turf(p,top,base,colors=['#778350','#656f32','#434321']) {
  const g=path(p,true,.58);
  const xs=p.filter((_,i)=>!(i%2)), x1=Math.min(...xs), x2=Math.max(...xs);
  wash(g,gradient(top,base,colors));
  inShape(g,()=>{
    for(let j=0;j<116;j++) {
      const x=rand(x1,x2);
      const y=rand(top,base);
      tip([x-34,y+bell()*3,x-12,y,x+17,y+bell(),x+43,y+bell()*2],choose(['#1f472a','#8fc883','#e4b659','#302d19']),rand(.29,2.72),rand(.03,.21));
    }
  });
  pen(g,'#27351b',.58,.68);
}
