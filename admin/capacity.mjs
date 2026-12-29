import {revision} from './privacy.mjs'
// Fixed loopback targets, disposable data. No credentials or external endpoints accepted.
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes,createDecipheriv} from 'node:crypto'
import http from 'node:http'
import https from 'node:https'
import {certificates} from './test-certificates.mjs'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir,cpus,availableParallelism} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
const ticks=process.platform==='linux'?Number(execFileSync('getconf',['CLK_TCK'])):0
function used(pid){if(!ticks)return 0; const stat=readFileSync('/proc/'+pid+'/stat','utf8').split(' ');return (Number(stat[13])+Number(stat[14]))/ticks}
const seconds=process.argv.includes('--short')?5:process.argv.includes('--compare')?90:900
const limit=process.execArgv.filter(x=>/^--max-old-space-size=(4096|8192)$/.test(x))
const secret=()=>randomBytes(32).toString('hex')
const paths=['/','/calendar.html','/materials/','/questions.html','/build.html']
const tls=process.argv.includes('--https'),cookies=process.argv.includes('--cookies'),catalog=process.argv.includes('--catalog')
const rateFlag=process.argv.slice(2).find(arg=>arg.startsWith('--rate='))
if(rateFlag&&!/^--rate=(10|30|100)$/.test(rateFlag))throw Error('Use --rate=10, --rate=30 or --rate=100')
const rates=rateFlag?[Number(rateFlag.slice(7))]:cookies?[10]:[10,30,100]
const local='127.0.0.1'

// Only the test server and generated questions in this temporary database are accessible.
function savedQuestions(db,key,total){
 const expected=new Set(Array.from({length:total},(_,i)=>'Проверка '+i))
 const rows=db.prepare('SELECT payload FROM questions').all()
 let unexpected=0
 for(const {payload} of rows){
  const bytes=Buffer.from(payload,'base64')
  const cipher=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),bytes.subarray(0,12))
  cipher.setAuthTag(bytes.subarray(-16))
  const item=JSON.parse(Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()]).toString())
  if(item.visibility!=='private'||item.consent!==revision||!expected.delete(item.question))unexpected++
 }
 return {saved:rows.length,missing:expected.size,unexpected}
}

async function startEdge(dir,backend){
 const {key,cert,ca}=certificates(dir)
 const pool={keepAlive:true,maxSockets:8,maxFreeSockets:4,timeout:3000}
 const upstreamPool=new http.Agent(pool)
 const edge=https.createServer({key,cert},(req,res)=>{
  const headers={host:local+':'+edge.address().port,'x-forwarded-proto':'https','x-forwarded-for':req.socket.remoteAddress}
  for(const name of ['origin','content-type','content-length','cookie'])if(req.headers[name])headers[name]=req.headers[name]
  const proxy=http.request({agent:upstreamPool,hostname:local,port:backend,path:req.url,method:req.method,headers},upstream=>{
   res.writeHead(upstream.statusCode,upstream.headers)
   upstream.pipe(res)
  })
  proxy.on('error',()=>res.destroy())
  req.pipe(proxy)
 })
 edge.listen(0,local)
 await once(edge,'listening')
 const origin='https://'+local+':'+edge.address().port
 // Bound live connections and retire idle ones before the server keep-alive timeout.
 // The client-side queue is included in end-to-end timings. Never retry a failed request.
 const agent=new https.Agent({...pool,ca,rejectUnauthorized:true})
 function request(path,options){
  return new Promise((resolve,reject)=>{
   const headers={...options.headers}
   if(options.body)headers['content-type']='application/x-www-form-urlencoded'
   const req=https.request(origin+path,{agent,headers,method:options.method,signal:options.signal},res=>{
    const chunks=[]
    res.on('data',part=>chunks.push(part))
    res.on('error',reject)
    res.on('end',()=>resolve({status:res.statusCode,headers:new Headers(res.headers),text:()=>Buffer.concat(chunks).toString()}))
   })
   req.on('error',reject)
   req.end(options.body?.toString())
  })
 }
 return {origin,request,close(){agent.destroy();upstreamPool.destroy();edge.close();edge.closeAllConnections()}}
}
// Keep only the route, ID and approximate size of each article. No manuscript,
// private database or release command is used as the server's test content.
const marker='Учебная карточка '
async function sampleCatalog(dir){
 const {articles}=await import('./articles.mjs')
 const db=new DatabaseSync(join(dir,'kim.sqlite'))
 try{
  const catalog=articles(db,ok=>{if(!ok)throw Error('Invalid sample catalog')})
  const seeds=catalog.view({}).missing.filter(a=>Number(a.id)>0)
  if(seeds.length!==100)throw Error('Expected 100 routes')
  const insert=db.prepare('INSERT INTO article_versions VALUES(?,1,?,?,1,?,?)')
  const release=db.prepare('INSERT INTO article_releases VALUES(?,?,1,1,?,NULL)')
  const repeat=n=>'Нагрузочная проверка раздела. '.repeat(Math.ceil(n/24)).slice(0,n)
  db.exec('BEGIN')
  for(const a of seeds){
   const title=marker+a.id
   const doc={id:a.id,path:a.path,type:a.type,next:a.next,title,seo:title,body:repeat(a.body.length),
    answer:repeat(a.answer.length),author:'Тест',reviewer:'Тест',checked:1}
   insert.run(a.id,'approved','fixture',JSON.stringify(doc),'')
   release.run('test-'+a.id,a.id,'fixture')
  }
  db.exec('COMMIT')
  if(catalog.live().length!==100)throw Error('Incomplete sample catalog')
 }finally{db.close()}
}
async function measure(rate,form=false){
 const dir=mkdtempSync(join(tmpdir(),'kim-load-'))
 const port=(catalog?39300:tls?39100:38500)+rate,key=secret()
 let edge,child,done
 try{
  if(catalog&&!form)await sampleCatalog(dir)
  edge=tls?await startEdge(dir,port):null
  const origin=edge?.origin||'http://'+local+':'+port
  child=spawn(process.execPath,[...limit,'--import','./mock-mail.mjs','server.mjs'],{cwd:import.meta.dirname,stdio:['ignore','pipe','inherit'],
  env:{KIM_TRUST_LOCAL_PROXY:tls?'1':'0',KIM_FORMS_REVISION:revision,SMTP_HOST:'localhost',SMTP_USER:'test',SMTP_PASS:'test',SMTP_FROM:'site@example.test',PORT:String(port),KIM_DATA:dir,KIM_KEY:key,KIM_PASSWORD:secret(),KIM_ORIGIN:origin}})
  done=once(child,'exit')
  await Promise.race([once(child.stdout,'data'),done.then(()=>{throw Error('startup')})])
  const times=[],pending=new Set(),total=form?15:seconds*rate
  const failures={}
  let errors=0,bytes=0
  function fail(path,reason){
   const code=path+' '+reason
   failures[code]=(failures[code]||0)+1
   errors++
  }
  const initial=used(child.pid),start=performance.now()
  async function send(i,at){
   const path=form?'/api/questions':paths[i%paths.length]
   try{
    const options=form?{method:'POST',headers:{origin},body:new URLSearchParams({consent:revision,email:'test@example.test',question:'Проверка '+i,topic:'Другое','q-visibility':'private'})}:{}
    if(!form&&cookies)options.headers={cookie:'kim_stats='+revision+'.no'}
    const config={...options,signal:AbortSignal.timeout(5000),redirect:'manual'}
    const res=edge?await edge.request(path,config):await fetch(origin+path,config)
    const body=await res.text()
    bytes+=Buffer.byteLength(body)
    if(res.status!==(form?201:200))fail(path,'HTTP '+res.status)
    else if(res.headers.get('x-robots-tag')!=='noindex')fail(path,'indexing')
    else if(!body.includes(form?'"received":true':'<h1'))fail(path,'body')
    else if(catalog&&path==='/materials/'&&!body.includes(marker))fail(path,'catalog')
   }catch(error){fail(path,error.cause?.code||error.code||error.name)}
   times.push(performance.now()-at)
  }
  for(let i=0;i<total;i++){
   const at=start+i*1000/rate
   const delay=at-performance.now()
   if(delay>0)await sleep(delay)
   const work=send(i,at)
   pending.add(work)
   work.finally(()=>pending.delete(work))
  }
  await Promise.all(pending)
  const elapsed=(performance.now()-start)/1000
  const cpu=used(child.pid)-initial
  const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
  let saved
  try{saved=savedQuestions(db,key,form?total:0)}finally{db.close()}
  times.sort((a,b)=>a-b)
  const result={rate,form,total,elapsed:+elapsed.toFixed(2),errors,failures,bytes,p95:+times[Math.ceil(total*.95)-1].toFixed(2),...saved,cpu:ticks?+(cpu*100/elapsed).toFixed(2):null}
  console.log(JSON.stringify(result))
  if(errors/total>=.005||(!form&&result.p95>=500)||saved.unexpected||saved.missing||result.cpu>70)process.exitCode=1
 }finally{
  edge?.close()
  if(child){child.kill();await done}
  rmSync(dir,{recursive:true,force:true})
 }
}
console.log(JSON.stringify({version:process.version,platform:process.platform,cpu:cpus()[0].model,logical:cpus().length,available:availableParallelism(),limit,seconds,tls,cookies,catalogSize:catalog?100:0,rates,paths}))
await Promise.all(rates.map(n=>measure(n)))
for(const n of [1,5])await measure(n,true)
