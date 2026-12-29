// Test-only SMTP and IMAP peers. No relaying, DNS names, mail store or external sockets.
import {createServer} from 'node:net'
import tls from 'node:tls'
import {once} from 'node:events'
import {certificates} from './test-certificates.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'

const host='127.0.0.1'
function certificate(){
 const dir=mkdtempSync(join(tmpdir(),'kim-mail-'))
 try{return {...certificates(dir),minVersion:'TLSv1.2'}}
 finally{rmSync(dir,{recursive:true,force:true})}
}

function lines(socket,handle){
 let pending=''
 function read(chunk){
  pending+=chunk.toString()
  while(pending.includes('\r\n')){
   const end=pending.indexOf('\r\n'),line=pending.slice(0,end)
   pending=pending.slice(end+2)
   if(handle(line)===false){socket.off('data',read);return}
  }
 }
 socket.on('data',read)
 socket.on('error',()=>socket.destroy())
}

export async function mailFixture(t,direct=false){
 const keys=certificate(),context=tls.createSecureContext(keys)
 const user='tester',pass=randomBytes(16).toString('hex')
 const smtpAuth=Buffer.from('\0'+user+'\0'+pass).toString('base64')
 const state={messages:[],inbox:[],validity:1,commands:[],fetched:[],problems:[],smtpLogins:0,imapLogins:0}
 async function listen(server){
  const sockets=new Set()
  server.on('connection',socket=>{
   sockets.add(socket)
   socket.once('close',()=>sockets.delete(socket))
   socket.setTimeout(8000,()=>socket.destroy())
  })
  server.listen(0,host)
  await once(server,'listening')
  t.after(async()=>{
   for(const socket of sockets)socket.destroy()
   await new Promise(resolve=>server.close(resolve))
  })
  return server.address().port
 }
 function smtp(socket){
  socket.setNoDelay(true)
  const send=line=>socket.write(line+'\r\n')
  let authenticated=false,data
  if(direct||!socket.encrypted)send('220 localhost ESMTP')
  lines(socket,line=>{
   if(data){
    if(line!=='.'){data.push(line.replace(/^\.\./,'.'));return}
    if(state.reject)send('554 5.7.1 Message rejected')
    else{
     state.messages.push(Buffer.from(data.join('\r\n')+'\r\n'))
     send('250 2.0.0 Accepted')
    }
    data=null
    return
   }
   if(line.startsWith('EHLO '))return send(socket.encrypted?'250-localhost\r\n250 AUTH PLAIN':'250-localhost\r\n250 STARTTLS')
   if(line==='QUIT')return socket.end('221 Bye\r\n')
   if(!socket.encrypted){
    if(line!=='STARTTLS'){state.problems.push('SMTP before STARTTLS');socket.destroy();return false}
    send('220 Begin TLS')
    smtp(new tls.TLSSocket(socket,{isServer:true,secureContext:context}))
    return false
   }
   if(line==='AUTH PLAIN '+smtpAuth){
    authenticated=true
    state.smtpLogins++
    return send('235 2.7.0 Authenticated')
   }
   if(!authenticated)return send('535 5.7.8 Authentication required')
   if(/^(MAIL FROM|RCPT TO):/i.test(line))return send('250 OK')
   if(line==='DATA'){data=[];return send('354 End with dot')}
   state.problems.push('Unexpected SMTP command')
   send('500 Unsupported')
  })
 }
 function imap(socket){
  socket.setNoDelay(true)
  const send=line=>socket.write(line+'\r\n')
  let authenticated=false,opened=false
  send('* OK IMAP ready')
  lines(socket,line=>{
   const [tag,verb,...parts]=line.split(' '),args=parts.join(' ')
   const ok=()=>send(tag+' OK '+verb+' completed')
   state.commands.push(verb==='UID'?'UID '+parts[0]:verb)
   if(verb==='CAPABILITY')send('* CAPABILITY IMAP4rev1 NAMESPACE')
   else if(verb==='LOGIN'&&args.replaceAll('"','')===user+' '+pass){
    authenticated=true
    state.imapLogins++
   }else if(!authenticated)return send(tag+' NO Authentication required')
   else if(verb==='NAMESPACE')send('* NAMESPACE (("" "/")) NIL NIL')
   else if(['LIST','LSUB'].includes(verb))send('* '+verb+' () "/" "INBOX"')
   else if(verb==='EXAMINE'&&args.replaceAll('"','')==='INBOX'){
    opened=true
    send('* FLAGS (\\Seen)')
    send('* '+state.inbox.length+' EXISTS')
    send('* OK [UIDVALIDITY '+state.validity+'] Validity')
    send('* OK [UIDNEXT '+(state.inbox.length+1)+'] Next')
    return send(tag+' OK [READ-ONLY] Open')
   }else if(verb==='UID'&&opened&&parts[0]==='SEARCH'){
    const first=Number(args.match(/UID (\d+):\*/)?.[1]||1)
    const hits=state.inbox.map((_,i)=>i+1).filter(uid=>uid>=first)
    send('* SEARCH '+hits.join(' '))
   }else if(verb==='UID'&&opened&&parts[0]==='FETCH'){
    const id=Number(parts[1]),source=state.inbox[id-1]
    const section=args.match(/BODY\.PEEK\[(HEADER\.FIELDS \(([^)]+)\))?\](<0\.8388608>)?/i)
    if(!source||!section)return send(tag+' BAD Only PEEK is supported')
    const fields=section[2]?.toLowerCase().split(' ')
    const body=fields?source.split('\r\n\r\n')[0].split('\r\n').filter(h=>fields.includes(h.split(':')[0].toLowerCase())).join('\r\n')+'\r\n\r\n':source
    state.fetched.push({id,headersOnly:!!fields})
    const meta=fields?'RFC822.SIZE '+Buffer.byteLength(source):'INTERNALDATE "29-Dec-2026 10:00:00 +0300"'
    send('* '+id+' FETCH (UID '+id+' '+meta+' BODY['+(section[1]||'')+']'+(section[3]?'<0>':'')+' {'+Buffer.byteLength(body)+'}\r\n'+body+')')
   }else if(verb==='LOGOUT')send('* BYE')
   else{
    state.problems.push('Unexpected IMAP command '+verb)
    return send(tag+' BAD Unsupported')
   }
   ok()
  })
 }
 const env={SMTP_HOST:host,SMTP_PORT:await listen(direct?tls.createServer(keys,smtp):createServer(smtp)),SMTP_USER:user,SMTP_PASS:pass,SMTP_FROM:'site@example.test',
  IMAP_HOST:host,IMAP_PORT:await listen(tls.createServer(keys,imap)),IMAP_USER:user,IMAP_PASS:pass,IMAP_FOLDER:'INBOX'}
 function trust(){
  const previous=tls.getCACertificates('default')
  tls.setDefaultCACertificates([keys.ca])
  t.after(()=>tls.setDefaultCACertificates(previous))
 }
 return {env,state,trust}
}
