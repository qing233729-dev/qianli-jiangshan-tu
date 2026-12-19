// Overhauled Northern Song GLSL Shaders (v4):
//  - Radiant Aged Silk Sky + Glowing Antique Sun/Moon Disk
//  - Bump-Mapped Cunfa Mountain & Peak Shader (Jewel Lapis-Azurite + Luminous Malachite + Golden Ochre + Clip Plane + Live 5-Stage!)
//  - Planar-Reflected Mirror-Jade Song River Water with Golden Ripples & Shoreline Foam
//  - Textured Gongbi Architecture Shader (Cedar Planks, Nail Studs, Roof Tiles, Lattice Screens, Stone, Thatch, Lantern Glow)
//  - Alpha-Cutout Gongbi Botanical Foliage & Traveller Sprite Shader (Backlit Translucency + Wind Sway)
//  - Animated Multi-Strand Waterfall, Stepped Weir Rapids & Silky Valley Mist
(function (global) {
  'use strict';

  const NOISE_GLSL = /* glsl */ `
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p = rot * p * 2.05;
        a *= 0.5;
      }
      return v;
    }
    float silkWeave(vec2 sc) {
      float wx = sin(sc.x * 1.45) * 0.5 + 0.5;
      float wy = sin(sc.y * 1.45) * 0.5 + 0.5;
      float pat = mix(wx, wy, mod(floor(sc.x * 0.45) + floor(sc.y * 0.45), 2.0));
      return (pat - 0.5) * 0.026;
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

      // Subtle golden tea-patina silk sky clouds
      float cloud = fbm(dir.xz * 2.1 / max(0.22, h + 0.28) + vec2(uTime * 0.003, 0.0));
      col = mix(col, uSkyHorizon * 1.06, smoothstep(0.44, 0.86, cloud) * smoothstep(0.02, 0.25, h) * 0.24);

      // Crisp antique golden Song sun / moon orb hovering gently in the aged silk sky (never blown-out white!)
      float sd = max(0.0, dot(dir, normalize(uSunDir)));
      col += uSunColor * pow(sd, 14.0) * 0.11;
      col += uSunColor * pow(sd, 64.0) * 0.10;
      float disk = smoothstep(0.9966, 0.9975, sd);
      vec3 orbCol = mix(vec3(0.99, 0.94, 0.75), uSunColor * 1.06, 0.5);
      col = mix(col, orbCol, disk * 0.92);

      col += silkWeave(gl_FragCoord.xy);
      fragColor = vec4(col, 1.0);
    }
  `;

  // 2. Sculpted Bump-Mapped Northern Song Mountain & Peak Shader (Jewel Lapis-Azurite + Malachite + Ochre!)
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

    uniform sampler2D uCunfaTex;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSilkBase;
    uniform vec3 uMistColor;
    uniform vec3 uSkyHorizon;
    uniform vec3 uLightTint;
    uniform vec3 uShadowTint;
    uniform float uStage;
    uniform float uTime;
    uniform float uMistDensity;
    uniform float uNightMode;
    uniform float uClipY; // > -100 during planar reflection pass!

    ${NOISE_GLSL}

    void main() {
      if (vWorldPos.y < uClipY) discard;

      float hFrac   = clamp(vMeta.x, 0.0, 1.0);
      float style   = vMeta.y;
      float flute   = vMeta.z;
      float farBias = clamp(vMeta.w, 0.0, 1.0);

      vec3 N0 = normalize(vNorm);
      vec3 V  = normalize(uCamPos - vWorldPos);
      vec3 L  = normalize(uSunDir);
      float dist = length(uCamPos - vWorldPos);
      float elev = vWorldPos.y;
      float slope = 1.0 - clamp(N0.y, 0.0, 1.0);

      // Sample our high-res tileable Canvas-2D Cunfa brushwork + bump normal map!
      vec4 cf1 = texture(uCunfaTex, vUv);
      vec4 cf2 = texture(uCunfaTex, vUv * 2.15 + vec2(0.37, 0.19));
      float strokeInk = clamp(cf1.r * 0.68 + cf2.r * 0.45, 0.0, 1.0);
      vec2 bumpXY = ((cf1.gb * 2.0 - 1.0) * 0.72 + (cf2.gb * 2.0 - 1.0) * 0.38);
      float mineralGrain = (cf1.a * 0.6 + cf2.a * 0.4 - 0.5) * 0.11;

      // Perturb world normal along tangent plane for real tactile brushwork & rocky crag relief!
      vec3 upRef = abs(N0.y) < 0.94 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 T = normalize(cross(upRef, N0));
      vec3 B = cross(N0, T);
      float bumpAmt = (style > 2.5 ? 0.24 : 0.76) * smoothstep(0.03, 0.25, slope);
      vec3 N = normalize(N0 + (T * bumpXY.x + B * bumpXY.y) * bumpAmt);

      float ndl = dot(N, L);
      float ndlSmooth = dot(N0, L);
      float ndv = clamp(dot(N0, V), 0.0, 1.0);
      float softLight = smoothstep(-0.36, 0.76, ndl);
      float warmRim   = smoothstep(0.16, 0.80, ndlSmooth);

      // Rich organic painterly warp so pigment strata feel hand-washed along granite ridges, never striped!
      float nWarp = (fbm(vWorldPos.xz * 0.042 + vec2(2.3, -1.7)) - 0.5) * 0.30
                  + (fbm(vWorldPos.xy * 0.055 - vec2(1.1, 3.4)) - 0.5) * 0.16;

      // === AUTHENTIC MUSEUM NORTHERN SONG MINERAL PALETTE (王希孟石青石绿赭石) ===
      vec3 inkDeep    = vec3(0.10, 0.08, 0.055);
      vec3 inkBrush   = vec3(0.24, 0.19, 0.13);

      // Sunlit golden-ochre foothills, sandy shores & sunlit crag buttresses (赭石 / 螺黄)
      vec3 ochreHi    = vec3(0.86, 0.69, 0.41);
      vec3 ochreMid   = vec3(0.74, 0.55, 0.29);
      vec3 ochreDeep  = vec3(0.50, 0.34, 0.17);

      // Luminous Malachite Mineral Green (头绿 / 二绿 / 三绿)
      vec3 greenHi    = vec3(0.56, 0.77, 0.50);
      vec3 greenMid   = vec3(0.29, 0.60, 0.42);
      vec3 greenDeep  = vec3(0.14, 0.38, 0.29);

      // Deep Mineral Lapis-Azurite (头青 / 二青 / 三青)
      vec3 blueHi     = vec3(0.26, 0.56, 0.80);
      vec3 blueMid    = vec3(0.14, 0.38, 0.68);
      vec3 blueDeep   = vec3(0.08, 0.22, 0.46);

      // Stage progression weights
      float wOchre  = clamp(uStage - 1.0, 0.0, 1.0);
      float wGreen  = clamp(uStage - 2.0, 0.0, 1.0);
      float wBlue   = clamp(uStage - 3.0, 0.0, 1.0);
      float wFinish = clamp(uStage - 4.0, 0.0, 1.0);

      // Crisp silhouette ink contour + deep eroded flute gully ink crevices (山壑墨韵)
      float silInk   = (1.0 - smoothstep(0.09, 0.30, ndv)) * smoothstep(0.10, 0.35, slope) * (1.0 - farBias * 0.65);
      float gullyInk = smoothstep(0.05, -0.78, flute) * 0.36 * (1.0 - farBias * 0.62);

      // Stage 1: Aged Silk + Chiseled Hemp-Fiber Cunfa Ink Draft (素绢墨稿)
      float inkStrength = strokeInk * (0.34 + 0.56 * smoothstep(0.06, 0.46, slope)) * (1.0 - farBias * 0.62);
      vec3 col = uSilkBase;
      col = mix(col, inkBrush, clamp(inkStrength * 0.72 + (1.0 - softLight) * 0.20 * slope + gullyInk * 0.85, 0.0, 0.88));
      col = mix(col, inkDeep, silInk * 0.76);

      // Stage 2: Warm Radiant Golden-Ochre Base & Winding Footpaths (赭石打底)
      vec3 ochreCol = mix(ochreDeep, ochreHi, clamp(softLight * 0.76 + 0.20 + mineralGrain - gullyInk * 0.35, 0.0, 1.0));
      float pathGlow = (style > 1.5 && style < 2.5) ? clamp(-flute, 0.0, 1.0) : 0.0;
      vec3 pathCol = vec3(0.90, 0.79, 0.54);
      ochreCol = mix(ochreCol, pathCol, pathGlow * 0.78);
      // Warm sunlit ochre climbs boldly up sunlit crag ribs & lower mountain shoulders
      float ochreReach = style > 1.5 && style < 2.5 ? 1.0 : (1.0 - smoothstep(0.28, 0.74, hFrac + nWarp));
      float sunlitRock = warmRim * smoothstep(0.20, 0.55, slope) * 0.58 * (1.0 - hFrac * 0.55);
      float ochreAmt = clamp(max(ochreReach, sunlitRock), 0.0, 1.0) * smoothstep(-0.6, 0.5, elev);
      col = mix(col, ochreCol * (1.0 - inkStrength * 0.38 - gullyInk * 0.28), wOchre * ochreAmt);

      // Stage 3: Luminous Malachite Mineral Wash (石绿赋彩)
      vec3 malCol = mix(greenDeep, greenHi, clamp(softLight * 0.74 + 0.20 + mineralGrain + flute * 0.16 - gullyInk * 0.25, 0.0, 1.0));
      float greenMask = 0.0;
      if (style < 0.5) {
        // Azurite Peak: painterly emerald shoulders bridging warm ochre foot -> lapis summit!
        greenMask = smoothstep(0.16, 0.48, hFrac + nWarp) * (1.0 - smoothstep(0.56, 0.86, hFrac + nWarp) * 0.58);
      } else if (style < 1.5) {
        // Emerald Peak: sweeping sunlit ochre-to-malachite mineral wash!
        greenMask = smoothstep(0.16, 0.46, hFrac + nWarp) * (0.94 - warmRim * 0.22 * (1.0 - hFrac));
      } else if (style < 2.5) {
        // Ground & village shores: lush soft meadow patches framing golden beaches & winding ochre paths!
        float meadowN = fbm(vWorldPos.xz * 0.045 + vec2(4.2, -2.1));
        float meadowPatch = smoothstep(0.36, 0.68, meadowN) * smoothstep(1.3, 3.6, elev) * (1.0 - pathGlow * 0.95) * 0.62;
        greenMask = max(smoothstep(3.2, 9.0, elev + nWarp * 14.0) * (1.0 - pathGlow * 0.92) * 0.86, meadowPatch);
      } else {
        // Distant golden-silk back range: whisper of pale tea-celadon!
        greenMask = smoothstep(0.24, 0.72, hFrac + nWarp) * 0.14;
      }
      col = mix(col, malCol * (1.0 - inkStrength * 0.36 - gullyInk * 0.25), wGreen * clamp(greenMask, 0.0, 0.92));

      // Stage 4: Deep Mineral Lapis-Azurite Peak Crowns & Shadowed Crests (石青点染)
      vec3 azCol = mix(blueDeep, blueHi, clamp(softLight * 0.70 + 0.22 + mineralGrain + flute * 0.18 - gullyInk * 0.22, 0.0, 1.0));
      float blueMask = 0.0;
      if (style < 0.5) {
        // Azurite Peak: vibrant lapis-azurite crowning steep upper ridges & craggy summits!
        blueMask = smoothstep(0.36, 0.70, hFrac + nWarp * 0.85 + flute * 0.10) * 0.94;
      } else if (style < 1.5) {
        // Emerald Peak: jewel teal-azurite accent on the very crest & shaded clefts
        blueMask = smoothstep(0.68, 0.96, hFrac + nWarp * 0.65 - warmRim * 0.18) * 0.52;
      } else if (style > 2.5) {
        // Distant misty horizon peaks: warm aged golden-ochre silhouette dissolving softly into sky!
        blueMask = 0.0;
      }
      col = mix(col, azCol * (1.0 - inkStrength * 0.32 - gullyInk * 0.22), wBlue * clamp(blueMask, 0.0, 0.95));

      // Wet golden-brown shoreline contact band right at y ∈ [-0.4, 0.85]
      float wetBank = (1.0 - smoothstep(0.0, 0.85, elev)) * smoothstep(-1.2, 0.0, elev);
      col = mix(col, vec3(0.45, 0.31, 0.17), wetBank * 0.42 * wOchre);

      // Re-outline silhouette contours cleanly over mineral pigments (复勾提神)
      col = mix(col, inkDeep, silInk * 0.48 * (0.4 + 0.6 * wFinish));

      // Warm Song gallery key/fill tinting
      vec3 lighting = mix(uShadowTint, uLightTint, softLight * 0.80 + 0.20);
      col *= mix(vec3(1.0), lighting, 0.35 + 0.65 * wFinish);

      // Moonlit Indigo mood transformation
      if (uNightMode > 0.01) {
        vec3 moonCol = col * vec3(0.38, 0.54, 0.82);
        float moonRim = smoothstep(0.3, 0.9, ndl) * 0.24;
        col = mix(col, moonCol + vec3(0.10, 0.17, 0.28) * moonRim, uNightMode);
      }

      // Authentic layered silk mist & aerial perspective (烟岚云气与三远法)
      float mistHeight = exp(-max(0.0, elev - 2.0) / (15.0 + farBias * 18.0));
      float mistCloud = mistHeight * (0.36 + 0.64 * fbm(vWorldPos.xz * 0.015 + vec2(uTime * 0.012, 0.0)));
      float distFog = 1.0 - exp(-pow(dist / 275.0, 1.55));
      // Distant style=3 back-range peaks glow warmly in aged silk mist!
      float distantVeil = style > 2.5 ? (0.56 + 0.28 * (1.0 - hFrac)) : farBias * 0.38;
      float totalMist = clamp(max(max(distFog * 0.78, distantVeil), mistCloud * 0.38) * uMistDensity * (0.25 + 0.75 * wGreen), 0.0, 0.90);
      vec3 mistTarget = style > 2.5
        ? mix(uSilkBase * 1.04, uSkyHorizon, 0.55)
        : mix(uMistColor, uSkyHorizon, clamp(distFog * 0.65, 0.0, 0.88));
      col = mix(col, mistTarget, totalMist);

      col += silkWeave(gl_FragCoord.xy) * (0.8 - distFog * 0.35);
      fragColor = vec4(col, 1.0);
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

      // Sample analytical shore height texture for shallow jade water & crisp shoreline foam
      vec2 huv = (xz - vec2(uHeightBounds.x, uHeightBounds.z)) / vec2(uHeightBounds.y - uHeightBounds.x, uHeightBounds.w - uHeightBounds.z);
      float rawH = (huv.x >= 0.0 && huv.x <= 1.0 && huv.y >= 0.0 && huv.y <= 1.0)
        ? texture(uHeightMap, huv).r * 12.0 - 4.0
        : -3.6;
      float depth = max(0.0, -rawH);
      float shoreMask = 1.0 - smoothstep(0.0, 2.3, depth);

      // Authentic Song fine horizontal animated water ripples (金波细水纹 — organic FBM, zero zebra striping!)
      float wNoise = fbm(xz * 0.14 + vec2(uTime * 0.10, -uTime * 0.06));
      float fineN  = vnoise(vec2(xz.x * 0.22, xz.y * 0.95) + vec2(uTime * 0.18, -uTime * 0.12));
      float wave1 = sin(xz.y * 0.85 + wNoise * 6.5 - uTime * 0.55);
      float wave2 = (fineN - 0.5) * 2.0;
      float rippleRidge = smoothstep(0.58, 0.92, wave1 * 0.55 + fineN * 0.55);

      // Sample REAL-TIME Planar Mirror Reflection FBO (exact projective uReflVP, gentle organic shimmer!)
      vec2 reflUv = (vReflClip.xy / max(0.001, vReflClip.w)) * 0.5 + 0.5;
      vec2 distort = vec2(wave2 * 0.0036, wave1 * 0.0052 + wave2 * 0.0024) * clamp(1.0 - dist / 240.0, 0.20, 1.0);
      vec3 reflCol = texture(uReflectTex, clamp(reflUv + distort, 0.002, 0.998)).rgb;

      // Translucent mineral jade-gold river base tone
      float wColor = clamp(uStage - 1.0, 0.0, 1.0);
      vec3 shallowCol = vec3(0.46, 0.56, 0.42);
      vec3 deepCol    = vec3(0.24, 0.45, 0.42);
      vec3 waterBase  = mix(shallowCol, deepCol, smoothstep(0.25, 2.6, depth));

      // Blend rich real-time mirrored mountain & bridge reflections!
      float fresnel = clamp(0.28 + 0.56 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.2), 0.28, 0.84);
      vec3 waterCol = mix(waterBase, reflCol, fresnel);

      // Stage 1: pure antique silk river expanse with fine ink ripple strokes
      vec3 silkWater = uSilkBase * 0.985;
      silkWater = mix(silkWater, vec3(0.28, 0.23, 0.16), rippleRidge * 0.16);
      vec3 col = mix(silkWater, waterCol, wColor * 0.94);

      // Sparkling golden silk wave crests catching the sun/moon!
      vec3 wNorm = normalize(vec3(wave2 * 0.08, 1.0, wave1 * 0.10));
      float sunGlint = pow(max(0.0, dot(reflect(-L, wNorm), V)), 64.0);
      col += uSunColor * (rippleRidge * 0.14 + sunGlint * 0.34) * (0.25 + 0.75 * wColor);

      // Delicate foaming ripples lapping every sandy shore & boulder
      float lapWave = sin(depth * 9.5 - uTime * 1.5 + vnoise(xz * 0.55) * 2.2) * 0.5 + 0.5;
      float foam = shoreMask * smoothstep(0.25, 0.82, lapWave) * (1.0 - smoothstep(0.9, 1.65, depth));
      col = mix(col, uMistColor * 1.08, foam * 0.48 * wColor);

      if (uNightMode > 0.01) {
        col = mix(col, col * vec3(0.45, 0.60, 0.84) + uSunColor * sunGlint * 0.24, uNightMode * 0.55);
      }

      // Seamless horizon mist dissolve
      float distFog = 1.0 - exp(-pow(dist / 260.0, 1.55));
      col = mix(col, mix(uMistColor, uSkyHorizon, 0.68), clamp(distFog * 0.92 * uMistDensity, 0.0, 0.95));

      col += silkWeave(gl_FragCoord.xy) * 0.65;
      fragColor = vec4(col, 1.0);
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
      }

      // Warm Song architectural diffuse + subtle wood sheen on horizontal sunlit planks
      float shade = smoothstep(-0.28, 0.65, ndl);
      vec3 lit = baseCol * mix(uShadowTint * 0.88, uLightTint * 1.10, shade * 0.74 + 0.26);

      // Subtle gongbi ink edge outlining timber joinery & roof eaves
      float inkRim = (1.0 - smoothstep(0.06, 0.25, ndv)) * 0.30;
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
      fragColor = vec4(col, vis);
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

      fragColor = vec4(col, 1.0);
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

      float s1 = vnoise(vec2(vUv.x * 20.0, vUv.y * 6.0 - uTime * 2.8));
      float s2 = vnoise(vec2(vUv.x * 36.0 + 4.1, vUv.y * 11.0 - uTime * 4.4));
      float strands = smoothstep(0.24, 0.78, s1 * 0.6 + s2 * 0.4);

      float edgeFade = sin(vUv.x * 3.14159265);
      float topBot = smoothstep(0.0, 0.09, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
      float alpha = (0.38 + 0.58 * strands) * smoothstep(0.04, 0.30, edgeFade) * topBot * vis;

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

      float wisp = fbm(vec2(vUv.x * 3.8 + uTime * 0.035, vUv.y * 2.4 - uTime * 0.012));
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
