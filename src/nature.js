// Northern Song flora v2: pines, dotted-leaf trees, double-outline jiaye trees (夹叶树),
// weeping willows (垂柳), shoreline rocks, reeds, calm river ripples & layered silk mist
(function (global) {
  'use strict';

  // Gnarled Song pine tree (古松 — 曲干虬枝 + 层叠松针盘)
  function drawPine(ctx, x, y, scale, rng, depthAlpha = 1) {
    const { PALETTE, rgba, brushPath } = global.QLJS.palette;
    const h = 44 * scale;
    const lean = rng.range(-10, 10) * scale;

    const trunk = [];
    const segs = 6;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const sway = Math.sin(t * Math.PI * 1.15) * (lean * 0.55);
      trunk.push({ x: x + lean * t + sway, y: y - h * t });
    }
    brushPath(ctx, trunk, {
      width: Math.max(1.2, 3.2 * scale),
      color: PALETTE.ink.deep,
      alpha: 0.9 * depthAlpha,
      taperStart: 0.05,
      taperEnd: 0.5,
      rng,
    });

    const tiers = rng.int(3, 4);
    for (let t = 0; t < tiers; t++) {
      const frac = 0.42 + (t / (tiers - 1)) * 0.56;
      const idx = Math.min(trunk.length - 1, Math.floor(frac * (trunk.length - 1)));
      const anchor = trunk[idx];
      const spread = (1 - t * 0.14) * 21 * scale;

      const sides = t === tiers - 1 ? [0] : [-1, 1];
      for (let s = 0; s < sides.length; s++) {
        const dir = sides[s];
        const bx = anchor.x + dir * rng.range(spread * 0.45, spread);
        const by = anchor.y - rng.range(2, 6) * scale;

        brushPath(
          ctx,
          [
            anchor,
            { x: (anchor.x + bx) * 0.5, y: (anchor.y + by) * 0.5 + 2 * scale },
            { x: bx, y: by },
          ],
          { width: Math.max(0.7, 1.45 * scale), color: PALETTE.ink.dark, alpha: 0.85 * depthAlpha, rng }
        );

        const pw = (13.5 - t * 1.4) * scale * rng.range(0.85, 1.2);
        const ph = (5.0 - t * 0.3) * scale;

        ctx.save();
        ctx.translate(bx, by - 1.5 * scale);
        ctx.fillStyle = rgba(PALETTE.green.moss, 0.78 * depthAlpha);
        ctx.beginPath();
        ctx.ellipse(0, ph * 0.35, pw * 0.95, ph * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba(rng.chance(0.5) ? PALETTE.green.deep : PALETTE.green.mid, 0.88 * depthAlpha);
        ctx.beginPath();
        ctx.ellipse(0, 0, pw, ph, 0, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(0, ph * 0.75, -pw, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = rgba(PALETTE.green.light, 0.58 * depthAlpha);
        ctx.beginPath();
        ctx.ellipse(-pw * 0.15, -ph * 0.28, pw * 0.65, ph * 0.48, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.74 * depthAlpha);
        ctx.lineWidth = Math.max(0.5, 0.75 * scale);
        const needles = Math.max(8, Math.floor(12 * scale));
        for (let k = 0; k < needles; k++) {
          const u = k / (needles - 1);
          const ang = Math.PI + u * Math.PI;
          const rIn = ph * 0.25;
          const rOut = pw * (0.72 + 0.28 * Math.sin(u * Math.PI));
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * rIn * 1.5, Math.sin(ang) * rIn * 0.5);
          ctx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * ph * 1.05);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // Song dotted-leaf broadleaf tree (点叶树)
  function drawBroadleaf(ctx, x, y, scale, style, rng, depthAlpha = 1) {
    const { PALETTE, rgba, brushPath, mossDot } = global.QLJS.palette;
    const h = 35 * scale * rng.range(0.85, 1.25);
    const lean = rng.range(-7, 7) * scale;

    const midX = x + lean * 0.5;
    const midY = y - h * 0.52;
    const topX = x + lean;
    const topY = y - h * 0.85;

    brushPath(
      ctx,
      [
        { x, y },
        { x: midX, y: midY },
        { x: topX, y: topY },
      ],
      { width: Math.max(1.0, 2.3 * scale), color: PALETTE.ink.dark, alpha: 0.88 * depthAlpha, rng }
    );
    brushPath(
      ctx,
      [
        { x: midX, y: midY },
        { x: midX - 9 * scale, y: midY - 9 * scale },
      ],
      { width: Math.max(0.65, 1.25 * scale), color: PALETTE.ink.dark, alpha: 0.8 * depthAlpha, rng }
    );
    brushPath(
      ctx,
      [
        { x: midX, y: midY },
        { x: midX + 8.5 * scale, y: midY - 8 * scale },
      ],
      { width: Math.max(0.65, 1.25 * scale), color: PALETTE.ink.dark, alpha: 0.8 * depthAlpha, rng }
    );

    let colors;
    if (style === 'autumn') {
      colors = [PALETTE.detail.autumn, PALETTE.detail.autumnLight, PALETTE.ochre.rich];
    } else if (style === 'pale') {
      colors = [PALETTE.green.light, PALETTE.green.pale, PALETTE.green.mid];
    } else if (style === 'azurite') {
      colors = [PALETTE.blue.mid, PALETTE.green.deep, PALETTE.blue.light];
    } else {
      colors = [PALETTE.green.mid, PALETTE.green.deep, PALETTE.green.light];
    }

    const cx = topX;
    const cy = y - h * 0.78;
    const rX = 16.5 * scale * rng.range(0.85, 1.2);
    const rY = 12.2 * scale * rng.range(0.85, 1.15);

    ctx.save();
    ctx.fillStyle = rgba(colors[1], 0.45 * depthAlpha);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * scale, rX * 0.95, rY * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const dotCount = Math.max(18, Math.floor(30 * scale));
    for (let i = 0; i < dotCount; i++) {
      const a = rng.range(0, Math.PI * 2);
      const rad = Math.sqrt(rng.next());
      const dx = cx + Math.cos(a) * rX * rad;
      const dy = cy + Math.sin(a) * rY * rad;
      const col = i < dotCount * 0.35 ? colors[1] : i < dotCount * 0.78 ? colors[0] : colors[2];
      mossDot(
        ctx,
        dx,
        dy,
        rng.range(1.6, 3.2) * scale,
        rng.range(-0.35, 0.35),
        col,
        rng.range(0.68, 0.94) * depthAlpha
      );
    }

    for (let i = 0; i < Math.floor(dotCount * 0.25); i++) {
      mossDot(
        ctx,
        cx + rng.gauss(0, rX * 0.48),
        cy + rY * rng.range(0.05, 0.65),
        rng.range(1.2, 2.2) * scale,
        rng.range(-0.3, 0.3),
        PALETTE.ink.dark,
        0.55 * depthAlpha
      );
    }
  }

  // Authentic Northern Song gongbi double-outline leaf tree (夹叶树 — 丹枫/浅绿/杏白)
  function drawJiayeTree(ctx, x, y, scale, tint, rng, depthAlpha = 1) {
    const { PALETTE, rgba, brushPath } = global.QLJS.palette;
    const h = 38 * scale * rng.range(0.88, 1.18);
    const lean = rng.range(-8, 8) * scale;

    // Graceful forked ink trunk with crab-claw twigs (蟹爪枝)
    const midX = x + lean * 0.48;
    const midY = y - h * 0.48;
    const topX = x + lean;
    const topY = y - h * 0.8;
    brushPath(
      ctx,
      [
        { x, y },
        { x: midX, y: midY },
        { x: topX, y: topY },
      ],
      { width: Math.max(1.1, 2.4 * scale), color: PALETTE.ink.deep, alpha: 0.9 * depthAlpha, rng }
    );
    const b1x = midX - 11 * scale;
    const b1y = midY - 11 * scale;
    const b2x = midX + 10.5 * scale;
    const b2y = midY - 10 * scale;
    brushPath(ctx, [{ x: midX, y: midY }, { x: b1x, y: b1y }], { width: 1.3 * scale, color: PALETTE.ink.dark, alpha: 0.85 * depthAlpha, rng });
    brushPath(ctx, [{ x: midX, y: midY }, { x: b2x, y: b2y }], { width: 1.3 * scale, color: PALETTE.ink.dark, alpha: 0.85 * depthAlpha, rng });

    const fillHex =
      tint === 'cinnabar'
        ? '#c76d3f'
        : tint === 'blossom'
        ? '#eae0c4'
        : '#88b38c';

    // Clusters of tiny ink-outlined leaves (双勾填色夹叶)
    const centers = [
      { cx: topX, cy: topY - 4 * scale, r: 12 * scale },
      { cx: b1x - 2 * scale, cy: b1y - 2 * scale, r: 10 * scale },
      { cx: b2x + 2 * scale, cy: b2y - 2 * scale, r: 10 * scale },
    ];

    ctx.save();
    for (let c = 0; c < centers.length; c++) {
      const ctr = centers[c];
      const leaves = Math.max(10, Math.floor(14 * scale));
      for (let i = 0; i < leaves; i++) {
        const a = rng.range(0, Math.PI * 2);
        const rad = Math.sqrt(rng.next()) * ctr.r;
        const lx = ctr.cx + Math.cos(a) * rad * 1.15;
        const ly = ctr.cy + Math.sin(a) * rad * 0.82;
        const lr = rng.range(2.1, 3.3) * scale;
        const rot = rng.range(-0.6, 0.6);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.fillStyle = rgba(fillHex, rng.range(0.75, 0.94) * depthAlpha);
        ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.72 * depthAlpha);
        ctx.lineWidth = Math.max(0.55, 0.72 * scale);
        ctx.beginPath();
        ctx.ellipse(0, 0, lr * 1.2, lr * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Graceful waterside weeping willow (临水垂柳)
  function drawWillow(ctx, x, y, scale, leanDir, rng, depthAlpha = 1) {
    const { PALETTE, rgba, brushPath } = global.QLJS.palette;
    const h = 40 * scale;
    const lean = leanDir * 14 * scale;

    const trunk = [
      { x, y },
      { x: x + lean * 0.45, y: y - h * 0.48 },
      { x: x + lean, y: y - h * 0.86 },
    ];
    brushPath(ctx, trunk, {
      width: Math.max(1.2, 2.7 * scale),
      color: PALETTE.ink.dark,
      alpha: 0.88 * depthAlpha,
      taperEnd: 0.45,
      rng,
    });

    const crownX = x + lean;
    const crownY = y - h * 0.86;

    // Soft jade-green willow canopy haze
    ctx.save();
    ctx.fillStyle = rgba(PALETTE.green.pale, 0.36 * depthAlpha);
    ctx.beginPath();
    ctx.ellipse(crownX + leanDir * 4 * scale, crownY + 4 * scale, 18 * scale, 11 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cascading delicate willow curtains (细垂柳丝)
    const strands = Math.max(14, Math.floor(20 * scale));
    for (let i = 0; i < strands; i++) {
      const sx = crownX + rng.range(-17, 21) * scale;
      const sy = crownY + rng.range(-6, 5) * scale;
      const len = rng.range(18, 34) * scale;
      const sway = leanDir * rng.range(2, 9) * scale;
      ctx.strokeStyle = i % 3 === 0
        ? rgba(PALETTE.green.mid, 0.78 * depthAlpha)
        : rgba(PALETTE.green.light, 0.72 * depthAlpha);
      ctx.lineWidth = Math.max(0.65, 1.0 * scale);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + sway * 0.6, sy + len * 0.55, sx + sway, sy + len);
      ctx.stroke();

      // Tiny fine willow leaf ticks along strand
      ctx.fillStyle = rgba(PALETTE.green.deep, 0.52 * depthAlpha);
      for (let k = 0.25; k < 0.95; k += 0.25) {
        const px = sx + sway * k;
        const py = sy + len * k;
        ctx.beginPath();
        ctx.ellipse(px, py, 1.6 * scale, 0.75 * scale, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Organic grove of mixed pines, broadleaf, double-outline jiaye & autumn trees (林木成丛)
  function renderTreeGrove(ctx, spec) {
    const { createRNG } = global.QLJS.prng;
    const rng = createRNG(spec.seed || 444);
    const {
      x,
      y,
      spreadX = 65,
      spreadY = 14,
      count = 6,
      scale = 1.0,
      pineRatio = 0.42,
      autumnRatio = 0.16,
      jiayeRatio = 0.22,
      depthAlpha = 1.0,
    } = spec;

    const trees = [];
    for (let i = 0; i < count; i++) {
      const tx = x + rng.gauss(0, spreadX * 0.48);
      const ty = y + rng.range(-spreadY * 0.5, spreadY * 0.5);
      const ts = scale * rng.range(0.76, 1.24);
      const roll = rng.next();
      let kind = 'broadleaf';
      let style = 'green';
      if (roll < pineRatio) {
        kind = 'pine';
      } else if (roll < pineRatio + jiayeRatio) {
        kind = 'jiaye';
        style = rng.chance(0.45) ? 'cinnabar' : rng.chance(0.28) ? 'blossom' : 'jade';
      } else {
        style = rng.chance(autumnRatio)
          ? 'autumn'
          : rng.chance(0.28)
          ? 'pale'
          : rng.chance(0.24)
          ? 'azurite'
          : 'green';
      }
      trees.push({ tx, ty, ts, kind, style });
    }
    trees.sort((a, b) => a.ty - b.ty);

    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (t.kind === 'pine') {
        drawPine(ctx, t.tx, t.ty, t.ts, rng, depthAlpha);
      } else if (t.kind === 'jiaye') {
        drawJiayeTree(ctx, t.tx, t.ty, t.ts, t.style, rng, depthAlpha);
      } else {
        drawBroadleaf(ctx, t.tx, t.ty, t.ts, t.style, rng, depthAlpha);
      }
    }
  }

  // Faceted angular shoreline boulders (湖岸矶石)
  function renderShoreRocks(layers, x, y, count, scale, seed) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba, brushPath, cunfaStroke } = global.QLJS.palette;
    const rng = createRNG(seed);

    for (let i = 0; i < count; i++) {
      const rx = x + rng.range(-48, 48) * scale;
      const ry = y + rng.range(-8, 12) * scale;
      const w = rng.range(16, 36) * scale;
      const h = rng.range(10, 22) * scale;

      const pts = [
        { x: rx - w * 0.52, y: ry + h * 0.25 },
        { x: rx - w * 0.36, y: ry - h * 0.48 },
        { x: rx + w * 0.06, y: ry - h * 0.62 },
        { x: rx + w * 0.42, y: ry - h * 0.22 },
        { x: rx + w * 0.54, y: ry + h * 0.28 },
        { x: rx + w * 0.1, y: ry + h * 0.38 },
      ];

      const trace = (c) => {
        c.beginPath();
        c.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) c.lineTo(pts[k].x, pts[k].y);
        c.closePath();
      };

      const ctx = layers.detail;
      ctx.save();
      trace(ctx);
      const g = ctx.createLinearGradient(rx, ry - h * 0.6, rx, ry + h * 0.4);
      g.addColorStop(0, rgba(PALETTE.green.mid, 0.86));
      g.addColorStop(0.55, rgba(PALETTE.ochre.mid, 0.88));
      g.addColorStop(1, rgba(PALETTE.ochre.dark, 0.78));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();

      cunfaStroke(ctx, rx + w * 0.06, ry - h * 0.58, rx + w * 0.16, ry + h * 0.3, {
        width: 1.1 * scale,
        color: PALETTE.ink.dark,
        alpha: 0.65,
        rng,
      });
      brushPath(ctx, pts.concat([pts[0]]), {
        width: 1.35 * scale,
        color: PALETTE.ink.deep,
        alpha: 0.82,
        rng,
      });
    }
  }

  // Delicate ink reed tufts along sandy coves (芦苇水草)
  function renderReeds(ctx, x, y, width, count, seed) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(seed);

    ctx.save();
    for (let i = 0; i < count; i++) {
      const rx = x + rng.range(-width * 0.5, width * 0.5);
      const ry = y + rng.range(-4, 6);
      const blades = rng.int(4, 7);
      for (let b = 0; b < blades; b++) {
        const h = rng.range(10, 23);
        const bend = rng.range(-8, 10);
        ctx.strokeStyle = rng.chance(0.5)
          ? rgba(PALETTE.ink.dark, rng.range(0.45, 0.74))
          : rgba(PALETTE.green.moss, rng.range(0.5, 0.78));
        ctx.lineWidth = rng.range(0.6, 1.1);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + bend * 0.4, ry - h * 0.6, rx + bend, ry - h);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Tranquil Song silk water tone, reflections & fine gongbi ripple clusters (江水淡染、倒影与鱼鳞水纹)
  function renderRiverWater(layers, W, H, seed) {
    const { createRNG, createNoise } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(seed + 555);
    const noise = createNoise(seed + 556);

    const ctx = layers.ochre;
    ctx.save();
    const wg = ctx.createLinearGradient(0, H * 0.48, 0, H);
    wg.addColorStop(0, rgba('#789488', 0));
    wg.addColorStop(0.28, rgba('#7b968a', 0.1));
    wg.addColorStop(0.65, rgba('#6e8c84', 0.15));
    wg.addColorStop(1, rgba('#607a73', 0.19));
    ctx.fillStyle = wg;
    ctx.fillRect(0, H * 0.48, W, H * 0.52);
    ctx.restore();

    // Soft turquoise-ochre shoreline water reflections beneath mountain bays
    const reflBands = [
      { x: 240, y: 1110, rx: 300, ry: 44, col: '#4a766d', a: 0.15 },
      { x: 1580, y: 955, rx: 340, ry: 50, col: '#3e6f68', a: 0.17 },
      { x: 2880, y: 970, rx: 400, ry: 54, col: '#3a6b65', a: 0.17 },
      { x: 3860, y: 985, rx: 370, ry: 46, col: '#4b786c', a: 0.15 },
    ];
    for (let i = 0; i < reflBands.length; i++) {
      const rb = reflBands[i];
      ctx.save();
      ctx.translate(rb.x, rb.y);
      ctx.scale(1, rb.ry / rb.rx);
      const rg = ctx.createRadialGradient(0, 0, rb.rx * 0.1, 0, 0, rb.rx);
      rg.addColorStop(0, rgba(rb.col, rb.a));
      rg.addColorStop(0.65, rgba(rb.col, rb.a * 0.4));
      rg.addColorStop(1, rgba(rb.col, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, rb.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Fine Song-style layered water ripple banks (细波纹与浅水鱼鳞纹)
    const dctx = layers.detail;
    dctx.save();
    const waterZones = [
      { x0: 30, x1: 1160, y0: 760, y1: 1245, density: 1.25 },
      { x0: 1580, x1: 2740, y0: 780, y1: 1245, density: 1.4 },
      { x0: 2740, x1: 4370, y0: 985, y1: 1245, density: 1.15 },
      { x0: 3820, x1: 4380, y0: 760, y1: 1020, density: 1.0 },
    ];

    for (let z = 0; z < waterZones.length; z++) {
      const zone = waterZones[z];
      const count = Math.floor(((zone.x1 - zone.x0) * (zone.y1 - zone.y0)) / 2700 * zone.density);
      for (let i = 0; i < count; i++) {
        const rx = rng.range(zone.x0, zone.x1);
        const ry = rng.range(zone.y0, zone.y1);
        const depthT = (ry - 720) / (H - 720);
        const len = rng.range(20, 58) * (0.65 + 0.55 * depthT);
        const amp = rng.range(0.65, 1.9) * (0.6 + 0.5 * depthT);
        const freq = rng.range(0.14, 0.25);
        const light = rng.chance(0.46);

        dctx.strokeStyle = light
          ? rgba(PALETTE.silk.mistBright, rng.range(0.16, 0.34))
          : rgba(PALETTE.ink.mid, rng.range(0.12, 0.26));
        dctx.lineWidth = rng.range(0.55, 1.08);
        dctx.beginPath();
        const segs = 12;
        for (let k = 0; k <= segs; k++) {
          const u = k / segs;
          const px = rx + u * len;
          const fade = Math.sin(u * Math.PI);
          const py = ry + Math.sin(u * len * freq + noise.noise1(rx * 0.02) * 3) * amp * fade;
          if (k === 0) dctx.moveTo(px, py);
          else dctx.lineTo(px, py);
        }
        dctx.stroke();
      }
    }
    dctx.restore();
  }

  function renderMistBand(ctx, spec) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(spec.seed || 303);
    const { x0, x1, y, height = 95, alpha = 0.58, puffs = 24, bright = false } = spec;
    const col = bright ? PALETTE.silk.mistBright : PALETTE.silk.mist;

    ctx.save();
    for (let i = 0; i < puffs; i++) {
      const u = i / Math.max(1, puffs - 1);
      const px = x0 + (x1 - x0) * u + rng.range(-45, 45);
      const py = y + rng.gauss(0, height * 0.22);
      const rx = rng.range(90, 260);
      const ry = rng.range(height * 0.28, height * 0.65);
      const edgeFade = Math.pow(Math.sin(Math.PI * Math.max(0.05, Math.min(0.95, u))), 0.6);
      const a = alpha * rng.range(0.32, 0.72) * edgeFade;

      const g = ctx.createRadialGradient(px, py, rx * 0.08, px, py, rx);
      g.addColorStop(0, rgba(col, a));
      g.addColorStop(0.55, rgba(col, a * 0.45));
      g.addColorStop(1, rgba(col, 0));

      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  global.QLJS = global.QLJS || {};
  global.QLJS.nature = {
    drawPine,
    drawBroadleaf,
    drawJiayeTree,
    drawWillow,
    renderTreeGrove,
    renderShoreRocks,
    renderReeds,
    renderRiverWater,
    renderMistBand,
  };
})(window);
