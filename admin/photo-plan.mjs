// Shared by the server and the static demo. Never trust media URLs from a form.
export const albumLimit=12
export class PhotoError extends Error{}
function requirePhoto(ok,message='Проверьте состав альбома и выберите обложку'){
 if(!ok)throw new PhotoError(message)
}

function caption(value){
 requirePhoto(typeof value==='string'&&value.length<=250,'В подписи к фотографии должно быть не больше 250 символов')
 return value.trim()
}
function composition(b,prev,count){
 const old=prev?.photos||(prev?.image?[{image:prev.image,alt:prev.alt||''}]:[])
 requirePhoto(b.pictures===undefined||typeof b.pictures==='string')
 let rows
 if(b.pictures){
  try{rows=JSON.parse(b.pictures)}catch{throw new PhotoError('Не удалось прочитать список фотографий')}
 }else{
  // Upload without the interactive editor appends to the existing album.
  rows=old.map((_,original)=>({original})).concat(Array.from({length:count},(_,file)=>({file})))
 }
 requirePhoto(Array.isArray(rows)&&rows.length>0&&rows.length<=albumLimit,'Добавьте от 1 до 12 фотографий в альбом')
 const used=new Set()
 let kept=-1,added=0
 const plan=rows.map((entry,i)=>{
  requirePhoto(entry&&typeof entry==='object'&&!Array.isArray(entry))
  const original=Object.hasOwn(entry,'original')
  requirePhoto(original!==Object.hasOwn(entry,'file'))
  const key=original?'original':'file',index=entry[key]
  requirePhoto(Object.keys(entry).every(k=>k===key||k==='alt'))
  requirePhoto(Number.isInteger(index)&&index>=0&&index<(original?old.length:count))
  requirePhoto(!used.has(key+index),'Фотография уже есть в этом списке')
  used.add(key+index)
  if(original&&index===(prev?.cover??0))kept=i
  if(!original)added++
  const prior=original?old[index]:null
  return {image:prior?.image,file:entry.file,alt:caption(entry.alt===undefined?prior?.alt||'':entry.alt)}
 })
 requirePhoto(added===count,'Список фотографий не совпадает с загрузкой')
 const value=b.cover??''
 requirePhoto(typeof value==='string'&&/^(?:0|[1-9]\d?)?$/.test(value))
 const cover=value===''?Math.max(0,kept):Number(value)
 requirePhoto(cover<plan.length,'Выберите обложку среди фотографий альбома')
 return {plan,cover}
}

export function planPhotos(section,prev,b,count){
 const kind=b.kind??prev?.kind??'photo'
 requirePhoto(kind==='photo'||(kind==='album'&&section==='events'),'Проверьте вид публикации')
 requirePhoto(prev?.kind!=='album'||kind==='album','Сохраните фотографии в альбоме')
 const clear=b.clearPhoto==='yes'
 requirePhoto(!clear||section==='build'&&!count,'Снять фотографию можно только с этапа строительства')
 if(kind==='album')return {kind,...composition(b,prev,count)}
 requirePhoto(count<=1&&!b.pictures,'Для нескольких фотографий выберите альбом')
 requirePhoto(section==='build'||count||prev?.image,'Добавьте фотографию')
 const alt=clear?'':caption(b.alt===undefined&&!count?prev?.alt||'':b.alt??'')
 return {kind,clear,alt}
}

export function photoFields(prev,selection,paths){
 const {kind,plan,cover,clear,alt}=selection
 if(kind==='photo')return {kind,image:clear?'':paths[0]||prev?.image||'',alt}
 const photos=plan.map(({image,file,alt})=>({image:image||paths[file],alt}))
 return {kind,photos,cover,...photos[cover]}
}
