// 相机采用向右、向上、向前三个单位向量，倒影只需沿江面翻转世界。
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 ink;
layout(location=2) in vec4 attr;
uniform vec3 eye,forward,right,up,axle;
uniform float time;
uniform vec2 lens;
uniform int pass;
out vec3 world,col;
out vec2 uv;
out float aux;
flat out int kind;

vec3 shadowCoord(vec3 p){
  return vec3((p.x+.72*p.y+5.)/137.,(p.z-.39*p.y+24.)/108.,.90-p.y/72.);
}
void main(){
  vec3 p=pos;
  uv=attr.xy;kind=int(attr.z+.5);aux=attr.w;col=ink;
  if(kind==3||kind==7||kind==11){
    float size=abs(uv.x);
    uv=vec2(uv.x>0.?1.:0.,uv.y>0.?1.:0.);
    if(kind==3){
      p.x+=.048*sin(time*1.19+pos.x*.6+pos.y*1.36)*size;
    }else{
      float f=fract(time*(kind==7?.72:.295)+aux);
      p.y+=f*(kind==7?.51:2.13);
      p.xz+=vec2(sin(aux*12.),cos(aux*15.))*f*size*1.4;
      col*=.96+.04*sin(aux*2.);
      aux=sin(f*3.14159);
    }
    if(pass==2)p.xz+=attr.xy;
    else p+=attr.x*right+attr.y*up;
  }else if(kind==4) {
    p.x+=.058*sin(time*4.+uv.x*11.-uv.y*7.)*uv.y;
    p.z+=.045*cos(time*6.+uv.x*18.-uv.y*7.);
  }else if(kind==6){
    float a=-time*.325;
    p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-axle.xy)+axle.xy;
  }else if(kind==9){
    p.y+=.054*sin(time*1.4+pos.x*.31+pos.z)+.043*cos(time+pos.z*.2);
  }else if(kind==8){
    float a=time*.081+aux*.036;
    p.y+=30.+5.*sin(a*2.)+.55*sin(time*4.6+aux*7.)*abs(uv.x);
    p.xz+=vec2(52.*sin(a),40.*cos(a)-25.);
  }
  world=p;
  if(pass==2){gl_Position=vec4(shadowCoord(p),1.);return;}
  if(pass==1)p.y=-p.y;
  vec3 d=p-eye;
  float depth=dot(d,forward);
  gl_Position=vec4(vec2(dot(d,right),dot(d,up))*lens,depth*1.00020-.14,depth);
}`;

const screen=`#version 300 es
precision highp float;
out vec2 st;
void main(){
  st=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(st*2.-1.,.999999,1.);
}`;
const skyShader=`#version 300 es
precision highp float;
in vec2 st;
uniform sampler2D grainTex;
uniform vec3 forward,right,up;
uniform float time;
uniform vec2 lens;
uniform int pass;
out vec4 frag;
void main(){
  vec2 q=(st*2.-1.)/lens;
  vec3 d=normalize(forward+q.x*right+q.y*up);
  if(pass==1)d.y=-d.y;
  vec2 p=d.xz/(max(d.y+.14,.065)*8.);
  vec2 wind=vec2(.00061*time,.0);
  float cloud=texture(grainTex,p*.67+wind).r*.66+texture(grainTex,p*1.74+wind*1.3).r*.34;
  vec3 sky=mix(vec3(.87,.76,.536),vec3(.63,.501,.29),smoothstep(-.14,.58,d.y+.064*(cloud-.5)));
  sky+=vec3(.087,.077,.046)*(cloud-.45);
  frag=vec4(sky,1.);
}`;

const fragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
in vec3 world,col;
in vec2 uv;
in float aux;
flat in int kind;
out vec4 frag;
uniform sampler2D grainTex,brushTex,leafTex,mirrorTex;
uniform sampler2DShadow shadeTex;
uniform vec3 eye;
uniform vec3 lastEye,lastRight,lastUp,lastForward;
uniform int pass;
uniform float time;

float shadow(vec3 p){
  vec3 q=vec3((p.x+.72*p.y+5.)/137.,(p.z-.39*p.y+24.)/108.,.90-p.y/72.)*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
  q.z-=.00159;
  return .25*(textureOffset(shadeTex,q,ivec2(-1,0))+textureOffset(shadeTex,q,ivec2(1,0))
          +textureOffset(shadeTex,q,ivec2(0,1))+textureOffset(shadeTex,q,ivec2(0,-1)));
}
void main(){
  if(pass==1&&world.y<-.015)discard;
  vec4 leaf=vec4(1.);
  if(kind==3){
    leaf=texture(leafTex,vec2(uv.x,1.-uv.y));
    if(leaf.a<.37)discard;
  }
  if(pass==2){frag=vec4(1.);return;}
  float d=length(world-eye);
  vec3 color=col;
  float alpha=1.;
  vec2 pt=world.xz+vec2(.28,.15)*world.y;
  float wax=texture(grainTex,pt*.039).r-.5;
  if(kind==1) {
    vec4 face=texture(brushTex,uv*vec2(1.,1.26));
    vec4 fold=texture(brushTex,uv*vec2(2.1,2.42)+.15);
    float line=(face.g-.52)*1.11+(fold.g-.52)*.49;
    float pool=face.r*.52+fold.r*.23+wax*.25-.375;
    float azurite=smoothstep(-.04,.21,col.b-col.r);
    color*=clamp(.99+line*.58+pool*.29+(face.a-.5)*.29,.56,1.39);
    color*=mix(vec3(1.,1.,.945),vec3(.76,1.05,1.025),azurite);
    color=mix(color,vec3(.121,.094,.047),.46*max(0.,-line-.16));
    color+=vec3(.22,.20,.14)*max(0.,pool+line-.23);
  }else if(kind==2) {
    vec3 n=texture(grainTex,pt*.154).rgb-.5;
    vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
    float hill=1.-abs(normal.y);
    color*=1.+wax*.29+.18*n.x+.092*n.y+.10*n.z;
    color=mix(color,color*vec3(.96,.83,.76),hill*.49);
    color+=vec3(.32,.22,.11)*hill*(texture(brushTex,pt*.074).g-.52);
    float stain=world.y+.33*n.y+.25*n.x;
    color=mix(color,vec3(.18,.15,.074),.53*(1.-smoothstep(.04,1.2,stain)));
    color+=vec3(.12,.092,.04)*(1.-smoothstep(.02,.13,abs(stain-.68)));
  }else if(kind==3) {
    color*=leaf.rgb*1.78;
  }else if(kind==4) {
    float fall=uv.y*max(.45,sqrt(aux*.112))-time*.37;
    vec2 n=texture(grainTex,vec2(uv.x*1.47,fall*.25)).rg;
    float f=sin(uv.x*101.+n.x*4.+fall*.9);
    float white=smoothstep(.34,.74,n.x*.42+n.y*.44+.17*f);
    color=mix(color*vec3(.78,.85,.87),vec3(1.,.986,.834),white*.91+.065);
  }else if(kind==5) {
    vec2 p=world.xz;
    vec2 a=p*vec2(.027,.067);
    vec4 far=texture(brushTex,a*.54+vec2(.003,-.005)*time);
    vec4 nearWave=texture(brushTex,a*1.51-vec2(.006,-.007)*time+.006*far.rr);
    float wave=(far.b-.52)+.68*(nearWave.b-.52);
    vec2 off=vec2(nearWave.r-.5,far.r-.5+wave)*vec2(.012,.021);
    vec3 ray=world-lastEye;
    vec2 uvR=.5+.5*vec2(dot(ray,lastRight),dot(ray,lastUp))/max(.001,dot(ray,lastForward));
    vec3 refl=texture(mirrorTex,clamp(uvR+off,vec2(.003),vec2(.997))).rgb;
    float grazing=abs((world.y-eye.y)/max(.01,d));
    color=mix(vec3(.254,.352,.254),vec3(.524,.556,.335),far.r);
    float strength=(.50-.33*grazing)*(world.y>0.?.54:1.);
    color=mix(color,refl,strength);
    color+=vec3(.317,.286,.147)*wave+vec3(.073,.066,.031)*(nearWave.r-.5);
  }else if(kind==7||kind==11) {
    float t=length(uv-.5)*2.;
    float edge=texture(grainTex,uv*.21+world.xz*.031+time*.011).r;
    alpha=(1.-smoothstep(.08,1.,t))*aux*(kind==7?.57:.24)*(.3+edge*1.29);
  }else if(kind!=8){
    vec2 n=texture(grainTex,uv*vec2(.98,.042)).rg;
    color*=.83+.19*n.r+.15*n.g;
    if(kind==10)color*=.86+.18*smoothstep(.12,.24,abs(fract(uv.x)-.5));
  }
  if(pass==0 && d<157. && kind!=4 && kind!=7 && kind!=11 && kind!=5){
    float shade=(1.-shadow(world))*(1.-smoothstep(85.,157.,d));
    color*=mix(vec3(1.),vec3(.647,.728,.772),shade*(kind==1?.66:1.));
  }
  float m=texture(grainTex,vec2(pt.x*.003+time*.0015,pt.y*.009+world.y*.021)).r;
  float mist=smoothstep(22.,132.,d)*exp(-abs(world.y-16.+m*7.)*.072);
  float fog=1.-exp(-pow(d*.00416,2.24));
  fog=1.-(1.-fog)*(1.-mist*(.115+.41*m));
  vec3 air=mix(vec3(.85,.716,.458),vec3(.76,.724,.524),smoothstep(0.,.59,(world.y-eye.y)/max(d,.2)));
  color=mix(color,air,fog);
  frag=vec4(color,alpha);
}`;

// 深度差提取外轮廓，丝线、轻微飞白及颗粒最后统一落在画面上。
const silkShader=`#version 300 es
precision highp float;
in vec2 st;
uniform sampler2D sceneTex,depthTex,grainTex,brushTex;
uniform vec2 resolution;
out vec4 frag;
float depth(vec2 q){return max(1.e-5,1.0001-texture(depthTex,q).r);}
void main(){
  vec2 px=1./resolution;
  vec3 noise=texture(grainTex,st*resolution/512.).rgb-.5;
  vec2 u=st+noise.gb*px*.52;
  float z=depth(u);
  vec2 e=vec2(px.x,0.),f=vec2(0.,px.y);
  float edge=max(abs(depth(u-e)+depth(u+e)-2.*z),abs(depth(u-f)+depth(u+f)-2.*z))/z;
  vec3 c=texture(sceneTex,u).rgb;
  float ink=smoothstep(.021,.24,edge)*(.49+.28*noise.g)*smoothstep(.00024,.0014,z);
  c=mix(c,c*vec3(.27,.32,.33)+vec3(.042,.029,.017),ink);
  c*=vec3(.988,.971,.921);
  c=(c-.46)*1.027+.46;
  vec4 cloth=texelFetch(brushTex,ivec2(gl_FragCoord.xy)&ivec2(1023),0);
  c+=vec3(noise.y*.022+(cloth.a-.5)*.153+(cloth.r-.5)*.043);
  c*=1.017-.23*dot(st-.5,st-.5);
  frag=vec4(c,1.);
}`;
