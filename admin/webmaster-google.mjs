import {step,validDay} from './readings.mjs'

const readScope='https://www.googleapis.com/auth/webmasters.readonly'
const tokenURL='https://oauth2.googleapis.com/token'
const pageSize=25000

export function googleConfig(env,origin){
 const {KIM_GSC_SITE_URL:property,KIM_GSC_CLIENT_ID:client_id,
  KIM_GSC_CLIENT_SECRET:client_secret,KIM_GSC_REFRESH_TOKEN:refresh_token}=env
 const fields=[property,client_id,client_secret,refresh_token]
 if(fields.every(v=>v===undefined||v===''))return null
 if(!fields.every(v=>typeof v==='string'&&/^[!-~]{1,8192}$/.test(v)))throw Error('config')
 const site=URL.parse(origin)
 if(!site||site.protocol!=='https:'||site.port||site.origin!==origin)throw Error('site')
 const key=property===origin?origin+'/':property
 const domain=site.hostname.replace(/^www\./,'')
 if(![origin+'/','sc-domain:'+site.hostname,'sc-domain:'+domain].includes(key))throw Error('site')
 // Credentials must not enter the persisted resource key or a JSON view.
 return {key,origin,form:()=>new URLSearchParams({client_id,client_secret,refresh_token,grant_type:'refresh_token'})}
}

// Keep OAuth and Search Analytics errors free of response bodies, URLs and tokens.
async function post(fetchImpl,url,options,signal){
 const oauth=url===tokenURL
 const timeout=AbortSignal.timeout(20000)
 const abort=signal?AbortSignal.any([signal,timeout]):timeout
 let response
 try{
  abort.throwIfAborted()
  response=await fetchImpl(url,{...options,method:'POST',redirect:'error',signal:abort})
 }catch{throw Error('network')}
 if(!response.ok){
  try{await response.body?.cancel()}catch{}
  const code=response.status
  if(code===429)throw Error('quota')
  if(code===401||code===403||oauth&&code===400)throw Error('auth')
  if(code===404)throw Error('site')
  throw Error(code>=500||code===408?'network':'format')
 }
 const limit=oauth?65536:8*1024*1024
 let bytes=0
 const chunks=[]
 try{
  for await(const chunk of response.body){
   bytes+=chunk.byteLength
   if(bytes>limit)break
   chunks.push(chunk)
  }
  abort.throwIfAborted()
 }catch{throw Error('network')}
 if(bytes>limit)throw Error('limit')
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Error('format')}
}

// https://developers.google.com/webmaster-tools/v1/searchanalytics/query
// Dates are the provider's Pacific calendar days. Leave gaps as gaps. Never
// request the query dimension or turn an incomplete page into a full report.
export async function fetchGoogle({config,start,end,fetchImpl=fetch,signal}){
 if(!config||typeof config.form!=='function'||!validDay(start)||!validDay(end)||start>end||end>step(start,179))throw Error('config')
 const token=await post(fetchImpl,tokenURL,{
  headers:{'Content-Type':'application/x-www-form-urlencoded'},body:config.form().toString()
 },signal)
 if(token?.scope!==readScope||token.token_type!=='Bearer'||typeof token.access_token!=='string'||
   !/^[!-~]{1,8192}$/.test(token.access_token)||token.error)throw Error('auth')
 const endpoint='https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(config.key)+'/searchAnalytics/query'
 const headers={Authorization:'Bearer '+token.access_token,'Content-Type':'application/json'}
 const prefix=config.origin+'/'
 const expression='^'+prefix.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')
 const rows=[],counts=new Map()
 for(let from=start;from<=end;from=step(from,28)){
  const until=step(from,27),to=until>end?end:until
  const seen=new Set()
  for(let offset=0;;offset+=pageSize){
   const body=JSON.stringify({startDate:from,endDate:to,type:'web',dataState:'final',
    dimensions:['date','page'],aggregationType:'auto',rowLimit:pageSize,startRow:offset,
    dimensionFilterGroups:[{groupType:'and',filters:[{dimension:'page',operator:'includingRegex',expression}]}]})
   const data=await post(fetchImpl,endpoint,{headers,body},signal)
   if(!data||data.error||data.responseAggregationType!==undefined&&data.responseAggregationType!=='byPage')throw Error('format')
   // Search Console sometimes omits the rows field on an empty page.
   if(data.rows===undefined&&data.responseAggregationType==='byPage')break
   if(!Array.isArray(data.rows)||data.rows.length>pageSize)throw Error('format')
   if(rows.length+data.rows.length>100000)throw Error('limit')
   for(const row of data.rows){
    if(!Array.isArray(row?.keys)||row.keys.length!==2)throw Error('format')
    const {keys:[day,url],impressions:n,clicks:k}=row
    if(!validDay(day)||day<from||day>to||typeof url!=='string'||!url.startsWith(prefix)||url.length>8192||
     !Number.isSafeInteger(n)||!Number.isSafeInteger(k)||k<0||k>n||seen.has(day+url))throw Error('format')
    seen.add(day+url)
    const count=(counts.get(day)||0)+1
    if(count>=50000)throw Error('limit')
    counts.set(day,count)
    rows.push({day,url,n,k})
   }
   if(data.rows.length<pageSize)break
  }
 }
 return {rows,days:[...counts.keys()].sort()}
}
