"""Refresh the shared layout of the static parish pages from docs/index.html.
Run after changing navigation, footer, calendar records or shared dialogs.
Only the text outside the two page-content comments will be replaced.
"""
from pathlib import Path
import re
from html import escape

DOCS = Path(__file__).resolve().parents[1] / 'docs'
START, END = '<!-- page-content -->', '<!-- /page-content -->'
PAGES = {
    # Раздел, точка возврата на главной, следующий раздел, описание.
    'about': ('О храме', 'top', 'chronicle', 'Проект будущего храма на Пулковских высотах. Фасады, вид сверху и место среди жилых кварталов.'),
    'saints': ('Святые Кирилл и Мефодий', 'saints', 'merch', 'О братьях из Солуни, славянской письменности и дне памяти небесных покровителей прихода.'),
    'chronicle': ('Летопись', 'chronicle', 'build', 'Как собирается община у поклонного креста и каким задуман храм.'),
    'place': ('Пулковские высоты', 'place', 'chronicle', 'Пулковский рубеж, история места и поклонный крест на улице Евгения Котова.'),
    'calendar': ('Календарь', 'calendar', 'contacts', 'Православный календарь по дням, даты по старому стилю и объявления о богослужениях.'),
    'events': ('События', 'events', 'chronicle', 'Встречи, молебны и детские занятия на Пулковских высотах. Фотографии прихода.'),
    'build': ('Ход строительства', 'build', 'help', 'Планы строительства временного и постоянного храмов, смета и отчётность.'),
    'prayer': ('Молитва общины', 'prayer', 'calendar', 'Подготовьте молитвенную просьбу или записку для личной передачи в храме.'),
    'questions': ('Вопросы о вере', 'questions', 'prayer', 'Подсказки о первом посещении прихода, подготовке к таинствам и молитве.'),
    'help': ('Помощь делом', 'help', 'contacts', 'Как предложить приходу свою помощь, передать материалы или предоставить транспорт.'),
    'merch': ('Символика прихода', 'merch', 'saints', 'Открытки с девизами и эскизы вещей с изображением будущего храма.'),
    'contacts': ('Контакты', 'contacts', 'documents', 'Как найти место будущего храма в Шушарах, узнать о молебне и связаться с настоятелем.'),
    'documents': ('Документы', 'contacts', 'contacts', 'Сведения об организации, статус оферты и политики конфиденциальности.'),
}

def layout(source,slug,content):
    title, anchor, follow, description = PAGES[slug]
    head = source[:source.index('<script>')]
    head = re.sub(r'<title>.*?</title>', '<title>'+escape(title)+' · Приход на Пулковских высотах</title>', head)
    head = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]+',r'\g<1>'+escape(description),head)
    head = re.sub(r'(<meta property="og:title" content=")[^"]+',r'\g<1>'+escape(title),head)
    head += source[source.index('<link rel="preconnect"'):source.index('<!-- ============ ПЕРВЫЙ ЭКРАН')]
    specific = slug in ('calendar','events')
    head = re.sub(r'<link rel="stylesheet" href="assets/css/wall-game.css.*?">\n','',head)
    if specific:
        head = head.replace('</head>',f'<link rel="stylesheet" href="assets/css/{slug}.css">\n</head>')
    head = head.replace('<body>', '<body class="inside" id="top">')
    foot = source[source.index('<footer class='):source.index('<!-- Данные календаря:')]
    if slug == 'calendar':
        foot += source[source.index('<!-- Данные календаря:'):source.index('<script src="assets/js/hero-life.js')]
    def decorate(markup):
        return markup.replace('class="brand" href="#top"','class="brand" href="index.html"').replace(
            f'<a href="{slug}.html"',f'<a aria-current="page" href="{slug}.html"')
    scripts = ['main','parchment-select','parish'] + ([slug] if specific else [])
    js = ''.join(f'<script src="assets/js/{s}.js?v=6" defer></script>\n' for s in scripts)
    arrow = '<svg aria-hidden="true"><use href="#i-arrow"/></svg>'
    return decorate(head) + f'''<main class="page" id="main">
<nav class="crumbs" aria-label="Путь по сайту"><a href="index.html">{arrow} Главная</a><span aria-current="page">{title}</span></nav>
{START}
{content.strip()}
{END}
<nav class="path-next" aria-label="Другие разделы">
  <a class="link-arrow back" href="index.html#{anchor}">К разделу на главной {arrow}</a>
  <a class="link-arrow next" href="{follow}.html">{PAGES[follow][0]} {arrow}</a>
</nav>
</main>
''' + decorate(foot) + js + '</body>\n</html>\n'

if __name__ == '__main__':
    source = (DOCS / 'index.html').read_text(encoding='utf-8')
    for slug in PAGES:
        file = DOCS / (slug + '.html')
        current = file.read_text(encoding='utf-8')
        if current.count(START) != 1 or current.count(END) != 1:
            raise ValueError(f'No unique page-content section in {file}')
        inner = current.split(START,1)[1].split(END,1)[0]
        file.write_text(layout(source,slug,inner),encoding='utf-8')
