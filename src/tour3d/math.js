// Lightweight 3D math, deterministic PRNG, value/ridged fBm noise & Catmull-Rom splines
(function (global) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createRNG(seed) {
    const next = mulberry32(seed);
    return {
      next,
      range(min, max) {
        return min + (max - min) * next();
      },
      int(min, max) {
        return Math.floor(min + (max - min + 1) * next());
      },
      chance(p) {
        return next() < p;
      },
      pick(arr) {
        return arr[Math.floor(next() * arr.length)];
      },
    };
  }

  function createNoise(seed) {
    const rng = mulberry32(seed ^ 0x85ebca6b);
    const p = new Uint8Array(256);
    const perm = new Uint8Array(512);
    const vals = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      p[i] = i;
      vals[i] = rng() * 2 - 1;
    }
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const mix = (a, b, t) => a + (b - a) * t;

    function noise2(x, y) {
      const xi = Math.floor(x) & 255;
      const yi = Math.floor(y) & 255;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const u = fade(xf);
      const v = fade(yf);
      const aa = perm[perm[xi] + yi];
      const ab = perm[perm[xi] + yi + 1];
      const ba = perm[perm[xi + 1] + yi];
      const bb = perm[perm[xi + 1] + yi + 1];
      return mix(mix(vals[aa], vals[ba], u), mix(vals[ab], vals[bb], u), v);
    }

    function fbm2(x, y, octaves = 4) {
      let sum = 0;
      let amp = 0.5;
      let freq = 1;
      let norm = 0;
      for (let i = 0; i < octaves; i++) {
        sum += noise2(x * freq, y * freq) * amp;
        norm += amp;
        freq *= 2.04;
        amp *= 0.5;
      }
      return sum / norm;
    }

    function ridged2(x, y, octaves = 4) {
      let sum = 0;
      let amp = 0.55;
      let freq = 1;
      let norm = 0;
      let weight = 1;
      for (let i = 0; i < octaves; i++) {
        let n = 1 - Math.abs(noise2(x * freq, y * freq));
        n = n * n * weight;
        weight = Math.max(0.18, Math.min(1, n * 1.55));
        sum += n * amp;
        norm += amp;
        freq *= 2.08;
        amp *= 0.5;
      }
      return sum / norm;
    }

    return { noise2, fbm2, ridged2 };
  }

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Vec3 helpers (plain [x,y,z] arrays)
  const v3 = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    cross: (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm(a) {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: (a, b, t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ],
  };

  // Column-major Mat4 helpers (Float32Array)
  const m4 = {
    identity() {
      const o = new Float32Array(16);
      o[0] = o[5] = o[10] = o[15] = 1;
      return o;
    },
    perspective(fovy, aspect, near, far) {
      const f = 1 / Math.tan(fovy * 0.5);
      const nf = 1 / (near - far);
      const o = new Float32Array(16);
      o[0] = f / aspect;
      o[5] = f;
      o[10] = (far + near) * nf;
      o[11] = -1;
      o[14] = 2 * far * near * nf;
      return o;
    },
    lookAt(eye, target, up = [0, 1, 0]) {
      const z = v3.norm(v3.sub(eye, target));
      const x = v3.norm(v3.cross(up, z));
      const y = v3.cross(z, x);
      const o = new Float32Array(16);
      o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[12] = -v3.dot(x, eye);
      o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[13] = -v3.dot(y, eye);
      o[2] = z[0]; o[6] = z[1]; o[10] = z[2]; o[14] = -v3.dot(z, eye);
      o[3] = 0;    o[7] = 0;    o[11] = 0;    o[15] = 1;
      return o;
    },
    multiply(a, b) {
      const o = new Float32Array(16);
      for (let i = 0; i < 4; i++) {
        const bi0 = b[i * 4];
        const bi1 = b[i * 4 + 1];
        const bi2 = b[i * 4 + 2];
        const bi3 = b[i * 4 + 3];
        o[i * 4] = a[0] * bi0 + a[4] * bi1 + a[8] * bi2 + a[12] * bi3;
        o[i * 4 + 1] = a[1] * bi0 + a[5] * bi1 + a[9] * bi2 + a[13] * bi3;
        o[i * 4 + 2] = a[2] * bi0 + a[6] * bi1 + a[10] * bi2 + a[14] * bi3;
        o[i * 4 + 3] = a[3] * bi0 + a[7] * bi1 + a[11] * bi2 + a[15] * bi3;
      }
      return o;
    },
    invert(m) {
      const out = new Float32Array(16);
      const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
      const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
      const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
      const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

      const b00 = a00 * a11 - a01 * a10;
      const b01 = a00 * a12 - a02 * a10;
      const b02 = a00 * a13 - a03 * a10;
      const b03 = a01 * a12 - a02 * a11;
      const b04 = a01 * a13 - a03 * a11;
      const b05 = a02 * a13 - a03 * a12;
      const b06 = a20 * a31 - a21 * a30;
      const b07 = a20 * a32 - a22 * a30;
      const b08 = a20 * a33 - a23 * a30;
      const b09 = a21 * a32 - a22 * a31;
      const b10 = a21 * a33 - a23 * a31;
      const b11 = a22 * a33 - a23 * a32;

      let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
      if (!det) return m4.identity();
      det = 1 / det;

      out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
      out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
      out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
      out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
      out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
      out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
      out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
      out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
      out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
      out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
      out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
      out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
      out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
      out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
      out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
      out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
      return out;
    },
  };

  // Closed or open Catmull-Rom 3D spline evaluation
  function sampleSpline(pts, tNorm, closed = false) {
    const n = pts.length;
    if (n === 0) return [0, 0, 0];
    if (n === 1) return pts[0].slice();
    const t = closed ? ((tNorm % 1) + 1) % 1 : clamp(tNorm, 0, 0.999999);
    const f = t * (closed ? n : n - 1);
    const i1 = Math.floor(f);
    const u = f - i1;
    const get = (idx) => {
      if (closed) return pts[((idx % n) + n) % n];
      return pts[clamp(idx, 0, n - 1)];
    };
    const p0 = get(i1 - 1);
    const p1 = get(i1);
    const p2 = get(i1 + 1);
    const p3 = get(i1 + 2);
    const u2 = u * u;
    const u3 = u2 * u;
    const out = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      out[k] =
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * u +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3);
    }
    return out;
  }

  // Hex color -> normalized [r,g,b]
  function hexRGB(hex) {
    const h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255,
    ];
  }

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.math = {
    createRNG,
    createNoise,
    clamp,
    lerp,
    smoothstep,
    v3,
    m4,
    sampleSpline,
    hexRGB,
  };
})(window);
