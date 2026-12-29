"""Local mobile lab for §08. Requires Node.js 24+, admin dependencies and Python Playwright."""
import argparse
from contextlib import contextmanager
import math
from pathlib import Path
import secrets
import shutil
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


ADMIN = Path(__file__).resolve().parents[1] / 'admin'
ROUTES = ('/', '/calendar.html', '/materials/', '/questions.html', '/build.html')
WIDTH, HEIGHT, DPR = 390, 844, 2
BOOT = """
import {Socket} from 'node:net'
function deny() { throw Error('Outbound network disabled in mobile check') }
Socket.prototype.connect = deny
globalThis.fetch = deny
await import('./server.mjs')
"""

# Observe from document creation, before the first paint. Keep the largest CLS
# session (gaps below 1 s, total below 5 s) and exclude recent user input.
OBSERVE = """
(() => {
  const values = {lcp: null, cls: 0, tap: null, first: false, opened: false}
  let first = 0, last = 0, score = 0
  const menu = target => target?.closest?.('[data-menu-open]')
  const watch = (type, collect, options = {}) => {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) throw Error('Missing ' + type)
    const observer = new PerformanceObserver(list => list.getEntries().forEach(collect))
    observer.observe({type, buffered: true, ...options})
  }
  watch('largest-contentful-paint', e => { values.lcp = e.startTime })
  watch('layout-shift', e => {
    if (e.hadRecentInput) return
    if (!score || e.startTime - last >= 1000 || e.startTime - first >= 5000) {
      score = 0
      first = e.startTime
    }
    last = e.startTime
    score += e.value
    values.cls = Math.max(values.cls, score)
  })
  // Only one user interaction in this context. Chromium rounds event timings
  // to 8 ms and does not expose ordinary event entries below 16 ms.
  watch('first-input', e => { values.first = !!menu(e.target) })
  watch('event', e => {
    if (e.interactionId && menu(e.target) && e.duration > (values.tap || 0)) {
      values.tap = e.duration
      values.inputDelay = Math.round(e.processingStart - e.startTime)
      values.handler = Math.round(e.processingEnd - e.processingStart)
    }
  }, {durationThreshold: 16})
  document.addEventListener('click', e => {
    if (e.isTrusted && menu(e.target)) values.opened = true
  }, true)
  window.mobileLab = values
})()
"""


@contextmanager
def local_server(port):
    """Run the real app with an empty private data directory and no external configuration."""
    origin = f'http://127.0.0.1:{port}'
    with tempfile.TemporaryDirectory(prefix='kim-mobile-') as home:
        env = {'PORT': str(port), 'KIM_ORIGIN': origin, 'KIM_DATA': home,
               'KIM_PASSWORD': secrets.token_hex(24), 'KIM_KEY': secrets.token_hex(32)}
        with subprocess.Popen([shutil.which('node') or 'node', '--input-type=module', '-e', BOOT],
                              cwd=ADMIN, env=env, stdout=subprocess.PIPE, text=True) as server:
            try:
                if server.stdout.readline().strip() != origin + '/admin/':
                    raise RuntimeError('Local server failed to start')
                yield origin
            finally:
                server.terminate()
                server.wait(timeout=10)


def measure(browser, origin, path):
    context = browser.new_context(viewport={'width': WIDTH, 'height': HEIGHT}, device_scale_factor=DPR,
                                  is_mobile=True, has_touch=True, locale='ru-RU',
                                  timezone_id='Europe/Moscow', service_workers='block')
    errors = []

    def local_only(route):
        req = route.request
        if not req.url.startswith(origin + '/') or req.method != 'GET':
            errors.append(f'blocked {req.method} {req.url}')
            return route.abort()
        route.continue_()

    def block_socket(socket):
        errors.append('blocked WebSocket ' + socket.url)
        socket.close()

    try:
        # Routing also disables Chromium's HTTP cache.
        context.route('**/*', local_only)
        context.route_web_socket('**/*', block_socket)
        context.add_init_script(OBSERVE)
        page = context.new_page()
        page.set_default_timeout(12000)
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        page.on('requestfailed', lambda r: errors.append(f'{r.failure} {r.url}'))
        response = page.goto(origin + path)
        if response.status != 200 or 'noindex' not in response.headers.get('x-robots-tag', ''):
            errors.append('Expected 200 and noindex')
        page.evaluate('document.fonts.ready')
        page.wait_for_load_state('networkidle')
        page.wait_for_timeout(500)
        trigger = page.locator('[data-menu-open]').first
        trigger.tap()
        menu = page.locator('#mobile-menu')
        menu.wait_for(state='visible')
        page.wait_for_timeout(800)
        if trigger.get_attribute('aria-expanded') != 'true':
            errors.append('Menu failed to open')
        result = page.evaluate("""() => {
          const requests = [...performance.getEntriesByType('navigation'),
                            ...performance.getEntriesByType('resource')]
          return {...window.mobileLab, season: window.KIM_SEASON?.name,
                  bytes: requests.reduce((s, e) => s + e.encodedBodySize, 0),
                  broken: [...document.images].filter(i => i.currentSrc && i.complete && !i.naturalWidth)
                    .map(i => i.currentSrc)}
        }""")
        errors.extend('undecoded ' + image for image in result['broken'])
        if not result['lcp'] or not result['first'] or not result['opened']:
            errors.append('Missing LCP or trusted menu input')
        if errors:
            raise RuntimeError(f'{path} {errors}')
        return result
    finally:
        context.close()


def p75(values):
    return sorted(values)[math.ceil(.75 * len(values)) - 1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--executable', help='Path to a Playwright-compatible Chromium')
    parser.add_argument('--runs', type=int, default=5)
    parser.add_argument('--port', type=int, default=38482)
    parser.add_argument('--home', action='store_true', help='Repeat only the landing page')
    args = parser.parse_args()
    if args.runs < 1:
        parser.error('--runs must be positive')
    samples = {path: [] for path in (('/',) if args.home else ROUTES)}
    with local_server(args.port) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable, args=[
            '--disable-background-networking', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            print(f'Chromium {browser.version} · {WIDTH}×{HEIGHT} DPR {DPR} · local HTTP · no throttling')
            for n in range(args.runs):
                for path in samples:
                    sample = measure(browser, origin, path)
                    samples[path].append(sample)
                    print(n + 1, path, sample, flush=True)
        finally:
            browser.close()
    print('Nearest-rank p75 · single menu tap via Event Timing · lab measurements')
    print('path\truns\tLCP ms\tCLS\ttap ms\tmax tap ms\tencoded KiB')
    for path, group in samples.items():
        lcp, cls, tap, size = (p75([s[k] or 0 for s in group]) for k in ('lcp', 'cls', 'tap', 'bytes'))
        slowest = max(s['tap'] or 0 for s in group)
        print(f'{path}\t{len(group)}\t{lcp:.0f}\t{cls:.5f}\t{tap or "<16"}\t'
              f'{slowest or "<16"}\t{size / 1024:.1f}')


if __name__ == '__main__':
    main()
