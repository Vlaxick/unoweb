// Messages never write a room snapshot or advance the turn version.
const Chat=(()=>{
  const panel=$('reactions'),trigger=$('react')
  const phrases=['Привіт!','Нічого собі!','Гарний хід!','Ну за що?','Я думаю…','Ще партію?']
  const emoji=['😂','🔥','😎','😭','🤝','👀']
  const labels=['Сміюся','Вогонь','Круто','Плачу','Домовились','Спостерігаю']
  const options=[...phrases,...emoji]
  const channel='vzhukh.chat.'
  const history=document.createElement('div')
  let replyTimer,cooldown=0
  panel.innerHTML=`<div class="chat-head">${icon('smile')}<strong>Швидкий чат</strong>
    <button aria-label="Закрити чат">${icon('close')}</button></div>
    <div class="chat-options">${phrases.map((line,i)=>`<button data-line="${i}">${line}</button>`).join('')}</div>
    <div class="chat-emoji">${emoji.map((face,i)=>`<button aria-label="${labels[i]}" data-line="${i+phrases.length}">${face}</button>`).join('')}</div>`
  history.className='chat-history'
  history.setAttribute('aria-label','Останні повідомлення')
  panel.querySelector('.chat-head').after(history)
  function hide(){
    panel.hidden=true
    trigger.setAttribute('aria-expanded','false')
  }
  function reset(){
    hide()
    clearTimeout(replyTimer)
    cooldown=0
    history.replaceChildren()
    $('messages').replaceChildren()
  }
  trigger.onclick=()=>{
    if(!panel.hidden)return hide()
    Dealer.quiet()
    trigger.setAttribute('aria-expanded','true')
    panel.hidden=false
    history.scrollTop=history.scrollHeight
    animate(panel,[{transform:'translateY(10px) scale(.94)',opacity:0},{transform:'none',opacity:1}],155)
    if(trigger.matches(':focus-visible'))panel.querySelector('[data-line]').focus({preventScroll:true})
  }
  function show(seat,index){
    const text=options[index]
    const entry=document.createElement('div')
    const user=document.createElement('b')
    user.textContent=names[seat]
    entry.append(user,text)
    history.append(entry)
    if(history.childElementCount>10)history.firstChild.remove()
    history.scrollTop=history.scrollHeight

    // Anchor to the visible badge, independently of hand/count re-renders.
    const rect=$('p'+seat).querySelector('.identity').getBoundingClientRect()
    const bounds=board.getBoundingClientRect()
    const bubble=document.createElement('div')
    bubble.className='quip'+(index>=phrases.length?' face-quip':'')
    bubble.dataset.seat=seat
    bubble.setAttribute('aria-label',names[seat]+' — '+text)
    bubble.textContent=text
    bubble.style.left=rect.left+rect.width/2-bounds.left+'px'
    bubble.style.top=rect.top-bounds.top-10+'px'
    const layer=$('messages')
    layer.querySelector('[data-seat="'+seat+'"]')?.remove()
    layer.append(bubble)
    const box=bubble.getBoundingClientRect()
    const shift=Math.max(10+bounds.left-box.left,0)-Math.max(box.right-bounds.right+10,0)
    bubble.style.marginLeft=shift+'px'
    if(box.top<bounds.top+5){
      bubble.classList.add('below')
      bubble.style.top=rect.bottom-bounds.top+12+'px'
    }
    if(motion)animate(bubble,[{transform:'scale(.55) rotate(-8deg)'},{transform:'scale(1.06)',offset:.68},{transform:'none'}],220)
    setTimeout(()=>bubble.remove(),2600)
  }
  panel.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.dataset.line!==undefined){
      if(Date.now()<cooldown)return
      cooldown=Date.now()+800
      const index=Number(button.dataset.line)
      show(0,index)
      if(room&&Rooms.supported){
        const key=channel+room.code
        try{
          localStorage.setItem(key,JSON.stringify({id:Rooms.id,deal:room.deal,index,at:Date.now()}))
          localStorage.removeItem(key)
        }catch{notify('Не вдалося надіслати повідомлення')}
      }
      // Practice responses are local only. Never speak for another player.
      if(!room||room.players.every(p=>p.bot||p.id===Rooms.id)){
        const bot=1+Math.floor(Math.random()*(names.length-1))
        clearTimeout(replyTimer)
        replyTimer=setTimeout(()=>show(bot,[0,8,10,11,11,10,6,7,8,9,10,11][index]),1080)
      }
    }
    hide()
    trigger.focus({preventScroll:true})
  }
  window.addEventListener('storage',e=>{
    if(!room?.match||view!=='play'||e.key!==channel+room.code||!e.newValue)return
    let data
    try{data=JSON.parse(e.newValue)}catch{return}
    if(!data||room.deal!==data.deal||!Number.isInteger(data.index)||!options[data.index]||
       !Number.isFinite(data.at)||Math.abs(Date.now()-data.at)>5000)return
    const sender=room.players.findIndex(p=>!p.bot&&p.id===data.id)
    const me=room.players.findIndex(p=>p.id===Rooms.id)
    if(sender>=0&&me>=0&&sender!==me)show(perspective(me,room.players.length,sender),data.index)
  })
  board.addEventListener('pointerdown',e=>{if(!e.target.closest('#react,#reactions'))hide()})
  panel.addEventListener('focusout',e=>{
    if(e.relatedTarget&&!panel.contains(e.relatedTarget)&&e.relatedTarget!==trigger)hide()
  })
  return {hide,reset}
})()
