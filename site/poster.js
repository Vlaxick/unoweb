Object.assign(icons,{
  inspect:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  start:'<path fill="currentColor" d="M5 4q0-2 2-1l13 8q1.5 1 0 2L7 21q-2 1-2-1z"/>',
  players:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-1a7 7 0 0 1 14 0v1M16 3a4 4 0 0 1 0 8m2 3q4 1 4 7"/>',
  clock:'<circle cx="12" cy="12" r="9.6"/><path d="M12 6v6l4 2"/>',
  hash:'<path d="m10 3-4 18M18 3l-4 18M4 9h17M3 15h17"/>',
  bot:'<path d="M12 3v4m-2-4h4M2 12v4m20-4v4M9 13v2m6-2v2"/><rect x="4" y="7" width="16" height="13" rx="4"/>',
  menu:'<path d="M3 5h18M3 12h18M3 19h18"/>'
})
const get=id=>document.getElementById(id)
for(const node of document.querySelectorAll('[data-icon]'))node.innerHTML=icon(node.dataset.icon)
if(document.documentElement.classList.contains('preview')){
  for(const a of document.querySelectorAll('a[href^="play.html"]'))a.search='?phone'
}
function toggle(open){
  get('links').classList.toggle('open',open)
  get('menu').setAttribute('aria-expanded',open)
  get('menu').innerHTML=icon(open?'close':'menu')
}
document.addEventListener('click',e=>{
  const open=get('links').classList.contains('open')
  if(e.target.closest('#menu'))toggle(!open)
  else if(open)toggle(false)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&get('links').classList.contains('open')){
    toggle(false)
    get('menu').focus()
  }
})
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const fan=document.querySelector('.fan')
fan.addEventListener('click',()=>{
  const front=fan.querySelector('.card:nth-child(4)')
  fan.classList.add('flipped')
  fan.prepend(front)
  if(!reduced.matches)front.animate([{opacity:0,translate:'-22% 10%'},{opacity:1,translate:'0 0'}],330)
})
// Use the same legal move and pair checks as the full table.
const picks=[...get('picks').children]
const hand=[{suit:'blue',kind:'7'},{suit:'yellow',kind:'4'},{suit:'red',kind:'7'}]
const demo={color:'red',pile:[{kind:'3',suit:'red'}]}
const hint=get('hint'),opening=hint.textContent
let first=null
function select(button,c){
  if(first?!pair(first,c):!legal(demo,c)){
    hint.textContent=first?'Для пари потрібна ще одна сімка іншого кольору.':c.suit==='blue'?'Синя сімка не збігається з червоною трійкою. Почни з червоної.':'Четвірка не підходить. Знайди сімку кольору верхньої карти.'
    if(!reduced.matches)button.animate([{translate:'-5px'},{translate:'5px'},{translate:'0'}],180)
    return
  }
  const from=button.getBoundingClientRect()
  const img=button.firstElementChild.cloneNode()
  button.disabled=true
  button.style.visibility='hidden'
  get('pile').append(img)
  const to=img.getBoundingClientRect()
  if(!reduced.matches)img.animate([
    {translate:(from.x-to.x)+'px '+(from.y-to.y)+'px',scale:1.2},
    {translate:'0 0',scale:1}
  ],{duration:330,easing:'ease-out'})
  if(!first){
    first=c
    hint.textContent='Так! Тепер додай сімку іншого кольору, щоб зіграти пару.'
  }else{
    hint.textContent='Вжух! Дві карти за один хід. Тепер на столі синя сімка, а в тебе залишилася одна карта.'
    get('repeat').hidden=get('practice').hidden=false
    get('picks').style.visibility='hidden'
    for(const b of picks)b.disabled=true
    get('practice').focus({preventScroll:true})
  }
}
picks.forEach((b,i)=>b.onclick=()=>select(b,hand[i]))
get('repeat').onclick=()=>{
  first=null
  hint.textContent=opening
  get('repeat').hidden=get('practice').hidden=true
  get('picks').style.visibility=''
  while(get('pile').children.length>1)get('pile').lastElementChild.remove()
  for(const b of picks){b.disabled=false;b.style.visibility=''}
  picks[0].focus({preventScroll:true})
}

// Keep native summary activation and reverse an unfinished fold in place.
for(const item of document.querySelectorAll('.answers details')){
  const summary=item.querySelector('summary')
  const answer=item.querySelector('.answer')
  let fold=null
  summary.addEventListener('click',event=>{
    if(!fold&&(reduced.matches||!answer.animate))return
    event.preventDefault()
    const closing=item.open&&!item.classList.contains('closing')
    item.classList.toggle('closing',closing)
    if(fold){
      fold.reverse()
      return
    }
    item.open=true
    const height=answer.getBoundingClientRect().height
    const frames=[{height:'0px',opacity:0},{height:height+'px',opacity:1}]
    fold=answer.animate(closing?frames.reverse():frames,{
      duration:310,fill:'both',easing:'cubic-bezier(.3,0,.18,1)'
    })
    fold.onfinish=()=>{
      item.open=!item.classList.contains('closing')
      item.classList.remove('closing')
      fold.cancel()
      fold=null
    }
  })
}
