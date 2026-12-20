// Mineral pigments, ink contours and glazes for the riverside scene.
(function (global) {
  'use strict';
  const NOISE_GLSL = /* glsl */ `
    uniform sampler2D uBrush;
    float wash(vec2 p){ return texture(uBrush,p).r; }
    float silk() {
      vec4 cloth=texelFetch(uBrush,ivec2(gl_FragCoord.xy)&ivec2(1023),0);
      return (cloth.a-.50)*.148+(cloth.r-.5)*.044;
    }
  `;

  // 1. Radiant Aged Silk Sky Dome with Glowing Antique Sun / Moon Disk
  const SKY_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 aPos;
    out vec2 vNdc;
    void main() {
      vNdc = aPos;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `;

  const SKY_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec2 vNdc;
    out vec4 fragColor;

    uniform mat4 uInvVP;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSkyTop;
    uniform vec3 uSkyMid;
    uniform vec3 uSkyHorizon;
    uniform vec3 uSunColor;
    uniform float uTime;

    ${NOISE_GLSL}

    void main() {
      vec4 wp = uInvVP * vec4(vNdc, 1.0, 1.0);
      vec3 dir = normalize(wp.xyz / wp.w - uCamPos);
      float h = clamp(dir.y, -0.15, 1.0);

      vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(-0.02, 0.26, h));
      col = mix(col, uSkyTop, smoothstep(0.22, 0.78, h));

      vec2 p = dir.xz / max(.16, h+.32);
      float stain = wash(p*.081+vec2(.00018*uTime,0.))-.5;
      col += stain*vec3(.085,.076,.05);
      // Keep the noon horizon as unpainted ochre silk. Retain the moon and
      // the angled dusk/dawn light when the visitor changes the mood.
      float sd = max(0.0,dot(dir,normalize(uSunDir)));
      float lowSun = 1.-smoothstep(.19,.285,uSunDir.y);
      float disk = smoothstep(.9985,.99885,sd)*max(lowSun,1.-smoothstep(.45,.84,uSkyHorizon.r));
      col+=uSunColor*pow(sd,29.)*.07;
      col=mix(col,mix(vec3(.97,.87,.65),uSunColor,.62),disk*.78);
      fragColor=vec4(col+silk(),1.);
    }
  `;

  // 2. Overlapping mineral washes, drawn folds and granular pigment.
  const MOUNTAIN_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec2 aUv;
    layout(location = 3) in vec4 aMeta; // x = heightFrac(0..1), y = style(0=azurite,1=emerald,2=ochre/ground,3=distant), z = fluteRidge, w = farBias

    uniform mat4 uVP;

    out vec3 vWorldPos;
    out vec3 vNorm;
    out vec2 vUv;
    out vec4 vMeta;

    void main() {
      vWorldPos = aPos;
      vNorm = normalize(aNorm);
      vUv = aUv;
      vMeta = aMeta;
      gl_Position = uVP * vec4(aPos, 1.0);
    }
  `;

  const MOUNTAIN_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNorm;
    in vec2 vUv;
    in vec4 vMeta;
    out vec4 fragColor;

    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSilkBase;
    uniform vec3 uMistColor;
    uniform vec3 uSkyHorizon;
    uniform vec3 uLightTint;
    uniform vec3 uShadowTint;
    uniform float uStage;
    uniform float uMistDensity;
    uniform float uNightMode;
    uniform float uClipY; // > -100 during planar reflection pass!

    ${NOISE_GLSL}

    void main() {
      if (vWorldPos.y < uClipY) discard;

      float height=clamp(vMeta.x,0.,1.), style=vMeta.y, ridge=vMeta.z;
      vec3 normal=normalize(vNorm);
      vec3 delta=uCamPos-vWorldPos;
      float d=max(.01,length(delta)), y=vWorldPos.y;
      float steep=1.-clamp(normal.y,0.,1.);
      float view=abs(dot(normal,delta/d));
      float sun=dot(normal,normalize(uSunDir));
      float key=smoothstep(-.72,.8,sun);
      float edge=(1.-smoothstep(.015,.18,view))*smoothstep(.08,.41,steep);
      bool ground=style>1.5 && style<2.5;
      bool farRange=style>2.5;
      vec2 place=vWorldPos.xz+vec2(.24,-.11)*y;
      vec4 rock=texture(uBrush,vUv*vec2(.86,.55));
      vec4 detail=texture(uBrush,vUv*vec2(2.31,1.52)+vec2(.317,.214));
      vec4 strata=texture(uBrush,place*.018+vec2(.0,.005*y));
      float pool=strata.r-.5;
      float warp=pool*.217+(rock.r-.5)*.163+(detail.r-.5)*.068;
      float line=(rock.g-.51)*1.1+(detail.g-.51)*.39;
      float grain=(rock.a-.5)*.45+(detail.a-.5)*.37+(strata.g-.5)*.64;
      float groove=1.-smoothstep(-.93,-.05,ridge);
      float value=clamp(.43+key*.31+pool*.19+.125*ridge+.1*line+grain*.19,0.,1.);
      float layer=height+warp+ridge*.056;
      float contour=edge*.73+groove*.25+max(-line,0.)*.8;
      vec3 ink=vec3(.133,.103,.067);
      vec3 under=mix(uSilkBase,ink,clamp(contour+.11*(1.-key),0.,.92));
      vec4 layers=clamp(uStage-vec4(1.,2.,3.,4.),0.,1.);
      vec3 earth=mix(vec3(.41,.253,.109),vec3(.854,.691,.371),value);
      vec3 green=mix(vec3(.148,.363,.286),vec3(.619,.793,.547),value);
      vec3 blue=mix(vec3(.053,.215,.388),vec3(.216,.60,.758),value);
      float path=ground ? clamp(-ridge,0.,1.) : 0.;
      float greenCover=smoothstep(.14,.47,layer);
      float lapis=style<.5 ? smoothstep(.43,.78,layer) : smoothstep(.79,1.08,layer)*.44;
      if(ground){
        float bank=smoothstep(.51,2.8,y+pool*2.6);
        greenCover=bank*clamp(.61+.9*pool+.27*steep,.04,.84)*(1.-path*.92);
        lapis=smoothstep(8.,29.,y)*( .26+pool*.4);
        earth=mix(earth,vec3(.83,.683,.407),path*.86);
        earth=mix(earth,vec3(.27,.173,.089),.58*(1.-smoothstep(.1,.93,y)));
      }
      if(farRange){
        greenCover=.62*smoothstep(.23,.77,layer);
        lapis=.73*smoothstep(.52,.94,layer);
      }
      // Dark underdrawing, layered ochre, malachite, azurite, then broken
      // ink at the ridges. Vary pigment coverage independently of lighting.
      vec3 col=mix(under,earth,layers.x*.98);
      col=mix(col,green,greenCover*layers.y);
      col=mix(col,blue,lapis*layers.z);
      float fissure=(ground?.36:1.)*groove;
      float dry=clamp(.98+line*(ground?.24:.55)+grain*.22-.13*fissure+warp*.19,.48,1.39);
      col*=mix(1.,dry,layers.x);
      col=mix(col,ink,clamp(edge*.61+max(-line-.15,0.)*.43+fissure*.082,0.,.8)*layers.w);
      col+=vec3(.14,.158,.09)*layers.w*max(0.,line+pool-.23);
      col*=mix(vec3(1.),mix(uShadowTint,uLightTint,key),.54);
      col=mix(col,col*vec3(.44,.59,.85)+vec3(.013,.032,.063)*key,uNightMode);
      float skyDist=smoothstep(33.,388.,d);
      float cloud=exp(-max(y-2.,0.)*.04)*(.50+.67*pool);
      float haze=(.39*skyDist+.31*cloud*smoothstep(12.,137.,d)+vMeta.w*.31)*uMistDensity;
      if(farRange) haze=min(.91,.50+haze*.69+.13*(1.-height));
      vec3 air=mix(uMistColor,uSkyHorizon,skyDist);
      col=mix(col,air,clamp(haze,0.,.93));
      fragColor=vec4(col+silk()*(.95-.38*uNightMode),1.);
    }
  `;

  // 3. Shimmering Planar-Reflected Song River Water Shader (Live FBO Reflection + Golden Ripples + Foam!)
  const WATER_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    uniform mat4 uVP;
    uniform mat4 uReflVP;
    uniform float uTime;
    out vec3 vWorldPos;
    out vec4 vReflClip;
    void main() {
      vec3 p = aPos;
      p.y += sin(p.x * 0.18 + uTime * 1.05) * 0.04 + cos(p.z * 0.24 + uTime * 0.85) * 0.035;
      vWorldPos = p;
      vReflClip = uReflVP * vec4(p, 1.0);
      gl_Position = uVP * vec4(p, 1.0);
    }
  `;

  const WATER_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec4 vReflClip;
    out vec4 fragColor;

    uniform sampler2D uHeightMap;
    uniform vec4 uBoats[5]; // xz position, unit tangent
    uniform sampler2D uReflectTex;
    uniform vec4 uHeightBounds;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSkyHorizon;
    uniform vec3 uMistColor;
    uniform vec3 uSunColor;
    uniform vec3 uSilkBase;
    uniform float uTime;
    uniform float uStage;
    uniform float uMistDensity;
    uniform float uNightMode;

    ${NOISE_GLSL}

    void main() {
      vec2 xz = vWorldPos.xz;
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);
      float dist = length(uCamPos - vWorldPos);

      // Water depth follows the rendered shore and the sculpted rock faces.
      vec2 huv = (xz - vec2(uHeightBounds.x, uHeightBounds.z)) / vec2(uHeightBounds.y - uHeightBounds.x, uHeightBounds.w - uHeightBounds.z);
      float rawH = (huv.x >= 0.0 && huv.x <= 1.0 && huv.y >= 0.0 && huv.y <= 1.0)
        ? texture(uHeightMap, huv).r * 12.0 - 4.0
        : -3.6;
      float depth = max(0.0, -rawH);
      float shoreMask = 1.0 - smoothstep(0.0, 2.3, depth);

      // Pairs of drawn strokes are advected in two currents. Their mipmaps
      // merge the fine lines into a wash at long range.
      vec2 flow=xz*vec2(.021,.037);
      vec4 wide=texture(uBrush,flow*.57+vec2(.002,-.0026)*uTime);
      vec4 fine=texture(uBrush,flow+vec2(-.0038,.006)*uTime+.008*wide.rr);
      vec4 small=texture(uBrush,flow*2.63-vec2(.011,.0067)*uTime);
      float wave=wide.r-.5;
      float brush=(fine.b-.52)*.87+(small.b-.52)*.56+(wide.b-.52)*.46;
      vec2 uv=(vReflClip.xy/max(.001,vReflClip.w))*.5+.5;
      vec2 off=vec2(wave,brush+fine.r-.5)*vec2(.009,.019);
      vec3 reflection=texture(uReflectTex,clamp(uv+off,.002,.998)).rgb;
      float color=clamp(uStage-1.,0.,1.);
      vec3 river=mix(vec3(.572,.553,.318),vec3(.316,.413,.321),smoothstep(.04,3.9,depth));
      river+=vec3(.084,.076,.043)*(wave+fine.r-.5);
      float grazing=1.-clamp(V.y,0.,1.);
      float strength=.16+.37*grazing*grazing;
      vec3 col=mix(uSilkBase*.97,mix(river,reflection,strength),color);
      col+=vec3(.388,.361,.181)*brush;
      float edge=1.-smoothstep(.06,.54,depth+wave*.22);
      float foam=1.-smoothstep(.0,.14,abs(depth-.47+wave*.39+.08*sin(uTime*1.2+xz.x*.51)));
      col*=1.-.16*edge;
      col+=vec3(.17,.153,.078)*foam*shoreMask;
      // Two broken silk-white lines split at the prow and dissolve into the current.
      float feather=clamp(.09+fwidth(xz.x)+fwidth(xz.y),.09,.56);
      for(int i=0;i<5;i++){
        vec4 boat=uBoats[i];
        vec2 p=xz-boat.xy;
        if(dot(p,p)<145.){
          float tail=-dot(p,boat.zw);
          float side=abs(dot(p,vec2(boat.w,-boat.z)));
          float delta=side-(.97+.22*tail+wave*.28+brush*.15);
          float lines=1.-smoothstep(.0,feather,min(abs(delta),abs(delta-.36)*1.6));
          float fade=smoothstep(-2.5,.24,tail)*(1.-smoothstep(1.,10.,tail));
          col+=vec3(.26,.24,.135)*lines*fade*clamp(.72+brush*2.,0.,1.);
          col*=1.-.23*(1.-smoothstep(.48,1.37,length(vec2(tail*.38,side))));
        }
      }
      float glint=pow(max(0.,dot(reflect(-L,vec3(0.,1.,0.)),V)),68.);
      col+=uSunColor*glint*(.09+max(brush,0.)*.6);
      col=mix(col,col*vec3(.35,.49,.72)+glint*uSunColor*.16,uNightMode*.78);
      col=mix(col,mix(uMistColor,uSkyHorizon,.63),min(1.,smoothstep(70.,300.,dist)*uMistDensity));
      col=mix(col,uSkyHorizon,smoothstep(196.,292.,dist));
      fragColor=vec4(col+silk()*.84,1.);
    }
  `;

  // 4. Textured Gongbi Architecture, Bridge, Boat & Timber Shader
  const ARCH_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aCol;
    layout(location = 3) in vec2 aUv;
    layout(location = 4) in vec2 aAux; // x = swayWeight, y = flag (0=solid, 1=use uArchAtlas, 2=lantern/window glow)

    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform float uTime;

    out vec3 vWorldPos;
    out vec3 vNorm;
    out vec3 vCol;
    out vec2 vUv;
    out float vFlag;

    void main() {
      vec3 p = (uModel * vec4(aPos, 1.0)).xyz;
      if (aAux.x > 0.001) {
        float ph = p.x * 0.35 + p.z * 0.27;
        p.x += sin(uTime * 1.55 + ph) * 0.24 * aAux.x;
        p.z += cos(uTime * 1.2 + ph * 0.8) * 0.16 * aAux.x;
      }
      vWorldPos = p;
      vNorm = normalize(mat3(uModel) * aNorm);
      vCol = aCol;
      vUv = aUv;
      vFlag = aAux.y;
      gl_Position = uVP * vec4(p, 1.0);
    }
  `;

  const ARCH_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNorm;
    in vec3 vCol;
    in vec2 vUv;
    in float vFlag;
    out vec4 fragColor;

    uniform sampler2D uArchAtlas;
    ${NOISE_GLSL}
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uMistColor;
    uniform vec3 uSkyHorizon;
    uniform vec3 uLightTint;
    uniform vec3 uShadowTint;
    uniform float uStage;
    uniform float uMistDensity;
    uniform float uNightMode;
    uniform float uClipY;

    void main() {
      if (vWorldPos.y < uClipY) discard;
      float vis = smoothstep(3.2, 4.75, uStage);
      if (vis < 0.03) discard;

      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);
      float ndl = dot(N, L);
      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float dist = length(uCamPos - vWorldPos);

      vec3 baseCol = vCol;
      if (vFlag > 0.5 && vFlag < 1.5) {
        vec3 texCol = texture(uArchAtlas, vUv).rgb;
        baseCol = texCol * vCol;
      } else if (vFlag < -.5) {
        vec2 stone=vec2(vWorldPos.x+.7*vWorldPos.z,-vWorldPos.y+.17*vWorldPos.z);
        vec4 vein=texture(uBrush,stone*vec2(.21,.36));
        baseCol=mix(baseCol,vec3(.64,.55,.26),smoothstep(.48,1.,N.y+vein.r-.55)*.75);
        baseCol*=clamp(.81+.43*N.y+(vein.g-.52)*1.12+(vein.r-.5)*.77,.49,1.54);
      }

      // Warm Song architectural diffuse + subtle wood sheen on horizontal sunlit planks
      float shade = smoothstep(-0.28, 0.65, ndl);
      vec3 lit = baseCol * mix(uShadowTint * .80, uLightTint * .92, shade * .68 + .31);

      // Subtle gongbi ink edge outlining timber joinery & roof eaves
      float inkRim = (1.0 - smoothstep(.04, .27, ndv)) * .53;
      vec3 col = mix(lit, vec3(0.11, 0.08, 0.05), inkRim);

      // Warm glowing paper lanterns & automatic warm interior lattice-pane glow at Dusk & Moonlight!
      if (vFlag > 1.5) {
        float glow = 0.28 + uNightMode * 0.95;
        col = mix(col, vec3(1.0, 0.80, 0.42) * 1.38, clamp(glow * (uNightMode > 0.1 ? 1.0 : 0.26), 0.0, 1.0));
      } else if (uNightMode > 0.01) {
        // Detect bright warm silk-paper panes inside UV.LATTICE (u < 0.5, v > 0.5) so windows glow from within at night!
        float isLatticeUv = step(vUv.x, 0.49) * step(0.51, vUv.y) * step(0.5, vFlag);
        float paperBright = smoothstep(0.68, 0.84, baseCol.r) * smoothstep(0.62, 0.80, baseCol.g);
        float paneGlow = isLatticeUv * paperBright * smoothstep(0.18, 0.85, uNightMode);
        vec3 moonArch = mix(col, col * vec3(0.45, 0.58, 0.80), uNightMode);
        col = mix(moonArch, vec3(1.0, 0.76, 0.36) * 1.18, paneGlow * 0.88);
      }

      float mistH = exp(-max(0.0, vWorldPos.y - 2.0) / 16.0);
      float distFog = 1.0 - exp(-pow(dist / 260.0, 1.55));
      float totalFog = clamp(max(distFog * 0.84, mistH * 0.22) * uMistDensity, 0.0, 0.92);
      col = mix(col, mix(uMistColor, uSkyHorizon, clamp(distFog * 0.68, 0.0, 0.88)), totalFog);

      col = mix(uMistColor * 0.92, col, vis);
      fragColor = vec4(col+silk()*.71, vis);
    }
  `;

  // 5. Crisp Alpha-Cutout Gongbi Botanical Foliage, Plaque & Song Traveller Sprite Shader!
  const FOLIAGE_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aCol;
    layout(location = 3) in vec2 aUv;
    layout(location = 4) in vec2 aAux; // x = swayWeight, y = flag (0=foliage, 1=plaque/figure no-sway)

    uniform mat4 uVP;
    uniform float uTime;

    out vec3 vWorldPos;
    out vec3 vNorm;
    out vec3 vCol;
    out vec2 vUv;
    out float vFlag;

    void main() {
      vec3 p = aPos;
      if (aAux.x > 0.001) {
        float ph = p.x * 0.42 + p.z * 0.35 + p.y * 0.2;
        p.x += sin(uTime * 1.6 + ph) * 0.28 * aAux.x;
        p.z += cos(uTime * 1.25 + ph * 0.75) * 0.20 * aAux.x;
      }
      vWorldPos = p;
      vNorm = normalize(aNorm);
      vCol = aCol;
      vUv = aUv;
      vFlag = aAux.y;
      gl_Position = uVP * vec4(p, 1.0);
    }
  `;

  const FOLIAGE_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNorm;
    in vec3 vCol;
    in vec2 vUv;
    in float vFlag;
    out vec4 fragColor;

    uniform sampler2D uFoliageAtlas;
    ${NOISE_GLSL}
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uMistColor;
    uniform vec3 uSkyHorizon;
    uniform vec3 uLightTint;
    uniform vec3 uShadowTint;
    uniform float uStage;
    uniform float uMistDensity;
    uniform float uNightMode;
    uniform float uClipY;

    void main() {
      if (vWorldPos.y < uClipY) discard;
      float vis = vFlag > 1.5 ? smoothstep(2.8, 4.1, uStage) : smoothstep(3.2, 4.75, uStage);
      if (vis < 0.05) discard;

      vec4 tex = texture(uFoliageAtlas, vUv);
      if (tex.a < 0.42) discard;

      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);
      float dist = length(uCamPos - vWorldPos);

      // Soft backlit botanical shading + gentle sun illumination (never harsh black backfaces!)
      float twoSided = abs(dot(normalize(vNorm), L)) * 0.45 + 0.55;
      float backlit = pow(max(0.0, dot(-L, V)), 2.5) * 0.22 * (vFlag < 0.5 ? 1.0 : 0.0);
      vec3 col = tex.rgb * vCol * mix(uShadowTint * 0.92, uLightTint * 1.08, twoSided) + vec3(0.28, 0.25, 0.14) * backlit;

      if (uNightMode > 0.01) {
        col = mix(col, col * vec3(0.42, 0.56, 0.80), uNightMode);
      }

      float mistH = exp(-max(0.0, vWorldPos.y - 2.0) / 16.0);
      float distFog = 1.0 - exp(-pow(dist / 260.0, 1.55));
      float totalFog = clamp(max(distFog * 0.84, mistH * 0.22) * uMistDensity, 0.0, 0.92);
      col = mix(col, mix(uMistColor, uSkyHorizon, clamp(distFog * 0.68, 0.0, 0.88)), totalFog);

      fragColor = vec4(col*vec3(.89,.88,.75)+silk()*.58,1.);
    }
  `;

  // 6. Animated Multi-Strand Waterfall, Stepped Weir Rapids & Brook Shader
  const WATERFALL_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec2 aUv;
    uniform mat4 uVP;
    out vec2 vUv;
    out vec3 vWorldPos;
    void main() {
      vUv = aUv;
      vWorldPos = aPos;
      gl_Position = uVP * vec4(aPos, 1.0);
    }
  `;

  const WATERFALL_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec2 vUv;
    in vec3 vWorldPos;
    out vec4 fragColor;

    uniform float uTime;
    uniform float uStage;
    uniform vec3 uMistColor;
    uniform float uNightMode;
    uniform float uClipY;

    ${NOISE_GLSL}

    void main() {
      if (vWorldPos.y < uClipY) discard;
      float vis = smoothstep(3.5, 4.85, uStage);
      if (vis < 0.02) discard;

      float s1 = wash(vec2(vUv.x*1.8,vUv.y*.72-uTime*.27));
      float s2 = texture(uBrush,vec2(vUv.x*.46,vUv.y*2.2-uTime*.42)).g;
      float strands = smoothstep(0.24, 0.78, s1 * 0.6 + s2 * 0.4);

      float edgeFade = sin(vUv.x * 3.14159265);
      float topBot = smoothstep(.0,.047,vUv.y)*(1.-smoothstep(.87,1.,vUv.y));
      float alpha = (.50+.47*strands)*smoothstep(.05,.18,edgeFade) * topBot * vis;

      vec3 foamCol = mix(vec3(0.97, 0.94, 0.86), vec3(0.76, 0.87, 0.96), uNightMode * 0.72);
      vec3 col = mix(uMistColor * 0.95, foamCol, 0.58 + 0.42 * strands);
      fragColor = vec4(col, alpha);
    }
  `;

  // 7. Layered Drifting Silk Valley Mist Ribbons
  const MIST_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec2 aUv;
    layout(location = 2) in float aAlpha;
    uniform mat4 uVP;
    uniform float uTime;
    out vec2 vUv;
    out float vAlpha;
    out vec3 vWorldPos;
    void main() {
      vec3 p = aPos;
      p.x += sin(uTime * 0.08 + aPos.z * 0.05) * 4.5;
      vUv = aUv;
      vAlpha = aAlpha;
      vWorldPos = p;
      gl_Position = uVP * vec4(p, 1.0);
    }
  `;

  const MIST_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec2 vUv;
    in float vAlpha;
    in vec3 vWorldPos;
    out vec4 fragColor;

    uniform float uTime;
    uniform float uStage;
    uniform vec3 uMistColor;
    uniform vec3 uCamPos;
    uniform float uMistDensity;
    uniform float uClipY;

    ${NOISE_GLSL}

    void main() {
      if (vWorldPos.y < uClipY) discard;
      float vis = smoothstep(1.8, 3.6, uStage);
      if (vis < 0.02) discard;

      float dist = length(uCamPos - vWorldPos);
      float camFade = smoothstep(8.0, 28.0, dist);
      vec2 centered = vUv * 2.0 - 1.0;
      float radial = clamp(1.0 - dot(centered, centered), 0.0, 1.0);
      radial = radial * radial;

      float wisp = wash(vec2(vUv.x*.98 + uTime*.005,vUv.y*.37-uTime*.001));
      float a = radial * smoothstep(0.28, 0.78, wisp) * vAlpha * uMistDensity * vis * camFade;
      if (a < 0.005) discard;
      fragColor = vec4(uMistColor * 1.04, a);
    }
  `;

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.shaders = {
    SKY_VS, SKY_FS,
    MOUNTAIN_VS, MOUNTAIN_FS,
    WATER_VS, WATER_FS,
    ARCH_VS, ARCH_FS,
    FOLIAGE_VS, FOLIAGE_FS,
    WATERFALL_VS, WATERFALL_FS,
    MIST_VS, MIST_FS,
  };
})(window);
