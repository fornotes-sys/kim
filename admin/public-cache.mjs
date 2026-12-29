import {moscow} from './readings.mjs'

// Single application process. Do not cache search, payment, form results or account pages.
const paths=new Set(['/','/about.html','/saints.html','/build.html','/events.html','/place.html','/calendar.html','/materials/','/questions.html'])
export function publicCache(db){
 const changes=db.prepare('SELECT total_changes() n')
 const version=db.prepare('PRAGMA data_version')
 const scheduled=db.prepare('SELECT min(due) due FROM article_releases WHERE withdrawn IS NULL AND due>?')
 const pages=new Map()
 let revision='',until=0
 return (req,res,next)=>{
  if(req.method!=='GET'||!paths.has(req.originalUrl)||req.headers.authorization||req.headers.cookie)return next()
  const now=Date.now()
  const current=[changes.get().n,version.get().data_version,moscow(new Date(now))].join(':')
  if(current!==revision||now>=until){
   pages.clear()
   revision=current
   until=Math.min(now+30000,scheduled.get(now).due??Infinity)
  }
  const key=req.originalUrl+'|'+Boolean(res.locals.canIndex)
  const hit=pages.get(key)
  if(hit){
   for(const [name,value] of hit.headers)if(value!==undefined)res.set(name,value)
   else res.removeHeader(name)
   return res.send(hit.body)
  }
  const send=res.send
  res.send=function(body){
   if(res.statusCode===200&&typeof body==='string'&&!res.getHeader('Set-Cookie')&&
      res.getHeader('Cache-Control')==='no-cache'&&body.length<500000&&revision===current){
    const headers=['Cache-Control','X-Robots-Tag','Referrer-Policy'].map(name=>[name,res.getHeader(name)])
    pages.set(key,{headers,body})
   }
   return send.call(this,body)
  }
  return next()
 }
}
