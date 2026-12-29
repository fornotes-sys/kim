import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {domainToUnicode} from 'node:url'
import {topics,publicPath} from './topics.mjs'

// A supplied publication list takes priority over the optional offline plan.
// Never use a provider's arbitrary path as data for a report.
const site=new URL('../docs/',import.meta.url)
const plan=new URL('../project/editorial-100.tsv',import.meta.url)
const planned=existsSync(plan)?readFileSync(plan,'utf8').trimEnd().split(/\r?\n/).slice(1).map(line=>{
 const [num,,,path]=line.split('\t')
 return {id:num.padStart(2,'0'),path}
}):[]
const pages=new Set(['/','/materials/','/molitvy/',...topics.map(t=>'/materials/topic/'+t.key+'/')])
if(existsSync(site))for(const file of readdirSync(site)){
 if(/^[a-z]+\.html$/.test(file))pages.add('/'+file)
}
function routes(live){
 const paths=new Set(pages)
 for(const entry of live){
  if(typeof entry.path!=='string')continue
  const path=publicPath(entry).split('#')[0]
  if(/^\/(?:molitvy|kalendar|treby|pominovenie|prosveshchenie|vera)\/(?:[a-z0-9-]+\/)?$/.test(path))paths.add(path)
  if(path.startsWith('/molitvy/')&&/^(?:\d{2}|100|prayerbook|(?:rule|full)-[a-z]+)$/.test(entry.id))paths.add('/molitvy/read/'+entry.id+'/')
 }
 return paths
}

function webAddress(value){
 if(typeof value!=='string'||value.length>8192||/[\s\\\x00-\x1f]/u.test(value))return null
 const parts=/^https?:\/\/([^/?#]+)([^?#]*)/i.exec(value)
 if(!parts||/[@%]/.test(parts[1])||/(?:^|\/)\.{1,2}(?:\/|$)|%2e/i.test(parts[2]))return null
 const url=URL.parse(value)
 if(!url||url.username||url.password)return null
 const host=parts[1].toLowerCase().replace(url.protocol==='https:'?/:443$/:/:80$/,'')
 if(host!==url.host&&host!==domainToUnicode(url.hostname)+(url.port?':'+url.port:''))return null
 return url
}
function pageFor(url,paths){
 let path=url.pathname.replace(/\/{2,}/g,'/')
 if(/^\/index\.html\/?$/i.test(path))return '/'
 if(path.endsWith('.html/'))path=path.slice(0,-1)
 if(!path.endsWith('.html')&&!path.endsWith('/'))path+='/'
 if(path==='/kalendar/evangelie/')path='/calendar.html'
 return paths.has(path)?path:''
}

// The webmaster properties are scoped to one origin, without mirrors.
// Only retain known public routes. Never retain a query, fragment or reader URL.
export function searchPageResolver(origin,live){
 const paths=routes(live)
 return value=>{
  const url=webAddress(value)
  if(!url||url.protocol!=='https:'||url.origin!==origin)return ''
  const path=pageFor(url,paths)
  if(path.startsWith('/molitvy/read/')||path==='/materials/'&&(url.searchParams.has('q')||url.searchParams.has('edition')))return ''
  return path
 }
}

// Require both the dedication and a local qualifier in the same name.
// Other parishes honour the same saints, including a church in Kupchino.
const building='(?:храм(?:а|е|ом|у)?|церк(?:овь|ви|овью)|приход(?:а|е|ом|у)?)'
const saints='(?:(?:в честь|во имя) )?(?:(?:святых|свв|св|равноапостольных|равноапп|равноап) ){0,3}кирилла и мефодия'
const name='(?:'+building+' '+saints+'|кирилло мефодиевск(?:ий|ого|ому|ом|ая|ой) '+building+')'
const place='(?:пулковск(?:их|ие) высот(?:ах|ы)|шушар(?:ах|ы)|улице евгения котова)'
const namedHere=new RegExp('(?:^|[^а-яa-z])(?:'+name+' (?:(?:на|в|поселке|поселок|п) ){0,2}'+place+'|'+place+' (?:(?:стоит|строится|находится) )?'+name+')(?:[^а-яa-z]|$)','u')
function inText(text,official,paths){
 if(typeof text!=='string')return false
 const words=text.toLowerCase().replaceAll('ё','е')
 for(const match of words.matchAll(/[^\s«»"'“”<>()\[\]*]+/gu)){
  if(match[0].length>8192)continue
  const token=match[0].replace(/[,.!;:]+$/,'')
  if(!token.includes('.'))continue
  const url=webAddress(token.includes('://')?token:'https://'+token)
  if(url&&official(url)&&pageFor(url,paths))return true
 }
 const phrase=words.replace(/https?:\/\/\S+/gu,' ').replace(/(свв?|равноапп?|п)\.(?=\s)/gu,'$1')
 return namedHere.test(phrase.replace(/[\s\p{Pd}«»"'“”(),*]+/gu,' '))
}

export function classify({text,urls,sourcesKnown,absent},origin,live=planned){
 if(absent===true)return {status:'absent',page:'',mentioned:false}
 const site=webAddress(origin)
 if(!site||site.protocol!=='https:'||site.pathname!=='/'||site.search||site.hash)return {status:'unknown',page:'',mentioned:false}
 const mirror=site.host.startsWith('www.')?site.host.slice(4):'www.'+site.host
 const official=url=>url.protocol==='https:'&&(url.host===site.host||url.host===mirror)
 const paths=routes(live)
 const mentioned=inText(text,official,paths)
 let available=false
 if(sourcesKnown===true&&Array.isArray(urls)){
  for(const value of urls){
   const url=webAddress(value)
   if(!url)continue
   if(!official(url)){available=true;continue}
   const page=pageFor(url,paths)
   if(page)return {status:'cited',page,mentioned}
  }
 }
 return {status:!available?'unknown':mentioned?'mention':'other',page:'',mentioned}
}
