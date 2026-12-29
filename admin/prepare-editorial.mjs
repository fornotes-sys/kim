// Explicit, offline, one database. Run before starting the HTTP server.
import {DatabaseSync} from 'node:sqlite'
import {existsSync,lstatSync,mkdirSync,readFileSync,realpathSync} from 'node:fs'
import {dirname,isAbsolute,join,relative,resolve,sep} from 'node:path'
import {randomUUID} from 'node:crypto'
import {addIssues,packetName,readIssues,receipt} from './series-data.mjs'
import {articles} from './articles.mjs'
import {draftBatches,privateProposals,packetLimit} from './article-proposals.mjs'

process.umask(0o077)
const env=process.env
function check(value,message='Не удалось проверить все 200 статей.'){if(!value)throw Error(message)}
const repo=realpathSync(dirname(import.meta.dirname))
function outside(path,root){
 const rel=relative(root,path)
 return isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep)
}
function privateDir(dir,create=false){
 check(dir&&isAbsolute(dir),'Укажите абсолютный путь к закрытому каталогу.')
 const root=create?repo:join(repo,'docs')
 const warning='Храните базу вне проекта и подборки вне открытой части сайта.'
 check(outside(resolve(dir),root),warning)
 if(create)mkdirSync(dir,{recursive:true,mode:0o700})
 const real=realpathSync(dir)
 check(outside(real,root)&&lstatSync(real).isDirectory(),warning)
 return real
}
function snapshot(file,home){
 // The writer holds BEGIN IMMEDIATE. Use a second connection to copy
 // the committed state, including WAL, before adding any drafts.
 const dest=join(home,'before-editorial-'+Date.now()+'-'+randomUUID()+'.sqlite')
 const reader=new DatabaseSync(file,{readOnly:true})
 try{reader.prepare('VACUUM INTO ?').run(dest)}finally{reader.close()}
 const copy=new DatabaseSync(dest,{readOnly:true})
 try{check(copy.prepare('PRAGMA integrity_check').get().integrity_check==='ok','Проверьте резервную копию.')}
 finally{copy.close()}
}
const ids=Array.from({length:200},(_,i)=>String(i+1).padStart(2,'0'))
function prepare(){
 check(env.KIM_MAINTENANCE!=='1','Во время обслуживания импорт отключён.')
 const home=privateDir(env.KIM_DATA,true),file=join(home,'kim.sqlite')
 const existing=existsSync(file)
 if(existing)check(lstatSync(file).isFile(),'Нужен обычный файл базы.')
 const db=new DatabaseSync(file)
 try{
  db.exec('PRAGMA busy_timeout=3000; BEGIN IMMEDIATE')
  const tables=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row=>row.name))
  check(!tables.size||tables.has('settings')||tables.has('article_versions'),'Выбрана другая база.')
  db.exec('CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT NOT NULL)')
  const get=k=>JSON.parse(db.prepare('SELECT v FROM settings WHERE k=?').get(k)?.v||'{}')
  check(!get('seo').approvedOrigin,'Индексация уже разрешена. Остановите запуск и проверьте настройки.')
  const before=new Set(tables.has('article_versions')?db.prepare('SELECT DISTINCT id FROM article_versions').all().map(r=>r.id):[])
  const pending=ids.filter(id=>!before.has(id))
  const packets=[]
  for(const batch of draftBatches){
   const missing=pending.some(id=>+id>=batch.start&&+id<=batch.end)
   if(get(batch.receipt).done){
    check(!missing,'Неполная подборка №'+batch.label+' при существующей отметке импорта. Проверьте копию базы.')
    continue
   }
   const path=join(privateDir(env.KIM_DRAFTS_DIR||home),batch.name)
   check(existsSync(path)&&lstatSync(path).isFile()&&lstatSync(path).size<=packetLimit,'Нужен исходный файл '+batch.name)
   packets.push(privateProposals(readFileSync(path),batch))
  }
  let issues
  if(!get(receipt).done){
   const path=join(env.KIM_DRAFTS_DIR||home,packetName)
   if(existsSync(path))issues=readIssues(join(privateDir(env.KIM_DRAFTS_DIR||home),packetName))
  }
  const backup=!!(existing&&tables.size&&(pending.length||packets.length||issues))
  if(backup)snapshot(file,home)
  const editor=articles(db,check)
  const {missing,additional}=editor.view({})
  const plan=[...missing,...additional].filter(a=>Number(a.id)>0).map(a=>a.id)
  check(plan.every(id=>pending.includes(id)&&Number(id)<=124))
  if(plan.length)editor.change({op:'import',batch:'all',ids:plan.join(',')},'Редакционный план',key=>key==='editArticles')
  for(const packet of packets){
   const added=editor.importBatch(packet)
   db.prepare('INSERT OR REPLACE INTO settings(k,v) VALUES(?,?)').run(packet.batch.receipt,JSON.stringify({done:true,added,at:Date.now()}))
  }
  const rows=new Map(editor.view({}).queue.rows.map(a=>[a.id,a]))
  const latest=db.prepare('SELECT doc FROM article_versions WHERE id=? ORDER BY rev DESC LIMIT 1')
  check(ids.every(id=>JSON.parse(latest.get(id)?.doc||'{}').id===id))
  check(ids.every(id=>rows.get(id)?.title?.trim()&&rows.get(id)?.body?.trim()))
  check(pending.every(id=>rows.get(id).rev===1&&rows.get(id).stage==='draft'&&!rows.get(id).online&&!rows.get(id).scheduled))
  const series=issues?addIssues(db,issues):undefined
  db.exec('COMMIT')
  return {total:ids.length,series,added:pending.length,indexing:false,backup}
 }catch(error){
  if(db.isTransaction)db.exec('ROLLBACK')
  throw error
 }finally{db.close()}
}
try{console.log(JSON.stringify(prepare()))}
catch(e){console.error('Редакция не подготовлена.',e.message);process.exitCode=1}
