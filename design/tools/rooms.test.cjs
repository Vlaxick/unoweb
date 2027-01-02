const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const vm=require('node:vm')
const {webcrypto}=require('node:crypto')
const {round,move,botMove}=require('../../table/round.js')
const source=readFileSync(join(__dirname,'../../lobby/rooms.js'),'utf8')

function storage(){
  const map=new Map()
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
}
function tab(localStorage,sessionStorage=storage(),type='navigate'){
  const performance={getEntriesByType:()=>[{type}]}
  return vm.runInNewContext(source+'\nRooms',{localStorage,sessionStorage,performance,
    navigator:{},crypto:webcrypto,round,move,botMove})
}
const first={name:'Оля',face:0},second={name:'Марко',face:1}

test('the host controls seats, late entry and the next deal',async()=>{
  const store=storage(),a=tab(store),b=tab(store),c=tab(store)
  const {code}=a.create(first,3)
  assert.match(code,/^\d{6}$/)
  await assert.rejects(a.manage(code,'start'),/ще одного/)
  await assert.rejects(b.join('000000',second),/не знайдено/)
  await assert.rejects(b.join(code,first),/нік зайнято/)
  await b.join(code,second)
  await assert.rejects(b.manage(code,'start'),/ведучий/)
  const full=await a.manage(code,'bot')
  await assert.rejects(c.join(code,{name:'Кіт',face:2}),/вільних/)
  await a.manage(code,'remove',full.players[2].id)
  await a.manage(code,'start')
  await assert.rejects(c.join(code,first),/вже триває/)
  assert.equal(b.read(code).match.hands.length,2)
  await a.manage(code,'back')
  assert.equal(b.read(code).match,null)
  await a.manage(code,'leave')
  assert.equal(b.read(code).owner,b.id)
  await b.manage(code,'leave')
  assert.equal(a.read(code),null)
})
test('reload restores only the active seat, stale and out-of-turn plays are ignored',async()=>{
  const store=storage(),session=storage(),a=tab(store,session),b=tab(store)
  const {code}=a.create(first,2)
  a.remember(code)
  await b.join(code,second)
  const r=await a.manage(code,'start')
  assert.equal(tab(store,session,'reload').resume().owner,a.id)
  assert.equal(tab(store,session).resume(),null)
  const play=botMove(r.match)
  assert.equal((await b.turn(r,play,'red')).version,r.version)
  await a.turn(r,play,'red')
  assert.equal((await a.turn(r,play,'red')).version,r.version+1)
  await a.manage(code,'leave')
  const after=b.read(code)
  assert.ok(after.players[0].bot)
  assert.equal(after.owner,b.id)
  assert.equal(after.match.hands.length,2)
})
test('bots use distinct portraits even when replacing a player at a full table',async()=>{
  const store=storage(),a=tab(store),b=tab(store)
  const {code}=a.create({...first,face:4},6)
  await b.join(code,{...second,face:5})
  for(let i=0;i<4;i++)await a.manage(code,'bot')
  const faces=r=>new Set(r.players.map(p=>p.face))
  assert.equal(faces(await a.manage(code,'start')).size,6)
  assert.equal(faces(await b.manage(code,'leave')).size,6)
})
test('practice bots and human finish deals at all supported table sizes',async()=>{
  const a=tab(storage())
  for(let n=2;n<=6;n++){
    const {code}=a.create(first,n,n>=3)
    while(a.read(code).players.length<n)await a.manage(code,'bot')
    let r=await a.manage(code,'start')
    assert.ok(r.match.hands.every(h=>h.length===6))
    for(let i=0;i<1000&&r.match.winner===null;i++){
      const bot=!!r.players[r.match.turn].bot
      r=await a.turn(r,bot?[]:botMove(r.match),'red',bot)
    }
    assert.notEqual(r.match.winner,null)
    assert.equal(new Set([...r.match.hands.flat(),...r.match.deck,...r.match.pile].map(c=>c.id)).size,92)
  }
})
test('in a duel reverse gives another turn',()=>{
  const r=round('shuffle',2)
  const card={kind:'reverse',suit:r.color}
  r.hands[0].push(card)
  move(r,[card])
  assert.equal(r.turn,0)
})
test('a room shares the entire sequence in order and rejects repeated suits',async()=>{
  const store=storage(),a=tab(store),b=tab(store)
  const {code}=a.create(first,2)
  await b.join(code,second)
  const start=await a.manage(code,'start')
  store.setItem(a.prefix+code,JSON.stringify({...start,match:round('sevens',2)}))
  const r=a.read(code)
  const [red,blue,green,,copy]=r.match.hands[0]
  await assert.rejects(a.turn(r,[red,blue,copy]),/Неможливий/)
  assert.equal(b.read(code).version,r.version)
  await a.turn(r,[red,blue,green])
  const after=b.read(code)
  assert.equal(after.last.cards.map(c=>c.suit).join(','),'red,blue,green')
  assert.equal(after.match.turn,1)
  assert.equal(after.match.color,'green')
  assert.equal(after.match.hands[0].length,3)
})

test('a fresh deal has one identity shared by all seats and clears old moves',async()=>{
  const store=storage(),a=tab(store),b=tab(store)
  const {code}=a.create(first,2)
  await b.join(code,second)
  const start=await a.manage(code,'start')
  assert.equal(start.deal,start.version)
  const moved=await a.turn(start,botMove(start.match),'red')
  assert.equal(b.read(code).deal,start.deal)
  assert.equal(moved.version,moved.last.serial)
  await a.manage(code,'back')
  const next=await a.manage(code,'start')
  assert.notEqual(next.deal,start.deal)
  assert.equal(next.deal,b.read(code).deal)
  assert.equal(next.last,null)
  assert.equal(next.match.hands[0].length,6)
})
