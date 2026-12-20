// Overhauled 3D Gongbi Botanical Flora (Multi-limb gnarled trunks + alpha-cutout ink-outlined foliage cards!),
// mountain-ridge moss/shrub clusters, reeds, twin waterfall + stepped river weir rapids & wild geese!
(function (global) {
  'use strict';

  const { createRNG, hexRGB } = global.QLJS3D.math;
  const { getTerrainHeight } = global.QLJS3D.terrain;
  const { createMeshBuilder } = global.QLJS3D.gl;

  const BARK_DARK = hexRGB('#362618');
  const BARK_MID  = hexRGB('#4e3824');
  const BIRD_INK  = hexRGB('#1f1912');

  // Helper: Sculpted curving gnarled Song tree trunk with root flares + 3..5 angled woody boughs
  function addGnarledTrunk(trunkB, x, gy, z, height, baseR, leanX, leanZ, boughCount, rng) {
    const p0 = [x, gy - 0.55, z];
    const p1 = [x + leanX * 0.42, gy + height * 0.46, z + leanZ * 0.42];
    const p2 = [x + leanX, gy + height * 0.88, z + leanZ];
    trunkB.addTaperedCyl(p0, p1, baseR * 1.25, baseR * 0.72, BARK_DARK, 6);
    trunkB.addTaperedCyl(p1, p2, baseR * 0.72, baseR * 0.36, BARK_MID, 5);

    // Flaring roots grabbing the ground
    for (let r = 0; r < 3; r++) {
      const a = (r / 3) * Math.PI * 2 + rng.range(-0.4, 0.4);
      trunkB.addTaperedCyl(
        [x + Math.cos(a) * baseR * 2.1, gy - 0.35, z + Math.sin(a) * baseR * 2.1],
        [x, gy + height * 0.14, z],
        baseR * 0.32,
        baseR * 0.6,
        BARK_DARK,
        4
      );
    }

    const tips = [{ p: [p2[0], p2[1] + 0.3, p2[2]], r: 1.0 }];
    for (let i = 0; i < boughCount; i++) {
      const f = 0.48 + (i / Math.max(1, boughCount)) * 0.44;
      const ax = x + leanX * f;
      const ay = gy + height * f;
      const az = z + leanZ * f;
      const ang = (i / boughCount) * Math.PI * 2 + rng.range(-0.45, 0.45);
      const reach = rng.range(1.6, 3.0) * (baseR / 0.34);
      const bx = ax + Math.cos(ang) * reach;
      const bz = az + Math.sin(ang) * reach;
      const by = ay + rng.range(0.5, 1.5) * (baseR / 0.34);
      trunkB.addTaperedCyl([ax, ay, az], [bx, by, bz], baseR * 0.42, baseR * 0.16, BARK_DARK, 4);
      tips.push({ p: [bx, by, bz], r: rng.range(0.75, 1.05) });
    }
    return tips;
  }

  // Gnarled Song Pine (古松: gnarled woody boughs + crossed alpha-cutout Gongbi pine needle fans — Tile 0!)
  function addGongbiPine(trunkB, leafB, x, z, scale, rng) {
    const gy = getTerrainHeight(x, z);
    if (gy < 0.5) return;
    const h = rng.range(6.4, 9.6) * scale;
    const tips = addGnarledTrunk(trunkB, x, gy, z, h, 0.36 * scale, rng.range(-1.8, 1.8) * scale, rng.range(-1.8, 1.8) * scale, rng.int(3, 5), rng);
    for (let i = 0; i < tips.length; i++) {
      const tp = tips[i];
      const w = rng.range(3.6, 5.2) * scale * tp.r;
      const ch = w * 0.64;
      const tint = [rng.range(0.92, 1.06), rng.range(0.95, 1.08), rng.range(0.92, 1.04)];
      leafB.addFoliageCardCluster(tp.p[0], tp.p[1] + ch * 0.15, tp.p[2], w, ch, 0, tint, {
        cards: 3, tilt: 0.26, rotOffset: rng.range(0, Math.PI), swayBot: 0.18, swayTop: 0.55,
      });
    }
  }

  // Broadleaf / Autumn Maple / Golden Ginkgo / Pale Blossom Jiaye (Tiles 1..4!)
  function addGongbiBroadleaf(trunkB, leafB, x, z, scale, tileIdx, rng) {
    const gy = getTerrainHeight(x, z);
    if (gy < 0.5) return;
    const h = rng.range(5.6, 8.4) * scale;
    const tips = addGnarledTrunk(trunkB, x, gy, z, h, 0.32 * scale, rng.range(-1.3, 1.3) * scale, rng.range(-1.3, 1.3) * scale, rng.int(3, 4), rng);
    for (let i = 0; i < tips.length; i++) {
      const tp = tips[i];
      const w = rng.range(3.6, 5.0) * scale * tp.r;
      const ch = w * 0.85;
      const tint = [rng.range(0.94, 1.08), rng.range(0.94, 1.08), rng.range(0.92, 1.06)];
      leafB.addFoliageCardCluster(tp.p[0], tp.p[1] + ch * 0.2, tp.p[2], w, ch, tileIdx, tint, {
        cards: 3, tilt: 0.18, rotOffset: rng.range(0, Math.PI), swayBot: 0.22, swayTop: 0.68,
      });
    }
  }

  // Waterside Weeping Willow (临水垂柳 — Tile 5 alpha-cutout swaying willow curtain!)
  function addGongbiWillow(trunkB, leafB, x, z, scale, rng) {
    const gy = getTerrainHeight(x, z);
    if (gy < 0.25) return;
    const h = 6.6 * scale;
    const ang = rng.range(0, Math.PI * 2);
    const lx = Math.cos(ang) * 1.4 * scale, lz = Math.sin(ang) * 1.4 * scale;
    trunkB.addTaperedCyl([x, gy - 0.4, z], [x + lx, gy + h * 0.85, z + lz], 0.34 * scale, 0.16 * scale, BARK_DARK, 6);
    leafB.addFoliageCardCluster(x + lx, gy + h * 0.68, z + lz, 6.2 * scale, 5.8 * scale, 5, [1.0, 1.04, 0.96], {
      cards: 3, tilt: 0.08, rotOffset: rng.range(0, Math.PI), swayBot: 0.95, swayTop: 0.25,
    });
  }

  // Build trunks (rendered with ARCH shader) + alpha-cutout botanical cards (rendered with FOLIAGE shader!)
  function buildFloraAndCards(gl, foliageBuilder, crests, navigation) {
    const rng = createRNG(111322);
    const trunkB = createMeshBuilder();

    function isTreeClear(tx, tz) {
      if (Math.abs(tx) < 40.5 && Math.abs(tz - 10) < 7.5) return false;
      if (tx > 85 && tx < 106 && tz > -42 && tz < -27) return false;
      if (tx > -75 && tx < -61 && tz > -33 && tz < -20) return false;
      if (tx > 41 && tx < 56 && tz > 2.5 && tz < 15.5) return false;
      if (tx > -56 && tx < -40 && tz > 2.5 && tz < 16.5) return false;
      if (tx > -52 && tx < -41 && tz > 15.0 && tz < 27.0) return false; // Keep 24-spoke waterwheel & flume sightline wide open!
      if (tx > 124 && tx < 141 && tz > 5.0 && tz < 17.5) return false;
      if (tx > 147 && tx < 162 && tz > 7.0 && tz < 16.5) return false;
      if (tx > 158 && tx < 167 && tz > 16 && tz < 26) return false;
      if (Math.abs(tx - 59.5) < 4.8 && tz > -20 && tz < 15) return false;
      return true;
    }

    // Lush riverside & hillside groves with vibrant Northern Song botanical color variety
    // [gx, gz, count, scale, pineRatio, autumnRatio]
    const groves = [
      // Right bridgehead village (rich emerald pines + glowing autumn red/gold maples!)
      [39, 13, 6, 1.05, 0.35, 0.45],
      [54, 10, 7, 1.02, 0.35, 0.35],
      [68, 12, 8, 1.04, 0.42, 0.30],
      // Left bridgehead watermill village
      [-39, 13, 6, 1.05, 0.40, 0.35],
      [-56, 13, 8, 1.04, 0.45, 0.25],
      [-68, 22, 6, 1.0, 0.48, 0.25],
      // Opening eastern fishing village
      [122, 12, 8, 1.08, 0.40, 0.32],
      [144, 12, 8, 1.05, 0.35, 0.38],
      [165, 13, 6, 0.96, 0.45, 0.25],
      // Hillside monastery & 5-story pagoda frame + lush wooded lower approach slope!
      [83, -31, 7, 0.92, 0.58, 0.25],
      [107, -32, 7, 0.90, 0.55, 0.25],
      [74, -18, 8, 0.96, 0.50, 0.32],
      [86, -16, 7, 0.92, 0.45, 0.35],
      // Left hillside pavilion frame
      [-76, -24, 6, 0.90, 0.58, 0.22],
      [-59, -24, 5, 0.86, 0.50, 0.25],
      // West headland
      [-150, 28, 7, 0.98, 0.55, 0.25],
      // Foreground framing spits
      [-76, 61, 8, 1.24, 0.50, 0.30],
      [82, 59, 9, 1.26, 0.48, 0.30],
    ];

    for (const [gx, gz, cnt, sc, pineR, autR] of groves) {
      for (let i = 0; i < cnt; i++) {
        const tx = gx + rng.range(-8.5, 8.5);
        const tz = gz + rng.range(-5.2, 5.2);
        if (!isTreeClear(tx, tz)) continue;
        const roll = rng.next();
        const ts = sc * rng.range(0.84, 1.2);
        if (roll < pineR) {
          addGongbiPine(trunkB, foliageBuilder, tx, tz, ts, rng);
        } else if (roll < pineR + autR) {
          const tile = rng.chance(0.58) ? 2 : 3; // Vermilion Maple or Golden Ginkgo!
          addGongbiBroadleaf(trunkB, foliageBuilder, tx, tz, ts, tile, rng);
        } else {
          const tile = rng.chance(0.28) ? 4 : 1; // Pale Blossom Jiaye or Lush Malachite!
          addGongbiBroadleaf(trunkB, foliageBuilder, tx, tz, ts, tile, rng);
        }
      }
    }

    // Graceful feathery weeping willows framing coves (never blocking the 24-spoke waterwheel sightline!)
    for (const [wx, wz] of [[-35.0, 16.5], [-59.0, 20.0], [41.5, 16.0], [124.2, 17.0], [148.2, 18.2], [160.0, 17.5]]) {
      addGongbiWillow(trunkB, foliageBuilder, wx, wz, rng.range(0.92, 1.12), rng);
    }

    for (const [x,y,z,h,angle,crown] of crests) {
      const tile=rng.chance(crown?.87:.57)?14:6;
      const width=h*(tile===6?1.34:1.14);
      foliageBuilder.addFoliageCardCluster(x,y+h*(tile===6?.21:.34),z,width,h,tile,[1.06,1.14,.94],{
        cards:2, tilt:.04, rotOffset:angle+.3, swayBot:0, swayTop:.06, flag:2,
      });
    }

    // Lush low riverside shrub bushes along village beaches, paths & cottage edges!
    for (const [sx, sz] of [
      [126, 15.5], [131, 18.5], [138, 19.2], [145, 17.0], [154, 17.5], [166, 16.5],
      [-55, 16.0], [-61, 17.5], [-43, 18.5], [44, 16.5], [52, 16.5], [64, 16.5],
    ]) {
      const gy = getTerrainHeight(sx, sz);
      if (gy > 0.3) {
        const w = rng.range(2.4, 3.6);
        foliageBuilder.addFoliageCardCluster(sx, gy + w * 0.32, sz, w, w * 0.72, 6, [1.04, 1.06, 0.96], {
          cards: 2, tilt: 0.08, rotOffset: rng.range(0, Math.PI), swayBot: 0.02, swayTop: 0.2,
        });
      }
    }

    // Swaying golden river reed clusters (Tile 7) along shallow shores
    for (const [rx, rz] of [[-52, 22], [-70, 27], [70, 22], [116, 21], [128, 22], [148, 22], [156, 22], [174, 18], [-128, 45], [-66, 65], [74, 63]]) {
      for (let k = 0; k < 5; k++) {
        const px = rx + rng.range(-4.5, 4.5);
        const pz = rz + rng.range(-2.6, 2.6);
        const gy = getTerrainHeight(px, pz);
        if (gy < -0.55 || gy > 1.35) continue;
        const h = rng.range(2.2, 3.4);
        foliageBuilder.addFoliageCardCluster(px, gy + h * 0.45, pz, h * 1.15, h, 7, [1, 1, 1], {
          cards: 2, tilt: 0.05, rotOffset: rng.range(0, Math.PI), swayBot: 0.0, swayTop: 0.85,
        });
      }
    }

    // Bare winter branches, willows and gravel follow the projected mesh,
    // including the rocks that overhang the analytical shoreline.
    const bank=createRNG(111345);
    for(const [cx,cz] of [[-43,1],[-54,-3],[-39,20],[-67,23],[41,-1],[52,1],
                           [44,19],[63,20],[81,56],[-74,58],[129,20],[159,21]]){
      for(let i=0;i<16;i++){
        const x=cx+bank.range(-7,7),z=cz+bank.range(-3.7,3.7);
        const y=navigation.ground(x,z);
        if(y<.39||y>6.4||navigation.surface(x,z)>y+1.1||!isTreeClear(x,z))continue;
        const h=bank.range(1.7,5.6),lean=bank.range(-.27,.25)*h;
        const bend=[x+lean*.26,y+h*.31,z+.12];
        const top=[x+lean,y+h*.67,z];
        trunkB.addTaperedCyl([x,y-.21,z],bend,h*.031,h*.02,BARK_DARK,4);
        trunkB.addTaperedCyl(bend,top,h*.02,h*.007,BARK_MID,3);
        const willow=bank.chance(.21);
        foliageBuilder.addFoliageCardCluster(top[0],y+h*.65,z,h*.95,h*.84,willow?5:14,
          [1.12,1.14,.97],{cards:2,tilt:.06,rotOffset:bank.range(0,Math.PI),swayBot:0,swayTop:.11});
      }
    }
    const stones=['#275869','#417069','#4c5948','#485138'].map(c=>hexRGB(c));
    for(let i=0;i<2800;i++){
      const x=bank.range(-117,169),z=bank.range(-6,70);
      const y=navigation.ground(x,z);
      if(y<-.46||y>.78||navigation.surface(x,z)>y+1.25)continue;
      const r=bank.range(.34,1.24);
      for(let j=0;j<3;j++){
        const u=x+r*bank.range(-.88,.88),v=z+r*bank.range(-.65,.65);
        const b=navigation.ground(u,v),s=r*(1-j*.25);
        if(b<-.61||b>1.13)continue;
        trunkB.addEllipsoid(u,b-.06,v,s,s*bank.range(.48,.88),s*.76,stones[i%4],7,4,0,-1);
      }
      if(y>-.19&&bank.chance(.74))
        foliageBuilder.addFoliageCardCluster(x,y+r*.73,z,r*2.34,r*2.13,7,[.89,.98,.91],
          {cards:2,tilt:.13,rotOffset:bank.range(0,Math.PI),swayBot:0,swayTop:.39});
    }

    return {
      trunksMesh: trunkB.upload(gl),
      foliageMesh: foliageBuilder.upload(gl),
    };
  }

  // Twin-Strand Gorge Waterfall + Winding Mountain Brook + 2 Stepped Foaming River Weir Cascades!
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
        pos.push(p[0] - w, p[1], p[2]); uv.push(0, f);
        pos.push(p[0] + w, p[1], p[2]); uv.push(1, f);
        vc += 2;
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const a = start + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    // 1. HERO CENTRAL-NORTH TWIN-STRAND GORGE WATERFALL (正北双瀑飞泉 — directly visible behind Long Bridge & Pavilion!)
    const heroWfL = [];
    for (let i = 0; i <= 18; i++) {
      const f = i / 18;
      const z = -56 + f * 31;
      const x = -0.8 + Math.sin(f * Math.PI * 1.5) * 0.9;
      const y = 52 * Math.pow(1 - f, 1.48) + 0.35;
      heroWfL.push([x, y, z]);
    }
    addRibbon(heroWfL, 4.4, 6.8);

    const heroWfR = [];
    for (let i = 0; i <= 16; i++) {
      const f = i / 16;
      const z = -55 + f * 30;
      const x = 5.4 + Math.cos(f * Math.PI * 1.4) * 0.8;
      const y = 48 * Math.pow(1 - f, 1.52) + 0.35;
      heroWfR.push([x, y, z]);
    }
    addRibbon(heroWfR, 2.8, 4.4);

    // Central foaming plunge river flow + TWO Stepped River Weir Cascades right between the gorge & Long Bridge!
    const centerRun = [];
    for (let i = 0; i <= 10; i++) {
      const f = i / 10;
      centerRun.push([2.0, 0.22, -25 + f * 18]);
    }
    addRibbon(centerRun, 11.5, 16.0);

    for (const [wz, ww, wh] of [[-14.6, 22.5, 1.55], [-6.5, 21.0, 1.15]]) {
      const pts = [
        [1.5, wh, wz - 0.9],
        [1.5, wh * 0.55, wz],
        [1.5, 0.06, wz + 1.3],
      ];
      addRibbon(pts, ww, ww * 1.06);
    }

    // 2. Winding Mountain Brook beneath East Footbridge
    const brook = [];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      const z = -14 + f * 28;
      const x = 59.5 + Math.sin((z + 18) * 0.14) * 2.8;
      brook.push([x, 0.22, z]);
    }
    addRibbon(brook, 4.4, 6.8);

    // 3. Foaming Water-Flume Pour cascading cleanly onto the 24-Spoke Spinning Waterwheel & into the millrace cove!
    const millPour = [
      [-46.8, 5.72, 14.8],
      [-46.8, 5.62, 17.5],
      [-46.8, 4.10, 18.2],
      [-46.8, 2.00, 18.5],
      [-46.8, 0.18, 19.0],
      [-46.8, 0.14, 22.8],
    ];
    addRibbon(millPour, 0.95, 2.25);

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

  function buildMistRibbons(gl) {
    const pos = [], uv = [], alpha = [], idx = [];
    let vc = 0;
    const bands = [
      [0, 16, -92, 190, 26, 0.42],
      [-18, 25, -118, 240, 32, 0.44],
      [78, 17, -28, 128, 20, 0.34],
      [-74, 15, -24, 122, 20, 0.34],
      [142, 12, -18, 112, 17, 0.28],
      [2, 5.0, -23, 36, 12.0, 0.50],   // Hero central twin-waterfall plunge mist!
      [60, 4.2, -13, 28, 10.0, 0.44],  // East waterfall plunge pool mist!
      [-132, 15, -64, 152, 22, 0.34],
      [125, 21, -96, 168, 26, 0.36],
    ];
    for (const [cx, y, cz, w, h, a] of bands) {
      const start = vc;
      const hw = w * 0.5, hh = h * 0.5;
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

  function buildBirdMesh(gl) {
    const b = createMeshBuilder();
    b.addEllipsoid(0, 0, 0, 0.28, 0.14, 0.72, BIRD_INK, 6, 3);
    b.addFlatTri([0, 0.05, 0.3], [-2.2, 0.28, -0.35], [0, 0.02, -0.3], BIRD_INK, { sway: 0.95 });
    b.addFlatTri([0, 0.05, 0.3], [0, 0.02, -0.3], [2.2, 0.28, -0.35], BIRD_INK, { sway: 0.95 });
    return b.upload(gl);
  }

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.nature3d = {
    buildFloraAndCards,
    buildWaterfallMesh,
    buildMistRibbons,
    buildBirdMesh,
  };
})(window);
