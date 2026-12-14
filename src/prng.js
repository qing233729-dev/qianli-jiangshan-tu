// Deterministic PRNG & multi-octave ridged/value noise for Song landscape generation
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
      pick(arr) {
        return arr[Math.floor(next() * arr.length)];
      },
      chance(p) {
        return next() < p;
      },
      gauss(mean = 0, std = 1) {
        const u = Math.max(1e-7, next());
        const v = next();
        return mean + std * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      },
    };
  }

  function createNoise(seed) {
    const rng = mulberry32(seed ^ 0x9e3779b9);
    const perm = new Uint8Array(512);
    const vals = new Float32Array(256);
    const p = new Uint8Array(256);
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

    function fade(t) {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function noise1(x) {
      const xi = Math.floor(x) & 255;
      const xf = x - Math.floor(x);
      const u = fade(xf);
      return lerp(vals[perm[xi]], vals[perm[xi + 1]], u);
    }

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

      const x1 = lerp(vals[aa], vals[ba], u);
      const x2 = lerp(vals[ab], vals[bb], u);
      return lerp(x1, x2, v);
    }

    function fbm1(x, octaves = 4, lacunarity = 2.05, gain = 0.5) {
      let sum = 0;
      let amp = 0.5;
      let freq = 1;
      let norm = 0;
      for (let i = 0; i < octaves; i++) {
        sum += noise1(x * freq) * amp;
        norm += amp;
        freq *= lacunarity;
        amp *= gain;
      }
      return sum / norm;
    }

    function fbm2(x, y, octaves = 4, lacunarity = 2.02, gain = 0.5) {
      let sum = 0;
      let amp = 0.5;
      let freq = 1;
      let norm = 0;
      for (let i = 0; i < octaves; i++) {
        sum += noise2(x * freq, y * freq) * amp;
        norm += amp;
        freq *= lacunarity;
        amp *= gain;
      }
      return sum / norm;
    }

    // Ridged multifractal 1D: sharp peaks and rocky mountain silhouettes
    function ridged1(x, octaves = 4, lacunarity = 2.1, gain = 0.52) {
      let sum = 0;
      let amp = 0.55;
      let freq = 1;
      let norm = 0;
      let weight = 1;
      for (let i = 0; i < octaves; i++) {
        let n = 1 - Math.abs(noise1(x * freq));
        n = n * n * weight;
        weight = Math.max(0.15, Math.min(1, n * 1.6));
        sum += n * amp;
        norm += amp;
        freq *= lacunarity;
        amp *= gain;
      }
      return sum / norm;
    }

    function ridged2(x, y, octaves = 4, lacunarity = 2.05, gain = 0.5) {
      let sum = 0;
      let amp = 0.55;
      let freq = 1;
      let norm = 0;
      for (let i = 0; i < octaves; i++) {
        let n = 1 - Math.abs(noise2(x * freq, y * freq));
        n = n * n;
        sum += n * amp;
        norm += amp;
        freq *= lacunarity;
        amp *= gain;
      }
      return sum / norm;
    }

    return { noise1, noise2, fbm1, fbm2, ridged1, ridged2 };
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  global.QLJS = global.QLJS || {};
  global.QLJS.prng = { createRNG, createNoise, clamp, smoothstep, lerp };
})(window);
