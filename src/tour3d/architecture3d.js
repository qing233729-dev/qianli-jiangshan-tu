// Overhauled 3D Northern Song gongbi architecture (界画级精细木构):
// Plank-by-plank cedar Long Bridge w/ nail studs, lotus-bud newel posts, knee braces,
// ornate Cross-Roofed Double-Eave Pavilion w/ ceramic tile roofs, exposed rafters, gilded 「千里江山」 plaque,
// lattice-window villages, 24-spoke spinning waterwheel, stilt gallery, docks, dip-net, 5-story pagoda & gongbi figures!
(function (global) {
  'use strict';

  const { hexRGB } = global.QLJS3D.math;
  const { BRIDGE, getBridgeDeckY, getTerrainHeight } = global.QLJS3D.terrain;
  const { createMeshBuilder } = global.QLJS3D.gl;

  // UV rects inside our 512×512 uArchAtlas (with slight bleed margin)
  const UV = {
    WOOD:    [0.01, 0.01, 0.49, 0.49],
    ROOF:    [0.51, 0.01, 0.99, 0.49],
    LATTICE: [0.01, 0.51, 0.49, 0.99],
    STONE:   [0.51, 0.51, 0.99, 0.74],
    THATCH:  [0.51, 0.76, 0.99, 0.99],
  };

  const C = {
    whiteTint: [1.0, 1.0, 1.0],
    deckTint:  [1.04, 0.98, 0.90],
    cedar:     hexRGB('#8b5932'),
    cedarDark: hexRGB('#54341b'),
    pillarRed: hexRGB('#9e3826'),
    railWarm:  hexRGB('#a86335'),
    wall:      hexRGB('#ede3ca'),
    stoneTint: [1.0, 0.98, 0.94],
    roofBlue:  hexRGB('#7aa6b2'),  // multiplies dark corrugated roof texture -> Song cyan-slate!
    roofSlate: hexRGB('#9e9b93'),  // multiplies corrugated roof texture -> warm Song dark grey!
    roofWarm:  hexRGB('#c29c72'),  // warm antique tile tint
    roofDark:  hexRGB('#2b2926'),
    thatchTint:[1.05, 1.0, 0.92],
    gold:      hexRGB('#dfb258'),
    lantern:   hexRGB('#ffd98c'),
    sail:      hexRGB('#f0e7d0'),
    bamboo:    hexRGB('#8c7348'),
  };

  // Authentic curved upturned Song hip-and-gable roof with corrugated ceramic tile / thatch UVs & exposed rafters!
  function addSongRoof(b, cx, yBase, cz, sx, sz, height, tintCol, opts = {}) {
    const {
      eaveLift = 0.25,
      ridgeRatio = 0.56,
      rotY = 0,
      doubleEave = false,
      finial = false,
      thatch = false,
      rafters = true,
    } = opts;
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const xf = (lx, ly, lz) => [
      cx + lx * cos + lz * sin,
      yBase + ly,
      cz - lx * sin + lz * cos,
    ];

    const hx = sx * 0.5, hz = sz * 0.5;
    const rx = hx * ridgeRatio, rz = hz * 0.08;
    const lift = height * eaveLift;
    const segX = 8, segZ = 5;
    const uvBox = thatch ? UV.THATCH : UV.ROOF;

    function buildSlope(signZ) {
      const grid = [];
      for (let j = 0; j <= segZ; j++) {
        const v = j / segZ;
        const row = [];
        for (let i = 0; i <= segX; i++) {
          const u = (i / segX) * 2 - 1;
          const lx = u * rx + (u * hx - u * rx) * Math.pow(v, 0.92);
          const lz = signZ * (rz + (hz - rz) * v);
          const curve = Math.pow(1 - v, 1.55) * height;
          const cornerLift = Math.pow(Math.abs(u), 2.35) * Math.pow(v, 1.85) * lift * 1.48;
          const midLift = Math.pow(v, 2.0) * lift * 0.22;
          row.push(xf(lx, curve + cornerLift + midLift, lz));
        }
        grid.push(row);
      }

      for (let j = 0; j < segZ; j++) {
        const v0 = uvBox[1] + (uvBox[3] - uvBox[1]) * (j / segZ);
        const v1 = uvBox[1] + (uvBox[3] - uvBox[1]) * ((j + 1) / segZ);
        for (let i = 0; i < segX; i++) {
          const u0 = uvBox[0] + (uvBox[2] - uvBox[0]) * (i / segX);
          const u1 = uvBox[0] + (uvBox[2] - uvBox[0]) * ((i + 1) / segX);
          const p0 = grid[j][i], p1 = grid[j][i + 1], p2 = grid[j + 1][i + 1], p3 = grid[j + 1][i];
          const qOpts = { uvRect: [u0, v0, u1, v1], flag: 1 };
          if (signZ > 0) b.addFlatQuad(p3, p2, p1, p0, tintCol, qOpts);
          else b.addFlatQuad(p0, p1, p2, p3, tintCol, qOpts);
        }
      }

      // Solid dark eave soffit & exposed carved cedar rafters (飞椽) under eave edge!
      for (let i = 0; i < segX; i++) {
        const e0 = grid[segZ][i], e1 = grid[segZ][i + 1];
        const u0 = [e0[0], e0[1] - 0.18, e0[2]], u1 = [e1[0], e1[1] - 0.18, e1[2]];
        if (signZ > 0) b.addFlatQuad(u0, u1, e1, e0, C.roofDark);
        else b.addFlatQuad(e1, u1, u0, e0, C.roofDark);
        if (rafters && i > 0) {
          const inner = grid[segZ - 1][i];
          b.addBeam([inner[0], inner[1] - 0.22, inner[2]], [e0[0], e0[1] - 0.12, e0[2]], 0.055, C.cedarDark, 4);
        }
      }
      return grid;
    }

    // End hips share their edges with the curved eaves, including the last
    // upturn. A straight triangle left visible sky through the old roof.
    const front=buildSlope(1), rear=buildSlope(-1);
    b.addFlatQuad(front[0][0],front[0][segX],rear[0][segX],rear[0][0],C.roofDark);
    for(const end of [0,segX]){
      const sign=end ? 1 : -1;
      function at(j,t) {
        const a=front[j][end],q=rear[j][end],w=j/segZ;
        const p=a.map((v,i)=>v+(q[i]-v)*t);
        p[1]-=(1-Math.pow(Math.abs(2*t-1),2.35))*Math.pow(w,1.85)*lift*1.48;
        return p;
      }
      const n=6;
      for(let j=0;j<segZ;j++){
        for(let i=0;i<n;i++) {
          const s=sign>0?1-i/n:i/n, t=s-sign/n;
          const a=at(j,s),q=at(j,t),r=at(j+1,t),p=at(j+1,s);
          const du=(uvBox[2]-uvBox[0])/n, dv=(uvBox[3]-uvBox[1])/segZ;
          b.addFlatQuad(a,q,r,p,tintCol,{flag:1,uvRect:[uvBox[0]+du*i,uvBox[1]+dv*j,
            uvBox[0]+du*(i+1),uvBox[1]+dv*(j+1)]});
          if(j===segZ-1)b.addFlatQuad(p,r,[r[0],r[1]-.18,r[2]],[p[0],p[1]-.18,p[2]],C.roofDark);
        }
        if(sx>8)for(const face of [front,rear])
          b.addBeam(face[j][end],face[j+1][end],.075,C.roofDark,4);
      }
    }

    // Crisp main ridge beam & gilded upturned Chiwen dragon-tail finials (正脊与鸱吻)
    b.addBeam(xf(-rx - 0.22, height + 0.14, 0), xf(rx + 0.22, height + 0.14, 0), 0.16, C.roofDark, 4);
    for (const signX of [-1, 1]) {
      const p = xf(signX * (rx + 0.2), height + 0.36, 0);
      b.addBox(p[0], p[1], p[2], 0.24, 0.46, 0.2, C.gold, rotY);
    }

    if (doubleEave) {
      // Solid timber clerestory collar so lower & upper eaves never reveal sky gaps!
      b.addBox(cx, yBase + height * 0.8, cz, sx * 0.52, height * 0.52, sz * 0.52, C.whiteTint, rotY, { uvRect: UV.LATTICE, flag: 1 });
      addSongRoof(b, cx, yBase + height * 0.96, cz, sx * 0.68, sz * 0.68, height * 0.78, C.roofSlate, {
        eaveLift: eaveLift * 1.15,
        ridgeRatio: 0.46,
        rotY,
        finial,
        thatch,
        rafters: false,
      });
    } else if (finial) {
      b.addTaperedCyl([cx, yBase + height + 0.12, cz], [cx, yBase + height + 1.65, cz], 0.28, 0.05, C.gold, 6);
      b.addEllipsoid(cx, yBase + height + 0.85, cz, 0.3, 0.24, 0.3, C.gold, 6, 4);
    }
  }

  // Carved lotus-bud railing post (宋式望柱莲花头)
  function addCarvedPost(b, x, y, z, h = 1.25) {
    b.addBox(x, y + h * 0.48, z, 0.19, h, 0.19, C.railWarm, 0);
    // Carved lotus-bud cap finial
    b.addBox(x, y + h + 0.04, z, 0.25, 0.08, 0.25, C.cedarDark, 0);
    b.addEllipsoid(x, y + h + 0.18, z, 0.13, 0.16, 0.13, C.railWarm, 6, 4);
  }

  // Ornate ceremonial wooden bridgehead archway (桥头牌坊)
  function addBridgeheadGate(b, x, yDeck, z) {
    const halfSpan = BRIDGE.width * 0.56;
    for (const sz of [-halfSpan, halfSpan]) {
      b.addBox(x, yDeck + 0.24, z + sz, 0.68, 0.52, 0.68, C.stoneTint, 0, { uvRect: UV.STONE, flag: 1 });
      b.addTaperedCyl([x, yDeck + 0.4, z + sz], [x, yDeck + 4.9, z + sz], 0.24, 0.2, C.pillarRed, 8);
      // Decorative diagonal brackets (雀替)
      b.addBeam([x, yDeck + 3.4, z + sz], [x, yDeck + 4.2, z + sz * 0.65], 0.09, C.gold, 4);
    }
    b.addBox(x, yDeck + 4.05, z, 0.36, 0.46, halfSpan * 2 + 1.2, C.cedarDark, 0);
    b.addBox(x, yDeck + 4.55, z, 0.28, 0.28, halfSpan * 2 + 0.8, C.gold, 0);
    addSongRoof(b, x, yDeck + 4.75, z, 2.5, halfSpan * 2 + 2.8, 1.55, C.roofBlue, {
      eaveLift: 0.3,
      ridgeRatio: 0.26,
      rotY: Math.PI * 0.5,
      rafters: false,
    });
  }

  // Hand-painted gongbi Song traveller sprite placed cleanly into the foliage/detail alpha-cutout mesh!
  function addGongbiTraveller(f, x, y, z, tileIdx, scale = 1.0, rotY = 0) {
    const h = 1.78 * scale;
    const w = 1.45 * scale;
    f.addFoliageCardCluster(x, y + h * 0.5, z, w, h, tileIdx, [1, 1, 1], {
      cards: 2,
      tilt: 0.0,
      rotOffset: rotY,
      swayBot: 0,
      swayTop: 0,
      flag: 1.0,
    });
  }

  // Gilded calligraphy plaque 「千里江山」 (Tile 12 of foliageAtlas)
  function addGildedPlaque(f, x, y, z, w, h, rotY = 0) {
    const col = 12 % 4, row = Math.floor(12 / 4);
    const uvRect = [col * 0.25 + 0.01, row * 0.25 + 0.06, (col + 1) * 0.25 - 0.01, (row + 1) * 0.25 - 0.06];
    const hw = w * 0.5, hh = h * 0.5;
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const xf = (lx, ly) => [x + lx * cos, y + ly, z - lx * sin];
    f.addFlatQuad(xf(-hw, -hh), xf(hw, -hh), xf(hw, hh), xf(-hw, hh), [1, 1, 1], {
      uvRect, sway: 0, flag: 1.0, doubleSided: true,
    });
  }

  // =========================================================================
  // THE CENTERPIECE: Plank-by-Plank 72m Long Wooden Trestle Bridge & Cross-Pavilion
  // =========================================================================
  function buildLongBridge(b, f) {
    const { xLeft, xRight, z, width, pavHalfW } = BRIDGE;
    const segs = 48;
    const dx = (xRight - xLeft) / segs;

    // 1. Textured arched cedar plank deck (visible planks & iron nail studs up close!)
    for (let i = 0; i < segs; i++) {
      const x0 = xLeft + i * dx, x1 = x0 + dx;
      const y0 = getBridgeDeckY(x0), y1 = getBridgeDeckY(x1);
      const hw = width * 0.5;

      // Top walkway textured with warm cedar planks + nail studs!
      // Rotate UV 90deg so planks run perpendicular across the walking axis!
      const p0 = [x0, y0, z + hw], p1 = [x1, y1, z + hw], p2 = [x1, y1, z - hw], p3 = [x0, y0, z - hw];
      const n = [0, 1, 0];
      const v0 = b.addVertex(p0, n, C.deckTint, [UV.WOOD[0], UV.WOOD[1]], [0, 1]);
      const v1 = b.addVertex(p1, n, C.deckTint, [UV.WOOD[0], UV.WOOD[3]], [0, 1]);
      const v2 = b.addVertex(p2, n, C.deckTint, [UV.WOOD[2], UV.WOOD[3]], [0, 1]);
      const v3 = b.addVertex(p3, n, C.deckTint, [UV.WOOD[2], UV.WOOD[1]], [0, 1]);
      b.addQuad(v0, v1, v2, v3);

      // Heavy dark-cedar longitudinal stringer beams beneath planks
      b.addFlatQuad([x0, y0 - 0.52, z + hw], [x1, y1 - 0.52, z + hw], [x1, y1, z + hw], [x0, y0, z + hw], C.cedar);
      b.addFlatQuad([x1, y1 - 0.52, z - hw], [x0, y0 - 0.52, z - hw], [x0, y0, z - hw], [x1, y1, z - hw], C.cedar);
      b.addFlatQuad([x0, y0 - 0.52, z - hw], [x1, y1 - 0.52, z - hw], [x1, y1 - 0.52, z + hw], [x0, y0 - 0.52, z + hw], C.cedarDark);

      // Ornate carved railings outside the central pavilion
      const mx = (x0 + x1) * 0.5;
      if (Math.abs(mx) > pavHalfW - 0.15) {
        for (const sz of [-hw + 0.16, hw - 0.16]) {
          // Warm cinnabar-cedar top & bottom rails
          b.addBeam([x0, y0 + 1.08, z + sz], [x1, y1 + 1.08, z + sz], 0.085, C.railWarm, 4);
          b.addBeam([x0, y0 + 0.86, z + sz], [x1, y1 + 0.86, z + sz], 0.055, C.cedarDark, 4);
          b.addBeam([x0, y0 + 0.24, z + sz], [x1, y1 + 0.24, z + sz], 0.055, C.cedarDark, 4);
          // Carved lotus-bud newel post every 2nd segment; slender balusters in between!
          if (i % 2 === 0) addCarvedPost(b, x0, y0, z + sz, 1.18);
          else b.addBox(x0, y0 + 0.55, z + sz, 0.09, 0.65, 0.09, C.cedar, 0);
          b.addBox(mx, (y0 + y1) * 0.5 + 0.55, z + sz, 0.08, 0.62, 0.08, C.cedar, 0);
        }
      }
    }

    // 2. Heavy wooden trestle piers with diagonal knee braces (斜撑) anchored into riverbed
    for (let x = xLeft + 2; x <= xRight - 2; x += 3.6) {
      const yDeck = getBridgeDeckY(x);
      const nearPav = Math.abs(x) < pavHalfW + 0.8;
      const hw = nearPav ? pavHalfW * 0.86 : width * 0.45;
      const r = nearPav ? 0.26 : 0.20;
      for (const sz of [-hw, hw]) {
        b.addTaperedCyl([x, -3.6, z + sz], [x, yDeck - 0.2, z + sz], r * 1.14, r, C.cedarDark, 7);
        // Diagonal longitudinal knee-braces supporting bridge deck (宋桥斜撑!)
        if (!nearPav && Math.abs(x) < xRight - 4) {
          b.addBeam([x, yDeck - 1.85, z + sz], [x + 1.45, yDeck - 0.45, z + sz], 0.09, C.cedar, 4);
          b.addBeam([x, yDeck - 1.85, z + sz], [x - 1.45, yDeck - 0.45, z + sz], 0.09, C.cedar, 4);
        }
      }
      b.addBeam([x, yDeck - 0.72, z - hw - 0.35], [x, yDeck - 0.72, z + hw + 0.35], 0.15, C.cedar, 4);
      if (yDeck > 2.2) {
        b.addBeam([x, 0.95, z - hw], [x, 0.95, z + hw], 0.12, C.cedarDark, 4);
        if (nearPav) {
          b.addBeam([x, 0.95, z - hw], [x, yDeck - 0.75, z + hw], 0.1, C.cedar, 4);
          b.addBeam([x, 0.95, z + hw], [x, yDeck - 0.75, z - hw], 0.1, C.cedar, 4);
        }
      }
    }

    // 3. Bridgehead wooden ceremonial archways
    addBridgeheadGate(b, xLeft + 1.2, getBridgeDeckY(xLeft + 1.2), z);
    addBridgeheadGate(b, xRight - 1.2, getBridgeDeckY(xRight - 1.2), z);

    // 4. Central Cross-Roofed Double-Eave Water Pavilion (桥心十字重檐水亭)
    const py = getBridgeDeckY(0);
    // Textured cedar pavilion platform deck
    b.addBox(0, py - 0.26, z, pavHalfW * 2, 0.56, pavHalfW * 2, C.deckTint, 0, { uvRect: UV.WOOD, topUvRect: UV.WOOD, flag: 1 });
    b.addBox(0, py - 0.58, z, pavHalfW * 2 + 0.4, 0.28, pavHalfW * 2 + 0.4, C.cedarDark, 0);

    // Carved pavilion balustrades on north/south viewing edges (wide open east-west walk passage!)
    for (const sz of [-pavHalfW + 0.25, pavHalfW - 0.25]) {
      b.addBeam([-pavHalfW + 0.25, py + 1.08, z + sz], [pavHalfW - 0.25, py + 1.08, z + sz], 0.09, C.pillarRed, 4);
      b.addBeam([-pavHalfW + 0.25, py + 0.28, z + sz], [pavHalfW - 0.25, py + 0.28, z + sz], 0.06, C.cedarDark, 4);
      for (let rx = -pavHalfW + 0.4; rx <= pavHalfW - 0.3; rx += 1.55) {
        addCarvedPost(b, rx, py, z + sz, 1.16);
      }
    }

    // 8 Vermilion lacquered columns on carved stone bases + Song Dougong brackets
    const colH = 5.6;
    const cols = [-pavHalfW + 1.05, -2.0, 2.0, pavHalfW - 1.05];
    for (const cx of cols) {
      for (const sz of [-pavHalfW + 1.05, pavHalfW - 1.05]) {
        b.addBox(cx, py + 0.18, z + sz, 0.66, 0.36, 0.66, C.stoneTint, 0, { uvRect: UV.STONE, flag: 1 });
        b.addTaperedCyl([cx, py + 0.32, z + sz], [cx, py + colH, z + sz], 0.25, 0.22, C.pillarRed, 8);
        // Song Dougong bracket capital block (斗拱)
        b.addBox(cx, py + colH - 0.12, z + sz, 0.72, 0.32, 0.72, C.gold, 0);
      }
    }
    for (const sz of [-pavHalfW + 1.05, pavHalfW - 1.05]) {
      b.addBeam([-pavHalfW + 0.6, py + colH - 0.42, z + sz], [pavHalfW - 0.6, py + colH - 0.42, z + sz], 0.2, C.cedarDark, 4);
    }
    for (const sx of [-pavHalfW + 1.05, pavHalfW - 1.05]) {
      b.addBeam([sx, py + colH - 0.42, z - pavHalfW + 0.6], [sx, py + colH - 0.42, z + pavHalfW - 0.6], 0.2, C.cedarDark, 4);
    }
    // 4 Warm Glowing Palace Paper Lanterns hanging cleanly beneath beams
    for (const lx of [-2.4, 2.4]) {
      for (const lz of [-2.3, 2.3]) {
        b.addBeam([lx, py + colH - 0.35, z + lz], [lx, py + colH - 1.15, z + lz], 0.03, C.cedarDark, 4);
        b.addEllipsoid(lx, py + colH - 1.45, z + lz, 0.34, 0.42, 0.34, C.lantern, 8, 5, 0.05, 2.0);
        b.addBox(lx, py + colH - 1.05, z + lz, 0.36, 0.08, 0.36, C.pillarRed, 0);
        b.addBox(lx, py + colH - 1.88, z + lz, 0.28, 0.08, 0.28, C.pillarRed, 0);
      }
    }

    // Ornate Double-Eave Cross Roof with corrugated tiles, exposed rafters, lattice clerestory & gilded 「千里江山」 plaques!
    addSongRoof(b, 0, py + colH - 0.15, z, pavHalfW * 2 + 4.2, pavHalfW * 2 + 3.4, 2.95, C.roofBlue, {
      eaveLift: 0.28,
      ridgeRatio: 0.56,
      rafters: true,
    });
    // Lattice clerestory drum between lower and upper roofs
    b.addBox(0, py + colH + 1.80, z, pavHalfW * 1.1, 1.85, pavHalfW * 1.1, C.whiteTint, 0, { uvRect: UV.LATTICE, flag: 1 });
    // Upper gilded 「千里江山」 plaque facing South Bay + unobstructed LOWER entrance plaques facing West & East Walkways!
    // Backing dark wooden boards prevent reverse-text bleed-through from behind!
    b.addBox(0, py + colH + 1.88, z + pavHalfW * 0.57 - 0.08, 3.3, 1.52, 0.12, C.cedarDark, 0);
    addGildedPlaque(f, 0, py + colH + 1.88, z + pavHalfW * 0.57 + 0.02, 3.2, 1.45, 0);
    b.addBox(-pavHalfW + 0.98, py + colH - 0.72, z, 0.12, 1.24, 2.7, C.cedarDark, 0);
    addGildedPlaque(f, -pavHalfW + 0.88, py + colH - 0.72, z, 2.6, 1.18, -Math.PI * 0.5);
    b.addBox(pavHalfW - 0.98, py + colH - 0.72, z, 0.12, 1.24, 2.7, C.cedarDark, 0);
    addGildedPlaque(f, pavHalfW - 0.88, py + colH - 0.72, z, 2.6, 1.18, Math.PI * 0.5);
    addSongRoof(b, 0, py + colH + 2.42, z, pavHalfW * 1.44, pavHalfW * 1.82, 3.15, C.roofSlate, {
      eaveLift: 0.3,
      ridgeRatio: 0.42,
      rotY: Math.PI * 0.5,
      finial: true,
      rafters: true,
    });

    // 5. Refined Gongbi Song Travellers (kept neatly along outer edge of deck so walking lane stays wide open!)
    addGongbiTraveller(f, -2.5, py, z + 3.4, 8, 1.0, 0.2);
    addGongbiTraveller(f, 2.2, py, z - 3.3, 11, 1.0, -0.4);
    addGongbiTraveller(f, -15.5, getBridgeDeckY(-15.5), z + 1.25, 9, 0.98, 0.3);
    addGongbiTraveller(f, 13.5, getBridgeDeckY(13.5), z - 1.2, 10, 0.98, -0.2);
    addGongbiTraveller(f, 24.5, getBridgeDeckY(24.5), z + 1.2, 8, 0.98, 0.4);
  }

  // Detailed Song Cottage with textured lattice screen walls, cut-stone plinth & tiled/thatched roof w/ rafters
  function addCottage(b, x, z, sx, sz, h, rotY, roofStyle) {
    const gy = getTerrainHeight(x, z);
    b.addBox(x, gy - 0.35, z, sx + 1.2, 1.9, sz + 1.2, C.stoneTint, rotY, { uvRect: UV.STONE, topUvRect: UV.STONE, flag: 1 });
    // Textured Song wooden lattice walls + white plaster skirt (glows warmly through panes at night automatically!)
    b.addBox(x, gy + h * 0.5 + 0.48, z, sx, h, sz, C.whiteTint, rotY, { uvRect: UV.LATTICE, topUvRect: UV.WOOD, flag: 1 });
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    for (const cx of [-sx * 0.5, sx * 0.5]) {
      for (const cz of [-sz * 0.5, sz * 0.5]) {
        const px = x + cx * cos + cz * sin, pz = z - cx * sin + cz * cos;
        b.addBox(px, gy + h * 0.5 + 0.48, pz, 0.24, h + 0.12, 0.24, C.cedarDark, rotY);
      }
    }
    const isThatch = roofStyle === 'thatch';
    const rTint = isThatch ? C.thatchTint : roofStyle === 'blue' ? C.roofBlue : C.roofWarm;
    addSongRoof(b, x, gy + h + 0.42, z, sx + 2.2, sz + 2.2, isThatch ? 2.15 : 2.35, rTint, {
      eaveLift: isThatch ? 0.08 : 0.26,
      rotY,
      thatch: isThatch,
      rafters: !isThatch,
    });
  }

  function buildVillages(b, f) {
    // Right bridgehead village
    addCottage(b, 44.5, 5.8, 5.8, 4.0, 3.0, 0.12, 'tile');
    addCottage(b, 51.8, 5.6, 4.8, 3.6, 2.7, -0.18, 'blue');
    addCottage(b, 49.0, 12.0, 5.0, 3.6, 2.6, 0.05, 'thatch');
    const rgy = getTerrainHeight(47, 14.5);
    b.addBox(47, rgy + 0.72, 14.5, 12.0, 1.45, 0.44, C.stoneTint, 0.04, { uvRect: UV.STONE, flag: 1 });
    b.addBox(47, rgy + 1.52, 14.5, 12.4, 0.28, 0.72, C.roofSlate, 0.04, { uvRect: UV.ROOF, flag: 1 });
    for (const px of [-5.8, -2.0, 2.0, 5.8]) b.addBox(47 + px, rgy + 0.75, 14.5, 0.26, 1.55, 0.54, C.cedarDark, 0.04);
    addGongbiTraveller(f, 41.5, getTerrainHeight(41.5, 11.2), 11.2, 8, 1.0, 0.5);

    // Left bridgehead watermill village (with wooden millhouse, flume trough & 24-spoke waterwheel!)
    addCottage(b, -43.5, 5.8, 6.4, 4.2, 3.1, -0.1, 'blue');
    addCottage(b, -53.2, 8.2, 5.2, 3.6, 2.7, 0.16, 'thatch');
    addCottage(b, -46.8, 13.0, 5.4, 3.8, 2.8, -0.04, 'tile');
    // Timber water-flume aqueduct & heavy axle trestle feeding the 24-spoke spinning waterwheel at (-46.8, 2.05, 17.6)!
    b.addBox(-46.8, 5.58, 15.4, 1.15, 0.36, 4.4, C.cedar, 0, { uvRect: UV.WOOD, flag: 1 });
    b.addBox(-47.4, 5.80, 15.4, 0.14, 0.44, 4.4, C.cedarDark, 0);
    b.addBox(-46.2, 5.80, 15.4, 0.14, 0.44, 4.4, C.cedarDark, 0);
    for (const fz of [13.8, 16.4]) {
      b.addTaperedCyl([-47.4, -1.5, fz], [-47.4, 5.6, fz], 0.16, 0.13, C.cedarDark, 5);
      b.addTaperedCyl([-46.2, -1.5, fz], [-46.2, 5.6, fz], 0.16, 0.13, C.cedarDark, 5);
    }
    // Sturdy timber axle pilings flanking the waterwheel over the water
    for (const az of [16.8, 18.4]) {
      b.addTaperedCyl([-46.8, -2.5, az], [-46.8, 2.4, az], 0.22, 0.18, C.cedarDark, 6);
    }
    // Hanging warm lantern on millhouse porch facing the waterwheel
    b.addEllipsoid(-44.6, 5.2, 15.2, 0.26, 0.34, 0.26, C.lantern, 6, 4, 0.04, 2.0);
    addGongbiTraveller(f, -40.5, getTerrainHeight(-40.5, 11.0), 11.0, 11, 1.0, 0.2);
    addGongbiTraveller(f, -51.0, getTerrainHeight(-51.0, 15.8), 15.8, 9, 0.98, 0.35);

    // Opening eastern fishing village (渔村沙汀)
    addCottage(b, 128, 9.0, 5.8, 3.9, 2.9, 0.1, 'thatch');
    addCottage(b, 136.5, 8.2, 5.0, 3.5, 2.6, -0.14, 'thatch');
    addCottage(b, 133.5, 14.8, 4.8, 3.4, 2.5, 0.08, 'tile');
    addCottage(b, 151.5, 9.6, 5.2, 3.6, 2.7, -0.1, 'thatch');
    addCottage(b, 158.5, 12.2, 4.6, 3.3, 2.5, 0.22, 'blue');
    for (let fx = 123; fx <= 142; fx += 1.35) {
      const fz = 17.0 + Math.sin(fx * 0.2) * 0.75;
      const fy = getTerrainHeight(fx, fz);
      b.addBox(fx, fy + 0.58, fz, 0.14, 1.3, 0.14, C.bamboo, 0);
    }
    b.addBeam([123, getTerrainHeight(123, 17.0) + 0.85, 17.0], [142, getTerrainHeight(142, 17.0) + 0.85, 17.0], 0.07, C.bamboo, 4);
    addGongbiTraveller(f, 140, Math.max(0.5, getTerrainHeight(140, 18.0)), 18.0, 8, 1.0, 0.1);
  }

  // Museum-grade 24-Spoke Spinning Wooden Waterwheel (24辐大水车!)
  function buildWaterwheelMesh(gl) {
    const b = createMeshBuilder();
    const rOuter = 3.2, rInner = 2.65, w = 0.85;
    const segs = 24;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      for (const sz of [-w * 0.5, w * 0.5]) {
        b.addBeam([Math.cos(a0) * rOuter, Math.sin(a0) * rOuter, sz], [Math.cos(a1) * rOuter, Math.sin(a1) * rOuter, sz], 0.1, C.cedarDark, 4);
        b.addBeam([Math.cos(a0) * rInner, Math.sin(a0) * rInner, sz], [Math.cos(a1) * rInner, Math.sin(a1) * rInner, sz], 0.08, C.cedar, 4);
      }
      // Radial wooden spoke
      b.addBeam([0, 0, -w * 0.22], [Math.cos(a0) * rOuter, Math.sin(a0) * rOuter, -w * 0.42], 0.065, C.cedar, 4);
      b.addBeam([0, 0, w * 0.22], [Math.cos(a0) * rOuter, Math.sin(a0) * rOuter, w * 0.42], 0.065, C.cedar, 4);
      // Angled wooden paddle slat
      const cx = Math.cos(a0) * (rOuter + 0.14), cy = Math.sin(a0) * (rOuter + 0.14);
      b.addBox(cx, cy, 0, 0.42, 0.1, w + 0.22, C.deckTint, 0, { uvRect: UV.WOOD, flag: 1 });
    }
    b.addTaperedCyl([0, 0, -w * 0.9], [0, 0, w * 0.9], 0.28, 0.28, C.cedarDark, 8);
    return b.upload(gl);
  }

  // Overhanging Waterside Stilt Gallery & Veranda (临水长廊水榭)
  function buildWatersideGallery(b, f) {
    const x0 = 56, z0 = 18.5, deckY = 2.7;
    for (const dx of [-5, -2.5, 0, 2.5, 5, 8.2]) {
      for (const dz of [-1.9, 1.9]) {
        b.addTaperedCyl([x0 + dx, -3.2, z0 + dz], [x0 + dx, deckY, z0 + dz], 0.19, 0.16, C.cedarDark, 6);
      }
      b.addBeam([x0 + dx, deckY - 1.4, z0 - 1.8], [x0 + dx, deckY - 0.3, z0 + 1.8], 0.08, C.cedar, 4);
    }
    b.addBox(x0 + 1.6, deckY - 0.18, z0, 15.6, 0.4, 5.0, C.deckTint, 0, { uvRect: UV.WOOD, topUvRect: UV.WOOD, flag: 1 });
    for (const dx of [-4.8, -2.0, 0.8]) {
      for (const dz of [-1.8, 1.8]) {
        b.addTaperedCyl([x0 + dx, deckY, z0 + dz], [x0 + dx, deckY + 3.6, z0 + dz], 0.15, 0.13, C.pillarRed, 6);
      }
    }
    addSongRoof(b, x0 - 2.0, deckY + 3.5, z0, 8.6, 5.6, 1.95, C.roofWarm, { eaveLift: 0.24, rafters: true });
    // Overhanging 2-story lattice waterside pavilion
    b.addBox(x0 + 6.4, deckY + 2.0, z0, 4.6, 4.0, 4.6, C.whiteTint, 0, { uvRect: UV.LATTICE, flag: 1 });
    for (const dx of [4.2, 8.6]) {
      for (const dz of [-2.2, 2.2]) {
        b.addTaperedCyl([x0 + dx, deckY, z0 + dz], [x0 + dx, deckY + 4.4, z0 + dz], 0.17, 0.15, C.pillarRed, 6);
      }
    }
    addSongRoof(b, x0 + 6.4, deckY + 4.35, z0, 7.2, 7.2, 2.65, C.roofBlue, { eaveLift: 0.28, doubleEave: true, finial: true });
    addGongbiTraveller(f, x0 - 1.2, deckY, z0 + 0.9, 9, 0.96, 0.2);
  }

  function buildDock(b, f, x, z, len, dirX, dirZ) {
    const y = 1.12;
    const n = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / n, uz = dirZ / n;
    const rotY = Math.atan2(-uz, ux);
    for (let i = 0; i <= 5; i++) {
      const dist = len * (i / 5);
      const px = x + ux * dist, pz = z + uz * dist;
      for (const side of [-1.25, 1.25]) {
        b.addTaperedCyl([px - uz * side, -2.6, pz + ux * side], [px - uz * side, y + 0.35, pz + ux * side], 0.14, 0.12, C.cedarDark, 5);
      }
    }
    b.addBox(x + ux * len * 0.5, y - 0.1, z + uz * len * 0.5, len, 0.25, 3.0, C.deckTint, rotY, { uvRect: UV.WOOD, topUvRect: UV.WOOD, flag: 1 });
    addGongbiTraveller(f, x + ux * len * 0.78, y + 0.03, z + uz * len * 0.78, 10, 0.95, rotY);
  }

  function buildDipNet(b, f, x, z) {
    const gy = Math.max(0.6, getTerrainHeight(x, z));
    for (const dx of [-1.8, 0.2]) {
      for (const dz of [-1.0, 1.0]) {
        b.addTaperedCyl([x + dx, gy, z + dz], [x + dx, gy + 2.5, z + dz], 0.11, 0.09, C.cedarDark, 5);
      }
    }
    addSongRoof(b, x - 0.8, gy + 2.45, z, 3.4, 3.2, 1.3, C.thatchTint, { eaveLift: 0.08, thatch: true, rafters: false });
    addGongbiTraveller(f, x - 0.8, gy, z + 0.2, 8, 0.95, 0.3);
    b.addBeam([x - 0.9, gy + 0.8, z + 0.5], [x + 0.2, gy + 4.6, z + 7.2], 0.11, C.bamboo, 5);
    b.addBeam([x - 1.2, gy, z + 2.5], [x - 0.2, gy + 2.7, z + 2.9], 0.1, C.cedarDark, 5);
    b.addBeam([x + 0.8, gy, z + 2.5], [x - 0.2, gy + 2.7, z + 2.9], 0.1, C.cedarDark, 5);
    const hubP = [x + 0.2, 2.0, z + 7.2];
    b.addBeam([x + 0.2, gy + 4.6, z + 7.2], hubP, 0.04, C.cedarDark, 4);
    for (const [cx, cz] of [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]]) {
      b.addBeam(hubP, [x + 0.2 + cx, 0.25, z + 7.2 + cz], 0.06, C.bamboo, 4);
    }
    b.addFlatQuad([x - 2.1, 0.35, z + 4.9], [x + 2.5, 0.35, z + 4.9], [x + 2.5, 0.35, z + 9.5], [x - 2.1, 0.35, z + 9.5], hexRGB('#4e5b52'), { sway: 0.1 });
  }

  // Tiered 5-Story Song Pagoda with textured corrugated roofs, vermilion pillars & glowing arched windows
  function addPagoda(b, x, y, z, stories = 5, scale = 1.0) {
    b.addBox(x, y + 0.85 * scale, z, 6.2 * scale, 2.6 * scale, 6.2 * scale, C.stoneTint, 0, { uvRect: UV.STONE, flag: 1 });
    let cy = y + 2.1 * scale;
    for (let s = 0; s < stories; s++) {
      const f = 1 - s * 0.12;
      const bw = 4.4 * f * scale;
      const bh = (2.7 - s * 0.15) * scale;
      b.addBox(x, cy + bh * 0.5, z, bw, bh, bw, C.whiteTint, 0, { uvRect: UV.LATTICE, flag: 1 });
      for (const sx of [-bw * 0.5, bw * 0.5]) {
        for (const sz of [-bw * 0.5, bw * 0.5]) {
          b.addBox(x + sx, cy + bh * 0.5, z + sz, 0.26 * scale, bh + 0.1, 0.26 * scale, C.pillarRed, 0);
        }
      }
      addSongRoof(b, x, cy + bh - 0.1, z, bw * 1.76, bw * 1.76, 1.5 * f * scale, C.roofBlue, {
        eaveLift: 0.32,
        ridgeRatio: 0.3,
        rafters: false,
      });
      cy += bh + 0.98 * f * scale;
    }
    b.addTaperedCyl([x, cy, z], [x, cy + 3.6 * scale, z], 0.22 * scale, 0.04 * scale, C.gold, 6);
    b.addEllipsoid(x, cy + 1.6 * scale, z, 0.3 * scale, 0.25 * scale, 0.3 * scale, C.gold, 6, 4);
  }

  function buildTemplesAndPavilions(b) {
    // 1. Main Peak Hillside Monastery & 5-Story Pagoda (x=94, z=-34)
    const ty = getTerrainHeight(94, -34);
    b.addBox(94, ty - 2.6, -34, 19.5, 7.4, 12.2, C.stoneTint, -0.14, { uvRect: UV.STONE, topUvRect: UV.STONE, flag: 1 });
    for (const dx of [-6.0, 6.0]) {
      b.addBox(94 + dx, ty + 2.3, -34, 4.4, 3.0, 4.0, C.whiteTint, -0.14, { uvRect: UV.LATTICE, flag: 1 });
      addSongRoof(b, 94 + dx, ty + 3.75, -34, 6.5, 5.9, 2.2, C.roofBlue, { eaveLift: 0.26, rotY: -0.14, rafters: false });
    }
    b.addBox(94, ty + 2.9, -34, 6.6, 4.0, 5.0, C.whiteTint, -0.14, { uvRect: UV.LATTICE, flag: 1 });
    for (const dx of [-3.2, -1.0, 1.0, 3.2]) {
      b.addTaperedCyl([94 + dx, ty + 0.95, -31.4], [94 + dx, ty + 4.9, -31.4], 0.19, 0.17, C.pillarRed, 6);
    }
    addSongRoof(b, 94, ty + 4.8, -34, 11.2, 8.6, 3.2, C.roofBlue, { eaveLift: 0.28, doubleEave: true, finial: true, rotY: -0.14 });
    addPagoda(b, 102.0, ty + 0.6, -35.8, 5, 0.98);

    // 2. Left Layered Massif Hillside Pavilion (半山飞阁 · x=-68, z=-26)
    const ly = getTerrainHeight(-68, -26);
    b.addBox(-68, ly - 2.8, -26, 8.6, 7.6, 8.6, C.stoneTint, 0.2, { uvRect: UV.STONE, flag: 1 });
    b.addBox(-68, ly + 2.6, -26, 4.2, 3.2, 4.2, C.whiteTint, 0.2, { uvRect: UV.LATTICE, flag: 1 });
    for (const dx of [-2.7, 2.7]) {
      for (const dz of [-2.7, 2.7]) {
        b.addTaperedCyl([-68 + dx, ly + 0.9, -26 + dz], [-68 + dx, ly + 4.8, -26 + dz], 0.21, 0.19, C.pillarRed, 6);
      }
    }
    addSongRoof(b, -68, ly + 4.7, -26, 9.4, 9.4, 3.3, C.roofBlue, { eaveLift: 0.3, doubleEave: true, finial: true, rotY: 0.2 });

    // 3. Far-West Headland Pavilion (x=-156, z=26)
    const wy = getTerrainHeight(-156, 26);
    b.addBox(-156, wy - 1.0, 26, 7.2, 4.0, 7.2, C.stoneTint, 0.35, { uvRect: UV.STONE, flag: 1 });
    for (const dx of [-2.3, 2.3]) {
      for (const dz of [-2.3, 2.3]) {
        b.addTaperedCyl([-156 + dx, wy + 0.8, 26 + dz], [-156 + dx, wy + 4.4, 26 + dz], 0.19, 0.17, C.pillarRed, 6);
      }
    }
    addSongRoof(b, -156, wy + 4.3, 26, 8.0, 8.0, 2.8, C.roofBlue, { eaveLift: 0.28, finial: true, rotY: 0.35 });
  }

  function addArchedFootbridge(b, p0, p1, archH = 2.6, width = 2.2) {
    const segs = 14;
    const hw = width * 0.5;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs;
      const x0 = p0[0] + (p1[0] - p0[0]) * t0, z0 = p0[2] + (p1[2] - p0[2]) * t0;
      const y0 = p0[1] + (p1[1] - p0[1]) * t0 + Math.sin(t0 * Math.PI) * archH;
      const x1 = p0[0] + (p1[0] - p0[0]) * t1, z1 = p0[2] + (p1[2] - p0[2]) * t1;
      const y1 = p0[1] + (p1[1] - p0[1]) * t1 + Math.sin(t1 * Math.PI) * archH;
      b.addFlatQuad([x0, y0, z0 + hw], [x1, y1, z1 + hw], [x1, y1, z1 - hw], [x0, y0, z0 - hw], C.deckTint, { uvRect: UV.WOOD, flag: 1 });
      b.addBeam([x0, y0 - 0.18, z0 + hw], [x1, y1 - 0.18, z1 + hw], 0.12, C.cedarDark, 4);
      b.addBeam([x0, y0 - 0.18, z0 - hw], [x1, y1 - 0.18, z1 - hw], 0.12, C.cedarDark, 4);
      b.addBeam([x0, y0 + 0.8, z0 + hw], [x1, y1 + 0.8, z1 + hw], 0.065, C.railWarm, 4);
      b.addBeam([x0, y0 + 0.8, z0 - hw], [x1, y1 + 0.8, z1 - hw], 0.065, C.railWarm, 4);
      if (i % 2 === 0) {
        addCarvedPost(b, x0, y0, z0 + hw, 0.88);
        addCarvedPost(b, x0, y0, z0 - hw, 0.88);
      }
    }
  }

  function buildBoatMesh(gl, type = 'awning') {
    const b = createMeshBuilder();
    // A shallow crescent hull with slim gunwales, exposed ribs and a
    // ribbed bamboo awning. The two open ends remain visible from the bank.
    const station=(t,side,top)=>{
      const w=.82*(1-.94*Math.pow(Math.abs(t),3));
      return [3.58*t,.49*Math.pow(Math.abs(t),4)+(top?.53:-.12),side*w*(top?1:.64)];
    };
    for(let i=0;i<16;i++){
      const u=i/8-1,v=u+.125;
      const l=station(u,1,true),r=station(v,1,true),a=station(u,-1,true),c=station(v,-1,true);
      b.addFlatQuad(l,r,c,a,C.deckTint,{uvRect:UV.WOOD,flag:1});
      for(const side of [1,-1]){
        const p=station(u,side,true),q=station(v,side,true);
        b.addFlatQuad(p,q,station(v,side,false),station(u,side,false),C.cedar);
        b.addBeam(p,q,.055,C.cedarDark,4);
      }
      if(i%2===1)b.addBeam(l,a,.038,C.cedarDark,4);
    }
    if(type==='awning'){
      function hoop(x,j){
        const a=j*Math.PI/10;
        return [x,.5+Math.sin(a)*1.22,Math.cos(a)*.79];
      }
      for(let j=0;j<10;j++){
        b.addFlatQuad(hoop(-1.27,j),hoop(-1.27,j+1),hoop(1.6,j+1),hoop(1.6,j),C.bamboo,
          {uvRect:UV.THATCH,flag:1});
        for(const x of [-1.27,-.42,.69,1.6]) b.addBeam(hoop(x,j),hoop(x,j+1),.033,C.cedarDark,4);
      }
      // Refined Song bamboo-hatted boatman silhouette
      b.addTaperedCyl([-1.95, 0.48, 0], [-1.95, 1.58, 0], 0.24, 0.14, hexRGB('#ece2ca'), 7);
      b.addEllipsoid(-1.95, 1.72, 0, 0.13, 0.14, 0.13, hexRGB('#e2c79d'), 6, 4);
      b.addTaperedCyl([-1.95, 1.76, 0], [-1.95, 1.98, 0], 0.38, 0.04, C.bamboo, 8);
      b.addBeam([-1.8, 1.08, 0.2], [-3.4, -0.35, 0.9], 0.045, C.cedarDark, 4);
    } else if (type === 'sail') {
      b.addTaperedCyl([0.2, 0.4, 0], [0.2, 7.2, 0], 0.12, 0.06, C.cedarDark, 5);
      for (let i = 0; i < 4; i++) {
        const y0 = 1.65 + i * 1.2, y1 = y0 + 1.2;
        const bow0 = Math.sin((i / 4) * Math.PI) * 0.48;
        const bow1 = Math.sin(((i + 1) / 4) * Math.PI) * 0.48;
        b.addFlatQuad([0.25, y0, -1.75], [0.25 + bow0, y0, 1.75], [0.25 + bow1, y1, 1.6], [0.25, y1, -1.6], C.sail, { sway: 0.3, doubleSided: true });
        b.addBeam([0.25, y0, -1.76], [0.25 + bow0, y0, 1.76], 0.045, C.cedarDark, 4);
      }
    } else {
      b.addTaperedCyl([0.1, 0.4, 0], [0.1, 1.45, 0], 0.24, 0.16, hexRGB('#ece2ca'), 6);
      b.addEllipsoid(0.1, 1.62, 0, 0.16, 0.18, 0.16, C.roofDark, 6, 4);
      b.addBeam([0.25, 1.05, 0.2], [2.9, 1.95, 1.2], 0.032, C.bamboo, 4);
    }
    return b.upload(gl);
  }

  function buildAllArchitecture(gl, foliageBuilder, record) {
    const b = createMeshBuilder();
    buildLongBridge(b, foliageBuilder);
    buildVillages(b, foliageBuilder);
    buildWatersideGallery(b, foliageBuilder);
    buildDock(b, foliageBuilder, -41.0, 21.8, 8.2, -0.35, 0.94);
    buildDock(b, foliageBuilder, 141, 22.8, 8.8, 0.15, 0.98);
    buildDipNet(b, foliageBuilder, 162, 20.8);
    buildTemplesAndPavilions(b);
    addArchedFootbridge(b, [-60, 2.2, 22], [-53, 2.7, 13], 2.5, 2.2);
    addArchedFootbridge(b, [54.5, 2.0, 4.8], [64.2, 2.0, 5.2], 2.2, 2.1);

    return {
      staticMesh: b.upload(gl, record),
      waterwheelMesh: buildWaterwheelMesh(gl),
      waterwheelPos: [-46.8, 2.05, 17.6],
      boatMeshes: {
        awning: buildBoatMesh(gl, 'awning'),
        sail: buildBoatMesh(gl, 'sail'),
        fishing: buildBoatMesh(gl, 'fishing'),
      },
    };
  }

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.arch3d = { buildAllArchitecture };
})(window);
