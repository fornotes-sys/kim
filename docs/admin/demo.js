'use strict'
const key='kim.demo.v66',now=Date.now(),date=n=>new Date(now+n*86400000).toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}),today=date(0)
const rites={once:'Литургия',forty:'Сорокоуст',prayer:'Молебен',memorial:'Панихида'}
const validEmail=s=>s.length<=254&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s)
function backup(time){return {name:String(time),time:new Date(time).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}),size:49152,health:'Исправна · пример'}}
function addServiceExamples(notes){
 for(const [id,kind,rite,names] of [
  ['DEMO-M01','health','prayer','Светланы Нины Ксении'],
  ['DEMO-P01','repose','memorial','Георгия Бориса Петра']
 ]){
  if(notes.some(n=>n.id===id))continue
  const lines=names.split(' ')
  notes.push({id,kind,title:sample.delivery[kind].title,created:now,state:'sent',body:lines.join('\n'),lines,rite,start:today,days:rite==='memorial'?[today]:[],prints:[today]})
 }
}
function seed(){
 const names=['Мария','Иван','София','Павел','Анна','Ольга','Вера','Алексей','Николай','Татьяна','Сергей','Елена']
 const questions=['Как подготовить ребёнка к первой исповеди?','Можно ли прийти на службу с коляской?','Когда можно поговорить со священником?','Как подать записку о здравии родных?','Какие молитвы почитать перед дорогой?','С чего начать чтение Евангелия дома?','Можно ли крестить двух детей в один день?','Как добраться до поклонного креста?','Что взять с собой на крещение?','Будет ли молебен в воскресенье?','Как помочь на стройке храма?','Когда начинается вечерняя служба?']
 const topics=['Дети','Богослужение','Другое','Записки','Молитва','Евангелие','Крещение','Дорога','Крещение','Богослужение','Строительство','Богослужение']
 const mail=questions.map((question,i)=>{
  const t=i===11?now-2*86400000:now-60000*(3+i*i*10)
  const replies=i===1?[{state:'sent',actor:'Священник',body:'Да, конечно. Если понадобится помощь у входа, скажите об этом дежурному.',time:t-600000},{state:'incoming',actor:names[i],body:'Спасибо! Подскажите, где оставить коляску?',time:t}]:[]
  if(i===7)replies.push({state:'failed',actor:'Священник · демо',body:'В разделе «Контакты» можно посмотреть маршрут до храма.',time:t})
  return {id:i+1,name:names[i],email:'guest'+i+'@example.test',question,topic:topics[i],created:t-900000,activity:t,replies,seen:i>=5,status:i>=5&&i<8?'В работе':'',visibility:i%3?'private':'public',decisions:[],rev:1}
 })
 const notes=['Марии Сергия Иоанна Елены Павла Анны Ольги','Александра Николая Софии Татианы Андрея Ирины Евгения','Веры Надежды Любови Илии Петра Димитрия','Михаила Феодора Виктора Наталии Константина Алексия','Василия Галины Георгия Александры','Лидии Валентина Бориса Анастасии','Владимира Екатерины','Аркадия Раисы'].map((s,i)=>{
  const kind=[4,5,7].includes(i)?'repose':'health',history=i===0?[date(-3),date(-2),date(-1)]:[]
  return {id:'DEMO-00'+(i+1),kind,title:sample.delivery[kind].title,created:now-(i?i*600000:345600000),state:i===7?'failed':'sent',body:s.split(' ').join('\n'),lines:s.split(' '),rite:i>=6?'':i===0||i===4?'forty':'once',start:i?today:date(-3),days:history,prints:[]}
 })
 const docs=['Как впервые прийти на службу','О чём пишут в записке','Домашнее чтение Евангелия'].map((title,i)=>({id:'0'+(i+1),title,answer:['Можно начать с короткого посещения.','В записке указывают имена тех, о ком просят помолиться.','Начните с небольшого отрывка.'][i],body:['Если вы впервые пришли в храм и не знаете, куда встать, спросите дежурного у входа.','Имена живых и усопших пишут отдельно. Если не знаете, как записать имя, уточните в храме.','Прочитайте несколько строк. Если какой-то стих вызвал вопрос, запишите его и спросите священника.'][i],author:'Редактор',stage:['draft','editing','review'][i],type:'Заметка',path:'Демо',rev:1,issues:['Проверка'],seo:title}))
 addServiceExamples(notes)
 const example={sourceNote:'Учебный источник',sourceBy:'Редактор',rightsNote:'Учебный пример',rightsBy:'Редактор',linksOK:true,responsible:'Редактор',reviewDate:date(28)}
 Object.assign(docs[2],example)
 for(const [id,title,body] of [
  ['66','Разговор о крещении · демо','Перед поездкой уточните в приходе, когда можно поговорить со священником.'],
  ['prayerbook','Домашнее чтение · демо','Выберите время, когда сможете спокойно прочесть молитву.']
 ])docs.push({...example,id,title,body,seo:title,answer:'Учебный пример для проверки выпуска.',author:'Редактор',type:id==='66'?'Заметка':'Молитвослов',path:'Демо',stage:'draft',rev:1})
 const data=structuredClone(sample)
 const signed={...example,id:'04',title:'Как выбрать время для беседы',answer:'Заранее спросите, когда священник сможет поговорить с вами.',body:'Если удобнее начать письменно, оставьте вопрос в форме прихода.',author:'Редактор',stage:'approved',type:'Заметка',path:'Демо',rev:2,seo:'Личная беседа со священником',checked:now-86400000,reviewer:'Отец Кирилл · демо',readers:[{actor:'Отец Кирилл · демо',stamp:now-86400000}]}
 docs.push(signed)
 data.releases={'04':{online:{id:'04',rev:2,due:now-86400000,token:'demo-release',seo:signed.seo}}}
 Object.assign(docs[2],{publishBy:now+86400000,updateBy:date(8),readers:[{actor:'Редактор',stamp:now-600000}]})
 for(const [i,d] of docs.entries())d.draftAt=now-(i+2)*86400000
 for(const route of Object.values(data.delivery))Object.assign(route,{place:'Храм прихода · демо',term:'До начала ближайшей службы'})
 data.reports.build={period:'Подготовка площадки',needs:'Временное ограждение и освещение',target:500000,raised:320000,spent:85000,date:date(-1),report:'Оплатили доставку и установку ограждения.'}
 data.reports.parish={period:today.slice(0,7),needs:'Отопление и электричество',target:90000,raised:67000,spent:42000,date:date(-2),report:'Оплатили отопление за прошлый месяц.'}
 Object.assign(data.alerts,{connected:true,failed:1,mailErrors:1,maxErrors:0,name:'КиМ · учебный бот',bindings:[{id:'demo',email:'priest@example.test',valid:true,kinds:['question','letter']}]})
 data.alerts.choices.push({email:'priest@example.test'})
 data.overrides={search:{},formats:{}}
 data.ratings={}
 data.plan=structuredClone(docs)
 data.report.monthly.scopes.forEach(({v},i)=>Object.assign(v,{visitors:400-40*i,returning:100-10*i,target:60,indexed:0,noteStart:50,noteDone:40,routes:32,contacts:12,opens:350,audio:89,downloads:41,subscriptions:8}))
 data.months={[today.slice(0,7)]:Object.fromEntries(data.report.monthly.scopes.map(r=>[r.scope,r.v]))}
 for(const doc of docs)doc.created=doc.checked||doc.draftAt
 return {...data,mail,notes,docs,users:[{email:'editor@example.test',role:'staff',permissions:['articles','editArticles','events','log']},{email:'priest@example.test',role:'staff',permissions:['notes','worship','questions','replyQuestions']}],
 routes:{question:['priest@example.test'],note:['priest@example.test']},contacts:['news','family','opening','news'].map((topic,i)=>({topic,email:'reader'+i+'@example.test',id:String(i),source:'index',requested:now-86400000,confirmed:now-80000000})),
 activity:['access','note','backup'].map((kind,i)=>({kind,actor:'Администратор',stamp:now-i*3600000,status:'Демо'})),backups:[backup(now-900000),backup(now-4500000)],
 bank:{mode:'test',terminal:'DEMO123',configured:true},metrics:{ya:'',ga:'',active:false},fund:{},payments:{key:'demo',ready:true,totals:[{goal:'build',total:250000}],rows:[{goal:'build',id:'DEMO-1',payment:'10001',amount:250000,state:'CONFIRMED',issue:''}]},
 visits:[{day:date(3),time:'10:00',id:'1',rev:1}],issues:[],preview:null,legacy:0,series:sample.series.map((s,i)=>({...s,date:date(i*3)}))}
}
let db,section,edit,service,params,controller,notice='',search=''
try{db=JSON.parse(sessionStorage.getItem(key))}catch{}
if(db)addServiceExamples(db.notes)
else db=seed()
// Keep edits in existing tabs and add only the new album example.
for(const row of sample.rows){
 if(row.kind==='album'&&!db.rows.some(r=>r.id===row.id))db.rows.push(structuredClone(row))
}
for(const v of db.visits){v.id??=v.day+'-'+v.time.replace(':','');v.rev??=1}
db.overrides.search=demoReports.restoreSearch(db.overrides.search)
function sheets(day){
 const groups=[],inbox=[],assigned=[]
 for(const n of db.notes){
  if(!['health','repose'].includes(n.kind))continue
  n.confirmed=n.days.length
  n.received=new Date(n.created).toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
  if(!n.rite){if((!params.from||n.received>=params.from)&&(!params.to||n.received<=params.to))inbox.push(n);continue}
  const limit=n.rite==='forty'?40:1,done=n.days.includes(day),closed=n.days.length>=limit
  assigned.push({...n,limit,closed,done,printed:n.prints.includes(day),total:n.days.length,history:n.days.join(','),hasPrint:n.prints.length})
  if(!done&&(closed||n.start>day||limit===1&&day!==n.start))continue
  const key=n.kind+n.rite+done
  let g=groups.find(g=>g.key===key)
  if(!g){g={key,title:n.title,kind:n.kind,rite:n.rite,done,items:[],names:[],printed:true};groups.push(g)}
  g.items.push(n);g.names.push(...n.lines);g.printed&&=n.prints.includes(day)
 }
 return {groups,inbox,assigned,rites,day,now:today,from:params.from||'',to:params.to||''}
}
function notesPath({day,from,to},anchor=''){
 const query=new URLSearchParams({day})
 if(from)query.set('from',from)
 if(to)query.set('to',to)
 return 'notes?'+query+(anchor?'#'+anchor:'')
}
const firstReading=Object.keys(demoRefs)[0],lastReading=Object.keys(demoRefs).at(-1)
const readingOn=day=>Object.hasOwn(demoRefs,day)?demoRefs[day]:undefined
const normalizeTitle=s=>s.toLowerCase().replaceAll('ё','е').trim()
const moscowTime=value=>Date.parse(value+':00+03:00')
function changeVisit(v,op){
 const old=v.id&&db.visits.find(r=>r.id===v.id)
 if(op!=='add'&&(!old||String(old.rev)!==v.rev))return 'Расписание изменилось. Обновите страницу.'
 if(op==='remove'){
  if(old.cancelled||v.cancel!=='yes')return 'Подтвердите отмену богослужения.'
  Object.assign(old,{cancelled:true,note:v.note.trim(),rev:old.rev+1})
  return
 }
 const {day,time}=v
 const service=(v.service??'Молебен').trim(),place=(v.place??'Шушары, улица Евгения Котова, поклонный крест').trim()
 if(!service||!place||service.length>100||place.length>250)return 'Укажите название богослужения и место встречи.'
 if(!['add','move'].includes(op)||v.confirm!=='yes'||!(moscowTime(day+'T'+time)>Date.now()))return 'Подтвердите будущую дату и время по Москве.'
 if(db.visits.some(r=>r.day===day&&r.time===time&&(op==='add'||r!==old)))return 'Это время уже есть в расписании. Если встречу отменяли, откройте её карточку.'
 const latitude=v.latitude.trim().replace(',','.'),longitude=v.longitude.trim().replace(',','.')
 const valid=(n,max)=>/^-?\d{1,3}(?:\.\d{1,8})?$/.test(n)&&Math.abs(Number(n))<=max
 if((latitude||longitude)&&(!valid(latitude,90)||!valid(longitude,180)))return 'Укажите широту и долготу в градусах или оставьте оба поля пустыми.'
 const image=db.rows.find(i=>i.section==='events'&&i.published&&i.image&&i.id+':'+i.rev===v.photo)
 if(v.photo&&!image)return 'Обновите страницу и выберите опубликованную фотографию.'
 const row={day,time,service,place,latitude,longitude,approach:v.approach,transport:v.transport,parking:v.parking,note:v.note,
  photo:image?.id,photoRev:image?.rev,cancelled:false}
 if(op==='add')db.visits.push({...row,id:String(Date.now()),rev:1})
 else {
  if(old.day!==day||old.time!==time)row.previous={day:old.day,time:old.time}
  Object.assign(old,row,{rev:old.rev+1})
 }
}
function articleVersion(doc){
 return {doc:{...doc},stage:doc.stage,rev:doc.rev,actor:'Редактор',created:doc.created||now,comment:doc.comment||''}
}
function advanceSchedule(){
 for(const doc of db.docs){
  const r=db.releases?.[doc.id]
  if(r?.scheduled?.due<=Date.now()){r.online=r.scheduled;delete r.scheduled}
 }
}
function demoEvidence(doc){
 const original=db.plan.find(row=>row.id===doc?.id)
 if(!original||!['01','02','03'].includes(original.id))return null
 const [reference,question]={
  '01':['Памятка дежурного у входа','Кто встретит человека, если он придёт впервые?'],
  '02':['Образец записки о здравии и об упокоении','Совпадают ли примеры с формой приёма записок?'],
  '03':['План домашних чтений','Сверены ли отрывок и дата с календарём?']
 }[original.id]
 return {date:'29.12.2026',matches:['title','answer','seo','body'].every(k=>original[k]===doc[k]),
  finding:'Учебный пример сверки. Утверждение текста остаётся за редакцией прихода.',
  basis:'Пример источника',references:[{label:reference}],question}
}
const guarded=id=>(+id>50&&+id<=100)||id==='prayerbook'
const needsChecks=id=>!id.startsWith('day-')
function demoChecklist(d,day=today){
 const issues=[]
 if(!d.author)issues.push('автор')
 if(!d.answer)issues.push('краткий ответ')
 if(!d.seo)issues.push('заголовок для поиска')
 if(!needsChecks(d.id))return issues
 if(!d.sourceNote||!d.sourceBy)issues.push('сверка источника')
 if(!d.rightsNote||!d.rightsBy)issues.push('право на публикацию')
 if(!d.linksOK)issues.push('ссылки и действие')
 if(!d.responsible)issues.push('ответственный за выпуск')
 if(!d.reviewDate||d.reviewDate<=day)issues.push('дата разбора после выпуска')
 return issues
}
function editor(){
 if(section!=='articles')return {}
 advanceSchedule()
 const {id,q='',status='',version}=params
 const docs=db.docs.map(d=>({...d,...db.releases?.[d.id]}))
 const latest=db.docs.find(a=>a.id===id)
 const topicsFor=id=>{
  const key=({'01':'start','02':'notes','03':'home','04':'talk','66':'sacraments'})[id]
  return key?[{key,title:demoTopics[key]}]:[]
 }
 const queue=articleQueue(docs.map(d=>({...d,draftAt:d.draftAt||d.created})),params,'Отец Кирилл · демо',today,topicsFor)
 const versions=latest?[articleVersion(latest),...db.history?.[id]||[]]:[]
 const current=versions[0],shown=versions.find(v=>String(v.rev)===version)||current,doc=shown?.doc
 const rows=docs.filter(d=>(!status||status===d.stage)&&normalizeTitle([d.title,d.query,d.answer,d.body,d.seo].join(' ')).includes(normalizeTitle(q)))
 const node=document.createElement('div')
 for(const line of (doc?.body||'').split('\n')){
  const p=document.createElement('p');p.textContent=line;node.append(p)
 }
 const items=docs.filter(d=>needsChecks(d.id)).map((d,i,list)=>{
  const released=[d.online,d.scheduled].find(x=>x?.rev===d.rev)
  const issues=demoChecklist(d,released?new Date(released.due).toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}):today)
  if(guarded(d.id)&&!d.permit)issues.push('допуск владельца')
  if(d.stage!=='approved')issues.push('богословская проверка')
  if(!released)issues.push('выпуск этой версии')
  return {...d,next:list[(i+1)%list.length].id,query:d.query||d.title,issues,reviewDue:d.reviewDate&&d.reviewDate<=today}
 })
 const fortnight=Array.from({length:14},(_,i)=>{
  const day=date(i),doc=docs.find(d=>d.id==='day-'+day),ref=readingOn(day)
  return {day,doc,ref,ready:!!ref&&!!(doc?.online||doc?.scheduled?.due<=moscowTime(day+'T00:00'))}
 })
 const days=readingOn(today)?(Date.parse(lastReading)-Date.parse(today))/86400000+1:0
 const notes=fortnight.findIndex(d=>!d.ready)
 const reserve={days,notes:notes<0?14:notes,first:date(days),next:date(notes<0?14:notes)}
 const pilot=items.filter(d=>Number(d.id)>0),books=items.filter(d=>d.id==='prayerbook')
 const library={demand:[],pilot,books,batches:[{start:1,end:10,ready:pilot.filter(i=>!i.issues.length).length,items:pilot}]}
 return {rows,queue,additional:[],brief:null,acknowledgements:doc?.readers||[],task:latest,doc,guarded,needsChecks,issues:doc?demoChecklist(doc):[],evidence:demoEvidence(doc),stages:sample.stages,count:docs.length,current,shown,versions,q,status,library,missing:[],reserve,fortnight,firstReading,lastReading,seasonal:[],bodyLimit:()=>30000,batch:()=>'first',topicsFor,suggestion:null,online:null,scheduled:null,...(latest?db.releases?.[id]:{}),publicPath:r=>'?id='+r.id+'&version='+r.rev,books:[],chapters:[],cycles:[],next:null,html:node.outerHTML}
}
function changeArticle(v,op){
 const created=Date.now()
 if(op==='newDay'){
  const id='day-'+v.day,ref=readingOn(v.day)
  if(!ref)return message('Нет проверенного чтения на эту дату.')
  if(db.docs.some(d=>d.id===id))return message('Беседа на эту дату уже добавлена.')
  const title='Чтение дня · '+v.day+' · '+ref
  db.docs.push({id,title,seo:title,type:'Беседа',query:'Чтение дня',ws:'244',path:'Демо',author:'',answer:'',body:'',rev:1,stage:'draft',created,comment:'Из календаря'})
  return id
 }
 const doc=db.docs.find(d=>d.id===v.id)
 if(!doc)return message('Откройте карточку материала.')
 advanceSchedule()
 db.releases??={}
 const releases=db.releases[doc.id]??={}
 if(op==='cancel'||op==='withdraw'){
  const key=op==='cancel'?'scheduled':'online'
  if(!releases[key]||releases[key].token!==v.token)return message('Статус изменился. Обновите страницу.')
  delete releases[key];return doc.id
 }
 if(String(doc.rev)!==v.rev)return message('Материал изменился. Откройте свежую версию.')
 if(op==='read'){
  doc.readers??=[]
  if(!doc.readers.some(r=>r.actor==='Отец Кирилл · демо'))doc.readers.push({actor:'Отец Кирилл · демо',stamp:created})
  return doc.id
 }
 if(op==='plan'){
  if(v.planRev!==String(doc.planRev||0))return message('Обновите сроки.')
  Object.assign(doc,{planRev:(doc.planRev||0)+1,plannedAt:created,publishBy:v.publishBy?moscowTime(v.publishBy):null,updateBy:v.updateBy})
  return doc.id
 }
 if(['allow','submit','approve','publish','schedule'].includes(op)){
  if(op!=='allow'&&guarded(doc.id)&&!doc.permit)return message('Сначала подтвердите допуск для этого текста.')
  const issues=demoChecklist(doc,op==='schedule'?v.when.slice(0,10):today)
  if(issues.length)return message('Осталось проверить — '+issues.join(', ')+'.')
 }
 if(op==='publish'||op==='schedule'){
  if(doc.stage!=='approved'||!doc.author||!doc.reviewer||!doc.answer||!doc.seo||releases.scheduled||releases.online?.rev===doc.rev)return message('Проверьте версию и данные для выпуска.')
  const scheduled=op==='schedule',due=scheduled?moscowTime(v.when):created
  if(scheduled&&!(due>created))return message('Укажите будущую дату по Москве.')
  if(Object.values(db.releases).some(r=>Object.values(r).some(x=>x.id!==doc.id&&normalizeTitle(x.seo)===normalizeTitle(doc.seo))))return message('Такой поисковый заголовок уже занят.')
  releases[scheduled?'scheduled':'online']={id:doc.id,rev:doc.rev,due,seo:doc.seo,token:String(created)}
  return doc.id
 }
 const stage=({approvePublish:'approved',allow:'draft',revoke:'draft',archive:'archive',edit:'editing',approve:'approved',submit:'review',return:'editing',save:'draft',restore:'draft'})[op]
 if(!stage)return message('Выберите действие в карточке.')
 const next={...doc}
 let comment=v.comment?.trim()||''
 if(op==='allow'||op==='revoke'){
  if(!guarded(doc.id)||v.confirm!=='yes')return message('Подтвердите решение для этой карточки.')
  if(op==='allow'){
   if(!['draft','editing'].includes(doc.stage)||doc.permit)return message('Проверьте статус карточки.')
   next.permit={rev:doc.rev,by:'Владелец',at:created}
   comment='Владелец допустил текст к богословской проверке.'
  }else{
   if((releases.online?.token||'')!==v.online||(releases.scheduled?.token||'')!==v.scheduled)return message('Статус изменился. Обновите страницу.')
   delete db.releases[doc.id]
   comment='Владелец отозвал допуск.'
  }
 }else if(op==='restore'){
  const old=db.history?.[doc.id]?.find(e=>String(e.rev)===v.version)
  if(!old)return message('Версия не найдена.')
  Object.assign(next,old.doc);comment='Восстановлена версия '+old.rev
 }else if(op==='save'||op==='approvePublish'){
  for(const key of ['title','answer','author','body','seo','sourceNote','rightsNote','responsible','reviewDate'])next[key]=v[key]?.trim()||''
  if(!next.title||!next.body)return message('Заполните заголовок и текст.')
  if(db.docs.some(d=>d!==doc&&normalizeTitle(d.title)===normalizeTitle(next.title)))return message('Материал с таким заголовком уже есть.')
  const changed=['title','answer','author','body','seo','sourceNote','rightsNote','responsible','reviewDate'].some(k=>next[k]!==String(doc[k]||'').trim())
  if(changed)next.editedAt=created
  if(op==='save'||changed||demoChecklist(doc).length){
  next.sourceBy=next.sourceNote&&v.verified==='yes'?'Редактор':''
  next.rightsBy=next.rightsNote&&v.rightsOK==='yes'?'Редактор':''
  next.linksOK=v.linksOK==='yes'
  next.permit=null
  }
  if(op==='approvePublish'){
   if(!v.reviewer?.trim()||releases.scheduled||doc.stage==='archive'||releases.online?.rev===doc.rev||(releases.online?.token||'')!==v.online)return message('Проверьте подпись и статус выпуска.')
   if(guarded(doc.id)&&!next.permit)return message('Сохраните правки и получите допуск для новой версии.')
   const issues=demoChecklist(next)
   if(issues.length)return message('Перед публикацией проверьте — '+issues.join(', ')+'.')
   if(Object.values(db.releases).some(r=>Object.values(r).some(x=>x.id!==doc.id&&normalizeTitle(x.seo)===normalizeTitle(next.seo))))return message('Поисковый заголовок уже занят.')
   releases.online={id:doc.id,rev:doc.rev+1,due:created,token:String(created),seo:next.seo}
  }
 }else if(op==='return'&&!comment)return message('Напишите замечания для редактора.')
 if(['revoke','restore'].includes(op)||guarded(doc.id)&&['archive','return'].includes(op))Object.assign(next,{permit:null,sourceBy:'',rightsBy:'',linksOK:false})
 if(op==='approve'&&doc.stage!=='review')return message('Сначала передайте текст на проверку.')
 if(op==='approve'&&!v.reviewer?.trim())return message('Укажите подпись проверяющего.')
 db.history??={}
 const previous=db.history[doc.id]??=[]
 previous.unshift(articleVersion(doc))
 const signed=stage==='approved'
 Object.assign(doc,next,{created,comment,stage,rev:doc.rev+1,checked:signed?created:null,reviewer:signed?v.reviewer.trim():'',readers:signed?[{actor:'Отец Кирилл · демо',stamp:created}]:[]})
 return doc.id
}
const seriesActor='Отец Кирилл · демо'
const seriesPublished=r=>r.online!=null&&r.textReady&&r.version===r.onlineVersion&&r.date===r.releasedOn&&r.body===r.releasedBody
function seriesStatus(card){
 // Сохраняем учебный выпуск, если вкладка открыта ещё со старым календарём.
 if(card.live)Object.assign(card,{online:card.rev,releasedOn:card.date,releasedBody:card.body})
 delete card.live
 if(!card.version){
  card.version=1
  card.history=[]
  card.editor=''
  card.editedAt=null
  card.readers=[]
  if(card.online!=null){
   card.onlineVersion=1
   if(card.date!==card.releasedOn||card.body!==card.releasedBody){
    card.history.push({version:1,date:card.releasedOn,body:card.releasedBody,editor:'',editedAt:null,readers:[]})
    card.version=2
   }
  }
 }
 card.read=card.readers.some(reader=>reader.actor===seriesActor)
 card.sources=[]
 card.condition??='только в демо'
 if(card.id==='V01')card.minutes=1
 const todo=[]
 if(!card.checked)todo.push('текст')
 if(!card.reviewer)todo.push('согласование')
 if(card.minutes&&!card.audio)todo.push('запись')
 if(card.id==='L02'&&!card.image)todo.push('ракурс и подпись')
 card.todo=todo
 card.textReady=!!card.body.trim()&&!!card.checked&&!!card.reviewer&&(card.id!=='L02'||!!card.image)
 card.duration=card.body.trim()?Math.ceil(card.body.trim().split(/\s+/).length/150):0
 return card
}
function render(name,data){
 return templates[name](data,undefined,(part,extra)=>render(part,{...data,...extra}))
}
function exampleReports(){
 // Закрепляем дату набора на всё время жизни вкладки, включая перезагрузки.
 try{
  db.sampleDay??=sessionStorage.getItem(key+'.day')||today
  sessionStorage.setItem(key+'.day',db.sampleDay)
 }catch{db.sampleDay??=today}
 return demoReports.seed(db.sampleDay)
}
let reportSamples=exampleReports()
function demoQuestion(q){
 const last=q.replies.at(-1),letter=last?.state==='incoming'
 const turn=q.replies.findLast(r=>r.state==='incoming'||r.state==='sent')
 const waiting=turn?.state==='sent'?null:turn?.time??q.created
 const overdueSince=waiting&&waiting<=Date.now()-86400000?waiting:null
 const verifyDelivery=['failed','unknown'].includes(last?.state)||last?.state==='sending'&&last.time<=Date.now()-120000
 return {...q,letter,subject:letter?last.body:q.question,overdueSince,verifyDelivery}
}
function demoVoice(){
 const recipient=db.alerts.bindings.find(b=>b.valid&&b.kinds.includes('question'))
 const q=db.mail.find(q=>q.id===12)
 if(!recipient||!q)return
 const box=document.createElement('details')
 box.innerHTML='<summary>Как проверить диктовку в MAX · учебный пример</summary><p>Микрофон не нужен. Попробуйте исправить готовую расшифровку и подтвердить ответ в течение десяти минут. Письмо останется в этой вкладке.</p><strong></strong><form method="post" action="/admin/priest-alerts"><label>Учебная расшифровка<textarea name="text" rows="3" maxlength="3600" required></textarea></label><button name="op" value="demoReply">Подтвердить ответ в демо</button> <button class="sub" type="button">Отменить</button></form>'
 box.querySelector('strong').textContent='Вопрос №'+q.id+' · '+q.question
 const form=box.querySelector('form')
 form.elements.text.value='Уточните, пожалуйста, на какой день вы ищете расписание вечерней службы.'
 form.dataset.rev=q.rev
 form.dataset.binding=recipient.id
 box.ontoggle=()=>{if(box.open&&!form.dataset.until)form.dataset.until=Date.now()+600000}
 form.querySelector('[type=button]').onclick=()=>{box.remove();message('Черновик отменён. Ответ не добавлен.')}
 document.querySelector('#max').after(box)
}
function draw(preview=null){
 controller?.abort();controller=new AbortController()
 const raw=location.hash.slice(1)||'today', [path,anchor]=raw.replace(/^notes\/worship(?=[?#]|$)/,'notes').split('#'),[k,qs]=path.split('?')
 params=Object.fromEntries(new URLSearchParams(qs))
 section=Object.hasOwn(db.names,k)||['today','articles/series'].includes(k)?k:'today'
 const view=({'today':'today','articles/series':'series'})[section]||'panel'
 service=sheets(/^\d{4}-\d\d-\d\d$/.test(params.day)?params.day:today)
 if(section==='events')db.visits=db.visits.filter(r=>moscowTime(r.day+'T'+r.time)>Date.now()).sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time))
 const items=db.rows.filter(r=>r.section===section).sort((a,b)=>a.position-b.position)
 edit=items.find(r=>r.id===params.edit)
 const filter=params.filter||'',unread=params.unread==='1'
 const mail=db.mail.map(demoQuestion).sort((a,b)=>b.activity-a.activity)
 const overdue=mail.filter(q=>q.overdueSince).length,delivery=mail.filter(q=>q.verifyDelivery).length
 const rows=mail.filter(q=>(filter!=='new'||!q.seen)&&(filter!=='work'||q.status==='В работе')&&
  (filter!=='delivery'||q.verifyDelivery)&&(filter!=='overdue'||q.overdueSince)&&
  [q.question,q.subject,q.topic].join(' ').toLowerCase().includes(search.toLowerCase()))
 const links=db.connections.map(c=>({title:c.kind==='smtp'?'Исходящая почта':'Входящая почта',url:'/admin/mailbox#'+c.kind,ok:c.connected}))
 const failedNotes=db.notes.filter(n=>n.state==='failed').length
 if(failedNotes)links.push({title:'Доставка записок',url:'/admin/notes',ok:false,warning:'Проверить · '+failedNotes})
 if(db.alerts.mailErrors)links.push({title:'Почтовые уведомления',url:'/admin/routes',ok:false,warning:'Проверить · '+db.alerts.mailErrors})
 links.push({title:'MAX',url:'/admin/routes#max',ok:db.alerts.connected&&db.alerts.bindings.some(b=>b.valid&&b.kinds.length)&&!db.alerts.maxErrors,warning:db.alerts.maxErrors?'Ошибка доставки':db.alerts.connected?'Проверить получателей':'Настроить'})
 let report
 if(section==='visibility'){
  try{demoReports.checkRange(params,today)}catch(err){notice=err.message;params={}}
  report=demoReports.view(db.report,reportSamples,db.overrides,db.months,params,today)
  report.ai=demoAI(report.start,report.end,report.previous,today,params.aiMonth,db.ratings)
  report.showAI=params.ai==='1'||!!params.aiMonth
  if(preview){report.preview=preview.rows;report.raw=preview.raw}
 }
 const model={...db,visits:section==='events'?db.visits:null,primary:true,ownerView:true,account:'Отец Кирилл · демо',printAllowed:true,section,items,edit,form:!!edit||params.edit==='new',enabled:true,ready:true,can:()=>true,write:true,demoPayment:null,backupWarning:'',csrf:'',notice:'',probe:{ready:db.connections.every(c=>c.connected),...db.probe},mailNotice:null,testNotice:null,
 unreadCount:mail.filter(q=>!q.seen).length,questions:{...db.questions,open:Number(params.open),rows:mail.filter(q=>!unread||!q.seen),unread,more:false},
 report,editor:editor(),service:section==='notes'?service:null,album:section==='events'&&(edit?.kind==='album'||params.kind==='album')}
 if(section==='notes'){
  model.ready=db.connections.some(c=>c.kind==='smtp'&&c.connected)&&Object.values(db.delivery).some(r=>r.enabled&&r.to)
  model.notes=db.notes.slice().sort((a,b)=>Number(a.state==='sent')-Number(b.state==='sent')||b.created-a.created)
 }
 if(view==='today')Object.assign(model,{day:service.day,now:today,links,counts:['health','repose'].map(kind=>service.groups.filter(g=>g.kind===kind&&!g.done).reduce((s,g)=>s+g.names.length,0)),inbox:{filter,search,rows,delivery,overdue,total:rows.length,page:0,work:mail.filter(q=>q.status==='В работе').length}})
 if(view==='series'){
  const rows=db.series.map(seriesStatus).sort((a,b)=>a.date.localeCompare(b.date))
  const card=rows.find(r=>r.id===params.id)
  Object.assign(model,{
   section:'articles',workstation:false,today,q:params,published:seriesPublished,
   rights:{edit:true,review:true,combined:true,publish:true,media:true,withdraw:true},
   rows,card,history:card?.history||[],
   feedback:db.series.map(({id},i)=>({kind:id[0],answer:['useful','continue','difficult'][i%3],n28:12-i,n90:36-i*2}))
  })
 }
 if(section==='backups'){
  model.storage={available:'12 ГиБ',estimate:'48 КиБ',count:262144}
  model.backups=db.backups.map((b,i)=>i===0||params.verify===b.name?b:{...b,health:''})
  if(params.verify){
   const b=db.backups.find(row=>row.name===params.verify)
   model.notice=b?'Копия от '+b.time+' · '+b.health:'Учебная копия не найдена.'
  }
 }
 if(section==='mailbox'&&model.probe.state==='waiting'&&Date.now()>=model.probe.deadline)model.probe.state='expired'
 const html=render(view,model).replaceAll('src="/assets/','src="../assets/').replaceAll('src="/data:image/','src="data:image/')
 const parsed=new DOMParser().parseFromString(html,'text/html')
 document.title='Демо · '+parsed.title
 document.querySelector('#theme').href=view==='series'?'series.css?v=159':view==='today'?'home.css?v=66':'panel.css?v=66'
 document.body.className=parsed.body.className
 document.body.replaceChildren(...parsed.body.childNodes)
 if(section==='articles')initArticleDesk()
 if(section==='visibility')document.querySelector('#web > summary')?.insertAdjacentHTML('afterend','<p><b>Демо.</b> Подключение и загрузка работают на вымышленных данных в этой вкладке. Запросы в поисковые системы не отправляются.</p>')
 for(const a of document.links){
  let h=a.getAttribute('href')
  if(h.startsWith('/questions.html#answer-')){
   const q=mail.find(q=>q.live&&q.id===Number(h.split('-').pop()))
   if(q){
    a.href='#questions?open='+q.id+'#q-'+q.id
    a.textContent='Предпросмотр ответа'
    a.onclick=event=>{event.preventDefault();previewText(q.draft.title,q.draft.answer)}
    continue
   }
  }
  if(section==='articles'&&h.startsWith('?id=')&&h.includes('&version=')&&a.target==='_blank'){
   const rev=Number(new URLSearchParams(h).get('version'))
   const version=model.editor.versions.find(r=>r.rev===rev)
   a.removeAttribute('target')
   if(version){
    a.textContent='Предпросмотр публикации'
    a.onclick=e=>{e.preventDefault();previewText(version.doc.title,version.doc.body)}
   }
  }
  if(h.startsWith('/admin/articles/pilot/'))h='/admin/articles?id='+h.split('/').pop()
  if(section==='articles'&&h==='/admin/articles/series')a.textContent='Календарь выпусков · учебные примеры'
  if(h.startsWith('/admin/articles/series/preview/')||h.startsWith('/materials/?edition=')){
   const r=db.series.find(r=>h.endsWith(r.id))
   if(r){
    const released=h.startsWith('/materials/')
    a.href='#articles/series?id='+r.id
    a.onclick=event=>{event.preventDefault();previewText(r.title,released?r.releasedBody:r.body)}
    continue
   }
  }
  if(h.startsWith('/admin/contacts.csv')){a.dataset.export=h.split('=').pop();a.href='#contacts';continue}
  if(h.startsWith('/admin/notes/worship'))h=h.replace('/admin/notes/worship','/admin/notes')
  if(section==='notes'&&h.startsWith('?day=')){
   const day=new URLSearchParams(h.split('#')[0]).get('day')
   a.href='#'+notesPath({...service,day},h.split('#')[1]||'lists')
  }else if(h.startsWith('/admin/'))a.href='#'+h.slice(7)
  else if(h.startsWith('?'))a.href='#'+section+h
  else if(h.startsWith('#'))a.href='#'+path+h
  else if(h.startsWith('/'))a.href='..'+h
 }
 for(const input of document.querySelectorAll('input[type=password]')){input.disabled=true;input.placeholder='В демо пароль или токен не нужен'}
 const demoHint=view==='series'?'По одному учебному примеру в каждой серии. Правки и публикации видны только в этой вкладке.':section==='articles'?'Здесь только учебные примеры. Чтобы работать со статьями, войдите в закрытую панель прихода. Правки из демо на сайт не попадут.':'Только вымышленные данные. Отправка и платежи отключены.'
 document.querySelector('main').insertAdjacentHTML('afterbegin','<div class="demo-bar"><span><b>Демо</b> · '+demoHint+'</span><button type="button" data-reset>Сбросить</button></div>')
 if(section==='routes'){
  const pair=document.querySelector('button[value=pair]')
  if(pair){
   demoVoice()
   pair.closest('details').querySelector('p').textContent='Код действует 10 минут только здесь. Отправлять его в MAX не нужно.'
   const pending=db.alerts.pendingPair
   if(pending&&pending.until>Date.now()){
    const box=document.createElement('form')
    box.action='/admin/priest-alerts'
    box.method='post'
    box.innerHTML='<strong></strong><p></p><button name="op" value="link">Подтвердить привязку в демо</button> <button class="sub" name="op" value="cancelPair">Отменить</button>'
    box.firstChild.textContent='Учебная команда для '+pending.email+' · /link '+pending.code
    box.querySelector('p').textContent='Действует до '+new Date(pending.until).toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК. Подтверждение имитирует ответ бота.'
    pair.closest('details').before(box)
   }
  }
 }
 if(section==='bank'){
  const field=document.querySelector('[name=terminal]')
  field.placeholder='Например, DEMO123'
  document.querySelector('[name=mode] option[value=live]').disabled=true
  if(params.payment)document.querySelector('main details').open=true
 }
 if(section==='mailbox'){
  const box=document.querySelector('#mail-test')
  if(box.dataset.state==='waiting'){
   const [intro,smtp,imap,status]=box.querySelectorAll('p')
   smtp.textContent='Демо · письмо не отправлялось.'
   imap.textContent='Нажмите «Проверить ответ сейчас», чтобы посмотреть пример входящего ответа.'
   status.hidden=true
  }
  if(box.dataset.state==='received')box.querySelector('p[role=status]').textContent='Ответ получен в демо. Подключение к почте не проверялось.'
 }
 bind(controller.signal)
 window.KimPhotos?.init()
 scrollTo(0,0)
 if(preview)document.querySelector('.visibility textarea[readonly]')?.focus()
 else if(anchor)showAnchor(anchor)
 if(notice){message(notice);notice=''}
}
function showAnchor(anchor){
 requestAnimationFrame(()=>{
  const el=document.getElementById(anchor)
  if(!el)return
  for(let parent=el;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true
  el.scrollIntoView()
  const bar=document.querySelector('.mobile.top')
  if(bar?.offsetHeight)scrollBy(0,-bar.offsetHeight-8)
 })
}
async function demoPictures(section,previous,fields,files){
 const plan=demoPhotos.planPhotos(section,previous,fields,files.length)
 if(files.some(file=>!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>8*1024*1024)){
  throw Error('Выберите JPEG, PNG или WebP до 8 МБ.')
 }
 if(files.reduce((sum,file)=>sum+file.size,0)>32*1024*1024)throw Error('За один раз можно загрузить до 32 МБ фотографий.')
 const paths=[]
 for(const file of files)paths.push(await imageData(file))
 return demoPhotos.photoFields(previous,plan,paths)
}
async function imageData(file){
 let bitmap
 try{
  bitmap=await createImageBitmap(file)
  if(bitmap.width*bitmap.height>32000000)throw Error()
  // Store a small local preview. Leave room for a full album in sessionStorage.
  const c=document.createElement('canvas')
  let ratio=Math.min(1,1100/Math.max(bitmap.width,bitmap.height))
  for(;;){
   c.width=Math.max(1,Math.round(bitmap.width*ratio))
   c.height=Math.max(1,Math.round(bitmap.height*ratio))
   c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height)
   const data=c.toDataURL('image/webp',.82)
   if(!data.startsWith('data:image/'))throw Error()
   if(data.length<=180000||Math.max(c.width,c.height)<=240)return data
   ratio*=.75
  }
 }catch{throw Error('Нужна фотография JPEG, PNG или WebP до 32 мегапикселей.')}
 finally{bitmap?.close()}
}
function bind(signal){
 window.KimStudio.init(signal)
 window.KimWorship?.init(signal)
}
function message(text){
 document.querySelector('.demo-alert')?.remove()
 const el=document.createElement('div');el.className='demo-alert';el.role='status';el.textContent=text;document.body.append(el);setTimeout(()=>el.remove(),4000)
}
function navigate(path){
 if(location.hash==='#'+path)draw()
 else location.hash=path
}
function previewText(title,body){
 const dialog=document.createElement('dialog')
 dialog.innerHTML='<h2></h2><p></p><button>Печать</button> <button>Закрыть</button>'
 dialog.querySelector('h2').textContent=title
 dialog.querySelector('p').textContent=body
 dialog.querySelector('button').onclick=()=>window.print()
 dialog.lastChild.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog);dialog.showModal()
}
function reset(){
 if(!confirm('Сбросить изменения в этой вкладке и вернуть примеры?'))return
 try{sessionStorage.removeItem(key);sessionStorage.removeItem(key+'.day')}catch{}
 db=seed();reportSamples=exampleReports();search='';navigate('today')
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-reset]'))return reset()
 const a=e.target.closest('a')
 if(!a||e.defaultPrevented)return
 if(a.dataset.export){
  e.preventDefault()
  const csv=db.contacts.filter(c=>c.topic===a.dataset.export).map(c=>c.email+';'+db.sources[c.source]).join('\r\n')
  const download=document.createElement('a')
  download.href=URL.createObjectURL(new Blob(['\ufeffПочта;Источник\r\n'+csv],{type:'text/csv'}))
  download.download='kim-demo.csv';download.click();setTimeout(()=>URL.revokeObjectURL(download.href),1000);return
 }
 if(a.hash.startsWith('#today'))search=''
 if(section==='notes'&&a.href===location.href&&a.hash.split('#')[2]){
  e.preventDefault()
  return showAnchor(a.hash.split('#')[2])
 }
 if(a.href===location.href){e.preventDefault();draw()}
})
document.addEventListener('submit',async e=>{
 if(e.defaultPrevented)return
 e.preventDefault()
 const form=e.target,url=e.submitter?.getAttribute('formaction')||form.getAttribute('action')||'',fd=new FormData(form),v=Object.fromEntries(fd),op=e.submitter?.value||v.op
 if(url==='/admin/exit')return reset()
 if(form.method==='get'){
  if(section==='notes'&&v.day){
   if(v.from&&v.to&&v.from>v.to)return message('Дата начала периода позже даты окончания.')
   return navigate(notesPath(v,url.split('#')[1]))
  }
  if(section==='today')search=''
  if(section==='visibility'){
   try{demoReports.checkRange(v,today)}catch(err){return message(err.message)}
   if(!url&&document.querySelector('#web')?.open){
    fd.set('web','1')
    return navigate('visibility?'+new URLSearchParams(fd)+'#web')
   }
   if(!url)fd.delete('web')
  }
  return navigate(section+'?'+new URLSearchParams(fd)+(url.includes('#')?'#'+url.split('#')[1]:''))

 }
 if(section==='today'){
  search=(v.term||'').trim()
  return navigate('today?day='+v.day)
 }
 let path=section,kind='settings',result='Изменения видны только в этой вкладке.',pendingRows
 try{
 if(section==='notes'&&url==='/admin/notes/worship'){
  path=notesPath(service,v.returnTo==='register'?'all-notes':'lists')
  if(v.day!==service.day||document.querySelector('.worship [name=day][type=date]').value!==service.day)return message('Сначала нажмите «Показать».')
  if(op==='assign'){
   const ids=fd.getAll('id')
   if(!Object.hasOwn(rites,v.rite)||!ids.length||ids.length>300)return message('Выберите вид требы и до 300 записок.')
   const picked=service.inbox.filter(n=>ids.includes(n.id))
   if(picked.length!==ids.length||picked.some(n=>n.received>v.day))return message('Проверьте дату службы и обновите список записок.')
   if(picked.some(n=>v.rite==='memorial'&&n.kind==='health'||v.rite==='prayer'&&n.kind==='repose'))return message('Для молебна выберите записки о здравии, для панихиды — об упокоении.')
   for(const n of picked)Object.assign(n,{rite:v.rite,start:v.day})
  }else if(op==='remove'){
   const row=db.notes.find(n=>n.id===v.id)
   if(!row?.rite||row.days.length||row.prints.length)return message('Уже есть отметки. Обновите список.')
   row.rite=''
  }else{
   const group=service.groups.find(g=>g.key===v.key)
   if(!group||!['done','undo','print','unprint'].includes(op)||group.done!==(op==='undo'))return message('Список изменился. Обновите страницу и проверьте имена.')
   if(op==='done'&&v.day>today)return message('Подтвердить поминовение можно только в день службы или позднее.')
   const selected=group.items.filter(n=>!v.scope||fd.getAll('selected').includes(n.id))
   if(!selected.length)return message('Выберите записку.')
   if(['done','undo'].includes(op)&&!confirm('Изменить отметку поминовения в демо?'))return
   for(const n of selected){
    const list=['print','unprint'].includes(op)?'prints':'days'
    n[list]=n[list].filter(d=>d!==v.day)
    if(['print','done'].includes(op))n[list].push(v.day)
   }
  }
  kind='note'
 }else if(section==='questions'){
  const q=db.mail.find(q=>url.endsWith('/'+q.id))
  if(!q||String(q.rev)!==v.rev)return message('Вопрос уже изменён. Обновите страницу.')
  const actor='Священник · демо'
  if(op==='work')q.status='В работе'
  else if(op==='reply'){
   if(!v.body.trim())return message('Напишите ответ.')
   q.replies.push({state:'sent',actor,body:v.body.trim(),time:Date.now()})
   q.status='Отвечено'
   result='Ответ добавлен в демо. Письмо не отправлялось.'
  }else if(!['read','unread'].includes(op)){
   if(q.visibility!=='public')return message('Автор выбрал личный ответ.')
   if(op==='draft'){
    const title=v.title.trim(),answer=v.answer.trim()
    if(q.live)return message('Сначала снимите ответ с сайта.')
    if(!title||!answer)return message('Заполните вопрос и ответ.')
    if(/@|(?:\d[ ().+-]*){10}/.test(title+' '+answer))return message('Уберите адрес почты и телефон из публичного текста.')
    q.draft={stage:'draft',title,answer,category:v.category,author:actor}
   }else{
    const step={submit:['draft','review'],approve:['review','approved'],revise:['review','draft'],publish:['approved','published'],withdraw:['published','draft']}[op]
    if(!step||q.draft?.stage!==step[0])return message('Сначала пройдите предыдущий этап.')
    if(op==='approve'){
     if(v.checked!=='yes')return message('Подтвердите проверку текста.')
     q.draft.reviewer=actor
    }
    if(op==='withdraw')delete q.draft.reviewer
    q.draft.stage=step[1]
    q.live=op==='publish'
    if(q.live)result='Ответ доступен для предпросмотра в демо. На сайте ничего не изменилось.'
   }
   q.decisions.push({actor,stage:q.draft.stage,time:Date.now()})
  }
  q.seen=op!=='unread'
  q.activity=Date.now()
  q.rev++
  path+='?open='+q.id+'#q-'+q.id
 }else if(url.endsWith('/visit/schedule')){
  const error=changeVisit(v,op)
  if(error)return message(error)
  result='Расписание обновлено в демо. На сайте ничего не изменилось.'
  kind='content'
 }else if(url.endsWith('/giving/report')){
  const amounts=[v.target,v.raised,v.spent].filter(Boolean)
  if(amounts.some(n=>!/^\d{1,12}$/.test(n)))return message('Укажите суммы в целых рублях.')
  if(amounts.length&&!v.date)return message('Укажите дату сверки.')
  Object.assign(db.reports[v.goal],v)
  kind='content'
 }else if(['merch','events','build'].includes(section)){
  const eventConfirmed=v.eventConfirmed==='yes',venue=v.venue?.trim()||'',address=v.address?.trim()||''
  if(eventConfirmed&&(!v.date||!venue||!address))return message('Укажите точную дату, площадку и адрес мероприятия.')
  if(!v.title.trim())return message('Укажите название.')
  if(form.dataset.saving)return
  form.dataset.saving='1'
  let fields
  try{
   fields=await demoPictures(section,edit,v,fd.getAll('photo').filter(file=>file.size>0))
  }catch(err){
   if(form.isConnected)message(err.message)
   return
  }finally{delete form.dataset.saving}
  if(!form.isConnected)return
  const item={...edit,id:edit?.id||String(Date.now()),section,...fields,title:v.title.trim(),eventConfirmed,venue,address,rev:(edit?.rev||1)+1,body:v.body,position:Number(v.position),price:v.price,date:v.date,status:v.status,published:op==='publish'}
  pendingRows=db.rows.filter(r=>r.id!==item.id).concat(item);kind='content'
 }else if(section==='users'){
  const email=v.email.trim().toLowerCase(),selected=fd.getAll('rights'),permissions=[]
  if(!validEmail(email))return message('Проверьте адрес почты.')
  if(op==='remove'){
   for(const event of Object.keys(db.routes))db.routes[event]=db.routes[event].filter(address=>address!==email)
  }else if(v.role==='staff'){
   for(const [name,actions] of Object.entries(db.grants)){
    const extra=Object.keys(actions).filter(k=>selected.includes(k))
    if(selected.includes(name)||extra.length)permissions.push(name,...extra)
   }
   if(!permissions.length)return message('Выберите хотя бы один раздел или действие сотрудника.')
  }
  db.users=db.users.filter(u=>u.email!==email)
  if(op!=='remove')db.users.push({email,permissions,role:v.role})
  db.users.sort((a,b)=>a.email.localeCompare(b.email))
  db.alerts.choices=[{owner:true,email:'Администратор'},...db.users.filter(u=>u.role==='admin'||u.permissions.includes('replyQuestions')).map(u=>({email:u.email}))]
  for(const b of db.alerts.bindings)if(b.email===email)b.valid=false
  if(db.alerts.pendingPair?.email===email)delete db.alerts.pendingPair
  kind='team'
 }else if(url.endsWith('/priest-alerts')){
  const a=db.alerts;path='routes#max';kind='team'
  if(op==='retry'){
   Object.assign(a,{failed:0,mailErrors:0,maxErrors:0})
   result='Повтор проверен в демо. Уведомления не отправлялись.'
  }
  if(op==='demoReply'){
   const q=db.mail.find(q=>q.id===12),body=v.text?.trim()
   const valid=a.connected&&a.bindings.some(b=>b.id===form.dataset.binding&&b.valid&&b.kinds.includes('question'))
   if(!valid||!q||String(q.rev)!==form.dataset.rev||!(Number(form.dataset.until)>Date.now()))return message('Откройте учебный пример заново.')
   if(!body||body.length>3600)return message('Нужен ответ до 3600 знаков.')
   q.activity=Date.now()
   q.replies.push({actor:'Священник · MAX · демо',state:'sent',time:q.activity,body})
   q.rev++
   q.seen=true
   q.status='Отвечено'
   path='questions?open='+q.id+'#q-'+q.id
   result='Ответ добавлен в учебную переписку. Письмо не отправлялось.'
  }
  const kinds=['question','letter'].filter(k=>v[k])
  if(['edit','pair'].includes(op)&&!kinds.length)return message('Выберите хотя бы одно событие.')
  if(op==='disconnect'){a.connected=false;a.bindings=[];delete a.pendingPair}
  if(op==='connect'){a.connected=true;a.name='КиМ · учебный бот'}
  if(op==='pair'){
   if(a.bindings.some(b=>b.email===v.email))return message('Сначала отключите прежнюю привязку.')
   a.pendingPair={email:v.email,kinds,code:'DEMO-'+String(Date.now()).slice(-6),until:Date.now()+600000}
   result='Учебный код создан. Подтвердите привязку в этой вкладке.'
  }
  if(op==='cancelPair')delete a.pendingPair
  if(op==='link'){
   const entry=a.pendingPair
   if(!entry||entry.until<=Date.now()||!a.choices.some(c=>c.email===entry.email))return message('Создайте новый учебный код.')
   a.bindings.push({id:String(Date.now()),email:entry.email,valid:true,kinds:entry.kinds})
   delete a.pendingPair
   result='Получатель добавлен только в демо.'
  }
  if(op==='remove')a.bindings=a.bindings.filter(b=>b.id!==v.id)
  if(op==='edit')a.bindings.find(b=>b.id===v.id).kinds=kinds
 }else if(section==='routes'){
  const routes={}
  for(const k in db.events){
   const raw=v[k]||''
   routes[k]=[...new Set(raw.toLowerCase().split(/[,;\s]+/).filter(Boolean))]
   if(raw.length>2048||routes[k].length>10||!routes[k].every(validEmail))return message('Проверьте получателей. До десяти адресов на событие.')
  }
  db.routes=routes;kind='team'
 }else if(section==='mailbox'){
  if(url==='/admin/mail-test'){
   if(op==='send'&&(!validEmail(v.to)||v.to.toLowerCase()===db.connections.find(c=>c.kind==='smtp').from.toLowerCase()))return message('Укажите второй адрес почты.')
   db.probe=op==='send'?{state:'waiting',to:v.to,started:Date.now(),accepted:Date.now(),deadline:Date.now()+1800000}:op==='check'?{...db.probe,state:'received',received:Date.now()}:null
  }
  const c=db.connections.find(c=>url.endsWith('/'+c.kind))
  if(c){
   if(op==='reset'){
    const original=structuredClone(sample.connections.find(row=>row.kind===c.kind))
    db.connections[db.connections.indexOf(c)]=original
   }else{
    const host=v.host.trim().toLowerCase(),user=v.user.trim(),port=Number(v.port)
    const field=c.kind==='smtp'?'from':'folder',value=v[field].trim()
    if(!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)||!c.ports.includes(port)||!user||!value||(field==='from'&&!validEmail(value)))return message('Проверьте адрес сервера, порт и поля ящика.')
    if(op==='test')return message('Формат полей проверен. Соединения с сервером и сохранения не было.')
    Object.assign(c,{user,host,port,[field]:value,managed:true,connected:true,checked:Date.now(),version:c.version+1})
   }
   db.probe=null;path+='#'+c.kind
  }
  result='Учебная проверка. Подключения к почтовому серверу не было.'
 }else if(section==='metrics'){
  const ya=v.ya.trim(),ga=v.ga.trim().toUpperCase(),active=!!v.active
  if(ya&&!/^[1-9]\d{3,11}$/.test(ya))return message('Нужен числовой номер счётчика.')
  if(ga&&!/^G-[A-Z0-9]{5,20}$/.test(ga))return message('Нужен идентификатор G-…')
  if(active&&!ya&&!ga)return message('Добавьте хотя бы один счётчик.')
  db.metrics={ya,ga,active}
  result='Настройки сохранены в демо. Счётчики не подключались.'
 }else if(section==='contacts'){
  if(op==='preview'||op==='resume'){
   const source=op==='preview'?v:db.issues.find(i=>i.id===v.issue)
   const {topic}=source,subject=source.subject.trim(),body=source.body.trim()
   if(!subject||!body)return message('Заполните тему и текст письма.')
   const issue=db.issues.find(i=>i.topic===topic&&(topic==='opening'||i.subject===subject&&i.body===body))
   if(issue&&(issue.subject!==subject||issue.body!==body))return message('Извещение уже подготовлено. Проверьте журнал отправок.')
   const ids=db.contacts.filter(c=>c.topic===topic&&!issue?.ids.includes(c.id)).slice(0,25).map(c=>c.id)
   db.preview={topic,subject,body,issue:issue?.id,ids,nonce:String(Date.now()),until:Date.now()+900000}
   result=ids.length?'Проверьте письмо и число получателей.':'Новых получателей для этого выпуска нет.'
  }else if(op==='cancel'){db.preview=null;result='Предпросмотр закрыт.'}
  else if(op==='send'){
   const preview=db.preview
   if(!preview||preview.nonce!==v.nonce||preview.until<Date.now()||!v.confirm||preview.topic==='opening'&&!v.room)return message('Повторите предпросмотр и подтвердите отправку.')
   const {topic,subject,body,ids}=preview
   let issue=db.issues.find(i=>i.id===preview.issue)
   if(!issue){
    issue={topic,subject,body,ids:[],id:preview.nonce,created:Date.now()}
    db.issues.unshift(issue)
   }
   issue.ids.push(...ids)
   issue.accepted=issue.attempted=issue.ids.length
   if(topic==='opening')db.contacts=db.contacts.filter(c=>!ids.includes(c.id))
   db.preview=null;kind='bulletin';result='Учебный выпуск добавлен в историю. Письма не отправлялись.'
  }else{
   db.contacts=db.contacts.filter(c=>c.id!==v.id)
   if(db.preview)db.preview.ids=db.preview.ids.filter(id=>id!==v.id)
   kind='unsubscribe'
  }
 }else if(section==='notes'){
  path=notesPath(service)
  if(v.kind){
   const fields={enabled:v.enabled==='yes'}
   for(const name of ['place','term','to','owner'])fields[name]=v[name].trim()
   const address=email=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
   if(fields.enabled&&(!fields.place||!fields.term||!address(fields.to)||!address(fields.owner)))return message('Укажите место, срок, адрес доставки и почту ответственного.')
   Object.assign(db.delivery[v.kind],fields)
  }else{
   db.notes.find(n=>n.id===v.id).state='sent'
   result='В демо записка отмечена как отправленная. Письмо не отправлялось.'
  }
  kind='note'
 }else if(section==='bank'){
  const payments=db.payments
  result='Проверка в демо. Запрос в Т-Банк не отправлялся.'
  if(url.startsWith('/admin/giving/')){
   if(!payments.ready)return message('Сначала подключите учебный терминал DEMO123.')
   let row=payments.rows.find(r=>r.id===v.id)
   if(url.endsWith('/init')){
    const payment=String(Date.now())
    row={id:'DEMO-'+payment,payment,goal:v.goal,amount:Number(v.amount)*100,state:'CONFIRMED',issue:''}
    payments.rows.unshift(row)
   }
   if(url.endsWith('/cancel')){
    if(v.confirm!=='yes')return message('Подтвердите возврат или отмену.')
    row.state='REFUNDED'
   }
   path+='?payment='+row.payment
   result='Учебный платёж '+row.payment+' · '+row.state
   payments.totals=Object.keys(db.goals).map(goal=>({goal,total:payments.rows.filter(x=>x.goal===goal&&x.state==='CONFIRMED').reduce((n,x)=>n+x.amount,0)}))
  }else if(op==='check'){
   const row=payments.rows.find(r=>r.payment===v.payment.trim())
   return message(row?'Статус платежа в демо · '+row.state:'Такого платежа в демо нет.')
  }else if(op==='clear'){
   db.bank={mode:'test',terminal:'',configured:false};payments.ready=false
  }else{
   const terminal=v.terminal.trim()
   if(v.mode!=='test'||!/^(?:DEMO\d+|\d+DEMO)$/i.test(terminal)||terminal.length>64)return message('Используйте учебный ключ, например DEMO123.')
   db.bank={mode:'test',terminal,configured:true};payments.ready=true
  }
 }else if(section==='backups'){db.backups.unshift(backup(Date.now()));kind='backup'}
 else if(section==='articles/series'){
  const saved=db.series.find(d=>d.id===v.id)
  if(!saved||String(saved.rev)!==v.rev)return message('Обновите карточку выпуска.')
  const card={...saved},stamp=Date.now()
  const resetChecks=()=>Object.assign(card,{checked:false,checkedAt:'',checkedBy:'',reviewer:'',audio:'',image:false})
  const check=()=>Object.assign(card,{checked:true,checkedBy:seriesActor,checkedAt:today})
  const revise=source=>{
   const {version,body,date,readers,editor,editedAt}=card
   card.history=[{version,body,date,readers,editor,editedAt},...card.history]
   resetChecks()
   Object.assign(card,{date:source.date,body:source.body,version:version+1,readers:[],editor:seriesActor,editedAt:stamp})
  }
  if(op==='read'){
   if(!card.body.trim())return message('В выпуске пока нет текста.')
   result='Отметка сохранена. Согласование не изменилось.'
  }else if(op==='restore'){
   const old=card.history.find(item=>String(item.version)===v.version)
   if(!old||v.confirm!=='yes')return message('Подтвердите восстановление версии.')
   revise(old)
   result='Версия восстановлена в новом черновике. Публикация не изменилась.'
  }else if(op==='save'||op==='approvePublish'){
   if(!form.elements.date.reportValidity()||typeof v.body!=='string'||v.body.length>30000)return message('Проверьте дату и длину текста.')
   if(card.date!==v.date||card.body!==v.body)revise(v)
   else if(op==='save')return message('Правок нет.')
   if(op==='approvePublish'){check();card.reviewer=seriesActor}
  }else if(op==='check'&&card.body.trim()&&!card.checked)check()
  else if(op==='approve'&&card.checked&&!card.reviewer)card.reviewer=seriesActor
  else if(op==='return'&&card.checked)resetChecks()
  else if(op==='audio'&&card.minutes&&card.reviewer&&typeof v.audio==='string'&&v.audio.length<=200)card.audio=v.audio.trim()
  else if(op==='image'&&card.id==='L02')card.image=!card.image
  else if(op==='withdraw'&&card.online!=null&&v.confirm==='yes')Object.assign(card,{online:null,onlineVersion:null,releasedOn:null,releasedBody:null})
  else if(op!=='publish')return message('Проверьте действие в карточке.')
  if(['read','approve','approvePublish'].includes(op)&&!card.readers.some(reader=>reader.actor===seriesActor)){
   card.readers=[...card.readers,{actor:seriesActor,stamp}]
  }
  seriesStatus(card)
  if(op==='publish'||op==='approvePublish'){
   if(!card.textReady||v.confirm!=='yes'||card.date>today||seriesPublished(card))return message('Проверьте текст, согласование и дату. Публикация доступна с плановой даты по Москве.')
   Object.assign(card,{online:card.rev+1,onlineVersion:card.version,releasedOn:card.date,releasedBody:card.body})
   result='Выпуск опубликован в демо. На сайте ничего не изменилось.'
  }
  if(op!=='read')card.rev++
  Object.assign(saved,card)
  const filters=new URLSearchParams({id:card.id})
  for(const name of ['s','f','find','sort'])if(params[name]&&params[name].length<=120)filters.set(name,params[name])
  kind='content';path+='?'+filters
 }else if(section==='visibility'){
  const filters=new URLSearchParams(params)
  if(url.endsWith('/webmasters')){
   if(!['yandex','google'].includes(v.provider)||!['on','off','sync'].includes(op))return message('Выберите источник и действие.')
   const web=db.overrides.web??={}
   const state=web[v.provider]??={}
   if(op==='off')state.active=false
   else{
    if(op==='on'?v.accept!=='yes':!state.active)return message('Подтвердите учебную загрузку.')
    demoReports.sync(v.provider,state)
   }
   result=op==='off'?'Загрузка остановлена. Учебные данные сохранены.':'Обновили пример отчёта. Внешних запросов не было.'
   filters.set('web','1')
   path+='?'+filters+'#web'
  }else if(url.endsWith('/ai')){
   if(v.op!=='review')return message('В демо внешние проверки отключены.')
   const {start,end,previous}=demoReports.view(db.report,reportSamples,db.overrides,db.months,params,today)
   const ai=demoAI(start,end,previous,today,v.aiMonth,db.ratings)
   const row=ai.reports.flatMap(r=>r.details).find(d=>String(d.id)===v.id)
   if(!row?.reviewable||row.fact!==v.previous||!Object.hasOwn(ai.facts,v.fact))return message('Обновите отчёт и проверьте оценку.')
   db.ratings[v.id]=v.fact
   result='Оценка сохранена в демо.'
   filters.set('aiMonth',ai.month)
   path+='?'+filters+'#ai'
  }else if(url.endsWith('/month')){
   let totals
   try{totals=demoReports.saveMonth(v,db.report.monthly.labels)}catch(err){return message(err.message)}
   const saved=db.months[v.month]??={}
   saved[v.scope]=totals
   filters.set('month',v.month)
   path+='?'+filters+'#month'
  }else{
   const formats=url.endsWith('/formats')
   let rows
   try{rows=demoReports.parse(v.raw,today,formats)}catch(err){return message(err.message)}
   if(!formats&&op==='preview')return draw({rows,raw:v.raw})
   if(formats?v.verified!=='yes':op!=='import'||!form.querySelector('textarea[readonly]'))return message('Сначала проверьте сводку.')
   const values=formats?db.overrides.formats:db.overrides.search
   for(const row of rows)values[demoReports.key(row)]=row
   result='Сохранено строк в этой вкладке — '+rows.length+'.'
   if(formats)filters.set('formats','1')
   path+=(filters.size?'?'+filters:'')+(formats?'#formats':'')
  }
 }else if(section==='articles'){
  const id=changeArticle(v,op)
  if(!id)return
  if(op==='approvePublish')result='Статья согласована в демо. На рабочем сайте ничего не изменилось.'
  kind='content'
  path+='?'+new URLSearchParams({...params,id,version:''})
 }else return message('Это действие недоступно в демонстрационной панели.')
 const activity=[{kind,stamp:Date.now(),actor:'Администратор',status:'Только демо'},...db.activity.slice(0,199)]
 const next={...db,rows:pendingRows||db.rows,activity}
 try{sessionStorage.setItem(key,JSON.stringify(next))}catch(error){
  if(pendingRows&&error.name==='QuotaExceededError')return message('В браузере не хватает места. Изменения не сохранены. Попробуйте выбрать меньше снимков.')
  result='Хранилище браузера недоступно. Изменения сохранятся до обновления страницы.'
 }
 db=next
 notice=result;navigate(path)
 }catch(err){console.error(err);message('Проверьте данные. Действие не выполнено.')}
})
window.addEventListener('hashchange',event=>{
 // Following an in-page link must not discard checked sheets or unfinished edits.
 const [,path,anchor]=event.newURL.split('#')
 if(!notice&&section==='notes'&&anchor&&event.oldURL.split('#')[1]===path)return showAnchor(anchor)
 draw()
})
draw()
