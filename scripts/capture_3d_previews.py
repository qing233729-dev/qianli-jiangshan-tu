"""Render headless WebGL2 screenshots of the Real-Time 3D 《千里江山图》 tour & verify 0 console errors."""
import io
import pathlib
import sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML_FILE = ROOT / "outputs" / "千里江山图-3D漫游.html"
DOCS_DIR = ROOT / "docs"
DOCS_DIR.mkdir(parents=True, exist_ok=True)


def save_jpg(png_bytes: bytes, name: str, quality: int = 90) -> None:
    im = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    im.save(DOCS_DIR / name, quality=quality, optimize=True)


def wait_frames(page, n=6):
    page.evaluate(
        f"() => new Promise(res => {{ let i=0; function f(){{ if(++i>={n}) res(); else requestAnimationFrame(f); }} requestAnimationFrame(f); }})"
    )


def main() -> int:
    errors = []
    with sync_playwright() as p:
        launch_args = [
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--ignore-gpu-blocklist",
        ]
        try:
            browser = p.chromium.launch(headless=True, channel="chrome", args=launch_args)
        except Exception:
            browser = p.chromium.launch(headless=True, channel="msedge", args=launch_args)

        page = browser.new_page(viewport={"width": 1440, "height": 810}, device_scale_factor=1)
        page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
        page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)

        page.goto(HTML_FILE.as_uri()+'?quality=full', wait_until="load")
        page.wait_for_function("() => window.__QLJS3D__ && window.__QLJS3D__.ready === true", timeout=30000)
        wait_frames(page, 10)

        # 1. Opening panoramic UI exhibition shot
        save_jpg(page.screenshot(), "tour3d-ui.jpg")

        # Clean mode for scenic renders
        page.evaluate("() => window.__QLJS3D__.setUiHidden(true, true)")

        page.evaluate("() => window.__QLJS3D__.setVista('handscroll')")
        wait_frames(page, 8)
        save_jpg(page.screenshot(), "tour3d-handscroll.jpg")

        # 2. Long Bridge close scenic view
        page.evaluate("() => window.__QLJS3D__.setVista('long-bridge')")
        wait_frames(page, 8)
        save_jpg(page.screenshot(), "tour3d-bridge.jpg")

        # 3. Walk Mode right on the Long Bridge looking into the Cross-Roofed Pavilion!
        page.evaluate("() => window.__QLJS3D__.setMode('walk')")
        wait_frames(page, 8)
        save_jpg(page.screenshot(), "tour3d-walk.jpg")

        # 4. Boat Ride view gliding low on river looking up at towering mountains & bridge
        page.evaluate("() => window.__QLJS3D__.setMode('boat')")
        wait_frames(page, 8)
        save_jpg(page.screenshot(), "tour3d-boat.jpg")

        # 5. Main Peak, 3-Tier Waterfall & 5-Story Pagoda
        page.evaluate("() => window.__QLJS3D__.setVista('main-peak')")
        wait_frames(page, 8)
        save_jpg(page.screenshot(), "tour3d-peak.jpg")

        # 6. Opening Fishing Village & Bamboo Dip-Net
        page.evaluate("() => window.__QLJS3D__.setVista('opening')")
        wait_frames(page, 8)
        save_jpg(page.screenshot(), "tour3d-village.jpg")

        # 7. Waterside Gallery, 24-Spoke Spinning Waterwheel & Layered Peaks
        page.evaluate("() => window.__QLJS3D__.setVista('layered-peaks')")
        wait_frames(page, 8)
        save_jpg(page.screenshot(), "tour3d-mill.jpg")

        # 8. Moonlit Indigo lighting mood with glowing lanterns!
        page.evaluate("() => { window.__QLJS3D__.setVista('long-bridge'); window.__QLJS3D__.setMood('moon'); }")
        wait_frames(page, 28)
        save_jpg(page.screenshot(), "tour3d-moon.jpg")

        # 8. Live 3D Stage 1 Ink Draft (素绢墨稿)
        page.evaluate("() => { window.__QLJS3D__.setMood('classic'); window.__QLJS3D__.setVista('overview'); window.__QLJS3D__.setStage(1); }")
        wait_frames(page, 28)
        save_jpg(page.screenshot(), "tour3d-stage1.jpg")

        browser.close()

    if errors:
        print("ERRORS FOUND:")
        for e in errors:
            print("  ", e)
        return 1
    print("All 3D WebGL2 tour previews captured cleanly with 0 console/page errors!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
