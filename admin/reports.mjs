import {goals} from './giving.mjs'
export function support($,page,reports,selected){
 const modal=$('#modal-donate .support-choices')
 modal.find('a[href^="mailto:"]').remove()
 modal.find('p').first().text('Выберите назначение пожертвования. Для получения реквизитов напишите в приход.')
 for(const [key,label] of Object.entries(goals)){
  modal.find('p').first().before($('<a class="btn btn--gold">').attr('href','/help.html?goal='+key+'#giving').text(label))
 }
 if(page!=='help')return
 const panel=$('<section class="km-story" id="giving"><h2>Пожертвование приходу</h2><p>Онлайн-оплата пока недоступна. Выберите назначение и запросите реквизиты по почте.</p></section>')
 for(const [key,label] of Object.entries(goals)){
  const r=reports[key]||{}
  const box=$('<section class="km-answer">').attr('id','giving-'+key)
  box.append($('<h3>').text(label))
  for(const field of ['period','needs'])if(r[field])box.append($('<p>').text(r[field]))
  const sums=[]
  for(const [k,name] of Object.entries({target:'Цель',raised:'Собрано',spent:'Потрачено'}))
   if(r[k]!==undefined&&r[k]!=='')sums.push(name+' '+Number(r[k]).toLocaleString('ru-RU')+' ₽')
  box.append($('<p>').text(sums.length?sums.join(' · '):'Суммы опубликуем после сверки с приходом.'))
  if(r.date)box.append($('<small>').text('Сверено '+r.date.split('-').reverse().join('.')))
  if(r.report)box.append($('<p>').text(r.report))
  if(key==='build')box.append('<p><a href="/about.html">Проект храма</a> · <a href="/build.html">Фотографии и ход работ</a> · <a href="/build.html#reports">Смета</a> · <a href="/documents.html">Документы</a></p>')
  const link=$('<a>').attr('href','mailto:hram-km-pv@yandex.ru?subject='+encodeURIComponent('Запрос реквизитов · '+label)).text('Запросить реквизиты · '+label.toLowerCase())
  if(key===selected)link.attr('class','btn btn--gold').attr('aria-current','true')
  box.append(link)
  if(key===selected)panel.children('p').first().after(box)
  else panel.append(box)
 }
 panel.append('<p>Помочь делом · <a href="#work">Предложить работу</a> · <a href="#supply">Передать материалы</a> · <a href="/contacts.html#rector">Связаться с приходом</a></p>')
 $('main').append(panel)
}
