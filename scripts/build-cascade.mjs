// Build from source only. Neither a scan nor any generated previews are build inputs.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../',import.meta.url);
const read = name => fs.readFileSync(new URL('src/cascade/'+name,root),'utf8').trimEnd().replaceAll('\r\n','\n');
const modules=['ink','cliffs','groves','village','horizon','west','east','gorge','banks','near','silk','worker'];
const paint=modules.map(name=>'// ── '+name+'.js ──\n'+read(name+'.js')).join('\n\n');
const trip=['tools','pigment','terrain','timber','grove','water','shaders','renderer','path','map','player'];
const tour="function createTour($,exit,fallback){\n  'use strict';\n"+
  read('../scene-chunks.js')+'\n'+
  read('../brushwork.js')+'\n'+
  trip.map(name=>'// ── tour/'+name+'.js ──\n'+read('tour/'+name+'.js')).join('\n\n')+'\n}';
const html = read('template.html')
  .replace('/* STYLE */',()=>read('style.css')+'\n'+read('tour/panel.css'))
  .replace('<!-- TOUR -->',()=>read('tour/panel.html'))
  .replace('/* PAINT */',()=>"'use strict';\n"+paint)
  .replace('/* VIEWER */',()=>tour+'\n'+read('viewer.js'))+'\n';
if (/<img\b|<script[^>]+\bsrc=|data:image|https?:\/\//i.test(html)) {
  throw Error('Expected a self-contained painting with no embedded or external media.');
}
const output=new URL('cascade.html',root);
fs.writeFileSync(output,html);
console.log(fileURLToPath(output),Buffer.byteLength(html),'bytes');
