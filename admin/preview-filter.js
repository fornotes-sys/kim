const form=document.querySelector('.km-find'),field=form.elements.q
const links=[...document.querySelectorAll('nav[aria-label="Разделы портала"] a')]
const entries=links.map((a,i)=>terms(a.textContent+' '+descriptions[i]))
function filter(){
 const q=field.value.trim()
 const words=terms(q)
 let count=0
 links.forEach((a,i)=>{
  const show=words.length?words.every(w=>entries[i].some(word=>word.startsWith(w))):a.textContent.toLowerCase().includes(q.toLowerCase())
  a.style.display=show?'':'none'
  if(show)count++
 })
 document.querySelector('#matches').textContent=!q?'':count?'Найдено разделов — '+count:'Попробуйте другое слово.'
}
field.addEventListener('input',filter)
form.addEventListener('submit',e=>{e.preventDefault();filter()})
field.value=new URLSearchParams(location.search).get('q')||''
filter()
