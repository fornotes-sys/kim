import {validDay} from './readings.mjs'

// https://yandex.ru/dev/webmaster/doc/ru/reference/host-query-analytics
const api='https://api.webmaster.yandex.net/v4/user'
const limit=500
function check(value,code='format'){
 if(!value)throw Error(code)
}

export function yandexConfig(env,origin){
 const token=env.KIM_YANDEX_WEBMASTER_TOKEN
 if(token===undefined||token==='')return null
 const site=URL.parse(origin)
 check(typeof token==='string'&&/^[!-~]{1,4096}$/.test(token)&&site?.protocol==='https:'&&
  site.href===site.origin+'/'&&/^[a-z0-9.-]+$/.test(site.hostname),'config')
 return {key:site.origin,token}
}

// The API may include search terms and error details. Never surface either.
// Limit the decompressed bytes, including when there is no Content-Length.
async function request(path,{token},fetchImpl,signal,body){
 const headers={Authorization:'OAuth '+token,Accept:'application/json'}
 const options={method:'GET',redirect:'error',headers,signal}
 if(body){
  headers['Content-Type']='application/json; charset=UTF-8'
  options.method='POST'
  options.body=JSON.stringify(body)
 }
 check(!signal.aborted,'network')
 let response
 try{response=await fetchImpl(api+path,options)}catch{throw Error('network')}
 const status=response.status
 if(status!==200&&status!==404){
  try{await response.body?.cancel()}catch{}
  throw Error([401,403].includes(status)?'auth':status===429?'quota':status>=500?'network':'format')
 }
 const chunks=[]
 let size=0
 try{
  for await(const chunk of response.body){
   size+=chunk.byteLength
   if(size>8*1024*1024)break
   chunks.push(chunk)
  }
 }catch{throw Error('network')}
 check(size<=8*1024*1024,'limit')
 let data
 try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Error(status===404?'site':'format')}
 if(status===404)throw Error(['HOST_NOT_INDEXED','HOST_NOT_LOADED'].includes(data?.error_code)?'pending':'site')
 check(data&&typeof data==='object'&&!data.error_code)
 return data
}

function collect(item,origin,start,end,seen,rows,days){
 const indicator=item?.text_indicator
 const raw=indicator?.value
 check(indicator?.type==='URL'&&typeof raw==='string'&&raw.trim()&&raw.length<=8192&&Array.isArray(item.statistics))
 const url=/^\/(?!\/)/.test(raw)?origin+raw:raw
 check(!seen.has(url))
 seen.add(url)
 const daily=new Map()
 for(const metric of item.statistics){
  check(typeof metric?.field==='string')
  if(!['CLICKS','IMPRESSIONS'].includes(metric.field))continue
  const {date:day,value}=metric
  check(validDay(day))
  // "from" and "to" in statistic_filters only qualify URLs. The service
  // returns its own two-week window, so keep only the requested dates.
  if(day<start||day>end)continue
  const row=daily.get(day)??{day,url}
  const field=metric.field==='CLICKS'?'k':'n'
  check(!Object.hasOwn(row,field)&&Number.isSafeInteger(value)&&value>=0)
  row[field]=value
  daily.set(day,row)
 }
 for(const row of daily.values()){
  // Missing values must not erase a valid snapshot or become zero clicks.
  check(row.n!==undefined&&row.k!==undefined)
  rows.push(row)
  days.add(row.day)
 }
}

export async function fetchYandex({config,start,end,fetchImpl=fetch,signal}){
 check(config?.key&&yandexConfig({KIM_YANDEX_WEBMASTER_TOKEN:config.token},config.key)?.key===config.key,'config')
 check(validDay(start)&&validDay(end)&&start<=end,'config')
 const timeout=AbortSignal.timeout(60000)
 const deadline=signal?AbortSignal.any([timeout,signal]):timeout
 const read=(path,body)=>request(path,config,fetchImpl,deadline,body)
 const {user_id:id}=await read('')
 check(Number.isSafeInteger(id)&&id>0)
 const path='/'+id+'/hosts'
 const {hosts}=await read(path)
 check(Array.isArray(hosts))
 const site=new URL(config.key)
 const hostId='https:'+site.hostname+':'+(site.port||'443')
 check(hosts.some(host=>host?.host_id===hostId&&host.verified===true&&
  URL.parse(host.ascii_host_url)?.href===site.href),'site')

 const rows=[],days=new Set(),seen=new Set()
 let offset=0,total
 do{
  const {count,text_indicator_to_statistics:items}=await read(path+'/'+hostId+'/query-analytics/list',{
   offset,limit,device_type_indicator:'ALL',search_location:'WEB_LOCATION',text_indicator:'URL'
  })
  check(Number.isSafeInteger(count)&&count>=0&&(total===undefined||total===count))
  check(count<=10000,'limit')
  check(Array.isArray(items)&&items.length===Math.min(limit,count-offset))
  total=count
  for(const item of items)collect(item,config.key,start,end,seen,rows,days)
  offset+=items.length
 }while(offset<total)
 return {rows,days:[...days].sort()}
}
