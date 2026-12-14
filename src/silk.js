// Procedural aged Northern Song silk substrate (古绢本底 · 经纬丝纹 · 茶褐包浆 · 展卷折痕)
(function (global) {
  'use strict';

  function renderSilkLayer(ctx, W, H, seed) {
    const { createRNG, createNoise } = global.QLJS.prng;
    const { PALETTE, rgba } = global.QLJS.palette;
    const rng = createRNG(seed + 101);
    const noise = createNoise(seed + 202);

    // 1. Warm aged silk vertical base gradient (slightly deeper tea-brown along scroll top/bottom borders)
    const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
    baseGrad.addColorStop(0.0, '#b99c66');
    baseGrad.addColorStop(0.06, '#c7ab75');
    baseGrad.addColorStop(0.28, '#cfb580');
    baseGrad.addColorStop(0.58, '#cbb07b');
    baseGrad.addColorStop(0.88, '#c3a670');
    baseGrad.addColorStop(1.0, '#b3945d');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Large-scale organic aged tea-patina clouds (900-year natural oxidation mottling)
    const stainCount = 95;
    for (let i = 0; i < stainCount; i++) {
      const x = rng.range(-100, W + 100);
      const y = rng.range(-60, H + 60);
      const rx = rng.range(140, 540);
      const ry = rng.range(80, 320);
      const warm = rng.chance(0.55);
      const col = warm ? PALETTE.silk.patina : PALETTE.silk.warm;
      const alpha = rng.range(0.04, 0.12);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rng.range(-0.35, 0.35));
      const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
      g.addColorStop(0, rgba(col, alpha));
      g.addColorStop(0.65, rgba(col, alpha * 0.45));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Orthogonal silk warp & weft weave pattern tile (经纬绢丝纹理)
    const tileSize = 128;
    const tile = document.createElement('canvas');
    tile.width = tileSize;
    tile.height = tileSize;
    const tctx = tile.getContext('2d');
    const img = tctx.createImageData(tileSize, tileSize);
    const d = img.data;

    for (let y = 0; y < tileSize; y++) {
      const weftBand = Math.sin(y * Math.PI * 0.5) * 0.5 + 0.5;
      const weftVar = noise.noise1(y * 0.37) * 6;
      for (let x = 0; x < tileSize; x++) {
        const warpBand = Math.sin(x * Math.PI * 0.5) * 0.5 + 0.5;
        const warpVar = noise.noise1(x * 0.41 + 40) * 5;
        const weave = (x + y) % 2 === 0 ? warpBand : weftBand;
        const micro = noise.noise2(x * 0.18, y * 0.18) * 8;
        const idx = (y * tileSize + x) * 4;
        const shade = (weave - 0.5) * 18 + weftVar * 0.45 + warpVar * 0.35 + micro * 0.45;
        if (shade >= 0) {
          d[idx] = 242;
          d[idx + 1] = 224;
          d[idx + 2] = 182;
          d[idx + 3] = Math.min(28, Math.floor(shade * 1.45));
        } else {
          d[idx] = 88;
          d[idx + 1] = 66;
          d[idx + 2] = 36;
          d[idx + 3] = Math.min(26, Math.floor(-shade * 1.35));
        }
      }
    }
    tctx.putImageData(img, 0, 0);

    const pat = ctx.createPattern(tile, 'repeat');
    ctx.save();
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 4. Subtle antique handscroll vertical rolling creases (绢卷微折痕)
    ctx.save();
    for (let x = 140; x < W - 120; x += rng.range(180, 390)) {
      const cx = x + rng.range(-30, 30);
      const a = rng.range(0.025, 0.065);
      ctx.strokeStyle = rgba('#6a4e28', a);
      ctx.lineWidth = rng.range(0.8, 1.8);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      for (let y = 80; y <= H; y += 80) {
        ctx.lineTo(cx + noise.noise1(y * 0.015 + cx) * 3.5, y);
      }
      ctx.stroke();

      // Tiny bright highlight right beside crease
      ctx.strokeStyle = rgba('#f0e0b6', a * 0.55);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + 1.4, 0);
      for (let y = 80; y <= H; y += 80) {
        ctx.lineTo(cx + 1.4 + noise.noise1(y * 0.015 + cx) * 3.5, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 5. Fine horizontal silk fiber streaks & subtle antique speckling
    ctx.save();
    for (let i = 0; i < 650; i++) {
      const x = rng.range(0, W);
      const y = rng.range(0, H);
      const len = rng.range(18, 95);
      ctx.strokeStyle = rng.chance(0.5)
        ? rgba('#7b5d34', rng.range(0.02, 0.06))
        : rgba('#ebd9af', rng.range(0.02, 0.06));
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + rng.range(-0.6, 0.6));
      ctx.stroke();
    }

    // Subtle tiny foxing spots
    for (let i = 0; i < 420; i++) {
      const x = rng.range(0, W);
      const y = rng.range(0, H);
      const r = rng.range(0.6, 2.1);
      ctx.fillStyle = rgba('#6f4f27', rng.range(0.03, 0.1));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 6. Subtle silk border edge darkening (装裱天头地脚边缘微暗)
    const topEdge = ctx.createLinearGradient(0, 0, 0, 42);
    topEdge.addColorStop(0, rgba('#684f29', 0.28));
    topEdge.addColorStop(1, rgba('#684f29', 0));
    ctx.fillStyle = topEdge;
    ctx.fillRect(0, 0, W, 42);

    const botEdge = ctx.createLinearGradient(0, H - 46, 0, H);
    botEdge.addColorStop(0, rgba('#684f29', 0));
    botEdge.addColorStop(1, rgba('#684f29', 0.3));
    ctx.fillStyle = botEdge;
    ctx.fillRect(0, H - 46, W, 46);

    // Fine traditional silk framing ruling lines near top/bottom edge (边线)
    ctx.save();
    ctx.strokeStyle = rgba('#7c5e34', 0.22);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(W, 12);
    ctx.moveTo(0, H - 12);
    ctx.lineTo(W, H - 12);
    ctx.stroke();
    ctx.restore();
  }

  global.QLJS = global.QLJS || {};
  global.QLJS.silk = { renderSilkLayer };
})(window);
