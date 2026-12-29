import {createHash} from 'node:crypto'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {load} from 'cheerio'
import MarkdownIt from 'markdown-it'
const md=new MarkdownIt({html:false}).disable(['image'])
function tracks(a){
 const $=load(md.render(a.body),null,false)
 const entries=[]
 function add(part,text){
  const key=createHash('sha256').update(JSON.stringify([a.id,a.body.replaceAll('\r\n','\n').trim(),part])).digest('hex')
  entries.push({name:a.id+'-'+part+'-'+key+'.mp3',label:part==='text'?'Слушать текст':'Молитва '+part,text})
 }
 add('text',$('h2,h3,p,li').filter((_,el)=>!$(el).closest('li p').length).map((_,el)=>$(el).text()).get().join('\n'))
 $('blockquote, p > em:only-child').each((_,el)=>{
  const t=$(el).text().trim()
  if(/^[«"]?(Господи,|Святые (?:равноапостольные )?Кирилл|Боже,)/i.test(t))add(entries.length,t)
 })
 return entries
}
export function audioLibrary(folder,live){
 const available=a=>tracks(a).filter(t=>existsSync(join(folder,t.name)))
 function player(a){
  return available(a).map(t=>'<label class="km-track">'+t.label+' · синтез речи<audio controls preload="none" src="/narration/'+t.name+'"></audio></label>').join('')
 }
 function serve(req,res){
  const name=req.params.name
  if(!/^(?:\d{2}|day-\d{4}-\d{2}-\d{2})-(?:text|\d+)-[a-f0-9]{64}\.mp3$/.test(name))return res.sendStatus(404)
  const a=live().find(x=>name.startsWith(x.id+'-'))
  if(!a||!available(a).some(t=>t.name===name))return res.sendStatus(404)
  res.set('Cache-Control','private, no-store').sendFile(join(folder,name))
 }
 return {player,serve}
}
export function manifest(items){
 return items.flatMap(a=>tracks(a).filter(t=>!t.name.includes('-text-')||a.id.startsWith('day-')||['01','50'].includes(a.id)).map(t=>({...t,title:a.title})))
}
