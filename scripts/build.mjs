// Build script: bundles all three zero-dependency experiences:
//  1) 《双瀑溪桥》 2D 临摹 & 3D 实时游览 -> cascade.html (via build-cascade.mjs)
//  2) 《长桥水亭》 2D 古绢长卷 v2.0      -> scroll.html (site) & outputs/千里江山图.html (standalone)
//  3) 《长桥水亭》 3D WebGL2 实时入画游览 -> index.html (site) & outputs/千里江山图-3D漫游.html (standalone)
import './build-cascade.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const outDir = path.join(rootDir, 'outputs');

fs.mkdirSync(outDir, { recursive: true });

function bundleApp({ dir, templateFile, cssFile, jsOrder, standaloneOut, siteOut, siteLinksHtml }) {
  const read = file => fs.readFileSync(path.join(dir, file), 'utf8').replaceAll('\r\n', '\n');
  const template = read(templateFile);
  const css = read(cssFile) + '\n' + read(path.relative(dir, path.join(srcDir,'controls.css')));
  const jsBundle = [path.relative(dir, path.join(srcDir,'controls.js')).replaceAll('\\','/'), ...jsOrder]
    .map((file) => `/* ===== ${file} ===== */\n${read(file)}`)
    .join('\n\n');

  const base = template
    .replace('<!-- INJECT_CSS -->', `<style>\n${css}\n  </style>`)
    .replace('<!-- INJECT_JS -->', `<script>\n${jsBundle}\n  </script>`);

  const standalone = base.replace('<!-- SITE_LINKS -->', '');
  fs.writeFileSync(standaloneOut, standalone, 'utf8');

  const site = base.replace('<!-- SITE_LINKS -->', siteLinksHtml);
  fs.writeFileSync(siteOut, site, 'utf8');

  const kb = (Buffer.byteLength(standalone, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${path.relative(rootDir, standaloneOut)} & ${path.relative(rootDir, siteOut)} (${kb} KB)`);
}

// 1. 2D Handscroll v2.0 (长桥水亭与主峰叠翠)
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
  standaloneOut: path.join(outDir, '千里江山图.html'),
  siteOut: path.join(rootDir, 'scroll.html'),
  siteLinksHtml:
    '<a class="pill-btn" href="./index.html" style="text-decoration:none" title="进入实时 3D 入画游览">3D 漫游</a>\n    <a class="pill-btn" href="./cascade.html" style="text-decoration:none" title="欣赏《双瀑溪桥》局部临摹">双瀑溪桥</a>\n    <a class="pill-btn" href="./cascade.html#tour" style="text-decoration:none" title="走进《双瀑溪桥》三维实景">入画 ↗</a>',
});

// 2. Real-Time 3D WebGL2 Interactive Tour (flagship index.html)
bundleApp({
  dir: path.join(srcDir, 'tour3d'),
  templateFile: 'template3d.html',
  cssFile: 'styles3d.css',
  jsOrder: [
    '../scene-chunks.js',
    '../brushwork.js',
    'math.js',
    'textures.js',
    'gl.js',
    'terrain.js',
    'navigation.js',
    'shaders.js',
    'architecture3d.js',
    'nature3d.js',
    'audio.js',
    'app3d.js',
  ],
  standaloneOut: path.join(outDir, '千里江山图-3D漫游.html'),
  siteOut: path.join(rootDir, 'index.html'),
  siteLinksHtml:
    '<a class="pill-btn" href="./scroll.html" title="切换至 2D 长卷与博物细观镜">2D 古卷</a>\n    <a class="pill-btn" href="./cascade.html#tour" title="游览《双瀑溪桥》三维场景">双瀑溪桥 ↗</a>',
});
