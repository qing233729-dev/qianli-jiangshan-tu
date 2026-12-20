// Lightweight WebGL2 helper: shader compilation, textured geometry batcher, planar reflection FBO
(function (global) {
  'use strict';

  function compileShader(gl, type, source, label) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) || 'unknown';
      throw new Error(`Shader compile failed (${label}): ${log}\n${source}`);
    }
    return sh;
  }

  function createProgram(gl, vsSource, fsSource, label) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource, `${label}.vs`);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource, `${label}.fs`);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog) || 'unknown';
      throw new Error(`Program link failed (${label}): ${log}`);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    const uniforms = {};
    const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(prog, i);
      uniforms[info.name] = gl.getUniformLocation(prog, info.name);
    }
    return { program: prog, uniforms };
  }

  // Planar water reflection offscreen framebuffer (640x360)
  function createReflectionFBO(gl, width = 640, height = 360) {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Reflection framebuffer unavailable');
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, depth, width, height };
  }

  // UV-aware textured geometry builder:
  // loc 0: vec3 aPos
  // loc 1: vec3 aNorm
  // loc 2: vec3 aCol  (tint / vertex color)
  // loc 3: vec2 aUv   (atlas UV)
  // loc 4: vec2 aAux  (x = wind sway weight, y = material flag: 0=solid, 1=textured arch, 2=lantern/window glow)
  function createMeshBuilder() {
    const pos = [];
    const norm = [];
    const col = [];
    const uv = [];
    const aux = [];
    const idx = [];
    let vertCount = 0;

    function addVertex(p, n, c, t = [0, 0], a = [0, 0]) {
      pos.push(p[0], p[1], p[2]);
      norm.push(n[0], n[1], n[2]);
      col.push(c[0], c[1], c[2]);
      uv.push(t[0], t[1]);
      aux.push(a[0], a[1]);
      return vertCount++;
    }

    function addTri(a, b, c) { idx.push(a, b, c); }
    function addQuad(a, b, c, d) { idx.push(a, b, c, a, c, d); }

    // Flat-shaded quad with optional UV rect [u0, v0, u1, v1]
    function addFlatQuad(p0, p1, p2, p3, color, opts = {}) {
      const { v3 } = global.QLJS3D.math;
      const {
        uvRect = [0, 0, 1, 1],
        sway = 0,
        swayTop = sway,
        flag = 0,
        doubleSided = false,
      } = opts;
      const n = v3.norm(v3.cross(v3.sub(p1, p0), v3.sub(p2, p0)));
      const [u0, v0, u1, v1] = uvRect;
      const a = addVertex(p0, n, color, [u0, v1], [sway, flag]);
      const b = addVertex(p1, n, color, [u1, v1], [sway, flag]);
      const c = addVertex(p2, n, color, [u1, v0], [swayTop, flag]);
      const d = addVertex(p3, n, color, [u0, v0], [swayTop, flag]);
      addQuad(a, b, c, d);
      if (doubleSided) {
        const nb = [-n[0], -n[1], -n[2]];
        const a2 = addVertex(p0, nb, color, [u0, v1], [sway, flag]);
        const b2 = addVertex(p1, nb, color, [u1, v1], [sway, flag]);
        const c2 = addVertex(p2, nb, color, [u1, v0], [swayTop, flag]);
        const d2 = addVertex(p3, nb, color, [u0, v0], [swayTop, flag]);
        addQuad(d2, c2, b2, a2);
      }
    }

    function addFlatTri(p0, p1, p2, color, opts = {}) {
      const { v3 } = global.QLJS3D.math;
      const { uvPts = [[0, 0], [1, 0], [0.5, 1]], sway = 0, flag = 0 } = opts;
      const n = v3.norm(v3.cross(v3.sub(p1, p0), v3.sub(p2, p0)));
      const a = addVertex(p0, n, color, uvPts[0], [sway, flag]);
      const b = addVertex(p1, n, color, uvPts[1], [sway, flag]);
      const c = addVertex(p2, n, color, uvPts[2], [sway, flag]);
      addTri(a, b, c);
    }

    // Oriented box with optional UV rect applied to faces
    function addBox(cx, cy, cz, sx, sy, sz, color, rotY = 0, opts = {}) {
      const { uvRect = [0, 0, 1, 1], topUvRect = uvRect, sway = 0, flag = 0 } = opts;
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const cos = Math.cos(rotY), sin = Math.sin(rotY);
      const xf = (lx, ly, lz) => [
        cx + lx * cos + lz * sin,
        cy + ly,
        cz - lx * sin + lz * cos,
      ];
      const p000 = xf(-hx, -hy, -hz), p100 = xf(hx, -hy, -hz);
      const p110 = xf(hx, hy, -hz),  p010 = xf(-hx, hy, -hz);
      const p001 = xf(-hx, -hy, hz), p101 = xf(hx, -hy, hz);
      const p111 = xf(hx, hy, hz),   p011 = xf(-hx, hy, hz);

      const sOpts = { uvRect, sway, flag };
      addFlatQuad(p001, p101, p111, p011, color, sOpts);
      addFlatQuad(p100, p000, p010, p110, color, sOpts);
      addFlatQuad(p101, p100, p110, p111, color, sOpts);
      addFlatQuad(p000, p001, p011, p010, color, sOpts);
      addFlatQuad(p011, p111, p110, p010, color, { uvRect: topUvRect, sway, flag });
      addFlatQuad(p000, p100, p101, p001, color, { uvRect: topUvRect, sway, flag });
    }

    function addTaperedCyl(p0, p1, r0, r1, color, sides = 6, sway0 = 0, sway1 = 0, flag = 0) {
      const { v3 } = global.QLJS3D.math;
      const axis = v3.sub(p1, p0);
      const len = v3.len(axis);
      if (len < 1e-4) return;
      const dir = v3.scale(axis, 1 / len);
      const ref = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const right = v3.norm(v3.cross(dir, ref));
      const up = v3.cross(right, dir);

      const base = [];
      const top = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const rad = v3.add(v3.scale(right, ca), v3.scale(up, sa));
        const u = i / sides;
        base.push(addVertex(v3.add(p0, v3.scale(rad, r0)), rad, color, [u * 0.45, 0.45], [sway0, flag]));
        top.push(addVertex(v3.add(p1, v3.scale(rad, r1)), rad, color, [u * 0.45, 0.02], [sway1, flag]));
      }
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        addQuad(base[i], base[j], top[j], top[i]);
      }
    }

    function addBeam(p0, p1, r, color, sides = 5, sway0 = 0, sway1 = 0, flag = 0) {
      addTaperedCyl(p0, p1, r, r, color, sides, sway0, sway1, flag);
    }

    function addEllipsoid(cx, cy, cz, rx, ry, rz, color, segs = 8, rings = 4, sway = 0, flag = 0) {
      const grid = [];
      for (let r = 0; r <= rings; r++) {
        const phi = (r / rings) * Math.PI;
        const sp = Math.sin(phi), cp = Math.cos(phi);
        const row = [];
        for (let s = 0; s <= segs; s++) {
          const theta = (s / segs) * Math.PI * 2;
          const ct = Math.cos(theta), st = Math.sin(theta);
          const p = [cx + sp * ct * rx, cy + cp * ry, cz + sp * st * rz];
          const nx = (sp * ct) / Math.max(0.1, rx), ny = cp / Math.max(0.1, ry), nz = (sp * st) / Math.max(0.1, rz);
          const nl = Math.hypot(nx, ny, nz) || 1;
          row.push(addVertex(p, [nx / nl, ny / nl, nz / nl], color, [0.1, 0.1], [sway, flag]));
        }
        grid.push(row);
      }
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < segs; s++) {
          addQuad(grid[r][s], grid[r + 1][s], grid[r + 1][s + 1], grid[r][s + 1]);
        }
      }
    }

    // Add a crossed 3D pair (or star of 3) alpha-cutout gongbi botanical sprite cards!
    function addFoliageCardCluster(cx, cy, cz, width, height, tileIdx, tint, opts = {}) {
      const {
        cards = 3,
        tilt = 0.22,
        rotOffset = 0,
        swayBot = 0.15,
        swayTop = 0.65,
        flag = 0,
      } = opts;
      const col = tileIdx % 4;
      const row = Math.floor(tileIdx / 4);
      const pad = 0.004;
      const uvRect = [col * 0.25 + pad, row * 0.25 + pad, (col + 1) * 0.25 - pad, (row + 1) * 0.25 - pad];
      const hw = width * 0.5;
      const hh = height * 0.5;

      for (let i = 0; i < cards; i++) {
        const ang = rotOffset + (i / cards) * Math.PI;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const tx = -sa * tilt * hh;
        const tz = ca * tilt * hh;
        const p0 = [cx - ca * hw, cy - hh, cz - sa * hw];
        const p1 = [cx + ca * hw, cy - hh, cz + sa * hw];
        const p2 = [cx + ca * hw + tx, cy + hh, cz + sa * hw + tz];
        const p3 = [cx - ca * hw + tx, cy + hh, cz - sa * hw + tz];
        // Foliage uses absolute lighting and GL face culling is disabled.
        addFlatQuad(p0, p1, p2, p3, tint, { uvRect, sway: swayBot, swayTop, flag });
      }
    }

    function upload(gl, record) {
      if (record) record(pos, idx);
      const batch = idx.length>6000 ? SceneChunks.partition(pos,idx,3,24) : {count:idx.length};
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const bindAttr = (loc, data, size) => {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
        return buf;
      };
      const b0 = bindAttr(0, pos, 3);
      const b1 = bindAttr(1, norm, 3);
      const b2 = bindAttr(2, col, 3);
      const b3 = bindAttr(3, uv, 2);
      const b4 = bindAttr(4, aux, 2);

      const ebo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
      const idxType = vertCount > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        idxType === gl.UNSIGNED_INT ? new Uint32Array(idx) : new Uint16Array(idx),
        gl.STATIC_DRAW
      );
      gl.bindVertexArray(null);
      return { vao, ...batch, idxType, buffers: [b0, b1, b2, b3, b4, ebo] };
    }

    return {
      addVertex,
      addTri,
      addQuad,
      addFlatQuad,
      addFlatTri,
      addBox,
      addBeam,
      addTaperedCyl,
      addEllipsoid,
      addFoliageCardCluster,
      upload,
      get vertexCount() { return vertCount; },
    };
  }

  const drawMesh = SceneChunks.draw;

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.gl = {
    createProgram,
    createReflectionFBO,
    createMeshBuilder,
    drawMesh,
  };
})(window);
