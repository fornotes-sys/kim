// Loaded only by the isolated integration test child.
import nodemailer from 'nodemailer'
import fs from 'node:fs'
nodemailer.createTransport=()=>({async sendMail({to,text,messageId,inReplyTo,references}){
 fs.appendFileSync(process.env.KIM_DATA+'/outbox',JSON.stringify({to,text,messageId,inReplyTo,references})+'\n')
 if(text.includes('Сбой'))throw Error('offline')
 return {accepted:[to]}
}})
