// Loaded only by the isolated integration test child.
import nodemailer from 'nodemailer'
import fs from 'node:fs'
nodemailer.createTransport=()=>({async sendMail({to,text,messageId,inReplyTo,references}){
 fs.appendFileSync(process.env.KIM_DATA+'/outbox',JSON.stringify({to,text,messageId,inReplyTo,references})+'\n')
 if(text.includes('Сбой'))throw Error('offline')
 return {accepted:[to]}
}})

import dns from 'node:dns/promises'
import {ImapFlow} from 'imapflow'
dns.lookup=async host=>[{address:host==='private.example.test'?'127.0.0.1':'93.184.216.34',family:4}]
const mock=nodemailer.createTransport
nodemailer.createTransport=options=>({...mock(),async verify(){
 if(!options.requireTLS||!options.tls.rejectUnauthorized||options.auth.pass==='wrong')throw Object.assign(Error(),{code:'EAUTH'})
 return true
}})
ImapFlow.prototype.connect=async function(){
 if(!this.options.secure||this.options.auth.pass==='wrong')throw Error('offline')
}
ImapFlow.prototype.mailboxOpen=async function(folder,options){
 if(folder!=='INBOX'||!options.readOnly)throw Error('folder')
 this.source=fs.existsSync(process.env.KIM_DATA+'/incoming')?fs.readFileSync(process.env.KIM_DATA+'/incoming'):null
 return {exists:this.source?1:0,uidValidity:1,uidNext:this.source?2:1}
}
ImapFlow.prototype.close=function(){}
ImapFlow.prototype.search=async function(){return this.source?[1]:[]}
ImapFlow.prototype.fetchOne=async function(uid,query){
 if(query.headers)return {headers:this.source.subarray(0,this.source.indexOf('\r\n\r\n')+4),size:this.source.length}
 return {source:this.source,internalDate:new Date()}
}
