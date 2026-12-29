const rail=document.getElementById('rail'),toggles=document.querySelectorAll('.toggle[aria-controls="rail"]')
function toggle(open){
 rail.classList.toggle('visible',open)
 toggles.forEach(t=>t.setAttribute('aria-expanded',String(open)))
 if(open)rail.querySelector('a').focus()
}
toggles.forEach(t=>t.onclick=()=>toggle(!rail.classList.contains('visible')))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&rail.classList.contains('visible')){toggle(false);toggles[0].focus()}
})
const day=document.querySelector('#service-day')
if(day&&day.showPicker)day.form.classList.add("localized")
if(day)day.onchange=()=>{if(day.value)day.form.requestSubmit()}
