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

if(packets.length===2)test('Render · 200 статей после входа, приватный просмотр без изменения базы',async t=>{
 const env={...base,TMPDIR:home(t)}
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
