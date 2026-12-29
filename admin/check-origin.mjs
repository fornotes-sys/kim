// Проверка уже развёрнутого КиМ до открытия поиска. Без входа и без переходов.
import {load} from 'cheerio'
import {fileURLToPath} from 'node:url'

function originOf(value){
 if(typeof value==='string'&&/^https?:\/\/[^\s\\/?#@]+\/?$/i.test(value)){
  const url=URL.parse(value)
  if(url&&(url.protocol==='https:'||['127.0.0.1','[::1]','localhost'].includes(url.hostname)))return url.origin
 }
 throw Error('Укажите один основной HTTPS-адрес без пути, параметров и данных входа. Для локального теста допустим HTTP на loopback.')
}

const plan=[
 ['/'],['/materials/'],['/calendar.html'],['/molitvy/'],['/prayer.html'],['/contacts.html'],
 ['/index.html',301,'/'],['/admin/',303,'/admin/login'],['/molitvy/read/full-morning/',404],
 ['/robots.txt'],...['','-pages','-sections','-articles','-calendar'].map(part=>['/sitemap'+part+'.xml',404]),
 // Повторно проверяем заголовки и HTML. Попадание в кеш прокси этим не подтверждается.
 ['/'],['/materials/']
]

async function inspect(origin,[path,expected=200,location]){
 const res=await fetch(origin+path,{method:'GET',credentials:'omit',redirect:'manual',signal:AbortSignal.timeout(10000)})
 const errors=[]
 if(res.status!==expected)errors.push('ожидался HTTP '+expected)
 if(!/(?:^|,)\s*noindex\s*(?:,|$)/i.test(res.headers.get('x-robots-tag')||''))errors.push('нет общего X-Robots-Tag noindex')
 const target=res.headers.get('location')?.trim()
 if(location&&(!target||URL.parse(target,origin+path)?.href!==origin+location))errors.push('ожидался переход на '+location)
 if(expected===200&&res.status===200){
  const body=await res.text()
  if(path==='/robots.txt'){
   if(body.replaceAll('\r\n','\n').trim()!=='User-agent: *\nDisallow: /')errors.push('ожидался запрет обхода всего сайта')
  }else{
   const $=load(body),links=$('head link[rel="canonical"]')
   if(links.length!==1||links.attr('href')!==origin+path)errors.push('проверьте canonical')
   if($('h1').length!==1||!$('h1').text().trim())errors.push('ожидался один заголовок H1')
  }
 }else await res.body?.cancel()
 return {path,status:res.status,errors}
}

export async function checkOrigin(value){
 const origin=originOf(value)
 const results=[]
 for(const item of plan){
  try{results.push(await inspect(origin,item))}
  catch{
   results.push({path:item[0],status:null,errors:['Запрос не завершён. Проверьте адрес, TLS и доступность сервера.']})
   break
  }
 }
 return {origin,ok:results.every(item=>!item.errors.length),planned:plan.length,results}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  const report=await checkOrigin(process.argv.length===3?process.argv[2]:null)
  console.log(JSON.stringify(report,null,2))
  if(!report.ok)process.exitCode=1
 }catch(error){
  console.error(error.message)
  process.exitCode=2
 }
}
