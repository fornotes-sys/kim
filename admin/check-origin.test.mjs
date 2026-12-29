import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {checkOrigin} from './check-origin.mjs'

test('E0 · требуется явный основной адрес без путей, логина и параметров',async()=>{
 for(const bad of [undefined,'http://parish.invalid','https://user@parish.invalid','https://parish.invalid/path','https://parish.invalid/?q=1','https://parish.invalid/#a']){
  await assert.rejects(checkOrigin(bad),/HTTPS/)
 }
})

async function stand(t,broken){
 let hits=0
 const calls=[]
 const server=createServer((req,res)=>{
  const path=req.url
  calls.push([path,req.method,req.headers.cookie,req.headers.authorization])
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('Set-Cookie','test=1')
  if(path==='/admin/'||path==='/index.html'){
   res.statusCode=path==='/admin/'?303:301
   if(path==='/admin/')res.setHeader('Location',broken?'/wrong-page':'/admin/login')
   else if(!broken)res.setHeader('Location',origin+'/')
   return res.end()
  }
  if(path==='/robots.txt')return res.end('User-agent: *\r\nDisallow: /\r\n'+(broken?'Allow: /':''))
  if(path.endsWith('.xml')||path.includes('full-morning')){
   res.statusCode=broken?200:404
   return res.end('private-text')
  }
  if(path==='/'&&++hits===2&&broken)res.removeHeader('X-Robots-Tag')
  const url=broken&&path==='/contacts.html'?'/':path
  res.end('<head><link rel="canonical" href="'+origin+url+'"></head><h1>private-text</h1>')
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const origin='http://127.0.0.1:'+server.address().port
 const report=await checkOrigin(origin+'/')
 assert.equal(report.results.length,report.planned)
 assert.ok(calls.every(([,method,cookie,auth])=>method==='GET'&&!cookie&&!auth))
 assert.ok(!calls.some(([path])=>['/admin/login','/wrong-page'].includes(path)))
 assert.ok(!JSON.stringify(report).includes('private-text'))
 return report
}

test('E0 · закрытый стенд, без входа, cookies и переходов',async t=>{
 const report=await stand(t,false)
 assert.ok(report.ok)
 assert.equal(report.results.filter(r=>r.path==='/').length,2)
 assert.equal(report.results.filter(r=>r.path.endsWith('.xml')).length,5)
})

test('E0 · потеря заголовка при повторе, неверные адреса, открытая карта и черновик',async t=>{
 const report=await stand(t,true)
 assert.equal(report.ok,false)
 assert.deepEqual(report.results.filter(r=>r.errors.length).map(r=>r.path),[
  '/contacts.html','/index.html','/admin/','/molitvy/read/full-morning/','/robots.txt',
  '/sitemap.xml','/sitemap-pages.xml','/sitemap-sections.xml','/sitemap-articles.xml','/sitemap-calendar.xml','/'
 ])
})
