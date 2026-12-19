// Build script: bundles modular src/* files into a zero-dependency single HTML file
import './build-cascade.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const outDir = path.join(rootDir, 'outputs');

const jsOrder = [
  'prng.js',
  'palette.js',
  'silk.js',
  'mountain.js',
  'nature.js',
  'architecture.js',
  'scene.js',
  'app.js',
];

fs.mkdirSync(outDir, { recursive: true });

const template = fs.readFileSync(path.join(srcDir, 'template.html'), 'utf8');
const css = fs.readFileSync(path.join(srcDir, 'styles.css'), 'utf8');
const jsBundle = jsOrder
  .map((file) => {
    const body = fs.readFileSync(path.join(srcDir, file), 'utf8');
    return `/* ===== ${file} ===== */\n${body}`;
  })
  .join('\n\n');

const html = template
  .replace('<!-- INJECT_CSS -->', `<style>\n${css}\n  </style>`)
  .replace('<!-- INJECT_JS -->', `<script>\n${jsBundle}\n  </script>`);

const outPath = path.join(outDir, '千里江山图.html');
fs.writeFileSync(outPath, html, 'utf8');
// Keep the old standalone download self-contained. Only the site links to the second work.
const siteStyles = fs.readFileSync(path.join(srcDir, 'site.css'), 'utf8');
const site = html
  .replace('</style>', siteStyles + '</style>')
  .replace('</h1>', ' <a href="./cascade.html">双瀑溪桥</a> <a href="./cascade.html#tour">入画 ↗</a></h1>');
fs.writeFileSync(path.join(rootDir, 'index.html'), site, 'utf8');

const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built ${outPath} & index.html (${kb} KB)`);
