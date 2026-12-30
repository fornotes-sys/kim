import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import {DatabaseSync} from 'node:sqlite'
import {once} from 'node:events'
import {load} from 'cheerio'
import {proofDesk,proofItems,renderProof,changes} from './proof.mjs'
import {reviewDesk} from './review-desk.mjs'

const secret='PRIVATE_TEST_MARKER'
const base={title:'Проверка',body:'Текст',rev:1,author:secret,readers:[secret],reviewer:secret,sourceNote:secret}
const article={...base,id:'101',categories:[{title:'Тема'}],stage:'draft'}
const issue={...base,id:'V01',version:2,series:'Беседы',date:'2027-01-03',brief:secret,reading:'Чтение'}
test('Вычитка · изолированный файл без учётных данных и исполняемых вставок',()=>{
 const body='</script><img src=x onerror=alert(1)> & [источник](https://example.org/)'
 const items=proofItems([{...article,body},{...article,stage:'archive'},{...article,id:'prayerbook'}],[issue,{...issue,body:' '}],()=>({basis:'Справка',phrase:secret}))
 assert.equal(items.length,2)
 const html=renderProof(items,'2026-12-30')
 assert.equal(html.includes(secret),false)
 const $=load(html)
 assert.equal($('script').length,2)
 assert.equal($('img,link,iframe,script[src],form').length,0)
 assert.match($('meta[http-equiv]').attr('content'),/connect-src 'none'/)
 assert.match($('meta[name=robots]').attr('content'),/noindex/)
 const data=JSON.parse($('#packet').text())
 assert.equal(data.items[0].body,body)
 assert.deepEqual(data.items[0].sources,['Справка','https://example.org/'])
 assert.equal(data.items[1].version,2)
})
test('Вычитка · чтение не меняет отпечаток, изменения текста, даты и версии меняют',()=>{
 const token=(a,s)=>proofItems([{...article,...a}],[{...issue,...s}]).map(i=>i.token)
 const [a,s]=token()
 assert.deepEqual([a,s],token({read:true},{read:true}))
 assert.notEqual(a,token({body:'Другое'})[0])
 assert.notEqual(a,token({scheduled:true})[0])
 assert.notEqual(s,token({}, {date:'2027-01-04'})[1])
 assert.notEqual(s,token({}, {rev:5})[1])
 assert.deepEqual(changes('А🙂Б','А😉Б'),[['А','🙂','Б'],['А','😉','Б']])
 assert.deepEqual(changes('А','БА'),[['','','А'],['','Б','А']])
})
test('Вычитка · доступ, защита формы, одна карточка, все страницы отбора и смена списка',async t=>{
 const db=new DatabaseSync(':memory:'),app=express(),admin=express.Router()
 const user={email:'test@example.invalid',csrf:'test'}
 let permissions=['articles']
 const staff={view:()=>({can:k=>permissions.includes(k)})}
 app.use('/admin',express.urlencoded({extended:false}),(req,res,next)=>{req.user=user;next()},admin)
 const rows=Array.from({length:26},(_,i)=>({...article,id:String(101+i)}))
 const desk=proofDesk({admin,staff,db,editorial:{progress:()=>rows},editions:{queue:()=>[issue]}})
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>{server.close();db.close()})
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/admin/articles/proof'
 const q={filter:'all',type:'articles'}
 const summary=()=>desk.summary(user,reviewDesk(rows,[issue],q))
 assert.equal(summary(),null)
 assert.equal((await fetch(url)).status,403)
 permissions.push('editArticles')
 const scope=summary().manifest
 const post=over=>fetch(url+'/download',{method:'POST',redirect:'manual',body:new URLSearchParams({...q,csrf:'test',scope,pick:'all',...over})})
 assert.equal((await post({csrf:'x'})).status,403)
 assert.equal((await post({type:'unknown'})).status,303)
 assert.equal((await post({pick:'series/V01'})).status,303)
 const download=async pick=>{
  const r=await post({pick})
  assert.equal(r.status,200)
  assert.match(r.headers.get('content-disposition'),/^attachment/)
  assert.match(r.headers.get('content-type'),/^application\/octet-stream/)
  assert.match(r.headers.get('cache-control'),/no-store/)
  return JSON.parse(load(await r.text())('#packet').text()).items
 }
 assert.equal((await download('all')).length,26)
 assert.deepEqual((await download('article/102')).map(i=>i.id),['102'])
 rows.pop()
 assert.equal((await post({})).status,303)
 permissions=['priestArticles']
 assert.equal((await post({})).status,403)
 permissions.push('articles')
 assert.equal(summary().count,25)
})
