import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {load} from 'cheerio'

test('Панель, публикация и проверка копии',async t=>{
 const dir=fs.mkdtempSync(tmpdir()+'/kim-'),password=randomBytes(20).toString('hex')
 const base='http://127.0.0.1:32178'
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'32178',KIM_ORIGIN:base,KIM_DATA:dir,KIM_PASSWORD:password,KIM_KEY:randomBytes(32).toString('hex')},stdio:['ignore','pipe','inherit']})
 t.after(async()=>{if(child.kill())await once(child,'exit');fs.rmSync(dir,{recursive:true,force:true})})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('startup')})])
 let cookie='',csrf=''
 const call=(path,body,origin=base)=>fetch(base+path,{headers:{cookie,origin},redirect:'manual',method:body?'POST':'GET',body})
 const post=(s,fields,origin)=>call('/admin/'+s,new URLSearchParams({csrf,...fields}),origin)
 const read=async path=>{const r=await call(path);assert.equal(r.status,200,path);return r.text()}
 assert.equal((await call('/admin/events')).status,303)
 assert.equal((await post('login',{password},'https://example.org')).status,403)
 cookie=(await post('login',{password})).headers.get('set-cookie').split(';')[0]
 assert.equal((await post('metrics',{})).status,403)
 csrf=load(await read('/admin/merch'))('[name=csrf]').val()
 for(const s of ['merch','events','build','bank','metrics','backups'])await read('/admin/'+s)
 const before=await read('/events.html')
 const f=new FormData()
 f.set('csrf',csrf);f.set('title','Тест <script>');f.set('photo',new Blob([fs.readFileSync('../docs/assets/img/emblem-small.webp')]),'photo.webp')
 assert.equal((await call('/admin/events',f)).status,303)
 assert.equal(await read('/events.html'),before)
 const row=load(await read('/admin/events'))('a.row').first()
 const id=row.attr('href').split('=')[1],image=row.find('img').attr('src').replace('/admin/image/','/media/')
 assert.equal((await call(image)).status,404)
 const fields={id,rev:2,title:'Тест <script>',action:'publish'}
 assert.equal((await post('events',fields)).status,303)
 assert.equal((await post('events',fields)).status,400)
 assert.match(await read('/events.html'),/Тест &lt;script&gt;/)
 assert.equal((await call(image)).status,200)
 for(const [section,id] of [['merch','product0'],['build','temporary']]){
  assert.equal((await post(section,{id,rev:1,title:'Проверяем',action:'publish'})).status,303)
  assert.match(await read('/'+section+'.html'),/Проверяем/)
 }
 await post('build',{action:'fund',goal:200,raised:100})
 assert.match(await read('/'),/50%/)
 assert.equal((await post('metrics',{ga:'<script>'})).status,400)
 await post('metrics',{active:'on',ya:'123456789'})
 assert.match(await read('/'),/ym\(123456789/)
 const secret=randomBytes(24).toString('hex')
 assert.equal((await post('bank',{terminal:'example',mode:'test',secret})).status,303)
 assert.ok(!(await read('/admin/bank')).includes(secret))
 await post('backups',{})
 assert.match(await read('/admin/backups'),/Исправна/)
 const path=dir+'/backups/'+fs.readdirSync(dir+'/backups').filter(x=>x.endsWith('.sqlite')).sort().at(-1)
 assert.ok(!fs.readFileSync(path).includes(secret))
 fs.appendFileSync(path,'!')
 assert.match(await read('/admin/backups'),/Контрольная сумма не совпала/)
 await post('exit',{})
 assert.equal((await call('/admin/bank')).status,303)
})
