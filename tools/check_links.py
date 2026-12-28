"""Check static links, IDs and assets without installing packages or going online."""
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1] / 'docs'
pages = {}
errors = []
home_routes = set()
count = 0


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.refs = []
        self.path = path
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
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
    if not target.is_file() or ROOT not in target.parents:
        errors.append(f'{source.name}: missing {value}')
    elif parsed.fragment and target in pages and unquote(parsed.fragment) not in pages[target].ids:
        errors.append(f'{source.name}: missing target {value}')
    if tag == 'a':
        count += 1
        if source.name == 'index.html':
            home_routes.add(target)


if __name__ == '__main__':
    pages = {f: Page(f) for f in ROOT.glob('*.html')}
    for file, page in pages.items():
        for tag, ref in page.refs:
            check(file, tag, ref)
    for css in (ROOT / 'assets/css').glob('*.css'):
        for ref in re.findall(r'''url\(["']?([^)"']+)''', css.read_text(encoding='utf-8')):
            if not ref.startswith('#'):
                check(css, 'css', ref)
    for page in set(pages) - home_routes - {ROOT / 'index.html'}:
        errors.append(f'{page.name}: unreachable from home')
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'{len(pages)} pages, {count} internal links, all static assets and targets resolved.')
