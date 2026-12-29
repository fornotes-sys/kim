import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {load} from 'cheerio'
import express from 'express'
import {articles} from './articles.mjs'
import {searchDirectory} from './navigation.mjs'
import {portal,search} from './portal.mjs'
import {renderPage} from './site.mjs'
import {publicPath} from './topics.mjs'

test('Поиск · разделы считаются и до первого выпуска, и вместе с материалами',async t=>{
 const app=express(),rows=[]
 const pageHTML=page=>renderPage(page,[],{},{},false,false)
 portal({app,origin:'https://parish.invalid',indexable:false,
  editorial:{live:()=>rows,render:()=>''},pageHTML})
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 async function find(q){
  const res=await fetch('http://127.0.0.1:'+server.address().port+'/materials/?q='+encodeURIComponent(q))
  assert.equal(res.status,200)
  assert.equal(res.headers.get('x-robots-tag'),'noindex')
  const $=load(await res.text())
  const hits=$('main a.km-result,main nav[aria-label="Разделы портала"] a')
  assert.equal($('[data-count] span').text(),'Найдено — '+hits.length)
  assert.equal($('form[action="/materials/request-topic"]').length,hits.length?0:1)
  return hits.map((_,a)=>$(a).attr('href')).get()
 }
 assert.deepEqual(await find('Телефон, Шушары'),['/contacts.html'])
 assert.deepEqual(await find('улице Евгения Котова'),['/contacts.html#route'])
 assert.deepEqual(await find('распечатать записку'),['/prayer.html'])
 assert.deepEqual(await find('несуществующаяфраза'),[])
 assert.deepEqual(await find('контакты'),['/contacts.html'])
 rows.push({id:'01',title:'Контакты',body:'',answer:'Ответ',path:'/molitvy/o-zdravii/'})
 assert.deepEqual(await find('контакты'),['/molitvy/o-zdravii/','/contacts.html'])
})

test('Поиск · целевые страницы контрольной карты доступны при полном наборе статей',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 // Only this test passes the full editorial plan to search. Nothing is published.
 const rows=articles(db,assert.ok).view({}).missing.filter(a=>Number(a.id)>0)
 const controls=readFileSync(new URL('../project/search-map.tsv',import.meta.url),'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(s=>s.split('\t')).filter(r=>r[8])
 assert.equal(controls.length,30)
 for(const [,query,,,,,entry] of controls){
  const target=entry==='index.html'?'/':entry.startsWith('/')?entry:'/'+entry
  const guides=search(searchDirectory,query).map(a=>a.href)
  const paths=[...guides,...search(rows,query).map(publicPath)]
  assert.ok(paths.some(link=>link.split('#')[0]===target),query)
 }
})
