import {randomUUID} from 'node:crypto'
import {validDay} from './readings.mjs'
import {revision,consentLink} from './privacy.mjs'
import {visitReminders} from './visit-reminders.mjs'

const when=r=>r.day+'T'+r.time+':00+03:00'
const start=r=>Date.parse(when(r))
const defaults={service:'Молебен',place:'Шушары, улица Евгения Котова, поклонный крест'}
const summary=r=>r.service+' — '+date(r)+'. Место встречи — '+r.place+'.'
const label=(r,opt={day:'numeric',month:'long',year:'numeric'})=>new Date(start(r)).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',...opt})
const date=r=>label(r)+' в '+r.time+' по Москве'
const point=r=>r.latitude&&r.longitude?'https://yandex.ru/maps/?pt='+r.longitude+','+r.latitude+'&z=18':''
const directions=[['approach','Пешком'],['transport','Общественным транспортом'],['parking','На машине']]
const route=r=>directions.filter(([key])=>r[key]).map(([key,title])=>title+'. '+r[key])
const same=(a,b)=>a.day===b.day&&a.time===b.time

const future=(r,now)=>validDay(r.day)&&typeof r.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)&&start(r)>now
export function upcoming(rows,now=Date.now()){
 return rows.filter(r=>!r.cancelled&&future(r,now)).sort((a,b)=>start(a)-start(b))
}
// Older installations stored just the local day and time. Keep their UIDs stable after edits.
export function visitRows(rows,now=Date.now()){
 return rows.filter(r=>future(r,now))
 .map(r=>({id:r.day+'-'+r.time.replace(':',''),rev:1,...defaults,...r})).sort((a,b)=>start(a)-start(b))
}
const photoOf=(items,id)=>items.find(i=>i.section==='events'&&i.published&&i.image&&i.id===id)
function details(b,items,check){
 const field=(key,max=400)=>{
  const v=b[key]??''
  check(typeof v==='string'&&v.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v),'Проверьте длину и текст описания.')
  return v.trim()
 }
 const service=b.service===undefined?defaults.service:field('service',100)
 const place=b.place===undefined?defaults.place:field('place',250)
 check(service&&place&&!/[\r\n\t]/.test(service+place),'Укажите название богослужения и место встречи.')
 const latitude=field('latitude',12).replace(',','.'),longitude=field('longitude',12).replace(',','.')
 const coordinate=(n,max)=>/^-?\d{1,3}(?:\.\d{1,8})?$/.test(n)&&Math.abs(Number(n))<=max
 check((!latitude&&!longitude)||(coordinate(latitude,90)&&coordinate(longitude,180)),'Укажите широту и долготу в градусах или оставьте оба поля пустыми.')
 const selected=field('photo',100),photo=selected.split(':')[0],chosen=photo&&photoOf(items,photo)
 check(!selected||chosen&&selected===chosen.id+':'+chosen.rev,'Обновите страницу и выберите опубликованную фотографию.')
 return {service,place,latitude,longitude,approach:field('approach'),transport:field('transport'),parking:field('parking'),
  photo,photoRev:chosen?.rev,note:field('note',250)}
}
export function visitRoutes(admin,get,save,check,options={}){
 const {app,list=()=>[],record=()=>{}}=options
 const current=()=>visitRows(get('visit').rows||[])
 admin.post('/visit/schedule',(req,res)=>{
  if(!req.user.primary||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  const b=req.body,{day,time,op,confirm}=b,rows=current()
  const old=b.id&&rows.find(r=>r.id===b.id)
  if(op==='remove'||op==='move'){
   check(old&&b.rev===String(old.rev),'Расписание изменилось. Обновите страницу.')
  }
  if(op==='remove'){
   check(!old.cancelled,'Богослужение уже отменено.')
   check(b.cancel==='yes','Подтвердите отмену богослужения.')
   check(typeof (b.note??'')==='string'&&(b.note??'').length<=250,'Сократите сообщение до 250 знаков.')
   Object.assign(old,{cancelled:true,note:(b.note??'').trim(),rev:old.rev+1,updated:Date.now()})
  }else{
   check((op==='add'||op==='move')&&confirm==='yes'&&upcoming([{day,time}]).length,'Подтвердите будущую дату и время по Москве.')
   check(!rows.some(r=>same(r,b)&&(op==='add'||r!==old)),'Это время уже есть в расписании. Если встречу отменяли, откройте её карточку.')
   const row={...details(b,list(),check),day,time,cancelled:false}
   if(op==='move'&&Object.keys(row).every(k=>(old[k]??'')===(row[k]??''))){
    req.user.notice='В расписании ничего не изменилось.'
    return res.redirect(303,'/admin/events')
   }
   row.updated=Date.now()
   if(op==='move'){
    if(!same(old,row))row.previous={day:old.day,time:old.time}
    Object.assign(old,row,{rev:old.rev+1})
   }else rows.push({...row,id:randomUUID(),rev:1})
  }
  save('visit',{rows})
  record('content',req.user.email)
  req.user.notice=op==='remove'?'Отмена видна в календаре и контактах.':'Расписание обновлено.'
  res.redirect(303,'/admin/events')
 })
 if(!app)return
 app.get('/visit/:id.ics',(req,res)=>{
  const r=current().find(row=>row.id===req.params.id)
  res.set({'X-Robots-Tag':'noindex','Cache-Control':'no-store'})
  if(!r)return res.sendStatus(404)
  res.attachment('service.ics').type('text/calendar; charset=utf-8').send(calendarFile(r,req.query.reminder==='yes',options.origin))
 })
 return visitReminders({...options,current,start,summary})
}

// RFC 5545 folds long content lines by octets without splitting a UTF-8 character.
function fold(line){
 let out='',length=0
 for(const c of line){
  const n=Buffer.byteLength(c)
  if(length+n>75){out+='\r\n ';length=1}
  out+=c
  length+=n
 }
 return out
}
export function calendarFile(r,reminder,origin){
 const utc=ms=>new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g,'')
 const escape=s=>s.replace(/[\\,;]/g,'\\$&').replace(/\r\n?|\n/g,'\\n')
 const url=origin+'/calendar.html#visit-'+r.id
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//KiM//Parish//RU','BEGIN:VEVENT',
  'UID:'+r.id+'@'+new URL(origin).hostname,'SEQUENCE:'+(r.rev-1),'DTSTAMP:'+utc(r.updated||Date.now()),
  'DTSTART:'+utc(start(r)),'STATUS:'+(r.cancelled?'CANCELLED':'CONFIRMED'),
  'SUMMARY:'+escape(r.service),'LOCATION:'+escape(r.place),
  'URL:'+url,'DESCRIPTION:'+escape([r.note,...route(r),point(r),'Перед поездкой проверьте расписание. '+url].filter(Boolean).join('\n'))]
 if(point(r))lines.push('GEO:'+r.latitude+';'+r.longitude)
 if(reminder&&!r.cancelled)lines.push('BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Завтра — '+escape(r.service),'END:VALARM')
 return [...lines,'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}

function addDirections($,card,r,items,showMap=true){
 if(showMap&&point(r))card.append($('<p>').append($('<a>').attr('href',point(r)).text('Место встречи на Яндекс Картах')))
 for(const line of route(r))card.append($('<p>').text(line))
 const image=r.photo&&photoOf(items,r.photo)
 if(image&&image.rev===r.photoRev){
  card.append($('<a>').attr('href',image.image).append($('<img loading="lazy" decoding="async">').attr({src:image.image,alt:image.alt||image.title})))
 }
}
function notice(r){
 if(r.cancelled)return 'Богослужение отменено.'
 return r.previous?'Богослужение перенесли. Прежнее время — '+date(r.previous)+'. Новое время — '+date(r)+'.':''
}
function addCard($,container,r,items,email){
 const card=$('<article class="visit-card">').attr('id','visit-'+r.id).appendTo(container)
 card.append($('<h4>').text(r.service+' · ').append($('<time>').attr('datetime',when(r)).text(date(r))))
 card.append($('<p>').text(r.place))
 if(notice(r))card.append($('<p>').append($('<strong>').text(notice(r))))
 if(r.note)card.append($('<p>').text(r.note))
 if(r.cancelled)return
 addDirections($,card,r,items)
 const path='/visit/'+r.id+'.ics'
 const save=$('<details><summary>Сохранить в календарь</summary></details>').appendTo(card)
 save.append($('<p>').append($('<a>').attr('href',path).text('Скачать файл календаря (.ics)')))
 if(start(r)-Date.now()>86400000)save.append($('<p>').append($('<a>').attr('href',path+'?reminder=yes').text('Скачать с напоминанием за сутки')))
 save.append('<p>Если время изменится, сохранённый файл сам не обновится. Перед поездкой загляните в расписание.</p>')
 if(email){
  const form=$('<details><summary>Получить письмо о встрече</summary><form method="post"></form></details>').appendTo(card).find('form')
  form.attr('action','/visit/remind/'+r.id)
  form.append($('<input type="hidden" name="rev">').val(String(r.rev)))
  form.append('<p>Если до службы больше суток, напомним за день. При переносе или отмене напишем отдельно. В письме будет ссылка для отказа.</p>'+
   '<label>Ваша почта <input required type="email" name="email" autocomplete="email" maxlength="254"></label>'+
   '<label><input required type="checkbox" name="adult" value="yes"> Мне есть 18 лет.</label>'+
   '<label><input required type="checkbox" name="consent" value="'+revision+'"> Согласен на хранение адреса и получение писем только об этом богослужении.</label>'+
   '<p>'+consentLink+'</p>'+
   '<button type="submit">Получить ссылку для подтверждения</button>')
 }
}
export function showVisit($,page,rows,items=[],email=false){
 const all=visitRows(rows),next=all.find(r=>!r.cancelled)
 if(page==='index'){
  if(next){
   $('.vis-strip time').attr('datetime',when(next)).text(label(next,{day:'numeric',month:'long'})+' в '+next.time)
   const link=$('.vis-strip .first strong a').attr({'aria-label':summary(next),title:next.place})
   if(next.service!==defaults.service)link.text(next.service).attr('style','overflow-wrap:anywhere')
  }
  return
 }
 const text=next?summary(next):'Дату следующего богослужения пока не объявили.'
 if(page==='calendar')$('#schedule p').first().text(text)
 if(page==='contacts'){
  const copy=$('#route .leaf-copy')
  copy.find('p').last().text(text+' ').append($('<a href="tel:+79112758682">Уточнить по телефону</a>'))
  if(next&&next.place!==defaults.place){
   const address=copy.find('p').first()
   address.text('Участок будущего храма — '+address.text())
   copy.find('.actions a.btn').attr('href',point(next)||'https://yandex.ru/maps/?text='+encodeURIComponent(next.place)).text(point(next)?'Место службы на карте':'Найти адрес на карте')
   $('#route figure').append('<figcaption>Поклонный крест на месте будущего храма</figcaption>')
  }
 }
 if(!all.length)return
 $('head').append(`<style>
 .visit-list{margin:1rem auto 0;max-width:70rem;overflow-wrap:anywhere}
 .visit-list h3,.visit-list h4{font:400 1.65rem/1.2 var(--font-display)}
 .visit-list h3{margin:2rem 0 1rem;font-size:2rem}
 .visit-card{padding:1.2rem 0;border-top:1px solid var(--gold-ink);scroll-margin-top:8rem}
 .visit-card p,.visit-card details,.visit-card label,.visit-card img{display:block;margin:.75rem 0}
 .visit-card img{width:min(100%,32rem);height:auto}
 .visit-card a,.visit-card summary{color:#745523;text-decoration:underline;text-underline-offset:.2em;cursor:pointer}
 .visit-card summary{display:list-item;padding:.4rem 0}
 .visit-card input[type=email]{display:block;width:min(100%,25rem);padding:.5rem;border:1px solid currentColor}
 .visit-card button{background:#745523;color:white;padding:.75rem 1rem;cursor:pointer}
 </style>`)
 if(page==='calendar'){
  const group=$('<section class="visit-list" aria-label="Богослужения по месяцам">').insertAfter('#schedule')
  let month
  for(const r of all){
   if(month!==r.day.slice(0,7)){
    month=r.day.slice(0,7)
    const heading=label(r,{month:'long',year:'numeric'})
    group.append($('<h3>').text(heading[0].toUpperCase()+heading.slice(1)))
   }
   addCard($,group,r,items,email)
  }
 }else if(page==='contacts'){
  const box=$('<div class="visit-list visit-card">')
  for(const r of all.filter(notice))box.append($('<p>').text([notice(r),summary(r),r.note].filter(Boolean).join(' ')))
  if(next){
   if(!notice(next)&&next.note)box.append($('<p>').text(next.note))
   addDirections($,box,next,items,next.place===defaults.place)
  }
  if(box.children().length)$('#route .leaf-copy .actions').before(box)
 }
}
