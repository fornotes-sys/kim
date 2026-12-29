import {spawn} from 'node:child_process'

const limit=10*1024*1024
const samples=180*16000*2
// Whisper can return a non-empty control token for a recording without speech.
const noSpeech=/^(?:(?:\[(?:BLANK_AUDIO|NO_SPEECH|SILENCE)\]|<\|nospeech\|>)[\s.,!?]*)+$/i
// A hint for the local recognizer only. Never rewrite a dictated name or term.
const vocabulary='Божественная литургия, исповедь, Причастие, молебен, панихида, сорокоуст, проскомидия, огласительные беседы, храм святых равноапостольных Кирилла и Мефодия на Пулковских высотах.'
export function voicePort(){
 const value=process.env.KIM_WHISPER_PORT||''
 return /^\d{1,5}$/.test(value)&&Number(value)>0&&Number(value)<=65535?Number(value):0
}

export function audioURL(value){
 if(typeof value!=='string'||value.length>8192)throw Error('media')
 const url=new URL(value)
 const hosts=(process.env.KIM_MAX_MEDIA_HOSTS||'').toLowerCase().split(',').map(s=>s.trim())
 if(url.protocol!=='https:'||url.port||url.username||url.password||
   !(url.hostname==='max.ru'||url.hostname.endsWith('.max.ru')||hosts.includes(url.hostname)))throw Error('media')
 return url.href
}

async function download(value){
 const response=await fetch(audioURL(value),{redirect:'error',signal:AbortSignal.timeout(20000)})
 if(!response.ok||!response.body||Number(response.headers.get('content-length'))>limit){
  await response.body?.cancel()
  throw Error('download')
 }
 let size=0
 const chunks=[]
 for await(const chunk of response.body){
  size+=chunk.length
  if(size>limit)throw Error('size')
  chunks.push(chunk)
 }
 if(!size)throw Error('empty')
 return Buffer.concat(chunks)
}

// No paths, URLs or captions from the user go to the decoder.
export function wav(data){
 return new Promise((resolve,reject)=>{
  const child=spawn('ffmpeg',['-v','error','-xerror','-nostdin','-protocol_whitelist','pipe',
   '-format_whitelist','ogg,mp3,mov,matroska,webm,wav,aac,flac','-i','pipe:0',
   '-map','0:a:0','-t','181','-ac','1','-ar','16000','-f','s16le','pipe:1'],
   {timeout:20000,killSignal:'SIGKILL',stdio:['pipe','pipe','ignore'],env:{PATH:process.env.PATH}})
  const chunks=[]
  let size=0
  child.on('error',reject)
  child.stdin.on('error',reject)
  child.stdout.on('data',chunk=>{
   size+=chunk.length
   if(size>samples)child.kill('SIGKILL')
   else chunks.push(chunk)
  })
  child.on('close',status=>{
   if(status!==0||size>samples||!size)return reject(Error('decode'))
   const header=Buffer.from('524946460000000057415645666d74201000000001000100803e0000007d0000020010006461746100000000','hex')
   header.writeUInt32LE(36+size,4)
   header.writeUInt32LE(size,40)
   resolve(Buffer.concat([header,...chunks]))
  })
  child.stdin.end(data)
 })
}

export function transcriptText(text){
 if(typeof text!=='string')throw Error('text')
 const transcript=text.trim()
 if(!transcript||transcript.length>3600||noSpeech.test(transcript)||transcript.includes(vocabulary)||!/[\p{L}\p{N}]/u.test(transcript))throw Error('text')
 return transcript
}

export async function transcribe(value,allowed=()=>true){
 const port=voicePort()
 if(!port)throw Error('disabled')
 if(!allowed())throw Error('permission')
 const audio=await wav(await download(value))
 if(!allowed())throw Error('permission')
 const form=new FormData()
 form.set('file',new Blob([audio],{type:'audio/wav'}),'voice.wav')
 form.set('language','ru')
 form.set('prompt',vocabulary)
 form.set('response_format','json')
 const result=await fetch('http://127.0.0.1:'+port+'/inference',{
  method:'POST',body:form,redirect:'error',signal:AbortSignal.timeout(120000)})
 if(!result.ok)throw Error('speech')
 const {text}=await result.json()
 return transcriptText(text)
}
