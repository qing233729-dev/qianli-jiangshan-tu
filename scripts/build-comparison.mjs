// Optional, standalone before/after proof. Neither viewer depends on this file.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const previous = 'df093d695d0ef8d94abd18e31d18d2e848591443';
const read = name => fs.readFileSync(new URL(name,root),'utf8').replaceAll('\r\n','\n');
const pages = ['index.html','cascade.html'];
const source = {
  before: pages.map(name => execFileSync('git',['show',previous+':'+name],{
    cwd:fileURLToPath(root),encoding:'utf8',maxBuffer:4*1024*1024,windowsHide:true,
  })),
  after: pages.map(read),
};
// Escape closing tags (especially </script>) inside the nested HTML.
const payload = JSON.stringify(source).replaceAll('</','<\\/');
const html = read('src/compare.html').replace('__PAGES__',()=>payload);
const output = new URL('docs/compare.html',root);
fs.writeFileSync(output,html,'utf8');
console.log(fileURLToPath(output), Buffer.byteLength(html),'bytes');
