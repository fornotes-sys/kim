// Isolated test process. Reject every request except the simulated bot API.
import fs from 'node:fs'
let sequence=0
globalThis.fetch=async(url,options)=>{
 if(!url.startsWith('https://platform-api2.max.ru/'))throw Error('offline')
 const path=new URL(url).pathname,body=JSON.parse(options.body||'{}')
 const mid='mid.'+(++sequence)
 fs.appendFileSync(process.env.KIM_DATA+'/bot',JSON.stringify({path,body,mid})+'\n')
 return Response.json(path==='/me'?{user_id:7,name:'Тест',is_bot:true}:
  path==='/messages'?{message:{body:{mid}}}:{success:true})
}
