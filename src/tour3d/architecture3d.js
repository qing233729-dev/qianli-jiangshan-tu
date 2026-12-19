// 3D Northern Song gongbi architecture builders:
// Long Bridge & Cross-Pavilion, archways, villages, waterwheel, stilt gallery, docks,
// bamboo dip-net, 5-story pagoda & temple, arched footbridges, boats & tiny figures
(function (global) {
  'use strict';

  const { hexRGB, createRNG } = global.QLJS3D.math;
  const { BRIDGE, getBridgeDeckY, getTerrainHeight } = global.QLJS3D.terrain;
  const { createMeshBuilder } = global.QLJS3D.gl;

  const C = {
    deck: hexRGB('#d4b882'),
    timber: hexRGB('#6c4b2b'),
    timberDark: hexRGB('#422c19'),
    pillarRed: hexRGB('#9e3c2b'),
    wall: hexRGB('#e7dcc0'),
    wallShadow: hexRGB('#cbbba0'),
    stone: hexRGB('#8f7854'),
    stoneLight: hexRGB('#baa278'),
    roof: hexRGB('#4d4b44'),
    roofDark: hexRGB('#312f2a'),
    roofBlue: hexRGB('#334c54'),
    thatch: hexRGB('#9d814f'),
    gold: hexRGB('#c89c52'),
    lantern: hexRGB('#f4d28b'),
    white: hexRGB('#efe6cf'),
    robeJade: hexRGB('#5f877f'),
    robeOchre: hexRGB('#b57548'),
    robeInk: hexRGB('#2a241b'),
    sail: hexRGB('#ebe2cb'),
    bamboo: hexRGB('#8a7248'),
  };

  // Authentic curved upturned Song hip-and-gable roof (宋式飞檐歇山顶)
  function addSongRoof(b, cx, yBase, cz, sx, sz, height, color, opts = {}) {
    const {
      eaveLift = 0.24,
      ridgeRatio = 0.56,
      rotY = 0,
      doubleEave = false,
      finial = false,
    } = opts;
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const xf = (lx, ly, lz) => [
      cx + lx * cos + lz * sin,
      yBase + ly,
      cz - lx * sin + lz * cos,
    ];

    const hx = sx * 0.5;
    const hz = sz * 0.5;
    const rx = hx * ridgeRatio;
    const rz = hz * 0.08;
    const lift = height * eaveLift;

    const segX = 6;
    const segZ = 4;

    // 4 curved roof slopes built from parametric concave curve
    function buildSlope(signZ) {
      const grid = [];
      for (let j = 0; j <= segZ; j++) {
        const v = j / segZ; // 0 = ridge, 1 = eave
        const row = [];
        for (let i = 0; i <= segX; i++) {
          const u = (i / segX) * 2 - 1; // -1..1
          const xAtRidge = u * rx;
          const xAtEave = u * hx;
          const lx = xAtRidge + (xAtEave - xAtRidge) * Math.pow(v, 0.92);
          const lz = signZ * (rz + (hz - rz) * v);
          // Concave sweeping Song curve + corner eave upturn (反宇飞檐)
          const curve = Math.pow(1 - v, 1.55) * height;
          const cornerLift = Math.pow(Math.abs(u), 2.3) * Math.pow(v, 1.8) * lift * 1.45;
          const midLift = Math.pow(v, 2.0) * lift * 0.22;
          row.push(xf(lx, curve + cornerLift + midLift, lz));
        }
        grid.push(row);
      }
      for (let j = 0; j < segZ; j++) {
        for (let i = 0; i < segX; i++) {
          const p0 = grid[j][i];
          const p1 = grid[j][i + 1];
          const p2 = grid[j + 1][i + 1];
          const p3 = grid[j + 1][i];
          if (signZ > 0) b.addFlatQuad(p3, p2, p1, p0, color);
          else b.addFlatQuad(p0, p1, p2, p3, color);
        }
      }
      // Subtle underside eave rim shadow
      for (let i = 0; i < segX; i++) {
        const e0 = grid[segZ][i];
        const e1 = grid[segZ][i + 1];
        const u0 = [e0[0], e0[1] - 0.14, e0[2]];
        const u1 = [e1[0], e1[1] - 0.14, e1[2]];
        if (signZ > 0) b.addFlatQuad(u0, u1, e1, e0, C.roofDark);
        else b.addFlatQuad(e1, u1, u0, e0, C.roofDark);
      }
    }

    buildSlope(1);
    buildSlope(-1);

    // End hip triangles closing left & right gables
    for (const signX of [-1, 1]) {
      const topP = xf(signX * rx, height, 0);
      const eF = xf(signX * hx, lift * 1.65, hz);
      const eB = xf(signX * hx, lift * 1.65, -hz);
      const eM = xf(signX * hx, lift * 0.45, 0);
      if (signX > 0) {
        b.addFlatTri(topP, eM, eF, color);
        b.addFlatTri(topP, eB, eM, color);
      } else {
        b.addFlatTri(topP, eF, eM, color);
        b.addFlatTri(topP, eM, eB, color);
      }
    }

    // Crisp main ridge beam (正脊)
    b.addBeam(xf(-rx - 0.18, height + 0.12, 0), xf(rx + 0.18, height + 0.12, 0), 0.14, C.roofDark, 4);
    // Upturned Chiwen ridge horns (鸱吻)
    b.addBox(xf(-rx - 0.18, height + 0.34, 0)[0], yBase + height + 0.34, xf(-rx - 0.18, height + 0.34, 0)[2], 0.22, 0.42, 0.18, C.gold, rotY);
    b.addBox(xf(rx + 0.18, height + 0.34, 0)[0], yBase + height + 0.34, xf(rx + 0.18, height + 0.34, 0)[2], 0.22, 0.42, 0.18, C.gold, rotY);

    if (doubleEave) {
      addSongRoof(b, cx, yBase + height * 0.85, cz, sx * 0.66, sz * 0.66, height * 0.78, C.roof, {
        eaveLift: eaveLift * 1.15,
        ridgeRatio: 0.46,
        rotY,
        finial,
      });
    } else if (finial) {
      b.addTaperedCyl([cx, yBase + height + 0.1, cz], [cx, yBase + height + 1.45, cz], 0.26, 0.05, C.gold, 6);
      b.addEllipsoid(cx, yBase + height + 0.75, cz, 0.26, 0.22, 0.26, C.gold, 6, 4);
    }
  }

  // Tiny robed Song scholar / traveller (点景人物)
  function addFigure(b, x, y, z, scale = 1, robeCol = C.white, prop = null, rotY = 0) {
    const h = 1.65 * scale;
    b.addTaperedCyl([x, y, z], [x, y + h * 0.78, z], 0.26 * scale, 0.16 * scale, robeCol, 6);
    b.addEllipsoid(x, y + h * 0.9, z, 0.16 * scale, 0.18 * scale, 0.16 * scale, C.robeInk, 6, 4);
    // Tiny scholar hat brim
    b.addBox(x, y + h * 1.02, z, 0.42 * scale, 0.05 * scale, 0.42 * scale, C.robeInk, rotY);

    if (prop === 'parasol') {
      const cos = Math.cos(rotY), sin = Math.sin(rotY);
      const px = x + 0.25 * scale * cos;
      const pz = z - 0.25 * scale * sin;
      b.addBeam([px, y + h * 0.45, pz], [px, y + h * 1.38, pz], 0.03 * scale, C.timberDark, 4);
      b.addEllipsoid(px, y + h * 1.36, pz, 0.65 * scale, 0.2 * scale, 0.65 * scale, C.gold, 8, 4, 0, 0, true);
    } else if (prop === 'staff') {
      b.addBeam([x + 0.28 * scale, y, z], [x + 0.22 * scale, y + h * 0.92, z], 0.03 * scale, C.timberDark, 4);
    } else if (prop === 'pole') {
      b.addBeam([x - 0.72 * scale, y + h * 0.62, z], [x + 0.72 * scale, y + h * 0.62, z], 0.04 * scale, C.timberDark, 4);
      b.addBox(x - 0.72 * scale, y + h * 0.36, z, 0.26 * scale, 0.26 * scale, 0.26 * scale, C.bamboo, rotY);
      b.addBox(x + 0.72 * scale, y + h * 0.36, z, 0.26 * scale, 0.26 * scale, 0.26 * scale, C.bamboo, rotY);
    }
  }

  // Ceremonial vermilion wooden bridgehead archway (桥头木坊)
  function addBridgeheadGate(b, x, yDeck, z) {
    const halfSpan = BRIDGE.width * 0.52;
    for (const sz of [-halfSpan, halfSpan]) {
      b.addTaperedCyl([x, yDeck - 0.2, z + sz], [x, yDeck + 4.4, z + sz], 0.22, 0.18, C.pillarRed, 6);
    }
    b.addBox(x, yDeck + 3.65, z, 0.34, 0.42, halfSpan * 2 + 1.0, C.timberDark, 0);
    b.addBox(x, yDeck + 4.1, z, 0.26, 0.24, halfSpan * 2 + 0.6, C.gold, 0);
    addSongRoof(b, x, yDeck + 4.3, z, 2.3, halfSpan * 2 + 2.4, 1.45, C.roofBlue, {
      eaveLift: 0.28,
      ridgeRatio: 0.25,
      rotY: Math.PI * 0.5,
    });
  }

  // THE CENTERPIECE: Iconic 72m Long Wooden Trestle Bridge & Cross-Roofed Double-Eave Pavilion
  function buildLongBridge(b) {
    const { xLeft, xRight, z, width, pavHalfW } = BRIDGE;
    const segs = 36;
    const dx = (xRight - xLeft) / segs;

    // 1. Gently arched wooden deck planks & timber side beams
    for (let i = 0; i < segs; i++) {
      const x0 = xLeft + i * dx;
      const x1 = x0 + dx;
      const y0 = getBridgeDeckY(x0);
      const y1 = getBridgeDeckY(x1);
      const hw = width * 0.5;

      // Top walkway deck
      b.addFlatQuad([x0, y0, z + hw], [x1, y1, z + hw], [x1, y1, z - hw], [x0, y0, z - hw], C.deck);
      // Deck underside beam
      b.addFlatQuad([x0, y0 - 0.48, z - hw], [x1, y1 - 0.48, z - hw], [x1, y1 - 0.48, z + hw], [x0, y0 - 0.48, z + hw], C.timberDark);
      // Side stringer fascia beams
      b.addFlatQuad([x0, y0 - 0.48, z + hw], [x1, y1 - 0.48, z + hw], [x1, y1, z + hw], [x0, y0, z + hw], C.timber);
      b.addFlatQuad([x1, y1 - 0.48, z - hw], [x0, y0 - 0.48, z - hw], [x0, y0, z - hw], [x1, y1, z - hw], C.timber);

      // Balustrade railings outside the central pavilion
      const mx = (x0 + x1) * 0.5;
      if (Math.abs(mx) > pavHalfW - 0.2) {
        for (const sz of [-hw + 0.14, hw - 0.14]) {
          b.addBeam([x0, y0 + 0.95, z + sz], [x1, y1 + 0.95, z + sz], 0.08, C.pillarRed, 4);
          b.addBeam([x0, y0 + 0.48, z + sz], [x1, y1 + 0.48, z + sz], 0.055, C.timberDark, 4);
          b.addBox(x0, y0 + 0.56, z + sz, 0.15, 1.15, 0.15, C.timberDark, 0);
        }
      }
    }

    // 2. Dense rows of paired wooden trestle pilings anchored into riverbed (y = -3.4m)
    for (let x = xLeft + 2; x <= xRight - 2; x += 3.2) {
      const yDeck = getBridgeDeckY(x);
      const nearPav = Math.abs(x) < pavHalfW + 0.8;
      const hw = nearPav ? pavHalfW * 0.86 : width * 0.44;
      const r = nearPav ? 0.24 : 0.18;
      for (const sz of [-hw, hw]) {
        b.addTaperedCyl([x, -3.4, z + sz], [x, yDeck - 0.2, z + sz], r * 1.12, r, C.timberDark, 6);
      }
      // Horizontal crossbeam tying piers
      b.addBeam([x, yDeck - 0.8, z - hw - 0.3], [x, yDeck - 0.8, z + hw + 0.3], 0.14, C.timber, 4);
      // Lower waterline bracing beam & X-bracing under central pavilion
      if (yDeck > 2.2) {
        b.addBeam([x, 0.9, z - hw], [x, 0.9, z + hw], 0.11, C.timberDark, 4);
        if (nearPav) {
          b.addBeam([x, 0.9, z - hw], [x, yDeck - 0.8, z + hw], 0.09, C.timber, 4);
          b.addBeam([x, 0.9, z + hw], [x, yDeck - 0.8, z - hw], 0.09, C.timber, 4);
        }
      }
    }

    // 3. Bridgehead wooden ceremonial archways
    addBridgeheadGate(b, xLeft + 1.2, getBridgeDeckY(xLeft + 1.2), z);
    addBridgeheadGate(b, xRight - 1.2, getBridgeDeckY(xRight - 1.2), z);

    // 4. Central Cross-Roofed Double-Eave Water Pavilion (桥心十字重檐水亭)
    const py = getBridgeDeckY(0);
    // Wide cantilevered pavilion deck
    b.addBox(0, py - 0.25, z, pavHalfW * 2, 0.56, pavHalfW * 2, C.deck, 0);
    b.addBox(0, py - 0.56, z, pavHalfW * 2 + 0.3, 0.26, pavHalfW * 2 + 0.3, C.timberDark, 0);

    // Vermilion outer railings leaving wide walkways along X bridge axis
    for (const sz of [-pavHalfW + 0.25, pavHalfW - 0.25]) {
      b.addBeam([-pavHalfW + 0.25, py + 0.95, z + sz], [pavHalfW - 0.25, py + 0.95, z + sz], 0.09, C.pillarRed, 4);
      b.addBeam([-pavHalfW + 0.25, py + 0.48, z + sz], [pavHalfW - 0.25, py + 0.48, z + sz], 0.06, C.timberDark, 4);
    }

    // 8 Vermilion columns supporting the grand cross roof
    const colH = 5.4;
    const cols = [-pavHalfW + 1.0, -1.9, 1.9, pavHalfW - 1.0];
    for (const cx of cols) {
      for (const sz of [-pavHalfW + 1.0, pavHalfW - 1.0]) {
        b.addTaperedCyl([cx, py, z + sz], [cx, py + colH, z + sz], 0.24, 0.21, C.pillarRed, 6);
        b.addBox(cx, py + 0.14, z + sz, 0.58, 0.28, 0.58, C.stoneLight, 0);
      }
    }
    // Architrave ring beams & glowing subtle warm hanging paper lanterns inside pavilion!
    for (const sz of [-pavHalfW + 1.0, pavHalfW - 1.0]) {
      b.addBeam([-pavHalfW + 0.6, py + colH - 0.35, z + sz], [pavHalfW - 0.6, py + colH - 0.35, z + sz], 0.18, C.timberDark, 4);
    }
    for (const sx of [-pavHalfW + 1.0, pavHalfW - 1.0]) {
      b.addBeam([sx, py + colH - 0.35, z - pavHalfW + 0.6], [sx, py + colH - 0.35, z + pavHalfW - 0.6], 0.18, C.timberDark, 4);
    }
    for (const lx of [-2.4, 2.4]) {
      for (const lz of [-2.2, 2.2]) {
        b.addBeam([lx, py + colH - 0.3, z + lz], [lx, py + colH - 1.2, z + lz], 0.03, C.timberDark, 4);
        b.addEllipsoid(lx, py + colH - 1.45, z + lz, 0.32, 0.38, 0.32, C.lantern, 8, 5, 0, 1.0);
      }
    }

    // Cross-shaped Song double-eave roof with solid timber clerestory drum (重檐暗层斗拱墙体)
    addSongRoof(b, 0, py + colH - 0.2, z, pavHalfW * 2 + 3.8, pavHalfW * 2 + 3.0, 2.85, C.roofBlue, {
      eaveLift: 0.26,
      ridgeRatio: 0.56,
      doubleEave: false,
    });
    // Solid Song wooden clerestory box between lower and upper eaves (prevents sky gap!)
    b.addBox(0, py + colH + 1.55, z, pavHalfW * 1.08, 1.6, pavHalfW * 1.08, C.timberDark, 0);
    b.addBox(0, py + colH + 1.62, z + pavHalfW * 0.55, 2.6, 0.72, 0.1, C.gold, 0);
    b.addBox(0, py + colH + 1.62, z - pavHalfW * 0.55, 2.6, 0.72, 0.1, C.gold, 0);
    // Upper cross gable raised cleanly above lower wing ridge
    addSongRoof(b, 0, py + colH + 2.0, z, pavHalfW * 1.38, pavHalfW * 1.72, 3.05, C.roof, {
      eaveLift: 0.28,
      ridgeRatio: 0.44,
      rotY: Math.PI * 0.5,
      finial: true,
    });

    // 5. Storytelling Song bridge travellers & scholars
    addFigure(b, -2.1, py, z + 2.4, 1.0, C.white, 'staff', 0.3);
    addFigure(b, 1.6, py, z - 2.3, 0.98, C.robeOchre, null, -1.2);
    addFigure(b, 3.2, py, z + 1.9, 0.95, C.robeJade, null, 2.1);

    const bridgeWalkers = [
      [-26, C.white, 'staff'],
      [-18, C.robeOchre, 'pole'],
      [-10.5, C.white, 'parasol'],
      [11.5, C.robeJade, null],
      [19, C.robeOchre, 'pole'],
      [27, C.white, 'parasol'],
    ];
    for (const [wx, col, prop] of bridgeWalkers) {
      addFigure(b, wx, getBridgeDeckY(wx), z + (wx > 0 ? 0.65 : -0.65), 0.96, col, prop, 0);
    }
  }

  // Single whitewashed Song cottage with upturned slate or thatched roof
  function addCottage(b, x, z, sx, sz, h, rotY, roofStyle) {
    const gy = getTerrainHeight(x, z);
    // Stone foundation plinth
    b.addBox(x, gy - 0.35, z, sx + 1.0, 1.8, sz + 1.0, C.stone, rotY);
    // Whitewashed plaster walls
    b.addBox(x, gy + h * 0.5 + 0.45, z, sx, h, sz, C.wall, rotY);
    // Glowing warm paper windows on front/back faces (flag = 1 -> warm amber glow at dusk/night!)
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    for (const s of [-1, 1]) {
      const wx = x + s * (sz * 0.51) * sin;
      const wz = z + s * (sz * 0.51) * cos;
      b.addBox(wx, gy + h * 0.55 + 0.3, wz, sx * 0.24, h * 0.36, 0.14, C.lantern, rotY, 0, 1.0);
    }
    // Dark timber corner posts
    for (const cx of [-sx * 0.5, sx * 0.5]) {
      for (const cz of [-sz * 0.5, sz * 0.5]) {
        const px = x + cx * cos + cz * sin;
        const pz = z - cx * sin + cz * cos;
        b.addBox(px, gy + h * 0.5 + 0.45, pz, 0.22, h + 0.1, 0.22, C.timberDark, rotY);
      }
    }
    const roofCol = roofStyle === 'thatch' ? C.thatch : roofStyle === 'blue' ? C.roofBlue : C.roof;
    addSongRoof(b, x, gy + h + 0.35, z, sx + 1.9, sz + 1.9, roofStyle === 'thatch' ? 2.1 : 2.25, roofCol, {
      eaveLift: roofStyle === 'thatch' ? 0.08 : 0.24,
      rotY,
    });
  }

  // Waterside courtyard village cluster
  function buildVillages(b) {
    // 1. Right bridgehead village (x≈47, z≈8)
    addCottage(b, 44, 6.2, 5.4, 3.8, 2.8, 0.15, 'tile');
    addCottage(b, 51, 5.8, 4.6, 3.4, 2.5, -0.2, 'blue');
    addCottage(b, 48.5, 11.4, 4.8, 3.5, 2.4, 0.05, 'thatch');
    // Courtyard low plaster wall
    const rgy = getTerrainHeight(47, 13.5);
    b.addBox(47, rgy + 0.65, 13.5, 11.5, 1.4, 0.42, C.wall, 0.04);
    b.addBox(47, rgy + 1.45, 13.5, 11.8, 0.24, 0.65, C.roofDark, 0.04);
    addFigure(b, 42.5, getTerrainHeight(42.5, 10.5), 10.5, 1.0, C.white, 'staff', 0.4);
    addFigure(b, 50.2, getTerrainHeight(50.2, 12.0), 12.0, 0.96, C.robeOchre, 'pole', 1.2);

    // 2. Left bridgehead watermill village (x≈-47, z≈10)
    addCottage(b, -44, 6.4, 5.5, 3.8, 2.8, -0.14, 'blue');
    addCottage(b, -51.5, 7.6, 4.8, 3.4, 2.5, 0.22, 'thatch');
    addCottage(b, -47, 13.2, 4.6, 3.2, 2.4, -0.05, 'tile');
    const lgy = getTerrainHeight(-47, 15.2);
    b.addBox(-47, lgy + 0.65, 15.2, 10.8, 1.35, 0.42, C.wall, -0.06);
    b.addBox(-47, lgy + 1.42, 15.2, 11.1, 0.24, 0.65, C.roofDark, -0.06);
    addFigure(b, -41.5, getTerrainHeight(-41.5, 10.2), 10.2, 1.0, C.robeJade, null, 0.2);

    // 3. Opening eastern fishing village (渔村沙汀 · x≈132..158)
    addCottage(b, 128, 9.2, 5.4, 3.7, 2.7, 0.12, 'thatch');
    addCottage(b, 136, 8.2, 4.8, 3.4, 2.5, -0.16, 'thatch');
    addCottage(b, 133, 14.5, 4.6, 3.2, 2.4, 0.08, 'tile');
    addCottage(b, 151, 9.8, 5.0, 3.5, 2.6, -0.1, 'thatch');
    addCottage(b, 158, 12.2, 4.4, 3.2, 2.4, 0.24, 'blue');
    // Rustic bamboo picket fence (柴扉竹篱)
    for (let fx = 123; fx <= 141; fx += 1.4) {
      const fz = 16.4 + Math.sin(fx * 0.2) * 0.8;
      const fy = getTerrainHeight(fx, fz);
      b.addBox(fx, fy + 0.55, fz, 0.14, 1.25, 0.14, C.bamboo, 0);
    }
    b.addBeam([123, getTerrainHeight(123, 16.4) + 0.8, 16.4], [141, getTerrainHeight(141, 16.4) + 0.8, 16.4], 0.07, C.bamboo, 4);
    addFigure(b, 140, Math.max(0.5, getTerrainHeight(140, 17.5)), 17.5, 0.98, C.white, 'staff', 0);
  }

  // Spinning wooden waterwheel built in local origin so renderer rotates it continuously!
  function buildWaterwheelMesh(gl) {
    const b = createMeshBuilder();
    const r = 2.6;
    const w = 0.65;
    // Twin circular timber rims
    const segs = 16;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      for (const sz of [-w * 0.5, w * 0.5]) {
        b.addBeam([Math.cos(a0) * r, Math.sin(a0) * r, sz], [Math.cos(a1) * r, Math.sin(a1) * r, sz], 0.11, C.timberDark, 4);
      }
      // Paddle bucket between rims
      b.addBox(Math.cos(a0) * (r + 0.18), Math.sin(a0) * (r + 0.18), 0, 0.45, 0.12, w + 0.18, C.deck, 0);
    }
    // 8 spokes + axle
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.addBeam([0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.08, C.timber, 4);
    }
    b.addBeam([0, 0, -w], [0, 0, w], 0.16, C.timberDark, 6);
    return b.upload(gl);
  }

  // Overhanging Waterside Stilt Gallery extending into the calm bay (临水长廊水榭)
  function buildWatersideGallery(b) {
    const x0 = 56, z0 = 18;
    const deckY = 2.6;
    // Pilings in water
    for (const dx of [-5, -2.5, 0, 2.5, 5, 8]) {
      for (const dz of [-1.8, 1.8]) {
        b.addTaperedCyl([x0 + dx, -3.0, z0 + dz], [x0 + dx, deckY, z0 + dz], 0.18, 0.15, C.timberDark, 6);
      }
    }
    b.addBox(x0 + 1.5, deckY - 0.18, z0, 15.2, 0.38, 4.8, C.deck, 0);
    // Covered walkway gallery wing
    for (const dx of [-4.8, -2.0, 0.8]) {
      for (const dz of [-1.7, 1.7]) {
        b.addTaperedCyl([x0 + dx, deckY, z0 + dz], [x0 + dx, deckY + 3.4, z0 + dz], 0.14, 0.12, C.pillarRed, 6);
      }
    }
    addSongRoof(b, x0 - 2.0, deckY + 3.3, z0, 8.2, 5.2, 1.85, C.roof, { eaveLift: 0.22 });
    // Overhanging 2-story gazebo tip
    b.addBox(x0 + 6.2, deckY + 1.9, z0, 4.4, 3.8, 4.4, C.wall, 0);
    for (const dx of [4.1, 8.3]) {
      for (const dz of [-2.1, 2.1]) {
        b.addTaperedCyl([x0 + dx, deckY, z0 + dz], [x0 + dx, deckY + 4.3, z0 + dz], 0.16, 0.14, C.pillarRed, 6);
      }
    }
    b.addBox(x0 + 6.2, deckY + 2.6, z0 + 2.25, 1.6, 1.2, 0.12, C.lantern, 0, 0, 1.0);
    addSongRoof(b, x0 + 6.2, deckY + 4.2, z0, 6.8, 6.8, 2.55, C.roofBlue, { eaveLift: 0.28, doubleEave: true, finial: true });
    addFigure(b, x0 - 1.2, deckY, z0 + 0.8, 0.96, C.white, null, 0);
  }

  // Wooden boat docks (木栈码头 extending cleanly out into river water!)
  function buildDock(b, x, z, len, dirX, dirZ = 0) {
    const y = 1.1;
    const norm = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / norm, uz = dirZ / norm;
    const rotY = Math.atan2(-uz, ux);
    for (let i = 0; i <= 5; i++) {
      const f = len * (i / 5);
      const px = x + ux * f;
      const pz = z + uz * f;
      for (const side of [-1.2, 1.2]) {
        const sx = px - uz * side;
        const sz = pz + ux * side;
        b.addTaperedCyl([sx, -2.5, sz], [sx, y, sz], 0.14, 0.12, C.timberDark, 5);
      }
    }
    b.addBox(x + ux * len * 0.5, y - 0.1, z + uz * len * 0.5, len, 0.24, 2.9, C.deck, rotY);
    addFigure(b, x + ux * len * 0.82, y + 0.02, z + uz * len * 0.82, 0.94, C.robeOchre, 'pole', rotY);
  }

  // Classic Northern Song Bamboo Lever Fishing Dip-Net (临水渔罾)
  function buildDipNet(b, x, z) {
    const gy = Math.max(0.6, getTerrainHeight(x, z));
    // Tiny thatched shelter
    for (const dx of [-1.8, 0.2]) {
      for (const dz of [-1.0, 1.0]) {
        b.addTaperedCyl([x + dx, gy, z + dz], [x + dx, gy + 2.4, z + dz], 0.1, 0.09, C.timberDark, 5);
      }
    }
    addSongRoof(b, x - 0.8, gy + 2.35, z, 3.2, 3.0, 1.25, C.thatch, { eaveLift: 0.08 });
    addFigure(b, x - 0.8, gy, z, 0.95, C.white, null, 0.4);
    // Fulcrum A-frame & bamboo lever reaching out over water (+Z)
    b.addBeam([x - 0.9, gy + 0.8, z + 0.5], [x + 0.2, gy + 4.4, z + 6.8], 0.11, C.bamboo, 5);
    b.addBeam([x - 1.2, gy, z + 2.4], [x - 0.2, gy + 2.6, z + 2.8], 0.1, C.timberDark, 5);
    b.addBeam([x + 0.8, gy, z + 2.4], [x - 0.2, gy + 2.6, z + 2.8], 0.1, C.timberDark, 5);
    // Drop rope & bowed square net dipping gently to waterline
    const topP = [x + 0.2, gy + 4.4, z + 6.8];
    const hubP = [x + 0.2, 2.0, z + 6.8];
    b.addBeam(topP, hubP, 0.04, C.ink || C.timberDark, 4);
    for (const [cx, cz] of [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]]) {
      b.addBeam(hubP, [x + 0.2 + cx, 0.25, z + 6.8 + cz], 0.06, C.bamboo, 4);
    }
    b.addFlatQuad(
      [x - 2.1, 0.35, z + 4.5],
      [x + 2.5, 0.35, z + 4.5],
      [x + 2.5, 0.35, z + 9.1],
      [x - 2.1, 0.35, z + 9.1],
      hexRGB('#4e5950'),
      0.12
    );
  }

  // Tiered 5-Story Song Timber Pagoda (半山五层古塔)
  function addPagoda(b, x, y, z, stories = 5, scale = 1.0) {
    // Stone octagonal pedestal
    b.addBox(x, y + 0.8 * scale, z, 5.8 * scale, 2.4 * scale, 5.8 * scale, C.stone, 0);
    let cy = y + 2.0 * scale;
    for (let s = 0; s < stories; s++) {
      const f = 1 - s * 0.12;
      const bw = 4.2 * f * scale;
      const bh = (2.6 - s * 0.15) * scale;
      b.addBox(x, cy + bh * 0.5, z, bw, bh, bw, C.wall, 0);
      // 4 vermilion corner columns
      for (const sx of [-bw * 0.5, bw * 0.5]) {
        for (const sz of [-bw * 0.5, bw * 0.5]) {
          b.addBox(x + sx, cy + bh * 0.5, z + sz, 0.25 * scale, bh + 0.1, 0.25 * scale, C.pillarRed, 0);
        }
      }
      // Glowing arched window on front
      b.addBox(x, cy + bh * 0.45, z + bw * 0.51, bw * 0.26, bh * 0.52, 0.12, C.lantern, 0, 0, 1.0);
      addSongRoof(b, x, cy + bh - 0.1, z, bw * 1.72, bw * 1.72, 1.45 * f * scale, C.roofBlue, {
        eaveLift: 0.32,
        ridgeRatio: 0.3,
      });
      cy += bh + 0.95 * f * scale;
    }
    // Tall bronze spire finial (塔刹)
    b.addTaperedCyl([x, cy, z], [x, cy + 3.4 * scale, z], 0.22 * scale, 0.04 * scale, C.gold, 6);
    b.addEllipsoid(x, cy + 1.5 * scale, z, 0.28 * scale, 0.24 * scale, 0.28 * scale, C.gold, 6, 4);
  }

  // Hillside Monastery & Cliffside Viewing Pavilions
  function buildTemplesAndPavilions(b) {
    // 1. Main Peak Hillside Temple + 5-Story Pagoda (x=94, z=-36, y=27.5)
    const ty = getTerrainHeight(94, -36);
    b.addBox(94, ty - 1.5, -36, 17, 5.0, 10, C.stone, -0.15);
    // Flanking monastery wings
    for (const dx of [-5.8, 5.8]) {
      b.addBox(94 + dx, ty + 2.2, -36, 4.2, 2.8, 3.8, C.wall, -0.15);
      addSongRoof(b, 94 + dx, ty + 3.55, -36, 6.2, 5.6, 2.1, C.roofBlue, { eaveLift: 0.26, rotY: -0.15 });
    }
    // Main sanctuary hall
    b.addBox(94, ty + 2.8, -36, 6.4, 3.8, 4.8, C.wall, -0.15);
    for (const dx of [-3.1, -1.0, 1.0, 3.1]) {
      b.addTaperedCyl([94 + dx, ty + 0.9, -33.5], [94 + dx, ty + 4.7, -33.5], 0.18, 0.16, C.pillarRed, 6);
    }
    b.addBox(94, ty + 2.5, -33.55, 2.2, 1.6, 0.15, C.lantern, -0.15, 0, 1.0);
    addSongRoof(b, 94, ty + 4.6, -36, 10.6, 8.2, 3.1, C.roofBlue, { eaveLift: 0.28, doubleEave: true, finial: true, rotY: -0.15 });
    // Majestic 5-story pagoda beside the monastery
    addPagoda(b, 101.5, ty + 0.6, -37.5, 5, 0.95);

    // 2. Left Layered Massif Hillside Pavilion (半山飞阁 · x=-68, z=-28)
    const ly = getTerrainHeight(-68, -28);
    b.addBox(-68, ly - 1.4, -28, 7.6, 4.6, 7.6, C.stone, 0.2);
    for (const dx of [-2.6, 2.6]) {
      for (const dz of [-2.6, 2.6]) {
        b.addTaperedCyl([-68 + dx, ly + 0.9, -28 + dz], [-68 + dx, ly + 4.6, -28 + dz], 0.2, 0.18, C.pillarRed, 6);
      }
    }
    b.addBox(-68, ly + 3.0, -28, 1.8, 1.5, 1.8, C.lantern, 0.2, 0, 1.0);
    addSongRoof(b, -68, ly + 4.5, -28, 8.8, 8.8, 3.2, C.roofBlue, { eaveLift: 0.3, doubleEave: true, finial: true, rotY: 0.2 });

    // 3. Far-West Headland Pavilion (x=-156, z=26)
    const wy = getTerrainHeight(-156, 26);
    b.addBox(-156, wy - 1.0, 26, 6.8, 3.8, 6.8, C.stone, 0.35);
    for (const dx of [-2.2, 2.2]) {
      for (const dz of [-2.2, 2.2]) {
        b.addTaperedCyl([-156 + dx, wy + 0.8, 26 + dz], [-156 + dx, wy + 4.2, 26 + dz], 0.18, 0.16, C.pillarRed, 6);
      }
    }
    addSongRoof(b, -156, wy + 4.1, 26, 7.6, 7.6, 2.7, C.roofBlue, { eaveLift: 0.28, finial: true, rotY: 0.35 });
  }

  // Arched wooden footbridge spanning mountain stream / cove
  function addArchedFootbridge(b, p0, p1, archH = 2.6, width = 2.0) {
    const segs = 12;
    const hw = width * 0.5;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs;
      const x0 = p0[0] + (p1[0] - p0[0]) * t0;
      const z0 = p0[2] + (p1[2] - p0[2]) * t0;
      const y0 = p0[1] + (p1[1] - p0[1]) * t0 + Math.sin(t0 * Math.PI) * archH;
      const x1 = p0[0] + (p1[0] - p0[0]) * t1;
      const z1 = p0[2] + (p1[2] - p0[2]) * t1;
      const y1 = p0[1] + (p1[1] - p0[1]) * t1 + Math.sin(t1 * Math.PI) * archH;
      b.addFlatQuad([x0, y0, z0 + hw], [x1, y1, z1 + hw], [x1, y1, z1 - hw], [x0, y0, z0 - hw], C.deck);
      b.addBeam([x0, y0 - 0.18, z0 + hw], [x1, y1 - 0.18, z1 + hw], 0.12, C.timberDark, 4);
      b.addBeam([x0, y0 - 0.18, z0 - hw], [x1, y1 - 0.18, z1 - hw], 0.12, C.timberDark, 4);
      b.addBeam([x0, y0 + 0.72, z0 + hw], [x1, y1 + 0.72, z1 + hw], 0.06, C.pillarRed, 4);
      b.addBeam([x0, y0 + 0.72, z0 - hw], [x1, y1 + 0.72, z1 - hw], 0.06, C.pillarRed, 4);
    }
  }

  // Reusable local-space wooden boat mesh (bow pointing +X!)
  function buildBoatMesh(gl, type = 'awning') {
    const b = createMeshBuilder();
    // Slender upturned Northern Song wooden hull
    b.addBox(0, 0.25, 0, 5.2, 0.55, 1.55, C.timber, 0);
    // Upturned prow & stern tips
    b.addBeam([2.4, 0.35, 0], [3.55, 1.0, 0], 0.35, C.timberDark, 5);
    b.addBeam([-2.4, 0.35, 0], [-3.4, 0.92, 0], 0.35, C.timberDark, 5);

    if (type === 'awning') {
      // Woven bamboo curved awning cabin (乌篷船)
      b.addEllipsoid(0.15, 0.7, 0, 1.45, 1.05, 0.88, C.bamboo, 8, 5, 0, 0, true);
      // Warm interior paper lantern glow for Dusk / Night mode!
      b.addEllipsoid(0.15, 0.85, 0, 0.28, 0.28, 0.28, C.lantern, 6, 4, 0, 1.0);
      // Standing boatman at stern
      addFigure(b, -1.9, 0.48, 0, 0.95, C.white, 'staff', 0);
    } else if (type === 'sail') {
      // Tall mast & gently billowing ribbed Song junk sail (风帆)
      b.addTaperedCyl([0.2, 0.4, 0], [0.2, 6.8, 0], 0.11, 0.06, C.timberDark, 5);
      // Slightly curved billowing sail quad
      for (let i = 0; i < 4; i++) {
        const y0 = 1.6 + i * 1.15;
        const y1 = y0 + 1.15;
        const bow0 = Math.sin((i / 4) * Math.PI) * 0.45;
        const bow1 = Math.sin(((i + 1) / 4) * Math.PI) * 0.45;
        b.addFlatQuad([0.25, y0, -1.7], [0.25 + bow0, y0, 1.7], [0.25 + bow1, y1, 1.55], [0.25, y1, -1.55], C.sail, 0.35);
        b.addFlatQuad([0.25 + bow0, y0, 1.7], [0.25, y0, -1.7], [0.25, y1, -1.55], [0.25 + bow1, y1, 1.55], C.sail, 0.35);
        // Horizontal bamboo batten
        b.addBeam([0.25, y0, -1.72], [0.25 + bow0, y0, 1.72], 0.04, C.timberDark, 4);
      }
      addFigure(b, -1.8, 0.48, 0, 0.9, C.robeJade, null, 0);
    } else {
      // Open fishing skiff with seated fisherman
      addFigure(b, 0.1, 0.4, 0, 0.92, C.white, null, 0);
      b.addBeam([0.25, 1.0, 0.2], [2.8, 1.9, 1.2], 0.03, C.bamboo, 4);
    }

    return b.upload(gl);
  }

  function buildAllArchitecture(gl) {
    const b = createMeshBuilder();
    buildLongBridge(b);
    buildVillages(b);
    buildWatersideGallery(b);
    buildDock(b, -38.5, 19.5, 8.5, -0.7, 0.7);
    buildDock(b, 141, 22.8, 8.5, 0.15, 0.98);
    buildDipNet(b, 162, 20.8);
    buildTemplesAndPavilions(b);
    // Arched footbridges over west cove and waterfall mountain brook
    addArchedFootbridge(b, [-60, 2.2, 22], [-53, 2.7, 13], 2.5, 2.0);
    addArchedFootbridge(b, [54.5, 2.0, 4.5], [64, 2.0, 5.2], 2.1, 1.9);

    return {
      staticMesh: b.upload(gl),
      waterwheelMesh: buildWaterwheelMesh(gl),
      waterwheelPos: [-40.6, 1.85, 8.4],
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
