// Loaded only by max-rehearsal.test.mjs in its disposable server process.
// Preserve real HTTP requests, multipart boundaries and responses on one loopback port.
import net from 'node:net'
const local='http://127.0.0.1:'+process.env.KIM_WHISPER_PORT
const connect=net.Socket.prototype.connect
net.Socket.prototype.connect=function(...args){
 const options=Array.isArray(args[0])?args[0][0]:args[0]
 if(options?.host!=='127.0.0.1'||String(options.port)!==process.env.KIM_WHISPER_PORT)
  throw Error('External connection blocked in MAX rehearsal')
 return connect.apply(this,args)
}
const request=globalThis.fetch
globalThis.fetch=(input,options)=>{
 const url=new URL(input)
 const allowed=['https://platform-api2.max.ru','https://media.example.test',local]
 if(!allowed.includes(url.origin)||options?.redirect!=='error')throw Error('Unexpected MAX request')
 return request(local+url.pathname+url.search,options)
}
