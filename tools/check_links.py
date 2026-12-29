"""Check static links, IDs and assets without installing packages or going online."""
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1] / 'docs'
pages = {}
errors = []
routes = {}
count = 0


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.refs = []
        self.robots = []
        self.path = path
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'meta' and values.get('name') == 'robots':
            self.robots.append({v.strip().lower() for v in values.get('content', '').split(',')})
        ident = values.get('id')
        if ident:
            if ident in self.ids:
                errors.append(f'{self.path.name}: duplicate id {ident}')
            self.ids.add(ident)
        if tag == 'a' and (not values.get('href') or values['href'] == '#' or 'data-soon' in values):
            errors.append(f'{self.path.name}:{self.getpos()[0]}: placeholder link')
        for key in ['href', 'src', 'data-src', 'data-near-src', 'data-game-src']:
            if values.get(key):
                self.refs.append((tag, values[key]))


def check(source, tag, value):
    global count
    parsed = urlsplit(value)
    if parsed.scheme or parsed.netloc:
        return
    target = (source.parent / unquote(parsed.path)).resolve() if parsed.path else source
    if target.is_dir():
        target = target / 'index.html'
    if not target.is_file() or ROOT not in target.parents:
        errors.append(f'{source.name}: missing {value}')
    elif parsed.fragment and target in pages and unquote(parsed.fragment) not in pages[target].ids:
        errors.append(f'{source.name}: missing target {value}')
    if tag == 'a':
        count += 1
        if target in pages:
            routes[source].add(target)


if __name__ == '__main__':
    pages = {f: Page(f) for f in ROOT.rglob('*.html')}
    for file, page in pages.items():
        routes[file] = set()
        if len(page.robots) != 1 or not {'noindex', 'nofollow'} <= page.robots[0]:
            errors.append(f'{file.relative_to(ROOT)}: expected noindex,nofollow')
        for tag, ref in page.refs:
            check(file, tag, ref)
    for css in ROOT.rglob('*.css'):
        for ref in re.findall(r'''url\(["']?([^)"']+)''', css.read_text(encoding='utf-8')):
            if not ref.startswith('#'):
                check(css, 'css', ref)
    # The demo is shared separately, never linked from the public menu.
    seen = set()
    queue = [ROOT / 'index.html']
    while queue:
        page = queue.pop()
        if page not in seen:
            seen.add(page)
            queue.extend(routes[page] - seen)
    for page in set(pages) - seen - {ROOT / 'admin/index.html'}:
        errors.append(f'{page.relative_to(ROOT)}: unreachable from home')
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'{len(pages)} pages, {count} internal links, all static assets and targets resolved.')
