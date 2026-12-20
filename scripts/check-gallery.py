"""Offline UI regressions for the combined gallery, with Chromium touch emulation."""
from contextlib import contextmanager
from pathlib import Path
from struct import unpack
from urllib.parse import unquote
import argparse
import math
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WIDTHS = [(1440,810),(1024,768),(912,500),(800,600),(721,600),(390,844),(320,568),
          (844,390),(568,320),(667,375),(360,640),(768,1024)]
INDEX = 'index.html'
SCROLL = 'scroll.html'
OFFLINE = 'outputs/千里江山图-3D漫游.html'
NO_GL = """const original=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(t,...a){
  return t==='webgl2'?null:original.call(this,t,...a);
}"""


@contextmanager
def page(browser, filename, suffix='', touch=False, setup=''):
    context = browser.new_context(offline=True, viewport=dict(width=1280,height=720),
                                  has_touch=touch, is_mobile=touch)
    p = context.new_page()
    errors = []
    p.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    if setup:
        p.add_init_script(setup)
    try:
        p.goto((ROOT / filename).as_uri()+suffix)
        yield p
        assert not errors, errors
    finally:
        context.close()


def ready(p):
    p.wait_for_selector('#loader.hidden', state='attached')
    p.wait_for_selector('#loader',state='hidden')


def layout(p, selectors, pairs=()):
    for w,h in WIDTHS:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate('() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        problems = p.evaluate("""([query,pairs])=>{
          const problems=[];
          for (const e of document.querySelectorAll(query)){
            const r=e.getBoundingClientRect();
            if(!r.width || getComputedStyle(e).visibility==='hidden')continue;
            const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            if (!e.contains(hit) || r.left<-.5 || r.top<-.5 ||
                r.right>innerWidth+.5 || r.bottom>innerHeight+.5)
              problems.push([e.id||e.innerText,hit?.id||hit?.tagName,r.toJSON()]);
          }
          for (const pair of pairs){
            const [a,b]=pair.map(s=>document.querySelector(s).getBoundingClientRect());
            if (a.width*b.width && a.x<b.right && b.x<a.right && a.y<b.bottom && b.y<a.bottom)
              problems.push(pair);
          }
          return problems;
        }""", [selectors,pairs])
        assert not problems, (p.url,w,h,problems)
    p.set_viewport_size(dict(width=1280,height=720))


def screenshot(p, selector, dimensions):
    with p.expect_download() as download:
        p.locator(selector).click()
    data = download.value.path().read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    assert unpack('>II',data[16:24])==dimensions
    assert len(data) > 50_000, 'Unexpectedly small image'


def controls(p):
    layout(p,'.top-actions > *, .bottom-dock button, #stick, #altitude button, #minimap',
           [('.title-plaque','.top-actions'),('.bottom-dock','.caption-card'),
            ('.top-actions','.bottom-dock')])
    p.locator('#btn-hide-ui').click()
    assert not p.locator('.bottom-dock').is_visible()
    p.locator('#show-ui-btn').click()
    p.locator('#btn-demo').click()
    p.wait_for_selector('[data-stage="2"].active',timeout=6000)
    p.keyboard.press('3')
    assert p.locator('#btn-demo').inner_text()=='设色演示'
    for n in [1,2,3,4,5]:
        p.locator(f'button[data-stage="{n}"]').click()
        assert p.locator('.stage-chip.active').get_attribute('data-stage')==str(n)


def river(browser):
    with page(browser,INDEX,'?mode=bad&stage=x&mood=bad') as p:
        ready(p)
        def stats():
            return p.evaluate('__QLJS3D__.getStats()')
        assert stats()['stage']==5 and stats()['navMode']=='fly'
        controls(p)
        moods=set()
        for _ in range(4):
            p.locator('#btn-mood').click()
            moods.add(stats()['mood'])
        assert len(moods)==4
        vistas = p.locator('.vista-chip').all()
        assert len(vistas) == 7 and p.locator('[data-vista=handscroll]').count() == 1
        for btn in vistas:
            btn.click()
            p.wait_for_function('!__QLJS3D__.getStats().flying', timeout=9000)
            s=stats()
            assert s['pos'][1]>=s['surface']+1.5 and btn.evaluate("b=>b.matches('.active')")
            if btn.get_attribute('data-vista') == 'handscroll':
                assert abs(s['fov']-62) < .1
                p.mouse.move(650,315)
                p.mouse.down()
                p.mouse.move(720,315,steps=6)
                p.mouse.up()
                p.wait_for_timeout(500)
                after=stats()
                assert abs(after['yaw']-s['yaw'])>.25 and after['pos']==s['pos']
                assert abs(after['fov']-s['fov'])<.1, (s,after)
        p.locator('[data-mode=walk]').click()
        p.mouse.move(480,330)
        p.mouse.wheel(0,-2000)
        p.wait_for_function('__QLJS3D__.getStats().pos[0]>-28.9')
        x,y,z=stats()['pos']
        assert -29<x<=-22.9 and y>4 and z==10
        p.keyboard.down('w')
        p.wait_for_function('x=>__QLJS3D__.getStats().pos[0]>x+.3',arg=x)
        p.evaluate("window.dispatchEvent(new Event('blur'))")
        still=stats()['pos']
        p.wait_for_timeout(400)
        p.keyboard.up('w')
        assert still==stats()['pos']
        p.locator('[data-mode=boat]').click()
        p.keyboard.press('Space')
        assert stats()['navMode']=='tour'
        p.keyboard.press('Space')
        assert stats()['navMode']=='fly'
        p.locator('[data-mode=tour]').click()
        p.keyboard.press('ArrowUp')
        assert stats()['navMode']=='fly'
        # Pick the 101-unit summit using the actual radar hit area.
        p.locator('#minimap').evaluate("""m=>{
          const r=m.getBoundingClientRect();
          m.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*211/420,
            clientY:r.top+r.height*89/315,bubbles:true}));
        }""")
        p.wait_for_function('!__QLJS3D__.getStats().flying')
        s=stats()
        assert s['pos'][1]>101 and s['pos'][1]>=s['surface']+17, s
        p.keyboard.down('q')
        p.wait_for_timeout(1500)
        p.keyboard.up('q')
        s=stats()
        assert s['surface']+1.5 < s['pos'][1] < s['surface']+16, s
        p.locator('#btn-audio').click()
        assert p.locator('#btn-audio.active').count()==1
        p.locator('#btn-audio').click()
        assert p.evaluate("document.querySelector('#stage').getContext('webgl2').getError()")==0
        screenshot(p,'#btn-shot',(1280,720))
        p.locator('a[href="./scroll.html"]').click()
        ready(p)
        assert p.url.endswith(SCROLL)
    print('PASS modes, radar, clearance, wheel, blur, 7 vistas, free-look FOV, 4 moods, sound and screenshot',flush=True)


def scroll(browser):
    with page(browser,SCROLL,'?stage=x&chapter=nonsense') as p:
        ready(p)
        def stats():
            return p.evaluate('__QLJS_VIEWER__.getStats()')
        assert stats()['currentStage']==5
        controls(p)
        for btn in p.locator('.chapter-chip').all():
            btn.click()
            assert btn.evaluate("b=>b.matches('.active')")
        overview=p.locator('[data-chapter=overview]')
        overview.click()
        p.locator('#btn-auto').click()
        x=stats()['tx']
        assert x>2500
        p.wait_for_function('x=>__QLJS_VIEWER__.getStats().tx<x-5',arg=x)
        p.keyboard.press('Space')
        x=stats()['tx']
        p.wait_for_timeout(220)
        assert not stats()['autoUnroll'] and stats()['tx']==x
        p.keyboard.press('Space')
        p.wait_for_function('x=>__QLJS_VIEWER__.getStats().tx<x-2',arg=x)
        p.evaluate('__QLJS_VIEWER__.setCamera(0,640,1.1)')
        p.wait_for_function('!__QLJS_VIEWER__.getStats().autoUnroll')
        p.locator('#btn-auto').click()
        assert stats()['autoUnroll'] and stats()['tx']>2500
        overview.click()
        p.locator('#minimap-wrap').click(position={'x':12,'y':12})
        assert stats()['tx']<2000
        p.keyboard.press('m')
        assert stats()['loupeEnabled']
        p.locator('#btn-living').click()
        assert not stats()['livingEnabled']
        p.locator('#btn-light').click()
        screenshot(p,'#btn-export',(4400,1280))
        p.locator('a[href$="#tour"]').click()
        p.wait_for_selector('#tour[data-mode=guide]')
    print('PASS chapters, fit, auto-unroll, pause, restart, minimap, lens, layers and PNG',flush=True)

def gestures(browser):
    for filename in (INDEX, SCROLL):
        with page(browser,filename,touch=True) as p:
            ready(p)
            layout(p,'.top-actions > *, .bottom-dock button, #stick, #altitude button, #minimap')
            p.set_viewport_size(dict(width=390,height=844))
            cdp=p.context.new_cdp_session(p)
            def event(action, *coords):
                points=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(coords)]
                cdp.send('Input.dispatchTouchEvent',dict(type=action,touchPoints=points))
            if filename==INDEX:
                p.locator('[data-mode=walk]').tap()
                stick=p.locator('#stick').bounding_box()
                x=stick['x']+stick['width']/2
                y=stick['y']+stick['height']/2
                event('touchStart',(x,y),(202,307))
                event('touchMove',(x,y-32),(262,320))
                p.wait_for_timeout(410)
                event('touchEnd')
                s=p.evaluate('__QLJS3D__.getStats()')
                assert s['pos'][0]>-28 and abs(s['yaw']+math.pi/2)>.08,s
                p.locator('[data-mode=fly]').tap()
                r=p.locator('[data-lift="1"]').bounding_box()
                event('touchStart',(r['x']+18,r['y']+18))
                p.wait_for_timeout(350)
                event('touchCancel')
                a=p.evaluate('__QLJS3D__.getStats().pos')
                p.wait_for_timeout(260)
                assert a[1]>s['pos'][1]+1 and a==p.evaluate('__QLJS3D__.getStats().pos')
                p.locator('[data-mode=boat]').tap()
                assert not p.locator('#stick').is_visible()
            else:
                p.evaluate('__QLJS_VIEWER__.setCamera(2200,640,1)')
                event('touchStart',(145,370),(245,370))
                event('touchMove',(85,370),(305,370))
                event('touchEnd')
                a=p.evaluate('__QLJS_VIEWER__.getStats()')
                assert 2<a['tzoom']<2.4 and not a['dragging'],a
                event('touchStart',(145,320))
                event('touchMove',(245,320))
                event('touchCancel')
                b=p.evaluate('__QLJS_VIEWER__.getStats()')
                assert b['tx']<a['tx']-30 and not b['dragging'],b
    print('PASS simulated touch, simultaneous walking and turning, lift, pinch, cancel', flush=True)


def history(browser):
    with page(browser,'cascade.html',touch=True) as p:
        p.wait_for_selector('body[data-state] #sheet')
        layout(p,'header button, footer button')
        n=p.evaluate('history.length')
        for i in range(3):
            p.locator('#enter').tap()
            p.wait_for_selector('#tourLoading',state='hidden')
            p.wait_for_selector('#tour[data-mode=guide]')
            if i==0:
                p.locator('#chart').tap()
                layout(p,'.tour-ui button,#joystick,#tourMap,#scrub',
                       [('#mapPanel','#elevate'),('#mapPanel','.tour-bottom'),('#mapPanel','#joystick')])
                p.locator('#chart').tap()
            p.locator('#leave').tap()
            p.wait_for_function('!location.hash')
            assert p.evaluate('history.length')==n+1
        p.go_forward()
        p.wait_for_selector('#tour[data-mode=guide]')
        p.go_back()
        p.wait_for_selector('#tour',state='hidden')
        assert p.locator('#enter').is_visible()
    print('PASS cascade layout, three re-entries, forward and back', flush=True)


def failures(browser):
    for name,dest in [(INDEX,SCROLL),(OFFLINE,'outputs/千里江山图.html')]:
        with page(browser,name,setup=NO_GL) as p:
            p.locator('#loader a').click()
            ready(p)
            assert unquote(p.url).endswith(dest) and p.evaluate('__QLJS_VIEWER__.ready')
    for method in ('compileShader','checkFramebufferStatus'):
        setup=f'WebGL2RenderingContext.prototype.{method}=function(){{return 0}}'
        with page(browser,INDEX,setup=setup) as p:
            p.wait_for_selector('#loader a')
            assert p.locator('#loader button').is_visible()
    for name,selector,dest in [(INDEX,'#stage','#loader a'),('cascade.html','#world','#flatTrip')]:
        with page(browser,name,'#tour' if name!=INDEX else '') as p:
            if name==INDEX:
                ready(p)
            else:
                p.wait_for_selector('#tour[data-mode=guide]')
            p.locator(selector).evaluate("""el=>el.getContext('webgl2')
                .getExtension('WEBGL_lose_context').loseContext()""")
            p.wait_for_selector(dest,timeout=9000)
            if name==INDEX:
                assert not p.evaluate('__QLJS3D__.ready')
                p.locator('#loader button').click()
                ready(p)
                assert p.evaluate('__QLJS3D__.ready')
            else:
                p.wait_for_selector('body[data-state] #sheet')
                assert not p.locator('#tour').is_visible()
    print('PASS disabled WebGL2, offline links, shader and framebuffer errors, context loss and retry',
          flush=True)


def comparison(browser):
    with page(browser,'docs/compare.html','') as p:
        for view in ('overview','walk','boat','long-bridge','falls','overview'):
            p.locator(f'button[data-id="{view}"]').click()
            p.wait_for_function("!document.querySelector('output').textContent")
            # Compare a downsampled grid instead of serializing two full-size images.
            delta = p.evaluate("""()=>{
              const out=document.createElement('canvas');
              out.width=64;out.height=36;
              const ctx=out.getContext('2d',{willReadFrequently:true});
              const [left,right]=['before','after'].map(id=>{
                ctx.drawImage(document.getElementById(id),0,0,64,36);
                return ctx.getImageData(0,0,64,36).data;
              });
              if(!left[3]||!right[3])return 0;
              return left.reduce((sum,c,i)=>sum+Math.abs(c-right[i]),0)/left.length;
            }""")
            assert delta > 1, (view,delta)
        p.locator('input').press('Home')
        assert p.locator('#left').is_hidden()
        p.locator('input').press('End')
        assert p.locator('#right').is_hidden()
    print('PASS five before/after views and slider endpoints',flush=True)


if __name__=='__main__':
    tests=(river,scroll,gestures,history,failures,comparison)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel',default='chrome')
    parser.add_argument('--only',choices=[t.__name__ for t in tests])
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=args.channel)
        for test in tests:
            if not args.only or test.__name__==args.only:
                test(browser)
        browser.close()
    print('PASS',args.channel,'offline, no external requests or runtime errors')
