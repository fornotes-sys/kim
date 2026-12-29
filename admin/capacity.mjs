import {revision} from './privacy.mjs'
// Fixed loopback targets, disposable data. No credentials or external endpoints accepted.
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir,cpus,availableParallelism} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
const ticks=process.platform==='linux'?Number(execFileSync('getconf',['CLK_TCK'])):0
function used(pid){if(!ticks)return 0; const stat=readFileSync('/proc/'+pid+'/stat','utf8').split(' ');return (Number(stat[13])+Number(stat[14]))/ticks}
const seconds=process.argv.includes('--short')?5:process.argv.includes('--compare')?90:900
const limit=process.execArgv.filter(x=>/^--max-old-space-size=(4096|8192)$/.test(x))
const secret=()=>randomBytes(32).toString('hex')
const paths=['/','/calendar.html','/materials/','/questions.html','/build.html']
async function measure(rate,form=false){
 const dir=mkdtempSync(join(tmpdir(),'kim-load-'))
 const port=38500+rate,origin='http://127.0.0.1:'+port
 const child=spawn(process.execPath,[...limit,'--import','./mock-mail.mjs','server.mjs'],{cwd:import.meta.dirname,stdio:['ignore','pipe','inherit'],
 env:{KIM_FORMS_REVISION:revision,SMTP_HOST:'localhost',SMTP_USER:'test',SMTP_PASS:'test',SMTP_FROM:'site@example.test',PORT:String(port),KIM_DATA:dir,KIM_KEY:secret(),KIM_PASSWORD:secret(),KIM_ORIGIN:origin}})
 const done=once(child,'exit')
 try{
  await Promise.race([once(child.stdout,'data'),done.then(()=>{throw Error('startup')})])
  const times=[],pending=new Set(),total=form?15:seconds*rate
  let errors=0,bytes=0
  const initial=used(child.pid),start=performance.now()
  async function send(i,at){
   try{
    const options=form?{method:'POST',headers:{origin},body:new URLSearchParams({consent:revision,email:'test@example.test',question:'Проверка '+i,topic:'Другое','q-visibility':'private'})}:{}
    const res=await fetch(origin+(form?'/api/questions':paths[i%paths.length]),{...options,signal:AbortSignal.timeout(5000),redirect:'manual'})
    const body=await res.text()
    bytes+=Buffer.byteLength(body)
    if(res.status!==(form?201:200)||res.headers.get('x-robots-tag')!=='noindex'||!body.includes(form?'"received":true':'<h1'))errors++
   }catch{errors++}
   times.push(performance.now()-at)
  }
  for(let i=0;i<total;i++){
   const at=start+i*1000/rate
   const delay=at-performance.now()
   if(delay>0)await sleep(delay)
   const work=send(i,at)
   pending.add(work)
   work.finally(()=>pending.delete(work))
  }
  await Promise.all(pending)
  const elapsed=(performance.now()-start)/1000
  const cpu=used(child.pid)-initial
  const db=new DatabaseSync(join(dir,'kim.sqlite'),{readOnly:true})
  const saved=db.prepare('SELECT count(*) n FROM questions').get().n
  db.close()
  times.sort((a,b)=>a-b)
  const result={rate,form,total,elapsed:+elapsed.toFixed(2),errors,bytes,p95:+times[Math.ceil(total*.95)-1].toFixed(2),saved,cpu:ticks?+(cpu*100/elapsed).toFixed(2):null}
  console.log(JSON.stringify(result))
  if(errors/total>=.005||(!form&&result.p95>=500)||saved!==(form?total:0)||result.cpu>70)process.exitCode=1
 }finally{child.kill();await done;rmSync(dir,{recursive:true,force:true})}
}
console.log(JSON.stringify({version:process.version,platform:process.platform,cpu:cpus()[0].model,logical:cpus().length,available:availableParallelism(),limit,seconds,paths}))
await Promise.all([10,30,100].map(n=>measure(n)))
for(const n of [1,5])await measure(n,true)
