import {test} from 'node:test'
import assert from 'node:assert/strict'
import {searchAnswer} from './ai-search.mjs'

const env={KIM_AI_YANDEX_KEY:'test-yandex',KIM_AI_YANDEX_FOLDER:'test-folder',KIM_AI_SERPAPI_KEY:'test-serpapi'}
const query='вопрос о расписании'
const href='https://parish.invalid/calendar.html'
const google=data=>({search_metadata:{status:'Success'},...data})
const overview={text_blocks:[{snippet:'Расписание'}],references:[{link:href}]}
const run=(provider,reply)=>searchAnswer({provider,query,env,request:async()=>reply})

test('Яндекс · весь индекс, учитываются только использованные источники',async()=>{
 const result=await searchAnswer({provider:'yandex',env,query,request:async(url,options)=>{
  assert.equal(url,'https://searchapi.api.cloud.yandex.net/v2/gen/search')
  assert.equal(options.redirect,'error')
  assert.equal(options.method,'POST')
  assert.equal(options.headers.Authorization,'Api-Key test-yandex')
  assert.deepEqual(JSON.parse(options.body),{folderId:'test-folder',searchType:'SEARCH_TYPE_RU',
   messages:[{role:'ROLE_USER',content:query}],getPartialResults:false})
  return {message:{role:'ROLE_ASSISTANT',content:'Ответ [1]'},sources:[
   {used:false,url:href},{used:true,url:'https://other.invalid/'},{used:true,url:'https://other.invalid/'},
   {used:'false',url:href},{url:href},{used:true,url:'javascript:void(0)'}]}
 }})
 assert.deepEqual(result.urls,['https://other.invalid/'])
 assert.equal(result.text,'Ответ [1]')
 assert.equal(result.sourcesKnown,true)
 assert.match(result.region,/SEARCH_TYPE_RU/)
})

test('Яндекс · отказ и отсутствие данных отделены от ответа без доступных ссылок',async()=>{
 for(const data of [{isAnswerRejected:true},{message:{content:'Ничего не нашлось.'}},
  {message:{content:'Не удалось извлечь информацию по запросу из найденных документов.'}}]){
  const result=await run('yandex',{...data,sources:[{url:href,used:true}]})
  assert.equal(result.absent,true)
  assert.deepEqual(result.urls,[])
 }
 const result=await run('yandex',{message:{content:'Текст ответа'}})
 assert.equal(result.sourcesKnown,false)
 assert.equal(result.absent,undefined)
})

test('Google · источники обзора отделены от органики, заголовков ссылок и подзапросов',async()=>{
 const result=await run('google',google({organic_results:[{link:href,snippet:'Приход'}],
  ai_overview:{text_blocks:[{type:'expandable',title:'Даты',text_blocks:[
   {type:'list',list:[{snippet:'Расписание',list:[{snippet:'на завтра'}]}]},
   {type:'table',table:[['День','Четверг']]},
   {snippet:'Место',snippet_links:[{link:href}]}]}],
   references:[{link:'https://other.invalid/',title:'Приход',snippet:'Приход'},{link:'https://user@parish.invalid/'}]}}))
 assert.deepEqual(result.urls,['https://other.invalid/'])
 assert.equal(result.text,'Даты\nРасписание\nна завтра\nДень\nЧетверг\nМесто')
 assert.equal(result.sourcesKnown,true)
 assert.match(result.model,/AI Overview/)
})

test('Google · второй запрос передаёт только непрозрачный токен на фиксированный адрес SerpApi',async()=>{
 const token='abc+/=&api_key=injected'
 const calls=[]
 const result=await searchAnswer({provider:'google',query,env,request:async(url,options)=>{
  const u=new URL(url)
  assert.equal(u.origin+u.pathname,'https://serpapi.com/search.json')
  assert.equal(options.redirect,'error')
  calls.push(Object.fromEntries(u.searchParams))
  assert.deepEqual(u.searchParams.getAll('api_key'),['test-serpapi'])
  return google({ai_overview:calls.length===1?{page_token:token,serpapi_link:'https://other.invalid/'}:overview})
 }})
 assert.deepEqual(calls,[
  {engine:'google',hl:'ru',gl:'ru',device:'desktop',q:query,no_cache:'true',api_key:'test-serpapi'},
  {engine:'google_ai_overview',page_token:token,no_cache:'true',api_key:'test-serpapi'}
 ])
 assert.deepEqual(result.urls,[href])
})

test('Google · отсутствие обзора, ответа с источниками и сбой распознаются раздельно',async()=>{
 const empty=await run('google',google({organic_results:[{link:href}]}))
 assert.equal(empty.absent,true)
 assert.deepEqual(empty.urls,[])
 const unknown=await run('google',google({ai_overview:{text_blocks:overview.text_blocks}}))
 assert.equal(unknown.sourcesKnown,false)
 assert.equal(unknown.absent,undefined)
 let n=0
 await assert.rejects(searchAnswer({provider:'google',query,env,request:async()=>{
  n++
  return google({ai_overview:{page_token:'expired'}})
 }}),/^Error: format$/)
 assert.equal(n,2)
})

test('Поисковые API · неожиданные ответы и ошибки не попадают в статистику или сообщения',async()=>{
 for(const data of [null,{}, {error:'test-serpapi'}, {search_metadata:{status:'Processing'}},
  google({ai_overview:{error:'test-serpapi'}}),google({ai_overview:{references:[{link:href}]}}),
  google({ai_overview:{text_blocks:[]}})]){
  await assert.rejects(run('google',data),/^Error: format$/)
 }
 for(const data of [null,{}, {error:'test-yandex'},{message:{role:'ROLE_USER',content:query}},
  {message:{content:query},sources:'bad'}])await assert.rejects(run('yandex',data),/^Error: format$/)
 for(const provider of ['google','yandex']){
  await assert.rejects(searchAnswer({provider,query,env:{},request:assert.fail}),/^Error: format$/)
 }
})
