import {channels} from './newsletter.mjs'
import {completeNavigation} from './navigation.mjs'
import {load} from 'cheerio'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
export const docs=resolve(import.meta.dirname,'../docs')
export const names={merch:'Мерч',events:'Фотогалерея',build:'Ход строительства',articles:'Материалы',notes:'Записки',questions:'Вопросы священнику',log:'Журнал',contacts:'Подписчики',users:'Пользователи',routes:'Уведомления',bank:'Т-Банк',visibility:'Поиск и ИИ',metrics:'Метрики',backups:'Резервные копии'}
export const states=['Планируется','В работе','Завершено','Приостановлено']
const source=page=>readFileSync(resolve(docs,page+'.html'),'utf8')
export function seed(){
 const rows=[]
 for(const section of ['merch','events','build']){
  const $=load(source(section))
  const selector={merch:'.slides figure,#shopper,.reading:has(.sheet)',events:'.ev-story',build:'.entries details'}[section]
  $(selector).each((i,node)=>{
   const el=$(node), img=el.find('img').first()
   rows.push({section,id:el.attr('id')||'product'+i,title:el.find('h2,summary').first().text(),
    body:el.find('p').map((_,p)=>$(p).text()).get().join('\n'),image:img.attr('src')||'',alt:img.attr('alt')||'',
    status:'',price:'',date:'',position:(i+1)*10,published:true,rev:1})
  })
 }
 return rows
}
function fill($,el,r){
 el.find('h2,summary').first().text(r.title)
 el.find('p').first().text([r.date,r.venue,r.address,r.status,r.body].filter(Boolean).join(' · '))
 if(r.image)el.find('img').first().attr({src:r.image,alt:r.alt||r.title}).removeAttr('width height')
}
function albumPage($,card,r){
 // One event card, one address. The same ordered photos work without a dialog or JS.
 const id='album-'+r.id
 card.attr({href:'#'+id,'data-album':id})
 card.find('.ev-frame').append($('<span class="ev-badge">').text('Альбом · '+r.photos.length+' фото'))
 const album=$('<section class="ev-album" tabindex="-1">').attr({id,'aria-labelledby':id+'-title'})
 album.append($('<h2>').attr('id',id+'-title').text(r.title))
 if(card.find('p').text())album.append(card.find('p').clone())
 for(const [index,photo] of r.photos.entries()){
  const image=$('<img loading="lazy">').attr({src:photo.image,alt:photo.alt||r.title+' · '+(index+1)})
  const figure=$('<figure>').append($('<a>').attr('href',photo.image).append(image))
  if(photo.alt)figure.append($('<figcaption>').text(photo.alt))
  album.append(figure)
 }
 return album.append($('<a class="link-arrow">К галерее</a>').attr('href','#'+r.id))
}
import {revision,questionState,noteConsent,analyticsChoice,privacyPage,consentLink} from './privacy.mjs'
import {showVisit} from './visit.mjs'
export function renderPage(...args){
 return renderDocument(...args).html()
}
// A new document for each request. Compose the page, calendar and metadata before serializing.
export function renderDocument(page,items,m,fund,ready,newsletter,answers=[],visits=[],delivery={},formsEnabled=false){
 ready=ready&&formsEnabled
 newsletter=newsletter&&formsEnabled
 if(!formsEnabled)m={}
 const original=source(page).replace('<meta name="robots" content="noindex,nofollow" data-static-preview>','')
 const changed=s=>items.some(r=>r.section===s&&r.rev>1&&(r.published||r.wasPublic))
 const list=s=>items.filter(r=>r.section===s&&r.published)
 const $=load(original)
 if(['index','calendar','contacts'].includes(page))showVisit($,page,visits,items,newsletter)
 if(page==='index')questionState($,formsEnabled,newsletter)
 if(page==='documents')privacyPage($,formsEnabled,newsletter,ready,m?.active)
 completeNavigation($)
 if(page==='index'||page==='prayer'){
  const link='<a href="/molitvy/" class="link-arrow">Открыть молитвослов <svg aria-hidden="true"><use href="#i-arrow"/></svg></a>'
  if(page==='index')$('.prayer__copy > .link-arrow').wrap('<div class="prayer-actions"></div>').after(link)
  else $('a.back[href="index.html#prayer"]').before(link)
 }
 if(page==='index')$('head').append('<style>.prayer-actions{display:flex;flex-wrap:wrap;gap:4px 24px}</style>')
 for(const item of answers){
  const entry=$('<details>').attr('id','answer-'+item.id)
  entry.append($('<summary>').text(item.title))
  for(const line of item.answer.split('\n'))entry.append($('<p>').text(line))
  $('[data-answers]').append(entry)
 }
 if(changed('events')&&['events','index'].includes(page)){
  const rows=list('events')
  if(page==='events'){
   const sample=$('.ev-story').first().clone()
   $('.ev-pair').remove()
   const albums=[]
   let pair
   rows.forEach((r,i)=>{
    if(i%2===0)pair=$('<div class="ev-pair">').appendTo('.ev')
    const card=sample.clone().attr({id:r.id,href:r.image})
    fill($,card,r)
    if(i>0)card.find('img').removeAttr('fetchpriority').attr('loading','lazy')
    if(r.kind==='album'&&r.photos?.length)albums.push(albumPage($,card,r))
    if(r.eventConfirmed&&r.date&&r.venue&&r.address)card.attr({'data-event-date':r.date,'data-venue':r.venue,'data-address':r.address})
    pair.append(card)
   })
   if(albums.length){
    $('.ev').append(...albums)
    $('head').append('<link rel="stylesheet" href="assets/css/albums.css">')
    $('script[src^="assets/js/events.js"]').attr('src','assets/js/events.js?v=7')
   }
   if(!rows.length)$('.ev').append('<p>Фотографии готовятся к публикации.</p>')
  }else $('.event-tile').each((i,n)=>{
    const r=rows[i],el=$(n)
    if(!r)return el.remove()
    el.find('a').attr('href','events.html#'+r.id).text(r.title)
    el.find('img').attr({src:r.image,alt:r.alt||r.title})
  })
 }
 if(changed('merch')&&page==='merch'){
  const sample=$('.reading:has(.sheet)').first().clone()
  $('.service-title p').text('Коллекция прихода. Наличие и условия получения уточняйте в приходе.')
  const cards=$('.slides figure').first().clone()
  $('.slides').empty()
  $('#shopper,.reading:has(.sheet)').remove()
  let count=0
  for(const r of list('merch')){
   const isCard=/^product[012]$/.test(r.id)
   const el=(isCard?cards:sample).clone().attr('id',r.id)
   fill($,el,r)
   if(r.price)el.find('h2').first().after($('<p>').text(r.price+' ₽'))
   if(isCard){$('.slides').append(el);count++}
   else{
    if(r.id==='shopper'&&r.image.startsWith('assets/'))el.find('img').wrap('<div class="shopper-prints">').after('<img loading="lazy" src="assets/img/merch/shopper-motto.jpg" alt="Оборот шопера">')
    $('.path-next').before(el)
   }
  }
  if(!count)$('[data-gallery]').remove()
 }
 if(page==='index'&&changed('merch')){
  const bag=list('merch').find(r=>r.id==='shopper')
  if(!bag){$('#merch .mx-item').remove();$('#merch-title').text('Коллекция прихода');$('#merch .text').text('Рассмотрите предметы с символикой прихода.')}
  else if(bag.rev>1){
   $('#merch-title').text(bag.title);$('#merch .text').text(bag.body)
   if(bag.image.startsWith('/media/'))$('#merch .mx-item').removeAttr('data-mx-bag').empty().append($('<img loading="lazy" style="max-width:100%;max-height:350px;object-fit:contain">').attr({src:bag.image,alt:bag.alt||bag.title}))
  }
 }
 if(changed('build')&&['build','index'].includes(page)){
  const stages=list('build'),container=$(page==='index'?'.stages__list':'.entries.numbered')
  const template=container.find('details').first().clone()
  const originals=new Map(container.find('details').get().map(n=>[n.attribs.id,$(n).clone()]))
  container.empty()
  stages.forEach((r,i)=>{
   const label=[r.title,r.status].filter(Boolean).join(' · ')
   if(page==='index'){
    const li=$('<li><b></b><span><a class="path-link"></a></span></li>')
    li.find('b').text(i+1);li.find('a').attr('href','build.html#'+r.id).text(label);container.append(li)
   }else{
    const el=originals.get(r.id)||template.clone()
    if(!originals.has(r.id))el.find('a').remove()
    el.attr('id',r.id).removeAttr('open')
    if(!i)el.attr('open','')
    el.find('summary').text(label);el.find('p').first().text([r.date,r.body].filter(Boolean).join(' · '))
    if(r.image)el.append($('<img loading="lazy" style="max-width:100%">').attr({src:r.image,alt:r.alt||r.title}))
    container.append(el)
   }
  })
  $('.stages__head p').text('Выберите этап, чтобы узнать подробности.')
 }
 if(fund?.goal&&['index','build'].includes(page)){
  const percent=Math.min(100,Math.round(100*fund.raised/fund.goal))
  const text='Собрано '+fund.raised.toLocaleString('ru-RU')+' ₽ из '+fund.goal.toLocaleString('ru-RU')+' ₽'
  $('[data-fund-pct]').text(percent+'%');$('.progress-bar').attr('aria-valuenow',percent)
  $('[data-fund-fill]').attr('style','width:'+percent+'%')
  $('[data-fund-sums],#reports div:first-of-type p').text(text)
 }
 if(page==='prayer'){
  $('#prayer-kind option').each((_,el)=>{
   const option=$(el),r=delivery[option.val()]
   if(r)option.attr({'data-open':r.open?'yes':'no','data-info':[r.place,r.term,r.open?'':'Онлайн-приём закрыт. Можно распечатать записку.'].filter(Boolean).join(' · ')})
  })
  $('#prayer-kind').after('<p id="note-info" aria-live="polite"></p>')
 }
 if(ready&&['prayer','index'].includes(page)){
  $('body').append('<script defer src="/notes.js"></script>')
  if(page==='index'){
   $('.text').filter((_,n)=>$(n).text().includes('Онлайн-приём пока закрыт')).each((_,n)=>$(n).text($(n).text().replace('Здесь можно подготовить записку для передачи в храме. Онлайн-приём пока закрыт.','Для доступных видов записок можно отправить имена в приход. Печать доступна независимо от отправки.')))
   $('[data-note-form]').each((_,el)=>{
    const form=$(el),r=delivery[form.attr('data-note-form')]
    const btn=form.find('[type=submit]')
    if(r&&!r.open)btn.replaceWith($('<a class="link-arrow">Подготовить к печати</a>').attr('href','/prayer.html?kind='+form.attr('data-note-form')+'#note'))
    else btn.text('Подать записку')
    if(r)form.append($('<small>').text([r.place,r.term].filter(Boolean).join(' · ')))
   })
  }else{
   $('p').filter((_,n)=>$(n).text().includes('Автоматической отправки нет')).text('По кнопке «Отправить в приход» просьба сохранится в приходе и будет переслана на его почту. Можно также распечатать её и передать лично.')
   $('#print-prayer').before('<button type="button" class="btn btn--gold" id="send-prayer">Отправить в приход</button>')
  }
 }
 if(ready)noteConsent($)
 if(newsletter){
  const sourcePage=['index','prayer','merch','build','events'].includes(page)?page:'other'
  $('footer.site-footer').before(`<details id="newsletter" style="max-width:680px;margin:2rem auto;padding:1rem"><summary style="cursor:pointer">Подписаться на новости и выбрать письма</summary>
   <form action="/subscribe" method="post" style="display:grid;gap:1rem;margin-top:1rem">
   <input type="hidden" name="source" value="${sourcePage}">
   <fieldset style="min-width:0;padding:1rem"><legend>Какие письма вам нужны?</legend>
   ${Object.entries(channels).map(([key,title])=>`<label style="display:block;padding:.45rem 0"><input type="checkbox" name="topic" value="${key}"> ${title}</label>`).join('')}
   <p>Извещение об открытии придёт один раз. Оно не записывает вас на занятие.</p></fieldset>
   <label>Электронная почта <input required type="email" name="email" autocomplete="email" maxlength="254" style="max-width:100%;padding:.6rem"></label>
   <label><input required type="checkbox" name="adult" value="yes"> Мне исполнилось 18 лет, я указываю свою почту.</label>
   <label><input required type="checkbox" name="consent" value="${revision}"> Согласен на хранение адреса и получение выбранных писем. От каждой темы можно отписаться отдельно.</label><small>${consentLink}</small>
   <button class="btn btn--gold">Получить письмо для подтверждения</button></form>
   <details style="margin-top:1.5rem"><summary>Как отписаться от писем?</summary>
   <p>Откройте ссылку в конце письма. Если письма под рукой нет, запросите ссылки на свою почту.</p>
   <form action="/subscribe/manage" method="post" style="display:grid;gap:1rem;margin-top:1rem">
   <label>Ваша почта <input required type="email" name="email" autocomplete="email" maxlength="254" style="max-width:100%;padding:.6rem"></label>
   <button class="btn btn--gold">Получить ссылки для отписки</button></form></details></details>`)
 }
 if(m?.active)analyticsChoice($,m,page)
 return $
}
