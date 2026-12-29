import test from 'node:test'
import assert from 'node:assert/strict'
import {chatAnswer} from './ai-chat.mjs'

const query='Как найти приход?',env={KIM_AI_OPENAI_KEY:'openai-test',KIM_AI_PERPLEXITY_KEY:'perplexity-test'}
const parish='https://parish.invalid/calendar.html',other='https://other.invalid/'
const search={type:'web_search_call',status:'completed',action:{sources:[{url:parish}]}}
const part=(text,annotations=[])=>({type:'output_text',text,annotations})
const cite=url=>({type:'url_citation',url})
const message=(...content)=>({type:'message',role:'assistant',status:'completed',content})
const sample=(...output)=>({status:'completed',model:'test/model-1',output})
const answer=(provider,data)=>chatAnswer({provider,query,env,request:async()=>data})

test('Одна проверка — один запрос по неизменённой фразе к настроенному API',async()=>{
 for(const provider of ['openai','perplexity']){
  let calls=0
  const result=await chatAnswer({provider,query,env,request:async(url,options)=>{
   calls++
   assert.equal(url,provider==='openai'?'https://api.openai.com/v1/responses':'https://api.perplexity.ai/v1/agent')
   assert.equal(options.headers.Authorization,'Bearer '+provider+'-test')
   assert.equal(options.method,'POST')
   assert.equal(options.redirect,'error')
   const body=JSON.parse(options.body)
   assert.equal(body.store,false)
   assert.equal(body.input,query)
   assert.equal(body.tools.length,1)
   assert.equal(body.tools[0].type,'web_search')
   assert.equal(body.tools[0].user_location.city,'Saint Petersburg')
   assert.equal(body.tools[0].user_location.country,'RU')
   assert.ok(body.max_output_tokens<=2048)
   assert.doesNotMatch(options.body,/-test/)
   if(provider==='openai'){
    assert.equal(body.tool_choice,'required')
    assert.equal(body.max_tool_calls,1)
    assert.equal(body.model,'gpt-5.4-mini-2026-03-17')
    return sample(search,message(part('Ответ')))
   }
   assert.equal(body.effort,'fast@2026-11-11.0')
   assert.equal(body.max_steps,1)
   return sample({type:'search_results',results:[]},message(part('Ответ')))
  }})
  assert.equal(calls,1)
  assert.equal(result.model,'test/model-1')
  assert.equal(result.sourcesKnown,false)
  assert.equal(result.text,'Ответ')
  assert.deepEqual(result.urls,[])
 }
})

test('OpenAI · список найденных страниц, черновые сообщения и текстовые URL не считаются цитатами',async()=>{
 const data=sample(search,
  {...message(part('Черновик',[cite(parish)])),phase:'commentary'},
  message(part('См. '+parish,[cite(other),cite('file:///test')]),part('Ответ',[cite(other),cite('https://user@parish.invalid/')])))
 const result=await answer('openai',data)
 assert.deepEqual(result.urls,[other])
 assert.ok(result.sourcesKnown)
 assert.equal(result.text,'См. '+parish+'\nОтвет')
})

test('Perplexity · только цитаты [n] и [web:n] по ID источников из всех шагов',async()=>{
 const data=sample({type:'search_results',results:[{id:2,url:other},{id:1,url:parish}]},
  {type:'search_results',results:[{id:7,url:other+'more'},{id:3,url:'data:,example'}]},
  message(part('Факт[7][web:2][2]. Страница [1](https://other.invalid/). Ещё [3][8].')))
 const result=await answer('perplexity',data)
 assert.equal(result.sourcesKnown,true)
 assert.deepEqual(result.urls,[other+'more',other])
 const unknown=await answer('perplexity',sample(
  {type:'search_results',results:[{id:2,url:other},{id:2,url:parish}]},message(part('Ответ[2]'))))
 assert.equal(unknown.sourcesKnown,false)
 assert.deepEqual(unknown.urls,[])
})

test('Отказ отличим от сбоя, обрыва генерации, пропуска поиска и ошибки формата',async()=>{
 for(const provider of ['openai','perplexity']){
  const result=await answer(provider,sample(message({type:'refusal',refusal:'Текст не сохраняем'})))
  assert.equal(result.absent,true)
  assert.equal(result.text,'')
  const good=sample(provider==='openai'?search:{type:'search_results',results:[]},message(part('Ответ')))
  for(const data of [null,{error:'private'},{...good,status:'incomplete'},sample(message(part('Пропущен поиск'))),sample(search,message(part(' '))),sample(search,message(part('Ответ','private')))]){
   await assert.rejects(answer(provider,data),{message:'format'})
  }
  let calls=0
  const request=async()=>{calls++;throw Error('timeout')}
  await assert.rejects(chatAnswer({provider,query,env:{},request}),{message:'format'})
  await assert.rejects(chatAnswer({provider,query,env,request}),{message:'timeout'})
  assert.equal(calls,1)
 }
 await assert.rejects(answer('__proto__',{}),{message:'provider'})
})

test('Классификатор видит исходный адрес, включая сомнительные сегменты пути',async()=>{
 const raw='https://parish.invalid/admin/../calendar.html'
 const result=await answer('openai',sample(search,message(part('Ответ',[cite(raw)]))))
 assert.deepEqual(result.urls,[raw])
})
