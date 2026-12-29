import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {step} from './readings.mjs'
import {visibility,visibilityPath} from './visibility.mjs'
import {monthly} from './monthly.mjs'
import {indexing} from './seo.mjs'
import {registerWebmasters,webmasters} from './webmasters.mjs'

const origin='https://parish.invalid',day='2025-03-19'
const token={token_type:'Bearer',scope:'https://www.googleapis.com/auth/webmasters.readonly',access_token:'access-secret'}
const enable=provider=>({provider,mode:'on',accept:'yes'})
const sync=provider=>({provider,mode:'sync'})
const disable=provider=>({provider,mode:'off'})
const yaRow=(value,n,k,date=day)=>({text_indicator:{type:'URL',value},popular_complementary_indicator:{type:'QUERY',value:'private'},
 statistics:[{field:'IMPRESSIONS',date,value:n},{field:'CLICKS',date,value:k}]})
const gRow=(page,impressions,clicks,date=day)=>({keys:[date,origin+page],impressions,clicks})
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(`CREATE TABLE settings(name TEXT PRIMARY KEY,doc TEXT);
 CREATE TABLE donations(terminal TEXT,goal TEXT,created INTEGER,state TEXT,issue TEXT,net INTEGER)`)
 const env={KIM_YANDEX_WEBMASTER_TOKEN:'yandex-secret',KIM_GSC_SITE_URL:origin+'/',KIM_GSC_CLIENT_ID:'test-client',
  KIM_GSC_CLIENT_SECRET:'google-secret',KIM_GSC_REFRESH_TOKEN:'refresh-secret'}
 const get=key=>JSON.parse(db.prepare('SELECT doc FROM settings WHERE name=?').get(key)?.doc||'{}')
 const save=(key,data)=>db.prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run(key,JSON.stringify(data))
 const transaction=fn=>{
  db.exec('BEGIN IMMEDIATE')
  try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
 let now=Date.parse('2025-03-20T12:00:00+03:00')
 const live=()=>[{id:'61',path:'/molitvy/o-rabote/'}]
 const stats=visibility(db,assert.ok,live,origin)
 const data={ya:[yaRow('/',20,1)],google:[gRow('/contacts.html',30,2)],requests:[],queries:[]}
 const fetchImpl=async(url,{body,signal})=>{
  assert.ok(!signal.aborted)
  data.requests.push(url)
  if(url.endsWith('/v4/user'))return Response.json({user_id:1})
  if(url.endsWith('/hosts'))return Response.json({hosts:[{host_id:'https:parish.invalid:443',ascii_host_url:origin+'/',verified:true}]})
  if(url.endsWith('/query-analytics/list')){
   if(data.onYandex)return data.onYandex()
   return Response.json({count:data.ya.length,text_indicator_to_statistics:data.ya})
  }
  if(url==='https://oauth2.googleapis.com/token')return Response.json(token)
  if(url.endsWith('/searchAnalytics/query')){
   const q=JSON.parse(body)
   data.queries.push(q)
   if(data.onGoogle)return data.onGoogle(q)
   return Response.json({rows:data.google.filter(r=>r.keys[0]>=q.startDate&&r.keys[0]<=q.endDate)})
  }
  throw Error('Unexpected request')
 }
 const options={db,env,origin,check:assert.ok,transaction,live,get,save,clock:()=>now,fetchImpl}
 const create=extra=>webmasters({...options,...extra})
 const api=create()
 const report=()=>stats.view({period:'7',end:day})
 const status=()=>api.view(report())
 return {api,options,create,db,stats,report,status,data,clock:iso=>now=Date.parse(iso),
  pages:()=>db.prepare('SELECT * FROM webmaster_pages ORDER BY source,day,page').all()}
}

test('Вебмастера · нужны HTTPS и разрешение для каждого ресурса, индексация остаётся закрытой',async t=>{
 const {api,create,data,options,status}=setup(t)
 assert.equal(await api.tick(),false)
 for(const params of [sync('google'),{provider:'google',mode:'on'},enable('__proto__'),{provider:'google',mode:'open'}]){
  assert.throws(()=>api.configure(params))
 }
 for(const change of [{maintenance:true},{env:{}},{origin:'http://127.0.0.1:8080'}]){
  assert.throws(()=>create(change).configure(enable('yandex')))
 }
 api.configure(enable('google'))
 api.configure(enable('yandex'))
 assert.ok(status().every(r=>r.queued))
 for(const change of [{env:{}},{origin:'https://new.invalid'},{maintenance:true}]){
  assert.equal(await create(change).tick(),false)
 }
 api.configure(disable('yandex'))
 const alt=create({env:{...options.env,KIM_GSC_SITE_URL:'sc-domain:parish.invalid'}})
 assert.equal(await alt.tick(),false)
 assert.ok(!alt.view({start:day,previous:day,end:day})[1].active)
 assert.equal(data.requests.length,0)
 assert.equal(indexing(options).open(),false)
})

test('Оба API · первая загрузка, 180 дней, нормализация, защита закрытых путей и совпадений с таблицей',async t=>{
 const {api,db,stats,report,status,pages,data,options}=setup(t)
 data.ya.push(yaRow('/index.html?private=1',4,0),yaRow('/calendar.html?date=2025-03-19',0,0))
 for(const value of ['/admin/','/notes','/molitvy/read/61/','/molitvy/private/','/materials/?q=private',
   '/materials/?edition=private','/confirm/private','/admin/../contacts.html','https://other.invalid/','https://parish.invalid@other.invalid/']){
  data.ya.push(yaRow(value,100,10))
 }
 data.google.push(gRow('/contacts.html?name=private',10,1),gRow('/molitvy/o-rabote/#ref',4,0),gRow('/admin/',90,0),
  gRow('/contacts.html',11,0,step(day,-7)))
 stats.apply(stats.parse(day+';Google;/contacts.html;50;5\n'+day+';ChatGPT;/;8;2'))
 for(const p of ['google','yandex'])api.configure(enable(p))
 assert.equal(await api.tick(),true)
 assert.equal(data.queries.length,7)
 assert.deepEqual([data.queries[0].startDate,data.queries.at(-1).endDate],[step(day,-179),day])
 assert.equal(pages().length,5)
 assert.equal(pages().find(r=>r.day===day&&r.page==='/contacts.html').n,40)
 assert.deepEqual(report().summary.map(r=>r.current),[{n:78,k:6},{n:8,k:2},null])
 assert.deepEqual(report().summary[0].before,{n:11,k:0})
 assert.equal(report().byTopic.find(r=>r.title==='Работа и новое дело')?.current.n,4)
 assert.equal(report().items.find(r=>r.page==='/calendar.html').n,0)
 const [ya,google]=status()
 assert.equal(ya.skipped,10)
 assert.equal(google.skipped,1)
 assert.equal(google.latest,day)
 assert.equal(google.current.manual,1)
 assert.equal(google.current.n,54)
 assert.equal(google.before.days,1)
 assert.equal(ya.current.days,1)
 const monthlyReport=monthly(db,assert.ok,origin).view({month:'2025-03'}).periods[0]
 assert.deepEqual([monthlyReport.shows,monthlyReport.clicks,monthlyReport.days],[89,6,2])
 const other=visibility(db,assert.ok,()=>[],'https://other.invalid')
 assert.equal(other.view({end:day}).summary[0].current,null)
 assert.equal(await api.tick(),false)
 const stored=JSON.stringify([pages(),db.prepare('SELECT * FROM settings').all(),status(),report()])
 assert.doesNotMatch(stored,/secret|private|other.invalid|\?date=|test-client/)
 assert.equal(indexing(options).open(),false)
 assert.deepEqual(options.get('seo'),{})
})

test('Оба адреса календаря учитываются один раз, включая прежние ручные строки',async t=>{
 const {api,db,stats,report,status,pages,data}=setup(t)
 const alias='/kalendar/evangelie/',page='/calendar.html'
 data.google=[gRow(alias,30,1)]
 api.configure(enable('google'))
 await api.tick()
 const raw=day+';Google;'+alias+';20;2'
 assert.throws(()=>stats.parse(raw+'\n'+day+';Google;'+page+';3;0'),/Дублируется/)
 const legacy=db.prepare("INSERT OR REPLACE INTO visibility VALUES(?,?,'Google',?,'search',?,?)")
 legacy.run(origin,day,page,40,4)
 legacy.run(origin,day,alias,20,2)
 legacy.run('https://other.invalid',day,page,50,5)
 const verify=(n,k)=>{
  const result=report()
  assert.deepEqual(result.summary[0].current,{n,k})
  assert.deepEqual(result.items.map(r=>r.page),[page])
  assert.deepEqual(result.byTopic[0].current,{n,k})
  assert.equal(status()[1].current.manual,1)
  const {periods}=monthly(db,assert.ok,origin).view({month:'2025-03',feast:day,prior:'2024-03-19'})
  for(const period of periods.slice(0,2))assert.deepEqual([period.shows,period.clicks,period.days],[n,k,1])
 }
 verify(20,2)
 stats.apply(stats.parse(day+';Google;'+page+';15;1'))
 verify(15,1)
 stats.apply(stats.parse(raw))
 verify(20,2)
 assert.equal(pages()[0].n,30)
})

test('Возврат после импорта сохраняет выбранные даты и открытый отчёт поиска',()=>{
 assert.equal(visibilityPath({period:'7',end:day,web:'1',raw:'private'}),'/admin/visibility?period=7&end='+day+'&web=1#web')
 assert.equal(visibilityPath({period:'0',end:'2025-02-31',web:['1']}),'/admin/visibility')
})

test('Повтор обновляет полученные строки, не стирает пропуски и не удваивает показы',async t=>{
 const {api,stats,data,pages,status,report}=setup(t)
 data.ya.push(yaRow('/about.html',3,2),yaRow('/contacts.html',7,2,step(day,-1)))
 api.configure(enable('yandex'))
 await api.tick()
 assert.equal(pages().length,3)
 data.ya=[yaRow('/',10,0)]
 for(let i=0;i<2;i++){
  api.configure(sync('yandex'))
  await api.tick()
  assert.equal(pages().length,3)
  assert.deepEqual(report().summary[0].current,{n:20,k:4})
 }
 data.ya=[]
 api.configure(sync('yandex'))
 await api.tick()
 assert.match(status()[0].issue,/нет данных/)
 assert.equal(pages().length,3)
 stats.apply(stats.parse(day+';Яндекс;/;12;1'))
 api.configure(disable('yandex'))
 assert.deepEqual(report().summary[0].current,{n:22,k:5})
 assert.equal(status()[0].current.manual,1)
})

test('Суточное расписание, тихоокеанская полночь, пропуски после простоя и перезапуск',async t=>{
 const {api,create,data,clock}=setup(t)
 clock('2025-03-20T07:00:00+03:00')
 data.google.push(gRow('/',12,2,step(day,-3)))
 api.configure(enable('google'))
 await api.tick()
 assert.equal(data.queries.at(-1).endDate,'2025-03-18')
 clock('2025-03-20T11:59:59+03:00')
 assert.equal(await create().tick(),false)
 clock('2025-03-20T12:00:00+03:00')
 assert.equal(await create().tick(),true)
 assert.equal(data.queries.at(-1).endDate,day)
 assert.equal(data.queries.at(-1).startDate,step(day,-13))
 assert.equal(await api.tick(),false)
 clock('2025-04-28T15:00:00+03:00')
 data.queries=[]
 assert.equal(await create().tick(),true)
 assert.ok(data.queries[0].startDate<day)
 assert.equal(data.queries.at(-1).endDate,'2025-04-27')
 clock('2026-01-03T15:00:00+03:00')
 data.queries=[]
 await api.tick()
 assert.equal(data.queries[0].startDate,step('2026-01-02',-179))
})

test('Один источник недоступен, второй сохраняется. Один повтор через час и следующий день',async t=>{
 const {api,data,clock,status,pages}=setup(t)
 data.onYandex=()=>new Response('private',{status:429})
 for(const p of ['yandex','google'])api.configure(enable(p))
 await api.tick()
 assert.match(status()[0].issue,/квота.+Повтор/)
 assert.equal(pages()[0].source,'Google')
 clock('2025-03-20T12:59:59+03:00')
 assert.equal(await api.tick(),false)
 clock('2025-03-20T13:00:00+03:00')
 assert.equal(await api.tick(),true)
 assert.doesNotMatch(status()[0].issue,/Повтор|private/)
 clock('2025-03-20T16:00:00+03:00')
 assert.equal(await api.tick(),false)
 clock('2025-03-21T12:00:00+03:00')
 data.onYandex=null
 assert.equal(await api.tick(),true)
 assert.equal(pages().length,2)
 assert.equal(status()[0].issue,'')
})

test('Откат целой загрузки при сбое БД или на последней странице API',async t=>{
 const {api,db,data,pages,status,clock}=setup(t)
 api.configure(enable('google'))
 await api.tick()
 const old=pages()
 db.exec("CREATE TRIGGER broken BEFORE INSERT ON webmaster_pages WHEN NEW.page='/' BEGIN SELECT RAISE(ABORT,'private'); END")
 data.google.push(gRow('/',15,0))
 api.configure(sync('google'))
 await api.tick()
 assert.deepEqual(pages(),old)
 assert.match(status()[1].issue,/Не удалось/)
 db.exec('DROP TRIGGER broken')
 clock('2025-05-01T12:01:00+03:00')
 data.onGoogle=q=>q.endDate==='2025-04-30'?Response.json({rows:[{}]}):Response.json({rows:[gRow('/',900,20,q.startDate)]})
 await api.tick()
 assert.deepEqual(pages(),old)
 assert.match(status()[1].issue,/неполный/)
})

test('Два обработчика, отмена во время чтения, просроченное задание и защита от опоздавшего ответа',async t=>{
 const {api,data,create,clock,pages,options}=setup(t)
 let release
 const wait=new Promise(resolve=>{release=resolve})
 data.onYandex=()=>wait
 api.configure(enable('yandex'))
 const first=api.tick()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(await create().tick(),false)
 assert.throws(()=>api.configure(sync('yandex')))
 api.configure(disable('yandex'))
 release(Response.json({count:1,text_indicator_to_statistics:data.ya}))
 await first
 assert.deepEqual(pages(),[])
 data.onYandex=null
 api.configure(enable('yandex'))
 const key='webmaster:yandex'
 options.save(key,{...options.get(key),queued:false,job:'lost',started:Date.parse('2025-03-20T12:00:00+03:00')})
 assert.equal(await create().tick(),false)
 clock('2025-03-20T12:05:00+03:00')
 assert.equal(await create().tick(),true)
 assert.equal(pages().length,1)
})

test('Маршрут подключения доступен только владельцу с действующей защитой формы',t=>{
 const {options,data}=setup(t)
 let handler
 const admin={post:(path,fn)=>{assert.equal(path,'/visibility/webmasters');handler=fn}}
 const staff={view:()=>({can:()=>true}),record:()=>{}}
 registerWebmasters({admin,staff,...options})
 const res={sendStatus:n=>n}
 for(const [primary,csrf] of [[false,'valid'],[true,undefined],[true,'wrong']]){
  assert.equal(handler({user:{primary,csrf:'valid'},body:{...enable('google'),csrf}},res),403)
 }
 assert.equal(data.requests.length,0)
})

test('Переход со старой схемы сохраняет таблицу, не смешивает домены и выполняется один раз',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(`CREATE TABLE visibility(day TEXT,source TEXT,page TEXT,kind TEXT,n INTEGER,k INTEGER,PRIMARY KEY(day,source,page,kind));
 INSERT INTO visibility VALUES('2025-03-19','Google','/','search',5,0),('2025-03-19','Яндекс','/','ref',1,0)`)
 const original=visibility(db,assert.ok,()=>[],origin)
 const other=visibility(db,assert.ok,()=>[],'https://other.invalid')
 assert.equal(other.view({end:day}).summary[0].current,null)
 other.apply(other.parse(day+';Google;/;90;3'))
 assert.deepEqual(original.view({end:day}).summary.map(r=>r.current),[{n:5,k:0},null,{n:1,k:0}])
 assert.equal(visibility(db,assert.ok,()=>[],origin).view({end:day}).summary[0].current.n,5)
 assert.equal(other.view({end:day}).summary[0].current.n,90)
})

test('Повтор за полночь не отменяет полуденный запуск и не создаёт ещё один повтор',async t=>{
 const {api,data,clock,create}=setup(t)
 data.onYandex=()=>new Response(null,{status:503})
 clock('2025-03-20T23:30:00+03:00')
 api.configure(enable('yandex'))
 assert.equal(await api.tick(),true)
 for(const [time,expected] of [['00:30',true],['01:30',false],['12:00',true]]){
  clock('2025-03-21T'+time+':00+03:00')
  assert.equal(await create().tick(),expected)
 }
})

test('После пустого отчёта первая история Google остаётся доступной',async t=>{
 const {api,data,clock,pages}=setup(t)
 data.google=[]
 api.configure(enable('google'))
 await api.tick()
 assert.deepEqual(pages(),[])
 clock('2025-03-21T12:00:00+03:00')
 data.google=[gRow('/about.html',11,0,step(day,-95))]
 await api.tick()
 assert.equal(pages()[0].n,11)
})
