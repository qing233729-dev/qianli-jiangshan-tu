// Northern Song gongbi timber architecture: Long Bridge & Cross-Pavilion, villages,
// watermill, mountain temple, wooden skiffs, tiny figures & vermilion tribute seals
(function (global) {
  'use strict';

  // Helper: authentic Song upturned sweeping eave roof (宋式歇山顶/攒尖顶飞檐)
  function drawSongRoof(ctx, cx, yBottom, width, height, opts = {}) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const {
      color = PALETTE.detail.roof,
      ridgeColor = PALETTE.detail.roofDark,
      eaveLift = 0.22,
      doubleEave = false,
      ridgeWidthRatio = 0.56,
    } = opts;

    const hw = width * 0.5;
    const rw = hw * ridgeWidthRatio;
    const lift = height * eaveLift;

    ctx.save();
    // Main roof slope body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - hw, yBottom - lift);
    ctx.quadraticCurveTo(cx - hw * 0.52, yBottom - height * 0.35, cx - rw, yBottom - height);
    ctx.lineTo(cx + rw, yBottom - height);
    ctx.quadraticCurveTo(cx + hw * 0.52, yBottom - height * 0.35, cx + hw, yBottom - lift);
    ctx.quadraticCurveTo(cx, yBottom + height * 0.12, cx - hw, yBottom - lift);
    ctx.closePath();
    ctx.fill();

    // Subtle tile ribbing lines (瓦垄)
    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.28);
    ctx.lineWidth = 0.65;
    const ribs = Math.max(5, Math.floor(width / 5.5));
    for (let i = 1; i < ribs; i++) {
      const u = (i / ribs) * 2 - 1;
      ctx.beginPath();
      ctx.moveTo(cx + u * rw, yBottom - height + 1);
      ctx.quadraticCurveTo(cx + u * hw * 0.72, yBottom - height * 0.38, cx + u * hw * 0.94, yBottom - lift * Math.abs(u) * 0.6);
      ctx.stroke();
    }

    // Main ridge beam & upturned corner eaves ink outline (正脊与飞檐)
    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.88);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx - rw - 2, yBottom - height);
    ctx.lineTo(cx + rw + 2, yBottom - height);
    ctx.stroke();

    // Crisp underside eave shadow
    ctx.strokeStyle = rgba(ridgeColor, 0.9);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - hw, yBottom - lift);
    ctx.quadraticCurveTo(cx, yBottom + height * 0.14, cx + hw, yBottom - lift);
    ctx.stroke();

    // Optional upper double eave (重檐)
    if (doubleEave) {
      drawSongRoof(ctx, cx, yBottom - height * 0.82, width * 0.66, height * 0.72, {
        color,
        ridgeColor,
        eaveLift: eaveLift * 1.15,
        doubleEave: false,
        ridgeWidthRatio: 0.44,
      });
    }
    ctx.restore();
  }

  // Tiny Song robed traveller / villager (点景高士/旅人 — iconic scale markers)
  function drawTinyFigure(ctx, x, y, scale = 1, robeColor = null) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const col = robeColor || PALETTE.detail.white;
    ctx.save();
    // Subtle ground shadow
    ctx.fillStyle = rgba(PALETTE.ink.deep, 0.25);
    ctx.beginPath();
    ctx.ellipse(x, y + 0.5, 2.2 * scale, 0.9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing robe silhouette
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - 1.9 * scale, y);
    ctx.lineTo(x - 1.1 * scale, y - 5.4 * scale);
    ctx.lineTo(x + 1.2 * scale, y - 5.4 * scale);
    ctx.lineTo(x + 2.1 * scale, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.75);
    ctx.lineWidth = 0.65 * scale;
    ctx.stroke();

    // Head & Song official/scholar cap
    ctx.fillStyle = PALETTE.ink.deep;
    ctx.beginPath();
    ctx.arc(x, y - 6.7 * scale, 1.35 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // THE CENTERPIECE: Iconic Long Trestle Bridge & Central Cross-Pavilion
  // (《千里江山图》最经典地标：长桥跨水与桥心十字水亭)
  // =========================================================================
  function renderIconicLongBridge(ctx, spec) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(spec.seed || 2026);
    const { xLeft, xRight, yDeck, pavX, waterY } = spec;

    // Gentle authentic angled/arched deck profile (略呈弯折拱起的长桥)
    function getDeckY(x) {
      const t = (x - xLeft) / (xRight - xLeft);
      const arch = Math.sin(t * Math.PI) * 14;
      // Subtle bend around the central pavilion just like the Palace Museum scroll
      const kink = Math.exp(-Math.pow((x - pavX) / 140, 2)) * 5;
      return yDeck - arch - kink;
    }

    ctx.save();

    // 1. Soft water reflections beneath bridge & pilings
    ctx.fillStyle = rgba(PALETTE.ink.wash, 0.14);
    ctx.beginPath();
    ctx.moveTo(xLeft, waterY + 2);
    for (let x = xLeft; x <= xRight; x += 20) {
      ctx.lineTo(x, waterY + 12 + Math.sin(x * 0.04) * 2);
    }
    ctx.lineTo(xRight, waterY + 2);
    ctx.closePath();
    ctx.fill();

    // 2. Dense rows of Song wooden trestle pilings (木桩桥墩) with water ripples
    const pierSpacing = 26;
    for (let x = xLeft + 14; x < xRight - 10; x += pierSpacing) {
      const dy = getDeckY(x);
      const nearPav = Math.abs(x - pavX) < 58;
      const pyBot = waterY + (nearPav ? 7 : 3) + rng.range(-1.5, 1.5);

      // Pair of sturdy timber pilings + cross-brace
      for (const dx of [-3.2, 3.2]) {
        ctx.strokeStyle = PALETTE.detail.timberDark;
        ctx.lineWidth = nearPav ? 2.4 : 1.9;
        ctx.beginPath();
        ctx.moveTo(x + dx, dy + 4);
        ctx.lineTo(x + dx * 1.15, pyBot);
        ctx.stroke();

        // Warm ochre timber highlight on left edge
        ctx.strokeStyle = rgba(PALETTE.ochre.light, 0.55);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x + dx - 0.7, dy + 4);
        ctx.lineTo(x + dx * 1.15 - 0.7, pyBot - 2);
        ctx.stroke();
      }
      // Horizontal timber crossbeam under deck
      ctx.strokeStyle = PALETTE.detail.timber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 5.5, dy + 10);
      ctx.lineTo(x + 5.5, dy + 10);
      ctx.stroke();

      // Delicate white & ink water-line ripples lapping around each pier
      ctx.strokeStyle = rgba(PALETTE.silk.mistBright, 0.42);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x - 9, pyBot + 1);
      ctx.quadraticCurveTo(x, pyBot + 2.5, x + 9, pyBot + 1);
      ctx.stroke();

      ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.35);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(x - 6, pyBot + 3);
      ctx.lineTo(x + 6, pyBot + 3);
      ctx.stroke();
    }

    // 3. Bridge timber deck (桥面木板)
    ctx.beginPath();
    ctx.moveTo(xLeft, getDeckY(xLeft));
    for (let x = xLeft + 8; x <= xRight; x += 8) ctx.lineTo(x, getDeckY(x));
    for (let x = xRight; x >= xLeft; x -= 8) ctx.lineTo(x, getDeckY(x) + 7);
    ctx.closePath();
    ctx.fillStyle = '#d8be89';
    ctx.fill();

    // Bridge deck side beam shadow
    ctx.beginPath();
    ctx.moveTo(xLeft, getDeckY(xLeft) + 4.5);
    for (let x = xLeft + 8; x <= xRight; x += 8) ctx.lineTo(x, getDeckY(x) + 4.5);
    for (let x = xRight; x >= xLeft; x -= 8) ctx.lineTo(x, getDeckY(x) + 8.5);
    ctx.closePath();
    ctx.fillStyle = PALETTE.detail.timber;
    ctx.fill();

    // Fine wooden balustrade railings along both sides of the deck (木质护栏)
    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.78);
    ctx.lineWidth = 1.05;
    // Upper rail
    ctx.beginPath();
    for (let x = xLeft; x <= xRight; x += 8) {
      const y = getDeckY(x) - 5.5;
      if (x === xLeft) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Deck edge ink line
    ctx.beginPath();
    for (let x = xLeft; x <= xRight; x += 8) {
      const y = getDeckY(x) + 0.5;
      if (x === xLeft) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Vertical railing posts
    ctx.lineWidth = 0.85;
    for (let x = xLeft + 6; x < xRight; x += 11) {
      if (Math.abs(x - pavX) < 42) continue;
      const y = getDeckY(x);
      ctx.beginPath();
      ctx.moveTo(x, y - 5.5);
      ctx.lineTo(x, y + 1.5);
      ctx.stroke();
    }

    // 4. Tiny bridge travellers strolling across (桥上行人)
    const walkerXs = [xLeft + 85, xLeft + 110, xLeft + 215, pavX - 75, pavX + 95, pavX + 185, xRight - 90];
    const robeCols = [PALETTE.detail.white, '#d9c497', '#a85a44', '#6d8d87', PALETTE.detail.white];
    for (let i = 0; i < walkerXs.length; i++) {
      const wx = walkerXs[i];
      if (wx > xLeft + 20 && wx < xRight - 20) {
        drawTinyFigure(ctx, wx, getDeckY(wx) - 1, 0.92, robeCols[i % robeCols.length]);
      }
    }

    // 5. Central Cross-Roofed Water Pavilion (桥心十字歇山顶水亭 — THE CROWN JEWEL!)
    const py = getDeckY(pavX);
    // Extended pavilion platform deck over water
    ctx.fillStyle = '#d3b882';
    ctx.fillRect(pavX - 46, py - 2, 92, 9);
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(pavX - 46, py - 2, 92, 9);

    // Warm translucent interior shadow & pale lattice screens
    ctx.fillStyle = rgba('#3a2a1d', 0.45);
    ctx.fillRect(pavX - 34, py - 28, 68, 26);

    // Iconic Northern Song vermilion-ochre wooden columns (朱柱)
    const cols = [-34, -14, 14, 34];
    for (let i = 0; i < cols.length; i++) {
      ctx.strokeStyle = PALETTE.detail.pillarRed;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pavX + cols[i], py - 1);
      ctx.lineTo(pavX + cols[i], py - 29);
      ctx.stroke();

      ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.55);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(pavX + cols[i] + 1.2, py - 1);
      ctx.lineTo(pavX + cols[i] + 1.2, py - 29);
      ctx.stroke();
    }

    // Ornamental timber railing across pavilion front
    ctx.strokeStyle = PALETTE.detail.pillarRed;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pavX - 44, py - 8);
    ctx.lineTo(pavX + 44, py - 8);
    ctx.stroke();

    // Two tiny figures resting inside the pavilion overlooking the river
    drawTinyFigure(ctx, pavX - 4, py - 2, 0.95, PALETTE.detail.white);
    drawTinyFigure(ctx, pavX + 7, py - 2, 0.92, '#c5925d');

    // Cross-shaped Song double-eave roof (十字重檐歇山顶)
    // Lower flanking wing eaves
    drawSongRoof(ctx, pavX, py - 26, 108, 22, {
      color: PALETTE.detail.roofBlue,
      ridgeColor: PALETTE.detail.roofDark,
      eaveLift: 0.24,
      ridgeWidthRatio: 0.62,
    });
    // Central cross gable rising prominently above the wing eaves
    drawSongRoof(ctx, pavX, py - 37, 68, 24, {
      color: PALETTE.detail.roof,
      ridgeColor: PALETTE.ink.deep,
      eaveLift: 0.28,
      ridgeWidthRatio: 0.32,
    });
    // Roof finial (宝顶)
    ctx.fillStyle = PALETTE.ink.deep;
    ctx.beginPath();
    ctx.arc(pavX, py - 62.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Single Song Dynasty cottage / house (临水茅舍/粉墙黛瓦民居)
  function drawCottage(ctx, x, y, scale, style, rng) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const w = 36 * scale * rng.range(0.85, 1.22);
    const h = 16 * scale;
    const roofH = 14 * scale;

    ctx.save();
    // Stone foundation terrace
    ctx.fillStyle = rgba(PALETTE.ochre.dark, 0.72);
    ctx.fillRect(x - w * 0.54, y - 2 * scale, w * 1.08, 4.5 * scale);

    // Whitewashed plaster walls (粉墙 — luminous mineral white!)
    ctx.fillStyle = PALETTE.detail.wall;
    ctx.fillRect(x - w * 0.46, y - h, w * 0.92, h);

    // Side wall gentle shadow for 3D perspective
    ctx.fillStyle = PALETTE.detail.wallShadow;
    ctx.fillRect(x + w * 0.16, y - h, w * 0.3, h);

    // Exposed dark Song timber frame posts & beams (穿斗木构)
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = Math.max(0.8, 1.2 * scale);
    ctx.strokeRect(x - w * 0.46, y - h, w * 0.92, h);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.14, y - h);
    ctx.lineTo(x - w * 0.14, y);
    ctx.moveTo(x + w * 0.16, y - h);
    ctx.lineTo(x + w * 0.16, y);
    // Doorway & lattice window
    ctx.stroke();

    ctx.fillStyle = rgba(PALETTE.ink.deep, 0.72);
    ctx.fillRect(x - w * 0.08, y - h * 0.62, w * 0.16, h * 0.62);
    ctx.fillStyle = rgba(PALETTE.detail.timber, 0.75);
    ctx.fillRect(x - w * 0.36, y - h * 0.65, w * 0.14, h * 0.32);

    // Roof: either slate tile (黛瓦) or warm thatched roof (茅草顶)
    const roofCol =
      style === 'thatch'
        ? '#9d8252'
        : style === 'blue'
        ? PALETTE.detail.roofBlue
        : PALETTE.detail.roof;

    drawSongRoof(ctx, x, y - h + 1.5 * scale, w * 1.24, roofH, {
      color: roofCol,
      ridgeColor: style === 'thatch' ? PALETTE.ochre.dark : PALETTE.ink.deep,
      eaveLift: style === 'thatch' ? 0.08 : 0.22,
      ridgeWidthRatio: 0.62,
    });

    ctx.restore();
  }

  // Waterside Village Courtyard Cluster (临水村落与院落)
  function renderVillageCluster(ctx, spec) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(spec.seed || 606);
    const { x, y, scale = 1.0, houses = 4, style = 'mixed', hasCourtyardWall = true, hasWaterwheel = false } = spec;

    ctx.save();
    // Optional courtyard enclosure wall (青瓦粉墙院落)
    if (hasCourtyardWall) {
      const cw = 92 * scale;
      const ch = 10 * scale;
      ctx.fillStyle = PALETTE.detail.wall;
      ctx.fillRect(x - cw * 0.5, y - ch + 5 * scale, cw, ch);
      ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.75);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x - cw * 0.5, y - ch + 5 * scale, cw, ch);
      // Dark tile wall coping
      ctx.fillStyle = PALETTE.detail.roofDark;
      ctx.fillRect(x - cw * 0.52, y - ch + 3 * scale, cw * 1.04, 2.8 * scale);
    }

    // Place houses staggered naturally in depth
    const list = [];
    for (let i = 0; i < houses; i++) {
      const offsetU = houses === 1 ? 0 : (i / (houses - 1)) - 0.5;
      const hx = x + offsetU * 88 * scale + rng.range(-10, 10) * scale;
      const hy = y + rng.range(-14, 10) * scale;
      const hs = scale * rng.range(0.84, 1.12);
      const st = style === 'mixed' ? (rng.chance(0.42) ? 'thatch' : rng.chance(0.5) ? 'blue' : 'tile') : style;
      list.push({ hx, hy, hs, st });
    }
    list.sort((a, b) => a.hy - b.hy);

    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      drawCottage(ctx, h.hx, h.hy, h.hs, h.st, rng);
    }

    // Authentic Song wooden watermill wheel beside river cottage (水磨水车 — signature detail in the painting!)
    if (hasWaterwheel) {
      const wx = x + 56 * scale;
      const wy = y + 6 * scale;
      const r = 13 * scale;
      ctx.save();
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.arc(wx, wy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.0 * scale;
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.cos(ang) * (r + 2 * scale), wy + Math.sin(ang) * (r + 2 * scale));
        ctx.stroke();
      }
      // White water splash foam at base of wheel
      ctx.fillStyle = rgba(PALETTE.detail.foam, 0.72);
      ctx.beginPath();
      ctx.ellipse(wx, wy + r * 0.85, r * 0.9, 3.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tiny villagers outside the cottages
    for (let i = 0; i < 2; i++) {
      drawTinyFigure(
        ctx,
        x + rng.range(-34, 38) * scale,
        y + 8 * scale + rng.range(-2, 4) * scale,
        0.85 * scale,
        i === 0 ? PALETTE.detail.white : '#b46f45'
      );
    }
    ctx.restore();
  }

  // Hillside Song Pavilion / Cliffside Temple Complex (半山飞阁 / 招提寺宇)
  function renderMountainPavilion(ctx, spec) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const { x, y, scale = 1.0, isTemple = false } = spec;

    ctx.save();
    // Stone retaining wall terraced into cliffside
    const pw = (isTemple ? 74 : 40) * scale;
    const ph = 11 * scale;
    ctx.fillStyle = '#8b734e';
    ctx.beginPath();
    ctx.moveTo(x - pw * 0.56, y + ph);
    ctx.lineTo(x - pw * 0.5, y);
    ctx.lineTo(x + pw * 0.5, y);
    ctx.lineTo(x + pw * 0.56, y + ph);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.75);
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (isTemple) {
      // Flanking side wings
      for (const side of [-1, 1]) {
        const sx = x + side * 26 * scale;
        ctx.fillStyle = PALETTE.detail.wall;
        ctx.fillRect(sx - 11 * scale, y - 13 * scale, 22 * scale, 13 * scale);
        ctx.strokeStyle = PALETTE.detail.timberDark;
        ctx.lineWidth = 0.9;
        ctx.strokeRect(sx - 11 * scale, y - 13 * scale, 22 * scale, 13 * scale);
        drawSongRoof(ctx, sx, y - 12 * scale, 29 * scale, 11 * scale, {
          color: PALETTE.detail.roofBlue,
          eaveLift: 0.24,
        });
      }
    }

    // Main pavilion red columns & white balustrade
    const bw = (isTemple ? 34 : 26) * scale;
    const bh = (isTemple ? 20 : 17) * scale;
    ctx.fillStyle = rgba('#322418', 0.48);
    ctx.fillRect(x - bw * 0.44, y - bh, bw * 0.88, bh);

    const colOffsets = [-0.42, -0.15, 0.15, 0.42];
    for (let i = 0; i < colOffsets.length; i++) {
      ctx.strokeStyle = PALETTE.detail.pillarRed;
      ctx.lineWidth = 2.0 * scale;
      ctx.beginPath();
      ctx.moveTo(x + bw * colOffsets[i], y);
      ctx.lineTo(x + bw * colOffsets[i], y - bh);
      ctx.stroke();
    }

    // Double-eave upturned roof (重檐飞阁)
    drawSongRoof(ctx, x, y - bh + 2 * scale, bw * 1.65, 16 * scale, {
      color: PALETTE.detail.roofBlue,
      ridgeColor: PALETTE.ink.deep,
      eaveLift: 0.28,
      doubleEave: true,
      ridgeWidthRatio: isTemple ? 0.5 : 0.25,
    });

    ctx.restore();
  }

  // Winding ochre mountain footpath (盘山小径)
  function renderMountainPath(ctx, pts, width = 6.5) {
    const { PALETTE, rgba } = global.QLJS.palette;
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Warm ochre sandy path bed
    ctx.strokeStyle = rgba(PALETTE.ochre.sand, 0.78);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.stroke();

    // Subtle dark ink edge along lower path margin
    ctx.strokeStyle = rgba(PALETTE.ink.mid, 0.45);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y + width * 0.45);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y + width * 0.45);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Small arched wooden cove footbridge (溪谷拱桥)
  function renderArchedFootbridge(ctx, x1, y1, x2, y2, archH = 14) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 - archH;

    ctx.save();
    // Bridge deck arch
    ctx.strokeStyle = '#d4b882';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();

    // Underside dark timber beam
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 2.5);
    ctx.quadraticCurveTo(mx, my + 2.5, x2, y2 + 2.5);
    ctx.stroke();

    // Railings
    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.78);
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 4.5);
    ctx.quadraticCurveTo(mx, my - 4.5, x2, y2 - 4.5);
    ctx.stroke();
    ctx.restore();
  }

  // Traditional Song wooden fishing skiff / awning boat / distant sailboat (渔舟与远帆)
  function drawBoat(ctx, x, y, scale = 1.0, dir = 1, type = 'awning') {
    const { PALETTE, rgba } = global.QLJS.palette;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * scale, scale);

    // Soft water wake behind boat
    ctx.strokeStyle = rgba(PALETTE.silk.mistBright, 0.36);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-22, 2.5);
    ctx.quadraticCurveTo(-36, 4.5, -52, 3.2);
    ctx.moveTo(-18, 4.5);
    ctx.quadraticCurveTo(-32, 6.2, -44, 5.5);
    ctx.stroke();

    // Subtle reflection beneath hull
    ctx.fillStyle = rgba(PALETTE.ink.wash, 0.2);
    ctx.beginPath();
    ctx.ellipse(0, 4.5, 19, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Upturned slender wooden Song hull
    ctx.fillStyle = PALETTE.detail.timber;
    ctx.beginPath();
    ctx.moveTo(-22, -2.5);
    ctx.quadraticCurveTo(-12, 3.8, 0, 3.8);
    ctx.quadraticCurveTo(14, 3.6, 23, -3.5);
    ctx.quadraticCurveTo(12, -0.5, 0, -0.2);
    ctx.quadraticCurveTo(-11, -0.2, -22, -2.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.ink.deep;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (type === 'awning') {
      // Woven bamboo awning cabin (乌篷船篷)
      ctx.fillStyle = '#9e8457';
      ctx.beginPath();
      ctx.moveTo(-8, -0.5);
      ctx.quadraticCurveTo(-6, -10.5, 4, -10.5);
      ctx.quadraticCurveTo(9, -10.5, 10, -0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink.dark;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Standing boatman at stern with long sculling oar (摇橹渔翁)
      ctx.fillStyle = PALETTE.detail.white;
      ctx.fillRect(-15.5, -9, 3.2, 7);
      ctx.fillStyle = PALETTE.ink.deep;
      ctx.beginPath();
      ctx.arc(-13.9, -10.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      // Sculling oar
      ctx.strokeStyle = PALETTE.ink.dark;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-13, -7);
      ctx.lineTo(-24, 5.5);
      ctx.stroke();
    } else if (type === 'sail') {
      // Mast & translucent ribbed Song junk sail (风帆)
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(1, -34);
      ctx.stroke();

      ctx.fillStyle = rgba(PALETTE.detail.white, 0.88);
      ctx.beginPath();
      ctx.moveTo(1, -31);
      ctx.quadraticCurveTo(15, -21, 14, -6);
      ctx.lineTo(1, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.ink.mid, 0.72);
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Horizontal bamboo sail battens
      for (let b = -25; b <= -10; b += 5) {
        ctx.beginPath();
        ctx.moveTo(1, b);
        ctx.lineTo(12, b + 1.5);
        ctx.stroke();
      }
    } else {
      // Open fishing skiff with seated fisherman
      ctx.fillStyle = PALETTE.detail.white;
      ctx.fillRect(-3, -7, 3.5, 5.5);
      ctx.fillStyle = PALETTE.ink.deep;
      ctx.beginPath();
      ctx.arc(-1.2, -8.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      // Fishing pole
      ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.75);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(14, -14, 24, -4);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Hand-carved vermilion seal stamp (朱文 / 白文印章 — authentic handscroll tribute touch)
  function renderSeal(ctx, x, y, text, opts = {}) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const { size = 44, style = 'zhuwen', seed = 888 } = opts; // zhuwen = red ink border/text, baiwen = solid red with silk text
    const rng = createRNG(seed);

    ctx.save();
    ctx.translate(x, y);

    if (style === 'baiwen') {
      // Solid cinnabar stamp with slightly weathered carved edges
      ctx.fillStyle = rgba(PALETTE.detail.seal, 0.84);
      ctx.beginPath();
      ctx.roundRect(-size * 0.5, -size * 0.5, size, size, 3);
      ctx.fill();

      ctx.fillStyle = PALETTE.silk.warm;
      ctx.font = `700 ${Math.floor(size * 0.38)}px "KaiTi", "STKaiti", "FangSong", "Noto Serif SC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (text.length === 4) {
        // Traditional 2x2 vertical top-to-bottom right-to-left seal layout
        const off = size * 0.22;
        ctx.fillText(text[0], off, -off);
        ctx.fillText(text[1], off, off);
        ctx.fillText(text[2], -off, -off);
        ctx.fillText(text[3], -off, off);
      } else {
        ctx.fillText(text, 0, 1);
      }
    } else {
      // Zhuwen (朱文): crisp vermilion border & characters on raw silk
      ctx.strokeStyle = rgba(PALETTE.detail.seal, 0.86);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-size * 0.5, -size * 0.5, size, size, 3);
      ctx.stroke();

      ctx.fillStyle = rgba(PALETTE.detail.seal, 0.88);
      ctx.font = `700 ${Math.floor(size * 0.37)}px "KaiTi", "STKaiti", "FangSong", "Noto Serif SC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (text.length === 4) {
        const off = size * 0.22;
        ctx.fillText(text[0], off, -off);
        ctx.fillText(text[1], off, off);
        ctx.fillText(text[2], -off, -off);
        ctx.fillText(text[3], -off, off);
      } else {
        ctx.fillText(text, 0, 1);
      }
    }

    // Subtle antique dry-ink-pad stipple erosion so the seal looks genuinely hand-stamped on silk
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = rgba(PALETTE.silk.base, rng.range(0.18, 0.45));
      ctx.fillRect(
        rng.range(-size * 0.52, size * 0.52),
        rng.range(-size * 0.52, size * 0.52),
        rng.range(1, 2.8),
        rng.range(1, 2.8)
      );
    }
    ctx.restore();
  }

  global.QLJS = global.QLJS || {};
  global.QLJS.architecture = {
    drawSongRoof,
    drawTinyFigure,
    renderIconicLongBridge,
    renderVillageCluster,
    renderMountainPavilion,
    renderMountainPath,
    renderArchedFootbridge,
    drawBoat,
    renderSeal,
  };
})(window);
