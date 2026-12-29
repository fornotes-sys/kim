for(const all of document.querySelectorAll('.all')){
 all.onchange=()=>all.closest('fieldset').querySelectorAll('[name=id]:enabled').forEach(el=>el.checked=all.checked)
}
document.addEventListener('submit',e=>{
 const op=e.submitter?.value
 if(e.target.elements.scope?.value==='selected'){
  const count=e.target.querySelectorAll('[name=selected]:checked').length
  if(!count){e.preventDefault();alert('Выберите хотя бы одну записку.');return}
  if(!confirm((op==='done'?'Подтвердить поминовение':'Отменить подтверждение')+' для выбранных записок ('+count+')?'))e.preventDefault()
  return
 }
 const message={done:'Все имена этого списка помянуты за эту службу?',undo:'Отменить поминовение всего списка за эту дату и вернуть его в работу?'}[op]
 if(message&&!confirm(message))e.preventDefault()
})
const printButton=document.querySelector('#print')
if(printButton){
 const size=document.querySelector('#size'),paper=document.querySelector('#paper')
 const css=document.styleSheets[0]
 const page=css.insertRule('@page { size:A4; margin:14mm }',css.cssRules.length)
 function refresh(){
  css.cssRules[page].style.size=paper.value
  document.body.style.setProperty('--names',size.value+'pt')
  document.body.classList.toggle('compact',paper.value==='A5'||Number(size.value)>20)
  for(const el of document.querySelectorAll('.pick'))el.closest('.sheet').classList.toggle('omit',!el.checked)
  printButton.disabled=!document.querySelector('.pick:checked')
 }
 document.addEventListener('change',refresh)
 refresh()
 printButton.onclick=()=>window.print()
}
const dateField=document.querySelector('input[name=day][type=date]')
function syncDate(){
 const changed=dateField.value!==dateField.defaultValue
 for(const button of document.querySelectorAll('main form[method=post] button'))button.disabled=changed
 if(printButton)printButton.disabled=changed||!document.querySelector('.pick:checked')
 document.querySelector('#dateHint').hidden=!changed
}
document.addEventListener('change',syncDate)
syncDate()
