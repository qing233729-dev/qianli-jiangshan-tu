"""Offline smoke tests. The optional JPGs are made from the rendered canvas."""
import argparse
from base64 import b64decode
from pathlib import Path
from struct import unpack
from tempfile import TemporaryDirectory
from time import monotonic

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def ready(page):
    page.wait_for_function("document.body.dataset.state==='ready'", timeout=60000)


def preview(page, output, coords, width):
    # Downsample the painting in the browser without capturing the controls.
    data = page.evaluate("""([rect,w])=>{
        const out=document.createElement('canvas'), c=out.getContext('2d');
        out.width=w;
        out.height=Math.round(w*rect[3]/rect[2]);
        const source=document.getElementById('sheet');
        c.imageSmoothingQuality='high';
        c.drawImage(source,...rect.map(n=>n*source.width/1280),0,0,w,out.height);
        return out.toDataURL('image/jpeg',.93).split(',')[1];
    }""", [coords, width])
    output.write_bytes(b64decode(data))


def test(browser, url, mobile, args):
    width, height = (390, 844) if mobile else (1536, 920)
    ctx = browser.new_context(viewport=dict(width=width, height=height), offline=True,
                              has_touch=mobile, is_mobile=mobile, reduced_motion="reduce")
    page = ctx.new_page()
    issues = []
    page.on("pageerror", lambda error: issues.append(str(error)))
    page.on("console", lambda msg: issues.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda req: issues.append(req.url) if req.url.startswith("http") else None)
    t0 = monotonic()
    page.goto(url)
    page.wait_for_function("!!document.body.dataset.state", timeout=60000)
    initial = monotonic() - t0
    ready(page)
    size = page.locator('#sheet').evaluate('el=>[el.width,el.height]')
    expected = [2560, 1600] if mobile else [5120, 3200]
    assert size == expected, size
    print(size, f'first {initial:.2f}s / ready {monotonic()-t0:.2f}s', flush=True)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=args.shots/("portrait.png" if mobile else "desktop.png"))
    if args.previews and not mobile:
        for name, box, w in [
            ("cascade", [0, 0, 1280, 800], 1920),
            ("cascade-mill", [39, 575, 300, 200], 1080),
            ("cascade-bridge", [449, 491, 450, 300], 1080),
        ]:
            preview(page, ROOT/"docs"/(name+".jpg"), box, w)
    buttons = page.locator('nav button')
    for n in [0, 1, 2, 4, 5, 3]:
        buttons.nth(n).click()
        assert buttons.nth(n).get_attribute("aria-pressed") == "true"
        assert page.locator('#sheet').is_visible()
    if args.shots:
        page.screenshot(path=args.shots/("mobile-bridge.png" if mobile else "bridge.png"))
    if not mobile:
        with page.expect_download(timeout=40000) as dl:
            page.locator('#save').click()
        with TemporaryDirectory() as tmp:
            dst = args.png or Path(tmp)/"sample.png"
            dl.value.save_as(dst)
            with dst.open("rb") as stream:
                png = stream.read(24)
            assert png[:8] == b"\x89PNG\r\n\x1a\n"
            assert list(unpack(">II", png[16:24])) == expected
            print('PNG', dst.stat().st_size, flush=True)
    page.locator('#notes').click()
    assert page.locator('#info').is_visible()
    page.locator('#info button').click()
    page.locator('#hide').click()
    assert not page.locator("footer").is_visible()
    page.locator('#show').click()
    page.keyboard.press('0')
    assert page.locator('#percent').inner_text() == '100%'
    if not mobile:
        page.mouse.move(698, 451)
        page.mouse.wheel(0, -342)
        page.wait_for_function("document.getElementById('percent').innerText!=='100%'")
        page.mouse.down()
        before = page.locator('#mount').bounding_box()
        page.mouse.move(575, 490, steps=5)
        page.mouse.up()
        assert page.locator('#mount').bounding_box()['x'] < before['x']-50
        page.mouse.dblclick(600, 396)
        assert page.locator('#percent').inner_text() == '360%'
        page.mouse.dblclick(600, 396)
        assert page.locator('#percent').inner_text() == '100%'
        page.locator('#locator').click()
        assert page.locator('#percent').inner_text() == '270%'
    else:
        cdp = ctx.new_cdp_session(page)
        for action, delta in [('touchStart', 30), ('touchMove', 52), ('touchMove', 89), ('touchEnd', 0)]:
            touches = [dict(x=195+j*delta, y=365, id=i) for i, j in enumerate([-1, 1])] if delta else []
            cdp.send('Input.dispatchTouchEvent', dict(type=action, touchPoints=touches))
        assert int(page.locator('#percent').inner_text()[:-1]) > 200
        page.set_viewport_size(dict(width=844, height=390))
        page.locator('#percent').click()
        assert page.locator('#percent').inner_text() == '100%'
    assert not issues, issues
    ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel', default='chrome')
    parser.add_argument('--previews', action='store_true')
    parser.add_argument('--shots', type=Path)
    parser.add_argument('--png', type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, channel=args.channel)
        for mode in [False, True]:
            test(browser, (ROOT/'cascade.html').as_uri(), mode, args)
        browser.close()
        print('PASS', args.channel, 'desktop and simulated touch, offline')
