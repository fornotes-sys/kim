import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {compile} from 'ejs'
import {readings} from './readings.mjs'
import {publicPath,topics} from './topics.mjs'
import {prayerRows} from './prayerbook.mjs'

const template=compile(readFileSync(join(import.meta.dirname,'status.ejs'),'utf8'))
const xmlHeader='<?xml version="1.0" encoding="UTF-8"?>'
const ns='http://www.sitemaps.org/schemas/sitemap/0.9'
const escapeXML=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const publicSections=['materials','kalendar','treby','molitvy','pominovenie','prosveshchenie','vera']
const statusText={
 404:['Страница не найдена','Возможно, ссылка устарела. Попробуйте найти нужный раздел в материалах прихода.'],
 500:['Не удалось открыть страницу','Попробуйте зайти немного позже. Если вы отправляли сообщение, уточните в приходе, дошло ли оно.'],
 503:['На сайте идут работы','Загляните чуть позже. Если вопрос срочный, позвоните в приход.']
}
export function statusPage(res,code){
 const [title,message]=statusText[code]
 if(code===503)res.set('Retry-After','900')
 return res.status(code).set({'Cache-Control':'no-store','X-Robots-Tag':'noindex'}).type('html').send(template({code,title,message}))
}

export function indexing({origin,get,maintenance}){
 const https=origin.startsWith('https://')
 const configured=()=>https&&get('seo').approvedOrigin===origin
 return {configured,open:()=>!maintenance&&configured(),view:()=>({https,origin,maintenance,configured:configured()})}
}
export function seoControls({admin,policy,origin,save,staff,check}){
 admin.post('/visibility/indexing',(req,res)=>{
  if(!req.user.primary||req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  const {mode,confirm}=req.body
  check(['open','closed'].includes(mode),'Выберите режим индексации')
  if(mode==='open'){
   const state=policy.view()
   check(state.https&&!state.maintenance&&confirm===origin,'Подтвердите основной HTTPS-адрес. Во время обслуживания открытие запрещено.')
  }
  save('seo',{approvedOrigin:mode==='open'?origin:null})
  staff.record('settings','Индексация · '+mode)
  req.user.notice=mode==='open'?'Индексация разрешена для '+origin:'Индексация закрыта'
  res.redirect(303,'/admin/visibility')
 })
}

export function sitePolicy(app,{policy,origin,maintenance}){
 const host=new URL(origin).host
 const mirror=host.startsWith('www.')?host.slice(4):'www.'+host
 app.use((req,res,next)=>{
  res.set('X-Robots-Tag','noindex')
  const read=req.method==='GET'||req.method==='HEAD'
  const path=req.path
  if(maintenance&&['/notes','/subscribe','/subscribe/manage','/api/questions','/materials/request-topic','/materials/feedback'].includes(path)){
   res.set('Retry-After','900')
   return res.status(503).json({error:'На сайте идут работы. Попробуйте позже.'})
  }
  if(!read||/^\/(admin|api|assets|confirm|unsubscribe|media|narration)(\/|$)/i.test(path))return next()
  const requested=(req.get('host')||'').toLowerCase()
  if(requested===mirror&&origin.startsWith('https://')&&!path.startsWith('//'))return res.redirect(301,origin+req.originalUrl)
  res.locals.canIndex=requested===host&&policy.open()
  if(path==='/robots.txt'){
   if(res.locals.canIndex)res.removeHeader('X-Robots-Tag')
   const rules=res.locals.canIndex?
    'Allow: /\nDisallow: /admin/\nDisallow: /api/\nDisallow: /confirm/\nDisallow: /unsubscribe/\nDisallow: /molitvy/read/\nSitemap: '+origin+'/sitemap.xml':'Disallow: /'
   return res.set('Cache-Control','no-store').type('text').send('User-agent: *\n'+rules+'\n')
  }
  if(maintenance&&!/\.(css|js)$/.test(path))return statusPage(res,503)
  const clean=path.replace(/\/{2,}/g,'/')
  let target=clean
  if(/^\/index\.html\/?$/i.test(clean))target='/'
  else if(/^\/[a-z]+\.html\/$/.test(clean))target=clean.slice(0,-1)
  else if(publicSections.includes(clean.split('/')[1])&&!clean.endsWith('/'))target+='/'
  if(target!==path&&!target.includes('\\'))return res.redirect(301,origin+target+req.originalUrl.slice(path.length))
  next()
 })
}

export function maps(origin,live,files,publishedAnswers=[]){
 const staticPaths=new Set(files.filter(f=>/^[a-z]+\.html$/.test(f)).map(f=>f==='index.html'?'/':'/'+f))
 const parts=new Map()
 const add=(name,rows)=>{
  if(rows.size)parts.set('/sitemap-'+name+'.xml',xmlHeader+'<urlset xmlns="'+ns+'">'+[...rows].map(([path,time])=>
   '<url><loc>'+escapeXML(origin+path)+'</loc>'+(time?'<lastmod>'+new Date(time).toISOString()+'</lastmod>':'')+'</url>').join('')+'</urlset>')
 }
 const list=live.filter(a=>!a.id.startsWith('day-'))
 const pages=new Map([...staticPaths].map(path=>[path,0]))
 const sections=new Map([['/materials/',0]])
 if(prayerRows(list).length)sections.set('/molitvy/',0)
 for(const t of topics){
  if(list.some(a=>t.ids.includes(+a.id))||publishedAnswers.some(a=>a.category===t.key))sections.set('/materials/topic/'+t.key+'/',0)
 }
 const articles=new Map()
 for(const a of list){
  const path=publicPath(a).split('#')[0]
  if(path.endsWith('.html')||sections.has(path)||!/^\/(molitvy|kalendar|treby|vera|prosveshchenie|pominovenie|materials)\/(?:[a-z0-9-]+\/)*$/.test(path))continue
  articles.set(path,Math.max(articles.get(path)||0,a.due))
 }
 add('pages',pages)
 add('sections',sections)
 add('articles',articles)
 add('calendar',new Map([...readings.keys()].map(day=>['/calendar.html?date='+day,0])))
 const index=xmlHeader+'<sitemapindex xmlns="'+ns+'">'+[...parts.keys()].map(path=>'<sitemap><loc>'+escapeXML(origin+path)+'</loc></sitemap>').join('')+'</sitemapindex>'
 parts.set('/sitemap.xml',index)
 return parts
}
export function registerMaps(app,origin,editorial,enabled,answers=()=>[]){
 const files=readdirSync(new URL('../docs/',import.meta.url))
 app.get(/^\/sitemap(?:-[a-z]+)?\.xml$/,(req,res)=>{
  const xml=enabled(res)&&maps(origin,editorial.live(),files,answers()).get(req.path)
  res.set('Cache-Control','no-store')
  if(!xml)return res.status(404).type('text').send('Not Found')
  res.removeHeader('X-Robots-Tag')
  res.type('application/xml').send(xml)
 })
}
