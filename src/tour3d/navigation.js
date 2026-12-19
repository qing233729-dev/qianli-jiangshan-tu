// The shore, the sculpted peaks and the architecture are separate draw calls.
// Project their triangles once. Sampling the shore function alone misses the peaks.
(function (global) {
  'use strict';
  const { clamp } = global.QLJS3D.math;
  const { BRIDGE, getBridgeDeckY, isOnBridge } = global.QLJS3D.terrain;
  const bounds = { west: -205, east: 205, north: -162, south: 148 };
  const scale = 2, cols = 841, rows = 641;

  function createNavigation() {
    const land = new Float32Array(cols * rows).fill(-5);
    const roof = new Float32Array(cols * rows).fill(-5);
    function project(layer, pos, idx) {
      for (let i = 0; i < idx.length; i += 3) {
        const a = 3 * idx[i], b = 3 * idx[i+1], c = 3 * idx[i+2];
        const x = (pos[a] + 210) * scale, z = (pos[a+2] + 165) * scale;
        const ux = (pos[b] - pos[a]) * scale, uz = (pos[b+2] - pos[a+2]) * scale;
        const vx = (pos[c] - pos[a]) * scale, vz = (pos[c+2] - pos[a+2]) * scale;
        const det = ux * vz - vx * uz;
        if (Math.abs(det) < 1e-7) continue;
        const loX = Math.max(0, Math.ceil(x + Math.min(0, ux, vx)));
        const hiX = Math.min(cols - 1, Math.floor(x + Math.max(0, ux, vx)));
        const loZ = Math.max(0, Math.ceil(z + Math.min(0, uz, vz)));
        const hiZ = Math.min(rows - 1, Math.floor(z + Math.max(0, uz, vz)));
        for (let j = loZ; j <= hiZ; j++) for (let k = loX; k <= hiX; k++) {
          const u = ((k-x) * vz - (j-z) * vx) / det;
          const v = ((j-z) * ux - (k-x) * uz) / det;
          if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
          const h = pos[a+1] + u * (pos[b+1] - pos[a+1]) + v * (pos[c+1] - pos[a+1]);
          const at = j * cols + k;
          if (h > layer[at]) layer[at] = h;
        }
      }
    }

    function sample(layer, x, z, highest = false) {
      const u = clamp((x + 210) * scale, 0, cols - 1.001);
      const v = clamp((z + 165) * scale, 0, rows - 1.001);
      const i = Math.floor(v) * cols + Math.floor(u);
      const a = layer[i], b = layer[i+1], c = layer[i+cols], d = layer[i+cols+1];
      if (highest) return Math.max(a,b,c,d);
      const s = u % 1, t = v % 1;
      return (a + (b-a)*s)*(1-t) + (c + (d-c)*s)*t;
    }
    function surface(x,z) {
      return Math.max(sample(land,x,z,true), sample(roof,x,z,true));
    }
    function flyFloor(x,z) {
      return Math.max(1.8, surface(x,z) + 1.55);
    }
    function walkFloor(x,z) {
      const dx = Math.abs(x), dz = Math.abs(z - BRIDGE.z);
      if (isOnBridge(x,z)) {
        if (dx < BRIDGE.pavHalfW && dz > 4.1 &&
            (Math.abs(dx - 2) < .58 || Math.abs(dx - 4.75) < .58)) return null;
        return getBridgeDeckY(dx < BRIDGE.pavHalfW ? 0 : x);
      }
      // Leave the bridge through its two gates, never through a side rail.
      if (dx <= BRIDGE.xRight && dz < BRIDGE.width * .65) return null;
      const h = sample(land,x,z);
      if (h < .3 || h > 9 || sample(land,x,z,true) - h > .68) return null;
      if (dx < BRIDGE.xRight + 4 && dz < 1.63) {
        const mix = Math.min(1, dx - BRIDGE.xRight);
        return BRIDGE.deckEndY * (1 - mix) + h * mix;
      }
      if (dx > BRIDGE.xRight + .5 && sample(roof,x,z,true) > h + .9) return null;
      return h;
    }
    function move(pos, dx, dy, dz, walking) {
      // Use the same short steps for keyboard, wheel and touch, including a large
      // trackpad delta in a single frame. Test the other axis for wall sliding.
      const n = Math.max(1, Math.ceil(Math.hypot(dx,dz)/.15));
      for (let i=0; i<n; i++) {
        const x = clamp(pos[0]+dx/n,bounds.west,bounds.east);
        const z = clamp(pos[2]+dz/n,bounds.north,bounds.south);
        if (!walking) {
          pos[0]=x; pos[2]=z;
          pos[1]=clamp(pos[1]+dy/n,flyFloor(x,z),128);
          continue;
        }
        for (const [a,b] of [[x,z],[x,pos[2]],[pos[0],z]]) {
          const h=walkFloor(a,b);
          if (h===null || Math.abs(pos[1]-1.85-h)>.44) continue;
          pos[0]=a; pos[1]=h+1.85; pos[2]=b;
          break;
        }
      }
    }
    return {
      terrain: (pos,idx) => project(land,pos,idx),
      architecture: (pos,idx) => project(roof,pos,idx),
      ground: (x,z) => sample(land,x,z),
      surface, flyFloor, walkFloor, move,
    };
  }
  global.QLJS3D.navigation = { createNavigation, bounds };
})(window);
