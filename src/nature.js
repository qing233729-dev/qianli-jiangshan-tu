// Northern Song flora, shoreline rocks, reeds, calm river ripples & layered silk mist
(function (global) {
  'use strict';

  // Gnarled Song pine tree (古松 — 曲干虬枝 + 层叠松针盘)
  function drawPine(ctx, x, y, scale, rng, depthAlpha = 1) {
    const { PALETTE, rgba, brushPath } = global.QLJS.palette;
    const h = 42 * scale;
    const lean = rng.range(-10, 10) * scale;

    // Curved gnarled trunk
    const trunk = [];
    const segs = 6;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const sway = Math.sin(t * Math.PI * 1.15) * (lean * 0.55);
      trunk.push({
        x: x + lean * t + sway,
        y: y - h * t,
      });
    }
    brushPath(ctx, trunk, {
      width: Math.max(1.2, 3.1 * scale),
      color: PALETTE.ink.deep,
      alpha: 0.9 * depthAlpha,
      taperStart: 0.05,
      taperEnd: 0.5,
      rng,
    });

    // Horizontal reaching pine boughs + layered fan-shaped needle pads (松针盘)
    const tiers = rng.int(3, 4);
    for (let t = 0; t < tiers; t++) {
      const frac = 0.42 + (t / (tiers - 1)) * 0.56;
      const idx = Math.min(trunk.length - 1, Math.floor(frac * (trunk.length - 1)));
      const anchor = trunk[idx];
      const spread = (1 - t * 0.14) * 20 * scale;

      const sides = t === tiers - 1 ? [0] : [-1, 1];
      for (let s = 0; s < sides.length; s++) {
        const dir = sides[s];
        const bx = anchor.x + dir * rng.range(spread * 0.45, spread);
        const by = anchor.y - rng.range(2, 6) * scale;

        // Branch line
        brushPath(
          ctx,
          [
            anchor,
            { x: (anchor.x + bx) * 0.5, y: (anchor.y + by) * 0.5 + 2 * scale },
            { x: bx, y: by },
          ],
          {
            width: Math.max(0.7, 1.4 * scale),
            color: PALETTE.ink.dark,
            alpha: 0.85 * depthAlpha,
            rng,
          }
        );

        // Layered pine needle crown pad (deep azurite-green under-shadow + malachite mid + crisp ink needles)
        const pw = (13 - t * 1.4) * scale * rng.range(0.85, 1.2);
        const ph = (4.8 - t * 0.3) * scale;

        ctx.save();
        ctx.translate(bx, by - 1.5 * scale);
        // Under-shadow
        ctx.fillStyle = rgba(PALETTE.green.moss, 0.78 * depthAlpha);
        ctx.beginPath();
        ctx.ellipse(0, ph * 0.35, pw * 0.95, ph * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Malachite needle mass
        ctx.fillStyle = rgba(rng.chance(0.5) ? PALETTE.green.deep : PALETTE.green.mid, 0.88 * depthAlpha);
        ctx.beginPath();
        ctx.ellipse(0, 0, pw, ph, 0, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(0, ph * 0.75, -pw, 0);
        ctx.closePath();
        ctx.fill();

        // Subtle luminous malachite highlight along upper rim
        ctx.fillStyle = rgba(PALETTE.green.light, 0.55 * depthAlpha);
        ctx.beginPath();
        ctx.ellipse(-pw * 0.15, -ph * 0.28, pw * 0.65, ph * 0.48, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        // Fine ink radiating pine-needle strokes (工笔松针)
        ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.72 * depthAlpha);
        ctx.lineWidth = Math.max(0.5, 0.75 * scale);
        const needles = Math.max(7, Math.floor(11 * scale));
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

  // Song dotted-leaf / broadleaf tree (点叶树 — 青绿 / 浅绿 / 丹枫赭叶)
  function drawBroadleaf(ctx, x, y, scale, style, rng, depthAlpha = 1) {
    const { PALETTE, rgba, brushPath, mossDot } = global.QLJS.palette;
    const h = 34 * scale * rng.range(0.85, 1.25);
    const lean = rng.range(-7, 7) * scale;

    // Forked ink trunk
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
    // Two side twigs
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

    // Choose authentic Song foliage mineral color trio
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

    // Soft under-canopy wash
    const cx = topX;
    const cy = y - h * 0.78;
    const rX = 16 * scale * rng.range(0.85, 1.2);
    const rY = 12 * scale * rng.range(0.85, 1.15);

    ctx.save();
    ctx.fillStyle = rgba(colors[1], 0.45 * depthAlpha);
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2 * scale, rX * 0.95, rY * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cluster of authentic Song foliage leaf dots (介字点/横点)
    const dotCount = Math.max(16, Math.floor(28 * scale));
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

    // Delicate dark ink accent dots in lower shadow of canopy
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

  // Render an organic grove of mixed pines, malachite trees & subtle autumn accents (林木成丛)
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
      pineRatio = 0.45,
      autumnRatio = 0.16,
      depthAlpha = 1.0,
    } = spec;

    // Sort back-to-front by Y so closer trees cleanly overlap farther trees
    const trees = [];
    for (let i = 0; i < count; i++) {
      const tx = x + rng.gauss(0, spreadX * 0.48);
      const ty = y + rng.range(-spreadY * 0.5, spreadY * 0.5);
      const ts = scale * rng.range(0.76, 1.24);
      const isPine = rng.chance(pineRatio);
      const style = rng.chance(autumnRatio)
        ? 'autumn'
        : rng.chance(0.28)
        ? 'pale'
        : rng.chance(0.24)
        ? 'azurite'
        : 'green';
      trees.push({ tx, ty, ts, isPine, style });
    }
    trees.sort((a, b) => a.ty - b.ty);

    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (t.isPine) {
        drawPine(ctx, t.tx, t.ty, t.ts, rng, depthAlpha);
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

      // Ochre + green rock wash
      const ctx = layers.detail;
      ctx.save();
      trace(ctx);
      const g = ctx.createLinearGradient(rx, ry - h * 0.6, rx, ry + h * 0.4);
      g.addColorStop(0, rgba(PALETTE.green.mid, 0.85));
      g.addColorStop(0.55, rgba(PALETTE.ochre.mid, 0.88));
      g.addColorStop(1, rgba(PALETTE.ochre.dark, 0.78));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();

      // Facet shadow & crisp ink contour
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
        const h = rng.range(10, 22);
        const bend = rng.range(-8, 10);
        ctx.strokeStyle = rng.chance(0.5)
          ? rgba(PALETTE.ink.dark, rng.range(0.45, 0.72))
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

  // Tranquil Song silk water tone & fine horizontal gongbi ripple strokes (江水淡染与细波纹)
  function renderRiverWater(layers, W, H, seed) {
    const { createRNG, createNoise } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(seed + 555);
    const noise = createNoise(seed + 556);

    // Very subtle cool mineral-tinted water veil over the lower bay & open river stretches
    const ctx = layers.ochre;
    ctx.save();
    const wg = ctx.createLinearGradient(0, H * 0.48, 0, H);
    wg.addColorStop(0, rgba('#789488', 0));
    wg.addColorStop(0.28, rgba('#7b968a', 0.1));
    wg.addColorStop(0.65, rgba('#6e8c84', 0.14));
    wg.addColorStop(1, rgba('#607a73', 0.18));
    ctx.fillStyle = wg;
    ctx.fillRect(0, H * 0.48, W, H * 0.52);
    ctx.restore();

    // Subtle soft turquoise-ochre shoreline water reflections beneath mountain bays
    const reflBands = [
      { x: 240, y: 1110, rx: 280, ry: 42, col: '#4a766d', a: 0.14 },
      { x: 1580, y: 955, rx: 320, ry: 48, col: '#3e6f68', a: 0.16 },
      { x: 2880, y: 970, rx: 380, ry: 52, col: '#3a6b65', a: 0.16 },
      { x: 3860, y: 985, rx: 360, ry: 45, col: '#4b786c', a: 0.14 },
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

    // Fine Song-style delicate undulating horizontal water ripples (水波细纹)
    const dctx = layers.detail;
    dctx.save();
    // Place ripples in the open water zones (far left expanse, central bay, lower foreground water, right entrance)
    const waterZones = [
      { x0: 30, x1: 1120, y0: 760, y1: 1245, density: 1.0 },
      { x0: 1580, x1: 2740, y0: 780, y1: 1245, density: 1.15 },
      { x0: 2740, x1: 4370, y0: 985, y1: 1245, density: 0.95 },
      { x0: 3820, x1: 4380, y0: 760, y1: 1020, density: 0.85 },
    ];

    for (let z = 0; z < waterZones.length; z++) {
      const zone = waterZones[z];
      const count = Math.floor(((zone.x1 - zone.x0) * (zone.y1 - zone.y0)) / 3400 * zone.density);
      for (let i = 0; i < count; i++) {
        const rx = rng.range(zone.x0, zone.x1);
        const ry = rng.range(zone.y0, zone.y1);
        const depthT = (ry - 720) / (H - 720);
        const len = rng.range(18, 52) * (0.65 + 0.55 * depthT);
        const amp = rng.range(0.6, 1.8) * (0.6 + 0.5 * depthT);
        const freq = rng.range(0.14, 0.24);
        const light = rng.chance(0.45);

        dctx.strokeStyle = light
          ? rgba(PALETTE.silk.mistBright, rng.range(0.14, 0.3))
          : rgba(PALETTE.ink.mid, rng.range(0.1, 0.24));
        dctx.lineWidth = rng.range(0.55, 1.05);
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

  // Soft silk-colored horizontal valley mist band (烟岚云气) separating depth planes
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
    renderTreeGrove,
    renderShoreRocks,
    renderReeds,
    renderRiverWater,
    renderMistBand,
  };
})(window);
