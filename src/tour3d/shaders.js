// Custom WebGL2 GLSL shaders for authentic Northern Song blue-green mineral painting (青绿山水 NPR)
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
    // Subtle orthogonal Song silk warp & weft texture overlay
    float silkWeave(vec2 sc) {
      float wx = sin(sc.x * 1.45) * 0.5 + 0.5;
      float wy = sin(sc.y * 1.45) * 0.5 + 0.5;
      float pat = mix(wx, wy, mod(floor(sc.x * 0.45) + floor(sc.y * 0.45), 2.0));
      return (pat - 0.5) * 0.032;
    }
  `;

  // 1. Aged Silk Handscroll Sky Dome Shader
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

      float h = clamp(dir.y, -0.1, 1.0);
      vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.28, h));
      col = mix(col, uSkyTop, smoothstep(0.24, 0.78, h));

      // Gentle antique tea-patina clouds mottling the upper silk
      float cloud = fbm(dir.xz * 2.2 / max(0.22, h + 0.28) + vec2(uTime * 0.004, 0.0));
      col = mix(col, uSkyHorizon * 1.04, smoothstep(0.45, 0.85, cloud) * smoothstep(0.02, 0.22, h) * 0.24);

      // Soft sun / moon silk halo
      float sd = max(0.0, dot(dir, normalize(uSunDir)));
      col += uSunColor * pow(sd, 12.0) * 0.22;
      col += uSunColor * smoothstep(0.997, 0.9993, sd) * 0.55;

      // Authentic subtle silk weave grain across sky
      col += silkWeave(gl_FragCoord.xy);
      fragColor = vec4(col, 1.0);
    }
  `;

  // 2. Master Northern Song Blue-Green Mountain & Terrain Shader (Live 5-Stage Pigment Uniform!)
  const TERRAIN_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec2 aMeta; // x = ridgeFactor, y = farBias

    uniform mat4 uVP;

    out vec3 vWorldPos;
    out vec3 vNorm;
    out vec2 vMeta;

    void main() {
      vWorldPos = aPos;
      vNorm = normalize(aNorm);
      vMeta = aMeta;
      gl_Position = uVP * vec4(aPos, 1.0);
    }
  `;

  const TERRAIN_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNorm;
    in vec2 vMeta;
    out vec4 fragColor;

    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSilkBase;
    uniform vec3 uMistColor;
    uniform vec3 uSkyHorizon;
    uniform vec3 uLightTint;
    uniform vec3 uShadowTint;
    uniform float uStage;     // 1.0 .. 5.0 smoothly animated!
    uniform float uTime;
    uniform float uMistDensity;
    uniform float uNightMode;

    ${NOISE_GLSL}

    void main() {
      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);

      float elev = vWorldPos.y;
      float slope = 1.0 - clamp(N.y, 0.0, 1.0);
      float dist = length(uCamPos - vWorldPos);
      float farBias = clamp(vMeta.y, 0.0, 1.0);
      float ridge = clamp(vMeta.x, -0.3, 1.0);

      float ndl = dot(N, L);
      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float softLight = smoothstep(-0.35, 0.72, ndl);

      // Multi-scale domain-warped mineral fBm for smooth velvety transitions (zero blocky grid noise!)
      float nMacro = fbm(vWorldPos.xz * 0.030 + vec2(3.1, 1.7));
      float nMid   = fbm(vWorldPos.xz * 0.095 + vec2(-5.4, 2.3));
      float nFine  = vnoise(vWorldPos.xz * 0.85 + vec2(elev * 0.25, -elev * 0.18));
      float nCrystal = vnoise(vWorldPos.xz * 2.15 + vec2(-elev * 0.4, elev * 0.3));
      float nGrain = nFine * 0.55 + nCrystal * 0.45;
      float warp   = (nMacro - 0.5) * 18.0 + (nMid - 0.5) * 7.5;

      // === Authentic Northern Song Jewel Mineral Pigment Palette ===
      vec3 silkInkPaper = uSilkBase;
      vec3 inkDeep  = vec3(0.10, 0.08, 0.05);
      vec3 inkMid   = vec3(0.24, 0.20, 0.14);

      vec3 ochreLight = vec3(0.82, 0.64, 0.39);
      vec3 ochreMid   = vec3(0.70, 0.50, 0.26);
      vec3 ochreRich  = vec3(0.56, 0.36, 0.18);

      vec3 greenPale  = vec3(0.50, 0.69, 0.52); // 四绿
      vec3 greenMid   = vec3(0.20, 0.50, 0.38); // 二绿 / 三绿
      vec3 greenDeep  = vec3(0.11, 0.36, 0.28); // 头绿

      vec3 bluePale   = vec3(0.32, 0.54, 0.58); // 远山青黛
      vec3 blueMid    = vec3(0.10, 0.34, 0.46); // 二青
      vec3 blueDeep   = vec3(0.05, 0.20, 0.32); // 头青

      // Stage progression weights (smooth live painting wipe!)
      float wOchre  = clamp(uStage - 1.0, 0.0, 1.0);
      float wGreen  = clamp(uStage - 2.0, 0.0, 1.0);
      float wBlue   = clamp(uStage - 3.0, 0.0, 1.0);
      float wFinish = clamp(uStage - 4.0, 0.0, 1.0);

      // Directional hemp-fiber & axe-cut cunfa brush texture (披麻皴与斧劈皴 — smooth flowing strokes)
      vec2 horiz = normalize(vec2(N.x, N.z) + vec2(0.001, 0.0));
      float alongContour = dot(vWorldPos.xz, vec2(-horiz.y, horiz.x));
      float cunfaNoise = vnoise(vec2(alongContour * 0.44 + nMacro * 3.8, elev * 0.11 + nMid * 1.1));
      float cunfaFine  = vnoise(vec2(alongContour * 0.96 + 7.2, elev * 0.22));
      float cunfaMask  = smoothstep(0.58, 0.84, cunfaNoise * 0.66 + cunfaFine * 0.34);
      float cunfaStrength = cunfaMask * smoothstep(0.14, 0.44, slope) * (1.0 - farBias * 0.72);

      // Crispy silhouette ink outline (外轮廓勾勒) & ridge crest crease accent
      float silEdge = (1.0 - smoothstep(0.11, 0.36, ndv)) * smoothstep(0.08, 0.35, slope);
      float ridgeLine = smoothstep(0.28, 0.72, ridge) * (0.45 + 0.55 * nMid);

      // Stage 1: Raw Aged Silk + Ink Outlines & Cunfa Brushwork (素绢墨稿)
      float shadowWash = (1.0 - softLight) * 0.22 * smoothstep(0.05, 0.35, slope);
      vec3 col = silkInkPaper;
      col = mix(col, inkMid, shadowWash + cunfaStrength * 0.46);
      col = mix(col, inkDeep, silEdge * 0.78 + ridgeLine * 0.18 * (1.0 - farBias * 0.5));

      // Stage 2: Warm Golden-Ochre Base & Sandy Spits (赭石打底)
      vec3 ochreCol = mix(ochreRich, ochreLight, clamp(softLight * 0.75 + nMid * 0.35, 0.0, 1.0));
      // Sunlit rock cheeks stay warmly ochre even higher up!
      float ochreHeight = 1.0 - smoothstep(14.0, 52.0, elev + warp);
      float sunlitCheek = smoothstep(0.32, 0.78, ndl) * smoothstep(0.22, 0.55, slope) * smoothstep(6.0, 42.0, elev) * 0.58;
      float shoreMask   = smoothstep(-0.3, 0.9, elev);
      float ochreAlpha  = clamp(max(ochreHeight * 0.92, sunlitCheek) + (1.0 - smoothstep(0.5, 6.0, elev)) * 0.95, 0.0, 1.0);
      vec3 afterOchre = mix(col, mix(ochreCol, ochreMid, cunfaStrength * 0.35), wOchre * ochreAlpha * shoreMask);
      col = mix(afterOchre, inkDeep, silEdge * 0.22 * wOchre);

      // Stage 3: Velvety Mineral Malachite Wash (石绿赋彩)
      // Covers mid-elevation rolling slopes & tops of foothills while leaving warm ochre shores visible!
      float greenLow = smoothstep(3.2, 13.5, elev + warp * 0.55);
      // Reduce malachite slightly on bright exposed ochre cheeks
      float greenMask = greenLow * (1.0 - sunlitCheek * 0.62) * (0.72 + 0.28 * nMacro);
      vec3 malachite = mix(greenDeep, greenPale, clamp(softLight * 0.65 + nMid * 0.42, 0.0, 1.0));
      // Subtle crystalline mineral grain sparkle
      malachite += (nGrain - 0.5) * 0.075 * (1.0 - farBias * 0.6);
      vec3 afterGreen = mix(col, malachite, wGreen * clamp(greenMask, 0.0, 0.92));
      col = mix(afterGreen, inkDeep, cunfaStrength * 0.34 * wGreen * greenLow);

      // Stage 4: Signature Intense Azurite Peak Crowns & Moss Dots (石青点染与苔点)
      // Tallest peaks, sharp ridge spines, and distant ranges take jewel-like azurite!
      float blueElev = smoothstep(20.0, 56.0, elev + warp * 0.65 + ridge * 16.0);
      float blueSlope = smoothstep(0.28, 0.62, slope) * smoothstep(10.0, 26.0, elev) * 0.48;
      float farAzurite = farBias * smoothstep(4.0, 28.0, elev) * 0.85;
      float blueMask = clamp(max(max(blueElev, blueSlope), farAzurite), 0.0, 0.95);
      vec3 azurite = mix(blueDeep, mix(blueMid, bluePale, farBias * 0.72), clamp(softLight * 0.58 + nMid * 0.3, 0.0, 1.0));
      azurite += (nGrain - 0.5) * 0.065;
      vec3 afterBlue = mix(col, azurite, wBlue * blueMask);

      // Northern Song moss dots (攒三聚五墨青苔点) scattered organically along upper ridges & rocky seams
      float mossCluster = vnoise(vWorldPos.xz * 0.28 + vec2(12.3, -4.7));
      float mossSpeck   = vnoise(vWorldPos.xz * 1.45 + vec2(2.7, 9.1));
      float mossMask    = smoothstep(0.62, 0.78, mossCluster) * smoothstep(0.66, 0.82, mossSpeck) * smoothstep(0.18, 0.62, ridge + slope * 0.4) * smoothstep(5.0, 24.0, elev) * (1.0 - farBias * 0.7);
      afterBlue = mix(afterBlue, vec3(0.06, 0.12, 0.10), mossMask * 0.75 * wBlue);
      col = afterBlue;

      // Wet dark-ochre shoreline edge right at y ∈ [-0.2, 0.75]
      float wetShore = (1.0 - smoothstep(0.0, 0.85, elev)) * smoothstep(-1.5, 0.0, elev);
      col = mix(col, vec3(0.32, 0.25, 0.17), wetShore * 0.48 * wOchre);

      // Reinforce crisp Song contour ink outline over final mineral layers (复勾提神)
      col = mix(col, inkDeep, silEdge * 0.58 * (0.4 + 0.6 * wFinish));

      // Gentle Song directional tint & atmospheric warmth (no harsh 3D plastic lighting!)
      vec3 lighting = mix(uShadowTint, uLightTint, softLight * 0.85 + 0.15);
      col *= mix(vec3(1.0), lighting, 0.35 + 0.65 * wFinish);

      // Cool moonlight shift when in Moonlit Indigo mode
      if (uNightMode > 0.01) {
        vec3 moonCol = col * vec3(0.42, 0.56, 0.78);
        float moonRim = smoothstep(0.35, 0.9, ndl) * 0.22;
        col = mix(col, moonCol + vec3(0.08, 0.14, 0.22) * moonRim, uNightMode);
      }

      // Authentic layered valley mist & aerial perspective (烟岚云气与三远法)
      float mistHeight = exp(-max(0.0, elev - 2.0) / (15.5 + farBias * 14.0));
      float mistBand = mistHeight * (0.42 + 0.58 * fbm(vWorldPos.xz * 0.014 + vec2(uTime * 0.012, 0.0)));
      float distFog = 1.0 - exp(-pow(dist / 255.0, 1.55));
      float farSoften = farBias * 0.52 * (1.0 - smoothstep(18.0, 72.0, elev) * 0.48);
      float totalMist = clamp(max(max(distFog * 0.82, farSoften), mistBand * 0.56) * uMistDensity * (0.28 + 0.72 * wGreen), 0.0, 0.92);
      vec3 mistTarget = mix(uMistColor, uSkyHorizon, clamp(distFog * 0.65, 0.0, 0.85));
      col = mix(col, mistTarget, totalMist);

      // Subtle silk weave across close & mid painting
      col += silkWeave(gl_FragCoord.xy) * (0.85 - distFog * 0.35);

      fragColor = vec4(col, 1.0);
    }
  `;

  // 3. Calm Northern Song River Water Shader (Shoreline foam, reflections, gongbi ripples!)
  const WATER_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    uniform mat4 uVP;
    uniform float uTime;
    out vec3 vWorldPos;
    void main() {
      vec3 p = aPos;
      p.y += sin(p.x * 0.16 + uTime * 0.9) * 0.045 + cos(p.z * 0.21 + uTime * 0.75) * 0.04;
      vWorldPos = p;
      gl_Position = uVP * vec4(p, 1.0);
    }
  `;

  const WATER_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    out vec4 fragColor;

    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSkyHorizon;
    uniform vec3 uSkyMid;
    uniform vec3 uMistColor;
    uniform vec3 uSunColor;
    uniform vec3 uSilkBase;
    uniform sampler2D uHeightMap;
    uniform vec4 uHeightBounds; // [xMin, xMax, zMin, zMax]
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

      // Sample analytical shore height texture for shallow jade water & crisp shoreline ripples
      vec2 uv = (xz - vec2(uHeightBounds.x, uHeightBounds.z)) / vec2(uHeightBounds.y - uHeightBounds.x, uHeightBounds.w - uHeightBounds.z);
      float rawH = 0.0;
      if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
        rawH = texture(uHeightMap, uv).r * 12.0 - 4.0;
      } else {
        rawH = -3.4;
      }
      float depth = max(0.0, -rawH);
      float shoreMask = 1.0 - smoothstep(0.0, 2.2, depth);

      // Delicate animated Song horizontal water ripples (工笔细波纹)
      float r1 = sin(xz.y * 0.72 + vnoise(xz * 0.14 + vec2(uTime * 0.16, 0.0)) * 5.0 - uTime * 0.45);
      float r2 = sin(xz.x * 0.24 - xz.y * 0.48 + uTime * 0.28);
      float rippleLine = smoothstep(0.76, 0.94, r1 * 0.65 + r2 * 0.35);

      // Gentle mineral jade-silk river base tone
      float wColor = clamp(uStage - 1.0, 0.0, 1.0);
      vec3 shallowCol = mix(vec3(0.46, 0.56, 0.48), vec3(0.56, 0.54, 0.40), 0.38);
      vec3 deepCol    = vec3(0.32, 0.46, 0.46);
      vec3 waterCol   = mix(shallowCol, deepCol, smoothstep(0.2, 2.8, depth));

      // Fresnel sky reflection (mirror-calm Song river!)
      float fresnel = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.8);
      vec3 reflSky = mix(uSkyHorizon, uSkyMid, clamp(0.18 + (1.0 - V.y) * 0.25, 0.0, 1.0));
      waterCol = mix(waterCol, reflSky, clamp(fresnel * 0.62 + 0.18, 0.0, 0.78));

      // Stage 1: pure antique silk water expanse with fine ink ripple ticks
      vec3 silkWater = uSilkBase * 0.985;
      silkWater = mix(silkWater, vec3(0.28, 0.24, 0.18), rippleLine * 0.14);

      vec3 col = mix(silkWater, waterCol, wColor * 0.9);

      // Crisp pale silk ripple shimmer lines catching soft sun/moon light (subtle, never harsh spotlight!)
      float sunGlint = pow(max(0.0, dot(reflect(-L, normalize(vec3(r2 * 0.04, 1.0, r1 * 0.05))), V)), 72.0);
      col += uSunColor * (rippleLine * 0.072 + sunGlint * 0.24) * (0.3 + 0.7 * wColor);

      // Delicate lapping white shoreline foam & ripple rings right against sandbars & pilings
      float lapWave = sin(depth * 9.0 - uTime * 1.4 + vnoise(xz * 0.6) * 2.0) * 0.5 + 0.5;
      float foam = shoreMask * smoothstep(0.3, 0.85, lapWave) * (1.0 - smoothstep(0.95, 1.6, depth));
      col = mix(col, uMistColor * 1.05, foam * 0.42 * wColor);

      // Subtle teal mountain shadow reflection near north shore
      float mountainShadow = smoothstep(-28.0, 18.0, -xz.y) * (1.0 - smoothstep(22.0, 95.0, abs(xz.x)));
      col = mix(col, vec3(0.18, 0.34, 0.36), mountainShadow * 0.14 * wColor);

      if (uNightMode > 0.01) {
        col = mix(col, col * vec3(0.38, 0.52, 0.76) + uSunColor * sunGlint * 0.22, uNightMode);
      }

      // Distance haze dissolving river seamlessly into silk horizon
      float distFog = 1.0 - exp(-pow(dist / 245.0, 1.55));
      col = mix(col, mix(uMistColor, uSkyHorizon, 0.65), clamp(distFog * 0.92 * uMistDensity, 0.0, 0.95));

      col += silkWeave(gl_FragCoord.xy) * 0.75;
      fragColor = vec4(col, 1.0);
    }
  `;

  // 4. Painterly Northern Song Architecture, Bridge, Flora & Boats Shader
  const PROP_VS = /* glsl */ `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aCol;
    layout(location = 3) in vec2 aAux; // x = swayWeight, y = flag

    uniform mat4 uVP;
    uniform float uTime;

    out vec3 vWorldPos;
    out vec3 vNorm;
    out vec3 vCol;
    out float vFlag;

    void main() {
      vec3 p = aPos;
      if (aAux.x > 0.001) {
        float ph = p.x * 0.35 + p.z * 0.27;
        p.x += sin(uTime * 1.45 + ph) * 0.22 * aAux.x;
        p.z += cos(uTime * 1.15 + ph * 0.8) * 0.16 * aAux.x;
      }
      vWorldPos = p;
      vNorm = normalize(aNorm);
      vCol = aCol;
      vFlag = aAux.y;
      gl_Position = uVP * vec4(p, 1.0);
    }
  `;

  const PROP_FS = /* glsl */ `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNorm;
    in vec3 vCol;
    in float vFlag;
    out vec4 fragColor;

    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uMistColor;
    uniform vec3 uSkyHorizon;
    uniform vec3 uLightTint;
    uniform vec3 uShadowTint;
    uniform float uStage;
    uniform float uMistDensity;
    uniform float uNightMode;

    ${NOISE_GLSL}

    void main() {
      // Smoothly emerge from delicate ink ghosts during stage 4 -> stage 5 (工笔点景成画)
      float vis = smoothstep(3.2, 4.75, uStage);
      if (vis < 0.03) discard;

      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);
      float ndl = dot(N, L);
      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float dist = length(uCamPos - vWorldPos);

      // Soft gongbi two-tone painterly shade (zero plastic specular!)
      float shade = smoothstep(-0.25, 0.55, ndl);
      vec3 lit = vCol * mix(uShadowTint * 0.92, uLightTint * 1.08, shade * 0.72 + 0.28);

      // Delicate Chinese ink outline around timber beams, eaves, sails & foliage crowns
      float inkRim = (1.0 - smoothstep(0.08, 0.28, ndv)) * 0.34;
      vec3 col = mix(lit, vec3(0.10, 0.08, 0.05), inkRim);

      // Warm glowing paper lanterns / temple windows at dusk & moonlight!
      if (vFlag > 0.5 && uNightMode > 0.2) {
        col = mix(col, vec3(1.0, 0.76, 0.38) * 1.35, uNightMode * 0.9);
      } else if (uNightMode > 0.01) {
        col = mix(col, col * vec3(0.46, 0.58, 0.78), uNightMode);
      }

      // Soft height-mist blending
      float mistH = exp(-max(0.0, vWorldPos.y - 2.0) / 16.0);
      float distFog = 1.0 - exp(-pow(dist / 255.0, 1.55));
      float totalFog = clamp(max(distFog * 0.85, mistH * 0.26) * uMistDensity, 0.0, 0.92);
      col = mix(col, mix(uMistColor, uSkyHorizon, clamp(distFog * 0.7, 0.0, 0.88)), totalFog);

      // Fade smoothly to pale ink wash before fully appearing in stage 5
      col = mix(uMistColor * 0.92, col, vis);
      fragColor = vec4(col, vis);
    }
  `;

  // 5. Animated Waterfall & Mountain Brook Silk Threads Shader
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
    uniform vec3 uCamPos;
    uniform float uNightMode;

    ${NOISE_GLSL}

    void main() {
      float vis = smoothstep(3.6, 4.9, uStage);
      if (vis < 0.02) discard;

      // Flowing parallel gongbi mineral-white water threads
      float s1 = vnoise(vec2(vUv.x * 16.0, vUv.y * 5.0 - uTime * 2.4));
      float s2 = vnoise(vec2(vUv.x * 28.0 + 3.7, vUv.y * 9.0 - uTime * 3.8));
      float strands = smoothstep(0.28, 0.78, s1 * 0.62 + s2 * 0.38);

      float edgeFade = sin(vUv.x * 3.14159265);
      float topBot = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
      float alpha = (0.34 + 0.56 * strands) * smoothstep(0.05, 0.35, edgeFade) * topBot * vis;

      vec3 foamCol = mix(vec3(0.95, 0.92, 0.84), vec3(0.76, 0.86, 0.94), uNightMode * 0.7);
      vec3 col = mix(uMistColor * 0.95, foamCol, 0.55 + 0.45 * strands);
      fragColor = vec4(col, alpha);
    }
  `;

  // 6. Layered Drifting Silk Valley Mist Ribbons Shader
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

    ${NOISE_GLSL}

    void main() {
      float vis = smoothstep(1.8, 3.6, uStage);
      if (vis < 0.02) discard;

      float dist = length(uCamPos - vWorldPos);
      // Softly fade mist right around the camera so flying through clouds feels dreamy, never jarring
      float camFade = smoothstep(8.0, 28.0, dist);

      vec2 centered = vUv * 2.0 - 1.0;
      float radial = clamp(1.0 - dot(centered, centered), 0.0, 1.0);
      radial = radial * radial;

      float wisp = fbm(vec2(vUv.x * 3.8 + uTime * 0.035, vUv.y * 2.4 - uTime * 0.012));
      float a = radial * smoothstep(0.26, 0.78, wisp) * vAlpha * uMistDensity * vis * camFade;
      if (a < 0.005) discard;
      fragColor = vec4(uMistColor * 1.03, a);
    }
  `;

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.shaders = {
    SKY_VS,
    SKY_FS,
    TERRAIN_VS,
    TERRAIN_FS,
    WATER_VS,
    WATER_FS,
    PROP_VS,
    PROP_FS,
    WATERFALL_VS,
    WATERFALL_FS,
    MIST_VS,
    MIST_FS,
  };
})(window);
