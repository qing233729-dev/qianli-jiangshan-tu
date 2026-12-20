// Shared analytical valley/shoreline terrain + 42+ individually sculpted fluted Northern Song peaks
// & azurite-capped river boulders (独峰叠峦 · 青绿礁石 · 坡脚沙汀 · 盘山小径)
(function (global) {
  'use strict';

  const { createNoise, createRNG, clamp, smoothstep, v3 } = global.QLJS3D.math;
  const noise = createNoise(1113);

  // Iconic Long Wooden Trestle Bridge deck coordinates
  const BRIDGE = {
    xLeft: -36,
    xRight: 36,
    z: 10,
    width: 4.5,
    deckEndY: 3.3,
    archH: 1.75,
    pavHalfW: 5.8,
  };

  function getBridgeDeckY(x) {
    const t = clamp((x - BRIDGE.xLeft) / (BRIDGE.xRight - BRIDGE.xLeft), 0, 1);
    const arch = Math.sin(t * Math.PI) * BRIDGE.archH;
    const kink = Math.exp(-Math.pow(x / 16, 2)) * 0.42;
    return BRIDGE.deckEndY + arch + kink;
  }

  function isOnBridge(x, z) {
    if (x < BRIDGE.xLeft || x > BRIDGE.xRight) return false;
    const halfW = Math.abs(x) < BRIDGE.pavHalfW - .45 ? BRIDGE.pavHalfW - .71 : BRIDGE.width * .5 - .63;
    return Math.abs(z - BRIDGE.z) <= halfW;
  }

  // Rolling gentle base hills & riverbanks (ground plane under our 42+ sculpted dramatic Song peaks!)
  const BASE_HILLS = [
    // Right massif foothills
    [76, -54, 24, 48, 36],
    [114, -44, 18, 36, 30],
    // Left massif foothills
    [-78, -50, 22, 46, 34],
    [-116, -34, 16, 34, 26],
    // Opening village rolling backdrop
    [152, -24, 16, 38, 26],
    // West headland hill
    [-164, 22, 17, 32, 26],
  ];

  // Elongated golden-ochre sandy spits & village peninsulas (坡脚沙汀)
  const SANDBARS = [
    [48, 9, 4.1, 22, 13.5, -0.08],    // Right bridgehead village shore
    [68, 13, 3.3, 18, 11.0, 0.10],    // Right gallery & cove bank
    [-48, 10, 4.1, 22, 13.5, 0.08],   // Left bridgehead watermill shore
    [-66, 21, 3.0, 15, 10.5, -0.16],  // Left cove spur
    [136, 12, 3.8, 29, 13.5, -0.04],  // Opening fishing village west shore
    [164, 14, 2.8, 22, 10.5, 0.08],   // Opening fishing village east spit
    [-144, 42, 3.0, 22, 10.5, -0.24], // West headland spit
    [-78, 62, 3.4, 26, 11.0, 0.12],   // Foreground framing island west
    [84, 60, 3.5, 28, 11.5, -0.10],   // Foreground framing island east
  ];

  // Leveled architectural terrace pads so cottages, temples & pagodas ground cleanly
  const PADS = [
    [47, 8, 3.2, 9.2, 15.5],       // Right bridgehead village
    [-47, 10, 3.2, 9.2, 15.5],     // Left bridgehead watermill village
    [132, 11, 2.9, 12.5, 19.5],    // Opening fishing village west
    [154, 12, 2.6, 8.8, 14.8],     // Opening fishing village east
    [94, -34, 25.5, 8.0, 15.0],    // Main Peak monastery & 5-story pagoda terrace
    [-68, -26, 23.0, 6.2, 12.5],   // Left hillside viewing pavilion terrace
    [-156, 26, 14.0, 5.8, 11.5],   // Far-west headland pavilion terrace
  ];

  function getTerrainHeight(x, z) {
    let h = -3.6;

    // 1. Soft rolling green foothills beneath the sculpted crags
    let hillH = 0;
    for (let i = 0; i < BASE_HILLS.length; i++) {
      const [cx, cz, ph, rx, rz] = BASE_HILLS[i];
      const d2 = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2;
      if (d2 < 3.0) {
        const val = ph * Math.exp(-Math.pow(Math.sqrt(d2) * 1.05, 1.9));
        if (val > hillH) hillH = val;
      }
    }

    // 2. Elongated warm ochre village sandbars & peninsulas
    let sandH = 0;
    for (let i = 0; i < SANDBARS.length; i++) {
      const [cx, cz, sh, rx, rz, ang] = SANDBARS[i];
      const dx0 = x - cx, dz0 = z - cz;
      const c = Math.cos(ang), s = Math.sin(ang);
      const lx = (dx0 * c + dz0 * s) / rx;
      const lz = (-dx0 * s + dz0 * c) / rz;
      const d2 = lx * lx + lz * lz;
      if (d2 < 2.2) {
        const val = sh * Math.exp(-Math.pow(Math.sqrt(d2), 2.15));
        if (val > sandH) sandH = val;
      }
    }

    // 3. Carve waterfall brook channel + Left Village Watermill Cove & Dock Inlet so waterwheel & dock sit cleanly over deep jade water!
    const brookX = 59.5 + Math.sin((z + 18) * 0.14) * 2.8;
    const brookMask = Math.exp(-Math.pow((x - brookX) / 3.6, 2)) * smoothstep(-22, -14, z) * (1 - smoothstep(4, 11, z));
    const millCove = Math.exp(-Math.pow((x + 45.2) / 9.2, 2)) * smoothstep(15.2, 18.8, z) * (1 - smoothstep(26, 36, z));

    // 4. Organic shoreline relief
    const nBroad = noise.fbm2(x * 0.026, z * 0.026, 3) * 2.4;
    const nMicro = noise.noise2(x * 0.08, z * 0.08) * 0.45;
    const rawLand = Math.max(hillH + nBroad * smoothstep(1.0, 9.0, hillH), sandH + nMicro * smoothstep(0.4, 2.0, sandH));

    // Keep central Long Bridge river strait cleanly open!
    const channelMask = Math.exp(-Math.pow(x / 29.5, 4)) * Math.exp(-Math.pow((z - 10) / 22, 2));
    const gorgeChannel = Math.exp(-Math.pow((x - 2) / 14.0, 4)) * smoothstep(-32, -16, z) * (1 - smoothstep(4, 18, z));
    const finalLand = rawLand * (1 - channelMask * 0.96) * (1 - gorgeChannel * 0.92) * (1 - brookMask * 0.88);

    // Completely smooth continuous land-to-riverbed transition (zero coarse shoreline staircases!)
    const landT = smoothstep(0.0, 1.15, finalLand);
    h = -3.4 * (1 - landT) + (finalLand - 0.35) * landT;
    h = h * (1 - brookMask * 0.88) - brookMask * 0.7;
    h = h * (1 - channelMask * 0.92) - channelMask * 2.0;
    h = h * (1 - gorgeChannel * 0.86) - gorgeChannel * 1.4;

    // Level architectural pads gently
    for (let i = 0; i < PADS.length; i++) {
      const [px, pz, py, rIn, rOut] = PADS[i];
      const d = Math.hypot(x - px, z - pz);
      if (d < rOut) {
        const w = 1 - smoothstep(rIn, rOut, d);
        h = h * (1 - w) + py * w;
      }
    }

    // Carve watermill race & cove AFTER village pads so the 24-spoke waterwheel dips cleanly into deep reflective water!
    const wheelRace = Math.exp(-Math.pow((x + 46.8) / 4.2, 2)) * smoothstep(15.6, 17.8, z) * (1 - smoothstep(23.5, 31.0, z));
    const coveCut = Math.max(wheelRace, millCove * smoothstep(18.0, 21.0, z));
    if (coveCut > 0.001) {
      h = h * (1 - coveCut) + (-1.85) * coveCut;
    }
    return h;
  }

  function getTerrainNormal(x, z, eps = 0.75) {
    const hL = getTerrainHeight(x - eps, z);
    const hR = getTerrainHeight(x + eps, z);
    const hD = getTerrainHeight(x, z - eps);
    const hU = getTerrainHeight(x, z + eps);
    const nx = hL - hR, ny = 2 * eps, nz = hD - hU;
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  }

  // =========================================================================
  // 42+ INDIVIDUALLY SCULPTED FLUTED NORTHERN SONG PEAKS (独峰叠峦!)
  // Alternating vibrant Lapis-Azurite (style=0) & Luminous Malachite-Emerald (style=1)
  // & Warm Golden-Ochre Crags (style=2) & Distant Misty Silk Peaks (style=3)!
  // [cx, cz, baseY, height, rx, rz, style, leanX, leanZ, seed]
  // =========================================================================
  const SCULPTED_PEAKS = [
    // === CENTRAL GORGE WATERFALL MASSIF (正北双瀑峡谷 · 长桥水亭正后方!) ===
    [3, -78, 3, 98, 28, 24, 0, -2, 2, 401],    // Sovereign Central Lapis-Azurite Peak towering over twin waterfall!
    [-11, -70, 3, 76, 21, 18, 1, -3, 2, 402],  // Central Left Emerald Twin Spire
    [17, -72, 3, 82, 22, 19, 0, 3, 2, 403],    // Central Right Azurite Twin Spire
    [-22, -46, 1, 56, 18, 16, 0, -2, 2, 411],  // Left Gorge Canyon Wall (frames left of waterfall!)
    [-13, -34, 0, 38, 13, 12, 1, -2, 2, 412],  // Left Gorge Emerald Cliff Lip
    [26, -46, 1, 58, 18, 16, 1, 2, 2, 413],    // Right Gorge Canyon Wall (frames right of waterfall!)
    [17, -34, 0, 40, 14, 12, 0, 2, 2, 414],    // Right Gorge Azurite Cliff Lip

    // === SUPREME EAST MAIN PEAK MASSIF (东主峰古塔 · 右中) ===
    [79, -66, 4, 92, 26, 22, 0, -2, 2, 101],   // Sovereign East Lapis-Azurite Main Peak!
    [66, -56, 3, 68, 18, 16, 1, -3, 3, 102],   // Glowing Emerald Front-West Shoulder!
    [93, -60, 4, 78, 21, 18, 0, 3, 2, 103],    // Azurite Twin East Summit
    [45, -48, 2, 62, 19, 16, 0, -2, 2, 104],   // West Crag Flanking East Cascade
    [40, -24, 0, 34, 15, 13, 0, -2, 2, 107],   // Bridgehead Azurite Buttress
    [108, -64, 3, 74, 22, 18, 1, 3, 2, 108],   // Tall Emerald East Range
    [118, -50, 2, 56, 19, 16, 0, 2, 1, 109],   // Azurite Far-East Crag
    [80, -24, 1, 26, 14, 12, 2, 1, 2, 110],    // Warm Ochre-Emerald Temple Foothill
    [105, -28, 2, 34, 15, 13, 1, 2, 2, 111],   // Emerald Spur Behind Pagoda

    // === LEFT LAYERED MASSIF (叠嶂飞阁 · 左中) ===
    [-78, -60, 4, 82, 24, 20, 0, 2, 2, 201],   // Hero Left Lapis-Azurite Peak
    [-64, -50, 3, 64, 18, 16, 1, 3, 2, 202],   // Luminous Emerald Front Shoulder
    [-95, -52, 3, 68, 21, 17, 1, -2, 2, 203],  // Emerald West Twin Peak
    [-46, -42, 2, 52, 17, 15, 0, 2, 2, 204],   // Inner Bay Azurite Cliff
    [-112, -44, 2, 54, 19, 16, 0, -3, 2, 205], // Outer West Azurite Spire
    [-39, -22, 0, 32, 15, 13, 1, 2, 2, 206],   // Left Bridgehead Emerald Knoll
    [-84, -32, 2, 40, 16, 14, 0, -1, 2, 207],  // Azurite Cliff Beside Pavilion
    [-58, -22, 1, 25, 13, 11, 2, 2, 1, 208],   // Sunlit Golden-Ochre Foothill
    [-126, -26, 1, 38, 17, 14, 1, -2, 1, 209], // Emerald Far-West Slope
    [-100, -24, 1, 28, 14, 12, 2, -1, 2, 210], // Ochre Spur

    // === OPENING FISHING VILLAGE HILLS (渔村沙汀 · 卷首东岸) ===
    [142, -32, 2, 54, 22, 18, 1, 2, 2, 301],   // Luminous Emerald Village Peak
    [159, -24, 1, 46, 19, 16, 0, 2, 2, 302],   // Azurite Eastern Headland Peak
    [126, -18, 1, 32, 15, 12, 0, -1, 2, 303],  // Azurite Cove Crag
    [176, -12, 0, 36, 18, 15, 1, 3, 1, 304],   // Trailing Emerald Cape
    [136, -6, 0, 18, 14, 11, 2, 0, 1, 305],    // Ochre Knoll Behind Cottages

    // === DISTANT GOLDEN-SILK ATMOSPHERIC BACK-RANGE SILHOUETTES (远岫云岚 · 正北深远) ===
    [-56, -128, 0, 88, 36, 26, 3, -3, 0, 404],
    [54, -132, 0, 92, 38, 26, 3, 3, 0, 405],
    [-112, -124, 0, 84, 36, 24, 3, -4, 0, 406],
    [122, -122, 0, 86, 38, 24, 3, 4, 0, 407],
    [168, -112, 0, 74, 34, 24, 3, 3, 0, 408],
    [-162, -114, 0, 72, 34, 24, 3, -3, 0, 409],
    [-18, -152, 0, 112, 44, 28, 3, -2, 0, 410],
    [28, -156, 0, 108, 44, 28, 3, 2, 0, 415],

    // === WEST HEADLAND & FOREGROUND ACCENT CRAGS (左岸岬角与近景矾头) ===
    [-174, 16, 1, 46, 20, 16, 0, 2, -1, 501],
    [-156, 14, 1, 32, 15, 13, 1, 1, 1, 502],
    [-86, 58, 0, 14, 10, 8, 0, -1, 0, 503],     // Foreground Left Azurite Accent Rock!
    [92, 56, 0, 15, 10.5, 8, 1, 1, 0, 504],     // Foreground Right Emerald Accent Rock!
    [34, 4, -1, 8.5, 5.8, 4.8, 0, 0, 0, 505],   // Right Bridgehead River Crag
    [-34, 4, -1, 8.0, 5.5, 4.8, 0, 0, 0, 506],  // Left Bridgehead River Crag
  ];

  // Azurite-capped Song River Boulders jutting out of central & east stepped weir rapids (青绿叠水礁石)
  const RIVER_ROCKS = [
    // Central gorge stepped weir boulders right behind the Long Bridge!
    [-11.5, -14.5, -1.2, 5.2, 3.4, 2.8, 0, 621],
    [-3.8, -15.2, -1.2, 4.2, 2.6, 2.2, 1, 622],
    [6.8, -15.0, -1.2, 4.6, 2.8, 2.4, 0, 623],
    [13.5, -14.2, -1.2, 5.6, 3.6, 2.8, 0, 624],
    [-9.5, -6.5, -1.2, 4.4, 2.8, 2.4, 0, 625],
    [2.5, -6.8, -1.2, 3.8, 2.4, 2.0, 1, 626],
    [11.5, -6.2, -1.2, 4.8, 3.0, 2.4, 0, 627],
    // East brook rapids boulders
    [54, 14, -1.2, 5.2, 3.2, 2.8, 0, 601],
    [60, 16, -1.2, 4.5, 2.8, 2.4, 0, 602],
    [65, 14, -1.2, 5.8, 3.5, 3.0, 1, 603],
    // Bridge bay & cove scenic boulders
    [-30, 16, -1.2, 4.8, 3.0, 2.5, 0, 606],
    [31, 16, -1.2, 5.2, 3.2, 2.6, 0, 607],
    [-62, 28, -1.2, 5.8, 3.6, 3.0, 1, 608],
    [118, 20, -1.2, 5.5, 3.4, 2.8, 0, 609],
    [172, 18, -1.2, 6.0, 3.8, 3.2, 0, 610],
    [-92, 62, -1.2, 5.0, 3.2, 2.6, 0, 611],
    [98, 60, -1.2, 5.2, 3.4, 2.8, 0, 612],
  ];

  // Build high-detail smooth terrain base (valleys, ochre sandy shores, village terraces & winding paths)
  function buildTerrainMesh(gl, record) {
    const xMin = -235, xMax = 235, zMin = -185, zMax = 130;
    const nx = 240, nz = 150;
    const verts = (nx + 1) * (nz + 1);
    const pos = new Float32Array(verts * 3);
    const norm = new Float32Array(verts * 3);
    const uv = new Float32Array(verts * 2);
    const meta = new Float32Array(verts * 4); // [heightFrac, style, ridgeFlute, farBias]

    let p = 0, u = 0, m = 0;
    for (let j = 0; j <= nz; j++) {
      const z = zMin + (zMax - zMin) * (j / nz);
      for (let i = 0; i <= nx; i++) {
        const x = xMin + (xMax - xMin) * (i / nx);
        const h = getTerrainHeight(x, z);
        const n = getTerrainNormal(x, z, 0.9);

        // Winding ochre village footpaths highlighted nicely along shores!
        const dPathR = Math.abs(z - (9.5 + Math.sin(x * 0.12) * 1.4));
        const isPathR = x > 36 && x < 64 && dPathR < 2.2 ? 1 - smoothstep(0.8, 2.2, dPathR) : 0;
        const dPathL = Math.abs(z - (10.5 - Math.sin(x * 0.12) * 1.3));
        const isPathL = x < -36 && x > -62 && dPathL < 2.2 ? 1 - smoothstep(0.8, 2.2, dPathL) : 0;
        const dPathE = Math.abs(z - (13.5 + Math.sin(x * 0.1) * 1.2));
        const isPathE = x > 122 && x < 164 && dPathE < 2.4 ? 1 - smoothstep(0.8, 2.4, dPathE) : 0;
        const pathFactor = Math.max(isPathR, isPathL, isPathE);

        pos[p] = x; pos[p + 1] = h; pos[p + 2] = z;
        norm[p] = n[0]; norm[p + 1] = n[1]; norm[p + 2] = n[2];
        uv[u] = x * 0.045; uv[u + 1] = z * 0.045;

        // Ground base uses style = 2 (ochre-to-malachite turf) or path override in ridgeFlute
        meta[m] = clamp((h - 0.5) / 26.0, 0, 1);
        meta[m + 1] = 2.0;
        meta[m + 2] = -pathFactor; // negative -> warm footpath highlight!
        meta[m + 3] = smoothstep(-85, -155, z);
        p += 3; u += 2; m += 4;
      }
    }

    const idx = new Uint32Array(nx * nz * 6);
    let ip = 0;
    const row = nx + 1;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
        idx[ip++] = a; idx[ip++] = c; idx[ip++] = b;
        idx[ip++] = b; idx[ip++] = c; idx[ip++] = d;
      }
    }

    if (record) record(pos, idx);
    return uploadPeakLikeMesh(gl, pos, norm, uv, meta, idx);
  }

  // Build ALL 42+ sculpted fluted Song peaks + 12 azurite river boulders + 360° distant silk horizon peaks!
  function buildSculptedPeaksMesh(gl, record, crests) {
    const pos = [];
    const norm = [];
    const uv = [];
    const meta = []; // [heightFrac(0..1), style(0..3), fluteRidge(-1..1), farBias(0..1)]
    const idx = [];
    let vc = 0;

    function addSculptedPeak(cx, cz, baseY, height, rx, rz, style, leanX, leanZ, seed, segs = 36, rings = 22) {
      const rng = createRNG(seed);
      const phase1 = rng.range(0, Math.PI * 2);
      const phase2 = rng.range(0, Math.PI * 2);
      const shoulderAng = rng.range(0, Math.PI * 2);
      const shoulderH = rng.range(0.35, 0.68);
      const ribs1 = rng.int(4, 7);
      const ribs2 = rng.int(8, 13);
      const farBias = style === 3 ? 0.82 : smoothstep(-85, -150, cz) * 0.62;

      // Vary the leaning spine, upper shelves and crown separately. Preserve
      // the measured summit, spillway mouths and the footprint at water level.
      const form = smoothstep(10,32,height);
      const lean = rng.range(-.31,.31)*form;
      const shoulder = rng.range(.38,.83);
      const capWidth = rng.range(-.32,1.26)*form;
      const knee = rng.range(.10,.36)*form;
      const cliff = rng.range(.06,.19)*form;
      const rise = t => 1-Math.pow(1-t,1.36);
      const grid = [];
      const flutes = [];
      for (let r = 0; r <= rings; r++) {
        const v = rise(r/rings);
        const row = [];
        const fRow = [];
        // Authentic Northern Song concave talus skirt flaring into foothills + weathered rounded granite dome crest (矾头)!
        const run = Math.sin(v*Math.PI);
        const ledge = Math.exp(-Math.pow((v-shoulder)/.135,2));
        const shoulder2 = Math.exp(-Math.pow((v-.91)/.085,2));
        const domeTop = r===rings ? 0 : Math.pow(Math.cos(v*Math.PI*.5),.48-.115*form);
        const skirtFlare = .56 + .74*Math.pow(1-v,2.25);
        const profileR = domeTop * (skirtFlare + knee*ledge + .19*capWidth*shoulder2 + .10*form*run);
        const curl=run*(lean+.115*Math.cos(v*8+phase2)) + cliff*ledge*run;
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const ang = u * Math.PI * 2;
          const ca = Math.cos(ang), sa = Math.sin(ang);

          // Sharp faceted Northern Song rock ribs (棱角竖壑) & deep eroded gullies!
          const twist = v * 0.56 * (seed % 2 === 0 ? 1 : -1)+.18*run*Math.sin(12*v+phase1);
          const ridge1 = (1.0 - 2.0 * Math.abs(Math.sin(ang * ribs1 * 0.5 + phase1 + twist))) * 0.21;
          const ridge2 = (1.0 - 2.0 * Math.abs(Math.cos(ang * ribs2 * 0.5 + phase2 - twist * 1.3))) * 0.095;
          // Asymmetric secondary crag shoulder bulge so no two peaks share a symmetric egg outline!
          const shoulderAlign = Math.pow(Math.max(0, Math.cos(ang - shoulderAng)), 2.4);
          const shoulderEnv = Math.exp(-Math.pow((v - shoulderH) / 0.24, 2));
          const shoulderOut = shoulderAlign * shoulderEnv * 0.38;
          const cragN = noise.fbm2(ca * 2.1 + seed * 0.17, sa * 2.1 + v * 3.0, 3) * 0.24;

          const fluteVal = (ridge1 + ridge2) * 3.6 + cragN * 1.6;
          const midWeight = 0.32 + 0.68 * Math.sin(Math.pow(v, 0.75) * Math.PI);
          const shelf = Math.cos(ang+phase1)*form*(.22*ledge-.31*shoulder2);
          const radMod = Math.max(.45,1+(ridge1+ridge2+cragN)*midWeight+shoulderOut+shelf);

          // Jagged asymmetric rocky skyline silhouette
          const px = cx + rx * (ca*profileR*radMod + curl*form) + leanX * Math.pow(v, 1.3);
          const pz = cz + rz * (sa*profileR*radMod + .1*form*run*Math.sin(7*v+phase1)) + leanZ * Math.pow(v, 1.3);
          const ledgeStep = (Math.sin(v*16+phase1+ca*2.2)*.022+cragN*.15)*height*run;
          const shoulderLift = shoulderAlign * shoulderEnv * height * 0.09;
          const py = r===rings ? baseY+height : Math.min(baseY+height-.02,
            baseY-2.8 + (height+2.8)*Math.pow(v,.84) + ledgeStep + shoulderLift);

          row.push([px, py, pz]);
          fRow.push(clamp(fluteVal, -1, 1));
        }
        grid.push(row);
        flutes.push(fRow);
      }

      // Small trees are rooted directly on this mesh. Interpolate adjacent
      // vertices along the same contour, even when a shoulder juts out.
      if(crests && style!==3 && height>15){
        for(let k=0;k<9;k++){
          const ring=k<2?rings-1:rng.int(Math.floor(rings*.32),rings-2);
          const start=rng.int(0,segs-1);
          const count=rng.int(3,9);
          for(let j=0;j<count;j++){
            const u=(start+j*.61)%segs, a=Math.floor(u), t=u-a;
            const p=grid[ring][a],q=grid[ring][a+1];
            const point=p.map((v,i)=>v+(q[i]-v)*t);
            const size=Math.min(1.75,height*.044)*rng.range(.29,1.18);
            crests.push([...point,size,(u/segs)*Math.PI*2,k<2]);
          }
        }
      }
      const baseIndex = vc;
      for (let r = 0; r <= rings; r++) {
        const v = rise(r/rings);
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const p = grid[r][s];
          const pL = grid[r][s === 0 ? segs - 1 : s - 1];
          const pR = grid[r][s === segs ? 1 : s + 1];
          const pD = grid[Math.max(0, r - 1)][s];
          const pU = grid[Math.min(rings, r + 1)][s];
          let n;
          if (r === rings) {
            n = [0, 1, 0];
          } else {
            const tU = v3.sub(pR, pL);
            const tV = v3.sub(pU, pD);
            n = v3.norm(v3.cross(tV, tU));
            if (n[1] < -0.4) n = [-n[0], -n[1], -n[2]];
          }
          pos.push(p[0], p[1], p[2]);
          norm.push(n[0], n[1], n[2]);
          // Cylindrical UV aligned tightly with vertical height -> cunfa brushstrokes cascade naturally down every peak!
          const side=1-v;
          uv.push(u*Math.max(2,Math.round((rx+rz)*.087))+.071*Math.sin(phase1+v*7),
            side*Math.max(1,height*.038)+.14*Math.sin(u*Math.PI*6+phase2+v*7)*Math.sin(v*Math.PI));
          meta.push(v, style, flutes[r][s], farBias);
          vc++;
        }
      }

      const rowLen = segs + 1;
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < segs; s++) {
          const a = baseIndex + r * rowLen + s;
          const b = a + 1;
          const c = a + rowLen;
          const d = c + 1;
          idx.push(a, b, c, b, d, c);
        }
      }
    }

    // Add all curated Song peaks with high crag tessellation
    for (const pk of SCULPTED_PEAKS) {
      addSculptedPeak(pk[0], pk[1], pk[2], pk[3], pk[4], pk[5], pk[6], pk[7], pk[8], pk[9], 36, 22);
    }

    // Add all 12 sculpted azurite-capped river boulders
    for (const rk of RIVER_ROCKS) {
      addSculptedPeak(rk[0], rk[1], rk[2], rk[3], rk[4], rk[5], rk[6], 0.3, 0.2, rk[7], 14, 10);
    }

    // Add 24 soft 360° distant silk-horizon ring peaks so turning around in any direction feels infinite!
    const hRng = createRNG(111388);
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + hRng.range(-0.08, 0.08);
      const dist = hRng.range(235, 310);
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      // Lower & gentler behind starting camera (+Z south), soaring misty ridges to north/east/west
      const northFactor = 0.45 + 0.55 * (0.5 - 0.5 * Math.sin(ang));
      const h = hRng.range(45, 92) * northFactor;
      const rx = hRng.range(32, 54);
      const rz = hRng.range(26, 44);
      addSculptedPeak(cx, cz, -2, h, rx, rz, 3, hRng.range(-4, 4), hRng.range(-4, 4), 800 + i, 18, 10);
    }

    if (record) record(pos, idx);
    return uploadPeakLikeMesh(
      gl,
      new Float32Array(pos),
      new Float32Array(norm),
      new Float32Array(uv),
      new Float32Array(meta),
      new Uint32Array(idx)
    );
  }

  function uploadPeakLikeMesh(gl, pos, norm, uv, meta, idx) {
    const batch = SceneChunks.partition(pos,idx,3,36);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bind = (loc, data, size) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return buf;
    };
    const b0 = bind(0, pos, 3);
    const b1 = bind(1, norm, 3);
    const b2 = bind(2, uv, 2);
    const b3 = bind(3, meta, 4);
    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, ...batch, idxType: gl.UNSIGNED_INT, buffers: [b0, b1, b2, b3, ebo] };
  }

  // Reuse the navigation surface for the shore. One byte per texel is enough
  // to distinguish successive ink strokes in the shallows.
  function buildShoreHeightTexture(gl, ground) {
    const size = 512;
    const xMin = -235, xMax = 235, zMin = -185, zMax = 130;
    const data = new Uint8Array(size * size);
    for (let j = 0; j < size; j++) {
      const z = zMin + (zMax - zMin) * ((j + .5) / size);
      for (let i = 0; i < size; i++) {
        const x = xMin + (xMax - xMin) * ((i + .5) / size);
        const h = Math.abs(x) < 210 && z > -165 ? ground(x,z) : getTerrainHeight(x,z);
        const enc = clamp((h + 4) / 12, 0, 1);
        data[j * size + i] = Math.round(enc * 255);
      }
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, size, size, 0, gl.RED, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { tex, xMin, xMax, zMin, zMax };
  }

  function buildWaterMesh(gl) {
    const s = 440;
    const nx = 64, nz = 64;
    const verts = (nx + 1) * (nz + 1);
    const pos = new Float32Array(verts * 3);
    let ptr = 0;
    for (let j = 0; j <= nz; j++) {
      const z = -s + (2 * s * j) / nz;
      for (let i = 0; i <= nx; i++) {
        const x = -s + (2 * s * i) / nx;
        pos[ptr++] = x; pos[ptr++] = 0; pos[ptr++] = z;
      }
    }
    const idx = new Uint32Array(nx * nz * 6);
    let ip = 0;
    const row = nx + 1;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
        idx[ip++] = a; idx[ip++] = c; idx[ip++] = b;
        idx[ip++] = b; idx[ip++] = c; idx[ip++] = d;
      }
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length, idxType: gl.UNSIGNED_INT, buffers: [buf, ebo] };
  }

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.terrain = {
    BRIDGE,
    PADS,
    SANDBARS,
    SCULPTED_PEAKS,
    RIVER_ROCKS,
    getBridgeDeckY,
    isOnBridge,
    getTerrainHeight,
    getTerrainNormal,
    buildTerrainMesh,
    buildSculptedPeaksMesh,
    buildShoreHeightTexture,
    buildWaterMesh,
  };
})(window);
