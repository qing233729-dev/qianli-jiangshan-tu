// Shared analytical terrain heightfield, bridge deck height, shore distance map & terrain meshes
(function (global) {
  'use strict';

  const { createNoise, clamp, smoothstep } = global.QLJS3D.math;
  const noise = createNoise(1113);

  // Sculpted Northern Song peaks (rounded majestic domes + broad rocky skirts, never needle spikes!)
  // [cx, cz, height, rx, rz, flatPow]
  const MAIN_PEAKS = [
    // === 1. Supreme Main Peak Massif (主峰雄峙 · 右中) ===
    [79, -64, 96, 34, 29, 1.85],   // Main Sovereign Peak
    [50, -50, 62, 23, 21, 1.75],   // West Crag flanking waterfall gorge
    [107, -68, 72, 27, 25, 1.8],   // East Buttress
    [66, -34, 34, 20, 17, 1.9],    // Gorge shoulder east
    [40, -24, 24, 18, 16, 1.95],   // Gorge shoulder west / bridgehead foot
    [94, -34, 32, 21, 18, 1.9],    // Temple spur
    [122, -40, 44, 24, 22, 1.85],  // East flank ridge

    // === 2. Left Layered Massif (叠嶂飞阁 · 左中) ===
    [-77, -58, 79, 31, 27, 1.85],  // Hero Left Peak
    [-106, -50, 56, 25, 22, 1.8],  // Outer West Peak
    [-51, -44, 52, 22, 20, 1.85],  // Inner East Flanking Crag
    [-68, -26, 29, 19, 16, 1.9],   // Hillside Pavilion spur
    [-124, -26, 28, 22, 18, 1.9],  // West tail spur
    [-39, -18, 20, 16, 15, 1.95],  // Left bridgehead slope

    // === 3. Opening Fishing Village Hills (渔村沙汀 · 卷首东岸) ===
    [144, -28, 46, 28, 22, 1.9],
    [168, -14, 32, 25, 20, 1.95],
    [128, -4, 15, 18, 14, 2.0],

    // === 4. Distant Bay Azurite Peaks behind the Long Bridge (烟波远岫 · 正北远景) ===
    [0, -138, 86, 46, 30, 1.9],
    [-34, -132, 68, 36, 26, 1.9],
    [34, -134, 72, 38, 26, 1.9],
    [-82, -138, 62, 38, 28, 1.9],
    [98, -136, 66, 42, 28, 1.9],
    [154, -124, 56, 38, 28, 1.9],
    [-148, -126, 54, 40, 28, 1.9],

    // === 5. West Framing Headland (远岫左岸岬角) ===
    [-176, 18, 38, 28, 24, 1.85],
    [-154, 30, 20, 20, 18, 1.9],
  ];

  // Low elongated sandy spits / peninsulas (坡脚沙汀 · 长汀曲岸)
  // [cx, cz, height, rx, rz, angle]
  const SANDBARS = [
    // Right bridgehead village peninsula
    [48, 9, 4.3, 21, 13, -0.1],
    [66, 14, 3.2, 17, 10, 0.12],
    // Left bridgehead village peninsula
    [-48, 10, 4.2, 21, 13, 0.08],
    [-64, 21, 3.0, 14, 10, -0.18],
    // Opening fishing village sandy shore
    [136, 12, 3.9, 28, 13, -0.05],
    [164, 14, 2.8, 21, 10, 0.08],
    // West headland sandy spit
    [-142, 42, 3.0, 22, 10, -0.25],
    // Foreground framing low islands (bottom margin depth windowing)
    [-76, 60, 3.6, 26, 11, 0.14],
    [82, 58, 3.8, 28, 12, -0.12],
  ];

  // Flat village/temple building pads: gently level terrain so architecture sits cleanly!
  // [cx, cz, targetY, innerR, outerR]
  const PADS = [
    [47, 8, 3.2, 9.0, 15.5],      // Right bridgehead village
    [-47, 10, 3.2, 9.0, 15.5],    // Left bridgehead village
    [132, 11, 2.9, 12.0, 19.0],   // Opening fishing village West
    [154, 12, 2.6, 8.5, 14.5],    // Opening fishing village East
    [94, -36, 27.5, 7.5, 14.0],   // Hillside Temple & 5-Story Pagoda terrace
    [-68, -28, 25.0, 6.0, 12.0],  // Left Hillside Pavilion terrace
    [-156, 26, 14.5, 5.5, 11.0],  // Far-west headland pavilion terrace
  ];

  // Iconic Long Wooden Trestle Bridge deck coordinates
  const BRIDGE = {
    xLeft: -36,
    xRight: 36,
    z: 10,
    width: 4.3,
    deckEndY: 3.25,
    archH: 1.65,
    pavHalfW: 5.5,
  };

  function getBridgeDeckY(x) {
    const t = clamp((x - BRIDGE.xLeft) / (BRIDGE.xRight - BRIDGE.xLeft), 0, 1);
    const arch = Math.sin(t * Math.PI) * BRIDGE.archH;
    const kink = Math.exp(-Math.pow(x / 16, 2)) * 0.45;
    return BRIDGE.deckEndY + arch + kink;
  }

  function isOnBridge(x, z) {
    if (x < BRIDGE.xLeft - 1 || x > BRIDGE.xRight + 1) return false;
    const halfW = Math.abs(x) < BRIDGE.pavHalfW + 0.5 ? BRIDGE.pavHalfW + 0.6 : BRIDGE.width * 0.55;
    return Math.abs(z - BRIDGE.z) <= halfW;
  }

  function getTerrainHeight(x, z) {
    // 1. Riverbed base below water
    let h = -3.4;

    // 2. Smooth-max combination of sculpted Song mountain lobes
    let maxPeak = 0;
    let sumExp = 0;
    let wSum = 0;
    const kSmooth = 8.5;

    for (let i = 0; i < MAIN_PEAKS.length; i++) {
      const [cx, cz, ph, rx, rz, flatPow] = MAIN_PEAKS[i];
      const dx = (x - cx) / rx;
      const dz = (z - cz) / rz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 3.6) {
        const d = Math.sqrt(d2);
        const dome = Math.exp(-Math.pow(d * 1.15, flatPow));
        const skirt = 0.24 * Math.exp(-Math.pow(d * 0.68, 2.0));
        const val = ph * Math.min(1.0, dome + skirt * (1.0 - dome * 0.65));
        if (val > maxPeak) maxPeak = val;
        const w = Math.exp(val / kSmooth);
        sumExp += w;
        wSum += val * w;
      }
    }

    let mountainH = maxPeak > 0.01 ? Math.max(maxPeak, (wSum / Math.max(1e-6, sumExp)) * 0.92 + maxPeak * 0.14) : 0;
    mountainH = Math.min(mountainH, maxPeak * 1.07);

    // 3. Carve natural vertical waterfall gorge channel between west crag (50,-50) & main peak (79,-64)
    const gorgeMask = Math.exp(-Math.pow((x - 60.5) / 6.8, 2)) * smoothstep(-60, -40, z) * (1 - smoothstep(-18, -8, z));
    mountainH *= 1 - gorgeMask * 0.42;

    // 4. Carve serene mountain brook bed emerging from waterfall plunge pool into bay
    const brookX = 59 + Math.sin((z + 18) * 0.14) * 3.2;
    const brookMask = Math.exp(-Math.pow((x - brookX) / 3.4, 2)) * smoothstep(-20, -13, z) * (1 - smoothstep(4, 10, z));

    // 5. Sandbar / peninsula mounds
    let sandH = 0;
    for (let i = 0; i < SANDBARS.length; i++) {
      const [cx, cz, sh, rx, rz, ang] = SANDBARS[i];
      const dx0 = x - cx;
      const dz0 = z - cz;
      const c = Math.cos(ang), s = Math.sin(ang);
      const lx = (dx0 * c + dz0 * s) / rx;
      const lz = (-dx0 * s + dz0 * c) / rz;
      const d2 = lx * lx + lz * lz;
      if (d2 < 2.2) {
        const val = sh * Math.exp(-Math.pow(Math.sqrt(d2), 2.15));
        if (val > sandH) sandH = val;
      }
    }

    // 6. Sculpted organic Northern Song rock crags & undulating ridges
    const landMask = smoothstep(0.6, 10.0, mountainH);
    const nBroad = noise.fbm2(x * 0.022, z * 0.022, 4) * 7.2;
    const nRidge = (noise.ridged2(x * 0.036 + 11, z * 0.036 - 7, 3) - 0.36) * 5.8;
    const nMicro = noise.noise2(x * 0.09, z * 0.09) * 1.1;

    const rawLand = Math.max(mountainH + (nBroad + nRidge + nMicro) * landMask, sandH + noise.noise2(x * 0.07, z * 0.07) * 0.45 * smoothstep(0.4, 2.0, sandH));

    // 7. Keep central bridge channel cleanly open as calm river water!
    const channelMask = Math.exp(-Math.pow(x / 29, 4)) * Math.exp(-Math.pow((z - 10) / 17, 2));
    const finalLand = rawLand * (1 - channelMask * 0.96) * (1 - brookMask * 0.85);

    if (finalLand > 0.02) {
      h = -1.2 + finalLand * (1.0 + 1.2 / (finalLand + 3.0));
      h = finalLand - 0.55;
      // Lift shoreline cleanly so sandbars break smoothly above water
      h = Math.max(h, sandH * 0.95 - 0.35);
      // Re-enforce brook carving
      h = h * (1 - brookMask * 0.88) - brookMask * 0.65;
      // Re-enforce open bridge strait
      h = h * (1 - channelMask * 0.95) - channelMask * 2.2;
    }

    // 8. Gently level architectural terrace pads
    for (let i = 0; i < PADS.length; i++) {
      const [px, pz, py, rIn, rOut] = PADS[i];
      const d = Math.hypot(x - px, z - pz);
      if (d < rOut) {
        const w = 1 - smoothstep(rIn, rOut, d);
        h = h * (1 - w) + py * w;
      }
    }

    return h;
  }

  function getTerrainNormal(x, z, eps = 0.75) {
    const hL = getTerrainHeight(x - eps, z);
    const hR = getTerrainHeight(x + eps, z);
    const hD = getTerrainHeight(x, z - eps);
    const hU = getTerrainHeight(x, z + eps);
    const nx = hL - hR;
    const ny = 2 * eps;
    const nz = hD - hU;
    const len = Math.hypot(nx, ny, nz) || 1;
    return [nx / len, ny / len, nz / len];
  }

  // Build crisp high-detail main terrain mesh covering X:[-230,230], Z:[-185,120]
  function buildTerrainMesh(gl) {
    const xMin = -230, xMax = 230, zMin = -185, zMax = 120;
    const nx = 188, nz = 128;

    const verts = (nx + 1) * (nz + 1);
    const pos = new Float32Array(verts * 3);
    const norm = new Float32Array(verts * 3);
    const meta = new Float32Array(verts * 2); // [ridgeFactor, mistBias]

    let ptr = 0;
    let mptr = 0;
    for (let j = 0; j <= nz; j++) {
      const vz = j / nz;
      const z = zMin + (zMax - zMin) * vz;
      for (let i = 0; i <= nx; i++) {
        const vx = i / nx;
        const x = xMin + (xMax - xMin) * vx;
        const h = getTerrainHeight(x, z);
        const n = getTerrainNormal(x, z, 0.9);
        // Positive ridge curvature highlights sharp rocky crests with deep azurite & moss dots
        const hAvg = (
          getTerrainHeight(x - 2.6, z) +
          getTerrainHeight(x + 2.6, z) +
          getTerrainHeight(x, z - 2.6) +
          getTerrainHeight(x, z + 2.6)
        ) * 0.25;
        const ridge = clamp((h - hAvg) * 0.26, -0.5, 1.0);
        // Far north peaks get softer atmospheric aerial-perspective mist bias
        const farBias = smoothstep(-78, -145, z);

        pos[ptr] = x;
        pos[ptr + 1] = h;
        pos[ptr + 2] = z;
        norm[ptr] = n[0];
        norm[ptr + 1] = n[1];
        norm[ptr + 2] = n[2];
        meta[mptr] = ridge;
        meta[mptr + 1] = farBias;
        ptr += 3;
        mptr += 2;
      }
    }

    const idx = new Uint32Array(nx * nz * 6);
    let ip = 0;
    const row = nx + 1;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * row + i;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        // CCW outward upward normal
        idx[ip++] = a; idx[ip++] = c; idx[ip++] = b;
        idx[ip++] = b; idx[ip++] = c; idx[ip++] = d;
      }
    }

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

    const bPos = bind(0, pos, 3);
    const bNorm = bind(1, norm, 3);
    const bMeta = bind(2, meta, 2);

    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

    gl.bindVertexArray(null);
    return { vao, count: idx.length, idxType: gl.UNSIGNED_INT, buffers: [bPos, bNorm, bMeta, ebo] };
  }

  // 360° Distant rolling azurite horizon mountains encircling the world so you never see an edge
  function buildHorizonRing(gl) {
    const segs = 160;
    const rings = 14;
    const rIn = 205;
    const rOut = 390;

    const verts = (segs + 1) * (rings + 1);
    const pos = new Float32Array(verts * 3);
    const norm = new Float32Array(verts * 3);
    const meta = new Float32Array(verts * 2);

    let ptr = 0, mptr = 0;
    for (let j = 0; j <= rings; j++) {
      const v = j / rings;
      const rad = rIn + (rOut - rIn) * v;
      const bell = Math.sin(v * Math.PI);
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const ang = u * Math.PI * 2;
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad;
        // Taller misty mountains to the north (-Z), gentler distant islets to the south (+Z)
        const northBoost = 0.42 + 0.58 * (0.5 - 0.5 * Math.sin(ang));
        const n1 = noise.fbm2(Math.cos(ang) * 3.4 + 2.1, Math.sin(ang) * 3.4 - 1.3, 4);
        const n2 = noise.ridged2(Math.cos(ang) * 6.2 - 3.0, Math.sin(ang) * 6.2 + 4.1, 3);
        const peakH = (26 + Math.max(0, n1 + 0.35) * 44 + n2 * 22) * northBoost;
        const h = -2.2 + peakH * Math.pow(bell, 0.72);

        pos[ptr] = x;
        pos[ptr + 1] = h;
        pos[ptr + 2] = z;
        norm[ptr] = -Math.cos(ang) * 0.35;
        norm[ptr + 1] = 0.88;
        norm[ptr + 2] = -Math.sin(ang) * 0.35;
        meta[mptr] = n2 * 0.5;
        meta[mptr + 1] = 0.92; // Strong atmospheric distance haze
        ptr += 3;
        mptr += 2;
      }
    }

    const idx = new Uint32Array(segs * rings * 6);
    let ip = 0;
    const row = segs + 1;
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < segs; i++) {
        const a = j * row + i;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        idx[ip++] = a; idx[ip++] = b; idx[ip++] = c;
        idx[ip++] = b; idx[ip++] = d; idx[ip++] = c;
      }
    }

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
    const bPos = bind(0, pos, 3);
    const bNorm = bind(1, norm, 3);
    const bMeta = bind(2, meta, 2);
    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length, idxType: gl.UNSIGNED_INT, buffers: [bPos, bNorm, bMeta, ebo] };
  }

  // Bake a compact 256×256 height texture for crisp real-time shoreline foam & shallow jade tinting in water shader
  function buildShoreHeightTexture(gl) {
    const size = 256;
    const xMin = -230, xMax = 230, zMin = -185, zMax = 120;
    const data = new Uint8Array(size * size * 4);
    for (let j = 0; j < size; j++) {
      const z = zMin + (zMax - zMin) * (j / (size - 1));
      for (let i = 0; i < size; i++) {
        const x = xMin + (xMax - xMin) * (i / (size - 1));
        const h = getTerrainHeight(x, z);
        // Map [-4 .. +8] meters into [0 .. 255]
        const enc = clamp((h + 4) / 12, 0, 1);
        const k = (j * size + i) * 4;
        const b = Math.round(enc * 255);
        data[k] = b;
        data[k + 1] = b;
        data[k + 2] = b;
        data[k + 3] = 255;
      }
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { tex, xMin, xMax, zMin, zMax };
  }

  // Wide calm river surface plane reaching horizon
  function buildWaterMesh(gl) {
    const s = 420;
    const nx = 64, nz = 64;
    const verts = (nx + 1) * (nz + 1);
    const pos = new Float32Array(verts * 3);
    let ptr = 0;
    for (let j = 0; j <= nz; j++) {
      const z = -s + (2 * s * j) / nz;
      for (let i = 0; i <= nx; i++) {
        const x = -s + (2 * s * i) / nx;
        pos[ptr++] = x;
        pos[ptr++] = 0;
        pos[ptr++] = z;
      }
    }
    const idx = new Uint32Array(nx * nz * 6);
    let ip = 0;
    const row = nx + 1;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * row + i;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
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
    getBridgeDeckY,
    isOnBridge,
    getTerrainHeight,
    getTerrainNormal,
    buildTerrainMesh,
    buildHorizonRing,
    buildShoreHeightTexture,
    buildWaterMesh,
  };
})(window);
