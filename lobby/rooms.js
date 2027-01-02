// Shared device prototype. Every tab has a seat, the browser owns the room.
const Rooms=(()=>{
  const prefix='vzhukh.room.'
  const ttl=3*60*60*1000
  const memory=new Map()
  const supported=(()=>{
    try{localStorage.setItem('vzhukh.probe','1');localStorage.removeItem('vzhukh.probe');return true}
    catch{return false}
  })()
  const token=()=>Array.from(crypto.getRandomValues(new Uint32Array(3)),i=>i.toString(36)).join('-')
  // A reload keeps the seat. Opening an invitation in another tab creates a new one.
  const seatKey='vzhukh.seat'
  let seat
  try{
    if(performance.getEntriesByType('navigation')[0]?.type==='reload')
      seat=JSON.parse(sessionStorage.getItem(seatKey))
  }catch{}
  const id=seat?.id||token()
  function remember(code){
    try{
      if(code)sessionStorage.setItem(seatKey,JSON.stringify({id,code}))
      else sessionStorage.removeItem(seatKey)
    }catch{}
  }
  function resume(){
    const room=seat&&read(seat.code)
    if(room?.players.some(p=>p.id===id))return room
    remember(null)
    return null
  }
  function read(code){
    const key=prefix+code
    const room=JSON.parse((supported?localStorage.getItem(key):memory.get(key))||'null')
    if(!room||room.until>Date.now())return room
    if(supported)localStorage.removeItem(key)
    else memory.delete(key)
    return null
  }
  function write(room){
    const key=prefix+room.code
    if(!room.players.some(p=>!p.bot)){
      if(supported)localStorage.removeItem(key)
      else memory.delete(key)
      return
    }
    room.until=Date.now()+ttl
    room.version++
    if(supported)localStorage.setItem(key,JSON.stringify(room))
    else memory.set(key,JSON.stringify(room))
  }
  function change(code,fn){
    const action=()=>{
      const room=read(code)
      if(!room)throw Error('Кімнату не знайдено. Перевір код.')
      if(fn(room)!==false)write(room)
      return room
    }
    return navigator.locks?navigator.locks.request(prefix+code,action):Promise.resolve().then(action)
  }
  const botNames=['Софія','Макс','Даня','Кіра','Лев','Остап','Іра']
  function addBot(room,replacing){
    const name=botNames.find(name=>!room.players.some(p=>p.name===name))
    const face=[1,2,3,4,5,0].find(face=>!room.players.some(p=>p!==replacing&&p.face===face))??0
    return {name,face,bot:true,id:token()}
  }
  function create(profile,capacity,practice=false){
    let code
    do code=String(100000+Math.floor(Math.random()*900000))
    while(read(code)||code==='247369')
    const room={code,capacity,practice,version:0,owner:id,players:[{...profile,id}],match:null}
    if(practice){
      room.players.unshift(addBot(room))
      room.players.push(addBot(room))
    }
    write(room)
    return room
  }
  function canJoin(room){
    if(!room)return 'Кімнату не знайдено. Перевір код.'
    if(room.match)return 'Гра вже триває. Спробуй після партії.'
    if(room.players.length>=room.capacity)return 'У кімнаті немає вільних місць.'
    return ''
  }
  function join(code,profile){
    return change(code,room=>{
      const reason=canJoin(room)
      if(reason)throw Error(reason)
      if(room.players.some(p=>p.name.toLowerCase()===profile.name.toLowerCase()))throw Error('Цей нік зайнято. Обери інший.')
      room.players.push({...profile,id})
    })
  }
  function manage(code,command,who){
    return change(code,r=>{
      const i=r.players.findIndex(p=>p.id===id)
      if(i<0)throw Error('Твоє місце вже недоступне.')
      if(command==='leave'){
        if(r.match)r.players[i]=addBot(r,r.players[i])
        else r.players.splice(i,1)
        if(r.owner===id)r.owner=r.players.find(p=>!p.bot)?.id
        return
      }
      if(r.owner!==id)throw Error('Це може зробити лише ведучий.')
      if(command==='back'){r.match=null;return}
      if(r.match)throw Error('Гра вже триває.')
      if(command==='start'){
        if(r.players.length<2)throw Error('Додай ще одного гравця.')
        r.deal=r.version+1
        r.last=null
        r.match=round('shuffle',r.players.length)
      }else if(command==='bot'&&r.players.length<r.capacity)r.players.push(addBot(r))
      else if(command==='remove')r.players=r.players.filter(p=>p.id!==who||!p.bot)
    })
  }
  function turn(room,cards,color,automatic=false){
    return change(room.code,r=>{
      if(r.version!==room.version||!r.match||r.match.winner!==null)return false
      const m=r.match,player=r.players[m.turn]
      if(automatic?(!player.bot||!r.players.some(p=>p.id===id)):player.id!==id)return false
      const played=automatic?botMove(m):cards.map(c=>m.hands[m.turn].find(d=>d.id===c.id))
      const suit=automatic?(m.hands[m.turn].find(c=>c.suit)?.suit||'red'):color
      const event=move(m,played,suit)
      r.last={...event,serial:r.version+1}
    })
  }
  return {resume,remember,create,read,join,manage,canJoin,turn,id,supported,prefix}
})()
if(typeof module!=='undefined')module.exports=Rooms
