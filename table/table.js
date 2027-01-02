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
const dot=suit=>'<i aria-hidden="true" class="dot '+suit+'" style="--suit:'+paints[suits.indexOf(suit)]+'"></i>'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let state,selected=[],busy=false,sorted=false,motion=!reduced.matches
let sound=false,audio,noticeTimer,focusBefore,dialog,game=0
function setMotion(on){
  motion=on
  document.body.classList.toggle('still',!on)
}
reduced.addEventListener('change',e=>setMotion(!e.matches))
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
let noise
function rustle(offset=0){
  if(!sound||!audio)return
  if(!noise){
    noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.105),audio.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*Math.sin(Math.PI*i/samples.length)*.16
  }
  const node=audio.createBufferSource(),filter=audio.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=1900
  node.buffer=noise
  node.connect(filter).connect(audio.destination)
  node.start(audio.currentTime+offset/1000)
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
  const previous=board.querySelector('.active .identity')?.parentElement
  const seatNames=['','','top','left right','left top right','left northWest northEast right','left northWest top northEast right'][n].split(' ')
  document.querySelector('.rivals').dataset.count=n
  for(let i=1;i<6;i++){
    const seat=$('p'+i)
    seat.hidden=i>=n
    seat.className='seat '+(seatNames[i-1]||'')
  }
  state.hands.forEach((cards,i)=>{
    const seat=$('p'+i)
    seat.classList.toggle('active',state.turn===i)
    const count=cards.length,visible=Math.min(count,7)
    const oldCount=seat.querySelector('.count')?.textContent
    seat.setAttribute('aria-label',names[i]+', карт: '+count+(state.turn===i?', зараз ходить':''))
    seat.setAttribute('role','group')
    const key=JSON.stringify([names[i],faces[i],count])
    if(seat.dataset.player!==key||seat.querySelector('.played')){
      seat.dataset.player=key
      let backs=''
      for(let j=0;j<visible;j++){
        const n=j-(visible-1)/2
        const t=n*Math.min(1,4/Math.max(1,visible-1))
        backs+='<img class="card" alt="" src="'+img('back')+'" style="--shift:'+t*42+'%;--tilt:'+t*10+'deg;--rise:'+t*t*3.3+'%">'
      }
      seat.innerHTML=(i?'<div class="fan">'+backs+'</div>':'')+
        '<div class="identity">'+avatar(faces[i])+'<span class="player-name">'+html(names[i])+'</span>'+'<span class="count'+(count===1?' last':'')+'" aria-label="Карт: '+count+'">'+icon('stack')+count+'</span></div>'
    }
    if(state.turn===i&&previous!==seat){
      animate(seat.querySelector('.identity'),[
        {scale:'.92',rotate:'-3deg'},{scale:'1.08',rotate:'2deg',offset:.55},{scale:'1',rotate:'0deg'}
      ],330)
    }
    if(oldCount&&Number(oldCount)!==count){
      animate(seat.querySelector('.count'),[{scale:'.78'},{scale:'1.22',offset:.6},{scale:'1'}],290)
    }
  })
}
function layout(){
  const cards=[...$('hand').children],n=cards.length
  if(!n)return
  const w=cards[0].offsetWidth,width=board.clientWidth,portrait=width/board.clientHeight<=1.1
  const margin=portrait?0:Math.max($('p0').offsetWidth,document.querySelector('.actions').offsetWidth)+width*.04
  const space=portrait ? .94*width : width-2*margin
  $('hand').style.setProperty('--margin',margin+'px')
  const step=Math.min(.82*w,(space-w*1.24)/Math.max(n-1,1))
  const long=n>1&&step<Math.max(w*.36,29)
  $('hand').classList.toggle('long',long)
  cards.forEach((el,i)=>{
    const pos=i-(n-1)/2
    const t=pos/Math.max(2.5,(n-1)/2)
    const x=long?i*Math.max(.52*w,44)+w*.65:pos*step
    el.style.left=long?'0':'50%'
    el.style.setProperty('--dx',x+'px')
    el.style.setProperty('--dy',long?'0px':(t*t*.235-.125)*w+'px')
    el.style.setProperty('--a',long?'0deg':t*(portrait?10:12)+'deg')
  })
}
function renderHand(){
  const keep=document.activeElement?.dataset.card
  const current=[...$('hand').children]
  for(const el of current)el.classList.remove('played')
  const source=sorted?[...hand()].sort((a,b)=>suits.indexOf(a.suit)-suits.indexOf(b.suit)||kinds.indexOf(a.kind)-kinds.indexOf(b.kind)):hand()
  // Room snapshots replace card objects even if the visible hand is unchanged.
  if(current.length===source.length&&current.every((el,i)=>+el.dataset.card===source[i].id))return
  // Keep surviving buttons mounted so their CSS transforms can settle naturally.
  const byId=new Map(current.map(el=>[+el.dataset.card,el]))
  const nodes=source.map(c=>{
    const existing=byId.get(c.id)
    if(existing){
      existing.classList.add('settle')
      return existing
    }
    const el=document.createElement('button')
    el.className='held card'
    el.dataset.card=c.id
    el.setAttribute('aria-label',label(c))
    el.innerHTML='<img draggable="false" alt="" class="card" src="'+img(c.file)+'">'
    el.onclick=()=>pick(hand().find(card=>card.id===+el.dataset.card))
    return el
  })
  const retained=new Set(nodes)
  for(const el of current)if(!retained.has(el))el.remove()
  nodes.forEach((el,i)=>{
    const at=$('hand').children[i]
    if(at!==el)$('hand').insertBefore(el,at||null)
  })
  layout()
  nodes.find(el=>el.dataset.card===keep)?.focus({preventScroll:true})
}
function renderSelection(){
  const count=selected.length
  const last=selected.at(-1)
  const play=$('play')
  const sequence=$('sequence')
  sequence.hidden=count<2
  sequence.replaceChildren()
  if(!last)return
  const action=count>1?'Зіграти '+count+' карти':last.kind==='prism'?'Обрати колір':'Зіграти карту'
  play.setAttribute('aria-label',action)
  play.setAttribute('aria-haspopup',last.kind==='prism'?'dialog':'false')
  play.innerHTML=action
  if(count>1){
    sequence.setAttribute('aria-label',selected.map(label).join(' → '))
    sequence.innerHTML=selected.map(c=>'<img class="card" alt="" src="'+img(c.file)+'">').join('<span aria-hidden="true">→</span>')
    animate(sequence.lastElementChild,[{scale:'.5',rotate:'-16deg'},{scale:'1',rotate:'0deg'}],200)
    const finish=colors[suits.indexOf(last.suit)]
    play.innerHTML+='<small>Далі '+dot(last.suit)+finish.toLowerCase()+'</small>'
    play.setAttribute('aria-description','Наступний колір — '+finish.toLowerCase())
  }else play.removeAttribute('aria-description')
}
function update(){
  $('turn').hidden=!!selected.length
  $('choices').hidden=!selected.length
  const mine=state.turn===0
  $('turn').classList.remove('action')
  $('turn').classList.toggle('mine',mine)
  const next=mine?(canDraw()?'Візьми карту':'Твій хід'):'Ходить '+names[state.turn]
  if($('turn').textContent!==next){
    $('turn').replaceChildren()
    if(mine)$('turn').innerHTML=icon(canDraw()?'stack':'bolt')
    $('turn').append(next)
    animate($('turn'),[{opacity:0,scale:'.85'},{opacity:1,scale:'1'}],230)
  }
  $('deck').classList.toggle('draw-ready',mine&&canDraw())
  $('deck').setAttribute('aria-label','Взяти карту. Залишилось '+state.deck.length)
  renderSelection()
  for(const b of $('hand').children){
    const c=hand().find(c=>c.id===+b.dataset.card)
    const order=selected.indexOf(c)+1
    if(order&&!b.classList.contains('chosen'))animate(b,[{rotate:'-3deg'},{rotate:'1.7deg',offset:.6},{rotate:'0deg'}],230)
    b.classList.toggle('chosen',order>0)
    const match=canExtend(selected,c)
    const duplicate=order===0&&Number(c.kind)>0&&selected.some(a=>c.file===a.file)
    const ready=mine&&legal(state,c)&&!duplicate
    b.classList.toggle('match',match)
    b.classList.toggle('ready',ready&&!order&&!match)
    b.classList.toggle('dim',mine&&!ready&&!order&&!match)
    b.setAttribute('aria-pressed',!!order)
    const hint=order?'Прибрати з ходу':match?'Додати до ходу':duplicate?'Цей колір уже вибрано':
      !mine?'Зачекай свого ходу':!ready?'Не підходить':selected.length?'Замінити вибір':'Вибрати карту'
    b.title=label(c)+' · '+hint
    b.setAttribute('aria-description',hint)
  }
}
function render(){
  renderSeats()
  renderHand()
  $('remaining').textContent=state.deck.length
  const pile=state.pile.slice(-3)
  const discard=$('discard')
  while(discard.children.length>pile.length)discard.firstChild.remove()
  pile.forEach((card,i)=>{
    const node=discard.children[i]
    if(node?.getAttribute('src')===img(card.file))return
    const face=new Image()
    face.className='card'
    face.src=img(card.file)
    face.alt=label(card)
    if(node)node.replaceWith(face)
    else discard.append(face)
  })
  $('colorTag').hidden=topCard(state).kind!=='prism'
  if(!$('colorTag').hidden)$('colorTag').innerHTML=dot(state.color)+colors[suits.indexOf(state.color)]
  const dir=document.querySelector('.direction')
  dir.style.scale=state.dir+' 1'
  dir.setAttribute('aria-label',state.dir===1?'За годинниковою стрілкою':'Проти годинникової стрілки')
  update()
}
function pick(c){
  if(busy||state.turn!==0||state.winner!==null)return
  $('notice').hidden=true
  if(selected.includes(c)){
    selected=selected.filter(card=>card!==c)
    if(selected.length&&!legal(state,selected[0]))selected=[]
  }else if(canExtend(selected,c))selected.push(c)
  else if(Number(c.kind)>0&&selected.some(a=>a.file===c.file)){
    return notify('Цей колір уже є в ході')
  }else if(legal(state,c))selected=[c]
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
  return {x:left+width/2-boardRect.left,y:top+height/2-boardRect.top,w:el.offsetWidth,boardHeight:boardRect.height}
}
// Sample a smooth arc up front. The browser interpolates transforms on its own clock.
function trajectory({from,to,angle,reveal,origin}){
  const dx=from.x-to.x,dy=from.y-to.y
  const lift=Math.min(56,to.boardHeight*.065)
  const bend=dx>0?1:-1
  const base=origin||to
  const start=from.w/base.w,end=to.w/base.w
  const roll=from.angle||0
  return Array.from({length:11},(_,i)=>{
    const t=i/10,arc=4*t*(1-t)
    const x=to.x-base.x+dx*(1-t)+bend*lift*.42*arc
    const y=to.y-base.y+dy*(1-t)-lift*arc
    const rotation=roll+(angle-roll)*t+bend*10*arc
    const size=start+(end-start)*t+.08*arc
    const turn=reveal?' rotateY('+180*(1-t)+'deg)':''
    return {transform:`translate3d(${x}px,${y}px,0) rotate(${rotation}deg)${turn} scale(${size})`}
  })
}
const flightGap=105
async function flyBatch(flights){
  if(!flights.length)return
  if(!motion||!board.animate){rustle();return}
  const layer=document.createElement('div')
  layer.className='flights'
  const animations=[]
  // Prepare every face, source and path before the first card moves.
  const tracks=flights.map((flight,i)=>{
    const {to,reveal,art,origin}=flight
    const track={keys:trajectory(flight),delay:i*flightGap,duration:reveal?330:260}
    // In a scrollable hand the flight would be clipped, so only reuse unobstructed buttons.
    if(origin)return {...track,el:flight.source,inPlace:true}
    const el=document.createElement('div')
    el.className='card flying'
    el.style.width=to.w+'px'
    el.style.left=to.x-to.w/2+'px'
    el.style.top=to.y-to.w*.75+'px'
    el.innerHTML='<img class="card" alt="" src="'+img(art)+'">'+
      (reveal?'<img class="card back" alt="" src="'+img('back')+'">':'')
    layer.append(el)
    return {...track,el,source:flight.source}
  })
  if(layer.childElementCount)board.append(layer)
  try{
    for(const [index,{el,keys,source,delay,duration,inPlace}] of tracks.entries()){
      if(inPlace){
        el.classList.add('in-flight')
        el.style.zIndex=index+5
      }else for(const key of keys)key.opacity=1
      rustle(delay)
      // Hold earlier cards on the pile until the last one arrives.
      animations.push(el.animate(keys,{delay,duration,fill:inPlace?'both':'forwards',easing:'cubic-bezier(.26,.14,.4,1)'}))
      if(source)animations.push(source.animate([{opacity:0},{opacity:0}],{delay,duration,fill:'forwards'}))
    }
    await Promise.allSettled(animations.map(a=>a.finished))
  }finally{
    for(const a of animations)a.cancel()
    for(const {el,inPlace} of tracks)if(inPlace){
      el.classList.remove('in-flight')
      el.style.zIndex=''
    }
    layer.remove()
  }
}
function seatCards(index){
  return [...$('p'+index).querySelectorAll('.fan img')]
}
function impact(point){
  const spark=document.createElement('span')
  spark.className='impact'
  spark.style.left=point.x+'px'
  spark.style.top=point.y+'px'
  board.append(spark)
  animate(spark,[{scale:'.75',opacity:0},{scale:'1',opacity:1,offset:.32},{scale:'1.24',opacity:0}],280).then(()=>spark.remove())
}
// Both local and shared games play the same event in this seat's coordinates.
async function playEvent(ev,token){
  $('choices').hidden=true
  const {player,recipient,cards,drawn}=ev
  if(!recipient&&drawn.length)prepareFaces(drawn)
  const action=cards.length>1?['','','Пара!','Трійка!','Четвірка!'][cards.length]:!cards.length?'Добір':effects[cards[0].kind]
  $('turn').hidden=!action
  if(action){
    $('turn').textContent=action
    $('turn').classList.add('action')
    animate($('turn'),[{scale:'.7',opacity:0},{scale:'1.1',opacity:1,offset:.6},{scale:'1'}],240)
  }
  $('deck').classList.remove('draw-ready')
  if(cards.length){
    const to=center($('discard'))
    const fan=player?seatCards(player):[]
    const reuse=!player&&!drawn.length&&!$('hand').classList.contains('long')
    const flights=cards.map((card,i)=>{
      const source=player?fan.splice(Math.floor(fan.length/2),1)[0]:$('hand').querySelector('[data-card="'+card.id+'"]')
      if(!source)return null
      const from=center(player?source:source.firstChild)
      from.angle=parseFloat(source.style.getPropertyValue(player?'--tilt':'--a'))
      let origin
      if(reuse){
        const rect=center(source)
        const matrix=new DOMMatrixReadOnly(getComputedStyle(source).transform)
        origin={x:rect.x-matrix.e,y:rect.y-matrix.f,w:rect.w}
        from.angle=Math.atan2(matrix.b,matrix.a)*180/Math.PI
      }
      // Match the final rotation of each visible layer in #discard.
      const depth=cards.length-1-i
      return {source,from,to,origin,art:card.file,reveal:!!player,angle:[8,-6,2,8][depth]}
    })
    await flyBatch(flights.filter(Boolean))
    if(game!==token)return
    // A +2 stays visible while the recipient draws. Other plays settle in render().
    if(drawn.length){
      flights[0]?.source.classList.add('played')
      $('colorTag').hidden=true
      const face=new Image()
      face.className='card'
      face.src=img(cards[0].file)
      face.alt=label(cards[0])
      $('discard').append(face)
    }
    if(motion){
      impact(to)
      animate($('discard'),[{scale:'1'},{scale:'1.035',offset:.45},{scale:'1'}],185)
    }
  }
  if(!drawn.length)return
  const fan=recipient?seatCards(recipient):[]
  const handRect=$('hand').getBoundingClientRect()
  const destination=recipient?(fan[Math.floor(fan.length/2)]||$('p'+recipient)):[...$('hand').children].findLast(el=>{
    const rect=el.getBoundingClientRect()
    return rect.left>=handRect.left&&rect.right<=handRect.right
  })||$('hand').firstChild
  if(!destination)return
  const from=center($('deck')),to=center(destination)
  await flyBatch(drawn.map(c=>({from,to,art:recipient?'back':c.file,reveal:!recipient,angle:0})))
}
function revealDraw(ev){
  if(!ev||ev.recipient||!ev.drawn.length)return
  const last=document.querySelector('[data-card="'+ev.drawn.at(-1).id+'"]')
  if(last&&$('hand').classList.contains('long'))last.scrollIntoView({block:'nearest',inline:'nearest',behavior:motion?'smooth':'instant'})
  if(last)animate(last,[{translate:'0 -9%'},{translate:'0 0'}],270)
}
// Decode upcoming faces without blocking the start of a flight.
function prepareFaces(cards){
  if(motion)for(const card of cards){
    const face=new Image()
    face.src=img(card.file)
    face.decode().catch(()=>{})
  }
}
async function takeTurn(cards,color){
  if(room)return roomAction(cards,color)
  const token=++game
  busy=true
  $('notice').hidden=true
  const ev=move(state,cards,color)
  selected=[]
  await playEvent(ev,token)
  if(game!==token)return
  busy=false
  render()
  revealDraw(ev)
  if(state.winner!==null)return openPanel('end')
  if(state.turn!==0){
    prepareFaces(botMove(state))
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
  if(!motion||!board.animate)return
  // A fresh deal may reuse cards from the last round. Measure their final slots.
  for(const el of $('hand').children)el.classList.remove('settle')
  const origin=center($('deck'))
  const fans=[...board.querySelectorAll('.seat:not([hidden]) .fan'),$('hand')]
  const width=board.clientWidth
  const tracks=fans.flatMap((fan,seat)=>[...fan.children].map((el,i)=>({
    el,target:center(el),delay:35*i+seat*36
  })))
  for(const {el,target,delay} of tracks){
    if(target.x>width)continue
    const start=(origin.x-target.x)+'px '+(origin.y-target.y)+'px'
    el.animate([
      {translate:start,rotate:'-18deg',scale:'.64',opacity:0},
      {opacity:1,offset:.24},
      {translate:'0 0',rotate:'0deg',scale:'1',opacity:1}
    ],{duration:350,delay,fill:'backwards',easing:'cubic-bezier(.22,.7,.29,1)'})
  }
}
function prismChoices(){
  const forms={one:'карта',few:'карти',many:'карт'}
  const plural=new Intl.PluralRules('uk')
  const choices=suits.map((s,i)=>{
    const count=hand().filter(c=>c.suit===s).length
    const form=forms[plural.select(count)]
    const detail=count?count+' '+form+' в руці':'Немає в руці'
    return `<button data-do="${s}" aria-label="${colors[i]}" aria-description="${detail}">
      <svg class="flow" aria-hidden="true" viewBox="0 0 200 120" preserveAspectRatio="none">
        <path d="M-30 86C85 -36 133 167 233 8" fill="none" stroke="currentColor" stroke-width="88"/>
        <path d="M-30 86C85 -36 133 167 233 8" fill="none" stroke="var(--light)" stroke-width="39"/>
        <path d="M-30 86C85 -36 133 167 233 8" fill="none" stroke="currentColor" stroke-width="18"/>
      </svg>
      <span class="mark">${dot(s)}</span>
      <span class="suit-name">${colors[i]}<small>${detail}</small></span>
    </button>`
  })
  return `<div class="prism-lead"><img class="card" alt="Призма" src="${img('prism')}">
    <p>Яким кольором ходитиме наступний гравець?</p></div>
    <div class="colors">${choices.join('')}</div>`
}
function resultPanel(){
  const winner=state.winner
  const draw=winner<0,win=winner===0
  const last=topCard(state)
  const title=draw?'Нічия!':win?'Твоя перемога!':'Поразка!'
  const note=draw?'Ніхто більше не може ходити.':win?'У тебе не залишилося карт.':'Виграє <b>'+html(names[winner])+'</b>!'
  const controls=room?roomControls():
    '<button class="primary" data-do="shuffle">'+icon('replay')+'Реванш</button><button class="secondary" data-do="home">До меню</button>'
  const crown=`<svg class="crown" viewBox="0 0 90 60" fill="#ffce30" stroke="#18162e" stroke-width="4" stroke-linejoin="round">
    <path d="M17 51 6 12l23 15L45 4l16 23 23-15-11 39Z"/>
    <rect x="15" y="43" width="60" height="12" rx="5" fill="#ff9d24"/>
    <path d="m45 19 7 10-7 9-7-9Z" fill="#f34029" stroke-width="3"/>
    <circle cx="7" cy="12" r="5"/><circle cx="83" cy="12" r="5"/></svg>`
  return {title,body:`
    <div class="finish-art" aria-hidden="true">
      <svg class="finish-stripe" viewBox="0 0 480 124" preserveAspectRatio="none">
        ${['#18162e','#ffefd2','#f2392b','#ffcc26','#07ba78','#118aff','#18162e'].map((color,i)=>
          `<path d="M-10 13 Q110 105 240 53 T490 70" transform="translate(0 ${i*7})" fill="none" stroke="${color}" stroke-width="8"/>`).join('')}
      </svg>
      <span class="finish-badge">${draw?icon('stack'):avatar(faces[winner])+crown}</span>
    </div>
    <div class="finish-body">
      <p class="finish-note">${note}</p>
      <div class="finish-card">
        <img class="card" src="${img(last.file)}" alt="">
        <div><small>Остання карта</small><strong>${label(last)}</strong></div>
      </div>
      <div class="finish-actions">${controls}</div>
    </div>`}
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
    html='<p>Першим скинь усі карти. </p><p>Обери карту такого ж кольору або з тим самим знаком, що й на столі. За один хід можна зіграти до чотирьох карт з однаковим числом. Кожен колір — лише раз. Натискай карти з плюсом у потрібному порядку. Остання задає колір. Повторний дотик прибирає карту.</p><p>Немає ходу? Натисни на закриту колоду. Після добору хід переходить далі.</p><p><b>Ривок</b> дає ще один хід. <b>Розворот</b> змінює напрямок. Удвох ти ходиш ще раз. <b>+2</b> додає наступному гравцю дві карти. <b>Призма</b> дозволяє обрати колір.</p><button class="primary" data-do="close">До столу</button>'
  }else if(key==='settings'){
    heading='За столом'
    html='<p>Прототип на чотирьох. Софія, Макс і Даня ходять автоматично.</p><label class="row">Анімації<input id="motion" type="checkbox" '+(motion?'checked':'')+'></label><p><b>Почати нову роздачу</b></p><button class="primary" data-do="intro">Початкова сцена</button><button class="secondary" data-do="shuffle">Перетасувати карти</button><button class="secondary" data-do="sevens">Чотири сімки</button><button class="secondary" data-do="long">Довга рука · 16 карт</button><button class="secondary" data-do="draw">Спробувати добір</button>'
  }else if(key==='prism'){
    heading='Обери колір'
    html=prismChoices()
  }else{
    const result=resultPanel()
    heading=result.title
    html=result.body
  }
  if(room&&key==='settings')html=roomControls()
  $('modal').classList.toggle('prism-picker',key==='prism')
  $('modal').classList.toggle('result-modal',key==='end')
  if(key==='end')$('modal').dataset.outcome=state.winner<0?'draw':state.winner===0?'win':'loss'
  $('heading').textContent=heading
  $('content').innerHTML=html
  $('shade').hidden=false
  for(const el of board.children)if(el!==$('shade'))el.inert=true
  if($('motion'))$('motion').onchange=e=>setMotion(e.target.checked)
  $('modal').scrollTop=0
  $('modal').focus()
  if(key==='end'){
    animate($('modal'),[{transform:'translateY(18px) scale(.94)',opacity:0},{transform:'none',opacity:1}],220)
    animate($('modal').querySelector('.finish-badge'),[{transform:'scale(.6) rotate(-14deg)'},{transform:'scale(1.08)',offset:.68},{transform:'none'}],420)
    return
  }
  animate($('modal'),[{transform:'scale(.95)',opacity:0},{transform:'scale(1)',opacity:1}],150)
}
function closePanel(resume=true){
  if(!dialog||dialog==='end'&&resume)return
  dialog=null
  $('shade').hidden=true
  $('shade').classList.remove('entry')
  $('modal').classList.remove('prism-picker','result-modal')
  delete $('modal').dataset.outcome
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
  if(cmd==='home')return home()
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
