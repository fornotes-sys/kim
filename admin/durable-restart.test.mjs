import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {brotliCompressSync} from 'node:zlib'
import {load} from 'cheerio'
import {packets} from './check-packets.mjs'
import {revision} from './privacy.mjs'

const origin='https://parish.example.test'
const cwd=import.meta.dirname
const complete=packets.length===2
const boot="import {start} from './render-editorial.mjs'; await start(()=>process.env.KIM_DATA)"
const launch=['--input-type=module','-e',boot]
const preview=randomUUID()

// Run the real routes on loopback. No external traffic or production credentials.
async function run(env,section,work){
 const sock=createServer().listen(0,'127.0.0.1')
 await once(sock,'listening')
 const port=String(sock.address().port)
 await new Promise(done=>sock.close(done))
 const args=complete?launch:['--input-type=module','-e',"import './server.mjs?persistent'"]
 const first=!existsSync(join(env.KIM_DATA,'.editorial-ready'))
 const child={...env,PORT:port}
 if(complete){
  child.KIM_OWNER_PASSWORD=first?env.KIM_PASSWORD:randomUUID()
  child.KIM_PASSWORD=preview
  if(first)for(const {file,batch} of packets){
   const data=brotliCompressSync(readFileSync(file)).toString('base64')
   for(const [i,part] of data.match(/.{1,12000}/g).entries())child['KIM_PACKET_'+batch.start+'_'+String(i).padStart(2,'0')]=part
  }
 }
 const server=spawn(process.execPath,args,{cwd,env:child,stdio:['ignore','pipe','ignore']})
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Сервер остановился до запуска')})])
  const request=async (path,status,body,cookie='')=>{
   const res=await fetch('http://127.0.0.1:'+port+path,{
    method:body?'POST':'GET',headers:{origin,cookie},body:body&&new URLSearchParams(body),
    redirect:'manual',signal:AbortSignal.timeout(15000)
   })
   assert.equal(res.status,status,path)
   assert.ok(res.headers.get('x-robots-tag')?.includes('noindex'))
   return res
  }
  if(complete){
   let ready=false
   for(let i=0;i<200&&server.exitCode===null;i++){
    const res=await fetch('http://127.0.0.1:'+port+'/healthz')
    if(res.status===200){ready=true;break}
    await new Promise(resolve=>setTimeout(resolve,50))
   }
   assert.ok(ready)
   await request('/admin/login',401,{password:preview,section})
  }
  const entry='/admin/'+section
  const redirect=(await request(entry,303)).headers.get('location')
  assert.equal(redirect,'/admin/login?section='+section)
  const form=load(await (await request(redirect,200)).text())
  const target=form('form[action="/admin/login"] input[type=hidden][name=section]').val()
  assert.equal(target,section)
  const login=await request('/admin/login',303,{password:env.KIM_PASSWORD,section:target})
  assert.equal(login.headers.get('location'),entry)
  const cookie=login.headers.get('set-cookie').split(';')[0]
  const get=async path=>load(await (await request('/admin/'+path,200,null,cookie)).text())
  const opened=await get(section)
  if(section==='notes')assert.equal(opened('.note-item').length,10)
  const list=section==='articles'?opened:await get('articles'),csrf=list('#rail [name=csrf]').val()
  assert.ok(csrf)
  const post=(path,body,status=303)=>request('/admin/'+path,status,{csrf,...body},cookie)
  const today=await get('today')
  for(const path of ['articles','notes'])assert.equal(today('.preview-links a[href="/admin/'+path+'"]').length,1)
  const visibility=await get('visibility')
  assert.ok(visibility('main').text().includes('индексация заблокирована'))
  assert.equal(visibility('form[action="/admin/visibility/indexing"],button[name=mode][value=open]').length,0)
  await post('visibility/indexing',{mode:'open',confirm:origin},403)
  for(const path of ['/api/questions','/notes','/subscribe','/subscribe/manage','/confirm/sample','/unsubscribe/sample',
   '/visit/remind/sample','/confirm/visit/sample','/materials/request-topic','/materials/feedback',
   '/api/donations/notify','/api/max/priest']){
   await request(path,503,{})
  }
  const home=load(await (await request('/',200)).text())
  assert.equal(home('form[action="/api/questions"],form[action="/subscribe"],script[src="/notes.js"]').length,0)
  await work({list,get,post,request})
  assert.match(await (await request('/robots.txt',200)).text(),/Disallow: \//)
  await request('/sitemap.xml',404)
 }finally{
  if(server.exitCode===null&&server.signalCode===null){
   const stopped=once(server,'exit')
   server.kill()
   await stopped
  }
 }
}

test('Render · правка, согласование, выпуск и поминовение сохраняются при двух перезапусках',async t=>{
 const root=mkdtempSync(join(tmpdir(),'kim-restart-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const data=join(root,'state')
 const env={KIM_RENDER_MODE:'persistent',KIM_SAMPLE_NOTES:'1',KIM_DATA:data,KIM_ORIGIN:origin,KIM_FORMS_REVISION:revision,
  KIM_KEY:randomBytes(32).toString('hex'),KIM_PASSWORD:randomUUID()}
 const source=JSON.parse(readFileSync(new URL('../project/next/family.json',import.meta.url),'utf8')).find(r=>r.id==='101')
 const {id,path,title,answer,seo}=source,card='articles?id='+id
 const marker='Проверочная правка после чтения'
 const edit={id,title,answer,seo,body:source.body+'\n\n'+marker,author:'Учебный автор',reviewer:'Учебная подпись',
  sourceNote:'Учебный источник',rightsNote:'Учебное основание',responsible:'Учебный сотрудник',
  verified:'yes',rightsOK:'yes',linksOK:'yes',reviewDate:'2099-12-30'}
 const row='.note-item[data-rite=forty]'
 const active=$=>$(row).filter((_,r)=>$(r).find('[name=selected]').val()==='DEMO-001')
 let day
 // A failed initial import must leave the disk free for a retry.
 const init={...env,KIM_OWNER_PASSWORD:randomUUID(),PORT:'3010'}
 for(const args of [launch,['server.mjs']]){
  const rejected=spawnSync(process.execPath,args,{cwd,env:init,encoding:'utf8',timeout:10000})
  assert.equal(rejected.status,1)
  assert.match(rejected.stderr,args===launch?/нужны обе подборки/:/На Render запустите/)
  assert.equal(existsSync(join(data,'kim.sqlite')),false)
 }
 await run(env,'articles',async({list,get,post,request})=>{
  if(!complete)await post('articles',{op:'import',batch:'all',ids:list('form.ar-all [name=ids]').val()})
  await post('articles',{...edit,op:'save',rev:1})
  await request(path,404)
  const initial=await get('notes')
  day=initial('.nd-day [name=day]').val()
  const key=active(initial).find('[name=key]').val()
  assert.ok(key&&day)
  await post('notes/worship',{day,key,op:'print'})
  const marked=active(await get('notes?day='+day))
  assert.ok(marked.find('.nd-paper').text().includes('Отмечена'))
  assert.ok(marked.find('.nd-status').text().includes('осталось 37'))
  await post('notes/worship',{day,key:marked.find('[name=key]').val(),op:'done',scope:'selected',selected:'DEMO-001'})
 })

 const checkMarks=async({list,get})=>{
  assert.equal(list('.ar-tabs a b').first().text(),complete?'200':'124')
  const rows=await get('notes?day='+day),entry=active(rows)
  assert.equal(rows('.note-item').length,10)
  assert.equal(entry.attr('data-state'),'done')
  assert.ok(entry.find('.nd-paper').text().includes('Отмечена'))
  assert.ok(entry.find('.nd-status').text().includes('осталось 36'))
  assert.ok(entry.find('.nd-status').text().includes('4 из 40'))
 }
 await run(env,'notes',async session=>{
  await checkMarks(session)
  const draft=await session.get(card)
  assert.equal(draft('form.ar-review [name=rev]').val(),'2')
  assert.ok(draft('form.ar-review [name=body]').val().includes(marker))
  await session.request(path,404)
  await session.post('articles',{...edit,op:'approvePublish',rev:2})
 })
 await run(env,'articles',async session=>{
  await checkMarks(session)
  const approved=await session.get(card)
  assert.ok(approved('.ar-options .ar-ok').text().includes('Согласована'))
  const article=load(await (await session.request(path,200)).text())
  assert.ok(article('.km-text').text().includes(marker))
  assert.ok(article('.km-by').text().includes(edit.reviewer))
  assert.ok(!article('body').text().includes(edit.sourceNote))
 })
})
