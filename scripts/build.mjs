// Build script: bundles BOTH
//  1) Real-Time 3D Tour  -> index.html & outputs/千里江山图-3D漫游.html
//  2) 2D Handscroll v2.0 -> scroll.html & outputs/千里江山图.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const outDir = path.join(rootDir, 'outputs');

fs.mkdirSync(outDir, { recursive: true });

function bundleApp({ dir, templateFile, cssFile, jsOrder, outputs }) {
  const template = fs.readFileSync(path.join(dir, templateFile), 'utf8');
  const css = fs.readFileSync(path.join(dir, cssFile), 'utf8');
  const jsBundle = jsOrder
    .map((file) => `/* ===== ${file} ===== */\n${fs.readFileSync(path.join(dir, file), 'utf8')}`)
    .join('\n\n');

  const html = template
    .replace('<!-- INJECT_CSS -->', `<style>\n${css}\n  </style>`)
    .replace('<!-- INJECT_JS -->', `<script>\n${jsBundle}\n  </script>`);

  for (const dest of outputs) {
    fs.writeFileSync(dest, html, 'utf8');
  }
  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${outputs.map((p) => path.relative(rootDir, p)).join(' & ')} (${kb} KB)`);
}

// 1. 2D Handscroll v2.0
bundleApp({
  dir: srcDir,
  templateFile: 'template.html',
  cssFile: 'styles.css',
  jsOrder: [
    'prng.js',
    'palette.js',
    'silk.js',
    'mountain.js',
    'nature.js',
    'architecture.js',
    'scene.js',
    'app.js',
  ],
  outputs: [
    path.join(outDir, '千里江山图.html'),
    path.join(rootDir, 'scroll.html'),
  ],
});

// 2. Real-Time 3D WebGL2 Interactive Tour (flagship index.html)
bundleApp({
  dir: path.join(srcDir, 'tour3d'),
  templateFile: 'template3d.html',
  cssFile: 'styles3d.css',
  jsOrder: [
    'math.js',
    'gl.js',
    'terrain.js',
    'shaders.js',
    'architecture3d.js',
    'nature3d.js',
    'audio.js',
    'app3d.js',
  ],
  outputs: [
    path.join(outDir, '千里江山图-3D漫游.html'),
    path.join(rootDir, 'index.html'),
  ],
});
