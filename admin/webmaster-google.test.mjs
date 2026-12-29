import {test} from 'node:test'
import assert from 'node:assert/strict'
import {googleConfig,fetchGoogle} from './webmaster-google.mjs'

const origin='https://parish.invalid'
const env={KIM_GSC_SITE_URL:'sc-domain:parish.invalid',KIM_GSC_CLIENT_ID:'test-client',
 KIM_GSC_CLIENT_SECRET:'test-secret',KIM_GSC_REFRESH_TOKEN:'test-refresh+/=&'}
const config=googleConfig(env,origin)
const token={access_token:'test-access',scope:'https://www.googleapis.com/auth/webmasters.readonly',token_type:'Bearer'}
const start='2026-10-30',end='2026-11-02'
const url=origin+'/calendar.html'
const row={keys:[end,url],clicks:0,impressions:32,position:23.4,ctr:0}
const json=data=>Response.json(data)
const report=(reply,options={})=>{
 const calls=[]
 const result=fetchGoogle({config,start,end,...options,fetchImpl:async(address,init)=>{
  calls.push({address,...init})
  if(calls.length===1)return json(token)
  return reply(calls.length-2)
 }})
 return {calls,result}
}

test('Search Console · точное совпадение сайта и безопасный ключ подключения',()=>{
 assert.equal(googleConfig({},origin),null)
 assert.equal(config.key,'sc-domain:parish.invalid')
 assert.equal(googleConfig(env,'https://www.parish.invalid').key,config.key)
 assert.doesNotMatch(JSON.stringify(config),/test-/)
 for(const name of Object.keys(env))assert.throws(()=>googleConfig({...env,[name]:''},origin),/^Error: config$/)
 for(const key of [origin,origin+'/'])assert.equal(googleConfig({...env,KIM_GSC_SITE_URL:key},origin).key,origin+'/')
 for(const key of [origin+'.other.invalid/',origin+'/admin/',origin+'/?x',origin+'#a','sc-domain:other.invalid',
  'https://other.invalid@parish.invalid/','http://parish.invalid/','sc-domain:parish.invalid/path']){
  assert.throws(()=>googleConfig({...env,KIM_GSC_SITE_URL:key},origin),/^Error: site$/)
 }
 assert.throws(()=>googleConfig(env,'http://parish.invalid'),/^Error: site$/)
})

test('Search Console · отдельный OAuth, только итоговые показатели по датам и URL своего сайта',async()=>{
 const {calls,result}=report(()=>json({rows:[row],responseAggregationType:'byPage'}))
 assert.deepEqual(await result,{rows:[{day:end,url,n:32,k:0}],days:[end]})
 assert.equal(calls.length,2)
 const [auth,query]=calls
 assert.equal(auth.address,'https://oauth2.googleapis.com/token')
 assert.deepEqual(Object.fromEntries(new URLSearchParams(auth.body)),{client_id:'test-client',client_secret:'test-secret',
  refresh_token:'test-refresh+/=&',grant_type:'refresh_token'})
 assert.equal(query.address,'https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Aparish.invalid/searchAnalytics/query')
 assert.equal(query.headers.Authorization,'Bearer test-access')
 assert.deepEqual(JSON.parse(query.body),{startDate:start,endDate:end,type:'web',dimensions:['date','page'],
  dataState:'final',aggregationType:'auto',startRow:0,rowLimit:25000,
  dimensionFilterGroups:[{groupType:'and',filters:[{dimension:'page',operator:'includingRegex',expression:'^https://parish\\.invalid/'}]}]})
 for(const request of calls){
  assert.equal(request.method,'POST')
  assert.equal(request.redirect,'error')
  assert.ok(request.signal instanceof AbortSignal)
 }
 const empty=report(()=>json({responseAggregationType:'byPage'}),{config:googleConfig({...env,KIM_GSC_SITE_URL:origin+'/'},origin)})
 assert.deepEqual(await empty.result,{rows:[],days:[]})
 assert.match(empty.calls[1].address,/sites\/https%3A%2F%2Fparish\.invalid%2F\/searchAnalytics\/query$/)
})

test('Search Console · 180 дней без пересечений и подмены пропусков нулями',async()=>{
 const {calls,result}=report(()=>json({rows:[]}),{start:'2026-01-01',end:'2026-06-29'})
 assert.deepEqual(await result,{rows:[],days:[]})
 assert.deepEqual(calls.slice(1).map(c=>{
  const {startDate,endDate}=JSON.parse(c.body)
  return [startDate,endDate]
 }),[['2026-01-01','2026-01-28'],['2026-01-29','2026-02-25'],['2026-02-26','2026-03-25'],
  ['2026-03-26','2026-04-22'],['2026-04-23','2026-05-20'],['2026-05-21','2026-06-17'],['2026-06-18','2026-06-29']])
 const bad=report(assert.fail,{start:'2026-01-01',end:'2026-06-30'})
 await assert.rejects(bad.result,/^Error: config$/)
 assert.equal(bad.calls.length,0)
})

test('Search Console · смещение после 25 000 строк, повтор ключа и суточный предел',async()=>{
 const page=offset=>json({rows:Array.from({length:25000},(_,i)=>({keys:[start,origin+'/'+(i+offset)],impressions:1,clicks:0}))})
 const {calls,result}=report(i=>i?json({rows:[row]}):page(0))
 const data=await result
 assert.equal(data.rows.length,25001)
 assert.deepEqual(data.days,[start,end])
 assert.deepEqual(calls.slice(1).map(c=>JSON.parse(c.body).startRow),[0,25000])
 await assert.rejects(report(i=>i?json({rows:[{...row,keys:[start,origin+'/1']}]}):page(0)).result,/^Error: format$/)
 await assert.rejects(report(i=>page(i*25000)).result,/^Error: limit$/)
})

test('Search Console · чужой адрес, неполный ответ или неверное число прерывают всю загрузку',async()=>{
 for(const data of [{},null,{error:'test-secret'},{rows:null},{rows:[],responseAggregationType:'byProperty'},
  ...[null,{keys:[end]}, {keys:[end,url,'extra']},{keys:[end,'https://other.invalid/']},
   {keys:['2026-11-31',url]},{keys:['2026-10-29',url]},{clicks:33},{clicks:-1},{impressions:'1'},{clicks:0.1}]
   .map(change=>({rows:[change?{...row,...change}:null]}))]){
  await assert.rejects(report(()=>json(data)).result,/^Error: format$/)
 }
 await assert.rejects(report(()=>new Response('test-secret')).result,/^Error: format$/)
 await assert.rejects(report(()=>new Response(' '.repeat(8*1024*1024+1))).result,/^Error: limit$/)
})

test('Search Console · ошибки доступа, квоты и сети не раскрывают секреты',async()=>{
 for(const scope of [undefined,token.scope.replace('.readonly',''),token.scope+' additional']){
  let calls=0
  await assert.rejects(fetchGoogle({config,start,end,fetchImpl:async()=>{
   calls++
   return json({...token,scope})
  }}),/^Error: auth$/)
  assert.equal(calls,1)
 }
 for(const [status,message] of [[401,'auth'],[403,'auth'],[404,'site'],[429,'quota'],[503,'network']]){
  await assert.rejects(report(()=>new Response('test-secret',{status})).result,{message})
 }
 await assert.rejects(report(()=>{throw Error('test-secret')}).result,/^Error: network$/)
 const aborted=report(assert.fail,{signal:AbortSignal.abort(Error('test-secret'))})
 await assert.rejects(aborted.result,/^Error: network$/)
 assert.equal(aborted.calls.length,0)
})
