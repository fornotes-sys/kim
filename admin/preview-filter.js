const form=document.querySelector('.km-find'),field=form.elements.q
const links=[...document.querySelectorAll('nav[aria-label="Разделы портала"] a')]
const normalize=s=>s.toLowerCase().replaceAll('ё','е')
function filter(){
 const words=normalize(field.value.trim()).split(/\s+/).map(w=>w.slice(0,6))
 let count=0
 links.forEach((a,i)=>{
  const show=words.every(w=>normalize(a.textContent+' '+descriptions[i]).includes(w))
  a.style.display=show?'':'none'
  if(show)count++
 })
 document.querySelector('#matches').textContent=!field.value?'':count?'Найдено разделов — '+count:'Попробуйте другое слово.'
}
field.addEventListener('input',filter)
form.addEventListener('submit',e=>{e.preventDefault();filter()})
field.value=new URLSearchParams(location.search).get('q')||''
filter()
