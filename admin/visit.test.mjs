import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {once} from 'node:events'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {load} from 'cheerio'
import express from 'express'
import ejs from 'ejs'
import {visitRoutes,visitRows,showVisit} from './visit.mjs'
import {revision} from './privacy.mjs'

const file=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const event={op:'add',day:'2098-01-02',time:'10:30',confirm:'yes'}
const item={section:'events',published:true,id:'walk',image:'/media/walk',rev:2,alt:'Дорога к кресту',title:'Дорога'}
const date=Date.parse('2097-12-30T00:00:00Z')
async function fixture(t,formsEnabled=true){
 t.mock.timers.enable({apis:['Date'],now:date})
 const app=express(),admin=express.Router(),sent=[],encrypted=[]
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 const origin='http://127.0.0.1:'+server.address().port
 app.set('views',import.meta.dirname)
 app.set('view engine','ejs')
 app.use('/admin',express.urlencoded({extended:false}),(req,res,next)=>{
  req.user={primary:req.get('x-role')==='owner',csrf:'csrf'}
  next()
 },admin)
 const state={rows:[]},mail={enabled:true,notify:async(to,subject,text)=>sent.push({to,subject,text})}
 const check=(ok,message)=>{if(!ok)throw new Error(message)}
 const job=visitRoutes(admin,()=>state,(_,v)=>Object.assign(state,v),check,{
  app,formsEnabled,list:()=>[item],file:':memory:',mail,origin,encrypt:x=>{encrypted.push(JSON.parse(x));return x},decrypt:x=>x,
  token:()=>randomBytes(32).toString('hex'),hash:v=>createHash('sha256').update(v).digest('hex')})
 app.use((err,req,res,next)=>res.status(400).send(err.message))
 t.after(()=>{job.close();server.close()})
 const call=(path,data,role='owner')=>fetch(origin+path,data?{
  method:'POST',headers:{origin,'x-role':role},body:new URLSearchParams(data),redirect:'manual'}:{})
 const save=(data,role)=>call('/admin/visit/schedule',{csrf:'csrf',...data},role)
 const render=(page='calendar',items=[item])=>{
  const $=load(file('../docs/'+page+'.html'))
  showVisit($,page,state.rows,items,mail.enabled&&formsEnabled)
  return $
 }
 return {state,mail,sent,save,call,render,job,encrypted}
}
test('Расписание · права, проверка маршрута и фото, месяцы, перенос, отмена и старая форма',async t=>{
 const {state,mail,save,render,call}=await fixture(t)
 assert.equal((await save(event,'editor')).status,403)
 assert.equal((await save({...event,csrf:'no'})).status,403)
 assert.equal((await save({...event,photo:'walk:1'})).status,400)
 assert.equal((await save({...event,latitude:'91',longitude:'20'})).status,400)
 assert.equal((await save({...event,latitude:'50'})).status,400)
 assert.equal((await save({...event,latitude:'50,001',longitude:'20',photo:'walk:2',approach:'<b>Пешком</b>',transport:'Остановка',parking:'Стоянка'})).status,303)
 assert.equal((await save({...event,day:'2098-02-01'})).status,303)
 const $=render(),first=state.rows[0]
 assert.equal($('.visit-list h3').length,2)
 assert.equal($('.visit-card img').attr('src'),item.image)
 assert.equal($('.visit-card b').length,0)
 assert.match($('.visit-list').text(),/Остановка.*Стоянка/)
 assert.match(render('contacts')('#route .visit-card a').attr('href'),/pt=20,50.001/)
 for(const modified of [{published:false},{rev:3}]){
  assert.equal(render('calendar',[{...item,...modified}])('.visit-card img').length,0)
 }
 assert.equal($('.visit-card input:checked').length,0)
 assert.equal($('.visit-card form a[href="/documents.html#privacy"][target=_blank][rel=noopener]').length,2)
 assert.equal($('.visit-card form').length,2)
 mail.enabled=false
 assert.equal(render()('.visit-card form').length,0)
 const panel=ejs.render(file('./visit.ejs'),{visits:visitRows(state.rows),items:[item],csrf:'csrf'})
 assert.equal(load(panel)('select').first().val(),'walk:2')
 const move={...event,op:'move',id:first.id,rev:1,time:'11:00'}
 assert.equal((await save(move)).status,303)
 assert.equal((await save(move)).status,400)
 assert.match(render()('.visit-card strong').text(),/перенесли.*10:30.*11:00/)
 const cancel={op:'remove',id:first.id,rev:2,cancel:'yes',note:'Сегодня не встречаемся.'}
 assert.equal((await save({...event,op:'remove',cancel:'yes',time:'11:00'})).status,400)
 assert.equal((await save({...cancel,cancel:'no'})).status,400)
 assert.equal((await save(cancel)).status,303)
 assert.match(render('contacts')('#route').text(),/Богослужение отменено.*Сегодня не встречаемся/)
 assert.equal(render()('.visit-card').first().find('form,a').length,0)
 assert.equal(render('index')('.vis-strip time').attr('datetime'),'2098-02-01T10:30:00+03:00')
 assert.match(await (await call('/visit/'+first.id+'.ics')).text(),/STATUS:CANCELLED/)
 assert.equal((await call('/visit/invalid.ics')).status,404)
})
test('Расписание · ICS в UTC, стабильный UID, перенос строки в UTF-8, напоминание только по выбору',async t=>{
 const {state,save,call}=await fixture(t)
 state.rows.push({day:event.day,time:event.time})
 const r=visitRows(state.rows)[0],path='/visit/'+r.id+'.ics'
 const response=await call(path)
 assert.match(response.headers.get('content-type'),/text\/calendar/)
 assert.equal(response.headers.get('x-robots-tag'),'noindex')
 const raw=await response.text()
 assert.doesNotMatch(raw,/VALARM/)
 assert.match(raw,/DTSTART:20980102T073000Z/)
 await save({...event,op:'move',id:r.id,rev:1,note:'Раз, два; три\nBEGIN:VEVENT '+'дорога '.repeat(22),time:'00:05'})
 const moved=await (await call(path+'?reminder=yes')).text()
 assert.ok(moved.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
 assert.match(moved,/DTSTART:20980101T210500Z/)
 assert.match(moved,/TRIGGER:-P1D/)
 assert.match(moved,/SEQUENCE:1/)
 assert.equal(moved.match(/UID:.+/)[0],raw.match(/UID:.+/)[0])
 assert.ok(moved.replaceAll('\r\n ','').includes('Раз\\, два\\; три\\nBEGIN:VEVENT'))
})
test('Напоминание · два подтверждения, один раз за сутки, перенос, отказ только по POST',async t=>{
 const {state,save,call,sent,job}=await fixture(t)
 await save(event)
 const id=state.rows[0].id,path='/visit/remind/'+id,form={rev:'1',adult:'yes',email:'reader@example.test'}
 await call(path,form)
 assert.equal(sent.length,0)
 await call(path,{...form,consent:revision})
 await call(path,{...form,consent:revision})
 assert.equal(sent.length,1)
 const link=name=>sent[0].text.match(new RegExp('/'+name+'/visit/[a-f0-9]+'))[0]
 const confirm=link('confirm'),stop=link('unsubscribe')
 await call(confirm)
 t.mock.timers.tick(1000)
 await call(confirm,{})
 await call(stop)
 t.mock.timers.tick(Date.parse('2098-01-01T07:30:00Z')-date)
 await job.tick()
 await job.tick()
 assert.equal(sent.length,2)
 assert.match(sent[1].subject,/Напоминание/)
 await save({...event,id,rev:1,op:'move',day:'2098-01-05'})
 await job.tick()
 assert.match(sent[2].subject,/перенесли/)
 assert.match(sent[2].text,/Прежнее время.*2 января/)
 await save({...event,id,rev:2,op:'move',day:'2098-01-05'})
 assert.equal(state.rows[0].rev,2)
 await job.tick()
 assert.equal(sent.length,3)
 await call(stop,{})
 await save({id,rev:2,op:'remove',cancel:'yes'})
 await job.tick()
 assert.equal(sent.length,3)
})
test('Напоминание · открытие письма не даёт согласия, срок сутки, при отмене только одно письмо',async t=>{
 const {state,save,call,sent,job}=await fixture(t)
 await save(event)
 const id=state.rows[0].id,path='/visit/remind/'+id
 const request=async email=>{
  await call(path,{rev:1,adult:'yes',consent:revision,email})
  return sent.at(-1).text.match(/\/confirm\/visit\/[a-f0-9]+/)[0]
 }
 const link=await request('first@example.test')
 await call(link)
 t.mock.timers.tick(86400000)
 assert.match(await (await call(link,{})).text(),/устарела/)
 await call(await request('second@example.test'),{})
 await save({id,rev:1,op:'remove',cancel:'yes'})
 await job.tick()
 await job.tick()
 assert.equal(sent.length,3)
 assert.equal(sent.at(-1).to,'second@example.test')
 assert.match(sent.at(-1).subject,/отменено/)
})
test('Напоминание · без приёма данных доступны расписание, календарь и отписка',async t=>{
 const {state,save,call,render,sent}=await fixture(t,false)
 await save(event)
 const id=state.rows[0].id
 assert.equal(render()('.visit-card form').length,0)
 assert.equal((await call('/visit/'+id+'.ics')).status,200)
 assert.equal((await call('/visit/remind/'+id,{rev:1,adult:'yes',consent:revision,email:'reader@example.test'})).status,503)
 assert.equal((await call('/confirm/visit/code',{})).status,503)
 assert.equal((await call('/unsubscribe/visit/code',{})).status,200)
 assert.equal(sent.length,0)
})
test('Расписание · демо меняет только свою запись и не удаляет её при переносе',()=>{
 const js=file('../docs/admin/demo.js'),db={visits:[],rows:[item]}
 const begin=js.indexOf('const moscowTime='),end=js.indexOf('\n}',js.indexOf('function changeVisit('))+2
 const change=runInNewContext(js.slice(begin,end)+'\nchangeVisit',{db})
 const data={...event,service:'Вечерня',place:'Учебный зал',latitude:'50',longitude:'20',photo:'walk:2',approach:'Пешком',note:''}
 assert.equal(change({...data,latitude:''},'add'),'Укажите широту и долготу в градусах или оставьте оба поля пустыми.')
 assert.equal(change(data,'add'),undefined)
 assert.equal(db.visits[0].photoRev,2)
 assert.equal(db.visits[0].service,'Вечерня')
 assert.equal(db.visits[0].place,'Учебный зал')
 const move={...data,id:db.visits[0].id,rev:'1',time:'13:00'}
 assert.equal(change(move,'move'),undefined)
 assert.equal(db.visits[0].previous.time,'10:30')
 assert.equal(db.visits[0].time,'13:00')
 assert.match(change(move,'move'),/Обновите/)
 assert.equal(change({id:move.id,rev:'2',cancel:'yes',note:''},'remove'),undefined)
 assert.equal(db.visits[0].cancelled,true)
})
test('Другая служба и место · общая карточка, главная, контакты, календарь и версия согласия на письма',async t=>{
 const {state,save,call,render,sent,job,encrypted}=await fixture(t)
 const service='Праздничная вечерня',place='Учебный зал, вход со двора'
 assert.equal((await save({...event,service:' '})).status,400)
 assert.equal((await save({...event,place:' '})).status,400)
 assert.equal((await save({...event,service,place})).status,303)
 const r=state.rows[0],calendar=render(),contacts=render('contacts'),index=render('index')
 const panel=load(ejs.render(file('./visit.ejs'),{visits:visitRows(state.rows),items:[],csrf:'csrf'}))
 assert.equal(panel('[name=service]').first().val(),service)
 assert.equal(panel('[name=place]').first().val(),place)
 assert.equal(index('.vis-strip strong a').text(),service)
 assert.equal(index('.vis-strip strong a').attr('title'),place)
 assert.ok(calendar('.visit-card').text().includes(place))
 assert.ok(calendar('#schedule').text().includes(service))
 assert.ok(contacts('#route').text().includes(place))
 assert.ok(contacts('#route').text().includes(service))
 assert.ok(decodeURIComponent(contacts('#route .actions a.btn').attr('href')).includes(place))
 assert.equal(calendar('.visit-card [name=consent]').val(),revision)
 const raw=await (await call('/visit/'+r.id+'.ics?reminder=yes')).text()
 const ics=raw.replaceAll('\r\n ','')
 assert.ok(ics.includes('SUMMARY:'+service))
 assert.ok(ics.includes('LOCATION:Учебный зал\\, вход со двора'))
 assert.doesNotMatch(ics,/молебен|крест/iu)
 const request=consent=>call('/visit/remind/'+r.id,{rev:1,adult:'yes',consent,email:'reader@example.test'})
 await request('yes')
 assert.equal(sent.length,0)
 await request(revision)
 assert.equal(encrypted[0].revision,revision)
 assert.ok(sent[0].text.includes(place)&&sent[0].text.includes(service))
 const link=sent[0].text.match(/\/confirm\/visit\/[a-f0-9]+/)[0]
 assert.ok((await (await call(link)).text()).includes(service))
 await call(link,{})
 await save({...event,service,place:'Учебный зал, главный вход',id:r.id,rev:1,op:'move'})
 await job.tick()
 assert.match(sent[1].text,/Праздничная вечерня.*главный вход/)
 assert.doesNotMatch(sent[1].text,/молебен|крест/iu)
})
