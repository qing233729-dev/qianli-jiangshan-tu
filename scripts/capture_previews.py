"""Render high-resolution preview images (JPG) and verify zero console errors via Playwright."""
import base64
import io
import pathlib
import sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML_FILE = ROOT / "outputs" / "千里江山图.html"
DOCS_DIR = ROOT / "docs"
DOCS_DIR.mkdir(parents=True, exist_ok=True)


def save_jpg_bytes(png_bytes: bytes, dest: pathlib.Path, size=None, quality: int = 90) -> None:
    im = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    if size is not None:
        im = im.resize(size, Image.Resampling.LANCZOS)
    im.save(dest, quality=quality, optimize=True)


def main() -> int:
    errors = []
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(headless=True, channel="chrome")
        except Exception:
            browser = p.chromium.launch(headless=True, channel="msedge")

        page = browser.new_page(viewport={"width": 1600, "height": 900}, device_scale_factor=1)
        page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
        page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)

        url = HTML_FILE.as_uri() + "?living=1&chapter=long-bridge&stage=5"
        page.goto(url, wait_until="load")
        page.wait_for_function("() => window.__QLJS_VIEWER__ && window.__QLJS_VIEWER__.ready === true", timeout=30000)
        page.wait_for_timeout(900)

        # 1. Interactive UI exhibition shot (Long Bridge centerpiece)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "preview-ui.jpg")

        # 2. Full 4400x1280 panoramic scroll scaled to crisp 2200x640 web preview
        full_data = page.evaluate("() => window.__QLJS_VIEWER__.exportFullDataURL()")
        _, b64 = full_data.split(",", 1)
        save_jpg_bytes(base64.b64decode(b64), DOCS_DIR / "panorama.jpg", size=(2200, 640), quality=92)

        # 3. Clean full-bleed close-ups
        page.evaluate("() => { window.__QLJS_VIEWER__.setUiHidden(true, true); window.__QLJS_VIEWER__.setChapter('long-bridge', true); }")
        page.wait_for_timeout(350)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "detail-long-bridge.jpg")

        page.evaluate("() => window.__QLJS_VIEWER__.setChapter('main-peak', true)")
        page.wait_for_timeout(350)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "detail-main-peak.jpg")

        page.evaluate("() => window.__QLJS_VIEWER__.setChapter('opening', true)")
        page.wait_for_timeout(350)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "detail-village.jpg")

        page.evaluate("() => window.__QLJS_VIEWER__.setChapter('layered-peaks', true)")
        page.wait_for_timeout(350)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "detail-layered.jpg")

        page.evaluate("() => window.__QLJS_VIEWER__.setChapter('distant-water', true)")
        page.wait_for_timeout(350)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "detail-colophon.jpg")

        # Macro close-ups (2.1x) to verify fine gongbi brushwork & vignettes
        page.evaluate("() => window.__QLJS_VIEWER__.setCamera(2225, 860, 2.2)")
        page.wait_for_timeout(300)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "macro-bridge.jpg")

        page.evaluate("() => window.__QLJS_VIEWER__.setCamera(3920, 915, 2.1)")
        page.wait_for_timeout(300)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "macro-village.jpg")

        # 4. Stage 1 pure ink draft (素绢墨稿)
        page.evaluate("() => { window.__QLJS_VIEWER__.setChapter('main-peak', true); window.__QLJS_VIEWER__.setStage(1); }")
        page.wait_for_timeout(1200)
        save_jpg_bytes(page.screenshot(), DOCS_DIR / "stage1-ink.jpg")

        browser.close()

    if errors:
        print("ERRORS FOUND:")
        for e in errors:
            print("  ", e)
        return 1
    print("All JPG previews captured cleanly with 0 console/page errors.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
