// Northern Song gongbi timber architecture v2:
// Long Bridge & Cross-Pavilion w/ bridgehead gates & reflection, waterside stilt gallery,
// boat jetty, tiered Song pagoda & temple, bamboo fishing dip-net (渔罾), vignettes,
// boats, classical ink title colophon & vermilion seals
(function (global) {
  'use strict';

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
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - hw, yBottom - lift);
    ctx.quadraticCurveTo(cx - hw * 0.52, yBottom - height * 0.35, cx - rw, yBottom - height);
    ctx.lineTo(cx + rw, yBottom - height);
    ctx.quadraticCurveTo(cx + hw * 0.52, yBottom - height * 0.35, cx + hw, yBottom - lift);
    ctx.quadraticCurveTo(cx, yBottom + height * 0.12, cx - hw, yBottom - lift);
    ctx.closePath();
    ctx.fill();

    // Fine ceramic roof tile ribbing (瓦垄)
    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.28);
    ctx.lineWidth = 0.65;
    const ribs = Math.max(5, Math.floor(width / 5.2));
    for (let i = 1; i < ribs; i++) {
      const u = (i / ribs) * 2 - 1;
      ctx.beginPath();
      ctx.moveTo(cx + u * rw, yBottom - height + 1);
      ctx.quadraticCurveTo(cx + u * hw * 0.72, yBottom - height * 0.38, cx + u * hw * 0.94, yBottom - lift * Math.abs(u) * 0.6);
      ctx.stroke();
    }

    // Main ridge beam & upturned Chiwen finials (正脊与鸱吻)
    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.9);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx - rw - 2.5, yBottom - height - 1);
    ctx.lineTo(cx - rw, yBottom - height);
    ctx.lineTo(cx + rw, yBottom - height);
    ctx.lineTo(cx + rw + 2.5, yBottom - height - 1);
    ctx.stroke();

    ctx.strokeStyle = rgba(ridgeColor, 0.92);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - hw, yBottom - lift);
    ctx.quadraticCurveTo(cx, yBottom + height * 0.14, cx + hw, yBottom - lift);
    ctx.stroke();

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

  // Tiny Song robed figure with optional props ('parasol' | 'guqin' | 'pole' | 'staff')
  function drawTinyFigure(ctx, x, y, scale = 1, robeColor = null, prop = null) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const col = robeColor || PALETTE.detail.white;
    ctx.save();
    ctx.fillStyle = rgba(PALETTE.ink.deep, 0.25);
    ctx.beginPath();
    ctx.ellipse(x, y + 0.5, 2.2 * scale, 0.9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - 2.0 * scale, y);
    ctx.lineTo(x - 1.1 * scale, y - 5.6 * scale);
    ctx.lineTo(x + 1.2 * scale, y - 5.6 * scale);
    ctx.lineTo(x + 2.1 * scale, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.75);
    ctx.lineWidth = 0.65 * scale;
    ctx.stroke();

    ctx.fillStyle = PALETTE.ink.deep;
    ctx.beginPath();
    ctx.arc(x, y - 6.9 * scale, 1.38 * scale, 0, Math.PI * 2);
    ctx.fill();

    if (prop === 'parasol') {
      // Traditional Song bamboo oil-paper umbrella (执伞行旅)
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 0.7 * scale;
      ctx.beginPath();
      ctx.moveTo(x + 1.2 * scale, y - 4 * scale);
      ctx.lineTo(x + 2.5 * scale, y - 11.5 * scale);
      ctx.stroke();
      ctx.fillStyle = '#c89b52';
      ctx.beginPath();
      ctx.ellipse(x + 2.5 * scale, y - 11.2 * scale, 5.2 * scale, 1.8 * scale, -0.1, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink.dark;
      ctx.lineWidth = 0.65 * scale;
      ctx.stroke();
    } else if (prop === 'guqin') {
      // Attendant carrying wrapped silk guqin (携琴访友)
      ctx.strokeStyle = '#6f3e26';
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.moveTo(x - 4 * scale, y - 2.2 * scale);
      ctx.lineTo(x + 4.5 * scale, y - 6.8 * scale);
      ctx.stroke();
    } else if (prop === 'pole') {
      // Merchant carrying shoulder pole with baskets (挑担行商)
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 0.85 * scale;
      ctx.beginPath();
      ctx.moveTo(x - 5.5 * scale, y - 5.2 * scale);
      ctx.lineTo(x + 5.5 * scale, y - 5.2 * scale);
      ctx.stroke();
      ctx.fillStyle = '#9c7844';
      ctx.fillRect(x - 6.5 * scale, y - 3.6 * scale, 2.2 * scale, 2.2 * scale);
      ctx.fillRect(x + 4.3 * scale, y - 3.6 * scale, 2.2 * scale, 2.2 * scale);
    } else if (prop === 'staff') {
      // Wandering scholar with walking staff (策杖高士)
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 0.7 * scale;
      ctx.beginPath();
      ctx.moveTo(x + 2.2 * scale, y - 6.5 * scale);
      ctx.lineTo(x + 3.2 * scale, y + 0.5 * scale);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Decorative wooden Song bridgehead ceremonial archway (桥头木坊)
  function drawBridgeheadGate(ctx, x, yDeck) {
    const { PALETTE, rgba } = global.QLJS.palette;
    ctx.save();
    for (const dx of [-6, 6]) {
      ctx.strokeStyle = PALETTE.detail.pillarRed;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x + dx, yDeck + 2);
      ctx.lineTo(x + dx, yDeck - 21);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 9, yDeck - 17);
    ctx.lineTo(x + 9, yDeck - 17);
    ctx.stroke();
    drawSongRoof(ctx, x, yDeck - 19, 24, 8, {
      color: PALETTE.detail.roofBlue,
      ridgeColor: rgba(PALETTE.ink.deep, 0.9),
      eaveLift: 0.28,
      ridgeWidthRatio: 0.55,
    });
    ctx.restore();
  }

  // =========================================================================
  // THE CENTERPIECE: Iconic Long Trestle Bridge & Central Cross-Pavilion (v2)
  // =========================================================================
  function renderIconicLongBridge(ctx, spec) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(spec.seed || 2026);
    const { xLeft, xRight, yDeck, pavX, waterY } = spec;

    function getDeckY(x) {
      const t = (x - xLeft) / (xRight - xLeft);
      const arch = Math.sin(t * Math.PI) * 14;
      const kink = Math.exp(-Math.pow((x - pavX) / 140, 2)) * 5;
      return yDeck - arch - kink;
    }

    ctx.save();

    // 1. Soft water reflection of bridge deck & central Cross-Pavilion (桥亭水中倒影)
    ctx.fillStyle = rgba(PALETTE.ink.wash, 0.14);
    ctx.beginPath();
    ctx.moveTo(xLeft, waterY + 2);
    for (let x = xLeft; x <= xRight; x += 20) ctx.lineTo(x, waterY + 13 + Math.sin(x * 0.04) * 2);
    ctx.lineTo(xRight, waterY + 2);
    ctx.closePath();
    ctx.fill();

    // Shimmering inverted reflection of central pavilion roof & red columns
    for (let ry = 0; ry < 44; ry += 3.2) {
      const f = ry / 44;
      const sway = Math.sin(ry * 0.45) * 3.5;
      const w = (1 - f * 0.48) * 96;
      ctx.fillStyle = ry < 18 ? rgba(PALETTE.detail.pillarRed, 0.12 * (1 - f)) : rgba(PALETTE.detail.roofBlue, 0.16 * (1 - f));
      ctx.fillRect(pavX - w * 0.5 + sway, waterY + 8 + ry, w, 2.0);
    }

    // 2. Dense wooden trestle pilings (木桩桥墩) with water-line lapping ripples
    const pierSpacing = 26;
    for (let x = xLeft + 14; x < xRight - 10; x += pierSpacing) {
      const dy = getDeckY(x);
      const nearPav = Math.abs(x - pavX) < 58;
      const pyBot = waterY + (nearPav ? 7 : 3) + rng.range(-1.5, 1.5);

      for (const dx of [-3.2, 3.2]) {
        ctx.strokeStyle = PALETTE.detail.timberDark;
        ctx.lineWidth = nearPav ? 2.5 : 1.9;
        ctx.beginPath();
        ctx.moveTo(x + dx, dy + 4);
        ctx.lineTo(x + dx * 1.15, pyBot);
        ctx.stroke();

        ctx.strokeStyle = rgba(PALETTE.ochre.light, 0.55);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x + dx - 0.7, dy + 4);
        ctx.lineTo(x + dx * 1.15 - 0.7, pyBot - 2);
        ctx.stroke();
      }
      // Diagonal timber X-brace on piers beneath the heavy central pavilion
      if (nearPav) {
        ctx.strokeStyle = rgba(PALETTE.detail.timber, 0.78);
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(x - 4, dy + 11);
        ctx.lineTo(x + 4, pyBot - 4);
        ctx.stroke();
      }

      ctx.strokeStyle = PALETTE.detail.timber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 5.5, dy + 10);
      ctx.lineTo(x + 5.5, dy + 10);
      ctx.stroke();

      ctx.strokeStyle = rgba(PALETTE.silk.mistBright, 0.45);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x - 10, pyBot + 1);
      ctx.quadraticCurveTo(x, pyBot + 2.6, x + 10, pyBot + 1);
      ctx.stroke();

      ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.35);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(x - 6.5, pyBot + 3.2);
      ctx.lineTo(x + 6.5, pyBot + 3.2);
      ctx.stroke();
    }

    // 3. Bridge timber deck & planks
    ctx.beginPath();
    ctx.moveTo(xLeft, getDeckY(xLeft));
    for (let x = xLeft + 8; x <= xRight; x += 8) ctx.lineTo(x, getDeckY(x));
    for (let x = xRight; x >= xLeft; x -= 8) ctx.lineTo(x, getDeckY(x) + 7);
    ctx.closePath();
    ctx.fillStyle = '#d8be89';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(xLeft, getDeckY(xLeft) + 4.5);
    for (let x = xLeft + 8; x <= xRight; x += 8) ctx.lineTo(x, getDeckY(x) + 4.5);
    for (let x = xRight; x >= xLeft; x -= 8) ctx.lineTo(x, getDeckY(x) + 8.5);
    ctx.closePath();
    ctx.fillStyle = PALETTE.detail.timber;
    ctx.fill();

    // Wooden balustrade railings
    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.78);
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    for (let x = xLeft; x <= xRight; x += 8) {
      const y = getDeckY(x) - 5.5;
      if (x === xLeft) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let x = xLeft; x <= xRight; x += 8) {
      const y = getDeckY(x) + 0.5;
      if (x === xLeft) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.lineWidth = 0.85;
    for (let x = xLeft + 6; x < xRight; x += 11) {
      if (Math.abs(x - pavX) < 42) continue;
      const y = getDeckY(x);
      ctx.beginPath();
      ctx.moveTo(x, y - 5.5);
      ctx.lineTo(x, y + 1.5);
      ctx.stroke();
    }

    // 4. Bridgehead wooden ceremonial gates anchoring both ends
    drawBridgeheadGate(ctx, xLeft + 10, getDeckY(xLeft + 10));
    drawBridgeheadGate(ctx, xRight - 10, getDeckY(xRight - 10));

    // 5. Storytelling Song bridge travellers (携琴访友 · 执伞行旅 · 挑担行商 · 策杖高士)
    const walkers = [
      { x: xLeft + 74, col: PALETTE.detail.white, prop: 'staff' },
      { x: xLeft + 92, col: '#6d8d87', prop: 'guqin' },
      { x: xLeft + 198, col: '#b87248', prop: 'pole' },
      { x: pavX - 82, col: PALETTE.detail.white, prop: 'parasol' },
      { x: pavX + 86, col: '#d9c497', prop: null },
      { x: pavX + 102, col: '#a85a44', prop: 'staff' },
      { x: pavX + 204, col: '#6d8d87', prop: 'pole' },
      { x: xRight - 72, col: PALETTE.detail.white, prop: 'parasol' },
    ];
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      if (w.x > xLeft + 24 && w.x < xRight - 24) {
        drawTinyFigure(ctx, w.x, getDeckY(w.x) - 1, 0.94, w.col, w.prop);
      }
    }

    // 6. Central Cross-Roofed Water Pavilion (桥心十字重檐歇山顶水亭)
    const py = getDeckY(pavX);
    ctx.fillStyle = '#d3b882';
    ctx.fillRect(pavX - 48, py - 2, 96, 9.5);
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(pavX - 48, py - 2, 96, 9.5);

    ctx.fillStyle = rgba('#3a2a1d', 0.46);
    ctx.fillRect(pavX - 35, py - 29, 70, 27);

    // Subtle wooden lattice frieze & Song Dougong bracket dots under eaves (斗拱雀替)
    ctx.fillStyle = rgba('#b58b4e', 0.85);
    for (let dx = -36; dx <= 36; dx += 9) {
      ctx.fillRect(pavX + dx - 1.5, py - 29, 3, 2.5);
    }

    const cols = [-35, -14, 14, 35];
    for (let i = 0; i < cols.length; i++) {
      ctx.strokeStyle = PALETTE.detail.pillarRed;
      ctx.lineWidth = 2.7;
      ctx.beginPath();
      ctx.moveTo(pavX + cols[i], py - 1);
      ctx.lineTo(pavX + cols[i], py - 30);
      ctx.stroke();

      ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.55);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(pavX + cols[i] + 1.3, py - 1);
      ctx.lineTo(pavX + cols[i] + 1.3, py - 30);
      ctx.stroke();
    }

    ctx.strokeStyle = PALETTE.detail.pillarRed;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(pavX - 46, py - 8.5);
    ctx.lineTo(pavX + 46, py - 8.5);
    ctx.stroke();

    // Scholars enjoying river breeze inside the pavilion
    drawTinyFigure(ctx, pavX - 6, py - 2, 0.96, PALETTE.detail.white, null);
    drawTinyFigure(ctx, pavX + 6, py - 2, 0.94, '#c5925d', null);
    drawTinyFigure(ctx, pavX + 24, py - 2, 0.9, '#6e8c84', 'staff');

    // Cross-shaped Song double-eave roof
    drawSongRoof(ctx, pavX, py - 27, 112, 23, {
      color: PALETTE.detail.roofBlue,
      ridgeColor: PALETTE.detail.roofDark,
      eaveLift: 0.25,
      ridgeWidthRatio: 0.62,
    });
    drawSongRoof(ctx, pavX, py - 38, 70, 25, {
      color: PALETTE.detail.roof,
      ridgeColor: PALETTE.ink.deep,
      eaveLift: 0.29,
      ridgeWidthRatio: 0.32,
    });
    // Ornamental bronze roof finial (宝顶)
    ctx.fillStyle = PALETTE.ink.deep;
    ctx.beginPath();
    ctx.arc(pavX, py - 64.5, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Overhanging Song Waterside Stilt Pavilion & Covered Gallery (临水长廊水榭)
  function renderWatersideGallery(ctx, spec) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const { x, y, waterY, scale = 1.0, dir = 1 } = spec;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * scale, scale);

    // Timber pilings standing in the river cove
    const pilings = [-32, -16, 0, 16, 32, 46];
    for (let i = 0; i < pilings.length; i++) {
      const px = pilings[i];
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(px, 2);
      ctx.lineTo(px, (waterY - y) / scale + 6);
      ctx.stroke();
    }

    // Raised wooden veranda deck
    ctx.fillStyle = '#d3b882';
    ctx.fillRect(-38, -2, 92, 6);
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-38, -2, 92, 6);

    // Covered gallery walkway wing (长廊)
    ctx.fillStyle = rgba('#3b2c1e', 0.42);
    ctx.fillRect(-34, -17, 46, 15);
    for (const cx of [-34, -20, -6, 8]) {
      ctx.strokeStyle = PALETTE.detail.pillarRed;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, -1);
      ctx.lineTo(cx, -18);
      ctx.stroke();
    }
    drawSongRoof(ctx, -13, -16, 56, 12, {
      color: PALETTE.detail.roof,
      ridgeColor: PALETTE.ink.deep,
      eaveLift: 0.2,
      ridgeWidthRatio: 0.72,
    });

    // Two-story waterside gazebo pavilion at the overhanging tip (临水重檐水榭)
    ctx.fillStyle = PALETTE.detail.wall;
    ctx.fillRect(14, -22, 30, 20);
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 1.0;
    ctx.strokeRect(14, -22, 30, 20);
    // Warm red columns on upper floor overlooking river
    for (const cx of [16, 29, 42]) {
      ctx.strokeStyle = PALETTE.detail.pillarRed;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx, -1);
      ctx.lineTo(cx, -24);
      ctx.stroke();
    }
    drawSongRoof(ctx, 29, -22, 46, 14, {
      color: PALETTE.detail.roofBlue,
      ridgeColor: PALETTE.ink.deep,
      eaveLift: 0.26,
      doubleEave: true,
      ridgeWidthRatio: 0.42,
    });

    drawTinyFigure(ctx, -14, -2, 0.85, PALETTE.detail.white, null);
    drawTinyFigure(ctx, 28, -2, 0.85, '#c48d56', null);

    ctx.restore();
  }

  // Wooden riverside boat jetty / landing dock (木栈码头)
  function renderBoatDock(ctx, x, y, length, dir = 1) {
    const { PALETTE, rgba } = global.QLJS.palette;
    ctx.save();
    const xEnd = x + dir * length;
    // Wooden pier posts
    const steps = Math.max(4, Math.floor(length / 12));
    for (let i = 0; i <= steps; i++) {
      const px = x + ((xEnd - x) * i) / steps;
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + 11);
      ctx.stroke();
      ctx.strokeStyle = rgba(PALETTE.silk.mistBright, 0.35);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(px - 5, y + 11.5);
      ctx.lineTo(px + 5, y + 11.5);
      ctx.stroke();
    }
    // Dock timber deck planks
    ctx.fillStyle = '#cfa96e';
    ctx.fillRect(Math.min(x, xEnd), y - 2, length, 4.5);
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 1.0;
    ctx.strokeRect(Math.min(x, xEnd), y - 2, length, 4.5);

    // Tiny boatman standing on pier
    drawTinyFigure(ctx, x + dir * length * 0.68, y - 2, 0.88, '#d9c598', 'pole');
    ctx.restore();
  }

  // Authentic Northern Song bamboo lever fishing dip-net (临水渔罾 — classic Song genre vignette!)
  function renderDipNet(ctx, x, y, scale = 1.0, dir = 1) {
    const { PALETTE, rgba } = global.QLJS.palette;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * scale, scale);

    // Small bamboo shelter shed on shore
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-22, -13);
    ctx.moveTo(-10, 0);
    ctx.lineTo(-10, -14);
    ctx.stroke();
    drawSongRoof(ctx, -16, -12, 20, 7, { color: '#9c8252', eaveLift: 0.08, ridgeWidthRatio: 0.65 });

    // Seated fisherman pulling lever
    drawTinyFigure(ctx, -15, 0, 0.86, PALETTE.detail.white, null);

    // Long bamboo lever arm extending gracefully out over the water
    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(18, -22);
    ctx.stroke();

    // Fulcrum cross-posts
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(0, -13);
    ctx.lineTo(4, 2);
    ctx.stroke();

    // Square hanging bamboo net frame dipped into water (罾网)
    ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.78);
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(18, -22);
    ctx.lineTo(18, -11);
    // Four bowed bamboo net ribs
    ctx.moveTo(18, -11);
    ctx.quadraticCurveTo(8, -6, 6, 4);
    ctx.moveTo(18, -11);
    ctx.quadraticCurveTo(28, -6, 30, 4);
    ctx.moveTo(18, -11);
    ctx.quadraticCurveTo(14, -4, 13, 6);
    ctx.moveTo(18, -11);
    ctx.quadraticCurveTo(22, -4, 23, 6);
    ctx.stroke();

    // Delicate translucent mesh net pouch touching water surface
    ctx.fillStyle = rgba(PALETTE.ink.light, 0.22);
    ctx.beginPath();
    ctx.moveTo(6, 4);
    ctx.quadraticCurveTo(18, 9, 30, 4);
    ctx.lineTo(23, 0);
    ctx.lineTo(13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.52);
    ctx.lineWidth = 0.6;
    ctx.stroke();

    // Subtle concentric water ripples around net
    ctx.strokeStyle = rgba(PALETTE.silk.mistBright, 0.42);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(18, 6, 16, 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // Tiered Song Dynasty Timber Pagoda (山巅古塔 — perched above cliffside monastery!)
  function renderPagoda(ctx, x, y, scale = 1.0, stories = 5) {
    const { PALETTE, rgba } = global.QLJS.palette;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Stone base pedestal
    ctx.fillStyle = '#8e7752';
    ctx.fillRect(-13, -4, 26, 6);
    ctx.strokeStyle = PALETTE.ink.deep;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(-13, -4, 26, 6);

    let curY = -4;
    for (let s = 0; s < stories; s++) {
      const f = 1 - s * 0.13;
      const bw = 18 * f;
      const bh = 9.5 * (0.95 - s * 0.05);
      // Story body with red pillars & white plaster wall
      ctx.fillStyle = PALETTE.detail.wall;
      ctx.fillRect(-bw * 0.5, curY - bh, bw, bh);
      ctx.strokeStyle = PALETTE.detail.pillarRed;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-bw * 0.5, curY - bh, bw, bh);
      // Dark arched window opening
      ctx.fillStyle = rgba(PALETTE.ink.deep, 0.72);
      ctx.fillRect(-1.8, curY - bh * 0.65, 3.6, bh * 0.55);

      // Sweeping upturned octagonal roof tier
      drawSongRoof(ctx, 0, curY - bh + 1.5, bw * 1.65, 7.5 * f, {
        color: PALETTE.detail.roofBlue,
        ridgeColor: PALETTE.ink.deep,
        eaveLift: 0.32,
        ridgeWidthRatio: 0.42,
      });

      curY -= bh + 4.8 * f;
    }

    // Slender bronze pagoda spire (塔刹)
    ctx.strokeStyle = PALETTE.ink.deep;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, curY);
    ctx.lineTo(0, curY - 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ochre.light;
    ctx.beginPath();
    ctx.arc(0, curY - 6, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCottage(ctx, x, y, scale, style, rng) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const w = 36 * scale * rng.range(0.85, 1.22);
    const h = 16 * scale;
    const roofH = 14 * scale;

    ctx.save();
    ctx.fillStyle = rgba(PALETTE.ochre.dark, 0.72);
    ctx.fillRect(x - w * 0.54, y - 2 * scale, w * 1.08, 4.5 * scale);

    ctx.fillStyle = PALETTE.detail.wall;
    ctx.fillRect(x - w * 0.46, y - h, w * 0.92, h);

    ctx.fillStyle = PALETTE.detail.wallShadow;
    ctx.fillRect(x + w * 0.16, y - h, w * 0.3, h);

    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = Math.max(0.8, 1.2 * scale);
    ctx.strokeRect(x - w * 0.46, y - h, w * 0.92, h);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.14, y - h);
    ctx.lineTo(x - w * 0.14, y);
    ctx.moveTo(x + w * 0.16, y - h);
    ctx.lineTo(x + w * 0.16, y);
    ctx.stroke();

    ctx.fillStyle = rgba(PALETTE.ink.deep, 0.72);
    ctx.fillRect(x - w * 0.08, y - h * 0.62, w * 0.16, h * 0.62);
    ctx.fillStyle = rgba(PALETTE.detail.timber, 0.75);
    ctx.fillRect(x - w * 0.36, y - h * 0.65, w * 0.14, h * 0.32);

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

  function renderVillageCluster(ctx, spec) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(spec.seed || 606);
    const {
      x,
      y,
      scale = 1.0,
      houses = 4,
      style = 'mixed',
      hasCourtyardWall = true,
      hasWaterwheel = false,
      hasBambooFence = false,
    } = spec;

    ctx.save();
    if (hasCourtyardWall) {
      const cw = 94 * scale;
      const ch = 10 * scale;
      ctx.fillStyle = PALETTE.detail.wall;
      ctx.fillRect(x - cw * 0.5, y - ch + 5 * scale, cw, ch);
      ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.75);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x - cw * 0.5, y - ch + 5 * scale, cw, ch);
      ctx.fillStyle = PALETTE.detail.roofDark;
      ctx.fillRect(x - cw * 0.52, y - ch + 3 * scale, cw * 1.04, 2.8 * scale);
    }

    const list = [];
    for (let i = 0; i < houses; i++) {
      const offsetU = houses === 1 ? 0 : i / (houses - 1) - 0.5;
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

    // Charming rustic bamboo picket fence (柴扉竹篱) around fishing village cottages
    if (hasBambooFence) {
      ctx.strokeStyle = rgba(PALETTE.detail.timberDark, 0.72);
      ctx.lineWidth = 0.9;
      const fx0 = x - 52 * scale;
      const fx1 = x + 52 * scale;
      const fy = y + 8 * scale;
      ctx.beginPath();
      ctx.moveTo(fx0, fy - 4 * scale);
      ctx.lineTo(fx1, fy - 4 * scale);
      for (let fx = fx0; fx <= fx1; fx += 6 * scale) {
        ctx.moveTo(fx, fy - 6 * scale);
        ctx.lineTo(fx, fy + 1 * scale);
      }
      ctx.stroke();
    }

    if (hasWaterwheel) {
      const wx = x + 56 * scale;
      const wy = y + 6 * scale;
      const r = 13.5 * scale;
      ctx.save();
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 1.9 * scale;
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
      ctx.fillStyle = rgba(PALETTE.detail.foam, 0.74);
      ctx.beginPath();
      ctx.ellipse(wx, wy + r * 0.85, r * 0.95, 3.4 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tiny villagers outside the cottages
    const props = ['staff', 'pole', null];
    for (let i = 0; i < 3; i++) {
      drawTinyFigure(
        ctx,
        x + rng.range(-42, 42) * scale,
        y + 8 * scale + rng.range(-2, 4) * scale,
        0.86 * scale,
        i === 0 ? PALETTE.detail.white : i === 1 ? '#b46f45' : '#6f8e86',
        props[i]
      );
    }
    ctx.restore();
  }

  function renderMountainPavilion(ctx, spec) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const { x, y, scale = 1.0, isTemple = false, hasPagoda = false } = spec;

    ctx.save();
    // Optional Song Pagoda rising above the temple terrace
    if (hasPagoda) {
      renderPagoda(ctx, x + 46 * scale, y - 4 * scale, scale * 0.95, 5);
    }

    const pw = (isTemple ? 82 : 42) * scale;
    const ph = 12 * scale;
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

    // Stone masonry block lines on retaining terrace
    ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.35);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x - pw * 0.52, y + ph * 0.5);
    ctx.lineTo(x + pw * 0.52, y + ph * 0.5);
    ctx.stroke();

    // Short carved stone stair steps descending terrace front
    ctx.fillStyle = '#d3bc90';
    for (let s = 0; s < 4; s++) {
      ctx.fillRect(x - 6 * scale, y + s * 3.1 * scale, 12 * scale, 2.5 * scale);
    }

    if (isTemple) {
      for (const side of [-1, 1]) {
        const sx = x + side * 28 * scale;
        ctx.fillStyle = PALETTE.detail.wall;
        ctx.fillRect(sx - 12 * scale, y - 14 * scale, 24 * scale, 14 * scale);
        ctx.strokeStyle = PALETTE.detail.timberDark;
        ctx.lineWidth = 0.9;
        ctx.strokeRect(sx - 12 * scale, y - 14 * scale, 24 * scale, 14 * scale);
        drawSongRoof(ctx, sx, y - 13 * scale, 31 * scale, 11.5 * scale, {
          color: PALETTE.detail.roofBlue,
          eaveLift: 0.25,
        });
      }
    }

    const bw = (isTemple ? 36 : 27) * scale;
    const bh = (isTemple ? 21 : 17.5) * scale;
    ctx.fillStyle = rgba('#322418', 0.48);
    ctx.fillRect(x - bw * 0.44, y - bh, bw * 0.88, bh);

    const colOffsets = [-0.42, -0.15, 0.15, 0.42];
    for (let i = 0; i < colOffsets.length; i++) {
      ctx.strokeStyle = PALETTE.detail.pillarRed;
      ctx.lineWidth = 2.1 * scale;
      ctx.beginPath();
      ctx.moveTo(x + bw * colOffsets[i], y);
      ctx.lineTo(x + bw * colOffsets[i], y - bh);
      ctx.stroke();
    }

    // Tiny scholars admiring scenery from the hillside pavilion
    drawTinyFigure(ctx, x - 3 * scale, y - 1, 0.82 * scale, PALETTE.detail.white, null);
    if (isTemple) drawTinyFigure(ctx, x + 5 * scale, y - 1, 0.8 * scale, '#c78c50', null);

    drawSongRoof(ctx, x, y - bh + 2 * scale, bw * 1.68, 16.5 * scale, {
      color: PALETTE.detail.roofBlue,
      ridgeColor: PALETTE.ink.deep,
      eaveLift: 0.29,
      doubleEave: true,
      ridgeWidthRatio: isTemple ? 0.5 : 0.25,
    });

    ctx.restore();
  }

  function renderMountainPath(ctx, pts, width = 6.5) {
    const { PALETTE, rgba } = global.QLJS.palette;
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = rgba(PALETTE.ochre.sand, 0.8);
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

    ctx.strokeStyle = rgba(PALETTE.ink.mid, 0.46);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y + width * 0.45);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y + width * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  function renderArchedFootbridge(ctx, x1, y1, x2, y2, archH = 14) {
    const { PALETTE, rgba } = global.QLJS.palette;
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 - archH;

    ctx.save();
    ctx.strokeStyle = '#d4b882';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.detail.timberDark;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 2.5);
    ctx.quadraticCurveTo(mx, my + 2.5, x2, y2 + 2.5);
    ctx.stroke();

    ctx.strokeStyle = rgba(PALETTE.ink.deep, 0.78);
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 4.5);
    ctx.quadraticCurveTo(mx, my - 4.5, x2, y2 - 4.5);
    ctx.stroke();

    // Wandering scholar crossing the cove footbridge!
    drawTinyFigure(ctx, mx - 2, (y1 + y2) * 0.5 - archH * 0.52 - 1, 0.88, PALETTE.detail.white, 'staff');
    ctx.restore();
  }

  function drawBoat(ctx, x, y, scale = 1.0, dir = 1, type = 'awning') {
    const { PALETTE, rgba } = global.QLJS.palette;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * scale, scale);

    ctx.strokeStyle = rgba(PALETTE.silk.mistBright, 0.38);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-22, 2.5);
    ctx.quadraticCurveTo(-36, 4.5, -54, 3.2);
    ctx.moveTo(-18, 4.5);
    ctx.quadraticCurveTo(-32, 6.2, -46, 5.5);
    ctx.stroke();

    ctx.fillStyle = rgba(PALETTE.ink.wash, 0.22);
    ctx.beginPath();
    ctx.ellipse(0, 4.5, 19, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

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

      ctx.fillStyle = PALETTE.detail.white;
      ctx.fillRect(-15.5, -9, 3.2, 7);
      ctx.fillStyle = PALETTE.ink.deep;
      ctx.beginPath();
      ctx.arc(-13.9, -10.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink.dark;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-13, -7);
      ctx.lineTo(-24, 5.5);
      ctx.stroke();
    } else if (type === 'sail') {
      ctx.strokeStyle = PALETTE.detail.timberDark;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(1, -35);
      ctx.stroke();

      ctx.fillStyle = rgba(PALETTE.detail.white, 0.9);
      ctx.beginPath();
      ctx.moveTo(1, -32);
      ctx.quadraticCurveTo(15.5, -21, 14.5, -6);
      ctx.lineTo(1, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.ink.mid, 0.72);
      ctx.lineWidth = 0.85;
      ctx.stroke();

      for (let b = -26; b <= -10; b += 5) {
        ctx.beginPath();
        ctx.moveTo(1, b);
        ctx.lineTo(12.5, b + 1.5);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = PALETTE.detail.white;
      ctx.fillRect(-3, -7, 3.5, 5.5);
      ctx.fillStyle = PALETTE.ink.deep;
      ctx.beginPath();
      ctx.arc(-1.2, -8.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.ink.dark, 0.75);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(14, -14, 24, -4);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Classical vertical Song-style ink colophon inscription (卷尾题识)
  function renderInscription(ctx, x, y, columns, seed = 505) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(seed);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let c = 0; c < columns.length; c++) {
      const col = columns[c];
      const cx = x - c * (col.spacingX || 32);
      const fontSize = col.size || 20;
      const stepY = col.stepY || fontSize * 1.24;
      ctx.font = `${col.weight || 500} ${fontSize}px "KaiTi", "STKaiti", "FangSong", "Noto Serif SC", serif`;

      for (let i = 0; i < col.text.length; i++) {
        const ch = col.text[i];
        const py = y + (col.offsetY || 0) + i * stepY;
        const inkAlpha = (col.alpha || 0.72) * rng.range(0.86, 1.0);
        ctx.fillStyle = rgba(PALETTE.ink.dark, inkAlpha);
        ctx.fillText(ch, cx + rng.range(-0.6, 0.6), py);
      }
    }
    ctx.restore();
  }

  function renderSeal(ctx, x, y, text, opts = {}) {
    const { createRNG } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const { size = 44, style = 'zhuwen', seed = 888 } = opts;
    const rng = createRNG(seed);

    ctx.save();
    ctx.translate(x, y);

    if (style === 'baiwen') {
      ctx.fillStyle = rgba(PALETTE.detail.seal, 0.85);
      ctx.beginPath();
      ctx.roundRect(-size * 0.5, -size * 0.5, size, size, 3);
      ctx.fill();

      ctx.fillStyle = PALETTE.silk.warm;
      ctx.font = `700 ${Math.floor(size * 0.38)}px "KaiTi", "STKaiti", "FangSong", "Noto Serif SC", serif`;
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
    } else {
      ctx.strokeStyle = rgba(PALETTE.detail.seal, 0.87);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-size * 0.5, -size * 0.5, size, size, 3);
      ctx.stroke();

      ctx.fillStyle = rgba(PALETTE.detail.seal, 0.89);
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
    renderWatersideGallery,
    renderBoatDock,
    renderDipNet,
    renderPagoda,
    renderVillageCluster,
    renderMountainPavilion,
    renderMountainPath,
    renderArchedFootbridge,
    drawBoat,
    renderInscription,
    renderSeal,
  };
})(window);
