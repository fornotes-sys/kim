// Isolated test process. Reject every request except the simulated bot API.
import fs from 'node:fs'
let sequence=0
globalThis.fetch=async(url,options)=>{
 if(url==='https://media.max.ru/test'){
  if(options.headers||options.redirect!=='error')throw Error('unexpected download options')
  const header=Buffer.from('52494646247d000057415645666d74201000000001000100803e0000007d00000200100064617461007d0000','hex')
  return new Response(Buffer.concat([header,Buffer.alloc(32000)]))
 }
 if(url==='http://127.0.0.1:18765/inference'){
  const form=options.body
  if(form.get('language')!=='ru'||form.get('file').size!==32044)throw Error('bad audio')
  return Response.json({text:'Распознанный текст для проверки.'})
 }
 if(!url.startsWith('https://platform-api2.max.ru/'))throw Error('offline')
 const path=new URL(url).pathname,body=JSON.parse(options.body||'{}')
 const mid='mid.'+(++sequence)
 fs.appendFileSync(process.env.KIM_DATA+'/bot',JSON.stringify({path,body,mid})+'\n')
 return Response.json(path==='/me'?{user_id:7,name:'Тест',is_bot:true}:
  path==='/messages'?{message:{body:{mid}}}:{success:true})
}
