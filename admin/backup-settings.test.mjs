import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createCipheriv,randomBytes} from 'node:crypto'
import {checkRestoredKeys,checkSettings} from './backup-settings.mjs'

function fixture(t){
 const main=new DatabaseSync(':memory:'),ledger=new DatabaseSync(':memory:')
 t.after(()=>{main.close();ledger.close()})
 const key=randomBytes(32)
 function wrap(value,secret=key){
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',secret,iv)
  const plain=typeof value==='string'?value:JSON.stringify(value)
  return Buffer.concat([iv,cipher.update(plain),cipher.final(),cipher.getAuthTag()]).toString('base64')
 }
 return {main,ledger,key,wrap,verify:()=>checkRestoredKeys(main,ledger,key)}
}

test('Репетиция · обе базы, текстовые и JSON-поля, незавершённая проверка почты',t=>{
 const {main,ledger,key,wrap,verify}=fixture(t)
 main.exec(`CREATE TABLE settings(k TEXT PRIMARY KEY,v TEXT);
  CREATE TABLE notes(body TEXT); CREATE TABLE note_routes(dest TEXT);
  CREATE TABLE questions(payload TEXT); CREATE TABLE priest_alerts(target TEXT);
  CREATE TABLE priest_max(data TEXT);`)
 ledger.exec(`CREATE TABLE optins(email TEXT); CREATE TABLE pending(email TEXT);
  CREATE TABLE visit_reminders(contact TEXT);`)
 const to='sample@example.test'
 const setting=(name,value)=>main.prepare('INSERT INTO settings VALUES(?,?)').run(name,JSON.stringify(value))
 setting('bank',{secret:wrap('test-secret')})
 setting('delivery',{health:wrap({to}),repose:wrap({to})})
 for(const name of ['mail-smtp','mail-imap','priestMax'])setting(name,{data:wrap({name})})
 setting('mail-test',{sentAt:42,data:wrap({to,state:'waiting'})})
 main.prepare('INSERT INTO notes VALUES(?)').run(wrap('Учебный текст\nВторая строка'))
 main.prepare('INSERT INTO note_routes VALUES(?)').run(wrap({to}))
 main.prepare('INSERT INTO questions VALUES(?)').run(wrap({email:to,question:'Учебный вопрос'}))
 main.prepare('INSERT INTO priest_alerts VALUES(?)').run(wrap({email:to}))
 main.prepare('INSERT INTO priest_max VALUES(?)').run(wrap({}))
 ledger.prepare('INSERT INTO pending VALUES(?)').run(wrap(to))
 ledger.prepare('INSERT INTO optins VALUES(?)').run(wrap(to))
 ledger.prepare('INSERT INTO visit_reminders VALUES(?)').run(wrap({to,stop:'test'}))
 main.exec('PRAGMA query_only=ON')
 ledger.exec('PRAGMA query_only=ON')
 assert.equal(checkSettings(main,key),6)
 assert.equal(verify(),15)
})

test('Репетиция · другой ключ даже у одной поздней записи реестра запрещает успешную проверку',t=>{
 const {main,ledger,key,wrap,verify}=fixture(t)
 main.exec('CREATE TABLE settings(k TEXT PRIMARY KEY,v TEXT)')
 main.prepare("INSERT INTO settings VALUES('bank',?)").run(JSON.stringify({secret:wrap('test-secret')}))
 const other=randomBytes(32)
 for(const [table,column,text] of [['pending','email',true],['optins','email',true],['visit_reminders','contact',false]]){
  ledger.exec(`CREATE TABLE ${table}(${column} TEXT)`)
  const add=ledger.prepare(`INSERT INTO ${table} VALUES(?)`)
  const value=text?'sample@example.test':{to:'sample@example.test',stop:'test'}
  add.run(wrap(value))
  assert.equal(verify(),2)
  add.run(wrap(value,other))
  assert.equal(checkSettings(main,key),1)
  assert.throws(verify,{message:'Restored data or key verification failed'})
  ledger.exec(`DROP TABLE ${table}`)
 }
})

test('Репетиция · ранние схемы и пустой комплект не дают ложного подтверждения ключа',t=>{
 const {main,ledger,wrap,verify}=fixture(t)
 main.exec(`CREATE TABLE settings(v); CREATE TABLE contacts(email TEXT);
  INSERT INTO contacts VALUES('legacy@example.test')`)
 ledger.exec('CREATE TABLE optins(v); CREATE TABLE receipt(v); CREATE TABLE delivery(v)')
 assert.equal(verify(),0)
 main.exec(`DROP TABLE settings; CREATE TABLE settings(k TEXT PRIMARY KEY,v TEXT);
  INSERT INTO settings VALUES('mail-test','{"sentAt":42}'),('mail-smtp','{"version":2}');
  CREATE TABLE notes(body TEXT)`)
 assert.equal(verify(),0)
 main.prepare('INSERT INTO notes VALUES(?)').run(wrap('Учебная записка'))
 assert.equal(verify(),1)
})

test('Репетиция · ошибка содержимого не раскрывает адрес, текст и значения конвертов',t=>{
 const {main,wrap,verify}=fixture(t)
 main.exec('CREATE TABLE questions(payload TEXT)')
 const add=main.prepare('INSERT INTO questions VALUES(?)')
 add.run(wrap({question:'Пример'}))
 assert.equal(verify(),1)
 for(const value of [wrap('private-marker@example.test'),wrap('null'),'damaged',null]){
  add.run(value)
  assert.throws(verify,{message:'Restored data or key verification failed'})
  main.exec('DELETE FROM questions WHERE rowid>1')
 }
})
