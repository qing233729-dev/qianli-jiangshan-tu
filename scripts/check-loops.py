"""Play each 3D route through one full lap, at the browser's own clock."""
from pathlib import Path
from time import monotonic
import argparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def lap(browser, route):
    cascade = route == 'guide'
    p = browser.new_page(offline=True, viewport={'width': 960, 'height': 540})
    issues = []
    p.on('pageerror', lambda e: issues.append(str(e)))
    p.on('request', lambda r: issues.append(r.url) if r.url.startswith('http') else None)
    p.goto((ROOT/'cascade.html').as_uri()+'#tour' if cascade else
           (ROOT/'index.html').as_uri()+'?mode='+route)
    p.wait_for_selector('#tour[data-mode=guide]' if cascade else f'body[data-nav={route}]')
    start = monotonic()
    p.evaluate("""mode => {
      const canvas = document.querySelector(mode === 'guide' ? '#world' : '#stage');
      const gl = canvas.getContext('webgl2');
      const bar = document.querySelector('#scrub');
      const check = window.lap = {distance:0, frames:0, errors:[], wraps:0};
      let last;
      function frame() {
        const stats = window.__QLJS3D__?.getStats();
        if (stats && (stats.navMode !== mode || !stats.pos.every(Number.isFinite) ||
            stats.pos[1] < stats.surface + 1.5)) check.errors.push(stats);
        const t = bar ? Number(bar.value) / Number(bar.max) : stats[mode+'T'];
        if (last !== undefined) {
          if (t < last) check.wraps++;
          const step = t < last ? 1+t-last : t-last;
          if (!Number.isFinite(step) || step < 0 || step > .01) check.errors.push([last,t]);
          check.distance += step;
        }
        last = t;
        if (!(check.frames++ % 120) && (gl.isContextLost() || gl.getError())) check.errors.push('GL');
        if (check.distance < 1.001 && !check.errors.length) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }""", route)
    p.wait_for_function('lap.distance >= 1.001 || lap.errors.length', timeout=300_000)
    result = p.evaluate('lap')
    assert not (result['errors'] or issues) and result['wraps'] >= 1, (route, result, issues)
    print(f"PASS {route}: {result['frames']} frames, {monotonic()-start:.1f}s, "
          f"{result['wraps']} loop transition(s)", flush=True)
    p.context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--channel', default='chrome')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel)
        for route in ('guide', 'boat', 'tour'):
            lap(browser, route)
        browser.close()
