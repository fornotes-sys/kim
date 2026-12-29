// The same editor is used by the parish server and the local Pages demo.
window.KimPhotos=(()=>{
 const mb=1024*1024
 const paths={
  star:'m12 3 2.8 5.9 6.4.9-4.6 4.6 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.6 6.4-.9Z',
  remove:'M6 6l12 12M6 18 18 6',
  left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',
  restore:'M4 11a8 8 0 1 1 2 7M4 5v6h6'
 }
 function el(tag,css,text){
  const node=document.createElement(tag)
  node.className=css
  if(text)node.textContent=text
  return node
 }
 function button(icon,text,click,label=''){
  const b=el('button','ph-'+icon)
  b.type='button'
  b.title=text
  b.setAttribute('aria-label',text)
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  const path=document.createElementNS(svg.namespaceURI,'path')
  path.setAttribute('d',paths[icon])
  svg.append(path)
  b.append(svg,label)
  b.onclick=click
  return b
 }
 function filters(root){
  const choices=root.querySelector('.ph-filters')
  choices.hidden=false
  choices.onclick=e=>{
   const selected=e.target.closest('button')
   if(!selected)return
   const filter=selected.dataset.filter
   for(const b of choices.children)b.setAttribute('aria-pressed',String(b===selected))
   for(const card of root.querySelectorAll('.ph-card'))card.hidden=filter!=='all'&&filter!==card.dataset.type
   const empty=root.querySelector('.ph-empty')
   empty.textContent=filter==='album'?'Альбомов пока нет.':'Отдельных фотографий пока нет.'
   empty.hidden=!!root.querySelector('.ph-card:not([hidden])')
  }
 }
 function edit(form){
  const query=s=>form.querySelector(s)
  const file=query('#ph-file'),work=query('.ph-work'),media=query('.ph-media')
  const tiles=query('.ph-tiles'),warning=query('.ph-warning'),live=query('.ph-sr')
  const single=form.dataset.mode==='photo',optional=form.dataset.section==='build'
  const original=Array.from(tiles.querySelectorAll('img'),(img,i)=>({original:i,src:img.src,alt:img.alt}))
  const items=original.slice(),urls=new Set()
  let cover=items[Number(form.elements.cover?.value)||0],drag,busy=false,closed=false,removed
  file.required=false
  function fail(text=''){
   warning.textContent=text
   warning.hidden=!text
  }
  function release(item){
   if(item?.file){URL.revokeObjectURL(item.src);urls.delete(item.src)}
  }
  function move(item,i,from){
   const old=items.indexOf(item)
   if(busy||old<0||i<0||i>=items.length||i===old)return
   items.splice(old,1)
   items.splice(i,0,item)
   live.textContent='Фото перемещено на место '+(i+1)
   render()
   if(from){
    const focus=tiles.children[i].querySelector('.ph-'+from)
    ;(focus.disabled?tiles.children[i].querySelector('.ph-star'):focus).focus()
   }
  }
  const undo=button('restore','Вернуть фотографию',()=>{
   if(!removed||busy)return
   items.splice(removed.i,0,removed.item)
   if(removed.cover||!cover)cover=removed.item
   removed=null
   fail()
   render()
  },'Вернуть фото')
  work.after(undo)
  function remove(i){
   if(busy)return
   const [item]=items.splice(i,1)
   release(removed?.item)
   removed={item,i,cover:cover===item}
   if(single&&item.file&&original.length){
    release(item)
    items.push(original[0])
    removed=null
   }
   if(item===cover)cover=items[0]
   fail()
   render()
   live.textContent='Фотография убрана'
   if(removed)undo.focus()
   else file.focus()
  }
  function tile(item,i){
   const frame=el('figure','ph-tile')
   const shot=el('div','ph-shot'),image=el('img','')
   image.src=item.src
   image.alt=item.alt
   image.draggable=false
   shot.append(image)
   frame.append(shot)
   if(single){
    if(item.file||optional)shot.append(button('remove',item.file&&original.length?'Отменить замену':'Убрать фотографию',()=>remove(i)))
    if(item.file)frame.append(el('figcaption','ph-filename',item.file.name+' · '+(item.file.size/mb).toLocaleString('ru-RU',{maximumFractionDigits:2})+' МБ'))
    return frame
   }
   const number=i+1
   const pin=button('star','Сделать обложкой фото '+number,()=>{
    cover=item
    render()
    tiles.children[i].querySelector('.ph-star').focus()
    live.textContent='Обложка альбома — фотография '+number
   },item===cover?'Обложка':'')
   pin.setAttribute('aria-pressed',String(cover===item))
   shot.append(pin,button('remove','Убрать фото '+number,()=>remove(i)))
   const caption=el('textarea','ph-caption')
   caption.rows=2
   caption.maxLength=250
   caption.setAttribute('aria-label','Подпись к фото '+number)
   caption.placeholder='Подпись к фото'
   caption.value=item.alt
   caption.oninput=()=>{item.alt=caption.value;image.alt=item.alt}
   const position=el('div','ph-position')
   const left=button('left','Переместить фото '+number+' назад',()=>move(item,i-1,'left'))
   const right=button('right','Переместить фото '+number+' вперёд',()=>move(item,i+1,'right'))
   left.disabled=i===0
   right.disabled=number===items.length
   position.append(left,el('span','',number+' / '+items.length),right)
   frame.append(caption,position)
   shot.draggable=true
   shot.ondragstart=e=>{
    drag=item
    e.dataTransfer.effectAllowed='move'
    e.dataTransfer.setData('text/plain',String(i))
    frame.classList.add('ph-moving')
   }
   shot.ondragend=()=>{drag=null;frame.classList.remove('ph-moving')}
   frame.ondragover=e=>{if(drag){e.preventDefault();frame.classList.add('ph-over')}}
   frame.ondragleave=e=>{if(!frame.contains(e.relatedTarget))frame.classList.remove('ph-over')}
   frame.ondrop=e=>{
    if(!drag)return
    e.preventDefault()
    frame.classList.remove('ph-over')
    move(drag,i)
    drag=null
   }
   return frame
  }
  function render(){
   const has=items.length>0
   work.classList.toggle('ph-filled',has)
   tiles.replaceChildren(...items.map(tile))
   undo.hidden=!removed||items.length===12
   const choose=single?(has?'Заменить фото':'Выбрать фото'):(has?'Добавить фото':'Выбрать фотографии')
   query('.ph-choose span').textContent=choose
   file.setAttribute('aria-label',choose)
   query('.ph-drop').hidden=!single&&items.length===12
   if(!single){
    form.elements.cover.value=Math.max(0,items.indexOf(cover))
    query('.ph-count').textContent=items.length+' из 12'
    query('.ph-tip').hidden=!has
   }
  }
  async function add(files){
   if(busy||!files.length)return
   if(single&&files.length>1)return fail('Выберите одну фотографию.')
   if(!single&&items.length+files.length>12)return fail('В альбоме может быть до 12 фотографий. Выберите меньше файлов.')
   if(files.some(f=>!['image/png','image/jpeg','image/webp'].includes(f.type)||!f.size||f.size>8*mb))
    return fail('Выберите изображения JPEG, PNG или WebP до 8 МБ каждое.')
   const total=files.reduce((sum,f)=>sum+f.size,0)+items.reduce((sum,p)=>sum+(p.file?.size||0),0)
   if(!single&&total>32*mb)return fail('За один раз можно добавить до 32 МБ. Уменьшите снимки или загрузите их частями.')
   busy=true
   media.setAttribute('aria-busy','true')
   fail()
   const added=[]
   try{
    for(const f of files){
     const src=URL.createObjectURL(f)
     urls.add(src)
     added.push({file:f,src,alt:''})
     const image=new Image()
     image.src=src
     await image.decode()
     if(closed)return
     if(image.naturalWidth*image.naturalHeight>32000000)throw new RangeError()
    }
    if(single&&items.length)release(items.pop())
    if(single||items.length+added.length>=12||total+(removed?.item.file?.size||0)>32*mb){release(removed?.item);removed=null}
    items.push(...added)
    cover??=items[0]
    render()
    live.textContent=single?'Фотография выбрана':'В альбоме '+items.length+' фото'
   }catch(error){
    added.forEach(release)
    fail(error instanceof RangeError?'Разрешение фото превышает 32 мегапикселя.':'Не удалось открыть изображение. Проверьте файл и попробуйте снова.')
   }finally{
    busy=false
    media.removeAttribute('aria-busy')
   }
  }
  file.onchange=()=>{
   const batch=Array.from(file.files)
   file.value=''
   add(batch)
  }
  media.ondragover=e=>{
   if(drag||!e.dataTransfer.types.includes('Files'))return
   e.preventDefault()
   media.classList.add('ph-over')
  }
  media.ondragleave=e=>{if(!media.contains(e.relatedTarget))media.classList.remove('ph-over')}
  media.ondrop=e=>{
   media.classList.remove('ph-over')
   if(e.defaultPrevented||!e.dataTransfer.files.length)return
   e.preventDefault()
   add(Array.from(e.dataTransfer.files))
  }
  form.addEventListener('submit',e=>{
   const missing=!items.length&&!optional
   if(busy||missing){
    e.preventDefault()
    fail(busy?'Дождитесь загрузки фотографий.':'Добавьте хотя бы одну фотографию.')
    file.focus()
   }
  })
  // Native submission and the demo both construct the same multipart fields.
  form.addEventListener('formdata',e=>{
   const data=e.formData
   data.delete('photo')
   let index=0
   const manifest=items.map(item=>{
    if(!item.file)return {original:item.original,alt:item.alt}
    data.append('photo',item.file,item.file.name)
    return {file:index++,alt:item.alt}
   })
   if(!single)data.set('pictures',JSON.stringify(manifest))
   if(optional&&!items.length&&original.length)data.set('clearPhoto','yes')
  })
  const convert=query('.ph-convert')
  if(convert)convert.onclick=e=>{
   const changed=items.some(item=>item.file)||[...form.elements].some(f=>f.type==='checkbox'?f.defaultChecked!==f.checked:f.defaultValue!==undefined&&f.value!==f.defaultValue)
   if(changed&&!confirm('Открыть сохранённое фото в редакторе альбома? Несохранённые изменения пропадут.'))e.preventDefault()
  }
  render()
  return ()=>{closed=true;for(const url of urls)URL.revokeObjectURL(url)}
 }
 let clean
 function init(){
  clean?.()
  const gallery=document.querySelector('.ph-gallery')
  if(gallery)filters(gallery)
  const form=document.querySelector('.ph-editor')
  clean=form&&edit(form)
 }
 init()
 return {init}
})()
