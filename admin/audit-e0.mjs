import {load} from 'cheerio'
import {readdirSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const dir=new URL('../docs/',import.meta.url)
const pages=readdirSync(dir).filter(x=>x.endsWith('.html')).sort()
const targets=new Set(pages)
const rows=pages.map(file=>{
 const buf=readFileSync(new URL(file,dir))
 const $=load(buf)
 const links=new Set()
 $('a[href]').each((_,a)=>{
  const u=new URL($(a).attr('href'),'https://example.test/'+file)
  if(u.origin!=='https://example.test')return
  const path=u.pathname.slice(1)||'index.html'
  if(!path.endsWith('.html'))return
  links.add(path)
  if(!targets.has(path)){console.error(file,'→',path);process.exitCode=1}
 })
 return {file,title:$('title').text().trim(),h1:$('h1').length,description:!!$('meta[name=description]').attr('content'),
 canonical:$('link[rel=canonical]').attr('href')||null,bytes:buf.length,sha256:createHash('sha256').update(buf).digest('hex'),links:[...links].sort()}
})
console.log(JSON.stringify(rows,null,2))
