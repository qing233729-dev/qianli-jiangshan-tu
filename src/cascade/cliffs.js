// 山体的每一道横断线分别记录高度、左缘、分水脊和右缘。
// 左右坡有不同的收笔方向。每次只在刚画的那座山上积墨和分染。
const ochre='#bc904a', earth='#89582c', soot='#252119';
const pigments={
  lapis:['#2461a8','#204b86','#377c9d','#636f52','#b18543','#774322'],
  deep: ['#24487a','#143866','#28587c','#515c43','#a2763d','#62361e'],
  blue: ['#448bc0','#3376a7','#437e96','#827e55','#b78743','#7c512d'],
  pale: ['#669eae','#488692','#5a8c81','#978956','#bd9250','#764926'],
  teal: ['#408b95','#407681','#6a8662','#a48b4b','#b78842','#744325'],
  jade: ['#8ac3a0','#77ae84','#91ab6d','#b3a35d','#c19450','#825128'],
  moss: ['#71977a','#699775','#88935c','#a79854','#b28942','#744123'],
  lime: ['#afc486','#96b278','#a5ac68','#bb9750','#ad7734','#723e22'],
  gold: ['#889666','#9f9756','#af9551','#be924c','#ac7536','#643a22'],
  sand: ['#c3ae6a','#b19757','#c19855','#ba8947','#99622f','#5a331b'],
  haze: ['#516864','#61796a','#87905f','#b39356','#bc9454','#a67841'],
  cloud:['#476686','#5e7f8c','#9e9363','#c49b5a','#bc9149','#925e31'],
};
function interpolate(a,b,c,d,t) {
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}
function peak(key,profile,o={}) {
  const rows=profile.map(r=>r.length===2?[r[0],r[1]-.4,r[1],r[1]+.4]:r);
  const n=rows.length, top=rows[0][0], end=rows[n-1][0], h=end-top;
  const min=Math.floor(Math.min(...rows.map(r=>r[1]))-12);
  const max=Math.ceil(Math.max(...rows.map(r=>r[3]))+12);
  const amp=clamp(h/104,.25,1.3);
  const {fade=0,alpha=1,ink=1,wrinkle=1,drift=1,shade=1,base=1,edge=1}=o;
  const color=typeof key==='string'?pigments[key]:key;
  // 各峰的落笔种子独立。改动一处皴法不会改变整卷的树形。
  seed=(28173+Math.imul(top+1,731)+Math.round(rows[0][2]*73))>>>0;
  const shot=rnd()*100;
  // 长凹弧用分段 Hermite 插值。近峰上沿留断续的石角。
  function coord(t,col) {
    const y=top+h*clamp(t);
    let j=1;
    while(j<n-1 && rows[j][0]<y) j++;
    const l=rows[j-1],r=rows[j],p=rows[j-2]||l,q=rows[j+1]||r;
    const u=(y-l[0])/(r[0]-l[0]);
    const v=(r[0]-l[0])*.78;
    const cap=j===1&&col!==2 ? (1-u)*(1-u)*Math.sqrt(u)*.89 : 0;
    return mix(l[col],r[col],ease(u)+cap)+v*u*(1-u)*(
      (1-u)*(r[col]-p[col])/(r[0]-p[0])-u*(q[col]-l[col])/(q[0]-l[0]));
  }
  function pos(t,s) {
    const f=coord(t,2);
    const side=coord(t,s<0?1:3);
    return mix(f,side,Math.abs(s)) + amp*(1.1*noise(t*15+shot,s*2)+.44*noise(t*46,shot+s));
  }
  // 逐层向两侧推开的色带，模拟毛笔反复罩染边坡。
  function sidePath(side,lo,hi,offset=0) {
    let p=[];
    const count=Math.max(14,Math.ceil(h/4));
    for(let j=0;j<=count;j++) {
      const t=(j/count)**1.48;
      const a=mix(lo,hi,t)+offset*noise(t*5,shot+lo);
      p.push(pos(t,side*a),top+h*t);
    }
    return p;
  }
  const outline=[];
  for(let side of [-1,1]) {
    const count=Math.max(15,Math.ceil(h*.74));
    for(let j=+(side===1);j<=count;j++) {
      const t=(side<0?1-j/count:j/count)**1.8;
      const grain=amp*edge*(.5+.5*(1-t));
      outline.push(pos(t,side)+grain*(bell()*.89+noise(t*74+side,shot)*.66),
        top+h*t+grain*(bell()*.49+noise(t*39,side+shot)*1.6));
    }
  }
  const shape=path(outline,true);
  const old=C;
  C=context(canvas(Math.ceil((max-min)*S),Math.ceil((h+12)*S)));
  C.translate(-min,6-top);
  C.fillStyle=gradient(top,end,[[0,color[0]],[.115,color[1]],[.265,color[2]],[.525,color[3]],[.745,color[4]],[1,color[5]]]);
  C.fillRect(min,top-6,max-min,h+12);
  {
    function stripe(side,from,to,tone,a,slip=0) {
      const p=sidePath(side,from,from+slip,.04);
      const q=sidePath(side,to,to+slip,.04);
      for(let i=q.length-2;i>=0;i-=2) p.push(q[i],q[i+1]);
      wash(p,tone,a);
    }
    for(const side of [-1,1]) {
      const dark=side===(o.dark??1);
      const tone=dark?'#111522':'#122d32';
      for(let i=0;i<13;i++){
        const f=i/13;
        stripe(side,.08+.91*(1-(1-f)**1.6),1.18,tone,shade*(dark?.046:.027),rand(-.14,.05));
      }
      for(let i=0;i<9;i++){
        stripe(side,-.05,.08+i*.09,dark?'#efd67d':'#e0efad',dark?.014:.037,rand(-.24,.16));
      }
      for(let j=0;j<12;j++) {
        const off=rand(.12,.97);
        const tint=rnd()<.45?choose([color[0],'#9fc77a','#f7d588']):choose([tone,'#102930','#413420']);
        stripe(side,off,off+rand(.02,.25),tint,rand(.022,.11),rand(-.27,.31));
      }
    }
    if(o.washes) for(const a of o.washes) spray(...a);

    // 细长的披麻皴。每束都沿着独立的脊线下行，不作平行排线。
    for(let i=0;i<h*.57*drift;i++) {
      let s=rand(-1.08,1.08), t=rand(-.08,.85), lean=rand(-.37,.37);
      const len=rand(.08,.57);
      let p=[];
      for(let k=0;k<9;k++) {
        const f=k/8, u=t+f*len;
        p.push(pos(u,s+lean*f)+amp*bell()*.96,top+h*u);
      }
      const bright=rnd()<.41;
      tip(p,bright?'#fff5ae':choose(['#0f2432','#392515']),rand(.14,.88)*amp,
        rand(.04,bright?.18:.28)*ink);
    }
    // 叠在转折处的短皴，有些只落在一侧。
    let t=rand(.007,.023), phase=rand(0,9);
    const last=o.until??rand(.43,.68);
    while(t<last && wrinkle>0) {
      const s0=.15*Math.sin(phase+t*12)+bell()*.055;
      const x=pos(t,s0), y=top+t*h, width=coord(t,3)-coord(t,1);
      const size=clamp(Math.sqrt(h/140),.36,1.45);
      const span=rand(.10,.27)*(1-.7*t);
      const k=clamp(1.22-1.4*t,.32,1);
      for(const side of [-1,1]) {
        if(rnd()<.08+t*.19) continue;
        const a=span*rand(.29,1.04);
        const u=rand(.2,.78)*Math.min(1,.29+15/Math.max(1,width));
        const xend=pos(t+a,s0+side*u);
        const dx=xend-x, dy=a*h;
        const p=[x,y],z=rand(-1,1);
        for(let j=1;j<=7;j++) {
          const f=j/7;
          const bend=side*size*(1.8+z)*Math.sin(f*PI);
          p.push(x+dx*Math.pow(f,.76)+bend+bell()*size*1.5,
            y+dy*Math.pow(f,1.21)+bell()*1.44*size);
        }
        const inkColor=choose(['#161e1c','#122430','#22251b','#342613']);
        tip(p,inkColor,rand(1.2,5.2)*size,ink*k*rand(.04,.15),.64);
        tip(p,inkColor,rand(.38,.98)*size,ink*k*rand(.24,.71),.68);
        for(let j=0;j<rand(2,5);j++) {
          const delta=rand(.1,4.4)*size;
          const q=p.map((v,i)=>v+(i%2?delta:rand(-1,1)*size));
          tip(q,j===0?'#ffefb3':inkColor,rand(.22,.94)*size,ink*k*rand(.13,.41));
        }
      }
      if(rnd()<.25+.33*(t<.18)) moss(x,y,rand(.6,2.2)*size,rand(3,11),ink*k);
      t+=rand(3.1,8.3)*size/h/wrinkle;
    }
    // 转到赭石山脚的线条。
    for(let i=0;i<h*.25*base;i++){
      const s=rand(-1,1), a=rand(.56,.93), kick=rand(-.19,.2);
      const p=[];
      for(let j=0;j<=8;j++){
        const t=mix(a,1,j/8);
        p.push(pos(t,s+kick*j/8)+bell()*amp*1.65,top+t*h);
      }
      tip(p,rnd()<.78?'#451d0d':'#fcce7b',rand(.28,1.63)*amp,rand(.06,.42)*ink,0,1);
    }
    if(o.extra) o.extra();
  }
  // 在所有笔触完成后一次裁出山体，避免对每一根细线重算山形的蒙版。
  C.globalCompositeOperation='destination-in';
  wash(shape,'#000');
  C.globalCompositeOperation='source-over';
  pen(outline,'#162224',.49*amp+.14,ink*.44*edge);
  pen(outline,'#1f2825',1.56*amp,ink*.08*edge);
  if(o.dots) {
    for(let i=0;i<outline.length;i+=2) {
      if(outline[i+1]<top+h*o.dots && rnd()<.36)
        moss(outline[i],outline[i+1],rand(.6,2.2)*amp,rand(3,9),ink*.81);
    }
  }
  if(C!==old) {
    if(fade) {
      C.globalCompositeOperation='destination-in';
      C.fillStyle=gradient(top,end,[[0,'#000'],[1-fade,'#000'],[1-fade*.44,'#0007'],[1,'#0000']]);
      C.globalAlpha=1; C.fillRect(min,top-6,max-min,h+12);
    }
    const el=C.canvas;
    C=old; C.globalAlpha=alpha;
    C.drawImage(el,min,top-6,el.width/S,el.height/S);
    el.width=1;
  }
}
