import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import multer from 'multer'
import ejs from 'ejs'
import {reviewDesk} from './review-desk.mjs'
import {sourceReview} from './source-review.mjs'
import {proofStore} from './proof-store.mjs'

const root='/articles/proof',url='/admin'+root
const digest=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
const articleID=id=>/^(?:0[1-9]|[1-9]\d|1\d\d|200)$/.test(id)
const identity=r=>r.kind+'/'+r.id
const selectionId=r=>(r.type==='articles'?'article':'series')+'/'+r.id
const eligible=r=>r.type==='series'||articleID(r.id)
const manifest=selection=>digest(selection.map(selectionId).sort())
const operator=user=>user.email||'Администратор'

// Only manuscript fields may leave the workstation. The fingerprint identifies
// this text across copies of the same edition. It is not a signature.
// Use only the original reference register or the closed packet brief, never staff notes.
function sources(r,record){
 const urls=Array.from(r.body.matchAll(/\[[^\]\n]+\]\((https?:\/\/[^)\s]+)\)/g),m=>m[1])
 const references=record?.references?.map(s=>s.href)||r.sources||[]
 const related=r.related?.split(' / ').map(s=>s.split(' ')[0].padStart(2,'0')).filter(articleID)
 const plan=related?.length?'Связанные статьи по плану · '+related.join(', '):''
 return [...new Set([record?.question,record?.basis,plan,...references,...urls].filter(Boolean))]
}
export function proofItems(articles,series,brief=()=>null){
 const result=[]
 function add(item,extra){
  result.push({...item,token:digest([item,extra])})
 }
 for(const r of articles){
  if(!articleID(r.id)||!r.body.trim()||r.stage==='archive')continue
  add({kind:'article',id:r.id,version:r.rev,title:r.title,group:r.categories[0].title,answer:r.answer||'',body:r.body,sources:sources(r,sourceReview(r)||brief(r.id))},!!r.scheduled)
 }
 for(const r of series){
  if(!r.body.trim())continue
  add({kind:'series',id:r.id,version:r.version,title:r.title,group:r.series,sources:sources(r),reading:r.reading,body:r.body},[r.date,r.rev])
 }
 return result
}
export function renderProof(items,generated){
 const payload=JSON.stringify({format:'kim-proof-1',generated,items})
  .replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
 return ejs.render(readFileSync(new URL('./proof-reader.ejs',import.meta.url),'utf8'),{payload})
}

// Highlight the changed range without assuming trusted HTML or running a
// quadratic diff on two large manuscripts.
export function changes(a,b){
 const left=Array.from(a),right=Array.from(b)
 let start=0,end=0
 const n=Math.min(left.length,right.length)
 while(start<n&&left[start]===right[start])start++
 while(end<n-start&&left.at(-end-1)===right.at(-end-1))end++
 return [left,right].map(arr=>[arr.slice(0,start).join(''),arr.slice(start,arr.length-end).join(''),arr.slice(arr.length-end).join('')])
}

export function proofDesk({admin,staff,db,editorial,editions,shell}){
 const store=proofStore(db)
 const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:24*1024*1024,files:1,fields:1,fieldSize:128}}).single('feedback')
 function permitted(user){
  const {can}=staff.view('articles',user)
  return can('articles')&&(can('editArticles')||can('priestArticles'))
 }
 function current(user){
  return proofItems(editorial.progress(user.email),editions.queue(user.email),editorial.proofBrief)
 }
 const open=row=>row.state==='pending'||row.state==='stale'
 function summary(user,desk){
  if(!permitted(user))return null
  const selected=desk.selection.filter(eligible)
  return {count:selected.length,manifest:manifest(selected),choices:desk.rows.filter(eligible).map(r=>({value:selectionId(r),label:r.id+' · '+r.title})),
   remaining:store.countOpen()}
 }
 admin.use(root,(req,res,next)=>{
  if(!permitted(req.user))return res.sendStatus(403)
  res.set({'X-Robots-Tag':'noindex, nofollow','Cache-Control':'private, no-store'})
  next()
 })
 admin.get(root+'/style.css',(_req,res)=>res.sendFile(fileURLToPath(new URL('./proof.css',import.meta.url))))
 function redirect(req,res,text,query=''){
  req.user.proofNotice=text
  return res.redirect(303,url+query)
 }
 admin.post(root+'/download',(req,res)=>{
  if(req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  const {filter,type,pick,scope}=req.body
  const articles=editorial.progress(req.user.email),series=editions.queue(req.user.email)
  const desk=reviewDesk(articles,series,{filter,type})
  const selection=desk.selection.filter(eligible)
  const fail=()=>redirect(req,res,'Список изменился. Вернитесь в «Что проверить» и заново выберите материалы.')
  if(filter!==desk.filter||type!==desk.type||scope!==manifest(selection)||typeof pick!=='string')return fail()
  const byId=new Map(proofItems(articles,series,editorial.proofBrief).map(r=>[identity(r),r]))
  const items=selection.map(selectionId).filter(id=>pick==='all'||id===pick).map(id=>byId.get(id))
  if(!items.length||items.some(r=>!r)||items.length>252)return fail()
  res.attachment('KiM-Review-'+items.length+'.html').type('application/octet-stream').send(Buffer.from(renderProof(items,desk.today)))
 })
 admin.post(root+'/import',(req,res)=>upload(req,res,err=>{
  if(err)return redirect(req,res,'Выберите один файл замечаний до 24 МБ.')
  if(req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  try{
   const packet=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(req.file?.buffer))
   const {added,duplicates,stale}=store.receive(packet,current(req.user),operator(req.user))
   return redirect(req,res,'Добавлено — '+added+'. Из них к прежним версиям — '+stale+'. Повторов — '+duplicates+'. Черновики не изменились.')
  }catch{
   return redirect(req,res,'Не удалось принять замечания. Выберите JSON, сохранённый при вычитке этих материалов. Черновики не изменились.')
  }
 }))
 admin.post(root+'/decide',(req,res)=>{
  if(req.body?.csrf!==req.user.csrf)return res.sendStatus(403)
  const {key,decision,confirm}=req.body
  if(decision==='accept'&&confirm!=='yes')return redirect(req,res,'Сначала сравните оба варианта и подтвердите замену текста.')
  try{
   const actor=operator(req.user)
   const state=store.decide(key,decision,current(req.user),actor,row=>{
    const edit=row.kind==='article'?editorial:editions
    edit.applyProof(row.id,row.version,row.body,actor)
   })
   const messages={accepted:'Сохранён новый черновик. Перед публикацией его нужно проверить и согласовать.',reviewed:'Замечание рассмотрено.',dismissed:'Замечание отклонено.'}
   return redirect(req,res,messages[state])
  }catch{
   return redirect(req,res,'Не удалось сохранить решение. Проверьте текущую версию, возможный выпуск по расписанию и статус замечания.')
  }
 })
 admin.get(root,(req,res)=>{
  const items=current(req.user),byId=new Map(items.map(r=>[identity(r),r]))
  const all=store.list(items,req.query.key||0),closed=req.query.closed==='1'
  const pending=all.filter(open).length
  const rows=all.filter(r=>open(r)!==closed)
  const selected=rows.find(r=>String(r.key)===req.query.key)
  const pageSize=20,pages=Math.max(1,Math.ceil(rows.length/pageSize))
  const page=selected?1+Math.floor(rows.indexOf(selected)/pageSize):Math.min(pages,/^[1-9]\d{0,6}$/.test(req.query.page)?Number(req.query.page):1)
  const shown=rows.slice((page-1)*pageSize,page*pageSize).map(r=>{
   const item=byId.get(identity(r))
   return {...r,item,link:'/admin/articles'+(r.kind==='series'?'/series':'')+'?id='+encodeURIComponent(r.id)}
  })
  const notice=req.user.proofNotice
  delete req.user.proofNotice
  res.render('proof-inbox',{...shell(req.user),section:'articles',notice,closed,pending,done:all.length-pending,
   rows:shown,selected:shown.find(r=>r.key===selected?.key),page,pages,changes})
 })
 return {summary}
}
