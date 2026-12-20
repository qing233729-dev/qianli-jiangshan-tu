// Rebuild the actual draw meshes with a no-op GPU, including the pavilion roofs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = name => fs.readFileSync(new URL('../src/tour3d/'+name+'.js', import.meta.url), 'utf8');
const context = vm.createContext({window:{}, console});
for (const file of ['../scene-chunks','math','gl','terrain','navigation','architecture3d']) {
  vm.runInContext(read(file),context);
}
const {math,gl,terrain,navigation,arch3d} = context.window.QLJS3D;
const gpu = new Proxy({}, {get: () => () => null});
const world = navigation.createNavigation();
terrain.buildTerrainMesh(gpu,world.terrain);
terrain.buildSculptedPeaksMesh(gpu,world.terrain);
arch3d.buildAllArchitecture(gpu,gl.createMeshBuilder(),world.architecture);

const source = read('app3d');
function data(name) {
  const expression = source.split('const '+name+' = ')[1]?.split(';')[0];
  assert(expression,'missing path definition '+name);
  return vm.runInContext('('+expression+')',context);
}

const {BRIDGE} = terrain;
const start = x => [x,terrain.getBridgeDeckY(x)+1.85,BRIDGE.z];
const walker = start(-29);
world.move(walker,70,0,0,true);
assert(Math.abs(walker[0]-41)<.001,'east bridge gate');
world.move(walker,-82,0,0,true);
assert(Math.abs(walker[0]+41)<.001,'west bridge gate');
for (const x of [-28,-10,0,9,26]) for (const direction of [-1,1]) {
  const pos = start(x);
  world.move(pos,0,0,direction*50,true);
  assert(terrain.isOnBridge(pos[0],pos[2]), 'walked through a rail at '+x);
  assert(Math.abs(pos[2]-BRIDGE.z) > 1, 'immobile on deck at '+x);
}
const fly = [0,1,10];
world.move(fly,0,-30,0,false);
assert(fly[1]>12, 'inside pavilion');
world.move(fly,1,-128,-86,false);
assert(fly[1]>=102,'under the summit');
world.move(fly,800,200,-700,false);
assert.deepEqual(fly,[navigation.bounds.east,128,navigation.bounds.north]);
for (const {id,pos:[x,y,z]} of data('VISTAS')) assert(y>=world.flyFloor(x,z),id);
for (const [x,z,b,h,,,style,a,c] of terrain.SCULPTED_PEAKS) {
  if (style === 3 || Math.abs(x+a)>205 || z+c < -162) continue;
  assert(world.surface(x+a,z+c) >= b+h-.01,'missing peak '+[x,z]);
}
console.log('PASS bridge, gates, rails, viewpoints, peak and roof clearance, flight limits');

const count = 4000;
function inspect(name,path,scale) {
  let depth = Infinity;
  for (let i=0;i<count;i++) {
    const t = i/count;
    const [x,y,z] = math.sampleSpline(path,t,true);
    const [nx,ny,nz] = math.sampleSpline(path,(t+1/count)%1,true);
    assert(Math.hypot(nx-x,ny-y,nz-z)<.5,name+' jump at '+i);
    if (name==='tour') {
      assert(y>=world.flyFloor(x,z),'tour at '+i);
      continue;
    }
    // Same centred tangent and hull dimensions as the rendered vessel.
    const [ax,,az] = math.sampleSpline(path,(t+.997)%1,true);
    const [bx,,bz] = math.sampleSpline(path,(t+.003)%1,true);
    const angle = Math.atan2(bz-az,bx-ax);
    const c = scale*Math.cos(angle), s = scale*Math.sin(angle);
    for (const [u,v] of [[0,0],[3.7,0],[-3.5,0],[2.7,.83],[2.7,-.83],[-2.7,.83],[-2.7,-.83]]) {
      depth = Math.min(depth, -world.surface(x+u*c-v*s,z+u*s+v*c));
    }
  }
  if (name!=='tour') assert(depth>.1,name+' minimum depth '+depth);
  console.log('PASS',name,count,'samples',Number.isFinite(depth)?'min depth '+depth.toFixed(2):'');
}
inspect('tour',data('TOUR_POS'),0);
inspect('boat',data('BOAT_LOOP'),0);
data('boats').forEach(({path,scale},i) => inspect('vessel '+i,path,scale));
