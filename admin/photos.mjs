import sharp from 'sharp'
import multer from 'multer'
import {PhotoError,albumLimit,planPhotos,photoFields} from './photo-plan.mjs'

const mb=1024*1024
// Count actual image bytes while receiving the parts, including chunked requests.
// An oversized batch must not build twelve separate 8 MiB buffers.
const storage={
 _handleFile(req,file,done){
  const chunks=[]
  file.stream.on('data',chunk=>{
   req.photoBytes=(req.photoBytes||0)+chunk.length
   if(req.photoBytes<=32*mb)chunks.push(chunk)
  })
  file.stream.on('end',()=>{
   if(req.photoBytes>32*mb)return done(new PhotoError('За один раз можно загрузить до 32 МБ фотографий'))
   const buffer=Buffer.concat(chunks)
   done(null,{size:buffer.length,buffer})
  })
 },
 _removeFile(req,file,done){delete file.buffer;done(null)}
}
const receive=multer({storage,limits:req=>({
 files:req.params.section==='events'?albumLimit:1,fileSize:8*mb,fields:18,fieldSize:20000
})}).array('photo',albumLimit)
export function photoUpload(req,res,next){
 receive(req,res,err=>{
  if(!err||err instanceof PhotoError)return next(err)
  const message=err.code==='LIMIT_FILE_SIZE'?'Размер каждой фотографии не должен превышать 8 МБ':
   err.code==='LIMIT_FILE_COUNT'?(req.params.section==='events'?'В альбоме может быть до 12 фотографий':'Выберите одну фотографию'):
    'Проверьте поля формы и загруженные файлы'
  next(new PhotoError(message))
 })
}

export const photoPaths=item=>[item.image,...(item.photos||[]).map(p=>p.image)]

async function convert(file){
 try{
  const img=sharp(file.buffer,{limitInputPixels:32000000,failOn:'error'})
  const {format}=await img.metadata()
  if(!['webp','jpeg','png'].includes(format))throw new Error()
  return await img.rotate().resize({width:2200,height:2200,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toBuffer()
 }catch{
  throw new PhotoError('Нужна фотография JPEG, PNG или WebP до 32 мегапикселей')
 }finally{delete file.buffer}
}

export async function preparePhotos({section,prev,b,files=[],hash}){
 const selection=planPhotos(section,prev,b,files.length)
 // Decode sequentially. No database changes until the whole batch is ready.
 const media=new Map(),paths=[]
 for(const file of files){
  const bytes=await convert(file)
  const id=hash(bytes)
  media.set(id,bytes)
  paths.push('/media/'+id)
 }
 return {media,fields:photoFields(prev,selection,paths)}
}
