// Test child only. Simulated replies arrive over IPC, never from a payment service.
import {once} from 'node:events'
import {Socket} from 'node:net'
import {subscribe} from 'node:diagnostics_channel'

if(!process.send||process.env.KIM_ORIGIN!=='https://parish.invalid'||!process.env.KIM_DATA||process.env.PORT!=='0')throw Error('Missing isolated test process')
Socket.prototype.connect=()=>{throw Error('No outbound network in the test application')}
globalThis.fetch=async(url,options={})=>{
 const method=/^https:\/\/securepay\.tinkoff\.ru\/v2\/(Init|Cancel|CheckOrder|GetState)$/.exec(url)?.[1]
 if(!method||options.method!=='POST'||options.redirect!=='error'||options.headers?.['Content-Type']!=='application/json'){
  process.send({unexpected:true})
  throw Error('Unexpected request')
 }
 // The test sends one request at a time, including notifications.
 const response=once(process,'message',{signal:AbortSignal.timeout(10000)})
 process.send({method,data:JSON.parse(options.body)})
 const [reply]=await response
 if(!reply)throw Error('Simulated connection loss')
 return Response.json(reply)
}
subscribe('tracing:net.server.listen:asyncEnd',({server})=>process.send(server.address()))
await import('./server.mjs')
