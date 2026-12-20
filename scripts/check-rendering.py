"""Compare the pixels of culled and unculled frames, or benchmark WebGL draws."""
import argparse
from pathlib import Path
from statistics import mean, median
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CLOCK = """
(() => {
  let queued=[], id=0, triangles=0;
  window.requestAnimationFrame=cb=>{queued.push([++id,cb]);return id};
  window.cancelAnimationFrame=i=>queued=queued.filter(([key])=>key!==i);
  window.advanceFrame=t=>{
    const batch=queued;queued=[];triangles=0;
    for(const [,cb] of batch)cb(t);
    return triangles;
  };
  const api=WebGL2RenderingContext.prototype, draw=api.drawElements;
  api.drawElements=function(...args){
    triangles+=args[1]/3;
    return draw.apply(this,args);
  };
})();
"""

# Read the actual color buffer synchronously before the browser clears it.
SWEEP = """
async cascade=>{
  const gl=document.querySelector(cascade?'#world':'#stage').getContext('webgl2');
  const image=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
  const result=[];
  let time=100;
  async function frame(name){
    const tris=advanceFrame(time+=1000/60);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,image);
    if(!tris||gl.getError()||gl.isContextLost())throw Error('Missing frame: '+name);
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',image));
    result.push([name,Array.from(digest).join('.'),tris]);
  }
  if(cascade){
    const bar=document.querySelector('#scrub');
    for(let i=0;i<14;i++){
      bar.value=i*Number(bar.max)/14;
      bar.dispatchEvent(new Event('input'));
      await frame('guide '+i);
    }
    for(const button of document.querySelectorAll('#tourSpots button')){
      button.click();
      await frame(button.innerText);
    }
  }else{
    const scene=window.__QLJS3D__;
    for(const id of ['overview','opening','main-peak','long-bridge','layered-peaks','distant-water','handscroll']){
      scene.setVista(id);
      await frame(id);
    }
    scene.setMode('walk');
    await frame('walk');
    for(let i=0;i<18;i++){
      const a=2*Math.PI*i/18;
      scene.setCamera([0,5,27],[40*Math.cos(a),6+13*Math.sin(a*3),27+40*Math.sin(a)]);
      await frame('turn '+i);
    }
    scene.setMode('boat');
    for(let i=0;i<6;i++)await frame('boat '+i);
  }
  return result;
}
"""

BENCH = """
([mode,n])=>{
  const gl=document.querySelector(mode==='cascade'?'#world':'#stage').getContext('webgl2');
  const pixel=new Uint8Array(4);
  if(mode==='overview')__QLJS3D__.setVista(mode);
  else if(mode!=='cascade')__QLJS3D__.setMode(mode);
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const times=[],counts=[];
  let stamp=window.frameStamp||performance.now();
  for(let i=-10;i<n;i++){
    const start=performance.now();
    const tris=advanceFrame(stamp+=1000/60);
    gl.readPixels(12,12,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const ms=performance.now()-start;
    if(i>=0){times.push(ms);counts.push(tris)}
  }
  window.frameStamp=stamp;
  if(!Math.min(...counts)||gl.getError()||gl.isContextLost())throw Error('Missing frame: '+mode);
  return {times,counts,renderer:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL)};
}
"""


def run(browser, path, cascade, bench, software):
    size = ((800, 450) if software else (1920, 1080)) if bench else (640, 360)
    page = browser.new_page(offline=True, viewport=dict(width=size[0], height=size[1]))
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script(CLOCK)
    if not bench:
        page.add_init_script('performance.now=()=>100')
    page.goto(path.as_uri() + ('#tour' if cascade else '?ui=0&quality=full'))
    if cascade:
        page.evaluate('advanceFrame(0); advanceFrame(0);')
    else:
        page.wait_for_function('window.__QLJS3D__?.ready', polling=50)
        page.evaluate('__QLJS3D__.setUiHidden(true,true)')
    frames = []
    if bench:
        n = 16 if software else 100
        for mode in (('cascade',) if cascade else ('overview', 'walk', 'boat')):
            stats = page.evaluate(BENCH, [mode, n])
            if mode == 'overview':
                print(stats['renderer'], size, n, 'samples per view')
            ms = sorted(stats['times'])
            print(f"{mode}: median {median(ms):.2f} ms, p95 {ms[int(.95*n)]:.2f} ms, "
                  f"mean {mean(stats['counts']):,.0f} submitted triangles", flush=True)
    else:
        frames = page.evaluate(SWEEP, cascade)
    page.context.close()
    assert not errors, errors
    return frames


def check(browser, path, cascade):
    actual = run(browser, path, cascade, False, False)
    # Keep the same index order and shaders. Disable only frustum rejection.
    html = path.read_text(encoding='utf-8')
    marker = 'if (!mesh.tiles || !frustum)'
    assert html.count(marker) == 1, 'Could not locate SceneChunks.draw'
    with TemporaryDirectory() as temp:
        reference = Path(temp) / path.name
        reference.write_text(html.replace(marker, 'if (true)'), encoding='utf-8')
        expected = run(browser, reference, cascade, False, False)
    assert len(actual) == len(expected) and len(actual) >= 20
    assert len({f[1] for f in actual}) >= 14, 'Static or empty frames'
    assert any(a[2] < b[2] for a, b in zip(actual, expected)), 'Culling inactive'
    different = [a[0] for a, b in zip(actual, expected) if a[:2] != b[:2]]
    assert not different, (path.name, different)
    print(f'PASS {path.name}: {len(actual)} frames identical with and without culling', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel', default='chrome')
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--bench', action='store_true', help='Measure frame costs instead of comparing pixels')
    parser.add_argument('--software', action='store_true', help='Benchmark SwiftShader at 800x450')
    args = parser.parse_args()
    # Hardware MSAA can vary by a few edge samples even on identical reruns.
    # Use the same deterministic rasterizer for both sides of exact pixel tests.
    software = not args.bench or args.software
    flags = ['--use-angle=swiftshader', '--disable-gpu-compositing'] if software else []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, args=flags)
        for file in ('index.html', 'cascade.html'):
            path = args.root.resolve() / file
            if args.bench:
                run(browser, path, file == 'cascade.html', True, args.software)
            else:
                check(browser, path, file == 'cascade.html')
        browser.close()
