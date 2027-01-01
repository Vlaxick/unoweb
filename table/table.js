const $=id=>document.getElementById(id)
const board=$('board')
const names=['Ти','Софія','Макс','Даня']
const colors=['Червоний','Синій','Зелений','Жовтий']
const paints=['#d62926','#1359c7','#00734d','#df9800']
const effects={reverse:'Розворот',boost:'Ривок',plus2:'Вантаж +2',prism:'Призма'}
const img=file=>'assets/decks/pererva/'+file+'.webp'
const label=c=>(c.suit?colors[suits.indexOf(c.suit)]+' · ':'')+(effects[c.kind]||c.kind)
const hand=() => state.hands[0]
const canDraw=()=>!hand().some(c=>legal(state,c))
const dot=suit=>'<i class="dot" style="--suit:'+paints[suits.indexOf(suit)]+'"></i>'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let state,selected=[],busy=false,sorted=false,motion=!reduced.matches
let sound=false,audio,noticeTimer,focusBefore,dialog,game=0
function control(id,symbol,title){
  $(id).innerHTML=icon(symbol)
  if(title)$(id).setAttribute('aria-label',title)
  $(id).title=$(id).getAttribute('aria-label')
}
document.querySelectorAll('[data-icon]').forEach(b=>control(b.id,b.dataset.icon))
function notify(text){
  clearTimeout(noticeTimer)
  $('notice').textContent=text
  $('notice').hidden=false
  noticeTimer=setTimeout(()=>$('notice').hidden=true,1550)
}
function rustle(){
  if(!sound||!audio)return
  const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.105),audio.sampleRate)
  const a=buffer.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*Math.sin(Math.PI*i/a.length)*.16
  const node=audio.createBufferSource(),filter=audio.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=1900
  node.buffer=buffer
  node.connect(filter).connect(audio.destination)
  node.start()
}
$('sound').onclick=()=>{
  if(!window.AudioContext)return notify('Звук недоступний у цьому браузері')
  sound=!sound
  if(sound){
    audio??=new AudioContext()
    audio.resume()
    rustle()
  }
  control('sound',sound?'volume':'mute',sound?'Вимкнути звук':'Увімкнути звук')
}
let faces=[0,1,2,3]
function renderSeats(){
  const n=state.hands.length
  document.querySelector('.rivals').dataset.count=n
  for(let i=1;i<6;i++){
    const seat=$('p'+i)
    seat.hidden=i>=n
    seat.className='seat '+(['','','top','left right','left top right','left northWest northEast right','left northWest top northEast right'][n].split(' ')[i-1]||'')
  }
  state.hands.forEach((cards,i)=>{
    const seat=$('p'+i)
    seat.classList.toggle('active',state.turn===i)
    const count=cards.length,visible=Math.min(count,7)
    let backs=''
    for(let j=0;j<visible;j++){
      const n=j-(visible-1)/2
      const t=n*Math.min(1,4/Math.max(1,visible-1))
      backs+='<img class="card" alt="" src="'+img('back')+'" style="--shift:'+t*46+'%;--tilt:'+t*9+'deg;--rise:'+t*t*2.9+'%">'
    }
    seat.innerHTML=(i?'<div class="fan">'+backs+'</div>':'')+
      '<div class="identity">'+avatar(faces[i])+'<span class="player-name">'+html(names[i])+'</span>'+'<span class="count" aria-label="Карт: '+count+'">'+icon('stack')+count+'</span></div>'
  })
}
function layout(){
  const cards=[...$('hand').children],n=cards.length
  if(!n)return
  const w=cards[0].offsetWidth,width=board.clientWidth,portrait=width/board.clientHeight<=1.1
  const space=(portrait ? .96 : .76)*width
  const step=Math.min(.74*w,(space-w*1.24)/Math.max(n-1,1))
  const long=n>1&&step<Math.max(w*.34,31)
  $('hand').classList.toggle('long',long)
  cards.forEach((el,i)=>{
    const pos=i-(n-1)/2
    const t=pos/Math.max(2.5,(n-1)/2)
    const x=long?i*Math.max(.52*w,44)+w*.68:pos*step
    el.style.left=long?'0':'50%'
    el.style.setProperty('--dx',x+'px')
    el.style.setProperty('--dy',long?'0px':(t*t*.18-.085)*w+'px')
    el.style.setProperty('--a',long?'0deg':t*(portrait?10:13)+'deg')
  })
}
function renderHand(){
  const keep=document.activeElement?.dataset.card
  const old=new Map([...$('hand').children].map(el=>[el.dataset.card,center(el)]))
  const source=sorted?[...hand()].sort((a,b)=>suits.indexOf(a.suit)-suits.indexOf(b.suit)||kinds.indexOf(a.kind)-kinds.indexOf(b.kind)):hand()
  const nodes=source.map(c=>{
    const el=document.createElement('button')
    el.className='held card'
    el.dataset.card=c.id
    el.setAttribute('aria-label',label(c))
    el.innerHTML='<img draggable="false" alt="" class="card" src="'+img(c.file)+'">'
    el.onclick=()=>pick(c)
    return el
  })
  $('hand').replaceChildren(...nodes)
  layout()
  if(motion)for(const el of nodes){
    const before=old.get(el.dataset.card)
    if(!before)continue
    const after=center(el)
    animate(el,[{translate:(before.x-after.x)+'px '+(before.y-after.y)+'px'},{translate:'0 0'}],290)
  }
  nodes.find(el=>el.dataset.card===keep)?.focus({preventScroll:true})
}
function update(){
  $('turn').hidden=!!selected.length
  $('choices').hidden=!selected.length
  const mine=state.turn===0
  $('turn').classList.toggle('mine',mine)
  const next=mine?(canDraw()?'Візьми карту':'Твій хід'):'Ходить '+html(names[state.turn])
  $('turn').innerHTML=(mine?icon(canDraw()?'stack':'bolt'):'')+next
  $('deck').setAttribute('aria-label','Взяти карту. Залишилось '+state.deck.length)
  const end=selected.at(-1)
  if(end)$('play').innerHTML=end.kind==='prism'?'Обрати колір':'Зіграти '+(selected.length===2?'пару':'карту')+' '+dot(end.suit)
  for(const b of $('hand').children){
    const c=hand().find(c=>c.id===+b.dataset.card)
    const order=selected.indexOf(c)+1
    b.classList.toggle('chosen',order>0)
    b.classList.toggle('match',selected.length===1&&pair(selected[0],c))
    b.dataset.order=order
    b.setAttribute('aria-pressed',!!order)
    b.title=label(c)+(mine&&!legal(state,c)&&!pair(selected[0],c)?' · Не підходить':'')
  }
}
function render(){
  renderSeats()
  renderHand()
  $('remaining').textContent=state.deck.length
  $('discard').innerHTML=state.pile.slice(-3).map(c=>'<img class="card" src="'+img(c.file)+'" alt="'+label(c)+'">').join('')
  $('colorTag').hidden=topCard(state).kind!=='prism'
  $('colorTag').innerHTML=dot(state.color)+' '+colors[suits.indexOf(state.color)]
  const dir=document.querySelector('.direction')
  dir.style.scale=state.dir+' 1'
  dir.setAttribute('aria-label',state.dir===1?'За годинниковою стрілкою':'Проти годинникової стрілки')
  update()
}
function pick(c){
  if(busy||state.turn!==0||state.winner!==null)return
  $('notice').hidden=true
  if(selected.includes(c))selected=selected.slice(0,selected.indexOf(c))
  else if(pair(selected[0],c))selected=[selected[0],c]
  else if(legal(state,c))selected=[c]
  else{
    const match=hand().find(a=>legal(state,a)&&pair(a,c))
    return notify(canDraw()?'Візьми карту з колоди':match?'Спочатку обери '+label(match):'Обери той самий колір або знак')
  }
  rustle()
  update()
}
$('cancel').onclick=()=>{selected=[];update()}
$('deck').onclick=()=>{
  if(busy||state.turn!==0)return
  if(!canDraw())return notify('Є чим ходити — обери карту')
  takeTurn([])
}
$('play').onclick=()=>{
  if(!selected.length||busy)return
  if(selected[0].kind==='prism')openPanel('prism')
  else takeTurn(selected)
}
$('sort').onclick=()=>{
  if(busy)return
  sorted=!sorted
  $('sort').setAttribute('aria-pressed',sorted)
  renderHand()
  update()
  notify(sorted?'За кольором':'За порядком добору')
}
function animate(el,keys,duration){
  if(!motion||!el.animate)return Promise.resolve()
  return el.animate(keys,{duration,easing:'cubic-bezier(.25,.68,.36,1)',fill:'backwards'}).finished.catch(()=>{})
}
function center(el){
  const {left,top,width,height}=el.getBoundingClientRect()
  const boardRect=board.getBoundingClientRect()
  return {x:left+width/2-boardRect.left,y:top+height/2-boardRect.top,w:el.offsetWidth}
}
async function fly(art,a,b,angle=0){
  rustle()
  if(!motion)return
  const el=document.createElement('img')
  el.className='card flying'
  el.alt=''
  el.src=img(art)
  el.style.width=b.w+'px'
  el.style.left=(b.x-b.w/2)+'px'
  el.style.top=(b.y-b.w*.75)+'px'
  el.style.visibility='hidden'
  board.append(el)
  if(!el.complete)await Promise.race([el.decode().catch(()=>{}),delay(250)])
  const dx=a.x-b.x,dy=a.y-b.y
  el.style.visibility='visible'
  await animate(el,[
    {transform:'translate('+dx+'px,'+dy+'px) rotate(-9deg) scale('+a.w/b.w+')'},
    {transform:'translate('+dx*.48+'px,'+(dy*.5-30)+'px) rotate(3deg) scale(1.12)',offset:.5},
    {transform:'rotate('+angle+'deg)'}
  ],385)
  el.remove()
}
function seatCard(i){
  return $('p'+i).querySelector('.fan img:nth-child(3)')||$('p'+i).querySelector('.fan img')||$('p'+i)
}
async function takeTurn(cards,color){
  if(room)return roomAction(cards,color)
  const token=++game
  busy=true
  $('notice').hidden=true
  const ev=move(state,cards,color)
  selected=[]
  $('choices').hidden=true
  $('turn').hidden=true
  for(const c of cards){
    const el=ev.player?seatCard(ev.player):document.querySelector('[data-card="'+c.id+'"]')
    const a=center(el),b=center($('discard'))
    el.style.visibility='hidden'
    await fly(c.file,a,b,8)
    if(game!==token)return
    $('discard').insertAdjacentHTML('beforeend','<img class="card" alt="" src="'+img(c.file)+'">')
  }
  if(ev.drawn.length){
    const destination=ev.recipient?seatCard(ev.recipient):[...$('hand').children].findLast(el=>{
      const {x}=center(el)
      return x>0&&x<board.clientWidth-el.offsetWidth/2
    })||$('hand').firstChild
    for(const c of ev.drawn){
      await fly(ev.recipient?'back':c.file,center($('deck')),center(destination))
      if(game!==token)return
    }
  }
  busy=false
  render()
  if(ev.drawn.length&&!ev.recipient){
    const last=document.querySelector('[data-card="'+ev.drawn.at(-1).id+'"]')
    if(last&&$('hand').classList.contains('long'))last.scrollIntoView({block:'nearest',inline:'nearest',behavior:motion?'smooth':'instant'})
  }
  if(state.winner!==null)return openPanel('end')
  if(state.turn!==0){
    await delay(motion?940:640)
    if(token!==game||dialog||state.turn===0)return
    bot()
  }
}
function bot(){
  if(room)return
  if(busy||!state.turn||state.winner!==null||dialog)return
  const suit=state.hands[state.turn].find(c=>c.suit)?.suit||'red'
  takeTurn(botMove(state),suit)
}
function start(mode){
  names.splice(0,names.length,'Ти','Софія','Макс','Даня')
  faces=[profile.face,...[0,1,2,3].filter(i=>i!==profile.face)]
  game++
  busy=false
  selected=[]
  state=round(mode)
  $('hand').scrollLeft=0
  $('notice').hidden=$('reactions').hidden=true
  render()
  dealAnimation()
}
function dealAnimation(){
  for(const [i,el] of [...$('hand').children].entries()){
    if(motion&&el.animate)el.animate([{translate:'0 140%',opacity:0},{translate:'0 0',opacity:1}],{duration:350,delay:40*i,fill:'backwards',easing:'ease-out'})
  }
}
function openPanel(key){
  if(busy)return notify('Зачекай, триває хід…')
  focusBefore=document.activeElement
  dialog=key
  hideReactions()
  $('close').hidden=key==='end'
  let heading='',html=''
  if(key==='help'){
    heading='Як грати'
    html='<p>Першим скинь усі карти. </p><p>Обери карту такого ж кольору або з тим самим знаком, що й на столі. Додай другу того ж числа іншого кольору, щоб зіграти пару. Повторний дотик скасує вибір.</p><p>Немає ходу? Натисни на закриту колоду. Після добору хід переходить далі.</p><p><b>Ривок</b> дає ще один хід. <b>Розворот</b> змінює напрямок. Удвох ти ходиш ще раз. <b>+2</b> додає наступному гравцю дві карти. <b>Призма</b> дозволяє обрати колір.</p><button class="primary" data-do="close">До столу</button>'
  }else if(key==='settings'){
    heading='За столом'
    html='<p>Прототип на чотирьох. Софія, Макс і Даня ходять автоматично.</p><label class="row">Анімації<input id="motion" type="checkbox" '+(motion?'checked':'')+'></label><p><b>Почати нову роздачу</b></p><button class="primary" data-do="intro">Початкова сцена</button><button class="secondary" data-do="shuffle">Перетасувати карти</button><button class="secondary" data-do="long">Довга рука · 16 карт</button><button class="secondary" data-do="draw">Спробувати добір</button>'
  }else if(key==='prism'){
    heading='Твій колір'
    html='<div class="colors">'+suits.map((s,i)=>'<button data-do="'+s+'" style="background:'+paints[i]+'">'+colors[i]+'</button>').join('')+'</div>'
  }else{
    heading=state.winner===0?'Твоя перемога!':state.winner<0?'Нічия':'Перемога · '+names[state.winner]
    html='<p>Остання карта — '+label(topCard(state))+'</p><button class="primary" data-do="shuffle">Реванш</button><button class="secondary" data-do="intro">Початкова сцена</button>'
  }
  if(room&&(key==='end'||key==='settings'))html=(key==='end'?'<p>Остання карта — '+label(topCard(state))+'</p>':'')+roomControls()
  $('heading').textContent=heading
  $('content').innerHTML=html
  $('shade').hidden=false
  for(const el of board.children)if(el!==$('shade'))el.inert=true
  if($('motion'))$('motion').onchange=e=>motion=e.target.checked
  $('modal').focus()
  animate($('modal'),[{transform:'scale(.95)',opacity:0},{transform:'scale(1)',opacity:1}],150)
}
function closePanel(resume=true){
  if(!dialog||dialog==='end'&&resume)return
  dialog=null
  $('shade').hidden=true
  $('shade').classList.remove('entry')
  for(const el of board.children)el.inert=false
  focusBefore?.focus({preventScroll:true})
  if(resume&&view==='play'&&!busy){
    if(state.winner!==null)return openPanel('end')
    if(state.turn)bot()
  }
}
$('shade').onclick=e=>{
  if(e.target===$('shade'))closePanel()
  const cmd=e.target.closest('[data-do]')?.dataset.do
  if(!cmd)return
  if(cmd==='close')return closePanel()
  closePanel(false)
  if(cmd==='lobby')return backToRoom()
  if(cmd==='quit')return showMenu('leave')
  if(suits.includes(cmd))takeTurn(selected,cmd)
  else start(cmd)
}
$('close').onclick=()=>closePanel()
$('settings').onclick=()=>view==='play'?openPanel('settings'):showMenu('prefs')
$('help').onclick=()=>openPanel('help')
function hideReactions(){
  $('reactions').hidden=true
  $('react').setAttribute('aria-expanded','false')
}
$('react').onclick=()=>{
  const opened=$('reactions').hidden
  $('reactions').hidden=!opened
  $('react').setAttribute('aria-expanded',opened)
}
for(const emoji of ['😂','🔥','😎','😭','🤝']){
  const b=document.createElement('button')
  b.textContent=emoji
  b.onclick=()=>{
    hideReactions()
    const bubble=document.createElement('span')
    bubble.className='emote'
    bubble.textContent=emoji
    $('p0').append(bubble)
    if(motion)animate(bubble,[{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'translateY(-30px)',offset:.25},{opacity:0,transform:'translateY(-90px)'}],1900).then(()=>bubble.remove())
    else setTimeout(()=>bubble.remove(),1100)
  }
  $('reactions').append(b)
}
board.addEventListener('pointerdown',e=>{if(!e.target.closest('#react,#reactions'))hideReactions()})
function phonePreview(on){
  document.body.classList.toggle('phone',on)
  control('phone',on?'screen':'phone',on?'На весь екран':'Перегляд на телефоні')
}
$('phone').onclick=()=>phonePreview(!document.body.classList.contains('phone'))
phonePreview(location.search.includes('phone')&&innerWidth>580)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(dialog)closePanel()
    else if(!$('reactions').hidden)hideReactions()
    else if(view==='play')$('cancel').click()
  }
  if(view!=='play'||dialog||busy||state.turn||e.repeat)return
  if(/^[1-9]$/.test(e.key))$('hand').children[+e.key-1]?.click()
  if(e.key==='Enter'&&selected.length&&document.activeElement===document.body)$('play').click()
})
$('hand').addEventListener('wheel',e=>{
  if(!$('hand').classList.contains('long')||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
  e.preventDefault()
  $('hand').scrollLeft+=e.deltaY
},{passive:false})
new ResizeObserver(layout).observe(board)
