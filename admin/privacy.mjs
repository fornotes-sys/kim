// A new revision invalidates the operator's release flag and old form submissions.
export const revision='2026-12-29'
export const consentLink='<a href="/documents.html#privacy" target="_blank" rel="noopener">Как приход работает с данными</a>'
export const canMeasure=path=>/^\/(?:about|build|chronicle|events|place|saints)\.html$/.test(path)
export function allowedVisit(req){
 return req.method==='GET'&&canMeasure(req.originalUrl)&&req.headers.dnt!=='1'&&req.headers['sec-gpc']!=='1'&&
  (req.headers.cookie||'').split(';').some(c=>c.trim()==='kim_stats='+revision+'.yes')
}
export function questionState($,open,mail){
 const form=$('[data-q-form]')
 if(!form.length)return
 const notice=form.find('[data-q-info]')
 if(!open||!mail){
  notice.text(!open?'Онлайн-приём вопросов пока закрыт. Можно позвонить настоятелю.':'Почта для ответа временно недоступна. Можно позвонить настоятелю.')
  return
 }
 form.removeAttr('data-preview').attr({method:'post',action:'/api/questions'})
 form.find('[data-locked]').removeAttr('disabled data-locked')
 notice.text('Для ответа нужна ваша почта. Имя можно не указывать. Пожалуйста, не пишите здесь о содержании исповеди и не оставляйте чужие контакты.')
 form.find('button[type=submit]').before(`<label class="q-consent"><input type="checkbox" required name="consent" value="${revision}"> Согласен на обработку моего вопроса, имени и адреса почты для ответа и продолжения переписки.</label><small>${consentLink}</small>`)
}
export function noteConsent($){
 for(const el of $('[data-note-form] button[type=submit],#send-prayer')){
  const button=$(el),large=button.is('#send-prayer')
  const target=large?button.closest('.actions'):button
  const label=$(`<div data-note-agreement style="margin-block:1rem;font-size:1rem;line-height:1.45"><label><input type="checkbox" required name="consent" value="${revision}"> Согласен на обработку записки и её передачу в приход для молитвы.</label> ${consentLink}</div>`)
  target.before(label)
 }
}
export function privacyPage($,open,mail,notes,active){
 const info=$('#privacy > div')
 info.find('[data-version]').text(open?'Редакция от 29 декабря 2026 года.':'Проект политики от 29 декабря 2026 года. Онлайн-приём закрыт. Сведения ниже описывают работу форм после их открытия.')
 info.find('[data-status]').text([
  open&&mail?'Можно задать вопрос и выбрать письма прихода.':'Онлайн-приём вопросов и новых подписок закрыт.',
  open&&notes?'Доступные виды записок указаны в форме.':'Записку можно подготовить и распечатать дома.',
  active?'Счётчики работают только по вашему выбору.':'Счётчики отключены.'
 ].join(' '))
}
export function analyticsChoice($,m,page){
 if(!m?.active||!m.ya&&!m.ga)return
 const box=$(`<details data-stats style="max-width:680px;margin:1.5rem auto;padding:1rem;line-height:1.5"><summary style="cursor:pointer">Настройки статистики посещений</summary>
 <p>Разрешить приходу учитывать переходы из поиска и подключать <span data-services></span> на информационных страницах? Эти сервисы получат адрес страницы и данные браузера. Выбор хранится полгода. Его можно изменить здесь.</p>
 <p><a href="/documents.html#privacy">Подробнее об обработке данных</a></p>
 <div style="display:flex;gap:1em;flex-wrap:wrap"><button type="button" class="btn" data-choice="yes">Разрешить</button><button type="button" class="btn" data-choice="no">Отказаться</button></div><p role="status"></p></details>`)
 box.find('[data-services]').text([m.ya&&'Яндекс Метрику',m.ga&&'Google Analytics'].filter(Boolean).join(' и '))
 box.attr('data-revision',revision)
 if(canMeasure('/'+page+'.html'))box.attr({'data-ya':m.ya||'','data-ga':m.ga||''})
 $('footer.site-footer').before(box)
 $('body').append('<script defer src="/statistics.js"></script>')
}
