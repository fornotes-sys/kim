// Render runs this after building the checkout. Private inputs never come from Git.
import {spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {brotliDecompressSync} from 'node:zlib'
import {load} from 'cheerio'
import {inspectStore,markReady} from './render-store.mjs'
import {draftBatches,packetLimit,privateProposals} from './article-proposals.mjs'

const env=process.env
process.umask(0o077)
const fullPreview=env.KIM_RENDER_MODE==='preview'
const review=fullPreview||env.KIM_RENDER_MODE==='review'
function ensure(ok,message){if(!ok)throw Error(message)}
function renderVolume(){
 ensure(readFileSync('/proc/self/mountinfo','utf8').split('\n').some(s=>s.split(' ')[4]==='/var/data'),'Подключите постоянный диск /var/data.')
 return '/var/data/kim'
}
export async function start(volume=renderVolume){
 ensure(review||env.KIM_RENDER_MODE==='persistent','Выберите режим работы редакции.')
 const origin=env.RENDER_EXTERNAL_URL||env.KIM_ORIGIN
 ensure(origin?.startsWith('https://')&&new URL(origin).origin===origin,'Нужен адрес HTTPS.')
 if(!review){
  ensure(env.KIM_OWNER_PASSWORD&&env.KIM_OWNER_PASSWORD!==env.KIM_PASSWORD,'Нужен отдельный пароль владельца.')
  env.KIM_PASSWORD=env.KIM_OWNER_PASSWORD
  delete env.KIM_OWNER_PASSWORD
 }
 ensure(env.KIM_PASSWORD?.length>=16&&env.KIM_PASSWORD.length<=256,'Задайте пароль редакции.')
 ensure(Number.isInteger(+env.PORT)&&+env.PORT>0&&+env.PORT<=65535,'Проверьте порт.')
 env.KIM_ORIGIN=origin
 if(review){
  env.KIM_DATA=mkdtempSync(join(tmpdir(),'kim-review-'))
  env.KIM_KEY=randomBytes(32).toString('hex')
 }else{
  ensure(/^([0-9a-f]{64})$/i.test(env.KIM_KEY||''),'Задайте ключ хранилища.')
  env.KIM_DATA=volume()
 }
 const store=review?{}:inspectStore(env.KIM_DATA,Buffer.from(env.KIM_KEY,'hex'))
 const dir=mkdtempSync(join(tmpdir(),'kim-import-'))
 try{
  for(const batch of draftBatches){
   const key='KIM_PACKET_'+batch.start
   const parts=Object.keys(env).filter(k=>k.startsWith(key+'_')).sort()
   if(store.initialized){
    for(const k of parts)delete env[k]
    continue
   }
   if(!parts.length){
    ensure(!store.fresh,'Для новой базы нужны обе подборки.')
    continue
   }
   const data=parts.map(k=>env[k]).join('')
   const bytes=brotliDecompressSync(Buffer.from(data,'base64'),{maxOutputLength:packetLimit})
   privateProposals(bytes,batch)
   writeFileSync(join(dir,batch.name),bytes,{flag:'wx',mode:0o600})
   for(const k of parts)delete env[k]
  }
  const prep=spawnSync(process.execPath,[join(import.meta.dirname,'prepare-editorial.mjs')],{
   env:{KIM_DATA:env.KIM_DATA,KIM_DRAFTS_DIR:dir,KIM_MAINTENANCE:env.KIM_MAINTENANCE||'0'},encoding:'utf8',timeout:90000
  })
  ensure(prep.status===0,'Проверьте базу и наличие обеих подборок.')
  const result=JSON.parse(prep.stdout)
  ensure(result.total===200&&!result.indexing&&(!store.initialized||result.added===0),'Нарушена комплектность редакции.')
 }finally{rmSync(dir,{recursive:true,force:true})}
 const {server,editorialReady}=await import('./server.mjs?'+env.KIM_RENDER_MODE)
 if(!server.listening)await once(server,'listening')
 await checkAccess(origin,store.hasLogin)
 if(!review){
  // The initial password is never used to overwrite a changed owner login.
  if(!store.initialized)markReady(env.KIM_DATA)
  ensure(inspectStore(env.KIM_DATA,Buffer.from(env.KIM_KEY,'hex')).initialized,'Проверьте постоянный диск.')
  console.log('KiM persistent ready: '+(store.initialized?'restored, imported 0':'initialized')+', 200 article IDs, stored keys verified, private admin, noindex')
 }
 if(fullPreview)console.log('KiM preview ready: 15 sections, 200 article IDs, 10 sample notes, 2 forty-day series, login required, noindex')
 editorialReady()
 if(review)console.log('KiM ready: 200 verified article IDs, authenticated list and card 200, noindex')
}

async function checkAccess(origin,existingLogin){
 // Use an ordinary short-lived session on loopback. Never send a credential
 // outside this process's host, follow redirects, or log request bodies.
 const base='http://127.0.0.1:'+env.PORT
 const request=async(path,status,cookie='',data)=>{
  const response=await fetch(base+path,{
   method:data?'POST':'GET',headers:{origin,cookie},body:data&&new URLSearchParams(data),
   redirect:'manual',signal:AbortSignal.timeout(20000)
  })
  ensure(response.status===status&&response.headers.get('x-robots-tag')?.includes('noindex'),'Проверка доступа не пройдена: '+path)
  return response
 }
 const list='/admin/articles'
 await request(list,303)
 ensure((await (await request('/robots.txt',200)).text()).includes('Disallow: /'),'Проверьте robots.txt.')
 await request('/sitemap.xml',404)
 if(!review){
  await request('/admin/notes',303)
  await request('/admin/today',303)
  if(existingLogin)return
 }
 const login=await request('/admin/login',303,'',{password:env.KIM_PASSWORD,section:'articles'})
 const cookie=login.headers.get('set-cookie')?.split(';')[0]
 ensure(cookie&&login.headers.get('location')===list,'Проверьте вход в раздел.')
 const seen=new Set()
 let csrf=''
 for(let page=1;page<=8;page++){
  const $=load(await (await request(list+'?page='+page,200,cookie)).text())
  const rows=$('.ar-row')
  ensure(rows.length===25,'Не удалось получить полный список.')
  csrf=$('form[action="/admin/exit"] [name=csrf]').val()
  for(const el of rows)seen.add(new URL($(el).attr('href'),origin).searchParams.get('id'))
 }
 ensure(Array.from({length:200},(_,i)=>String(i+1).padStart(2,'0')).every(id=>seen.has(id)),'Неполный список статей.')
 const card=load(await (await request(list+'?id=200',200,cookie)).text())
 ensure(card('.reading h2').text().trim()&&card('.reading').text().trim().length>100,'Не удалось открыть карточку.')
 if(review)ensure(!card('.ar-review,.ar-read,button[value=approvePublish]').length,'Проверьте права на изменение.')
 if(!review){
  ensure(card('.ar-review button[value=save]').length&&card('button[value=approvePublish]').length,'Не удалось проверить права редакции.')
  const notes=load(await (await request('/admin/notes',200,cookie)).text())
  if(env.KIM_SAMPLE_NOTES==='1')ensure(notes('.note-item[data-rite=forty]').length===2,'Проверьте подготовку учебных записок.')
 }
 if(fullPreview){
  const desk=load(await (await request('/admin/today',200,cookie)).text())
  const sections=new Set(desk('#rail nav a').map((_,el)=>desk(el).attr('href')).get())
  ensure(sections.size===15&&sections.has('/admin/articles')&&sections.has('/admin/notes'),'Проверьте разделы панели.')
  await request('/admin/notes',303)
  const rows=load(await (await request('/admin/notes',200,cookie)).text())
  ensure(rows('#all-notes[open] .note-item').length===10&&rows('.note-item[data-rite=forty]').length===2&&
   rows('.note-item[data-state=done]').length===1&&rows('.note-item[data-state=waiting]').length===7&&
   rows('.note-item[data-rite=forty] summary').text().includes('осталось 37'),'Проверьте учебные записки.')
  for(const path of sections){
   if(!['/admin/articles','/admin/today','/admin/notes'].includes(path))await request(path,200,cookie)
  }
  await request('/admin/worship.js',200,cookie)
 }
 await request('/admin/exit',303,cookie,{csrf})
 await request(list,303,cookie)
}
if(import.meta.main)start().catch(e=>{
 // Do not leak credentials, article bodies, or SQL rows to deploy logs.
 console.error('KiM: редакция не запущена.',/^[А-ЯЁ]/.test(e.message)?e.message:'Проверьте параметры и файлы запуска.')
 process.exit(1)
})
