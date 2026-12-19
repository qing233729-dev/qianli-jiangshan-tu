"""Check guide time and full-size screenshots with software WebGL on Chromium."""
import argparse
from pathlib import Path
from struct import unpack
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def run(browser, cascade):
    p = browser.new_page(offline=True, viewport={'width':640, 'height':360})
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    if cascade:
        p.goto((ROOT/'cascade.html').as_uri()+'#tour')
        p.wait_for_selector('#tour[data-mode=guide]')
    else:
        p.goto((ROOT/'index.html').as_uri()+'?mode=tour')
        p.wait_for_selector('body[data-nav=tour]')
    canvas = p.locator('#world' if cascade else '#stage')
    # Exclude shader warmup and allow the quality controller to settle.
    p.wait_for_timeout(5200)
    info = canvas.evaluate("""async c=>{
      const gl=c.getContext('webgl2'), ext=gl.getExtension('WEBGL_debug_renderer_info');
      const guide=document.querySelector('#scrub');
      const times=[];
      for(let i=0;i<=24;i++){
        const at=await new Promise(requestAnimationFrame);
        const progress=guide ? +guide.value : window.__QLJS3D__.getStats().tourT/.014;
        times.push([at,progress]);
      }
      let simulated=0,expected=0;
      for(let i=1;i<times.length;i++) {
        expected+=Math.min(.35,(times[i][0]-times[i-1][0])*.001);
        const step=times[i][1]-times[i-1][1];
        simulated+=step<0?step+(guide?124:1/.014):step;
      }
      return {
        renderer:ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),error:gl.getError(),
        expected,simulated,elapsed:(times.at(-1)[0]-times[0][0])*.001,
        buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
        quality:window.__QLJS3D__?.getStats().quality
      };
    }""")
    assert info['error']==0 and 'SwiftShader' in info['renderer'],info
    assert abs(info['simulated']-info['expected'])<.12 and info['simulated']>0,info
    if not cascade:
        if info['elapsed']>1.6:
            assert info['quality'] < 1 and info['buffer'][0] < 640,info
        with p.expect_download() as download:
            p.locator('#btn-shot').click()
        image = download.value.path().read_bytes()
        assert unpack('>II',image[16:24])==(640,360) and len(image)>15_000
        before = p.evaluate('__QLJS3D__.getStats().tourT')
        p.wait_for_function('t=>__QLJS3D__.getStats().tourT!==t',arg=before)
    assert not errors,errors
    print('PASS',p.url.split('/')[-1],'SwiftShader',info['buffer'],
          '24 intervals in %.2fs, guide advanced %.2fs' % (info['elapsed'],info['simulated']),flush=True)
    p.context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel', default='chrome')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=args.channel,
            args=['--use-angle=swiftshader','--disable-gpu-compositing'])
        for cascade in (False,True):
            run(browser,cascade)
        browser.close()
