import {createDecipheriv} from 'node:crypto'

// Use exactly the same decoding for live settings and for the offline restore drill.
export function decryptStored(key,value){
 const b=Buffer.from(value,'base64'),c=createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
 c.setAuthTag(b.subarray(-16))
 return Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString()
}

export function checkSettings(db,key){
 const row=db.prepare('SELECT v FROM settings WHERE k=?')
 const setting=name=>JSON.parse(row.get(name)?.v||'{}')
 let count=0
 function verify(value,json){
  const decoded=decryptStored(key,value)
  if(json)JSON.parse(decoded)
  count++
 }
 try{
  const {secret}=setting('bank')
  if(secret)verify(secret,false)
  for(const entry of Object.values(setting('delivery')))verify(entry,true)
  for(const name of ['mail-smtp','mail-imap','priestMax']){
   const {data}=setting(name)
   if(data)verify(data,true)
  }
  return count
 }catch{throw Error('Stored settings or key verification failed')}
}

// Only the offline drill walks the correspondence and the independently dated
// subscription ledger. Old releases do not have every table or column.
export function checkRestoredKeys(mainDb,ledgerDb,key){
 const has=(db,table,column)=>db.prepare('SELECT 1 FROM pragma_table_info(?) WHERE name=?').get(table,column)
 let count=0
 function verify(value,json){
  const decoded=decryptStored(key,value)
  if(json){
   const record=JSON.parse(decoded)
   if(!record||typeof record!=='object'||Array.isArray(record))throw Error()
  }
  count++
 }
 try{
  if(has(mainDb,'settings','k')&&has(mainDb,'settings','v')){
   count+=checkSettings(mainDb,key)
   const probe=mainDb.prepare("SELECT v FROM settings WHERE k='mail-test'").get()
   if(probe){
    const {data}=JSON.parse(probe.v)
    if(data)verify(data,true)
   }
  }
  // Only these application-owned identifiers are interpolated. The old contacts
  // list and the ledger's receipt and delivery records are not encrypted envelopes.
  for(const [db,table,column,json] of [
   [mainDb,'notes','body',false],
   [mainDb,'note_routes','dest',true],
   [mainDb,'questions','payload',true],
   [mainDb,'priest_alerts','target',true],
   [mainDb,'priest_max','data',true],
   [ledgerDb,'pending','email',false],
   [ledgerDb,'optins','email',false],
   [ledgerDb,'visit_reminders','contact',true]
  ]){
   if(!has(db,table,column))continue
   for(const row of db.prepare(`SELECT ${column} AS value FROM ${table}`).iterate())verify(row.value,json)
  }
  return count
 }catch{
  // A JSON parser error can include the actual message or address.
  throw Error('Restored data or key verification failed')
 }
}
