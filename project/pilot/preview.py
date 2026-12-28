"""Run from project/pilot with Python 3 and pandoc. Output is for private review only."""
import base64,csv,re,subprocess
from pathlib import Path
assets=Path('../../docs/assets')
def data(path):
    return base64.b64encode((assets/path).read_bytes()).decode()
fonts=''.join('@font-face{font-family:'+name+';font-style:'+style+';src:url(data:font/woff;base64,'+data('fonts/'+file+'.woff')+')}' for name,style,file in [('book','normal','OldStandard-Regular'),('book','italic','OldStandard-Italic'),('Slav','normal','FedorovskUnicode')])
plan=list(csv.reader(open('../editorial-100.tsv'),delimiter='\t'))[1:13]
pages=''
options=''
for row in plan:
    i=int(row[0])
    title,body=Path(f'{i:02}.md').read_text().split('\n',1)
    assert title[3:]==row[2]
    options+=f'<option value="{i}">{i:02} · {row[2]}</option>'
    body=subprocess.check_output(['pandoc','-f','gfm','-t','html5','--wrap=none'],input=body,text=True)
    links=''
    for j,h in enumerate(re.findall('<h3[^>]*>(.*?)</h3>',body)):
        links+=f'<a href="#p{i}-{j}">{h}</a>'
        body=re.sub('<h3[^>]*>',f'<h2 id="p{i}-{j}">',body,count=1).replace('</h3>','</h2>')
    if i==1:
        body=body.replace('<p>Пример молитвы своими словами.</p>', '<div id="p1-prayer" class="pr">Молитва своими словами</div>')
        body='<section>Можно начать с нескольких слов. Назовите близкого по имени и попросите Господа о том, что ему сейчас нужнее всего.<br><a href="#p1-prayer">Перейти к молитве ↓</a></section>'+body
        body+='<details><summary>Можно ли попросить о молитве, если я далеко?</summary>Уточните в выбранном храме, как передать записку. Дома можно помолиться о родном человеке уже сейчас.</details>'
    if i in (5,6):
        label='О здравии' if i==5 else 'Об упокоении'
        body=f'<section><label>{label} · одно имя в строке<textarea autocomplete="off" placeholder="Введите имена"></textarea></label><small>Без отправки в храм. Имена останутся на этом устройстве.</small><br><button onclick="note(this)">Распечатать записку</button></section>'+body
    if i==8:
        body=body.replace('</p>','</p><section><label>Дата смерти <input type="date" oninput="calc(this)"></label><output aria-live="polite"></output><small>Дата никуда не передаётся. Время службы уточните в храме.</small></section>',1)
    n=int(row[5])
    more=f'<a href="#p{n}">{plan[n-1][2]} →</a>' if n<=12 else '<a href="tel:+79112758682">Уточнить время по телефону</a>'
    category='Духовные беседы' if i in (1,2,3,4,7,11) else 'Жизнь прихода' if i==12 else 'В помощь прихожанину'
    action=6 if i in (7,8,10) else 5
    button=f'<a class="btn" href="#p{action}">Записка '+('о здравии' if action==5 else 'об упокоении')+' →</a>' if i not in (5,6,12) else '<a class="btn" href="tel:+79112758682">Позвонить в приход</a>'
    pages+=f'''<article id="p{i}" hidden><div class="top">{category}　·　{i:02} / 12</div><h1>{row[2]}</h1><div class="grid"><aside><nav><b>В этом материале</b>{links}{button}</nav></aside><main>{body}<footer><b>Дальше</b>{more}</footer></main></div></article>'''
html=Path('template.html').read_text().replace('FONTS',fonts).replace('SEAL',data('img/emblem-small.webp')).replace('OPTIONS',options).replace('PAGES',pages)
Path('KiM-Articles.html').write_text(html)
