"""Offline regression check for the Pages admin. Requires Playwright and Chromium."""
import argparse
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[1] / 'docs'
ORIGIN = 'https://parish.invalid/kim/'


def serve(route):
    url = route.request.url
    if url.startswith(ORIGIN):
        path = (DOCS / urlsplit(url[len(ORIGIN):]).path).resolve()
        if path.is_dir():
            path /= 'index.html'
        if path.is_relative_to(DOCS) and path.is_file():
            return route.fulfill(path=path)
    route.abort()


def check(page):
    rail = page.locator('#rail')
    main = page.locator('body > main')
    page.evaluate('document.fonts.ready')
    page.evaluate('scrollTo(0, 0)')
    page.wait_for_function("() => getComputedStyle(document.querySelector('#rail')).top !== 'auto'")
    limit = rail.bounding_box()['height'] - page.viewport_size['height']
    assert limit > 40
    assert rail.evaluate('r => r.scrollHeight === r.clientHeight')
    start = main.bounding_box()['y']

    def wheel(x, delta):
        before = page.evaluate('scrollY')
        page.mouse.move(x, 200)
        page.mouse.wheel(0, delta)
        page.wait_for_function('y => Math.abs(scrollY-y) <= 1', arg=before+delta)
        y = page.evaluate('scrollY')
        assert abs(rail.bounding_box()['y'] + min(y, limit)) <= 1
        assert abs(main.bounding_box()['y'] - start + y) <= 1
        assert rail.evaluate('r => r.scrollTop === 0')

    wheel(100, 30)                   # over the menu, before it sticks
    wheel(300, round(limit) + 60)    # over the content, past the threshold
    wheel(100, 90)                   # wheel over the pinned menu still moves the page
    wheel(300, -round(limit) - 160)  # back above the threshold

    page.set_viewport_size({'width': 1440, 'height': 1080})
    page.wait_for_function("() => getComputedStyle(document.querySelector('#rail')).top === '0px'")
    page.evaluate('scrollTo(0, 180)')
    assert rail.bounding_box()['y'] == 0 and main.bounding_box()['y'] < -150

    page.set_viewport_size({'width': 390, 'height': 780})
    assert not rail.is_visible()
    page.locator('.bottom .toggle').click()
    assert rail.is_visible() and main.evaluate('el => el.inert')
    page.keyboard.press('Escape')
    assert not rail.is_visible() and not main.evaluate('el => el.inert')
    page.locator('.bottom .toggle').click()
    page.set_viewport_size({'width': 1200, 'height': 600})
    page.wait_for_function("() => !document.querySelector('main').inert")
    assert rail.is_visible() and rail.evaluate("r => !r.classList.contains('visible')")
    page.emulate_media(media='print')
    assert not rail.is_visible()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--executable')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        page = browser.new_page(viewport={'width': 1200, 'height': 600})
        page.route('**/*', serve)
        page.set_default_timeout(8000)
        page.goto(ORIGIN + 'admin/')
        page.locator('#rail a[href="#routes"]').click()
        page.wait_for_selector('#rail a[href="#routes"][aria-current="page"]')
        check(page)
        print('Admin scroll, drawer and print OK')
        browser.close()
