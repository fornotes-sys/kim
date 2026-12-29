// Проверяет только локальное приложение с одноразовой БД, без рабочих ключей и отправок.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load} from 'cheerio'
import {directory} from './navigation.mjs'

const origin='http://127.0.0.1:32181'
const dir=mkdtempSync(join(tmpdir(),'kim-preflight-'))
const child=spawn(process.execPath,['server.mjs'],{
 cwd:import.meta.dirname,stdio:['ignore','pipe','inherit'],
 env:{PORT:'32181',KIM_ORIGIN:origin,KIM_DATA:dir,KIM_KEY:randomBytes(32).toString('hex'),KIM_PASSWORD:randomBytes(20).toString('hex')}
})
const done=once(child,'exit')
const results=[]
try{
 await Promise.race([once(child.stdout,'data'),done.then(()=>{throw Error('Стенд не запустился')})])
 const pages=readdirSync(new URL('../docs/',import.meta.url)).filter(f=>f.endsWith('.html')).map(f=>'/'+f)
 const required=new Set(['/',...pages,'/materials/',...directory.map(x=>x.href.split('#')[0])])
 required.delete('/index.html')
 const checks=['/index.html','/robots.txt','/sitemap.xml','/sitemap-pages.xml','/sitemap-sections.xml','/sitemap-articles.xml','/sitemap-calendar.xml','/materials/?q=test','/molitvy/read/full-morning/','/admin/','/missing-test-page/']
 for(const path of [...required,...checks]){
  const res=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(10000)})
  const text=await res.text(),$=load(text)
  const robots=[res.headers.get('x-robots-tag'),$('meta[name=robots]').attr('content')].filter(Boolean).join(' ')
  const missing=directory.filter(d=>d.href.startsWith(path+'#')&&!$('#'+d.href.split('#')[1]).length).map(d=>d.href)
  const canonical=$('link[rel=canonical]').attr('href')
  results.push({path,status:res.status,h1:$('h1').length,canonical:canonical||null,noindex:/noindex/i.test(robots),missing})
  if(!/noindex/i.test(robots))process.exitCode=1
  if(path==='/index.html'&&(res.status!==301||res.headers.get('location')!==origin+'/'))process.exitCode=1
  if(path==='/robots.txt'&&(res.status!==200||text!=='User-agent: *\nDisallow: /\n'))process.exitCode=1
  if(path.startsWith('/sitemap')&&res.status!==404)process.exitCode=1
  if(required.has(path)&&(res.status!==200||missing.length||canonical!==origin+path||$('link[rel=canonical]').length!==1||$('h1').length!==1))process.exitCode=1
  if(path==='/materials/?q=test'&&(res.status!==200||canonical!==origin+'/materials/'))process.exitCode=1
  if(path==='/admin/'&&res.status!==303)process.exitCode=1
  if(['/molitvy/read/full-morning/','/missing-test-page/'].includes(path)&&res.status!==404)process.exitCode=1
 }
 console.log(JSON.stringify(results,null,2))
}finally{
 if(child.exitCode===null){child.kill();await done}
 rmSync(dir,{recursive:true,force:true})
}
