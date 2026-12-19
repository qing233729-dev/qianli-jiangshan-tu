"""Exercise the published standalone HTML offline with Playwright and Chromium."""
import argparse
from base64 import b64decode
from pathlib import Path
from time import monotonic
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'cascade.html').as_uri()
ERRORS = []


def start(browser, mobile=False, **options):
    ctx = browser.new_context(offline=True, has_touch=mobile, is_mobile=mobile,
                              viewport=dict(width=390, height=844) if mobile else dict(width=1600, height=900),
                              **options)
    page = ctx.new_page()
    page.on('pageerror', lambda exc: ERRORS.append(str(exc)))
    page.on('console', lambda msg: ERRORS.append(msg.text) if msg.type == 'error' else None)
    page.on('request', lambda req: ERRORS.append(req.url) if req.url.startswith('http') else None)
    return page


def mode(page, name):
    page.wait_for_selector('#tour[data-mode="' + name + '"]', timeout=25000)


def seek(page, seconds):
    page.locator('#scrub').evaluate("""(bar,t)=>{
        bar.value=t; bar.dispatchEvent(new Event('input'));
    }""", seconds)


def pixels(page):
    return page.evaluate("""async ()=>{
        await new Promise(requestAnimationFrame);
        const out=document.createElement('canvas');
        out.width=48;out.height=27;
        const c=out.getContext('2d');
        c.drawImage(document.querySelector('#world'),0,0,48,27);
        return Array.from(c.getImageData(0,0,48,27).data).filter((_,i)=>i%4===1);
    }""")


def capture(page, name):
    data = page.evaluate("""async ()=>{
        await new Promise(requestAnimationFrame);
        return document.querySelector('#world').toDataURL('image/jpeg',.94).split(',')[1];
    }""")
    (ROOT / 'docs' / ('tour-' + name + '.jpg')).write_bytes(b64decode(data))


def desktop(browser, previews):
    p = start(browser)
    begin = monotonic()
    p.goto(URL + '#tour')
    mode(p, 'guide')
    p.wait_for_function("Number(document.querySelector('#scrub').value)>.24")
    print('First guided frames in %.2fs' % (monotonic()-begin), flush=True)
    p.keyboard.press('Space')
    mode(p, 'paused')
    seek(p, 85)
    current = p.locator('#scrub').input_value()
    before = pixels(p)
    p.wait_for_timeout(470)
    after = pixels(p)
    assert current == p.locator('#scrub').input_value()
    assert max(before)-min(before) > 90, 'Empty WebGL frame'
    assert sum(abs(a-b)>10 for a,b in zip(before, after))>6, 'Wheel and water did not animate'
    if previews:
        for t, name in [(0,'overview'),(15,'bridge'),(85,'mill')]:
            seek(p, t)
            capture(p, name)
    seek(p, 123.8)
    p.locator('#playTour').click()
    mode(p, 'guide')
    p.wait_for_function("Number(document.querySelector('#scrub').value)<2")
    p.mouse.move(645, 440)
    p.mouse.down()
    p.mouse.move(769, 426, steps=8)
    p.mouse.up()
    mode(p, 'fly')
    p.mouse.wheel(0, -200)
    for i in (0,1,2,4,5,3):
        p.locator('#tourSpots button').nth(i).click()
        mode(p, 'walk' if i in (3,5) else 'fly')
        assert p.locator('#tourSpots button').nth(i).get_attribute('aria-pressed')=='true'
    if previews:
        capture(p, 'walk')
    before = pixels(p)
    p.keyboard.down('w')
    p.wait_for_timeout(1050)
    p.keyboard.up('w')
    after = pixels(p)
    assert sum(abs(a-b)>15 for a,b in zip(before, after)) > 110, 'Bridge walk'
    p.keyboard.press('f')
    mode(p,'fly')
    p.keyboard.down('e')
    p.wait_for_timeout(550)
    p.keyboard.up('e')
    assert sum(abs(a-b)>15 for a,b in zip(after, pixels(p)))>120, 'Ascent'
    p.keyboard.press('m')
    m = p.locator('#tourMap')
    box = m.bounding_box()
    m.click(position=dict(x=box['width']*.209, y=box['height']*.485))
    assert not m.is_visible()
    assert p.locator('#tourSpots button').nth(4).get_attribute('aria-pressed')=='true'
    p.locator('#sound').click()
    assert p.locator('#sound').get_attribute('aria-pressed')=='true'
    p.locator('#sound').click()
    p.locator('#guideHelp').click()
    assert p.locator('#tourHelp').is_visible()
    p.keyboard.press('Escape')
    p.keyboard.press('h')
    assert p.locator('#restoreTour').is_visible()
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    p.wait_for_selector('body[data-state] #sheet')
    p.locator('nav button').nth(3).click()
    p.wait_for_timeout(620)
    zoom = p.locator('#percent').inner_text()
    p.locator('#enter').click()
    mode(p, 'walk')
    p.locator('#leave').click()
    assert p.locator('#percent').inner_text()==zoom
    assert not p.locator('#tour').is_visible()
    p.context.close()
    print('PASS desktop, auto loop, pause, seek, manual control, map, sound switch, exit and re-entry', flush=True)


def touch(browser):
    p = start(browser, True, reduced_motion='reduce')
    p.goto(URL+'#tour')
    mode(p, 'fly')
    p.locator('#tourSpots button').nth(3).tap()
    mode(p, 'walk')
    before = pixels(p)
    cdp = p.context.new_cdp_session(p)
    def event(action, positions):
        cdp.send('Input.dispatchTouchEvent',dict(type=action, touchPoints=[
            dict(x=x, y=y, id=i) for i,(x,y) in enumerate(positions)]))
    b = p.locator('#joystick').bounding_box()
    x,y = b['x']+b['width']/2,b['y']+b['height']/2
    event('touchStart',[(x,y)])
    event('touchMove',[(x,y-32)])
    p.wait_for_timeout(750)
    event('touchEnd',[])
    assert sum(abs(a-b)>14 for a,b in zip(before,pixels(p)))>90,'Joystick'
    p.locator('#fly').tap()
    mode(p,'fly')
    event('touchStart',[(130,351),(251,351)])
    event('touchMove',[(97,351),(289,351)])
    event('touchEnd',[])
    p.set_viewport_size(dict(width=844,height=390))
    p.locator('#playTour').tap()
    mode(p, 'guide')
    p.locator('#rise').tap()
    mode(p,'fly')
    p.locator('#leave').tap()
    assert p.locator('#enter').is_visible()
    p.context.close()
    print('PASS simulated touch, reduced motion, portrait and landscape', flush=True)


def fallback(browser):
    p = start(browser, True)
    p.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type==='webgl2'?null:get.call(this,type,...args)
        }""")
    p.goto(URL+'#tour')
    p.wait_for_selector('#flatTrip')
    p.wait_for_function("document.body.dataset.state && document.querySelector('#percent').textContent!=='100%'")
    p.locator('#flatPlay').tap()
    assert p.locator('#flatPlay').inner_text()=='继续'
    p.locator('#flatStop').tap()
    assert not p.locator('#flatTrip').is_visible()
    p.context.close()
    print('PASS canvas-only fallback', flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel', default='chrome')
    parser.add_argument('--previews',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=args.channel,headless=True)
        desktop(browser,args.previews)
        touch(browser)
        fallback(browser)
        browser.close()
    assert not ERRORS, ERRORS
    print('PASS',args.channel,'offline, no external requests or runtime errors')
