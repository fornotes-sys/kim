import {openSync,readSync,closeSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {albumLimit} from './photo-plan.mjs'

// A large gallery must not require a second, contiguous copy of the complete SQLite file.
export function snapshotDigest(path){
 const fd=openSync(path,'r')
 try{
  const hash=createHash('sha256'),chunk=Buffer.allocUnsafe(256*1024)
  for(;;){
   const n=readSync(fd,chunk,0,chunk.length,null)
   if(!n)return hash.digest('hex')
   hash.update(chunk.subarray(0,n))
  }
 }finally{closeSync(fd)}
}

export class BackupMediaError extends Error{}

// SQLite cannot enforce references inside items.doc. Check published entries and drafts alike.
export function verifyMedia(db){
 const media=db.prepare('SELECT data FROM media WHERE id=?')
 const checked=new Set()
 let entries=0
 function verifyPhoto(path){
  if(typeof path!=='string'||!path)throw new BackupMediaError('Нет фотографии')
  // Seed illustrations, including a former single photo turned into an album, ship with docs.
  if(/^assets\/img\/(?:[\w-]+\/)*[\w.-]+\.(?:webp|jpe?g|png)$/i.test(path))return
  if(!/^\/media\/[a-f0-9]{64}$/.test(path))throw new BackupMediaError('Неверный адрес фотографии')
  const id=path.slice(7)
  if(checked.has(id))return
  const bytes=media.get(id)?.data
  if(!bytes?.length)throw new BackupMediaError('Нет фотографии')
  if(createHash('sha256').update(bytes).digest('hex')!==id)throw new BackupMediaError('Повреждена фотография')
  checked.add(id)
 }
 for(const {doc} of db.prepare('SELECT doc FROM items').iterate()){
  entries++
  const item=JSON.parse(doc)
  if(item.kind==='album'){
   const {photos,cover}=item
   if(item.section!=='events'||!Array.isArray(photos)||photos.length<1||photos.length>albumLimit||
      !Number.isInteger(cover)||cover<0||cover>=photos.length||
      !photos.every(p=>p&&typeof p.alt==='string'&&p.alt.length<=250)||
      item.image!==photos[cover].image||item.alt!==photos[cover].alt)
    throw new BackupMediaError('Нарушена структура альбома или обложка')
   for(const photo of photos)verifyPhoto(photo.image)
  }else{
   if(item.photos!==undefined||item.cover!==undefined||item.kind!==undefined&&item.kind!=='photo')
    throw new BackupMediaError('Нарушена структура альбома или обложка')
   if(item.section!=='build'||item.image!=='')verifyPhoto(item.image)
  }
 }
 return entries
}
