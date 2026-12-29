import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fetchYandex,yandexConfig} from './webmaster-yandex.mjs'

const origin='https://parish.invalid'
const env={KIM_YANDEX_WEBMASTER_TOKEN:'mock-token'}
const config=yandexConfig(env,origin)
const site={host_id:'https:parish.invalid:443',ascii_host_url:origin+'/',verified:true}
const start='2026-12-01',end='2026-12-14'
const statistic=(date,field,value)=>({date,field,value})
const item=(value,statistics=[statistic(start,'IMPRESSIONS',2),statistic(start,'CLICKS',1)])=>({
 text_indicator:{type:'URL',value},popular_complementary_indicator:{type:'QUERY',value:'не сохранять'},statistics
})
const page=(items,count=items.length)=>({count,text_indicator_to_statistics:items})
function simulate(...replies){
 const calls=[]
 const fetchImpl=async(url,options)=>{
  calls.push({url,...options})
  const reply=replies.shift()
  if(reply instanceof Error)throw reply
  return reply instanceof Response?reply:Response.json(reply)
 }
 return {calls,run:(overrides={})=>fetchYandex({config,start,end,fetchImpl,...overrides})}
}
const service=(...pages)=>simulate({user_id:17},{hosts:[site]},...pages)
const fails=(run,message)=>assert.rejects(run(),{message})

test('Вебмастер · настройки привязаны к HTTPS-адресу, без токена запросы не выполняются',async()=>{
 assert.equal(yandexConfig({},origin),null)
 assert.equal(config.key,origin)
 for(const invalid of ['http://parish.invalid',origin+'/path',origin+'?extra','https://user@parish.invalid','invalid']){
  assert.throws(()=>yandexConfig(env,invalid),{message:'config'})
 }
 assert.throws(()=>yandexConfig({KIM_YANDEX_WEBMASTER_TOKEN:'mock\nline'},origin),{message:'config'})
 const {calls,run}=simulate()
 for(const overrides of [{config:null},{config:{}},{start:'2026-02-31'},{start:end,end:start}]){
  await fails(()=>run(overrides),'config')
 }
 await fails(()=>run({signal:AbortSignal.abort()}),'network')
 assert.equal(calls.length,0)
})

test('Вебмастер · только подтверждённый сайт с совпадающими идентификатором и адресом',async()=>{
 for(const alternate of [{verified:false},{verified:'true'},{host_id:'https:other.invalid:443'},
  {ascii_host_url:origin+'.other.invalid/'},{ascii_host_url:'http://parish.invalid/'}]){
  const {calls,run}=simulate({user_id:17},{hosts:[{...site,...alternate}]})
  await fails(run,'site')
  assert.equal(calls.length,2)
 }
 await fails(simulate({user_id:'../hosts'}).run,'format')
})

test('Вебмастер · органика по URL за доступные даты, ноль сохраняется, запросы отбрасываются',async()=>{
 const metrics=[statistic('2026-11-30','CLICKS',1),statistic('2026-12-15','IMPRESSIONS',3),
  statistic(start,'CLICKS',0),statistic(start,'POSITION',2.4),statistic(end,'IMPRESSIONS',8),
  statistic(end,'CLICKS',1),statistic(start,'IMPRESSIONS',0)]
 const {run,calls}=service(page([item('/prayer.html',metrics)]))
 const url=origin+'/prayer.html'
 assert.deepEqual(await run(),{rows:[{day:start,url,n:0,k:0},{day:end,url,n:8,k:1}],days:[start,end]})
 const api='https://api.webmaster.yandex.net/v4/user'
 assert.deepEqual(calls.map(c=>[c.method,c.url]),[
  ['GET',api],['GET',api+'/17/hosts'],['POST',api+'/17/hosts/https:parish.invalid:443/query-analytics/list']
 ])
 for(const c of calls){
  assert.equal(c.headers.Authorization,'OAuth mock-token')
  assert.equal(c.redirect,'error')
  assert.ok(c.signal instanceof AbortSignal)
 }
 assert.equal(calls[2].headers['Content-Type'],'application/json; charset=UTF-8')
 assert.deepEqual(JSON.parse(calls[2].body),{offset:0,limit:500,device_type_indicator:'ALL',search_location:'WEB_LOCATION',text_indicator:'URL'})
 assert.deepEqual(await service(page([])).run(),{rows:[],days:[]})
})

test('Вебмастер · проверка всех страниц, количества и дублей до передачи результата',async()=>{
 const items=Array.from({length:500},(_,i)=>item(origin+'/example-'+i+'/'))
 const first=page(items,501),last=page([item(origin+'/')],501)
 const {calls,run}=service(first,last)
 assert.equal((await run()).rows.length,501)
 assert.equal(JSON.parse(calls[3].body).offset,500)
 for(const bad of [page([items[0]],501),page([],501),page([],500),page([item('/')],502)]){
  await fails(service(first,bad).run,'format')
 }
 await fails(service(page([],10001)).run,'limit')
 await fails(service(page([items[0]],2)).run,'format')
})

test('Вебмастер · неверный показатель и неполные данные не превращаются в нулевые клики',async()=>{
 for(const values of [[],[statistic(start,'CLICKS',0)],[statistic(start,'IMPRESSIONS',0)],
  [statistic(start,'CLICKS',3),statistic(start,'CLICKS',3),statistic(start,'IMPRESSIONS',3)],
  [statistic(start,'CLICKS',0),statistic(start,'IMPRESSIONS',-1)],[statistic('invalid','IMPRESSIONS',1)]]){
  const row=item('/',values)
  if(!values.length)row.text_indicator.type='QUERY'
  await fails(service(page([row])).run,'format')
 }
})

test('Вебмастер · сообщения об ошибках не раскрывают токены, ответы или содержимое запроса',async()=>{
 for(const [status,reason,code] of [[401,'token','auth'],[403,'user','auth'],[404,'HOST_NOT_VERIFIED','site'],
  [404,'HOST_NOT_INDEXED','pending'],[404,'HOST_NOT_LOADED','pending'],[429,'quota','quota'],[500,'internal','network']]){
  await fails(service(Response.json({error_code:reason,error_message:'mock-token'},{status})).run,code)
 }
 await fails(service(Error('mock-token')).run,'network')
 await fails(service(new Response('mock-token')).run,'format')
 await fails(service(new Response('x'.repeat(8*1024*1024+1))).run,'limit')
})
