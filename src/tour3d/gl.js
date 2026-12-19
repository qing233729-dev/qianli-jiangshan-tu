// Lightweight WebGL2 helper & dynamic indexed geometry batcher (zero dependencies)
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

  // Geometry builder supporting position, normal, color (RGB), and auxiliary vec2 (u/v or sway/flags)
  function createMeshBuilder() {
    const pos = [];
    const norm = [];
    const col = [];
    const aux = [];
    const idx = [];
    let vertCount = 0;

    function addVertex(p, n, c, a = [0, 0]) {
      pos.push(p[0], p[1], p[2]);
      norm.push(n[0], n[1], n[2]);
      col.push(c[0], c[1], c[2]);
      aux.push(a[0], a[1]);
      return vertCount++;
    }

    function addTri(a, b, c) {
      idx.push(a, b, c);
    }

    function addQuad(a, b, c, d) {
      idx.push(a, b, c, a, c, d);
    }

    // Flat-shaded quad from 4 corner points (CCW facing viewer)
    function addFlatQuad(p0, p1, p2, p3, color, sway = 0, uvFlag = 0) {
      const { v3 } = global.QLJS3D.math;
      const e1 = v3.sub(p1, p0);
      const e2 = v3.sub(p2, p0);
      const n = v3.norm(v3.cross(e1, e2));
      const a = addVertex(p0, n, color, [sway, uvFlag]);
      const b = addVertex(p1, n, color, [sway, uvFlag]);
      const c = addVertex(p2, n, color, [sway, uvFlag]);
      const d = addVertex(p3, n, color, [sway, uvFlag]);
      addQuad(a, b, c, d);
    }

    function addFlatTri(p0, p1, p2, color, sway = 0, uvFlag = 0) {
      const { v3 } = global.QLJS3D.math;
      const n = v3.norm(v3.cross(v3.sub(p1, p0), v3.sub(p2, p0)));
      const a = addVertex(p0, n, color, [sway, uvFlag]);
      const b = addVertex(p1, n, color, [sway, uvFlag]);
      const c = addVertex(p2, n, color, [sway, uvFlag]);
      addTri(a, b, c);
    }

    // Oriented box centered at (cx, cy, cz), rotated around Y by rotY
    function addBox(cx, cy, cz, sx, sy, sz, color, rotY = 0, sway = 0, uvFlag = 0) {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const cos = Math.cos(rotY), sin = Math.sin(rotY);
      const xf = (lx, ly, lz) => [
        cx + lx * cos + lz * sin,
        cy + ly,
        cz - lx * sin + lz * cos,
      ];
      const p000 = xf(-hx, -hy, -hz);
      const p100 = xf(hx, -hy, -hz);
      const p110 = xf(hx, hy, -hz);
      const p010 = xf(-hx, hy, -hz);
      const p001 = xf(-hx, -hy, hz);
      const p101 = xf(hx, -hy, hz);
      const p111 = xf(hx, hy, hz);
      const p011 = xf(-hx, hy, hz);

      addFlatQuad(p001, p101, p111, p011, color, sway, uvFlag); // +Z
      addFlatQuad(p100, p000, p010, p110, color, sway, uvFlag); // -Z
      addFlatQuad(p101, p100, p110, p111, color, sway, uvFlag); // +X
      addFlatQuad(p000, p001, p011, p010, color, sway, uvFlag); // -X
      addFlatQuad(p011, p111, p110, p010, color, sway, uvFlag); // +Y
      addFlatQuad(p000, p100, p101, p001, color, sway, uvFlag); // -Y
    }

    // Beam between two 3D points with rectangular thickness
    function addBeam(p0, p1, r, color, sides = 5, sway0 = 0, sway1 = 0, uvFlag = 0) {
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
        const n = v3.add(v3.scale(right, ca), v3.scale(up, sa));
        const off = v3.scale(n, r);
        base.push(addVertex(v3.add(p0, off), n, color, [sway0, uvFlag]));
        top.push(addVertex(v3.add(p1, off), n, color, [sway1, uvFlag]));
      }
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        addQuad(base[i], base[j], top[j], top[i]);
      }
    }

    // Tapered cylinder / tree trunk segment
    function addTaperedCyl(p0, p1, r0, r1, color, sides = 6, sway0 = 0, sway1 = 0, uvFlag = 0) {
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
        base.push(addVertex(v3.add(p0, v3.scale(rad, r0)), rad, color, [sway0, uvFlag]));
        top.push(addVertex(v3.add(p1, v3.scale(rad, r1)), rad, color, [sway1, uvFlag]));
      }
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        addQuad(base[i], base[j], top[j], top[i]);
      }
    }

    // Smooth dome / flattened Song canopy pad (ellipsoid cap)
    function addEllipsoid(cx, cy, cz, rx, ry, rz, color, segs = 10, rings = 5, sway = 0, uvFlag = 0, flattenBot = false) {
      const grid = [];
      for (let r = 0; r <= rings; r++) {
        const phi = (r / rings) * Math.PI;
        const sp = Math.sin(phi);
        const cp = Math.cos(phi);
        const row = [];
        for (let s = 0; s <= segs; s++) {
          const theta = (s / segs) * Math.PI * 2;
          const ct = Math.cos(theta);
          const st = Math.sin(theta);
          let ly = cp * ry;
          if (flattenBot && ly < 0) ly *= 0.32;
          const p = [cx + sp * ct * rx, cy + ly, cz + sp * st * rz];
          const nx = (sp * ct) / Math.max(0.1, rx);
          const ny = cp / Math.max(0.1, ry);
          const nz = (sp * st) / Math.max(0.1, rz);
          const nl = Math.hypot(nx, ny, nz) || 1;
          row.push(addVertex(p, [nx / nl, ny / nl, nz / nl], color, [sway, uvFlag]));
        }
        grid.push(row);
      }
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < segs; s++) {
          const a = grid[r][s];
          const b = grid[r + 1][s];
          const c = grid[r + 1][s + 1];
          const d = grid[r][s + 1];
          addQuad(a, b, c, d);
        }
      }
    }

    function upload(gl, useUint32 = true) {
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

      const vPos = bindAttr(0, pos, 3);
      const vNorm = bindAttr(1, norm, 3);
      const vCol = bindAttr(2, col, 3);
      const vAux = bindAttr(3, aux, 2);

      const ebo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
      const idxType = useUint32 || vertCount > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        idxType === gl.UNSIGNED_INT ? new Uint32Array(idx) : new Uint16Array(idx),
        gl.STATIC_DRAW
      );

      gl.bindVertexArray(null);
      return {
        vao,
        count: idx.length,
        idxType,
        buffers: [vPos, vNorm, vCol, vAux, ebo],
      };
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
      upload,
      get vertexCount() { return vertCount; },
    };
  }

  function drawMesh(gl, mesh) {
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, mesh.idxType, 0);
  }

  global.QLJS3D = global.QLJS3D || {};
  global.QLJS3D.gl = {
    createProgram,
    createMeshBuilder,
    drawMesh,
  };
})(window);
