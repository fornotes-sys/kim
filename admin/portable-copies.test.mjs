import test from 'node:test'
import assert from 'node:assert/strict'
import {join,basename} from 'node:path'
import {tmpdir} from 'node:os'
import fs from 'node:fs'
import {once} from 'node:events'
import express from 'express'
import {portableCopies,mountPortable} from './portable-copies.mjs'
import {hour} from './backup-status.mjs'

const counts={articles:200,articleVersions:209,series:52,seriesVersions:55,feedback:10,decisions:9,notes:10,commemorations:5}
const release='1'.repeat(40)
function setup(t){
 const home=fs.mkdtempSync(join(tmpdir(),'kim-buttons-'))
 t.after(()=>fs.rmSync(home,{force:true,recursive:true}))
 const parent=join(home,'KiM-Backups')
 const s={now:Date.parse('2026-12-30T12:00Z'),runs:0,checks:0,space:true}
 const all=new Map()
 const options={home,parent,clock:()=>s.now,space:()=>({enough:s.space}),release:()=>release,
  async create(home,path,ref){
   assert.equal(path,parent)
   assert.equal(ref,release)
   s.runs++
   if(s.fail)throw Error('private')
   if(s.hold)await s.hold
   const target=join(path,'KiM-'+new Date(s.now).toISOString().slice(0,19).replaceAll(':','-')+'Z-'+String(s.runs).padStart(6,'0'))
   fs.mkdirSync(target)
   const result={target,started:s.now,release,counts}
   all.set(target,result)
   return result
  },
  async verify(target,key){
   assert.equal(key,join(home,'local.key'))
   s.checks++
   if(s.damaged)throw Error('private')
   return all.get(target)
  }}
 return {s,home,parent,start:()=>portableCopies(options)}
}
test('Полная копия · выключена на старте, перезапуск, 24 часа и пропуск нескольких дней',async t=>{
 const {s,start,parent}=setup(t)
 const app=start()
 await app.tick()
 assert.equal(fs.existsSync(parent),false)
 await app.run('create')
 await app.run('enable')
 const id=app.view().list[0].name
 assert.equal(app.view().list[0].receipt.counts.commemorations,5)
 s.now+=24*hour-1
 const next=start()
 await next.tick()
 assert.equal(s.runs,1)
 await next.run('verify',id)
 s.now++
 await next.tick()
 assert.equal(s.runs,2)
 s.now+=7*24*hour
 await start().tick()
 await start().tick()
 assert.equal(s.runs,3)
 assert.equal(fs.readdirSync(parent).length,3)
 await start().run('disable')
 s.now+=5*24*hour
 await start().tick()
 assert.equal(s.runs,3)
 assert.equal(s.checks,1)
})
test('Полная копия · мало места, пауза после сбоя, повтор и сохранность старых папок',async t=>{
 const {s,start,parent}=setup(t)
 const app=start()
 await app.run('enable')
 s.space=false
 await app.tick()
 assert.equal(s.runs,0)
 assert.match(app.warning(),/не удалось/)
 s.space=true
 s.now+=14*60000
 await start().tick()
 assert.equal(s.runs,0)
 s.now+=60000
 s.fail=true
 await start().tick()
 assert.equal(s.runs,1)
 s.fail=false
 s.now+=15*60000
 const next=start()
 await next.tick()
 assert.equal(s.runs,2)
 assert.equal(next.warning(),'')
 const id=next.view().list[0].name
 s.damaged=true
 await assert.rejects(next.run('verify',id),/не пройдена/)
 assert.equal(start().view().list[0].failed,true)
 s.damaged=false
 await next.run('verify',id)
 assert.equal(next.warning(),'')
 assert.deepEqual(fs.readdirSync(parent),[id])
})
test('Полная копия · нельзя открыть соседний каталог, ссылку или начать две проверки одновременно',async t=>{
 const {s,start,parent}=setup(t),app=start()
 let resume
 s.hold=new Promise(resolve=>{resume=resolve})
 const running=app.run('create')
 assert.equal(app.view().busy,true)
 await assert.rejects(app.run('create'),/Дождитесь/)
 resume()
 await running
 const id=app.view().list[0].name
 fs.mkdirSync(join(parent,'отдельная папка'))
 if(process.platform!=='win32')fs.symlinkSync(join(parent,id),join(parent,id.slice(0,-1)+'f'))
 for(const name of ['../'+id,[id],id+'/..','отдельная папка',id.slice(0,-1)+'f',join(parent,id)]){
  await assert.rejects(app.run('verify',name))
 }
 assert.equal(s.checks,0)
 assert.equal(s.runs,1)
 assert.equal(app.view().total,1)
})
test('Полная копия · повреждённое расписание не запускает копирование, каталоги-ссылки отклоняются',async t=>{
 const {s,home,start,parent}=setup(t)
 const status=join(home,'.portable-status.json')
 fs.writeFileSync(status,'{"enabled":true,')
 const app=start()
 assert.equal(app.view().broken,true)
 await app.tick()
 assert.equal(s.runs,0)
 assert.match(app.warning(),/приостановлено/)
 fs.unlinkSync(status)
 if(process.platform!=='win32'){
  fs.symlinkSync(home,parent)
  await assert.rejects(start().run('create'),/не удалось/)
  assert.equal(s.runs,0)
 }
})
test('Полная копия · запрос требует основного администратора и защиты формы',async t=>{
 const {s,start}=setup(t),app=express(),router=express.Router()
 let primary=false
 app.use('/admin',express.urlencoded({extended:false}),(req,res,next)=>{req.user={primary,csrf:'test'};next()},router)
 mountPortable(router,start())
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>server.close())
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/admin/backups/portable'
 const post=(csrf,action='create')=>fetch(url,{method:'POST',redirect:'manual',body:new URLSearchParams({csrf,action})})
 assert.equal((await post('test')).status,403)
 primary=true
 assert.equal((await post('no')).status,403)
 assert.equal((await fetch(url)).status,404)
 assert.equal(s.runs,0)
 const r=await post('test','enable')
 assert.equal(r.status,303)
 assert.equal(r.headers.get('location'),'/admin/backups#portable')
 assert.equal(s.runs,1)
 assert.equal(start().view().enabled,true)
})
