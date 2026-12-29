'use strict'
const key='kim.demo.v64',now=Date.now(),date=n=>new Date(now+n*86400000).toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'}),today=date(0)
const rites={once:'Литургия',forty:'Сорокоуст',prayer:'Молебен',memorial:'Панихида'}
function backup(time){return {name:String(time),time:new Date(time).toLocaleString('ru-RU'),size:49152,health:'Исправна · пример'}}
function seed(){
 const names=['Мария','Иван','София','Павел','Анна','Ольга','Вера','Алексей','Николай','Татьяна','Сергей','Елена']
 const questions=['Как подготовить ребёнка к первой исповеди?','Можно ли прийти на службу с коляской?','Когда можно поговорить со священником?','Как подать записку о здравии родных?','Какие молитвы почитать перед дорогой?','С чего начать чтение Евангелия дома?','Можно ли крестить двух детей в один день?','Как добраться до поклонного креста?','Что взять с собой на крещение?','Будет ли молебен в воскресенье?','Как помочь на стройке храма?','Когда начинается вечерняя служба?']
 const topics=['Дети','Богослужение','Другое','Записки','Молитва','Евангелие','Крещение','Дорога','Крещение','Богослужение','Строительство','Богослужение']
 const mail=questions.map((question,i)=>{
  const t=now-60000*(3+i*i*10)
  const replies=i===1?[{state:'sent',actor:'Священник',body:'Да, конечно. Если понадобится помощь у входа, скажите об этом дежурному.',time:t-600000},{state:'incoming',actor:names[i],body:'Спасибо! Подскажите, где оставить коляску?',time:t}]:[]
  return {id:i+1,name:names[i],email:'guest'+i+'@example.test',question,topic:topics[i],created:t-900000,activity:t,replies,seen:i>=5,status:i>=5&&i<8?'В работе':'',visibility:i%3?'private':'public',decisions:[],rev:1}
 })
 const notes=['Марии Сергия Иоанна Елены Павла Анны Ольги','Александра Николая Софии Татианы Андрея Ирины Евгения','Веры Надежды Любови Илии Петра Димитрия','Михаила Феодора Виктора Наталии Константина Алексия','Василия Галины Георгия Александры','Лидии Валентина Бориса Анастасии','Владимира Екатерины','Аркадия Раисы'].map((s,i)=>{
  const kind=[4,5,7].includes(i)?'repose':'health',history=i===0?[date(-3),date(-2),date(-1)]:[]
  return {id:'DEMO-00'+(i+1),kind,title:sample.delivery[kind].title,created:now-(i?i*600000:345600000),state:i===7?'failed':'sent',body:s.split(' ').join('\n'),lines:s.split(' '),received:i?date(-1):date(-4),rite:i>=6?'':i===0||i===4?'forty':'once',start:i?today:date(-3),days:history,prints:[]}
 })
 const docs=['Как впервые прийти на службу','О чём пишут в записке','Домашнее чтение Евангелия'].map((title,i)=>({id:'0'+(i+1),title,answer:['Можно начать с короткого посещения.','В записке указывают имена тех, о ком просят помолиться.','Начните с небольшого отрывка.'][i],body:['Если вы впервые пришли в храм и не знаете, куда встать, спросите дежурного у входа.','Имена живых и усопших пишут отдельно. Если не знаете, как записать имя, уточните в храме.','Прочитайте несколько строк. Если какой-то стих вызвал вопрос, запишите его и спросите священника.'][i],author:'Редактор',stage:['draft','editing','review'][i],type:'Заметка',path:'Демо',rev:1,issues:['Проверка'],seo:title}))
 const data=structuredClone(sample)
 data.reports.build={period:'Подготовка площадки',needs:'Временное ограждение и освещение',target:500000,raised:320000,spent:85000,date:date(-1),report:'Оплатили доставку и установку ограждения.'}
 data.reports.parish={period:today.slice(0,7),needs:'Отопление и электричество',target:90000,raised:67000,spent:42000,date:date(-2),report:'Оплатили отопление за прошлый месяц.'}
 Object.assign(data.alerts,{connected:true,name:'КиМ · учебный бот',bindings:[{id:'demo',email:'priest@example.test',valid:true,kinds:['question','letter']}]})
 data.alerts.choices.push({email:'priest@example.test'})
 data.report.formats.summary=data.series.flatMap(({id},i)=>[28,90].map(period=>({kind:id[0],measure:'opens',period,current:{n:period*(9-i),days:period},before:{n:period*(8-i),days:period}})))
 data.report.monthly.month=today.slice(0,7)
 data.report.monthly.scopes.forEach(({v},i)=>Object.assign(v,{visitors:400-40*i,returning:100-10*i,target:60,indexed:0,noteStart:50,noteDone:40,routes:32,contacts:12,opens:350,audio:89,downloads:41,subscriptions:8}))
 return {...data,mail,notes,docs,users:[{email:'editor@example.test',role:'staff',permissions:['articles','editArticles','events','log']},{email:'priest@example.test',role:'staff',permissions:['notes','worship','questions','replyQuestions']}],
 routes:{question:['priest@example.test'],note:['priest@example.test']},contacts:['news','family','opening','news'].map((topic,i)=>({topic,email:'reader'+i+'@example.test',id:String(i),source:'index',requested:now-86400000,confirmed:now-80000000})),
 activity:['access','note','backup'].map((kind,i)=>({kind,actor:'Администратор',stamp:now-i*3600000,status:'Демо'})),backups:[backup(now-900000),backup(now-4500000)],
 bank:{mode:'test',terminal:'DEMO-123',configured:true},metrics:{ya:'',ga:'',active:false},fund:{},payments:{key:'demo',ready:true,totals:[{goal:'build',total:250000}],rows:[{goal:'build',id:'DEMO-1',payment:'10001',amount:250000,state:'CONFIRMED',issue:'Учебный платёж'}]},
 visits:[{day:date(3),time:'10:00',id:'1'}],issues:[],preview:null,legacy:0,series:sample.series.map((s,i)=>({...s,date:date(i*3)}))}
}
let db,section,edit,service,params,controller,notice='',search=''
try{db=JSON.parse(sessionStorage.getItem(key))}catch{}
db??=seed()
function sheets(day){
 const groups=[],inbox=[],assigned=[]
 for(const n of db.notes){
  n.confirmed=n.days.length
  if(!n.rite){if((!params.from||n.received>=params.from)&&(!params.to||n.received<=params.to))inbox.push(n);continue}
  const limit=n.rite==='forty'?40:1,done=n.days.includes(day),closed=n.days.length>=limit
  assigned.push({...n,limit,closed,total:n.days.length,history:n.days.join(','),hasPrint:n.prints.length})
  if(!done&&(closed||n.start>day||limit===1&&day!==n.start))continue
  const key=n.kind+n.rite+done
  let g=groups.find(g=>g.key===key)
  if(!g){g={key,title:n.title,kind:n.kind,rite:n.rite,done,items:[],names:[],printed:true};groups.push(g)}
  g.items.push(n);g.names.push(...n.lines);g.printed&&=n.prints.includes(day)
 }
 return {groups,inbox,assigned,rites,day,now:today,from:params.from||'',to:params.to||''}
}
function editor(){
 const {id,q='',status=''}=params,docs=db.docs
 const doc=docs.find(a=>a.id===id),current=doc?{doc,stage:doc.stage,rev:doc.rev,actor:'Редактор',stamp:now}:null
 const rows=docs.filter(d=>(!status||status===d.stage)&&(d.title+d.body).toLowerCase().includes(q.toLowerCase()))
 const node=document.createElement('p');node.textContent=doc?.body||''
 return {rows,doc,stages:sample.stages,count:docs.length,current,shown:current,versions:[current],q,status,library:{demand:[],batches:[{start:1,end:10,ready:0,items:docs}]},missing:[],reserve:{days:14,notes:2,first:date(14),next:date(2)},fortnight:Array.from({length:14},(_,i)=>({day:date(i)})),firstReading:today,lastReading:date(13),seasonal:[],bodyLimit:()=>30000,batch:()=>'first',topicsFor:()=>[],suggestion:null,online:null,scheduled:null,books:[],chapters:[],cycles:[],next:null,html:node.outerHTML}
}
function render(name,data){
 return templates[name](data,undefined,(part,extra)=>render(part,{...data,...extra}))
}
function draw(){
 controller?.abort();controller=new AbortController()
 const raw=location.hash.slice(1)||'today', [path,anchor]=raw.split('#'),[k,qs]=path.split('?')
 params=Object.fromEntries(new URLSearchParams(qs))
 section=Object.hasOwn(db.names,k)||['today','notes/worship','articles/series'].includes(k)?k:'today'
 const view=({'today':'today','notes/worship':'worship','articles/series':'series'})[section]||'panel'
 service=sheets(/^\d{4}-\d\d-\d\d$/.test(params.day)?params.day:today)
 const items=db.rows.filter(r=>r.section===section).sort((a,b)=>a.position-b.position)
 edit=items.find(r=>r.id===params.edit)
 const filter=params.filter||'',unread=params.unread==='1'
 const mail=db.mail.slice().sort((a,b)=>b.activity-a.activity)
 const rows=mail.map(q=>{const r=q.replies.at(-1),letter=r?.state==='incoming';return {...q,letter,subject:letter?r.body:q.question}}).filter(q=>(filter!=='new'||!q.seen)&&(filter!=='work'||q.status==='В работе')&&(q.subject+q.question+q.topic).toLowerCase().includes(search.toLowerCase()))
 const links=db.connections.map(c=>({title:c.kind==='smtp'?'Исходящая почта':'Входящая почта',url:'/admin/mailbox#'+c.kind,ok:c.connected}))
 links.push({title:'MAX',url:'/admin/routes#max',ok:db.alerts.connected&&db.alerts.bindings.length,warning:db.alerts.connected?'Выбрать получателя':'Настроить'})
 if(section==='visibility'){
  const days=['7','28','90'].includes(params.period)?+params.period:28
  const end=Date.parse(params.end)||Date.parse(today)
  const relative=n=>new Date(end-n*86400000).toISOString().slice(0,10)
  const month=db.report.monthly
  month.month=params.month||today.slice(0,7)
  db.months??={[today.slice(0,7)]:month.scopes.map(r=>r.v)}
  const values=db.months[month.month]??=month.scopes.map(()=>({}))
  month.scopes.forEach((row,i)=>{
   const v=row.v=values[i]
   const ratio=(n,d)=>+d&&n!==''&&n!=null?Math.round(100*n/d)+' %':'нет данных'
   Object.assign(row,{returns:ratio(v.returning,v.visitors),coverage:ratio(v.indexed,v.target),notes:ratio(v.noteDone,v.noteStart)})
  })
  Object.assign(db.report,{end:relative(0),start:relative(days-1),previous:relative(2*days-1),period:String(days)})
 }
 const model={...db,primary:true,ownerView:true,account:'Отец Кирилл · демо',printAllowed:true,section,items,edit,form:!!edit||params.edit==='new',enabled:true,ready:true,can:()=>true,write:true,stale:false,csrf:'',notice:'',probe:{ready:db.connections.every(c=>c.connected),...db.probe},mailNotice:null,testNotice:null,
 unreadCount:mail.filter(q=>!q.seen).length,questions:{...db.questions,open:Number(params.open),rows:mail.filter(q=>!unread||!q.seen),unread,more:false},
 report:{...db.report,showMonth:!!params.month,showFormats:!!params.formats},editor:editor()}
 if(view==='today')Object.assign(model,{day:service.day,now:today,links,counts:['health','repose'].map(kind=>service.groups.filter(g=>g.kind===kind&&!g.done).reduce((s,g)=>s+g.names.length,0)),inbox:{filter,search,rows,total:rows.length,page:0,work:mail.filter(q=>q.status==='В работе').length}})
 if(view==='worship')Object.assign(model,service)
 if(view==='series')Object.assign(model,{rows:db.series,card:db.series.find(r=>r.id===params.id),published:r=>!!r.live,q:params,feedback:db.series.map(({id},i)=>({kind:id[0],answer:['useful','continue','difficult'][i%3],n28:12-i,n90:36-i*2}))})
 const html=render(view,model).replaceAll('src="/assets/','src="../assets/').replaceAll('src="/data:image/','src="data:image/')
 const parsed=new DOMParser().parseFromString(html,'text/html')
 document.title='Демо · '+parsed.title
 document.querySelector('#theme').href=({series:'series',today:'home'})[view] ? view.replace('today','home')+'.css?v=63':'panel.css?v=63'
 document.body.className=parsed.body.className
 document.body.replaceChildren(...parsed.body.childNodes)
 for(const a of document.links){
  let h=a.getAttribute('href')
  if(h.startsWith('/admin/articles/pilot/'))h='/admin/articles?id='+h.split('/').pop()
  if(h.startsWith('/admin/articles/series/preview/')||h.startsWith('/materials/?edition=')){
   const r=db.series.find(r=>h.endsWith(r.id))
   if(r){a.href='#articles/series?id='+r.id;a.onclick=event=>{event.preventDefault();previewText(r.title,r.body)};continue}
  }
  if(h.startsWith('/admin/contacts.csv')){a.dataset.export=h.split('=').pop();a.href='#contacts';continue}
  if(h.startsWith('/admin/'))a.href='#'+h.slice(7)
  else if(h.startsWith('?'))a.href='#'+section+h
  else if(h.startsWith('#'))a.href='#'+path+h
  else if(h.startsWith('/'))a.href='..'+h
 }
 for(const input of document.querySelectorAll('input[type=password]')){input.disabled=true;input.placeholder='В демо пароль или токен не нужен'}
 document.querySelector('main').insertAdjacentHTML('afterbegin','<div class="demo-bar"><span><b>Демо</b> · Только вымышленные данные. Отправка и платежи отключены.</span><button type="button" data-reset>Сбросить</button></div>')
 bind(controller.signal)
 scrollTo(0,0)
 if(anchor)requestAnimationFrame(()=>{const el=document.getElementById(anchor);if(el?.tagName==='DETAILS')el.open=true;el?.scrollIntoView()})
 if(notice){message(notice);notice=''}
}
async function imageData(file){
 if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>8388608)throw Error('Выберите JPEG, PNG или WebP до 8 МБ.')
 const bitmap=await createImageBitmap(file)
 const ratio=Math.min(1,1100/Math.max(bitmap.width,bitmap.height))
 const c=document.createElement('canvas')
 c.width=Math.max(1,bitmap.width*ratio);c.height=Math.max(1,bitmap.height*ratio)
 c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height)
 bitmap.close()
 return c.toDataURL('image/webp',.82)
}
function bind(signal){
 const rail=document.querySelector('#rail'),toggles=document.querySelectorAll('.toggle')
 function toggle(on){rail.classList.toggle('visible',on);toggles.forEach(t=>t.setAttribute('aria-expanded',String(on)))}
 toggles.forEach(t=>t.onclick=()=>toggle(!rail.classList.contains('visible')))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)},{signal})
 const day=document.querySelector('#service-day')
 if(day){if(day.showPicker)day.form.classList.add('localized');day.onchange=()=>day.form.requestSubmit()}
 for(const all of document.querySelectorAll('.all'))all.onchange=()=>all.closest('fieldset').querySelectorAll('[name=id]:enabled').forEach(el=>el.checked=all.checked)
 const print=document.querySelector('#print')
 if(print){
  const size=document.querySelector('#size'),paper=document.querySelector('#paper'),dateInput=document.querySelector('[name=day][type=date]')
  const refresh=()=>{
   document.body.style.setProperty('--names',size.value+'pt')
   document.body.classList.toggle('compact',paper.value==='A5'||Number(size.value)>20)
   for(const el of document.querySelectorAll('.pick'))el.closest('.sheet').classList.toggle('omit',!el.checked)
   const changed=dateInput.value!==service.day
   document.querySelector('#dateHint').hidden=!changed
   document.querySelectorAll('main form[method=post] button').forEach(el=>el.disabled=changed)
   print.disabled=changed||!document.querySelector('.pick:checked')
  }
  document.addEventListener('change',refresh,{signal});refresh()
  print.onclick=()=>{
   const sheet=document.styleSheets[2],i=sheet.insertRule('@page { size:'+paper.value+';margin:14mm }',0)
   window.print();sheet.deleteRule(i)
  }
 }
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
 try{sessionStorage.removeItem(key)}catch{}
 db=seed();search='';navigate('today')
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
 if(a.href===location.href){e.preventDefault();draw()}
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const form=e.target,url=e.submitter?.getAttribute('formaction')||form.getAttribute('action')||'',fd=new FormData(form),v=Object.fromEntries(fd),op=e.submitter?.value||v.op
 if(url==='/admin/exit')return reset()
 if(form.method==='get'){
  if(section==='today')search=''
  return navigate(section+'?'+new URLSearchParams(fd))
 }
 if(section==='today'){search=v.term||'';return draw()}
 let path=section,kind='settings',result='Изменения видны только в этой вкладке.'
 try{
 if(section==='notes/worship'){
  path+='?day='+service.day
  if(v.day!==service.day)return message('Сначала нажмите «Показать».')
  if(op==='assign'){
   const ids=fd.getAll('id')
   if(!ids.length)return message('Выберите записки.')
   const picked=service.inbox.filter(n=>ids.includes(n.id))
   if(picked.some(n=>v.rite==='memorial'&&n.kind==='health'||v.rite==='prayer'&&n.kind==='repose'))return message('Проверьте вид требы.')
   for(const n of picked)Object.assign(n,{rite:v.rite,start:v.day})
  }else if(op==='remove')db.notes.find(n=>n.id===v.id).rite=''
  else{
   const group=service.groups.find(g=>g.key===v.key)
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
  q.seen=op!=='unread';q.rev++
  if(op==='work')q.status='В работе'
  if(op==='reply'){
   q.replies.push({state:'sent',actor:'Священник · демо',body:v.body,time:Date.now()});q.status='Отвечено';q.activity=Date.now();result='Ответ добавлен в демо. Письмо не отправлялось.'
  }
  if(op==='draft')q.draft={stage:'draft',title:v.title,answer:v.answer,category:v.category}
  if(q.draft&&['submit','approve','revise','publish','withdraw'].includes(op)){
   q.draft.stage=({submit:'review',approve:'approved',revise:'draft',publish:'published',withdraw:'draft'})[op]
   q.live=op==='publish';q.decisions.push({actor:'Демо',stage:q.draft.stage,time:Date.now()})
  }
  path+='?open='+q.id+'#q-'+q.id
 }else if(url.endsWith('/visit/schedule')){
  db.visits=db.visits.filter(x=>x.day!==v.day||x.time!==v.time)
  if(op==='add')db.visits.push({day:v.day,time:v.time})
 }else if(url.endsWith('/giving/report'))Object.assign(db.reports[v.goal],v)
 else if(['merch','events','build'].includes(section)){
  const image=v.photo?.size?await imageData(v.photo):edit?.image||''
  const item={...edit,id:edit?.id||String(Date.now()),section,image,title:v.title,body:v.body,position:Number(v.position),price:v.price,date:v.date,status:v.status,alt:v.alt,published:op==='publish'}
  db.rows=db.rows.filter(r=>r.id!==item.id).concat(item);kind='content'
 }else if(section==='users'){
  const email=v.email.toLowerCase(),permissions=fd.getAll('rights')
  db.users=db.users.filter(u=>u.email!==email)
  if(op!=='remove')db.users.push({email,permissions,role:v.role})
  kind='team'
 }else if(url.endsWith('/priest-alerts')){
  const a=db.alerts;path='routes#max'
  if(op==='disconnect'){a.connected=false;a.bindings=[]}
  if(op==='connect'){a.connected=true;a.name='КиМ · учебный бот'}
  if(op==='pair'){a.bindings.push({id:String(Date.now()),email:v.email,valid:true,kinds:['question','letter'].filter(k=>v[k])});result='Получатель добавлен в демо без реальной привязки MAX.'}
  if(op==='remove')a.bindings=a.bindings.filter(b=>b.id!==v.id)
  if(op==='edit')a.bindings.find(b=>b.id===v.id).kinds=['question','letter'].filter(k=>v[k])
 }else if(section==='routes'){
  for(const k in db.events)db.routes[k]=(v[k]||'').split(/[,;\s]+/).filter(Boolean)
 }else if(section==='mailbox'){
  if(url==='/admin/mail-test'){
   db.probe=op==='send'?{state:'waiting',to:v.to,started:Date.now(),accepted:Date.now(),deadline:Date.now()+1800000}:op==='check'?{...db.probe,state:'received',received:Date.now()}:null
  }
  const c=db.connections.find(c=>url.endsWith('/'+c.kind))
  if(c&&op!=='test'){for(const k of ['user','host','from','folder','port'])if(v[k])c[k]=v[k];c.managed=op==='apply';c.connected=c.kind==='smtp'||op==='apply';path+='#'+c.kind}
  result='Учебная проверка. Подключения к почтовому серверу не было.'
 }else if(section==='metrics')db.metrics={ya:v.ya,ga:v.ga,active:!!v.active}
 else if(section==='contacts'){
  if(op==='preview')db.preview={...v,ids:db.contacts.filter(c=>c.topic===v.topic)}
  else if(op==='cancel'||op==='send'){db.preview=null;result='Предпросмотр закрыт. Писем не отправлено.'}
  else db.contacts=db.contacts.filter(c=>c.id!==v.id)
 }else if(section==='notes'){
  if(v.kind)Object.assign(db.delivery[v.kind],v,{enabled:!!v.enabled})
  else db.notes.find(n=>n.id===v.id).state='sent'
  kind='note'
 }else if(section==='bank'){
  if(url.endsWith('/giving/init')){
   db.payments.rows.unshift({id:'DEMO-'+Date.now(),goal:v.goal,amount:Number(v.amount)*100,state:'CONFIRMED',issue:''})
  }
  if(url.endsWith('/giving/cancel')&&v.confirm)db.payments.rows.find(r=>r.id===v.id).state='REFUNDED'
  db.payments.totals=Object.keys(db.goals).map(goal=>({goal,total:db.payments.rows.filter(x=>x.goal===goal&&x.state==='CONFIRMED').reduce((n,x)=>n+x.amount,0)}))
  if(v.terminal)db.bank={mode:'test',terminal:'DEMO-123',configured:true}
  if(op==='clear')db.bank.configured=false
  result='Проверка в демо. Запрос в Т-Банк не отправлялся.'
 }else if(section==='backups'){db.backups.unshift(backup(Date.now()));kind='backup'}
 else if(section==='articles/series'){
  const card=db.series.find(d=>d.id===params.id)
  if(op==='save')Object.assign(card,{date:v.date,body:v.body,checked:false,reviewer:'',rev:card.rev+1})
  if(op==='check')card.checked=true
  if(op==='approve')card.reviewer='Демо'
  if(op==='return'){card.checked=false;card.reviewer=''}
  card.textReady=!!card.reviewer
  if(op==='publish')card.live=true
  if(op==='withdraw')card.live=false
  card.todo=card.reviewer?[]:['согласование'];path+='?id='+card.id
 }else if(url.endsWith('/visibility/month')){
  const row=db.report.monthly.scopes.find(r=>r.scope===v.scope)
  for(const name in db.report.monthly.labels)row.v[name]=v[name]
  path+='?month='+v.month+'#month'
 }else if(url.endsWith('/visibility/formats')){
  for(const line of v.raw.trim().split('\n')){
   const [day,kind,measure,n]=line.split(';')
   if(!Object.hasOwn(db.report.formats.measures,measure)||!Number.isInteger(+n))return message('Проверьте формат сводки.')
   db.report.formats.summary.unshift({kind,measure,period:28,current:{n:+n,days:1}})
  }
  path+='?formats=1#formats'
 }else if(section==='articles'){
  const doc=db.docs.find(d=>d.id===v.id)
  if(!doc)return message('Импорт реальных текстов закрыт в демо.')
  if(op==='approve')doc.reviewer='Демо'
  if(op==='save')Object.assign(doc,{title:v.title,answer:v.answer,author:v.author,body:v.body,seo:v.seo,rev:doc.rev+1})
  doc.stage=({archive:'archive',edit:'editing',approve:'approved',submit:'review',return:'editing',save:'draft'})[op]||doc.stage
  path+='?id='+doc.id
 }else return message('Загрузка реальных отчётов отключена в демо.')
 db.activity.unshift({kind,stamp:Date.now(),actor:'Администратор',status:'Только демо'})
 db.activity.length=Math.min(100,db.activity.length)
 try{sessionStorage.setItem(key,JSON.stringify(db))}catch{result='Места в браузере недостаточно. Изменения до обновления страницы.'}
 notice=result;navigate(path)
 }catch(err){console.error(err);message('Проверьте данные. Действие не выполнено.')}
})
window.addEventListener('hashchange',draw)
draw()
