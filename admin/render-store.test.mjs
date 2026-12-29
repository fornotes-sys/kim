import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync,renameSync,readFileSync,existsSync} from 'node:fs'
import {randomBytes,createCipheriv} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {inspectStore,markReady} from './render-store.mjs'
import {draftBatches} from './article-proposals.mjs'

test('Render · не повышать права пароля просмотра и не писать во временную папку без диска',()=>{
 const password=randomBytes(24).toString('hex')
 const base={PORT:'3010',RENDER_EXTERNAL_URL:'https://example.test',KIM_KEY:randomBytes(32).toString('hex'),
  KIM_RENDER_MODE:'persistent',KIM_PASSWORD:password}
 // Never try a first deployment from a test runner with an attached data disk.
 const owners=['',password]
 if(existsSync('/proc/self/mountinfo')&&!readFileSync('/proc/self/mountinfo','utf8').split('\n').some(s=>s.split(' ')[4]==='/var/data'))owners.push(randomBytes(24).toString('hex'))
 for(const owner of owners){
  const r=spawnSync(process.execPath,['render-editorial.mjs'],{cwd:import.meta.dirname,env:{...base,KIM_OWNER_PASSWORD:owner},encoding:'utf8',timeout:15000})
  assert.equal(r.status,1)
  assert.match(r.stderr,!owner||owner===password?/отдельный пароль/:/постоянный диск/)
  assert.ok(!r.stderr.includes(password)&&!r.stderr.includes(base.KIM_KEY))
 }
})

test('Render · замена ключа, утрата базы, входа или статьи останавливают повторный импорт',t=>{
 const home=mkdtempSync(join(tmpdir(),'kim-store-'))
 t.after(()=>rmSync(home,{recursive:true,force:true}))
 const file=join(home,'kim.sqlite'),ledger=join(home,'subscriptions.sqlite')
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
 const data=Buffer.concat([iv,cipher.update('kim-persistent-v1'),cipher.final(),cipher.getAuthTag()]).toString('base64')
 const inspect=()=>inspectStore(home,key)
 assert.equal(inspect().initialized,false)
 const db=new DatabaseSync(file)
 db.exec('CREATE TABLE settings(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE article_versions(id TEXT PRIMARY KEY); BEGIN')
 const save=(k,v)=>db.prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run(k,JSON.stringify(v))
 for(const b of draftBatches)save(b.receipt,{done:true})
 const login={salt:randomBytes(32).toString('hex'),digest:randomBytes(64).toString('hex')}
 save('login',login)
 save('render-key-v1',{data})
 const add=db.prepare('INSERT INTO article_versions VALUES(?)')
 for(let i=1;i<=200;i++)add.run(String(i).padStart(2,'0'))
 db.exec('COMMIT')
 for(const name of ['article_releases','article_reads','article_plans','article_edits','article_briefs',
  'notes','intentions','readings','note_routes','staff'])db.exec('CREATE TABLE '+name+'(id TEXT PRIMARY KEY)')
 const contacts=new DatabaseSync(ledger)
 for(const name of ['pending','optins','receipt','bulletin','delivery','visit_reminders'])contacts.exec('CREATE TABLE '+name+'(id TEXT PRIMARY KEY)')
 contacts.close()
 markReady(home)
 rmSync(join(home,'.editorial-ready'))
 assert.ok(inspect().initialized)
 markReady(home)
 assert.ok(inspect().initialized&&inspect().hasLogin)
 assert.throws(()=>inspectStore(home,randomBytes(32)),/Проверьте/)
 save('login',{})
 assert.throws(inspect)
 save('login',login)
 save('seo',{approvedOrigin:'https://example.test'})
 assert.throws(inspect)
 save('seo',{})
 db.exec("DELETE FROM article_versions WHERE id='01'")
 assert.throws(inspect)
 add.run('01')
 db.exec('DROP TABLE readings')
 assert.throws(inspect)
 db.exec('CREATE TABLE readings(id TEXT PRIMARY KEY)')
 db.close()
 assert.ok(inspect().initialized)
 renameSync(ledger,ledger+'.saved')
 assert.throws(inspect)
 new DatabaseSync(ledger).close()
 assert.throws(inspect)
 rmSync(ledger)
 renameSync(ledger+'.saved',ledger)
 renameSync(file,file+'.saved')
 assert.throws(inspect)
})
