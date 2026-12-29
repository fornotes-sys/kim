import {ImapFlow} from 'imapflow'
import {simpleParser} from 'mailparser'
import {createHash,randomUUID} from 'node:crypto'

const digest=value=>createHash('sha256').update(value).digest('hex')
const ids=value=>String([value].flat().join(' ')).match(/<[^<>\s]{1,500}>/g)||[]
const maxSize=8*1024*1024
const parse=source=>simpleParser(source,{skipTextToHtml:true,skipImageLinks:true,maxHtmlLengthToParse:maxSize})

// Apply the same exclusions to mailbox probes and private correspondence, before reading a body.
export const replyFields=['From','In-Reply-To','References','Auto-Submitted','List-ID','Precedence','X-Autoreply','X-Autorespond','Content-Type']
export function replySender(m){
 const from=m.from?.value||[]
 if(from.length!==1||m.headerLines.filter(h=>h.key==='from').length!==1||
    m.headerLines.some(h=>['list-id','x-autoreply','x-autorespond'].includes(h.key))||
    !/^no$/i.test(m.headers.get('auto-submitted')||'no')||
    /bulk|list|junk|auto_reply/i.test(m.headers.get('precedence')||'')||
    m.headers.get('content-type')?.value==='multipart/report')return
 return from[0].address?.toLowerCase()
}

export function questionMail({onIncoming=()=>{},db,env,unpack,save,transaction,clientFactory=options=>new ImapFlow(options)}){
 db.exec(`CREATE TABLE IF NOT EXISTS question_links(
  key TEXT PRIMARY KEY, question INTEGER NOT NULL, created INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS question_cursor(
  account TEXT PRIMARY KEY, validity TEXT, last INTEGER, skipped INTEGER DEFAULT 0)`)
 const link=db.prepare('INSERT INTO question_links VALUES(?,?,?)')
 const find=db.prepare('SELECT question FROM question_links WHERE key=?')
 const getRow=db.prepare('SELECT * FROM questions WHERE id=?')
 const {IMAP_HOST:host,IMAP_USER:user,IMAP_PASS:pass,IMAP_FOLDER:folder='INBOX',SMTP_FROM:from}=env
 const port=Number(env.IMAP_PORT||993)
 const configured=!!(host&&user&&pass)
 const account=digest(JSON.stringify([host,port,user,folder]))
 const status={state:configured?'Ожидает проверки':host?'Проверьте настройки IMAP':'IMAP не подключён',skipped:0}
 let busy=false,stopped=false,timer,current
 function prepare(q,entry){
  const messageId='<kim.'+randomUUID()+'@'+from.split('@').at(-1)+'>'
  const refs=(q.replies||[]).filter(r=>['sent','incoming'].includes(r.state)&&r.messageId).map(r=>r.messageId).slice(-12)
  entry.messageId=messageId
  transaction(()=>{
   save(q)
   link.run(digest(messageId),q.id,entry.time)
  })
  return {messageId,...(refs.length?{references:refs,inReplyTo:refs.at(-1)}:{})}
 }
 function match(m){
  const sender=replySender(m)
  if(!sender)return
  const refs=ids([m.inReplyTo,...[m.references||[]].flat()])
  const known=new Set(refs.map(id=>find.get(digest(id))?.question).filter(Boolean))
  if(known.size!==1)return
  const row=getRow.get([...known][0])
  if(!row)return
  const q=unpack(row)
  if(q.email.toLowerCase()!==sender)return
  if(!q.replies?.some(r=>refs.includes(r.messageId)&&['sent','incoming','sending','unknown'].includes(r.state)))return
  return q
 }
 async function scan(client){
  const box=await client.mailboxOpen(folder,{readOnly:true})
  const validity=String(box.uidValidity)
  const cursor=db.prepare('SELECT * FROM question_cursor WHERE account=?').get(account)
  const last=cursor?.validity===validity?cursor.last:0
  status.skipped=cursor?.skipped||0
  const first=db.prepare('SELECT min(created) AS time FROM question_links').get().time
  if(!first||!box.exists||box.uidNext<=last+1)return
  const criteria=last?{uid:(last+1)+':*'}:{since:new Date(first-86400000)}
  const found=await client.search(criteria,{uid:true})
  if(!Array.isArray(found))throw Error('search')
  const batch=found.filter(n=>n>last).sort((a,b)=>a-b).slice(0,100)
  const mark=db.prepare('INSERT OR REPLACE INTO question_cursor VALUES(?,?,?,?)')
  for(const uid of batch){
   const meta=await client.fetchOne(String(uid),{size:true,headers:[...replyFields,'Message-ID']},{uid:true})
   if(!meta?.headers)throw Error('header')
   const header=await parse(meta.headers).catch(()=>null)
   let inbound,skip=!header
   if(header&&match(header)){
    if(!meta.size||meta.size>maxSize)skip=true
    else{
     const full=await client.fetchOne(String(uid),{source:{start:0,maxLength:maxSize},internalDate:true},{uid:true})
     if(!full?.source||full.source.length!==meta.size)throw Error('source')
     const m=await parse(full.source).catch(()=>null)
     const body=m?.text?.trim()
     if(body&&body.length<=200000){
      const messageId=ids(m.messageId)[0]
      inbound={m,key:digest(messageId||full.source),messageId,body,time:Number(full.internalDate)||Date.now()}
     }else skip=true
    }
   }
   if(stopped)return
   transaction(()=>{
    if(inbound&&!find.get(inbound.key)){
     const q=match(inbound.m)
     if(q){
      const previous=q.replies.at(-1)
      if(previous.state==='sending'){
       if(Date.now()-previous.time<120000)throw Error('retry')
       previous.state='unknown'
      }
      const {key,body,time,messageId}=inbound
      q.replies.push({messageId,body,time,actor:q.email,state:'incoming'})
      q.status='В работе'
      q.seen=0
      q.activity=Date.now()
      save(q)
      link.run(key,q.id,time)
      onIncoming(q.id,q.replies.length)
     }
    }
    mark.run(account,validity,uid,status.skipped+Number(skip))
   })
   if(skip)status.skipped++
  }
 }
 async function poll(){
  if(stopped||!configured||busy)return
  busy=true
  let client
  try{
   client=await clientFactory({host,port,secure:true,auth:{user,pass},logger:false,disableAutoIdle:true,
    connectionTimeout:15000,socketTimeout:30000,tls:{rejectUnauthorized:true}})
   if(stopped)return
   current=client
   client.on('error',()=>client.close())
   await client.connect()
   await scan(client)
   status.state='Почта проверена'
   status.time=Date.now()
  }catch{
   status.state='Ошибка проверки IMAP. Повтор через минуту'
  }finally{
   current=null
   client?.close()
   busy=false
  }
 }
 function start(){
  if(!configured)return
  void poll()
  timer=setInterval(poll,60000).unref()
 }
 function stop(){stopped=true;clearInterval(timer);current?.close()}
 return {start,stop,poll,prepare,status}
}
