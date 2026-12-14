// Northern Song mineral pigment palette & authentic ink/mineral brush primitives
(function (global) {
  'use strict';

  // Calibrated to Palace Museum conservation tones of Wang Ximeng's 《千里江山图》
  const PALETTE = {
    silk: {
      base: '#c9ae79',
      warm: '#d2ba88',
      mid: '#bfa16a',
      patina: '#a98952',
      edge: '#967743',
      mist: '#dfd1af',
      mistBright: '#e8dec1',
    },
    ink: {
      deep: '#201a12',
      dark: '#2f271c',
      mid: '#4a3e2e',
      light: '#685942',
      wash: '#3e3528',
    },
    ochre: {
      light: '#c99f62',
      mid: '#b08045',
      rich: '#926331',
      dark: '#724a23',
      sand: '#ccb077',
    },
    green: {
      pale: '#8bb08d',    // 四绿 / 淡石绿
      light: '#649876',   // 三绿
      mid: '#3e7c62',     // 二绿
      deep: '#245d4a',    // 头绿
      emerald: '#2f725b',
      moss: '#1e483c',
    },
    blue: {
      pale: '#57878f',    // 淡石青 / 远山黛
      light: '#376f80',   // 三青
      mid: '#20546d',     // 二青
      deep: '#153b54',    // 头青
      abyss: '#0e293d',   // 浓石青阴面
    },
    detail: {
      white: '#eae1c8',   // 蛤粉
      foam: '#f3ecd8',
      wall: '#e6dcc0',
      wallShadow: '#cbbd9c',
      roof: '#4e4c45',
      roofDark: '#36342f',
      roofBlue: '#3b4f54',
      timber: '#6e4c2c',
      timberDark: '#47301b',
      pillarRed: '#9e3e2d',
      autumn: '#b46233',
      autumnLight: '#cb8346',
      seal: '#a62f24',
      sealDark: '#822018',
    },
  };

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }

  function rgba(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  }

  function mixHex(h1, h2, t) {
    const c1 = hexToRgb(h1);
    const c2 = hexToRgb(h2);
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r},${g},${b})`;
  }

  // Variable-width organic ink brush stroke (中锋/侧锋勾勒)
  function brushPath(ctx, points, opts = {}) {
    if (!points || points.length < 2) return;
    const {
      width = 1.6,
      color = PALETTE.ink.dark,
      alpha = 0.85,
      taperStart = 0.25,
      taperEnd = 0.25,
      jitter = 0.45,
      rng = null,
    } = opts;

    const n = points.length;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < n - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const t = i / (n - 1);
      let wScale = 1;
      if (t < taperStart) wScale *= 0.3 + 0.7 * (t / Math.max(0.001, taperStart));
      if (t > 1 - taperEnd) wScale *= 0.3 + 0.7 * ((1 - t) / Math.max(0.001, taperEnd));
      const wobble = rng ? 0.75 + rng.next() * 0.5 : 1;
      const w = Math.max(0.35, width * wScale * wobble);
      const a = alpha * (rng ? 0.82 + rng.next() * 0.28 : 1);

      const jx = rng ? (rng.next() - 0.5) * jitter : 0;
      const jy = rng ? (rng.next() - 0.5) * jitter : 0;

      ctx.strokeStyle = color.startsWith('#') ? rgba(color, Math.min(1, a)) : color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x + jx, p1.y + jy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Single expressive tapered cunfa (皴法) stroke — hemp-fiber or axe-cut rock shading
  function cunfaStroke(ctx, x0, y0, x1, y1, opts = {}) {
    const {
      width = 1.3,
      color = PALETTE.ink.mid,
      alpha = 0.35,
      bend = 0,
      rng = null,
    } = opts;
    const mx = (x0 + x1) * 0.5 + bend;
    const my = (y0 + y1) * 0.5 + (rng ? (rng.next() - 0.5) * 3 : 0);

    ctx.save();
    ctx.strokeStyle = color.startsWith('#') ? rgba(color, alpha) : color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  // Mineral pigment soft dab (石青/石绿矿物质颗粒感叠染)
  function mineralDab(ctx, x, y, rx, ry, angle, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, Math.max(rx, ry));
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.62, rgba(color, alpha * 0.65));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Traditional ink moss dot (苔点 / 胡椒点)
  function mossDot(ctx, x, y, r, angle, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color.startsWith('#') ? rgba(color, alpha) : color;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.35, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Create reusable procedural mineral grain canvas pattern
  function createMineralGrainCanvas(seed, size = 160) {
    const rng = global.QLJS.prng.createRNG(seed);
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let i = 0; i < size * size; i++) {
      const idx = i * 4;
      const v = rng.next();
      if (v > 0.68) {
        // Fine dark mineral crystal fleck
        d[idx] = 28;
        d[idx + 1] = 35;
        d[idx + 2] = 32;
        d[idx + 3] = Math.floor((v - 0.68) * 110);
      } else if (v < 0.18) {
        // Subtle luminous mineral crystal glint
        d[idx] = 232;
        d[idx + 1] = 225;
        d[idx + 2] = 200;
        d[idx + 3] = Math.floor((0.18 - v) * 95);
      } else {
        d[idx + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  global.QLJS = global.QLJS || {};
  global.QLJS.palette = {
    PALETTE,
    hexToRgb,
    rgba,
    mixHex,
    brushPath,
    cunfaStroke,
    mineralDab,
    mossDot,
    createMineralGrainCanvas,
  };
})(window);
