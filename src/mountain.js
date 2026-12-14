// Authentic Northern Song blue-green mountain engine (王希孟青绿山水技法：圆浑矾头 · 复峰叠障 · 披麻皴 · 赭绿青叠染)
(function (global) {
  'use strict';

  // Smooth bell-dome & asymmetrical shoulder ridge profile (ZERO triangular needle spikes!)
  function buildMountainProfile(spec, noise, rng) {
    const {
      xStart,
      xEnd,
      baseY,
      peaks, // [{ x, y, w, flat, skew, isHero, lean }]
      roughness = 0.85,
      step = 5,
      baseWave = 12,
    } = spec;

    const topPts = [];
    const span = xEnd - xStart;

    for (let x = xStart; x <= xEnd; x += step) {
      const u = (x - xStart) / span;
      // Gentle sweeping mountain skirt taper into horizon/water
      const edgeFade = Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
      const smoothEdge = edgeFade * edgeFade * (3 - 2 * edgeFade);

      // Smooth-max blend of rounded Song Dynasty mountain domes & broad rocky shoulders
      let sumExp = 0;
      let weightedH = 0;
      let maxH = 0;
      const kSmooth = 42; // Soft valley blending radius for natural saddles (山坳)

      for (let i = 0; i < peaks.length; i++) {
        const pk = peaks[i];
        const dx = x - pk.x;
        const skew = pk.skew || 0;
        const halfW = dx < 0 ? pk.w * (1 - skew * 0.32) : pk.w * (1 + skew * 0.32);
        const normD = Math.abs(dx) / Math.max(30, halfW);
        if (normD < 1.9) {
          // Sculpted rounded Northern Song dome (no needle spikes, no flat mesa clamp!)
          const power = pk.flat ? 1.82 : 1.65;
          const dome = Math.exp(-Math.pow(normD * 1.16, power));
          // Broad graceful foothills spur (延绵余脉)
          const skirt = Math.exp(-Math.pow(normD * 0.58, 2.0));
          const h = (baseY - pk.y) * (dome * 0.8 + skirt * 0.2);
          if (h > maxH) maxH = h;
          const wExp = Math.exp(h / kSmooth);
          sumExp += wExp;
          weightedH += h * wExp;
        }
      }

      // Smoothly blend individual lobes so peaks join in undulating organic Song ridges
      let baseElev = maxH > 0 ? Math.max(maxH, (weightedH / Math.max(1e-6, sumExp)) * 0.94 + maxH * 0.1) : 0;
      baseElev = Math.min(baseElev, maxH * 1.06);

      // Organic Song rocky crags & alum-head undulations (矾头起伏)
      const undul = noise.fbm1(x * 0.0095 + spec.seed * 0.17, 4) * 28 * roughness;
      const crag = (noise.ridged1(x * 0.019 + spec.seed * 0.31, 3) - 0.44) * 16 * roughness;
      const micro = noise.noise1(x * 0.055 + spec.seed) * 3.2 * roughness;

      const edgeWindow = Math.pow(smoothEdge, 0.52);
      const reliefScale = Math.min(1, baseElev / 80) * edgeWindow;
      const elevation = Math.max(0, baseElev * edgeWindow + (undul + crag + micro) * reliefScale);
      const y = baseY - elevation;
      topPts.push({ x, y, elev: elevation });
    }

    if (topPts[topPts.length - 1].x < xEnd) {
      topPts.push({ x: xEnd, y: baseY, elev: 0 });
    }
    topPts[0].y = baseY;
    topPts[0].elev = 0;
    topPts[topPts.length - 1].y = baseY;
    topPts[topPts.length - 1].elev = 0;

    // Undulating shoreline/base contour
    const botPts = [];
    for (let i = topPts.length - 1; i >= 0; i--) {
      const x = topPts[i].x;
      const u = (x - xStart) / span;
      const edge = Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
      const by = baseY + noise.fbm1(x * 0.008 + spec.seed * 1.7, 3) * baseWave * edge;
      botPts.push({ x, y: by });
    }

    // Locate sculpted summits & shoulder inflections along silhouette
    const summits = [];
    for (let i = 0; i < peaks.length; i++) {
      const pk = peaks[i];
      let bestIdx = 0;
      let bestY = Infinity;
      for (let j = 0; j < topPts.length; j++) {
        if (Math.abs(topPts[j].x - pk.x) < pk.w * 0.36 && topPts[j].y < bestY) {
          bestY = topPts[j].y;
          bestIdx = j;
        }
      }
      summits.push({
        x: topPts[bestIdx].x,
        y: topPts[bestIdx].y,
        elev: baseY - topPts[bestIdx].y,
        w: pk.w,
        lean: pk.lean !== undefined ? pk.lean : rng.range(-0.35, 0.35),
        isHero: !!pk.isHero,
      });
    }

    // Curving flowing internal mountain ridge folds (山势龙脉与折棱)
    const ridges = [];
    for (let i = 0; i < summits.length; i++) {
      const s = summits[i];
      if (s.elev < 36) continue;
      // Primary sinuous spine flowing down from summit
      const spine = [];
      const steps = Math.max(10, Math.floor(s.elev / 14));
      const drift = s.lean * s.elev * 0.92;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const sCurve = Math.sin(t * Math.PI * 1.25) * (s.lean >= 0 ? 24 : -24);
        const rx = s.x + drift * Math.pow(t, 1.1) + sCurve + noise.fbm1(t * 3.5 + i * 6.1 + spec.seed, 2) * 12 * t;
        const ry = s.y + (baseY - s.y) * Math.pow(t, 0.94);
        spine.push({ x: rx, y: ry, t });
      }
      ridges.push({ pts: spine, summit: s, primary: true });

      // Flowing side ridge ribs curving outward like real Song mountain drapery
      const branchCount = s.isHero ? 4 : s.elev > 150 ? 3 : 2;
      for (let b = 0; b < branchCount; b++) {
        const startT = rng.range(0.12, 0.52);
        const sIdx = Math.min(spine.length - 2, Math.floor(startT * spine.length));
        const origin = spine[sIdx];
        const dir = b % 2 === 0 ? -1 : 1;
        const bPts = [];
        const bSteps = Math.max(6, Math.floor((baseY - origin.y) / 20));
        const bSpanY = rng.range(0.45, 0.88) * (baseY - origin.y);
        const bSpanX = dir * (40 + s.w * rng.range(0.32, 0.62));
        for (let k = 0; k <= bSteps; k++) {
          const t = k / bSteps;
          const arch = Math.sin(t * Math.PI) * 10;
          const bx = origin.x + bSpanX * Math.pow(t, 0.92) + noise.noise1(t * 3 + b * 7 + i) * 7 * t;
          const by = origin.y + bSpanY * Math.pow(t, 1.08) - arch;
          bPts.push({ x: bx, y: by, t });
        }
        ridges.push({ pts: bPts, summit: s, primary: false, side: dir });
      }
    }

    let minY = baseY;
    for (let i = 0; i < topPts.length; i++) {
      if (topPts[i].y < minY) minY = topPts[i].y;
    }

    // Helper: query top Y at any x inside this mountain range
    function getTopYAt(xq) {
      if (xq <= xStart) return baseY;
      if (xq >= xEnd) return baseY;
      const fIdx = (xq - xStart) / step;
      const i0 = Math.max(0, Math.min(topPts.length - 2, Math.floor(fIdx)));
      const t = fIdx - i0;
      return topPts[i0].y * (1 - t) + topPts[i0 + 1].y * t;
    }

    return { topPts, botPts, summits, ridges, minY, baseY, xStart, xEnd, getTopYAt };
  }

  function traceMountainPath(ctx, profile) {
    const { topPts, botPts } = profile;
    ctx.beginPath();
    ctx.moveTo(topPts[0].x, topPts[0].y);
    for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
    for (let i = 0; i < botPts.length; i++) ctx.lineTo(botPts[i].x, botPts[i].y);
    ctx.closePath();
  }

  function eraseBehindMountain(ctx, profile, softFootPx) {
    ctx.save();
    traceMountainPath(ctx, profile);
    ctx.clip();
    ctx.globalCompositeOperation = 'destination-out';

    if (softFootPx > 0) {
      const g = ctx.createLinearGradient(0, profile.minY, 0, profile.baseY + 18);
      const footStart = Math.max(0.55, 1 - softFootPx / Math.max(80, profile.baseY - profile.minY));
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(footStart, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = 'rgba(0,0,0,1)';
    }
    ctx.fillRect(profile.xStart - 10, profile.minY - 10, profile.xEnd - profile.xStart + 20, profile.baseY - profile.minY + 45);
    ctx.restore();
  }

  // Paint an authentic anchored rocky ridge shoulder / overlapping crag (坡陀/矾头叠峦 — rooted down into mountain base!)
  function paintSubLobe(layers, cx, cy, rx, ry, baseY, cfg, depth, rng, noise, seed) {
    const { PALETTE, rgba, brushPath, cunfaStroke, mineralDab, mossDot } = global.QLJS.palette;
    const pts = [];
    const segs = 22;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const ang = Math.PI + u * Math.PI;
      const n = 1 + noise.fbm1(u * 4.5 + seed, 2) * 0.15;
      pts.push({
        x: cx + Math.cos(ang) * rx * n,
        y: cy + Math.sin(ang) * ry * n,
      });
    }

    const skirtBottom = Math.min(baseY + 8, cy + ry * 1.45);
    const trace = (c) => {
      c.beginPath();
      c.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
      // Taper flanks cleanly downward into the parent slope (NEVER a closed floating bubble!)
      c.lineTo(pts[pts.length - 1].x + rx * 0.22, skirtBottom);
      c.lineTo(pts[0].x - rx * 0.22, skirtBottom);
      c.closePath();
    };

    // Warm golden-ochre skirt radiating below this overlapping rocky shoulder
    {
      const ctx = layers.ochre;
      ctx.save();
      trace(ctx);
      const og = ctx.createLinearGradient(cx, cy - ry, cx, skirtBottom);
      og.addColorStop(0, rgba(PALETTE.ochre.light, 0));
      og.addColorStop(0.35, rgba(PALETTE.ochre.light, cfg.ochreAlpha * 0.45));
      og.addColorStop(0.72, rgba(PALETTE.ochre.mid, cfg.ochreAlpha * 0.72));
      og.addColorStop(1, rgba(PALETTE.ochre.rich, 0));
      ctx.fillStyle = og;
      ctx.fill();
      ctx.restore();
    }

    // Luminous malachite dome glaze fading seamlessly downward into ochre
    {
      const ctx = layers.green;
      ctx.save();
      trace(ctx);
      ctx.clip();
      const gg = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry * 0.85);
      gg.addColorStop(0, rgba(PALETTE.green.deep, cfg.greenAlpha * 0.78));
      gg.addColorStop(0.42, rgba(PALETTE.green.emerald, cfg.greenAlpha * 0.65));
      gg.addColorStop(0.78, rgba(PALETTE.green.light, cfg.greenAlpha * 0.28));
      gg.addColorStop(1, rgba(PALETTE.green.light, 0));
      ctx.fillStyle = gg;
      ctx.fillRect(cx - rx * 1.4, cy - ry * 1.2, rx * 2.8, ry * 2.4);
      ctx.restore();
    }

    // Gentle velvety azurite crest accent on upper rim only
    if (ry > 44) {
      const ctx = layers.blue;
      ctx.save();
      trace(ctx);
      ctx.clip();
      const bg = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry * 0.05);
      bg.addColorStop(0, rgba(PALETTE.blue.mid, cfg.blueAlpha * 0.56));
      bg.addColorStop(0.58, rgba(PALETTE.blue.light, cfg.blueAlpha * 0.24));
      bg.addColorStop(1, rgba(PALETTE.blue.light, 0));
      ctx.fillStyle = bg;
      ctx.fillRect(cx - rx * 1.3, cy - ry * 1.2, rx * 2.6, ry * 1.4);
      ctx.restore();
    }

    // Crisp Song contour outline + dense curved hemp-fiber cunfa strokes (披麻皴)
    {
      const ctx = layers.ink;
      brushPath(ctx, pts, {
        width: cfg.inkWidth * 0.82,
        color: PALETTE.ink.dark,
        alpha: cfg.inkAlpha * 0.74,
        taperStart: 0.18,
        taperEnd: 0.18,
        rng,
      });

      const strokeN = Math.max(7, Math.floor((rx / 10) * cfg.cunfaDensity));
      for (let s = 0; s < strokeN; s++) {
        const idx = rng.int(2, segs - 2);
        const p = pts[idx];
        const side = p.x >= cx ? 1 : -1;
        const len = rng.range(ry * 0.4, ry * 1.05);
        const ang = Math.PI * 0.5 + side * rng.range(0.16, 0.5);
        cunfaStroke(
          ctx,
          p.x + rng.range(-3, 3),
          p.y + rng.range(2, 8),
          p.x + Math.cos(ang) * len,
          p.y + Math.sin(ang) * len,
          {
            width: rng.range(0.65, 1.3),
            color: side > 0 ? PALETTE.ink.dark : PALETTE.ink.mid,
            alpha: cfg.inkAlpha * (side > 0 ? rng.range(0.22, 0.4) : rng.range(0.12, 0.24)),
            bend: side * rng.range(4, 11),
            rng,
          }
        );
      }
    }

    // Moss dots (苔点) tucked neatly along the upper rocky crest seam
    if (depth !== 'far' && rng.chance(0.82)) {
      const ctx = layers.blue;
      const clusters = rng.int(1, 3);
      for (let c = 0; c < clusters; c++) {
        const pt = pts[rng.int(4, segs - 4)];
        const dots = rng.int(3, 6);
        for (let d = 0; d < dots; d++) {
          mossDot(
            ctx,
            pt.x + rng.gauss(0, 7),
            pt.y + rng.range(1, 9),
            rng.range(1.6, 2.9) * cfg.mossScale,
            rng.range(-0.35, 0.35),
            rng.chance(0.55) ? PALETTE.ink.deep : PALETTE.blue.abyss,
            rng.range(0.52, 0.84)
          );
        }
      }
    }
  }

  // Master Song Dynasty multi-pass mountain painter
  function renderMountainRange(layers, spec, grainPattern) {
    const { createRNG, createNoise, clamp } = global.QLJS.prng;
    const { PALETTE, rgba, brushPath, cunfaStroke, mineralDab, mossDot } = global.QLJS.palette;

    const seed = spec.seed || 1000;
    const rng = createRNG(seed);
    const noise = createNoise(seed + 77);
    const depth = spec.depth || 'mid'; // 'far' | 'mid' | 'near'
    const lightDir = spec.lightDir !== undefined ? spec.lightDir : -1;
    const mistBase = spec.mistBase !== undefined ? spec.mistBase : depth === 'far' ? 88 : depth === 'mid' ? 44 : 0;

    const profile = buildMountainProfile(spec, noise, rng);
    const height = Math.max(40, profile.baseY - profile.minY);

    const cfg =
      depth === 'far'
        ? {
            inkAlpha: 0.28,
            inkWidth: 1.0,
            cunfaDensity: 0.35,
            ochreAlpha: 0.28,
            greenAlpha: 0.44,
            blueAlpha: 0.65,
            blueHeightRatio: 0.68,
            mossScale: 0.3,
            greenColors: [PALETTE.green.pale, PALETTE.green.light],
            blueColors: [PALETTE.blue.pale, PALETTE.blue.light],
          }
        : depth === 'mid'
        ? {
            inkAlpha: 0.8,
            inkWidth: 1.75,
            cunfaDensity: 1.15,
            ochreAlpha: 0.82,
            greenAlpha: 0.88,
            blueAlpha: 0.94,
            blueHeightRatio: 0.46,
            mossScale: 1.0,
            greenColors: [PALETTE.green.light, PALETTE.green.mid, PALETTE.green.deep],
            blueColors: [PALETTE.blue.light, PALETTE.blue.mid, PALETTE.blue.deep],
          }
        : {
            inkAlpha: 0.88,
            inkWidth: 1.95,
            cunfaDensity: 1.25,
            ochreAlpha: 0.88,
            greenAlpha: 0.9,
            blueAlpha: 0.82,
            blueHeightRatio: 0.32,
            mossScale: 1.15,
            greenColors: [PALETTE.green.light, PALETTE.green.mid, PALETTE.green.deep],
            blueColors: [PALETTE.blue.mid, PALETTE.blue.deep, PALETTE.blue.abyss],
          };

    // Occlude farther mountains cleanly
    eraseBehindMountain(layers.ink, profile, mistBase);
    eraseBehindMountain(layers.ochre, profile, mistBase);
    eraseBehindMountain(layers.green, profile, mistBase);
    eraseBehindMountain(layers.blue, profile, mistBase);
    if (depth !== 'far') eraseBehindMountain(layers.detail, profile, mistBase);

    // =========================================================================
    // LAYER 1: 素绢墨稿 (inkLayer) — Flowing Song contours & rich hemp-fiber cunfa
    // =========================================================================
    {
      const ctx = layers.ink;
      ctx.save();
      traceMountainPath(ctx, profile);
      ctx.clip();

      // 1a. Sculptural ink volume wash along shaded flanks of every ridge spine
      for (let r = 0; r < profile.ridges.length; r++) {
        const ridge = profile.ridges[r];
        const pts = ridge.pts;
        const shadowSide = -lightDir;
        const spread = (ridge.primary ? 58 : 30) * (depth === 'far' ? 0.7 : 1);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        for (let k = pts.length - 1; k >= 0; k--) {
          const w = spread * (0.25 + 0.95 * pts[k].t);
          ctx.lineTo(pts[k].x + shadowSide * w, pts[k].y + 12 * pts[k].t);
        }
        ctx.closePath();

        const g = ctx.createLinearGradient(
          pts[0].x,
          pts[0].y,
          pts[Math.floor(pts.length * 0.55)].x + shadowSide * spread,
          pts[pts.length - 1].y
        );
        const washA = (ridge.primary ? 0.22 : 0.14) * cfg.inkAlpha;
        g.addColorStop(0, rgba(PALETTE.ink.wash, washA * 1.15));
        g.addColorStop(0.55, rgba(PALETTE.ink.wash, washA * 0.52));
        g.addColorStop(1, rgba(PALETTE.ink.wash, 0));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
      }

      // 1b. Dense flowing hemp-fiber & lotus-leaf cunfa strokes (披麻皴 / 荷叶皴) draped along contours
      for (let r = 0; r < profile.ridges.length; r++) {
        const ridge = profile.ridges[r];
        const pts = ridge.pts;
        const shadowSide = -lightDir;
        const strokeCount = Math.floor((ridge.primary ? 48 : 22) * cfg.cunfaDensity);

        for (let s = 0; s < strokeCount; s++) {
          const idx = rng.int(0, pts.length - 2);
          const p = pts[idx];
          const pNext = pts[idx + 1];
          const slopeAngle = Math.atan2(pNext.y - p.y, pNext.x - p.x);

          const isUpper = p.t < 0.42;
          const offset = rng.range(1, isUpper ? 34 : 68) * shadowSide;
          const ox = p.x + offset + rng.range(-6, 6);
          const oy = p.y + rng.range(-5, 10);
          const len = isUpper ? rng.range(16, 38) : rng.range(30, 74);
          const ang = slopeAngle + shadowSide * rng.range(0.14, 0.48) + rng.range(-0.1, 0.1);

          cunfaStroke(ctx, ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len, {
            width: rng.range(0.7, isUpper ? 1.9 : 1.35) * (depth === 'far' ? 0.65 : 1),
            color: isUpper ? PALETTE.ink.dark : PALETTE.ink.mid,
            alpha: rng.range(0.16, isUpper ? 0.42 : 0.32) * cfg.inkAlpha,
            bend: shadowSide * rng.range(4, 12),
            rng,
          });
        }

        // Lit-side sparser contour texture strokes
        if (ridge.primary && depth !== 'far') {
          const litCount = Math.floor(20 * cfg.cunfaDensity);
          for (let s = 0; s < litCount; s++) {
            const idx = rng.int(1, pts.length - 2);
            const p = pts[idx];
            const ox = p.x + lightDir * rng.range(8, 48);
            const oy = p.y + rng.range(-4, 12);
            const len = rng.range(24, 54);
            const ang = Math.PI * 0.5 + lightDir * rng.range(0.25, 0.62);
            cunfaStroke(ctx, ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len, {
              width: rng.range(0.65, 1.15),
              color: PALETTE.ink.light,
              alpha: rng.range(0.14, 0.28) * cfg.inkAlpha,
              bend: lightDir * rng.range(4, 10),
              rng,
            });
          }
        }
      }

      // 1c. Sinuous internal ridge ink lines
      for (let r = 0; r < profile.ridges.length; r++) {
        const ridge = profile.ridges[r];
        brushPath(ctx, ridge.pts, {
          width: (ridge.primary ? 1.55 : 1.05) * (depth === 'far' ? 0.6 : 1),
          color: ridge.primary ? PALETTE.ink.dark : PALETTE.ink.mid,
          alpha: cfg.inkAlpha * (ridge.primary ? 0.68 : 0.46),
          taperStart: 0.12,
          taperEnd: 0.45,
          rng,
        });
      }

      ctx.restore();

      // Exterior contour line
      brushPath(ctx, profile.topPts, {
        width: cfg.inkWidth,
        color: depth === 'far' ? PALETTE.ink.light : PALETTE.ink.deep,
        alpha: cfg.inkAlpha * 0.9,
        taperStart: 0.1,
        taperEnd: 0.1,
        jitter: depth === 'far' ? 0.25 : 0.45,
        rng,
      });
    }

    // =========================================================================
    // LAYER 2: 赭石打底 (ochreLayer) — Luminous ochre earth base & sunlit folds
    // =========================================================================
    {
      const ctx = layers.ochre;
      ctx.save();
      traceMountainPath(ctx, profile);
      ctx.clip();

      const og = ctx.createLinearGradient(0, profile.minY, 0, profile.baseY + 12);
      og.addColorStop(0.0, rgba(PALETTE.ochre.light, cfg.ochreAlpha * 0.14));
      og.addColorStop(0.38, rgba(PALETTE.ochre.mid, cfg.ochreAlpha * 0.56));
      og.addColorStop(0.72, rgba(PALETTE.ochre.rich, cfg.ochreAlpha * 0.9));
      og.addColorStop(0.94, rgba(PALETTE.ochre.mid, cfg.ochreAlpha * 0.94));
      og.addColorStop(1.0, rgba(PALETTE.ochre.sand, cfg.ochreAlpha * (mistBase > 0 ? 0.12 : 0.85)));
      ctx.fillStyle = og;
      ctx.fillRect(profile.xStart - 5, profile.minY - 5, profile.xEnd - profile.xStart + 10, height + 30);

      const dabCount = Math.floor((profile.xEnd - profile.xStart) / (depth === 'far' ? 40 : 20));
      for (let i = 0; i < dabCount; i++) {
        const dx = rng.range(profile.xStart + 12, profile.xEnd - 12);
        const topY = profile.getTopYAt(dx);
        const elev = profile.baseY - topY;
        if (elev < 20) continue;
        const dy = topY + elev * rng.range(0.45, 0.96);
        mineralDab(
          ctx,
          dx,
          dy,
          rng.range(28, 78),
          rng.range(16, 44),
          rng.range(-0.35, 0.35),
          rng.chance(0.55) ? PALETTE.ochre.light : PALETTE.ochre.rich,
          cfg.ochreAlpha * rng.range(0.22, 0.45)
        );
      }
      ctx.restore();
    }

    // =========================================================================
    // LAYER 3: 石绿赋彩 (greenLayer) — Velvety Malachite Slopes
    // =========================================================================
    {
      const ctx = layers.green;
      ctx.save();
      traceMountainPath(ctx, profile);
      ctx.clip();

      const greenFootPts = [];
      for (let i = 0; i < profile.topPts.length; i++) {
        const tp = profile.topPts[i];
        const elev = profile.baseY - tp.y;
        const wave = noise.fbm1(tp.x * 0.012 + seed * 0.5, 3) * 0.16;
        const keepRatio = clamp((depth === 'near' ? 0.64 : 0.7) + wave, 0.42, 0.86);
        greenFootPts.push({ x: tp.x, y: tp.y + elev * keepRatio });
      }

      ctx.beginPath();
      ctx.moveTo(profile.topPts[0].x, profile.topPts[0].y);
      for (let i = 1; i < profile.topPts.length; i++) ctx.lineTo(profile.topPts[i].x, profile.topPts[i].y);
      for (let i = greenFootPts.length - 1; i >= 0; i--) ctx.lineTo(greenFootPts[i].x, greenFootPts[i].y);
      ctx.closePath();

      const gg = ctx.createLinearGradient(0, profile.minY, 0, profile.baseY);
      gg.addColorStop(0.0, rgba(cfg.greenColors[cfg.greenColors.length - 1], cfg.greenAlpha * 0.92));
      gg.addColorStop(0.48, rgba(cfg.greenColors[Math.min(1, cfg.greenColors.length - 1)], cfg.greenAlpha * 0.86));
      gg.addColorStop(0.8, rgba(cfg.greenColors[0], cfg.greenAlpha * 0.54));
      gg.addColorStop(1.0, rgba(cfg.greenColors[0], 0));
      ctx.fillStyle = gg;
      ctx.fill();

      const gDabs = Math.floor((profile.xEnd - profile.xStart) / (depth === 'far' ? 32 : 16));
      for (let i = 0; i < gDabs; i++) {
        const dx = rng.range(profile.xStart + 10, profile.xEnd - 10);
        const topY = profile.getTopYAt(dx);
        const elev = profile.baseY - topY;
        if (elev < 20) continue;
        const frac = rng.range(0.14, 0.72);
        const dy = topY + elev * frac;
        const col = frac > 0.46 ? PALETTE.green.light : rng.chance(0.5) ? PALETTE.green.emerald : PALETTE.green.mid;
        mineralDab(
          ctx,
          dx,
          dy,
          rng.range(48, 110),
          rng.range(34, 72),
          rng.range(-0.3, 0.3),
          col,
          cfg.greenAlpha * rng.range(0.11, 0.24)
        );
      }

      if (grainPattern) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = depth === 'far' ? 0.2 : 0.42;
        ctx.fillStyle = grainPattern;
        ctx.fillRect(profile.xStart, profile.minY, profile.xEnd - profile.xStart, height + 10);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    }

    // =========================================================================
    // LAYER 4: 石青点染 (blueLayer) — Rich Velvety Azurite Crowns
    // =========================================================================
    {
      const ctx = layers.blue;
      ctx.save();
      traceMountainPath(ctx, profile);
      ctx.clip();

      const blueBandPts = [];
      for (let i = 0; i < profile.topPts.length; i++) {
        const tp = profile.topPts[i];
        const elev = profile.baseY - tp.y;
        const wave = noise.fbm1(tp.x * 0.015 + seed * 1.1, 3) * 0.14;
        const heightBoost = clamp((elev - 110) / 360, 0, 0.22);
        const capRatio = clamp(cfg.blueHeightRatio + heightBoost + wave, 0.16, 0.76);
        blueBandPts.push({ x: tp.x, y: tp.y + elev * capRatio });
      }

      ctx.beginPath();
      ctx.moveTo(profile.topPts[0].x, profile.topPts[0].y);
      for (let i = 1; i < profile.topPts.length; i++) ctx.lineTo(profile.topPts[i].x, profile.topPts[i].y);
      for (let i = blueBandPts.length - 1; i >= 0; i--) ctx.lineTo(blueBandPts[i].x, blueBandPts[i].y);
      ctx.closePath();

      const bg = ctx.createLinearGradient(0, profile.minY, 0, profile.minY + height * 0.78);
      bg.addColorStop(0.0, rgba(cfg.blueColors[cfg.blueColors.length - 1], cfg.blueAlpha * 0.96));
      bg.addColorStop(0.45, rgba(cfg.blueColors[Math.min(1, cfg.blueColors.length - 1)], cfg.blueAlpha * 0.8));
      bg.addColorStop(0.8, rgba(cfg.blueColors[0], cfg.blueAlpha * 0.34));
      bg.addColorStop(1.0, rgba(cfg.blueColors[0], 0));
      ctx.fillStyle = bg;
      ctx.fill();

      // Broad velvety azurite mineral glazes along summit crowns (NO small polka-dot blotches!)
      for (let s = 0; s < profile.summits.length; s++) {
        const sm = profile.summits[s];
        if (sm.elev < 55) continue;
        const capDabs = Math.floor((sm.isHero ? 16 : 9) * (depth === 'far' ? 0.65 : 1));
        for (let k = 0; k < capDabs; k++) {
          const rx = sm.x + rng.gauss(0, sm.w * 0.36);
          const ry = sm.y + Math.abs(rng.gauss(0, sm.elev * (depth === 'far' ? 0.32 : 0.18)));
          const col =
            ry < sm.y + sm.elev * 0.22
              ? depth === 'far'
                ? PALETTE.blue.light
                : PALETTE.blue.deep
              : depth === 'far'
              ? PALETTE.blue.pale
              : PALETTE.blue.mid;
          mineralDab(
            ctx,
            rx,
            ry,
            rng.range(58, 125),
            rng.range(32, 68),
            rng.range(-0.25, 0.25),
            col,
            cfg.blueAlpha * rng.range(0.1, 0.2)
          );
        }
      }

      if (grainPattern) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = depth === 'far' ? 0.18 : 0.46;
        ctx.fillStyle = grainPattern;
        ctx.fillRect(profile.xStart, profile.minY, profile.xEnd - profile.xStart, height + 10);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }

      // Moss dots (苔点) along upper rocky crests & shoulders
      if (cfg.mossScale > 0.4) {
        for (let i = 6; i < profile.topPts.length - 6; i += rng.int(7, 15)) {
          const tp = profile.topPts[i];
          if (tp.elev < 50 || !rng.chance(0.62)) continue;
          const cluster = rng.int(3, 7);
          for (let c = 0; c < cluster; c++) {
            mossDot(
              ctx,
              tp.x + rng.gauss(0, 9),
              tp.y + rng.range(2, 14),
              rng.range(1.6, 3.1) * cfg.mossScale,
              rng.range(-0.4, 0.4),
              rng.chance(0.55) ? PALETTE.ink.deep : PALETTE.blue.abyss,
              rng.range(0.55, 0.86)
            );
          }
        }
      }
      ctx.restore();
    }

    // =========================================================================
    // LAYER 4B: Overlapping Song Sub-Lobes / Alum-Head Terraces (复峰坡陀叠石)
    // Creates the authentic interlocking golden-ochre + emerald + azurite folds!
    // =========================================================================
    if (depth !== 'far') {
      const lobeCount = Math.max(4, Math.floor((profile.xEnd - profile.xStart) / 145));
      const subLobes = [];
      for (let i = 0; i < lobeCount; i++) {
        const u = (i + 0.5 + rng.range(-0.28, 0.28)) / lobeCount;
        const lx = profile.xStart + (profile.xEnd - profile.xStart) * clamp(u, 0.12, 0.88);
        const topY = profile.getTopYAt(lx);
        const elev = profile.baseY - topY;
        if (elev < 85) continue;
        const ry = rng.range(36, Math.min(92, elev * 0.42));
        const rx = ry * rng.range(1.35, 2.2);
        const ly = topY + elev * rng.range(0.54, 0.86);
        subLobes.push({ lx, ly, rx, ry, s: seed + i * 31 });
      }
      subLobes.sort((a, b) => a.ly - b.ly);

      // Clip sub-lobes cleanly inside the parent mountain silhouette
      for (const key of ['ink', 'ochre', 'green', 'blue']) {
        layers[key].save();
        traceMountainPath(layers[key], profile);
        layers[key].clip();
      }
      for (let i = 0; i < subLobes.length; i++) {
        const lb = subLobes[i];
        paintSubLobe(layers, lb.lx, lb.ly, lb.rx, lb.ry, profile.baseY, cfg, depth, rng, noise, lb.s);
      }
      for (const key of ['ink', 'ochre', 'green', 'blue']) {
        layers[key].restore();
      }
    }

    // Crisp outer re-outline (复勾提神) on mid/near ranges
    if (depth !== 'far') {
      brushPath(layers.blue, profile.topPts, {
        width: cfg.inkWidth * 0.72,
        color: PALETTE.ink.deep,
        alpha: 0.48,
        taperStart: 0.1,
        taperEnd: 0.1,
        rng,
      });
    }

    // Softly feather bottom edge into valley mist across all layers when mistBase > 0
    if (mistBase > 0) {
      for (const key of ['ink', 'ochre', 'green', 'blue']) {
        const ctx = layers[key];
        ctx.save();
        traceMountainPath(ctx, profile);
        ctx.clip();
        ctx.globalCompositeOperation = 'destination-out';
        const mg = ctx.createLinearGradient(0, profile.baseY - mistBase * 1.15, 0, profile.baseY + 22);
        mg.addColorStop(0, 'rgba(0,0,0,0)');
        mg.addColorStop(1, 'rgba(0,0,0,0.96)');
        ctx.fillStyle = mg;
        ctx.fillRect(profile.xStart - 5, profile.baseY - mistBase * 1.15, profile.xEnd - profile.xStart + 10, mistBase * 1.3 + 30);
        ctx.restore();
      }
    }

    return profile;
  }

  // Organic elongated winding Song rocky spit / peninsula (长汀曲岸 — NOT flat round ovals!)
  function renderSandbar(layers, spec) {
    const { createRNG, createNoise } = global.QLJS.prng;
    const { PALETTE, rgba, brushPath, cunfaStroke, mineralDab } = global.QLJS.palette;
    const rng = createRNG(spec.seed || 777);
    const noise = createNoise((spec.seed || 777) + 19);

    const { x, y, rx, ry, greenCap = true, skew = 0 } = spec;
    const pts = [];
    const steps = 48;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Elongated tapering tips & irregular coves along shoreline
      const taper = 1 + 0.18 * Math.cos(a * 2 + skew);
      const cove = 1 + noise.fbm1(i * 0.28 + spec.seed, 3) * 0.28;
      // Gently sloped top bank, flatter natural water edge on bottom
      const py = sa < 0 ? sa * ry * 1.15 * (0.85 + 0.3 * Math.cos(a + skew)) : sa * ry * 0.48;
      pts.push({
        x: x + ca * rx * taper * cove,
        y: y + py * cove,
      });
    }

    const trace = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
    };

    for (const key of ['ink', 'ochre', 'green', 'blue']) {
      const ctx = layers[key];
      ctx.save();
      trace(ctx);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fill();
      ctx.restore();
    }

    // Warm ochre sandy shoreline gradient
    {
      const ctx = layers.ochre;
      ctx.save();
      trace(ctx);
      const g = ctx.createLinearGradient(x, y - ry * 1.1, x, y + ry * 0.55);
      g.addColorStop(0, rgba(PALETTE.ochre.light, 0.9));
      g.addColorStop(0.55, rgba(PALETTE.ochre.mid, 0.92));
      g.addColorStop(0.88, rgba(PALETTE.ochre.rich, 0.78));
      g.addColorStop(1, rgba(PALETTE.ochre.dark, 0.5));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }

    // Verdant malachite turf knolls along inner bank
    if (greenCap) {
      const ctx = layers.green;
      ctx.save();
      trace(ctx);
      ctx.clip();
      for (let i = 0; i < 14; i++) {
        mineralDab(
          ctx,
          x + rng.range(-rx * 0.68, rx * 0.68),
          y - ry * rng.range(0.1, 0.78),
          rng.range(rx * 0.16, rx * 0.36),
          rng.range(ry * 0.28, ry * 0.58),
          rng.range(-0.18, 0.18),
          rng.chance(0.55) ? PALETTE.green.light : PALETTE.green.mid,
          rng.range(0.32, 0.62)
        );
      }
      ctx.restore();
    }

    // Expressive ink bank contour + tiny shoreline slope cunfa strokes
    {
      const ctx = layers.ink;
      const topArc = pts.slice(Math.floor(steps * 0.5), steps).concat([pts[0]]);
      const botArc = pts.slice(0, Math.floor(steps * 0.52));
      brushPath(ctx, topArc, { width: 1.15, color: PALETTE.ink.mid, alpha: 0.55, rng });
      brushPath(ctx, botArc, { width: 1.5, color: PALETTE.ink.dark, alpha: 0.78, rng });
      for (let i = 4; i < topArc.length - 4; i += 4) {
        const p = topArc[i];
        cunfaStroke(ctx, p.x, p.y + 2, p.x + rng.range(-8, 10), p.y + rng.range(8, 16), {
          width: 0.75,
          color: PALETTE.ink.mid,
          alpha: 0.32,
          rng,
        });
      }
    }
  }

  // Organic rocky-cleft cascading Song waterfall (NO dark box — hugs actual mountain gorge naturally!)
  function renderWaterfall(layers, spec) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba, brushPath, mineralDab } = global.QLJS.palette;
    const rng = createRNG(spec.seed || 909);
    const { x, yTop, yBot, width = 20, tiers = 3 } = spec;

    const ctx = layers.detail;
    const totalH = yBot - yTop;

    // Subtle organic cleft ink framing lines on left & right rocky walls flanking the cascade
    brushPath(
      ctx,
      [
        { x: x - width * 0.75, y: yTop - 4 },
        { x: x - width * 0.9, y: yTop + totalH * 0.35 },
        { x: x - width * 1.15, y: yTop + totalH * 0.72 },
        { x: x - width * 1.35, y: yBot - 6 },
      ],
      { width: 1.8, color: PALETTE.ink.deep, alpha: 0.58, rng }
    );
    brushPath(
      ctx,
      [
        { x: x + width * 0.75, y: yTop - 4 },
        { x: x + width * 0.95, y: yTop + totalH * 0.38 },
        { x: x + width * 1.2, y: yTop + totalH * 0.75 },
        { x: x + width * 1.45, y: yBot - 6 },
      ],
      { width: 1.8, color: PALETTE.ink.deep, alpha: 0.58, rng }
    );

    // Subtle damp mineral blue-ink crevice shading softly feathered right beside the water (NOT a box!)
    for (let k = 0; k < 10; k++) {
      const f = k / 9;
      mineralDab(
        ctx,
        x + Math.sin(f * 3) * 5,
        yTop + f * totalH,
        width * (1.1 + f * 0.5),
        totalH * 0.14,
        0,
        PALETTE.blue.abyss,
        0.22
      );
    }

    // Winding multi-tiered mineral-white gongbi water cascade (工笔白丝飞瀑)
    let curY = yTop;
    let curX = x;
    for (let t = 0; t < tiers; t++) {
      const tierH = (totalH / tiers) * (t === tiers - 1 ? 1.05 : 0.96);
      const nextY = Math.min(yBot, curY + tierH);
      const nextX = curX + (t % 2 === 0 ? -9 : 11);
      const wTop = width * (0.58 + t * 0.18);
      const wBot = wTop * 1.32;

      // Soft white mineral water veil
      ctx.save();
      const wg = ctx.createLinearGradient(curX, curY, nextX, nextY);
      wg.addColorStop(0, rgba(PALETTE.detail.foam, 0.52));
      wg.addColorStop(0.22, rgba(PALETTE.detail.foam, 0.85));
      wg.addColorStop(0.75, rgba(PALETTE.detail.white, 0.82));
      wg.addColorStop(1, rgba(PALETTE.silk.mistBright, 0.25));
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(curX - wTop * 0.5, curY);
      ctx.quadraticCurveTo((curX + nextX) * 0.5 - wTop * 0.55, (curY + nextY) * 0.5, nextX - wBot * 0.5, nextY);
      ctx.lineTo(nextX + wBot * 0.5, nextY);
      ctx.quadraticCurveTo((curX + nextX) * 0.5 + wTop * 0.55, (curY + nextY) * 0.5, curX + wTop * 0.5, curY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Fine silk water threads
      const strands = 8 + t * 3;
      for (let s = 0; s < strands; s++) {
        const u = s / (strands - 1) - 0.5;
        const pts = [];
        for (let k = 0; k <= 7; k++) {
          const f = k / 7;
          const sx = curX + (nextX - curX) * f + u * (wTop + (wBot - wTop) * f) + Math.sin(f * Math.PI) * (t % 2 === 0 ? -2.5 : 2.5);
          const sy = curY + (nextY - curY) * f;
          pts.push({ x: sx, y: sy });
        }
        brushPath(ctx, pts, {
          width: rng.range(0.65, 1.35),
          color: s % 3 === 0 ? PALETTE.detail.foam : PALETTE.detail.white,
          alpha: rng.range(0.55, 0.9),
          taperStart: 0.2,
          taperEnd: 0.2,
          rng,
        });
      }

      // Soft mist wisp where water strikes stepping rocks
      for (let m = 0; m < 4; m++) {
        mineralDab(
          ctx,
          nextX + rng.range(-wBot * 0.75, wBot * 0.75),
          nextY + rng.range(-5, 6),
          rng.range(wBot * 0.5, wBot * 1.15),
          rng.range(9, 18),
          rng.range(-0.15, 0.15),
          PALETTE.silk.mistBright,
          rng.range(0.24, 0.48)
        );
      }

      curX = nextX;
      curY = nextY - 5;
    }

    // Gentle misty plunge pool veil
    for (let m = 0; m < 6; m++) {
      mineralDab(
        ctx,
        curX + rng.range(-width * 1.7, width * 1.7),
        yBot + rng.range(-6, 12),
        rng.range(24, 58),
        rng.range(11, 22),
        rng.range(-0.15, 0.15),
        PALETTE.silk.mistBright,
        rng.range(0.28, 0.52)
      );
    }

    return { x: curX, yTop, yBot, width };
  }

  global.QLJS = global.QLJS || {};
  global.QLJS.mountain = {
    renderMountainRange,
    renderSandbar,
    renderWaterfall,
  };
})(window);
