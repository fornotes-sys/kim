import {DatabaseSync} from 'node:sqlite'
import {existsSync,lstatSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {checkRestoredKeys,decryptStored} from './backup-settings.mjs'
import {draftBatches} from './article-proposals.mjs'

const stamp=home=>join(home,'.editorial-ready')
const failed='Проверьте постоянную базу, ключ и последнюю резервную копию.'
function requireState(ok){if(!ok)throw Error(failed)}
function checkTables(db,required){
 const tables=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row=>row.name))
 requireState(required.every(name=>tables.has(name)))
 requireState(!db.prepare('PRAGMA foreign_key_check').get())
}

// Check before the importer or server can create tables, reset a password or
// fill gaps in a previously accepted database. A fresh disk has no receipt.
export function inspectStore(home,key){
 const file=join(home,'kim.sqlite'),ledger=join(home,'subscriptions.sqlite')
 let sealed=existsSync(stamp(home))
 if(!existsSync(file)){
  requireState(!sealed&&!existsSync(ledger)&&!existsSync(join(home,'backups')))
  return {initialized:false,fresh:true}
 }
 let db,contacts
 try{
  requireState(lstatSync(file).isFile())
  db=new DatabaseSync(file,{readOnly:true})
  requireState(db.prepare('PRAGMA quick_check').get().quick_check==='ok')
  const row=db.prepare('SELECT v FROM settings WHERE k=?')
  const get=k=>JSON.parse(row.get(k)?.v||'{}')
  // A verified portable recovery set contains SQLite files, not dotfiles.
  // Never downgrade a restored installation to a first-run import.
  sealed=sealed||get('editorial-ready-v1').done===true
  requireState(!get('seo').approvedOrigin)
  const proof=get('render-key-v1').data
  if(proof)requireState(decryptStored(key,proof)==='kim-persistent-v1')
  const login=get('login')
  if(sealed||login.salt||login.digest){
   requireState(login.salt&&/^[0-9a-f]{128}$/i.test(login.digest||''))
  }
  if(sealed){
   requireState(proof&&existsSync(ledger)&&draftBatches.every(b=>get(b.receipt).done))
   checkTables(db,['article_versions','article_releases','article_reads','article_plans','article_edits',
    'article_briefs','notes','intentions','readings','note_routes','staff'])
   const ids=new Set(db.prepare('SELECT DISTINCT id FROM article_versions').all().map(row=>row.id))
   for(let i=1;i<=200;i++)requireState(ids.has(String(i).padStart(2,'0')))
  }
  contacts=existsSync(ledger)?new DatabaseSync(ledger,{readOnly:true}):new DatabaseSync(':memory:')
  requireState(contacts.prepare('PRAGMA quick_check').get().quick_check==='ok')
  if(sealed)checkTables(contacts,['pending','optins','receipt','bulletin','delivery','visit_reminders'])
  checkRestoredKeys(db,contacts,key)
  return {initialized:sealed,hasLogin:!!login.salt}
 }catch{throw Error(failed)}
 finally{contacts?.close();db?.close()}
}

export function markReady(home){
 const file=join(home,'kim.sqlite')
 requireState(existsSync(file)&&lstatSync(file).isFile())
 const db=new DatabaseSync(file)
 try{
  db.prepare('INSERT OR REPLACE INTO settings(k,v) VALUES(?,?)').run('editorial-ready-v1',JSON.stringify({done:true}))
 }finally{db.close()}
 if(!existsSync(stamp(home)))writeFileSync(stamp(home),'v1\n',{flag:'wx',mode:0o600})
}
