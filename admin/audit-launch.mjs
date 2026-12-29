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
 const checks=new Map([
  ['/index.html',301],['/robots.txt',200],['/sitemap.xml',404],['/sitemap-pages.xml',404],
  ['/sitemap-sections.xml',404],['/sitemap-articles.xml',404],['/sitemap-calendar.xml',404],
  ['/materials/?q=test',200],['/molitvy/read/full-morning/',404],['/admin/',303],['/missing-test-page/',404]
 ])
 for(const path of [...required,...checks.keys()]){
  const res=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(10000)})
  const body=await res.text()
  const $=load(body)
  const noindex=/\bnoindex\b/i.test(res.headers.get('x-robots-tag')||'')
  const missing=directory.filter(d=>d.href.startsWith(path+'#')&&!$('#'+d.href.split('#')[1]).length).map(d=>d.href)
  const canonical=$('link[rel=canonical]').attr('href')
  const h1=$('h1').length
  const ok=noindex&&res.status===(checks.get(path)??200)&&!missing.length&&
   (path!=='/index.html'||res.headers.get('location')===origin+'/')&&
   (path!=='/robots.txt'||body.trim()==='User-agent: *\nDisallow: /')&&
   (res.status!==200||path==='/robots.txt'||(h1===1&&$('link[rel=canonical]').length===1&&canonical===origin+path.split('?')[0]))
  results.push({path,status:res.status,h1,canonical:canonical||null,noindex,missing,ok})
  if(!ok)process.exitCode=1
 }
 console.log(JSON.stringify(results,null,2))
}finally{
 if(child.exitCode===null){child.kill();await done}
 rmSync(dir,{recursive:true,force:true})
}
