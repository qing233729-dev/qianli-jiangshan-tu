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
  vec3 sky=mix(vec3(.925,.771,.496),vec3(.329,.528,.538),smoothstep(.02,.86,d.y+.064*(cloud-.5)));
  sky=mix(sky,vec3(1.,.87,.644),smoothstep(.38,.85,cloud)*.69);
  vec3 sun=normalize(vec3(-.54,.39,-1.));
  float dist=length(d-sun);
  sky+=vec3(.23,.128,.013)*exp(-dist*3.8);
  sky=mix(sky,vec3(1.,.936,.683),1.-smoothstep(.054,.056,dist));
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
uniform vec2 resolution;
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
    float wash=texture(brushTex,uv).r-.5;
    float trace=texture(brushTex,uv*vec2(3.6,1.77)).r-.5;
    color*=.94+wash*1.18+trace*.37+.26*wax;
    color*=vec3(.89,.954,1.006);
    color=mix(color,color*vec3(.72,.885,1.085),smoothstep(-.03,.22,color.b-color.r)*.79);
    color+=vec3(.97,.89,.51)*max(0.,wash-.13)*.38;
  }else if(kind==2) {
    vec3 n=texture(grainTex,pt*.154).rgb-.5;
    vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
    float hill=1.-abs(normal.y);
    color*=1.+wax*.29+.18*n.x+.092*n.y+.10*n.z;
    color=mix(color,color*vec3(.96,.83,.76),hill*.49);
    color+=vec3(.32,.22,.11)*hill*(texture(brushTex,pt*.096).r-.5);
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
    vec2 a=p*vec2(.022,.104);
    vec3 r=texture(grainTex,a+vec2(time*.007,-time*.016)).rgb-.5;
    vec3 g=texture(grainTex,a*.53+vec2(-time*.0077,-time*.008)).rgb-.5;
    float wave=sin(p.y*8.4+g.r*11.+r.r*4.48+cos(p.x*1.17)*.54-time*2.4);
    vec2 off=vec2(r.x+g.y*.25,r.y+g.x+.22*wave)*.038;
    vec2 uvR=gl_FragCoord.xy/resolution;
    vec3 refl=texture(mirrorTex,clamp(uvR+off,vec2(.003),vec2(.997))).rgb;
    float glint=smoothstep(.62,.99,wave)*smoothstep(.01,.31,r.x+g.x);
    float grazing=abs((world.y-eye.y)/max(.01,d));
    color=mix(vec3(.228,.421,.338),vec3(.541,.621,.346),.5+g.x);
    float strength=.64-.46*grazing;
    if(world.y>0.)strength*=.47;
    color=mix(color,refl,strength);
    color+=vec3(.125,.123,.074)*(r.y+wave*.34+g.y);
    color+=vec3(.48,.365,.173)*glint*(1.-smoothstep(27.,99.,d));
    color+=vec3(.99,.74,.38)*max(0.,r.y-.27)*2.2;
  }else if(kind==7||kind==11) {
    float t=length(uv-.5)*2.;
    float edge=texture(grainTex,uv*.21+world.xz*.031+time*.011).r;
    alpha=(1.-smoothstep(.08,1.,t))*aux*(kind==7?.57:.24)*(.3+edge*1.29);
  }else if(kind!=8){
    vec2 n=texture(grainTex,uv*vec2(.98,.042)).rg;
    color*=.83+.19*n.r+.15*n.g;
    if(kind==10)color*=.86+.18*smoothstep(.12,.24,abs(fract(uv.x)-.5));
  }
  if(pass==0 && d<157. && kind!=4 && kind!=7 && kind!=11){
    float shade=(1.-shadow(world))*(1.-smoothstep(85.,157.,d));
    color*=mix(vec3(1.),vec3(.647,.728,.772),shade*(kind==1?.66:1.));
  }
  float m=texture(grainTex,vec2(pt.x*.003+time*.0015,pt.y*.009+world.y*.021)).r;
  float mist=smoothstep(22.,132.,d)*exp(-abs(world.y-16.+m*7.)*.072);
  float fog=1.-exp(-pow(d*.00416,2.24));
  fog=1.-(1.-fog)*(1.-mist*(.115+.41*m));
  vec3 air=mix(vec3(.985,.807,.532),vec3(.76,.793,.638),smoothstep(0.,.59,(world.y-eye.y)/max(d,.2)));
  color=mix(color,air,fog);
  frag=vec4(color,alpha);
}`;

// 深度差提取外轮廓，丝线、轻微飞白及颗粒最后统一落在画面上。
const silkShader=`#version 300 es
precision highp float;
in vec2 st;
uniform sampler2D sceneTex,depthTex,grainTex;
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
  c+=vec3(.026,.015,-.006);
  c=(c-.46)*1.073+.46;
  float thread=sin(gl_FragCoord.x*2.74)*.012+sin(gl_FragCoord.y*2.58)*.011;
  c+=vec3(noise.z*.053+noise.y*.025+noise.x*.036+thread*.79);
  c*=1.017-.23*dot(st-.5,st-.5);
  frag=vec4(c,1.);
}`;
