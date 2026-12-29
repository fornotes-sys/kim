import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {spawn,spawnSync} from 'node:child_process'
import {brotliCompressSync} from 'node:zlib'
import {load} from 'cheerio'
import {packets} from './check-packets.mjs'

const origin='https://editor.example.test'
const password=randomBytes(24).toString('hex')
const base={KIM_RENDER_MODE:'review',RENDER_EXTERNAL_URL:origin,KIM_PASSWORD:password,PORT:'3010'}
function home(t){
 const TMPDIR=mkdtempSync(join(tmpdir(),'kim-render-test-'))
 t.after(()=>rmSync(TMPDIR,{recursive:true,force:true}))
 return TMPDIR
}
test('Render · без HTTPS или исходных подборок редакция не запускается',t=>{
 const TMPDIR=home(t)
 for(const patch of [{RENDER_EXTERNAL_URL:'http://editor.example.test'}, {}, {KIM_PACKET_161_00:'broken'}]){
  const r=spawnSync(process.execPath,['render-editorial.mjs'],{cwd:import.meta.dirname,env:{TMPDIR,...base,...patch},encoding:'utf8',timeout:12000})
  assert.equal(r.status,1)
  assert.ok(!r.stderr.includes(password))
 }
})

async function launch(t,mode){
 const env={...base,KIM_RENDER_MODE:mode,TMPDIR:home(t)}
 for(const {file,batch} of packets){
  const packed=brotliCompressSync(readFileSync(file)).toString('base64')
  for(const [i,part] of packed.match(/.{1,12000}/g).entries())env['KIM_PACKET_'+batch.start+'_'+String(i).padStart(2,'0')]=part
 }
 const sock=createServer().listen(0,'127.0.0.1')
 await once(sock,'listening')
 env.PORT=String(sock.address().port)
 await new Promise(done=>sock.close(done))
 const server=spawn(process.execPath,['render-editorial.mjs'],{cwd:import.meta.dirname,env,stdio:['ignore','pipe','inherit']})
 t.after(async()=>{if(server.exitCode===null&&server.kill())await once(server,'exit')})
 const url='http://127.0.0.1:'+env.PORT
 const call=(path,cookie='',data)=>fetch(url+path,{method:data?'POST':'GET',body:data&&new URLSearchParams(data),headers:{cookie,origin},redirect:'manual'})
 let ready=false
 for(let i=0;i<200&&server.exitCode===null;i++){
  await new Promise(r=>setTimeout(r,100))
  if((await call('/healthz').catch(()=>undefined))?.status===200){ready=true;break}
 }
 assert.ok(ready)
 return call
}

if(packets.length===2)test('Render · 200 статей после входа, приватный просмотр без изменения базы',async t=>{
 const call=await launch(t,'review')
 const sign=await call('/admin/login','',{password,section:'articles'})
 assert.equal(sign.status,303)
 const session=sign.headers.get('set-cookie')
 assert.ok(session.includes('Secure')&&session.includes('HttpOnly'))
 const cookie=session.split(';')[0]
 for(const path of ['/admin/users','/admin/visibility','/sitemap.xml','/private/KiM-Drafts-161-200.json',packets[1].items[0].path]){
  assert.equal((await call(path,cookie)).status,404)
 }
 const card=load(await (await call('/admin/articles?id=200',cookie)).text())
 assert.ok(card('article.reading h2').text().trim())
 assert.equal(card('button[name=op],.ar-read,.ar-review,.ar-plan,form.workflow').length,0)
 const csrf=card('[name=csrf]').first().val()
 assert.ok(csrf)
 for(const op of ['read','save','approvePublish','withdraw']){
  assert.equal((await call('/admin/articles',cookie,{csrf,op,id:'200',rev:'1'})).status,403)
 }
 assert.equal((await call('/admin/visibility/indexing',cookie,{csrf,mode:'open',confirm:origin})).status,403)
 const page=await call('/admin/articles',cookie)
 assert.equal(page.headers.get('cache-control'),'no-store')
 const list=load(await page.text())
 assert.deepEqual(list('.ar-tabs a b').slice(0,5).toArray().map(el=>list(el).text()),['200','200','0','200','0'])
 assert.equal(list('#rail a').length,1)
 assert.equal((await call('/admin/exit',cookie,{csrf})).status,303)
 assert.equal((await call('/admin/articles',cookie)).status,303)
})

if(packets.length===2)test('Render · полная панель с учебными записками и закрытыми черновиками',async t=>{
 const call=await launch(t,'preview')
 const notes='/admin/notes',worship=notes+'/worship'
 for(const path of ['/admin/today','/admin/articles',notes,worship,'/admin/users']){
  const r=await call(path)
  assert.equal(r.status,303)
  assert.ok(r.headers.get('location').startsWith('/admin/login'))
  assert.match(r.headers.get('x-robots-tag'),/noindex/)
 }
 const login=(await call(notes)).headers.get('location')
 assert.equal(login,'/admin/login?section=notes')
 assert.equal(load(await (await call(login)).text())('input[name=section]').val(),'notes')
 const signed=await call('/admin/login','',{password,section:'notes'})
 assert.equal(signed.headers.get('location'),notes)
 const cookie=signed.headers.get('set-cookie').split(';')[0]
 const read=async path=>{
  const r=await call(path,cookie)
  assert.equal(r.status,200,path)
  assert.match(r.headers.get('x-robots-tag'),/noindex/)
  return load(await r.text())
 }
 const home=await read('/admin/today')
 assert.equal(home('#rail nav a').length,15)
 assert.deepEqual(home('.preview-links a').map((_,a)=>home(a).attr('href')).get(),['/admin/articles',notes])
 const list=await read('/admin/articles')
 assert.deepEqual(list('.ar-tabs a b').slice(0,5).toArray().map(el=>list(el).text()),['200','200','0','200','0'])
 const article=await read('/admin/articles?id=200')
 assert.equal(article('.ar-review,.ar-read,button[name=op],.workflow').length,0)
 const page=await read(notes)
 const csrf=page('#rail [name=csrf]').val()
 assert.equal(page('#all-notes[open] .note-item').length,10)
 assert.equal(page('#choose .entry').length,2)
 assert.equal(page('.note-item[data-state=waiting]').length,7)
 assert.equal(page('.note-item[data-state=done]').length,1)
 assert.equal(page('.sheet').length,6)
 assert.equal(page('.sheet .pick:checked').length,5)
 const row='.note-item[data-rite=forty]'
 const entry=page(row).filter((_,e)=>page(e).find('.nd-left').text().includes('37'))
 const id=entry.find('[name=selected]').val(),day=page('.nd-day [name=day]').val()
 const form={op:'done',day,csrf,key:entry.find('[name=key]').val(),scope:'selected',selected:id,returnTo:'register'}
 assert.equal((await call(worship,cookie,{...form,csrf:'invalid'})).status,403)
 assert.equal((await call(worship,cookie,form)).headers.get('location'),notes+'?day='+day+'#all-notes')
 assert.equal((await call(worship,cookie,form)).status,400)
 const updated=await read(notes)
 assert.match(updated(row+'[data-state=done] summary').text(),/4 из 40.*осталось 36/s)
 const key=updated(row+'[data-state=done] [name=key]').val()
 assert.equal((await call(worship,cookie,{...form,op:'undo',key})).status,303)
 assert.match((await read(notes))(row+' summary').text(),/3 из 40.*осталось 37/s)
 for(const path of ['/admin/articles','/admin/users','/admin/visibility/indexing','/admin/notes/delivery','/admin/mailbox','/admin/forgot','/notes','/api/questions']){
  assert.equal((await call(path,cookie,{csrf,op:'approvePublish',id:'200'})).status,403,path)
 }
 for(const path of ['/sitemap.xml','/admin/contacts.csv','/admin/reset',packets[1].items[0].path])assert.equal((await call(path,cookie)).status,404)
 assert.match(await (await call('/robots.txt')).text(),/Disallow: \//)
 assert.equal((await call('/admin/exit',cookie,{csrf})).status,303)
 assert.equal((await call(notes,cookie)).status,303)
})
