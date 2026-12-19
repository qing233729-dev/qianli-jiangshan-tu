// Run the same terrain and movement code without a browser or a GPU.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read=file=>fs.readFileSync(new URL('../src/cascade/'+file+'.js',import.meta.url),'utf8');
const files=['tools','terrain','timber','grove','water','path'];
const model=vm.runInNewContext([read('ink'),read('cliffs'),'(()=>{',
  ...files.map(f=>read('tour/'+f)),
  'scenery();return {guide,scenes,duration,road,travel,walkFloor,flightFloor,aim,land,eyeLevel};})()'
].join('\n'));

const {guide,scenes,duration,road,travel,walkFloor,flightFloor,aim,land,eyeLevel}=model;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
let last=guide(0);
for(let i=0;i<=duration*30;i++){
  const t=i/30,p=guide(t);
  assert(p.y>=flightFloor(p.x,p.z),'Low camera at '+t);
  assert(distance(p,last)<.5,'Camera jump at '+t);
  assert(Math.cos(p.yaw-last.yaw)>.996 && Math.abs(p.pitch-last.pitch)<.08,'Abrupt turn at '+t);
  last=p;
}
assert(distance(last,guide(0))<1e-6);
for(const scene of scenes){
  const cam=aim(...scene);
  land(cam);
  const f=walkFloor(cam.x,cam.z);
  assert(f!==null && Math.abs(cam.y-f-eyeLevel)<1e-4,'Invalid landing');
}
const testRoad=points=>{
  const [x,z]=points[0],cam={x,z,y:walkFloor(x,z)+eyeLevel};
  for(const [a,b] of points.slice(1)){
    travel(cam,'walk',a-cam.x,0,b-cam.z);
    assert(Math.hypot(cam.x-a,cam.z-b)<.001,'Blocked path near '+[a,b]);
  }
};
const walk=[[-85,0],[-69,0],...road];
testRoad(walk);testRoad(walk.reverse());
const bridge=aim(...scenes[3]);
travel(bridge,'walk',13,0,0);
for(const side of [-1,1]){
  travel(bridge,'walk',0,0,side*7);
  assert(bridge.z*side>.9 && bridge.z*side<1.12,'Bridge rail');
}
const wheel=aim(...scenes[4]);
travel(wheel,'fly',0,-100,0);
assert(wheel.y>=.94,'Water level');
console.log('PASS',duration*30,'camera intervals, loop, landings, path both ways, bridge rails, water level');
