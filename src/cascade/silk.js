// 绢丝、积尘、展卷留下的擦痕均由同一组种子生成。
function patina(){
  seed=1308;
  for(let i=0;i<1400;i++){
    const x=rand(0,W),y=rand(0,H);
    spot(x,y,rand(.18,1.2),rand(.11,.58),choose(['#401d0e','#f0daa2','#151715']),rand(.08,.39),rand(-1,1));
  }
  for(let i=0;i<68;i++) {
    const x=rand(0,W),y=rand(0,H);
    const p=[x,y];
    const h=rand(6,76);
    for(let k=0;k<14;k++) p.push(p[p.length-2]+bell()*1.15,y+h*k/14);
    pen(p,'#3e220d',rand(.17,.58),rand(.075,.22));
    pen(p.map((v,j)=>v+(j%2?0:.6)),'#fff2c1',rand(.14,.58),rand(.08,.4));
    if(i%5===0) along(p,1.25,(x,y)=>spot(x,y,rnd()*.65,rnd()*.85,'#f4dfbb',rnd()*.5));
  }
  for(const [x,y,h] of [[105,2,96],[361,0,597],[513,4,769],[820,1,398],[998,0,767],[1082,53,448],[1256,12,520]]) {
    const points=[];
    for(let k=0;k<80;k++) points.push(x+noise(k*.16,x)*1.45+bell()*.72,y+h*k/80);
    for(let j=0;j<9;j++) {
      const u=rand(-4,4);
      pen(points.map((a,i)=>a+(i%2?0:u+bell()*.57)),u>0?'#fff2bb':'#3a1b0b',rand(.26,1.5),rand(.018,.062),.42);
    }
  }
  for(let y of [0,799]) for(let i=0;i<19;i++){
    const p=[];
    for(let x=0;x<W+6;x+=3) p.push(x,y+bell()*1.12+noise(x/42,i)*.93);
    pen(p,choose(['#f5db9e','#6c4520','#ebcf8e']),rand(.21,.74),rand(.09,.49));
  }
}
// 同一位置在不同分辨率下保留大尺度的斑驳。用双线性取样轻轻洇开硬边。
function silk(){
  const w=C.canvas.width,h=C.canvas.height;
  const src=C.getImageData(0,0,w,h).data;
  const bandH=128, out=C.createImageData(w,bandH), data=out.data;
  seed=3209;
  const warp=new Float32Array(w), weft=new Float32Array(h), band=new Float32Array(w);
  for(let i=0;i<w;i++){
    const x=i/S;
    warp[i]=Math.cos(x*5.93+1.9*noise(x/5,12))*2.7+bell()*3.8;
    band[i]=noise(x/48,63)*4+noise(x/11,23)*3.8+noise(x/2,88)*1.6;
  }
  for(let i=0;i<h;i++) weft[i]=Math.sin(i*6.31/S+1.9*noise(i/S/6,42))*3.3+bell()*3.9;
  for(let j=0,k=0;j<h;j++){
    const y=j/S;
    for(let i=0;i<w;i++,k+=4) {
      const x=i/S;
      const n=noise(x*.59,y*.65), m=noise(y*.7,33+x*.63);
      const a=noise(x*.18,149+y*.16), b=noise(x*.21,y*.17);
      const med=noise(x*.055,y*.05), broad=noise(x*.009,y*.013);
      const wet=(y>632?.65:1)*S;
      const u=clamp(i+(n*.34+a*.57+bell()*.265+med*.56)*wet,0,w-1.01);
      const v=clamp(j+(m*.32+b*.6+bell()*.21+broad*.7)*wet,0,h-1.01);
      const ii=u|0,jj=v|0, idx=(ii+jj*w)*4, r=idx+w*4;
      const t=u-ii,f=v-jj;
      const p=(1-t)*(1-f),q=t*(1-f),l=(1-t)*f,z=t*f;
      const red=src[idx]*p+src[idx+4]*q+src[r]*l+src[r+4]*z;
      const green=src[idx+1]*p+src[idx+5]*q+src[r+1]*l+src[r+5]*z;
      const blue=src[idx+2]*p+src[idx+6]*q+src[r+2]*l+src[r+6]*z;
      const stone=clamp(.12+(blue-red)*.012+(green-red)*.005);
      const stria=warp[i]+weft[j]+2.1*noise(x*.027,y*1.8);
      const granule=bell(), dust=bell();
      const texture=n*4.1+m*5.7+a*4.3+b*3.7+med*6.6+granule*17;
      const abrasion=clamp((n+.46*med+granule*.71+dust*.29-1.01)*1.9);
      const worn=abrasion*(.15+.50*stone)+.056;
      const glaze=clamp((red-green)/51);
      const valley=clamp((y-260)/290)*clamp((741-y)/112);
      const age=glaze*(7+valley*10)+4;
      const tone=stria+texture*(.75+.58*stone)+broad*6.4+band[i]+dust*3.3;
      data[k+3]=255;
      data[k]=mix(red,185,worn)-age+tone+2.5*bell()+med*2.6;
      data[k+1]=mix(green,143,worn)-age*.89+tone*.96+bell()*2;
      data[k+2]=mix(blue,78,worn)-age*.76+stone*4.3+tone*.92+bell()*3.5-broad*2.2;
    }
    if((j+1)%bandH===0 || j===h-1) {
      C.putImageData(out,0,j-j%bandH,0,0,w,1+j%bandH);
      k=0;
    }
  }
}
