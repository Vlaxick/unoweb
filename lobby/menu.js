Object.assign(icons,{
  pen:'<path d="m4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
  tick:'<path d="m5 12 5 5 9-10" stroke-width="3.8"/>',
  enter:'<path d="M3 12h15m-6-6 6 6-6 6M16 3h5v18h-5"/>',
  add:'<path d="M12 4v16M4 12h16"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  hash:'<path d="m10 3-4 18M18 3l-4 18M4 9h17M3 15h17"/>',
  bot:'<path d="M12 3v4m-2-4h4M2 12v4m20-4v4M9 13v2m6-2v2"/><rect x="4" y="7" width="16" height="13" rx="4"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v12h1"/>',
  share:'<path d="M9 14l6-6M6 10l-2 2a6 6 0 0 0 8 8l3-3m3-3 2-2a6 6 0 0 0-8-8l-3 3"/>',
  exit:'<path d="M11 3H4v18h7m4-14 5 5-5 5M8 12h12"/>'
})
for(const el of document.querySelectorAll('[data-glyph]'))el.innerHTML=icon(el.dataset.glyph)
let profile={name:'Гравець',face:0}
try{profile=JSON.parse(localStorage.getItem('vzhukh.profile'))||profile}catch{}
let room=null,botTimer,view='home'
const html=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const demoCode='247369'
let invitation=location.hash.match(/^#room=(\d{6})$/)?.[1]
const errorField='<div class="alert" role="alert"></div>'
const host=()=>room?.owner===Rooms.id
const demoNote=Rooms.supported?'Додай ботів або відкрий запрошення в іншій вкладці цього браузера.':'У цьому браузері сховище недоступне. Можна грати з ботами.'
function profileButton(){
  $('profile').innerHTML=avatar(profile.face)+'<span class="nick">'+html(profile.name)+'</span>'+icon('pen')
}
function saveProfile(data){
  profile=data
  try{localStorage.setItem('vzhukh.profile',JSON.stringify(profile))}catch{}
  profileButton()
}
function display(page){
  view=page
  board.dataset.view=page
  $('welcome').hidden=page!=='home'
  $('waiting').hidden=page!=='room'
  $('notice').hidden=true
  hideReactions()
  document.title='ВЖУХ! · '+({home:'Скинь усі карти першим!',room:'Кімната '+room?.code,play:'Ігровий стіл'})[page]
}
function home(){
  ++game
  busy=false
  clearTimeout(botTimer)
  room=null
  Rooms.remember(null)
  invitation=null
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
  selected=[]
  if(dialog)closePanel(false)
  display('home')
  $('profile').focus({preventScroll:true})
}
function field(){
  return '<div class="fields"><label for="nickname">Твій нік</label><div class="field"><button type="button" id="faceButton" class="facepick" aria-label="Змінити аватар">'+avatar(profile.face)+icon('replay')+'</button><input name="nickname" type="text" id="nickname" value="'+html(profile.name)+'" autocomplete="nickname" maxlength="14" placeholder="Введи нік" required></div></div>'
}
function seatPicker(){
  const cards=['blue','green','red','yellow','blue'].map((color,i)=>{
    const n=i+2
    return `<label>
      <input type="radio" name="capacity" value="${n}" aria-label="${n}" ${n===4?'checked':''}>
      <span><img alt="" src="${img(color+'-'+n)}">${icon('tick')}</span>
    </label>`
  })
  return `<fieldset><legend>Кількість місць</legend>
    <div class="sizes">${cards.join('')}</div>
  </fieldset>`
}
function codeField(){
  return `<div class="fields">
    <label for="codeInput">Код кімнати</label>
    <div class="code-strip">
      <div aria-hidden="true">${'<span></span>'.repeat(6)}</div>
      <input id="codeInput" type="text" inputmode="numeric" autocomplete="off"
        spellcheck="false" aria-describedby="codeHint" required>
    </div>
  </div>`
}
function showMenu(key){
  if(busy)return notify('Зачекай, триває хід…')
  focusBefore=document.activeElement
  dialog=key
  hideReactions()
  let title,body,submit
  switch(key){
    case 'profile':
      title='Твій профіль'
      body=field()+'<div class="faces">'+portraits.map((p,i)=>'<button class="facepick" type="button" aria-label="'+['Кіт','Жабка','Пінгвін','Ведмідь'][i]+'" data-face="'+i+'">'+avatar(i)+'</button>').join('')+'</div>'
      submit='Зберегти'
      break
    case 'create':
      title='Нова кімната'
      body=field()+seatPicker()+'<p class="smallprint">'+demoNote+'</p>'
      submit=icon('add')+'Створити кімнату'
      break
    case 'join':
      title='Вхід за кодом'
      body=codeField()+field()+
        '<div class="demo"><span>Немає коду?</span><button type="button" class="link" id="demo">'+icon('bot')+'Демокод '+demoCode+'</button></div>'+
        '<p class="smallprint" id="codeHint" role="status">Код діє в іншій вкладці цього браузера. Демокод відкриває кімнату з ботами.</p>'
      submit=icon('enter')+'Приєднатися'
      break
    case 'rules':
      title='Як грати'
      body='<div class="rules"><p><b>Скинь усі карти першим!</b> На старті кожен отримує шість карт.</p><p>Зіграй карту того ж кольору, числа або дії, що й верхня карта на столі. Маєш дві сімки різних кольорів? Якщо перша підходить, скидай <b>обидві</b>.</p><p>Немає збігу? Візьми одну карту із закритої колоди. Хід переходить далі.</p><div class="rule-icons">'+
      [['yellow-boost','Ходи ще'],['green-reverse','Розворот'],['blue-plus2','Сусіду +2'],['prism','Обери колір']].map(([k,n])=>'<div><img src="'+img(k)+'" alt="">'+n+'</div>').join('')+'</div><p class="smallprint">«+2» дістається наступному гравцеві. Він бере карти й робить свій хід.</p></div>'
      submit='Зрозуміло'
      break
    case 'prefs':
      title='Налаштування'
      body='<label class="row">Звук карт<input type="checkbox" id="soundOption" '+(sound?'checked':'')+'></label><label class="row">Анімації<input id="motionOption" type="checkbox" '+(motion?'checked':'')+'></label>'
      submit='Готово'
      break
    case 'leave':
      title=room?'Вийти з кімнати?':'Залишити гру?'
      body='<p>'+(room?(view==='play'?'Твоє місце за столом займе бот.':host()?'Якщо у кімнаті є інші гравці, один із них стане ведучим.':'Твоє місце стане вільним.'):'Поточну роздачу буде завершено.')+'</p>'
      submit='Вийти на головну'
      break
  }
  const entry=key==='create'||key==='join'
  $('shade').classList.toggle('entry',entry)
  $('heading').textContent=title
  if(entry){
    const accent=document.createElement('em')
    const split=title.indexOf(' ')+1
    accent.textContent=title.slice(split)
    $('heading').replaceChildren(title.slice(0,split),accent)
  }
  $('close').hidden=false
  $('content').innerHTML=submit?'<form id="menuForm">'+body+errorField+'<button class="chunk '+(entry?'red':'gold')+'" type="submit">'+submit+'</button></form>':body
  $('shade').hidden=false
  for(const el of board.children)if(el!==$('shade'))el.inert=true
  $('shade').scrollTop=0
  $('modal').scrollTop=0
  $('modal').focus()
  animate($('modal'),[{transform:'scale(.94)',opacity:0},{transform:'scale(1)',opacity:1}],175)
  let face=profile.face
  function chooseFace(index){
    face=index
    $('faceButton').innerHTML=avatar(face)+icon('replay')
    for(const b of document.querySelectorAll('[data-face]'))b.setAttribute('aria-pressed',+b.dataset.face===face)
  }
  if($('faceButton')){
    chooseFace(face)
    $('faceButton').onclick=()=>chooseFace((face+1)%portraits.length)
    for(const b of document.querySelectorAll('[data-face]'))b.onclick=()=>chooseFace(+b.dataset.face)
  }
  if(entry){
    $('menuForm').oninput=()=>$('menuForm').querySelector('.alert').textContent=''
    $('nickname').onfocus=e=>{if(e.target.value===profile.name)e.target.select()}
  }
  if($('codeInput')){
    const field=$('codeInput')
    const hint=$('codeHint')
    const initial=hint.textContent
    field.oninput=()=>{
      const digits=field.value.replace(/\D/g,'').slice(0,6)
      if(field.value!==digits)field.value=digits
      const r=field.value.length===6&&Rooms.read(field.value)
      hint.textContent=initial
      if(field.value===demoCode)hint.textContent='За столом уже два боти. Ти вирішуєш, коли роздати карти.'
      if(!r)return
      hint.textContent=Rooms.canJoin(r)||'Місць зайнято '+r.players.length+' з '+r.capacity+' · '+r.players.map(p=>p.name).join(', ')
      if($('nickname').value===profile.name&&r.players.some(p=>p.name===profile.name)){
        $('nickname').value=''
        $('nickname').placeholder='Введи інший нік'
        const free=portraits.findIndex((_,i)=>!r.players.some(p=>p.face===i))
        if(free>=0)chooseFace(free)
      }
    }
    function setCode(code){
      field.value=code
      field.dispatchEvent(new Event('input',{bubbles:true}))
      field.select()
    }
    field.onpaste=e=>{
      if(!e.clipboardData)return
      const text=e.clipboardData.getData('text')
      const code=text.match(/#room=(\d{6})/)?.[1]||text.replace(/\D/g,'')
      if(code.length!==6)return
      e.preventDefault()
      setCode(code)
    }
    $('demo').onclick=()=>setCode(demoCode)
    if(invitation){field.value=invitation;field.oninput()}
    if(board.clientWidth>600)(invitation?$('nickname'):field).focus()
  }
  if(key==='prefs'){
    $('motionOption').onchange=e=>{
      motion=e.target.checked
      document.body.classList.toggle('still',!motion)
    }
    $('soundOption').onchange=()=>$('sound').click()
  }
  if(!submit)return
  const form=$('menuForm')
  form.onsubmit=async e=>{
    e.preventDefault()
    const button=form.querySelector('[type=submit]')
    button.disabled=true
    try{
      if(key==='leave'){
        if(room&&Rooms.read(room.code))await Rooms.manage(room.code,'leave')
        return home()
      }
      if($('nickname')){
        const name=$('nickname').value.trim()
        if(!name)throw Error('Введи нік.')
        const data={name,face}
        if(key==='create')room=Rooms.create(data,+form.elements.capacity.value)
        if(key==='join'){
          const code=$('codeInput').value
          if(code.length!==6)throw Error('Введи всі шість цифр коду.')
          room=code===demoCode?Rooms.create(data,4,true):await Rooms.join(code,data)
        }
        saveProfile(data)
      }
      closePanel(false)
      if(room&&['create','join'].includes(key))lobby()
    }catch(err){
      const alert=form.querySelector('.alert')
      alert.textContent=err.message
      alert.scrollIntoView({block:'nearest'})
    }finally{button.disabled=false}
  }
}
async function copyInvite(link){
  const url=new URL(location.href)
  url.hash='room='+room.code
  const value=link?url.href:room.code
  try{
    await navigator.clipboard.writeText(value)
    notify(link?'Посилання скопійовано':'Код скопійовано')
  }catch{
    window.prompt('Скопіюй запрошення',value)
  }
}
function lobby(){
  Rooms.remember(room.code)
  display('room')
  const {players,capacity,code}=room
  const owner=host()
  const seats=players.map(p=>{
    const role=p.bot?'Бот':(p.id===room.owner?'Ведучий':'Гравець')+(p.id===Rooms.id?' · ти':'')
    return '<div class="who">'+avatar(p.face)+'<div><b>'+html(p.name)+'</b><small>'+role+'</small></div>'+
    (p.bot&&owner?'<button class="remove" aria-label="Прибрати бота '+html(p.name)+'" data-remove="'+p.id+'">'+icon('close')+'</button>':'')+'</div>'
  })
  while(seats.length<capacity)seats.push(owner?'<button class="who vacant" data-act="bot">'+icon('add')+'Додати бота</button>':'<div class="who vacant">Вільно</div>')
  $('waiting').innerHTML='<div class="ticket"><div class="row"><h1>Кімната</h1><button class="leave" data-act="home">'+icon('exit')+'Вийти</button></div>'+
    '<div class="roomcode"><button class="copy-code" data-act="copy" aria-label="Скопіювати код '+code+'"><span class="digits">'+code+'</span>'+icon('copy')+'</button><button class="copy" data-act="share">'+icon('share')+'Запросити</button></div>'+
    '<p class="smallprint">'+(room.practice?'Демокімната. Ти керуєш роздачею. ': '')+'Відкрий посилання або введи код в іншій вкладці цього браузера.</p>'+
    '<div class="players"><h2>Гравці <span>'+players.length+' / '+capacity+'</span></h2><div class="people">'+seats.join('')+'</div></div>'+
    (owner?'<button class="chunk red" data-act="deal" '+(players.length<2?'disabled':'')+'>'+icon('stack')+'Роздати карти</button>':'<div class="wait-copy">Ведучий готує роздачу…</div>')+errorField+'</div>'
}
board.addEventListener('click',async e=>{
  const button=e.target.closest('[data-act],[data-remove]')
  if(!button)return
  const action=button.dataset.act
  if(action==='home')return showMenu('leave')
  if(action==='quick'){
    display('play')
    return start('intro')
  }
  if(action==='share'||action==='copy')return copyInvite(action==='share')
  if(action==='bot'||action==='deal'||button.dataset.remove){
    button.disabled=true
    try{
      const changed=await Rooms.manage(room.code,action==='deal'?'start':action||'remove',button.dataset.remove)
      await syncRoom(changed)
    }catch(err){button.disabled=false;notify(err.message)}
    return
  }
  showMenu(action)
})

// Rotate the shared seat order into this tab's perspective.
function rotate(items,me){return items.slice(me).concat(items.slice(0,me))}
function perspective(me,n,index){return index<0||index===null?index:(index+n-me)%n}
function scheduleBot(){
  clearTimeout(botTimer)
  if(!room?.match||room.match.winner!==null||!room.players[room.match.turn].bot)return
  botTimer=setTimeout(()=>roomAction([],null,true),motion?1350:750)
}
async function roomAction(cards,color,auto=false){
  if(!room||(!auto&&busy))return
  const code=room.code
  try{
    const result=await Rooms.turn(room,cards,color,auto)
    if(room?.code===code)await syncRoom(result)
  }catch(err){notify(err.message)}
}
async function syncRoom(next){
  if(!room||room.code!==next.code||next.version<=room.version)return
  const me=next.players.findIndex(p=>p.id===Rooms.id)
  if(me<0)return home()
  const previous=room
  room=next
  clearTimeout(botTimer)
  const token=++game
  if(!next.match){
    if(view==='play'&&dialog)closePanel(false)
    busy=false
    return lobby()
  }
  if(dialog&&view!=='play')closePanel(false)
  const n=next.players.length
  const pos=i=>perspective(me,n,i)
  const fresh=view!=='play'
  if(fresh)display('play')
  const ev=next.last
  if(!fresh&&ev?.serial===next.version&&previous.version+1===next.version&&!busy&&motion){
    busy=true
    $('choices').hidden=true
    $('turn').hidden=true
    const player=pos(ev.player)
    for(const card of ev.cards){
      const el=player?seatCard(player):document.querySelector('[data-card="'+card.id+'"]')
      if(el){
        if(!player)el.style.visibility='hidden'
        await fly(card.file,center(el),center($('discard')),8)
      }
      if(token!==game)return
      $('discard').insertAdjacentHTML('beforeend','<img class="card" alt="" src="'+img(card.file)+'">')
    }
    for(const c of ev.drawn){
      const dest=pos(ev.recipient)
      const el=dest?seatCard(dest):$('hand').firstChild
      if(el)await fly(dest?'back':c.file,center($('deck')),center(el))
      if(token!==game)return
    }
  }
  busy=false
  const m=next.match
  const occupants=rotate(next.players,me)
  names.splice(0,names.length,...occupants.map((p,i)=>i?p.name:'Ти'))
  faces=occupants.map(p=>p.face)
  state={...m,hands:rotate(m.hands,me),turn:pos(m.turn),winner:pos(m.winner)}
  selected=[]
  render()
  if(fresh)dealAnimation()
  if(m.winner!==null){
    if(dialog)closePanel(false)
    return openPanel('end')
  }
  scheduleBot()
}
window.addEventListener('storage',e=>{
  if(!room||e.key!==Rooms.prefix+room.code)return
  const next=Rooms.read(room.code)
  if(!next){home();return notify('Кімнату закрито')}
  if(next.version>room.version)syncRoom(next)
})
async function backToRoom(){
  try{
    const r=await Rooms.manage(room.code,'back')
    await syncRoom(r)
  }catch(err){notify(err.message)}
}
function roomControls(){
  return '<p>Кімната <b>'+room.code+'</b> · '+room.players.length+' '+(room.players.length<5?'гравці':'гравців')+'</p>'+
    (host()?'<button class="primary" data-do="lobby">Повернути всіх у кімнату</button>':'<p>Ведучий може повернути всіх у кімнату.</p>')+
    '<button class="secondary" data-do="quit">Вийти з кімнати</button>'
}
profileButton()
$('about').onclick=e=>{
  if(document.body.classList.contains('phone'))e.currentTarget.search='?phone'
  else e.currentTarget.search=''
}
display('home')
const restored=Rooms.resume()
if(restored){
  const {name,face}=restored.players.find(p=>p.id===Rooms.id)
  profile={name,face}
  profileButton()
  room={code:restored.code,version:0}
  syncRoom(restored)
}else if(invitation)showMenu('join')
else if(location.hash==='#join')showMenu('join')
else if(location.hash==='#create')showMenu('create')
else if(location.hash==='#table'){display('play');start('intro')}
