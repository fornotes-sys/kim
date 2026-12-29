"""Offline checks for the parish homepage. Requires Python Playwright and a browser."""
import argparse
import hashlib
import mimetypes
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[1] / 'docs'
SIZES = [(360, 800), (390, 844), (768, 1024), (1440, 900), (1920, 1080)]
ORIGIN = 'https://parish.invalid'


def require(valid, message):
    if not valid:
        raise AssertionError(message)


def measure(browser, width, height, zoom, baseline=None):
    """Emulate browser reflow by changing the CSS viewport and pixel ratio together."""
    viewport = {'width': int(width / zoom), 'height': int(height / zoom)}
    context = browser.new_context(viewport=viewport, device_scale_factor=zoom,
                                  service_workers='block', offline=True, locale='ru-RU',
                                  timezone_id='Europe/Moscow', reduced_motion='reduce')
    errors = []

    def serve(route):
        url = urlsplit(route.request.url)
        path = url.path.lstrip('/') or 'index.html'
        root = baseline or DOCS
        file = (root / path).resolve()
        if url.netloc != 'parish.invalid' or not file.is_relative_to(root):
            errors.append('resource outside local preview')
            return route.abort()
        if not file.is_file():
            errors.append('missing ' + path)
            return route.fulfill(status=404, body='')
        mime = mimetypes.guess_type(file)[0] or 'application/octet-stream'
        if mime.startswith('text/'):
            mime += '; charset=utf-8'
        route.fulfill(content_type=mime, body=file.read_bytes())

    try:
        context.route('**/*', serve)
        page = context.new_page()
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.goto(ORIGIN + '/?season=winter')
        page.evaluate("""async () => {
          await document.fonts.ready
          await document.querySelector('[data-hero-img]').decode()
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        }""")
        digest = hashlib.sha256(page.screenshot(animations='disabled')).hexdigest()
        if baseline is None:
            require(page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'page overflow')
            trigger = page.locator('[data-menu-open]').first
            trigger.focus()
            page.keyboard.press('Enter')
            menu = page.locator('#mobile-menu')
            require(menu.is_visible() and trigger.get_attribute('aria-expanded') == 'true', 'menu closed')
            require(menu.evaluate('el=>el.scrollWidth <= el.clientWidth'), 'menu overflow')
            close = menu.locator('button.burger[data-menu-close]').bounding_box()
            require(close and close['x'] >= 0 and close['x'] + close['width'] <= viewport['width'] + .5,
                    'close control outside viewport')
            page.keyboard.press('Tab')
            require(page.evaluate("!!document.activeElement.closest('#mobile-menu')"), 'focus left menu')
            page.keyboard.press('Escape')
            require(menu.is_hidden() and trigger.get_attribute('aria-expanded') == 'false', 'menu still open')
            require(page.evaluate("document.activeElement.matches('[data-menu-open]')"), 'focus lost')
        require(not errors, errors[:4])
        return digest
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser', choices=['chromium', 'firefox', 'webkit'], default='chromium')
    parser.add_argument('--executable', help='Optional path to an installed Playwright-compatible browser')
    parser.add_argument('--baseline', type=Path, help='Previous docs/ with local fonts for pixel comparison')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = getattr(pw, args.browser).launch(executable_path=args.executable)
        try:
            print(args.browser, browser.version)
            for zoom in (1, 1.25, 2):
                for width, height in SIZES:
                    print(f'{width} × {height}, {zoom:.0%}', end=' ', flush=True)
                    digest = measure(browser, width, height, zoom)
                    if args.baseline and int(width / zoom) >= 280:
                        base = measure(browser, width, height, zoom, args.baseline.resolve())
                        require(digest == base, 'first screen changed')
                    print('OK', flush=True)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
