// E0. No deployment address, existing certificate, data directory or login is used.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {execFile,spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {promisify} from 'node:util'
import http from 'node:http'
import https from 'node:https'
import {load} from 'cheerio'
import {certificates} from './test-certificates.mjs'

const loopback='127.0.0.1'
const cwd=import.meta.dirname
const run=promisify(execFile)

async function listen(cleanup,server){
 server.listen(0,loopback)
 await once(server,'listening')
 cleanup.defer(()=>new Promise(resolve=>{
  server.close(resolve)
  server.closeAllConnections()
 }))
 return server.address().port
}

async function application(cleanup,dir,origin,secret){
 // Get the kernel-assigned port from the child, without releasing and reusing a test port.
 const boot=`
  import {subscribe} from 'node:diagnostics_channel'
  import {Socket} from 'node:net'
  function deny(){throw Error('No outbound network in the test application')}
  Socket.prototype.connect=deny
  globalThis.fetch=deny
  subscribe('tracing:net.server.listen:asyncEnd',({server})=>process.send(server.address()))
  await import('./server.mjs')
 `
 const child=spawn(process.execPath,['--input-type=module','-e',boot],{
  cwd,stdio:['ignore','ignore','inherit','ipc'],
  env:{KIM_DATA:join(dir,'data'),KIM_KEY:secret.key,KIM_PASSWORD:secret.password,
   KIM_ORIGIN:origin,KIM_TRUST_LOCAL_PROXY:'1',PORT:'0'}
 })
 const done=once(child,'exit')
 cleanup.defer(async()=>{
  if(child.exitCode===null&&child.signalCode===null)child.kill()
  await done
 })
 const [addr]=await Promise.race([
  once(child,'message',{signal:AbortSignal.timeout(20000)}),
  done.then(()=>{throw Error('Тестовый сервер не запустился')})
 ])
 assert.equal(addr.address,loopback)
 return addr.port
}

function request(port,path,{method='GET',ca,host,peer,headers={},plain=false}={}){
 const backend=plain?http:https
 return new Promise((resolve,reject)=>{
  const req=backend.request({hostname:loopback,port,path,method,agent:false,localAddress:peer,
   ca,rejectUnauthorized:true,headers:host?{...headers,host}:headers,signal:AbortSignal.timeout(10000)},res=>{
   let body=''
   res.setEncoding('utf8')
   res.on('data',part=>{body+=part})
   res.on('error',reject)
   res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}))
  })
  req.on('error',reject)
  req.end()
 })
}

test('E0 · HTTPS на loopback, закрытый сайт за одним локальным прокси',async t=>{
 await using cleanup=new AsyncDisposableStack()
 const dir=mkdtempSync(join(tmpdir(),'kim-https-'))
 cleanup.defer(()=>rmSync(dir,{recursive:true,force:true}))
 const {ca,key,cert}=certificates(dir)
 const secret={key:randomBytes(32).toString('hex'),password:randomBytes(32).toString('hex')}
 const privateValues=[...Object.values(secret),'BEGIN PRIVATE KEY']
 const containsSecret=value=>privateValues.some(s=>value.includes(s))
 const trace=[]
 let upstream
 const edge=https.createServer({key,cert},(req,res)=>{
  if(!upstream||![host,mirror].includes(req.headers.host))return res.writeHead(400).end()
  // Only the socket peer is trusted. Client-supplied forwarding headers are discarded.
  const headers={host:req.headers.host,'x-forwarded-proto':'https','x-forwarded-for':req.socket.remoteAddress}
  if(req.headers.origin)headers.origin=req.headers.origin
  const call={path:req.url,method:req.method,
   credentials:!!(req.headers.cookie||req.headers.authorization||req.headers['proxy-authorization']),
   private:containsSecret(JSON.stringify(req.headers)+req.url)}
  trace.push(call)
  req.on('data',()=>{call.hasBody=true})
  const proxy=http.request({hostname:loopback,port:upstream,path:req.url,method:req.method,headers},reply=>{
   let payload=JSON.stringify(reply.headers)
   reply.on('data',part=>{payload+=part})
   reply.on('end',()=>{call.private ||= containsSecret(payload)})
   res.writeHead(reply.statusCode,reply.headers)
   reply.pipe(res)
  })
  proxy.on('error',()=>res.destroy())
  req.pipe(proxy)
 })
 const port=await listen(cleanup,edge),host='localhost:'+port,mirror='www.'+host
 const origin='https://'+host
 upstream=await application(cleanup,dir,origin,secret)
 const plain=await listen(cleanup,http.createServer((req,res)=>{
  res.writeHead(308,{Location:origin+req.url,'X-Robots-Tag':'noindex'}).end()
 }))
 const get=(path,options={})=>request(port,path,{ca,host,...options})
 // Negative control. A normal client with no test trust root must reject this leaf.
 await assert.rejects(request(port,'/',{ca:[]}),err=>['UNABLE_TO_VERIFY_LEAF_SIGNATURE','UNABLE_TO_GET_ISSUER_CERT_LOCALLY'].includes(err.code))
 assert.equal(trace.length,0)

 // Exercise the real checkOrigin CLI. Only this process gets the ephemeral public CA.
 const probe=await run(process.execPath,['--dns-result-order=ipv4first','check-origin.mjs',origin],{
  cwd,env:{NODE_EXTRA_CA_CERTS:join(dir,'ca.pem')},timeout:60000
 })
 assert.equal(containsSecret(probe.stdout+probe.stderr),false)
 const report=JSON.parse(probe.stdout)
 assert.equal(report.origin,origin)
 assert.equal(report.ok,true)
 assert.equal(report.results.length,report.planned)
 assert.ok(trace.every(q=>q.method==='GET'&&!q.hasBody&&!q.credentials&&!q.private))
 assert.deepEqual(trace.map(q=>q.path),report.results.map(q=>q.path))
 assert.ok(!trace.some(q=>q.path==='/admin/login'))
 assert.equal(report.results.filter(r=>r.path.startsWith('/sitemap')&&r.status===404).length,5)
 for(const path of ['/','/materials/'])assert.equal(trace.filter(q=>q.path===path).length,2)
 t.diagnostic('checkOrigin · '+report.planned+' запросов HTTPS без авторизации, cookies и переходов')

 const path='/calendar.html?date=2027-01-07'
 const redirect=await request(plain,path,{plain:true})
 assert.equal(redirect.status,308)
 assert.equal(redirect.headers['x-robots-tag'],'noindex')
 assert.equal(redirect.headers.location,origin+path)
 for(const [url,alias,target] of [[path,mirror,path],['/index.html?from=link',host,'/?from=link'],['/materials',host,'/materials/']]){
  const r=await get(url,{host:alias})
  assert.equal(r.status,301,url)
  assert.equal(r.headers.location,origin+target)
  assert.equal(r.headers['x-robots-tag'],'noindex')
 }
 for(const url of ['/','/',path,'/contacts.html','/documents.html']){
  const r=await get(url)
  assert.equal(r.status,200,url)
  assert.equal(r.headers['x-robots-tag'],'noindex')
  assert.equal(r.headers['cache-control'],'no-cache')
  assert.equal(r.headers['set-cookie'],undefined)
  const $=load(r.body)
  assert.equal($('head link[rel=canonical]').length,1)
  assert.equal($('head link[rel=canonical]').attr('href'),origin+url)
  assert.equal($('form[action="/api/questions"],form[action="/subscribe"],script[src="/notes.js"],[data-stats]').length,0)
  if(url==='/')assert.equal($('[data-q-form][method=dialog]').length,1)
 }
 const login=await get('/admin/')
 assert.equal(login.status,303)
 assert.equal(login.headers.location,'/admin/login')
 assert.equal(login.headers['cache-control'],'no-store')
 assert.equal(login.headers['x-content-type-options'],'nosniff')
 assert.match(login.headers['content-security-policy'],/frame-ancestors 'none'/)
 const robots=await get('/robots.txt')
 assert.equal(robots.headers['cache-control'],'no-store')
 assert.equal(robots.body,'User-agent: *\nDisallow: /\n')
 const map=await get('/sitemap.xml')
 assert.equal(map.status,404)
 assert.equal(map.headers['x-robots-tag'],'noindex')
 assert.equal(map.headers['cache-control'],'no-store')
 assert.doesNotMatch(map.body,/<urlset|<sitemapindex/)
 for(const url of ['/api/questions','/notes','/subscribe','/confirm/sample','/confirm/visit/sample']){
  const r=await get(url,{method:'POST',headers:{origin}})
  assert.equal(r.status,503,url)
  assert.equal(r.headers['cache-control'],'no-store',url)
  assert.equal(r.headers['x-robots-tag'],'noindex',url)
 }
 // No mail or personal data. Changing a client header must not reset the socket peer's quota.
 const remind=(i,peer)=>get('/visit/remind/sample',{method:'POST',peer,
  headers:{origin,'X-Forwarded-For':'192.0.2.'+i}})
 for(let i=1;i<=10;i++)assert.equal((await remind(i,loopback)).status,503)
 assert.equal((await remind(11,loopback)).status,429)
 assert.equal((await remind(11,'127.0.0.2')).status,503)
 assert.ok(trace.every(q=>!q.hasBody&&!q.credentials&&!q.private))
})
