// High-resolution procedural Canvas 2D texture & bump-map generator for 《千里江山图》 3D
// Zero external images — generates authentic Song brushwork, wood grain, roof tiles,
// lattice screens, gongbi ink-outlined foliage cards, and Song traveller sprites!
(function (global) {
  'use strict';

  const { createRNG, createNoise } = global.QLJS3D.math;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function uploadTexture(gl, canvas, opts = {}) {
    const {
      repeat = true,
      mipmap = true,
      aniso = true,
      nearest = false,
    } = opts;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (mipmap && !nearest) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
    }
    if (aniso) {
      const ext = gl.getExtension('EXT_texture_filter_anisotropic');
      if (ext) {
        const maxA = Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4);
        gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, maxA);
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    return tex;
  }

  // 1. Tileable 512×512 Northern Song Hemp-Fiber & Axe-Cut Cunfa (披麻皴 / 斧劈皴) + Bump Map
  // Channels: R = ink stroke darkness, G = bump dX, B = bump dY, A = mineral crystal grain
  function createCunfaTexture(gl) {
    const S = 512;
    const hCanvas = makeCanvas(S, S);
    const hctx = hCanvas.getContext('2d');
    const rng = createRNG(111301);

    hctx.fillStyle = '#808080';
    hctx.fillRect(0, 0, S, S);

    // Tileable vertical/curved hemp-fiber brushwork grooves (披麻皴)
    for (let i = 0; i < 620; i++) {
      const x = rng.range(0, S);
      const y = rng.range(0, S);
      const len = rng.range(48, 165);
      const sway = rng.range(-18, 18);
      const w = rng.range(1.1, 3.6);
      const dark = rng.chance(0.68);
      const val = dark ? Math.floor(rng.range(24, 92)) : Math.floor(rng.range(148, 212));
      const a = rng.range(0.18, 0.56);

      // Draw wrapped across tile edges for seamless tiling
      for (const ox of [-S, 0, S]) {
        for (const oy of [-S, 0, S]) {
          const sx = x + ox, sy = y + oy;
          if (sx + 40 < 0 || sx - 40 > S || sy + len + 20 < 0 || sy - 20 > S) continue;
          hctx.strokeStyle = `rgba(${val},${val},${val},${a.toFixed(3)})`;
          hctx.lineWidth = w;
          hctx.lineCap = 'round';
          hctx.beginPath();
          hctx.moveTo(sx, sy);
          hctx.bezierCurveTo(
            sx + sway * 0.45, sy + len * 0.32,
            sx - sway * 0.35, sy + len * 0.68,
            sx + sway * 0.25, sy + len
          );
          hctx.stroke();
        }
      }
    }

    // Crisp fine dark ink scratch lines (干笔皴擦)
    for (let i = 0; i < 480; i++) {
      const x = rng.range(0, S);
      const y = rng.range(0, S);
      const len = rng.range(22, 85);
      const tilt = rng.range(-14, 14);
      const a = rng.range(0.16, 0.44);
      for (const ox of [-S, 0, S]) {
        for (const oy of [-S, 0, S]) {
          const sx = x + ox, sy = y + oy;
          if (sx + 25 < 0 || sx - 25 > S || sy + len < 0 || sy > S) continue;
          hctx.strokeStyle = `rgba(18,16,12,${a.toFixed(3)})`;
          hctx.lineWidth = rng.range(0.7, 1.6);
          hctx.beginPath();
          hctx.moveTo(sx, sy);
          hctx.quadraticCurveTo(sx + tilt * 0.5, sy + len * 0.5, sx + tilt, sy + len);
          hctx.stroke();
        }
      }
    }

    // Convert height canvas into packed [strokeInk, bumpDX, bumpDY, mineralGrain]
    const src = hctx.getImageData(0, 0, S, S).data;
    const outCanvas = makeCanvas(S, S);
    const octx = outCanvas.getContext('2d');
    const outImg = octx.createImageData(S, S);
    const dst = outImg.data;
    const noise = createNoise(111302);

    const getH = (x, y) => src[(((y & (S - 1)) * S + (x & (S - 1))) << 2)] / 255;

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const c = getH(x, y);
        const hL = getH(x - 1, y);
        const hR = getH(x + 1, y);
        const hU = getH(x, y - 1);
        const hD = getH(x, y + 1);
        const dx = Math.max(-1, Math.min(1, (hL - hR) * 3.8));
        const dy = Math.max(-1, Math.min(1, (hU - hD) * 3.8));
        // Dark ink strokes correspond to low height creases
        const ink = Math.max(0, Math.min(1, (0.52 - c) * 2.4));
        const grain = Math.max(0, Math.min(1, 0.5 + noise.noise2(x * 0.35, y * 0.35) * 0.32 + (rng.next() - 0.5) * 0.25));

        const idx = (y * S + x) << 2;
        dst[idx] = Math.round(ink * 255);
        dst[idx + 1] = Math.round((dx * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((dy * 0.5 + 0.5) * 255);
        dst[idx + 3] = Math.round(grain * 255);
      }
    }
    octx.putImageData(outImg, 0, 0);
    return uploadTexture(gl, outCanvas, { repeat: true, mipmap: true });
  }

  // 2. Architectural Material Atlas (512×512 — 2×2 quadrants):
  //   [0,0] Top-Left:     Warm Cedar Bridge Planks + Bevel Seams + Iron Nail Studs
  //   [1,0] Top-Right:    Corrugated Song Ceramic Roof Tiles (瓦垄)
  //   [0,1] Bottom-Left:  Song Wooden Lattice Screen Doors/Windows (格扇花窗) + White Plaster
  //   [1,1] Bottom-Right: Weathered Stone Masonry + Woven Thatch (upper half stone, lower half gilded plaque/wood)
  function createArchAtlas(gl) {
    const S = 512;
    const H = 256;
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    const rng = createRNG(111303);

    // === Quadrant [0,0]: Cedar Bridge Planks with Iron Nail Studs ===
    ctx.fillStyle = '#c99c62';
    ctx.fillRect(0, 0, H, H);
    const planks = 12;
    const pw = H / planks;
    for (let i = 0; i < planks; i++) {
      const y = i * pw;
      const tone = rng.range(-12, 12);
      ctx.fillStyle = `rgb(${Math.round(202 + tone)},${Math.round(156 + tone * 0.85)},${Math.round(98 + tone * 0.6)})`;
      ctx.fillRect(0, y + 1, H, pw - 2);
      // Fine horizontal wood grain streaks
      for (let g = 0; g < 10; g++) {
        const gy = y + rng.range(2, pw - 2);
        ctx.strokeStyle = rng.chance(0.5) ? 'rgba(92,58,28,0.18)' : 'rgba(244,218,166,0.16)';
        ctx.lineWidth = rng.range(0.6, 1.5);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(H, gy + rng.range(-1.5, 1.5));
        ctx.stroke();
      }
      // Crisp dark plank groove shadow + warm lip highlight
      ctx.fillStyle = 'rgba(48,30,14,0.68)';
      ctx.fillRect(0, y, H, 1.8);
      ctx.fillStyle = 'rgba(245,222,175,0.34)';
      ctx.fillRect(0, y + 1.8, H, 1.0);
      // Dark iron nail studs near left & right stringers!
      ctx.fillStyle = '#2d1e12';
      ctx.fillRect(24, y + pw * 0.42, 3.5, 3.5);
      ctx.fillRect(H - 28, y + pw * 0.42, 3.5, 3.5);
    }

    // === Quadrant [1,0]: Scalloped Corrugated Song Ceramic Roof Tiles (瓦垄) ===
    ctx.fillStyle = '#475052';
    ctx.fillRect(H, 0, H, H);
    const ribs = 16;
    const rw = H / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = H + i * rw;
      const g = ctx.createLinearGradient(x, 0, x + rw, 0);
      g.addColorStop(0.0, '#2a3032');
      g.addColorStop(0.22, '#5a676b');
      g.addColorStop(0.48, '#6e7c80');
      g.addColorStop(0.78, '#3f484b');
      g.addColorStop(1.0, '#222729');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, rw, H);
    }
    // Horizontal tile course overlap shadows
    for (let y = 0; y < H; y += 16) {
      ctx.fillStyle = 'rgba(18,20,22,0.38)';
      ctx.fillRect(H, y, H, 2.2);
      ctx.fillStyle = 'rgba(215,224,220,0.12)';
      ctx.fillRect(H, y + 2.2, H, 1.2);
    }
    // Subtle aged mineral patina mottling
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rng.chance(0.5) ? 'rgba(65,108,88,0.10)' : 'rgba(28,24,20,0.10)';
      ctx.beginPath();
      ctx.arc(H + rng.range(0, H), rng.range(0, H), rng.range(8, 28), 0, Math.PI * 2);
      ctx.fill();
    }

    // === Quadrant [0,1]: Song Lattice Mullion Screens (格扇门窗) + Warm Plaster Lower Dado ===
    // Warm textured Song whitewashed plaster background
    ctx.fillStyle = '#e7dcc0';
    ctx.fillRect(0, H, H, H);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rng.chance(0.5) ? 'rgba(160,136,98,0.08)' : 'rgba(255,250,235,0.12)';
      ctx.fillRect(rng.range(0, H), H + rng.range(0, H), rng.range(6, 26), rng.range(4, 18));
    }
    // Upper 65%: warm dark-cedar Song lattice window frame (格扇窗格) with glowing silk paper backing
    ctx.fillStyle = '#53351d';
    ctx.fillRect(0, H, H, H * 0.66);
    const panels = 4;
    const panW = H / panels;
    for (let p = 0; p < panels; p++) {
      const px = p * panW + 6;
      const py = H + 8;
      const pw2 = panW - 12;
      const ph2 = H * 0.66 - 16;
      // Translucent warm oiled-paper window pane
      const wg = ctx.createLinearGradient(px, py, px, py + ph2);
      wg.addColorStop(0, '#c2ad83');
      wg.addColorStop(1, '#e8d7ae');
      ctx.fillStyle = wg;
      ctx.fillRect(px, py, pw2, ph2);
      // Fine dense vertical & horizontal Song lattice mullions (棂格)
      ctx.strokeStyle = '#472c16';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(px, py, pw2, ph2);
      ctx.lineWidth = 1.6;
      for (let gx = px + pw2 / 4; gx < px + pw2 - 2; gx += pw2 / 4) {
        ctx.beginPath();
        ctx.moveTo(gx, py);
        ctx.lineTo(gx, py + ph2);
        ctx.stroke();
      }
      for (let gy = py + ph2 / 6; gy < py + ph2 - 2; gy += ph2 / 6) {
        ctx.beginPath();
        ctx.moveTo(px, gy);
        ctx.lineTo(px + pw2, gy);
        ctx.stroke();
      }
    }
    // Timber dado rail & framed plaster skirt below windows
    ctx.fillStyle = '#472c16';
    ctx.fillRect(0, H + H * 0.66, H, 7);
    ctx.fillRect(0, S - 8, H, 8);
    for (let p = 0; p <= panels; p++) {
      ctx.fillRect(p * panW - 3, H + H * 0.66, 6, H * 0.34);
    }

    // === Quadrant [1,1]: Upper Half Weathered Stone Masonry, Lower Half Woven Thatch ===
    // Upper half (y: H .. H+128): Song cut-stone retaining masonry (青石砌台)
    ctx.fillStyle = '#9c8660';
    ctx.fillRect(H, H, H, 128);
    const rows = 6;
    const rh = 128 / rows;
    for (let r = 0; r < rows; r++) {
      const y = H + r * rh;
      const offset = (r % 2) * 24;
      for (let x = -24; x < H + 24; x += 48) {
        const bx = H + x + offset;
        const tone = rng.range(-16, 16);
        ctx.fillStyle = `rgb(${Math.round(156 + tone)},${Math.round(134 + tone)},${Math.round(98 + tone * 0.8)})`;
        ctx.fillRect(Math.max(H, bx + 1), y + 1, Math.min(46, H + H - bx - 1), rh - 2);
      }
      ctx.fillStyle = 'rgba(46,36,22,0.55)';
      ctx.fillRect(H, y, H, 1.8);
    }
    // Lower half (y: H+128 .. S): Warm layered woven thatch roof (茅草屋顶)
    ctx.fillStyle = '#a88c56';
    ctx.fillRect(H, H + 128, H, 128);
    for (let i = 0; i < 650; i++) {
      const sx = H + rng.range(0, H);
      const sy = H + 128 + rng.range(0, 118);
      const len = rng.range(10, 26);
      ctx.strokeStyle = rng.chance(0.5) ? 'rgba(84,62,30,0.42)' : 'rgba(222,196,138,0.45)';
      ctx.lineWidth = rng.range(0.8, 1.8);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + rng.range(-2.5, 2.5), Math.min(S, sy + len));
      ctx.stroke();
    }
    for (let y = H + 148; y < S; y += 22) {
      ctx.fillStyle = 'rgba(68,48,22,0.28)';
      ctx.fillRect(H, y, H, 3);
    }

    return uploadTexture(gl, c, { repeat: false, mipmap: true });
  }

  // 3. Gongbi Botanical Foliage & Traveller Sprite Atlas (1024×1024 — 4×4 grid of 256×256 crisp cutout tiles!)
  // Row 0: [0] Gnarled Pine Needle Fan  [1] Lush Malachite Broadleaf  [2] Autumn Vermilion Maple  [3] Golden Ginkgo Foliage
  // Row 1: [4] Pale Jade/Blossom Jiaye  [5] Weeping Willow Curtain    [6] Ridge Moss/Shrub Tuft   [7] Reed Marsh Blades
  // Row 2: [8] Scholar w/ Staff         [9] Parasol Traveller         [10] Pole Merchant          [11] Scholar w/ Guqin
  // Row 3: [12] Gilded Plaque 千里江山  [13] Soft Valley Mist Cloud   [14..15] Reserved
  function createFoliageAndDetailAtlas(gl) {
    const S = 1024;
    const T = 256;
    const c = makeCanvas(S, S);
    const ctx = c.getContext('2d');
    const rng = createRNG(111309);

    function tileOrigin(idx) {
      return [(idx % 4) * T, Math.floor(idx / 4) * T];
    }

    // Helper: refined Northern Song gongbi ink-outlined individual leaf
    function drawInkLeaf(x, y, rx, ry, rot, fill, stroke = 'rgba(26,32,22,0.62)', lw = 1.15) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // === Tile 0: Gongbi Pine Needle Fan Cluster (工笔松针盘) ===
    {
      const [ox, oy] = tileOrigin(0);
      const fans = [
        [128, 126, 78, 52],
        [72, 148, 60, 42],
        [184, 146, 60, 42],
        [128, 86, 62, 40],
        [96, 108, 50, 34],
        [162, 108, 50, 34],
      ];
      for (const [fx, fy, rx, ry] of fans) {
        const cx = ox + fx, cy = oy + fy;
        // Soft rich malachite-emerald pine mass backing
        const g = ctx.createRadialGradient(cx, cy - ry * 0.2, 6, cx, cy, rx);
        g.addColorStop(0, '#4e9669');
        g.addColorStop(0.62, '#246249');
        g.addColorStop(1, '#143b2e');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 0.88, ry * 0.72, 0, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(cx, cy + ry * 0.55, cx - rx * 0.88, cy);
        ctx.closePath();
        ctx.fill();

        // Crisp radiating dark-ink pine needle strokes (松针轮)
        const needles = 38;
        for (let k = 0; k < needles; k++) {
          const u = k / (needles - 1);
          const ang = Math.PI * 0.92 + u * Math.PI * 1.16;
          const rOut = rx * (0.78 + 0.25 * Math.sin(u * Math.PI)) * rng.range(0.86, 1.08);
          const rY = ry * (0.76 + 0.26 * Math.sin(u * Math.PI)) * rng.range(0.86, 1.08);
          ctx.strokeStyle = k % 3 === 0 ? '#12221a' : '#203b2c';
          ctx.lineWidth = rng.range(1.4, 2.3);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * 8, cy + 4);
          ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rY);
          ctx.stroke();
        }
      }
    }

    // Helper: Lush Northern Song ink-outlined dotted/jiaye foliage crown
    function paintLeafTile(tileIdx, palette, leafRx, leafRy, count) {
      const [ox, oy] = tileOrigin(tileIdx);
      const cx = ox + 128, cy = oy + 128;
      // Subtle dark inner canopy core so tree feels dense & volumetric
      const core = ctx.createRadialGradient(cx, cy + 8, 12, cx, cy + 8, 92);
      core.addColorStop(0, palette.core);
      core.addColorStop(0.75, palette.core);
      core.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 86, 72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hundreds of crisp hand-painted ink-outlined leaves (back-to-front light progression!)
      for (let i = 0; i < count; i++) {
        const a = rng.range(0, Math.PI * 2);
        const r = Math.pow(rng.next(), 0.56);
        const lx = cx + Math.cos(a) * 102 * r;
        const ly = cy + Math.sin(a) * 86 * r;
        const topLight = (cy - ly) / 90 + rng.range(-0.25, 0.25);
        const fill = topLight > 0.32 ? palette.hi : topLight > -0.15 ? palette.mid : palette.lo;
        drawInkLeaf(
          lx,
          ly,
          leafRx * rng.range(0.75, 1.28),
          leafRy * rng.range(0.75, 1.25),
          rng.range(-0.9, 0.9),
          fill,
          palette.stroke
        );
      }
    }

    // Tile 1: Lush Malachite Broadleaf (青绿点叶树)
    paintLeafTile(1, { core: '#194030', lo: '#245e45', mid: '#3f8a60', hi: '#7ec088', stroke: 'rgba(20,38,28,0.58)' }, 10.5, 7.0, 235);
    // Tile 2: Autumn Vermilion-Cinnabar Maple (丹枫夹叶树)
    paintLeafTile(2, { core: '#562114', lo: '#923820', mid: '#c9592b', hi: '#e8924c', stroke: 'rgba(44,20,12,0.55)' }, 11.0, 7.4, 225);
    // Tile 3: Warm Amber-Gold Autumn Ginkgo (秋林金叶)
    paintLeafTile(3, { core: '#63421a', lo: '#a3732c', mid: '#d4a648', hi: '#f0d67d', stroke: 'rgba(50,34,16,0.52)' }, 10.5, 7.8, 225);
    // Tile 4: Delicate Pale Jade & Spring Blossom Jiaye (浅绿杏白夹叶)
    paintLeafTile(4, { core: '#44634c', lo: '#74a27d', mid: '#a4cca2', hi: '#f0e7cf', stroke: 'rgba(34,51,38,0.52)' }, 10.0, 6.8, 225);

    // === Tile 5: Delicate Feathery Weeping Willow Curtain (工笔临水垂柳丝帘) ===
    {
      const [ox, oy] = tileOrigin(5);
      // Airy upper willow crown of fine lance leaves
      for (let i = 0; i < 85; i++) {
        drawInkLeaf(
          ox + 128 + rng.range(-86, 86),
          oy + rng.range(18, 68),
          8.5, 3.2, rng.range(-0.7, 0.7),
          rng.chance(0.55) ? '#84be82' : '#589666',
          'rgba(28,50,34,0.45)',
          0.8
        );
      }
      // 38 graceful curving slender willow fronds with fine tapered lance leaflets!
      for (let s = 0; s < 38; s++) {
        const sx = ox + 24 + (s / 37) * 208 + rng.range(-3.5, 3.5);
        const sy = oy + rng.range(16, 48);
        const len = rng.range(140, 206);
        const sway = rng.range(-18, 18);
        ctx.strokeStyle = s % 2 === 0 ? 'rgba(72,126,82,0.88)' : 'rgba(104,158,106,0.88)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + sway * 0.45, sy + len * 0.5, sx + sway, sy + len);
        ctx.stroke();

        for (let t = 0.08; t <= 0.96; t += 0.075) {
          const px = sx + sway * t * t;
          const py = sy + len * t;
          const taper = 1.0 - t * 0.35;
          drawInkLeaf(px - 2.4, py, 4.4 * taper, 1.35 * taper, 1.22, '#86c286', 'rgba(26,48,32,0.38)', 0.65);
          drawInkLeaf(px + 2.4, py + 3, 4.4 * taper, 1.35 * taper, -1.22, '#5c9866', 'rgba(26,48,32,0.38)', 0.65);
        }
      }
    }

    // === Tile 6: Refined Song Mountain-Ridge Moss & Pine-Scrub Cluster (攒三聚五山巅苔点) ===
    {
      const [ox, oy] = tileOrigin(6);
      for (let i = 0; i < 95; i++) {
        const x = ox + 128 + rng.range(-86, 86) * Math.pow(rng.next(), 0.48);
        const y = oy + 196 - Math.abs(rng.range(0, 118)) * (1 - Math.abs(x - (ox + 128)) / 128);
        drawInkLeaf(
          x, y, rng.range(7, 13), rng.range(4.2, 8.2), rng.range(-0.45, 0.45),
          rng.chance(0.45) ? '#235948' : rng.chance(0.5) ? '#1c4452' : '#3a7a5c',
          'rgba(14,28,22,0.5)',
          0.9
        );
      }
    }

    // === Tile 7: Delicate Arching River Reeds (芦苇水草) ===
    {
      const [ox, oy] = tileOrigin(7);
      for (let i = 0; i < 36; i++) {
        const bx = ox + 28 + rng.range(0, 200);
        const h = rng.range(115, 215);
        const bend = rng.range(-36, 36);
        ctx.strokeStyle = i % 3 === 0 ? '#273c2a' : '#4a6b48';
        ctx.lineWidth = rng.range(2.2, 3.8);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, oy + 246);
        ctx.quadraticCurveTo(bx + bend * 0.4, oy + 246 - h * 0.6, bx + bend, oy + 246 - h);
        ctx.stroke();
        // Warm golden reed plume at tip
        if (i % 3 === 0) {
          ctx.fillStyle = '#d4bd8c';
          ctx.beginPath();
          ctx.ellipse(bx + bend, oy + 246 - h, 5, 14, bend * 0.01, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // === Row 2 (Tiles 8..11): Hand-Painted Gongbi Northern Song Traveller Sprites ===
    function paintGongbiFigure(tileIdx, robeMain, robeTrim, prop) {
      const [ox, oy] = tileOrigin(tileIdx);
      const cx = ox + 128;
      const footY = oy + 238;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Delicate feet / Song cloth boots
      ctx.fillStyle = '#251e16';
      ctx.beginPath();
      ctx.ellipse(cx - 10, footY - 4, 8, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 12, footY - 4, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flowing wide-sleeved Northern Song scholar robe (宋式道袍广袖)
      ctx.fillStyle = robeMain;
      ctx.strokeStyle = '#231b12';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - 32, footY - 8);
      ctx.quadraticCurveTo(cx - 26, oy + 150, cx - 22, oy + 102);
      ctx.lineTo(cx + 22, oy + 102);
      ctx.quadraticCurveTo(cx + 26, oy + 150, cx + 32, footY - 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wide hanging sleeves & sash belt
      ctx.fillStyle = robeMain;
      ctx.beginPath();
      ctx.moveTo(cx - 22, oy + 106);
      ctx.quadraticCurveTo(cx - 46, oy + 130, cx - 40, oy + 162);
      ctx.lineTo(cx - 18, oy + 152);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + 22, oy + 106);
      ctx.quadraticCurveTo(cx + 46, oy + 130, cx + 40, oy + 162);
      ctx.lineTo(cx + 18, oy + 152);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cross-collar & waist sash
      ctx.strokeStyle = robeTrim;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(cx - 12, oy + 102);
      ctx.lineTo(cx + 6, oy + 128);
      ctx.moveTo(cx - 24, oy + 146);
      ctx.lineTo(cx + 24, oy + 146);
      ctx.stroke();

      // Face & Song black silk scholar cap (东坡巾/幞头)
      ctx.fillStyle = '#e7cfa9';
      ctx.strokeStyle = '#231b12';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, oy + 82, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#211b14';
      ctx.beginPath();
      ctx.roundRect(cx - 16, oy + 58, 32, 18, 6);
      ctx.fill();
      ctx.fillRect(cx - 28, oy + 70, 56, 5);

      if (prop === 'staff') {
        ctx.strokeStyle = '#4e331b';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(cx + 38, oy + 72);
        ctx.lineTo(cx + 48, footY - 2);
        ctx.stroke();
      } else if (prop === 'parasol') {
        ctx.strokeStyle = '#4e331b';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(cx + 26, oy + 132);
        ctx.lineTo(cx + 22, oy + 32);
        ctx.stroke();
        // Warm oil-paper bamboo umbrella
        const ug = ctx.createRadialGradient(cx + 20, oy + 30, 8, cx + 20, oy + 46, 70);
        ug.addColorStop(0, '#e5bf74');
        ug.addColorStop(1, '#a97434');
        ctx.fillStyle = ug;
        ctx.strokeStyle = '#2c1e12';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.ellipse(cx + 20, oy + 44, 68, 24, -0.06, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (prop === 'pole') {
        ctx.strokeStyle = '#5a3a1e';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(cx - 88, oy + 106);
        ctx.quadraticCurveTo(cx, oy + 96, cx + 88, oy + 106);
        ctx.stroke();
        for (const sx of [-76, 76]) {
          ctx.strokeStyle = '#2d1e12';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(cx + sx, oy + 106);
          ctx.lineTo(cx + sx - 10, oy + 148);
          ctx.moveTo(cx + sx, oy + 106);
          ctx.lineTo(cx + sx + 10, oy + 148);
          ctx.stroke();
          ctx.fillStyle = '#ad8248';
          ctx.fillRect(cx + sx - 16, oy + 146, 32, 22);
          ctx.strokeRect(cx + sx - 16, oy + 146, 32, 22);
        }
      } else if (prop === 'guqin') {
        ctx.fillStyle = '#6c3a22';
        ctx.strokeStyle = '#231b12';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - 52, oy + 142);
        ctx.lineTo(cx + 56, oy + 96);
        ctx.lineTo(cx + 62, oy + 108);
        ctx.lineTo(cx - 46, oy + 154);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    paintGongbiFigure(8, '#efe5cb', '#7c6240', 'staff');
    paintGongbiFigure(9, '#d8cfb8', '#8a4a35', 'parasol');
    paintGongbiFigure(10, '#b57b4a', '#4a2e1a', 'pole');
    paintGongbiFigure(11, '#75968e', '#324844', 'guqin');

    // === Tile 12: Ornate Gilded Wooden Plaque 「千里江山」 ===
    {
      const [ox, oy] = tileOrigin(12);
      ctx.fillStyle = '#231912';
      ctx.fillRect(ox + 12, oy + 68, 232, 120);
      ctx.strokeStyle = '#d4a652';
      ctx.lineWidth = 8;
      ctx.strokeRect(ox + 18, oy + 74, 220, 108);
      ctx.strokeStyle = '#9e3c2b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(ox + 26, oy + 82, 204, 92);
      ctx.fillStyle = '#f0ca74';
      ctx.font = '700 44px "KaiTi", "STKaiti", "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('千里江山', ox + 128, oy + 130);
    }

    return uploadTexture(gl, c, { repeat: false, mipmap: true });
  }

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.textures = {
    uploadTexture,
    createCunfaTexture,
    createArchAtlas,
    createFoliageAndDetailAtlas,
  };
})(window);
