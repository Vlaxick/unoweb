const suits=['red','blue','green','yellow']
const kinds=['1','2','3','4','5','6','7','8','plus2','boost','reverse']
const topCard=r=>r.pile[r.pile.length-1]
const legal=(r,c)=>c.kind==='prism'||c.suit===r.color||c.kind===topCard(r).kind
const pair=(a,b)=>!!a&&!!b&&a.kind===b.kind&&a.suit!==b.suit&&Number(a.kind)>0
// A number can be extended once per suit. The opening card alone must fit the pile.
const canExtend=(cards,c)=>cards.length>0&&cards.every(other=>pair(other,c))
function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
function round(mode='intro',seats=4){
  if(!Number.isInteger(seats)||seats<2||seats>6)throw Error('Від 2 до 6 гравців')
  const deck=[]
  function add(suit,kind,count){
    for(let i=0;i<count;i++)deck.push({suit,kind,id:deck.length,file:suit?suit+'-'+kind:'prism'})
  }
  for(const suit of suits)for(const kind of kinds)add(suit,kind,2)
  add(null,'prism',4)
  shuffle(deck)
  const take=file=>deck.splice(deck.findIndex(c=>file?file===c.file:+c.kind>0),1)[0]
  const pile=mode==='shuffle'?[take()]:['yellow-3','blue-3','red-3'].map(take)
  const hands=Array.from({length:seats},()=>[])
  // The opening scene is a mid-round snapshot for testing a sequence or an action.
  if(mode==='intro')hands[0]=['red-7','yellow-boost','blue-7','green-7','red-plus2','prism'].map(take)
  if(mode==='sevens')hands[0]=['red-7','blue-7','green-7','yellow-7','blue-7','prism'].map(take)
  if(mode==='draw')hands[0]=['green-1','blue-5','yellow-6','green-reverse'].map(take)
  const sizes=mode==='shuffle'?Array(seats).fill(6):[mode==='long'?16:6,5,6,4]
  hands.forEach((h,i)=>{if(!h.length)h.push(...deck.splice(0,sizes[i]??6))})
  return {hands,pile,deck,color:pile.at(-1).suit,turn:0,dir:1,winner:null,passes:0}
}
function botMove(r){
  const hand=r.hands[r.turn]
  let best=[]
  for(const first of hand){
    if(!first.suit||!legal(r,first))continue
    const play=[first]
    for(const card of hand)if(canExtend(play,card))play.push(card)
    if(play.length>best.length)best=play
  }
  return best.length?best:hand.filter(c=>c.kind==='prism').slice(0,1)
}
function draw(r,index,n){
  const cards=[]
  for(let i=0;i<n;i++){
    if(!r.deck.length)r.deck=shuffle(r.pile.splice(0,r.pile.length-1))
    if(!r.deck.length)break
    cards.push(r.deck.pop())
  }
  r.hands[index].push(...cards)
  return cards
}
// Validate the complete move before mutating anything. Return events for the UI.
function move(r,cards,color){
  const player=r.turn,hand=r.hands[player],last=cards.at(-1)
  const invalid=r.winner!==null||cards.length>suits.length||cards.some(c=>!hand.includes(c))||
    (cards.length===0?hand.some(c=>legal(r,c)):!legal(r,cards[0]))||
    cards.some((c,i)=>i>0&&!canExtend(cards.slice(0,i),c))||(last?.kind==='prism'&&!suits.includes(color))
  if(invalid)throw Error('Неможливий хід')
  const events={player,cards,drawn:[],recipient:player}
  if(!cards.length){
    events.drawn=draw(r,player,1)
    r.passes=events.drawn.length?0:r.passes+1
    if(r.passes===r.hands.length)r.winner=-1
  }else{
    r.passes=0
    r.pile.push(...cards)
    r.hands[player]=hand.filter(c=>!cards.includes(c))
    r.color=last.suit||color
    if(!r.hands[player].length){
      r.winner=player
      return events
    }
    if(last.kind==='reverse'){
      if(r.hands.length===2)return events
      r.dir*=-1
    }
    if(last.kind==='boost')return events
  }
  r.turn=(player+r.dir+r.hands.length)%r.hands.length
  if(last?.kind==='plus2'){
    events.recipient=r.turn
    events.drawn=draw(r,r.turn,2)
  }
  return events
}
if(typeof module!=='undefined')module.exports={round,move,botMove,legal,pair,canExtend,topCard}
