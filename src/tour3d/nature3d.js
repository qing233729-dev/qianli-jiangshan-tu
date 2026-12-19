// 3D Northern Song flora (gnarled pines, dotted broadleaf, cinnabar/blossom jiaye, weeping willows),
// shore boulders, swaying reeds, 3-tier animated waterfall + brook ribbons, mist ribbons & wild geese
(function (global) {
  'use strict';

  const { createRNG, hexRGB } = global.QLJS3D.math;
  const { getTerrainHeight } = global.QLJS3D.terrain;
  const { createMeshBuilder } = global.QLJS3D.gl;

  const F = {
    bark: hexRGB('#3c2d20'),
    pineDeep: hexRGB('#1b4539'),
    pineMid: hexRGB('#2d624d'),
    pineLight: hexRGB('#4e8467'),
    malachite: hexRGB('#3c785c'),
    paleGreen: hexRGB('#7ba580'),
    azuriteLeaf: hexRGB('#24556b'),
    autumn: hexRGB('#b56235'),
    autumnLight: hexRGB('#cc8448'),
    blossom: hexRGB('#e8dec4'),
    willow: hexRGB('#6c9d74'),
    willowTip: hexRGB('#8cb888'),
    rockTop: hexRGB('#396954'),
    rockSide: hexRGB('#8e6b43'),
    reed: hexRGB('#4b6248'),
    bird: hexRGB('#231d16'),
  };

  // Gnarled Northern Song pine (古松 — curving trunk + reaching boughs + layered needle pads)
  function addPine(b, x, z, scale, rng) {
    const gy = getTerrainHeight(x, z);
    if (gy < 0.25) return;
    const h = rng.range(6.0, 9.2) * scale;
    const leanX = rng.range(-1.6, 1.6) * scale;
    const leanZ = rng.range(-1.6, 1.6) * scale;

    const p0 = [x, gy - 0.5, z];
    const p1 = [x + leanX * 0.45, gy + h * 0.48, z + leanZ * 0.45];
    const p2 = [x + leanX, gy + h * 0.92, z + leanZ];
    b.addTaperedCyl(p0, p1, 0.38 * scale, 0.26 * scale, F.bark, 5);
    b.addTaperedCyl(p1, p2, 0.26 * scale, 0.16 * scale, F.bark, 5);

    const tiers = rng.int(3, 4);
    for (let t = 0; t < tiers; t++) {
      const f = 0.48 + (t / (tiers - 1)) * 0.5;
      const ax = x + leanX * f;
      const ay = gy + h * f;
      const az = z + leanZ * f;
      const count = t === tiers - 1 ? 1 : 2;
      for (let k = 0; k < count; k++) {
        const ang = rng.range(0, Math.PI * 2);
        const reach = (t === tiers - 1 ? 0.2 : rng.range(1.6, 2.9)) * scale;
        const bx = ax + Math.cos(ang) * reach;
        const bz = az + Math.sin(ang) * reach;
        const by = ay + rng.range(-0.2, 0.5) * scale;
        b.addBeam([ax, ay, az], [bx, by, bz], 0.1 * scale, F.bark, 4);
        const padR = (2.1 - t * 0.22) * scale * rng.range(0.85, 1.18);
        const padH = 0.72 * scale;
        b.addEllipsoid(bx, by + 0.15 * scale, bz, padR, padH, padR * 0.92, t === 0 ? F.pineDeep : F.pineMid, 8, 4, 0.25, 0, true);
        if (t === tiers - 1 || rng.chance(0.5)) {
          b.addEllipsoid(bx, by + 0.42 * scale, bz, padR * 0.62, padH * 0.55, padR * 0.58, F.pineLight, 6, 3, 0.28, 0, true);
        }
      }
    }
  }

  // Broadleaf / Jiaye / Autumn accent tree (点叶树与双勾夹叶丹枫)
  function addBroadleaf(b, x, z, scale, style, rng) {
    const gy = getTerrainHeight(x, z);
    if (gy < 0.25) return;
    const h = rng.range(5.2, 8.0) * scale;
    const leanX = rng.range(-1.1, 1.1) * scale;
    const leanZ = rng.range(-1.1, 1.1) * scale;

    const p0 = [x, gy - 0.5, z];
    const p1 = [x + leanX * 0.5, gy + h * 0.48, z + leanZ * 0.5];
    const p2 = [x + leanX, gy + h * 0.82, z + leanZ];
    b.addTaperedCyl(p0, p1, 0.32 * scale, 0.21 * scale, F.bark, 5);
    b.addTaperedCyl(p1, p2, 0.21 * scale, 0.13 * scale, F.bark, 5);

    let mainC, hiC;
    if (style === 'autumn') { mainC = F.autumn; hiC = F.autumnLight; }
    else if (style === 'blossom') { mainC = F.blossom; hiC = F.paleGreen; }
    else if (style === 'azurite') { mainC = F.azuriteLeaf; hiC = F.malachite; }
    else if (style === 'pale') { mainC = F.paleGreen; hiC = F.pineLight; }
    else { mainC = F.malachite; hiC = F.paleGreen; }

    // 3 overlapping airy foliage tufts
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + rng.range(-0.4, 0.4);
      const off = (k === 0 ? 0.2 : 1.15) * scale;
      const cx = p2[0] + Math.cos(ang) * off;
      const cz = p2[2] + Math.sin(ang) * off;
      const cy = p2[1] + (k === 0 ? 0.9 : 0.2) * scale;
      const r = (k === 0 ? 1.9 : 1.45) * scale;
      b.addEllipsoid(cx, cy, cz, r, r * 0.68, r, k === 0 ? mainC : hiC, 7, 4, 0.38, 0, true);
    }
  }

  // Waterside weeping willow (临水垂柳) gently swaying in breeze
  function addWillow(b, x, z, scale, rng) {
    const gy = getTerrainHeight(x, z);
    if (gy < 0.15) return;
    const h = 6.8 * scale;
    const ang = rng.range(0, Math.PI * 2);
    const lx = Math.cos(ang) * 1.4 * scale;
    const lz = Math.sin(ang) * 1.4 * scale;
    b.addTaperedCyl([x, gy - 0.3, z], [x + lx, gy + h * 0.8, z + lz], 0.32 * scale, 0.16 * scale, F.bark, 5);
    const cx = x + lx;
    const cy = gy + h * 0.82;
    const cz = z + lz;
    b.addEllipsoid(cx, cy + 0.5 * scale, cz, 2.5 * scale, 1.35 * scale, 2.5 * scale, F.willow, 8, 4, 0.45, 0, true);
    // Hanging curtain strands swaying dynamically in vertex shader!
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const rad = rng.range(1.1, 2.2) * scale;
      const sx = cx + Math.cos(a) * rad;
      const sz = cz + Math.sin(a) * rad;
      const len = rng.range(3.2, 5.2) * scale;
      b.addBeam([sx, cy, sz], [sx, cy - len, sz], 0.08 * scale, F.willowTip, 3, 0.15, 1.0);
    }
  }

  // Angular shoreline boulders (矶石)
  function addRock(b, x, z, scale, rng) {
    const gy = getTerrainHeight(x, z);
    const r = rng.range(1.2, 2.8) * scale;
    b.addEllipsoid(x, gy + r * 0.25, z, r * 1.3, r * 0.72, r * 1.05, F.rockSide, 6, 3, 0, 0, true);
    b.addEllipsoid(x, gy + r * 0.55, z, r * 0.95, r * 0.45, r * 0.8, F.rockTop, 6, 3, 0, 0, true);
  }

  // Swaying shoreline reed cluster (芦苇)
  function addReeds(b, x, z, count, rng) {
    for (let i = 0; i < count; i++) {
      const rx = x + rng.range(-3.2, 3.2);
      const rz = z + rng.range(-2.2, 2.2);
      const gy = getTerrainHeight(rx, rz);
      if (gy < -0.55 || gy > 0.85) continue;
      const h = rng.range(1.6, 2.9);
      b.addBeam([rx, gy - 0.1, rz], [rx + rng.range(-0.4, 0.4), gy + h, rz + rng.range(-0.4, 0.4)], 0.045, F.reed, 3, 0, 0.9);
    }
  }

  function buildFloraAndRocks(gl) {
    const rng = createRNG(1113);
    const b = createMeshBuilder();

    // Curated scenic tree groves matching our 5 chapters
    const groves = [
      // Right bridgehead village & gallery
      [40, 12, 7, 1.05, 0.45],
      [54, 11, 8, 1.0, 0.4],
      [68, 13, 7, 0.98, 0.45],
      // Left bridgehead village
      [-40, 12, 7, 1.05, 0.45],
      [-56, 13, 8, 1.02, 0.45],
      [-68, 22, 6, 0.96, 0.5],
      // Opening fishing village (东岸渔村)
      [123, 12, 8, 1.08, 0.42],
      [144, 12, 8, 1.04, 0.4],
      [164, 13, 6, 0.96, 0.45],
      // Hillside monastery & 5-story pagoda frame
      [85, -33, 6, 0.85, 0.6],
      [105, -34, 6, 0.82, 0.55],
      // Left hillside pavilion frame
      [-74, -26, 6, 0.86, 0.6],
      [-60, -25, 5, 0.82, 0.5],
      // Upper mountain ridge miniature pines (山巅远树!)
      [62, -46, 5, 0.72, 0.8],
      [86, -54, 5, 0.7, 0.8],
      [-82, -52, 5, 0.72, 0.8],
      [-152, 27, 6, 0.95, 0.6],
      // Foreground framing low spits
      [-76, 59, 9, 1.25, 0.55],
      [82, 57, 10, 1.28, 0.52],
    ];

    // Clean exclusion check so NO tree ever blocks the Long Bridge, archways, monastery front door, or cottages!
    function isTreeClear(tx, tz) {
      if (Math.abs(tx) < 40.5 && Math.abs(tz - 10) < 7.2) return false;       // Long Bridge corridor + archways
      if (tx > 86 && tx < 105 && tz > -42 && tz < -29.5) return false;        // Main Peak temple & pagoda courtyard
      if (tx > -74 && tx < -62 && tz > -34 && tz < -22) return false;         // Left hillside pavilion terrace
      if (tx > 41 && tx < 55 && tz > 3 && tz < 14) return false;              // Right bridgehead village
      if (tx > -55 && tx < -41 && tz > 3.5 && tz < 14) return false;          // Left bridgehead village
      if (tx > 125 && tx < 140 && tz > 5.5 && tz < 16.5) return false;        // Opening village west cottages
      if (tx > 147 && tx < 161 && tz > 7.5 && tz < 15.5) return false;        // Opening village east cottages
      if (tx > 158 && tx < 166 && tz > 16 && tz < 25) return false;           // Bamboo dip-net shelter
      if (Math.abs(tx - 59) < 4.5 && tz > -20 && tz < 14) return false;       // Waterfall brook channel
      return true;
    }

    for (const [gx, gz, cnt, sc, pineRatio] of groves) {
      for (let i = 0; i < cnt; i++) {
        const tx = gx + rng.range(-8.5, 8.5);
        const tz = gz + rng.range(-5.5, 5.5);
        if (!isTreeClear(tx, tz)) continue;
        const gy = getTerrainHeight(tx, tz);
        if (gy < 0.65) continue;
        const roll = rng.next();
        if (roll < pineRatio) addPine(b, tx, tz, sc * rng.range(0.82, 1.22), rng);
        else {
          const st = rng.chance(0.26) ? 'autumn' : rng.chance(0.22) ? 'blossom' : rng.chance(0.22) ? 'azurite' : rng.chance(0.25) ? 'pale' : 'green';
          addBroadleaf(b, tx, tz, sc * rng.range(0.8, 1.2), st, rng);
        }
      }
    }

    // Graceful waterside weeping willows framing bays
    const willows = [
      [-39.5, 16.5], [-56.5, 18.2], [41.5, 15.8], [124.5, 16.8], [148.5, 18.0],
    ];
    for (const [wx, wz] of willows) addWillow(b, wx, wz, rng.range(0.92, 1.15), rng);

    // Shoreline angular mossy boulders
    const rockSpots = [
      [-36, 17], [-66, 26], [37, 16], [56, 12], [63, 10], [59, -12], [118, 18], [169, 17], [-88, 63], [-64, 62], [70, 62], [94, 61],
    ];
    for (const [rx, rz] of rockSpots) {
      for (let k = 0; k < 3; k++) {
        addRock(b, rx + rng.range(-3.5, 3.5), rz + rng.range(-2.5, 2.5), rng.range(0.75, 1.35), rng);
      }
    }

    // Reed marshes along tranquil coves
    for (const [rx, rz] of [[-52, 22], [-72, 26], [70, 22], [116, 21], [156, 22], [174, 18], [-128, 45]]) {
      addReeds(b, rx, rz, 14, rng);
    }

    return b.upload(gl);
  }

  // Build 3-tier animated waterfall + winding mountain brook ribbon mesh
  function buildWaterfallMesh(gl) {
    const pos = [];
    const uv = [];
    const idx = [];
    let vc = 0;

    function addRibbon(pts, wStart, wEnd) {
      const start = vc;
      for (let i = 0; i < pts.length; i++) {
        const f = i / (pts.length - 1);
        const w = (wStart + (wEnd - wStart) * f) * 0.5;
        const p = pts[i];
        pos.push(p[0] - w, p[1], p[2]);
        uv.push(0, f);
        pos.push(p[0] + w, p[1], p[2]);
        uv.push(1, f);
        vc += 2;
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const a = start + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    // Tiered cascade curving cleanly down the gorge at x≈60, z=-45 -> -14
    const cascadePts = [];
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      const z = -45 + f * 31;
      const x = 60.2 + Math.sin(f * Math.PI * 2.2) * 1.4;
      const y = Math.max(0.25, getTerrainHeight(x, z) + 0.55);
      cascadePts.push([x, y, z]);
    }
    addRibbon(cascadePts, 3.2, 6.2);

    // Winding mountain brook from plunge pool (z=-14) flowing under arched footbridge to river bay (z=+14)
    const brookPts = [];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      const z = -14 + f * 26;
      const x = 59 + Math.sin((z + 18) * 0.14) * 3.2;
      brookPts.push([x, 0.2, z]);
    }
    addRibbon(brookPts, 4.2, 6.4);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bp = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bp);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const bu = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bu);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

    const be = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, be);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length, idxType: gl.UNSIGNED_SHORT, buffers: [bp, bu, be] };
  }

  // Soft curved horizontal layered silk valley mist ribbons (烟岚云气)
  function buildMistRibbons(gl) {
    const pos = [];
    const uv = [];
    const alpha = [];
    const idx = [];
    let vc = 0;

    // [cx, y, cz, width, height, opacity]
    const bands = [
      [0, 15, -96, 185, 26, 0.42],
      [-20, 24, -120, 230, 32, 0.44],
      [78, 18, -28, 128, 20, 0.34],
      [-74, 16, -24, 122, 20, 0.34],
      [142, 12, -18, 112, 17, 0.28],
      [58, 3.6, -12, 28, 9.5, 0.48], // Waterfall plunge pool mist cushion!
      [-132, 15, -64, 148, 22, 0.34],
      [125, 21, -96, 165, 26, 0.36],
    ];

    for (const [cx, y, cz, w, h, a] of bands) {
      const start = vc;
      const hw = w * 0.5, hh = h * 0.5;
      // Vertical softly arched silk veil facing south bay
      pos.push(cx - hw, y - hh, cz + 2); uv.push(0, 0); alpha.push(a);
      pos.push(cx + hw, y - hh, cz - 2); uv.push(1, 0); alpha.push(a);
      pos.push(cx + hw, y + hh, cz - 2); uv.push(1, 1); alpha.push(a);
      pos.push(cx - hw, y + hh, cz + 2); uv.push(0, 1); alpha.push(a);
      idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
      vc += 4;
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const bp = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bp);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const bu = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bu);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

    const ba = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ba);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(alpha), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);

    const be = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, be);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length, idxType: gl.UNSIGNED_SHORT, buffers: [bp, bu, ba, be] };
  }

  // Soaring ink wild goose mesh (长空归雁) — wings flap gently via vertex shader sway weight!
  function buildBirdMesh(gl) {
    const b = createMeshBuilder();
    // Body
    b.addEllipsoid(0, 0, 0, 0.28, 0.14, 0.72, F.bird, 6, 3);
    // Swept wings with high sway weight on wingtips for natural flapping
    b.addFlatTri([0, 0.05, 0.3], [-2.1, 0.25, -0.35], [0, 0.02, -0.3], F.bird, 0.9);
    b.addFlatTri([0, 0.05, 0.3], [0, 0.02, -0.3], [2.1, 0.25, -0.35], F.bird, 0.9);
    return b.upload(gl);
  }

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.nature3d = {
    buildFloraAndRocks,
    buildWaterfallMesh,
    buildMistRibbons,
    buildBirdMesh,
  };
})(window);
