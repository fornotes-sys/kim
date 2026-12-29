import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {aiMonitor,controls,systems,requestJSON,readControls,tally} from './ai-monitor.mjs'
import {visibility} from './visibility.mjs'
import {indexing} from './seo.mjs'

const origin='https://parish.invalid'
const providers=Object.keys(systems)
const access=provider=>({mode:'on',accept:'yes',provider})
const privateText='Техническое содержимое, не сохранять'
const cited=origin+'/contacts.html?name=private#details'
const other='https://other.invalid/'
const yandex={message:{content:privateText},sources:[{url:cited,used:true}]}
const google={search_metadata:{status:'Success'}}
const googleOverview={...google,ai_overview:{text_blocks:[{snippet:'Храм Кирилла и Мефодия в Шушарах'}],references:[{link:other}]}}
const chat=item=>({status:'completed',model:'test-v1',output:[item,{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:'Ответ [1]'}]}]})
const openai=chat({type:'web_search_call',status:'completed'})
const perplexity=chat({type:'search_results',results:[{id:1,url:other}]})
function fixture(t,request=async()=>yandex){
 const db=new DatabaseSync(':memory:'),settings=new Map(),env={}
 for(const s of Object.values(systems))for(const k of s.keys)env[k]='TEST-CREDENTIAL'
 t.after(()=>db.close())
 let now=Date.parse('2026-12-29T12:00:00+03:00')
 const config={db,env,origin,get:k=>settings.get(k)||{},save:(k,v)=>settings.set(k,v),check:assert.ok,clock:()=>now,request}
 const create=overrides=>aiMonitor({...config,...overrides})
 return {db,env,settings,config,create,m:create(),setClock:d=>now=Date.parse(d)}
}

test('Список проверок закрыт для произвольных фраз, пропусков и дублей',()=>{
 const raw=readFileSync('../project/search-map.tsv','utf8')
 assert.equal(controls.length,30)
 for(const group of 'SAL')assert.equal(controls.filter(q=>q.code.startsWith(group)).length,10)
 for(const bad of ['',raw.replace('A01','S01'),raw.replace('S01','S11'),raw.replace('молитва о здравии','https://private.invalid/question')])assert.deepEqual(readControls(bad),[])
})

test('Нет расходов по умолчанию, при смене домена, списка, пропаже ключа и техработах',async t=>{
 let calls=0
 const {m,create,config,settings,env}=fixture(t,async()=>{calls++;return yandex})
 assert.equal(await m.tick(),false)
 assert.throws(()=>m.configure({provider:'google',mode:'on'}))
 assert.throws(()=>m.configure(access('constructor')))
 assert.throws(()=>create({origin:'http://127.0.0.1:8080'}).configure(access('openai')))
 m.configure(access('yandex'))
 assert.ok(!indexing(config).open())
 assert.equal(await create({maintenance:true}).tick(),false)
 assert.equal(await create({origin:'https://another.invalid'}).tick(),false)
 assert.ok(create({origin:'https://another.invalid'}).view().changed)
 assert.equal(await create({env:{}}).tick(),false)
 delete env.KIM_AI_YANDEX_KEY
 assert.throws(()=>m.configure(access('yandex')))
 settings.get('aiMonitor').plan='old'
 assert.equal(m.view().active,0)
 assert.equal(await m.tick(),false)
 assert.equal(calls,0)
 assert.equal(tally([]).share,'—')
 assert.equal(tally([{status:'absent'}]).coverage,'0 %')
})

test('Полный месяц · 30 × 4, точные формулировки, одна строка на ответ и независимость от импорта',async t=>{
 const sent=new Map()
 const {m,db,create,setClock,settings}=fixture(t,async(url,o)=>{
  const u=new URL(url),body=o.body&&JSON.parse(o.body),key=u.host
  if(!sent.has(key))sent.set(key,new Set())
  sent.get(key).add(body?.input||body?.messages?.[0]?.content||u.searchParams.get('q'))
  if(key==='api.openai.com')return openai
  if(key==='api.perplexity.ai')return perplexity
  if(key==='serpapi.com')return sent.get(key).size<=10?google:googleOverview
  return yandex
 })
 const manual=visibility(db,assert.ok)
 manual.apply([{day:'2025-01-01',kind:'ai',n:10,k:7,page:'/',source:'ChatGPT'}])
 for(const p of providers)m.configure(access(p))
 for(let i=0;i<120;i++)assert.equal(await (i===45?create():m).tick(),true)
 assert.equal(await m.tick(),false)
 assert.equal(sent.size,4)
 for(const queries of sent.values())assert.deepEqual(queries,new Set(controls.map(q=>q.query)))
 const {reports}=m.view()
 assert.deepEqual(reports.map(r=>r.month.complete),[30,30,30,30])
 assert.deepEqual(reports.map(r=>r.month.known),[30,20,0,30])
 assert.deepEqual(reports.map(r=>r.month.cited),[30,0,0,0])
 assert.deepEqual(reports.map(r=>r.month.unknown),[0,0,30,0])
 assert.equal(reports[1].month.mention,20)
 assert.equal(reports[1].month.absent,10)
 assert.equal(reports[2].month.share,'—')
 assert.equal(reports[0].details[0].page,'/contacts.html')
 assert.ok(reports.every(r=>r.groups.every(g=>g.complete===10)))
 const stored=JSON.stringify([db.prepare('SELECT * FROM ai_checks').all(),[...settings]])
 for(const value of [privateText,'TEST-CREDENTIAL','?name=','https://other',controls[0].query])assert.ok(!stored.includes(value))
 assert.deepEqual(manual.view({end:'2025-01-01'}).summary.map(s=>s.current),[null,{n:10,k:7},null])
 setClock('2027-01-01T05:59:59Z')
 assert.equal(await m.tick(),false)
 setClock('2027-01-01T06:00:00Z')
 assert.equal(await m.tick(),true)
 assert.equal(m.view().reports[0].month.complete,1)
 assert.equal(m.view({aiMonth:'2026-12'}).reports[0].month.complete,30)
 setClock('2027-01-05T12:00:00Z')
 assert.equal(m.view({period:'7'}).reports[0].prior.complete,30)
 assert.equal(m.view({period:'7'}).reports[0].recent.complete,1)
 assert.throws(()=>m.view({aiMonth:'2028-04'}))
})

test('Один работник получает задание. При отключении второй платный запрос не отправляется',async t=>{
 let release,calls=0
 const {m,create}=fixture(t,async()=>{
  calls++
  await new Promise(resolve=>release=resolve)
  return {...google,ai_overview:{page_token:'token'}}
 })
 m.configure(access('google'))
 const task=m.tick()
 assert.equal(await create().tick(),false)
 m.configure({provider:'google',mode:'off'})
 release()
 await task
 assert.equal(calls,1)
 assert.equal(m.view().reports[1].details[0].problem,'interrupted')
 assert.equal(await m.tick(),false)
})

test('После сбоя нет автоматических повторов, другие системы продолжают работу, повтор ограничен',async t=>{
 const {m}=fixture(t,async url=>{
  if(url.includes('yandex'))throw Object.assign(Error('TEST-CREDENTIAL'),{kind:'limit'})
  return google
 })
 for(const provider of ['google','yandex'])m.configure(access(provider))
 await m.tick()
 await m.tick()
 const row=m.view().reports[0].details[0]
 assert.equal(row.problem,'limit')
 assert.equal(m.view().stalled,1)
 assert.equal(m.view().reports[1].month.absent,1)
 assert.doesNotMatch(JSON.stringify(m.view()),/TEST-CREDENTIAL/)
 m.configure({provider:'google',mode:'off'})
 assert.equal(await m.tick(),false)
 const input={id:String(row.id),mode:'retry',attempt:'1'}
 m.recover(input)
 assert.throws(()=>m.recover(input))
 await m.tick()
 assert.throws(()=>m.recover({...input,attempt:'2'}))
 assert.equal(await m.tick(),false)
 m.recover({...input,attempt:'2',mode:'skip'})
 assert.equal(await m.tick(),true)
 assert.equal(m.view().reports[0].month.failures,2)
 assert.equal(m.view().reports[0].month.share,'—')
})

test('Незавершённое задание после перезапуска, оценка фактов и конкурирующие правки',async t=>{
 const {db,m,create,setClock}=fixture(t)
 m.configure(access('yandex'))
 await m.tick()
 const row=m.view().reports[0].details[0]
 const b={id:String(row.id),previous:'pending',fact:'money'}
 assert.throws(()=>m.review({...b,fact:'неизвестно'}))
 assert.throws(()=>create({origin:'https://another.invalid'}).review(b))
 m.review(b)
 assert.throws(()=>m.review(b))
 assert.equal(m.view().reports[0].month.critical,1)
 db.exec("UPDATE ai_checks SET status='working'")
 setClock('2026-12-29T13:00:00+03:00')
 assert.equal(await create().tick(),false)
 assert.equal(m.view().reports[0].details[0].problem,'interrupted')
 assert.throws(()=>m.review({...b,previous:'money'}))
})

test('Транспорт ограничивает адреса и ответ, не раскрывает URL и ошибки сервиса',async()=>{
 const url='https://serpapi.com/search.json?api_key=SECRET'
 await assert.rejects(requestJSON('https://other.invalid/',{},()=>assert.fail()),{message:'access'})
 for(const [status,problem] of [[401,'access'],[429,'limit'],[503,'provider'],[200,'format']]){
  await assert.rejects(requestJSON(url,{},async()=>new Response('SECRET',{status})),{message:problem})
 }
 await assert.rejects(requestJSON(url,{},async()=>{throw Error('SECRET')}),{message:'network'})
 await assert.rejects(requestJSON(url,{},async()=>new Response('a'.repeat(4194305))),{message:'format'})
 const value=await requestJSON(url,{},async(_,opts)=>{
  assert.equal(opts.redirect,'error')
  assert.ok(opts.signal)
  return new Response('{"ok":true}')
 })
 assert.equal(value.ok,true)
})
