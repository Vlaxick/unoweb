// The dealer's arms, gloves and two packets move independently of his face.
const Dealer=(()=>{
  const stage=$('deal')
  const cameo=$('cameo')
  let stop,hideTimer,turns=0,previous='',enabled=true
  try{enabled=localStorage.getItem('vzhukh.banter')!=='off'}catch{}
  const choose=list=>list[Math.floor(Math.random()*list.length)]
  const jokes={
    plus2:['Дві за ціною однієї!','Пакет потрібен?','Ой, а чек де?'],
    boost:['Ще разок. Я моргнув!','Черга? Яка черга?'],
    reverse:['Я так додому йду.','А тепер задом наперед!'],
    prism:['А можна в горошок?','Мій улюблений колір!'],
    combo:['Хто розмножив карти?','Це що, сімейне фото?','Опт пішов!'],
    draw:['Ця точно щаслива.','Ще тепла!'],
    normal:['Стопка потроху росте.','Я теж колись був сімкою.','Я тут заради хрускоту карт.','Хто бачив мій другий бік?']
  }
  function quiet(){
    clearTimeout(hideTimer)
    cameo.hidden=true
  }
  function comment(ev){
    if(!enabled||dialog||state.winner!==null||!$('reactions').hidden)return
    const kind=ev.cards.length>1?'combo':ev.cards[0]?.kind||'draw'
    const lines=jokes[kind]
    turns++
    if(turns<3||(!lines&&turns<6))return
    turns=0
    previous=choose((lines||jokes.normal).filter(line=>line!==previous))
    cameo.querySelector('span').textContent=previous
    cameo.hidden=false
    animate(cameo,[{transform:'translateX(-55px)',opacity:0},{transform:'translateX(0)',opacity:1}],260)
    hideTimer=setTimeout(quiet,2850)
  }
  function preference(){
    return '<label class="row">Репліки Вжика<input id="banter" type="checkbox" '+(enabled?'checked':'')+'></label>'
  }
  board.addEventListener('change',e=>{
    if(e.target.id!=='banter')return
    enabled=e.target.checked
    if(!enabled)quiet()
    try{localStorage.setItem('vzhukh.banter',enabled?'on':'off')}catch{}
  })

  function arm(right){
    return `<div class="dealer-arm ${right?'east-arm':''}">
      <div class="packet"><img alt="" src="${img('back')}"></div>
      <svg viewBox="0 0 110 100" fill="#fff6dc" stroke="#18162e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M62 13C9 -1 -7 55 31 70" fill="none" stroke-width="15"/>
        <path d="M25 52Q4 69 26 84L47 63Z" fill="#ffce3b"/>
        <path d="M26 65C14 51 20 37 27 33Q37 27 40 44C62 31 69 44 64 52Q78 53 69 68Q77 85 51 87Q35 90 26 65Z"/>
        <path d="m64 52-15 5m20 11-15 3M40 44l-6 4" stroke-width="4"/>
        <path d="M27 59q6 21 25 22" stroke="#ecd0a3" stroke-width="6" fill="none"/>
      </svg>
    </div>`
  }
  stage.innerHTML=`<div class="dealer-art" aria-hidden="true">
    <svg viewBox="0 0 360 240" class="deal-sparks" fill="#ffce3b" stroke="#18162e" stroke-width="3" stroke-linejoin="round">
      <path d="m60 22 6 18 18 6-18 6-6 18-6-18-18-6 18-6Z"/>
      <path d="m303 99 5 14 14 5-14 5-5 14-5-14-14-5 14-5Z" fill="#fff6dc"/>
      <path d="m279 56 20-28 10 8-27 25zm11 14 36-11 3 11-37 6zM47 111 18 95l6-9 27 19zm-5 11-26 2v-10l26 3Z"/>
    </svg>
    <img class="dealer-face" src="assets/brand/vzhyk.svg" alt="">
    ${arm(false)}${arm(true)}
    ${Array.from({length:6},()=>'<img class="card riffle" src="'+img('back')+'" alt="">').join('')}
    <i class="deal-origin"></i>
  </div>
  <div class="deal-line" role="status"><b>Вжик</b><span></span></div>
  <button id="skipDeal">Пропустити <svg viewBox="0 0 22 16" width="18" fill="currentColor" aria-hidden="true"><path d="M1 1v14l10-7zm10 0v14l10-7z"/></svg></button>`
  function cancel(){
    stop?.()
    quiet()
    turns=0
  }
  $('skipDeal').onclick=()=>stop?.()
  reduced.addEventListener('change',e=>{if(e.matches)stop?.()})

  // Every tab starts with the same seat. No DOM changes or timers per card.
  function deal(first=0){
    cancel()
    if(!motion||!board.animate)return Promise.resolve()
    const handEl=$('hand')
    for(const el of handEl.children)el.classList.remove('settle')
    const lines=['Мішаю як умію!','Хто замовляв сімку?','Тузів не шукайте!','Мішав лівою. Удачі!']
    const opening=room?lines[room.deal%lines.length]:choose(lines)
    stage.querySelector('.deal-line span').textContent=enabled?opening:'Роздаю карти!'
    stage.hidden=false
    board.classList.add('dealing')
    const blocked=board.querySelectorAll('header,footer,.rivals,.piles,#hand,.status')
    for(const el of blocked)el.inert=true
    const origin=center(stage.querySelector('.deal-origin'))
    origin.w*=.76
    const seats=state.hands.map((_,i)=>i?seatCards(i):[...handEl.children])
    const tracks=[],arrivals=seats.map(()=>[0])
    const rounds=Math.max(...seats.map(seat=>seat.length))
    for(let n=0;n<rounds;n++)for(let offset=0;offset<seats.length;offset++){
      const seat=(first+offset)%seats.length
      const el=seats[seat][n]
      if(el)tracks.push({seat,el,target:center(el)})
    }
    const animations=[]
    const beat=Math.min(90,Math.round(1680/tracks.length))
    const shuffle=1660
    const finish=shuffle+(tracks.length-1)*beat+330
    function run(el,keys,duration,delay=0,easing='ease-out'){
      animations.push(el.animate(keys,{duration,delay,easing,fill:'both'}))
    }
    const art=stage.querySelector('.dealer-art')
    run(art,[{transform:'translateY(48%) scale(.18) rotate(-18deg)',opacity:0},
      {transform:'translateY(-5%) scale(1.06) rotate(4deg)',opacity:1,offset:.72},
      {transform:'none',opacity:1}],410)
    // Step aside for the deal, leaving the right packet on the table axis.
    run(art,[{translate:'-50% -50%',scale:1},{translate:'-66% -50%',scale:.76}],255,1430)
    run(stage.querySelector('.deal-line'),[
      {transform:'scale(.5)',opacity:0},
      {transform:'none',opacity:1,offset:.15},
      {transform:'none',opacity:1,offset:.88},
      {transform:'translateY(-10px)',opacity:0}
    ],1460,210)
    for(const [i,arm] of stage.querySelectorAll('.dealer-arm').entries()){
      const poses=['translate(0,0) rotate(-8deg)','translate(-15%,-18%) rotate(-20deg)','translate(27%,2%) rotate(9deg)','translate(13%,-7%) rotate(0deg)']
      const mix=[0,1,2,0,1,2,0,1,2,3].map(n=>({transform:poses[n]}))
      run(arm,mix,1190,325+i*60,'linear')
      const flicks=Array.from({length:2*rounds+1},(_,n)=>({rotate:n%2?'9deg':'0deg'}))
      run(arm,flicks,finish-shuffle,shuffle+i*55,'linear')
    }
    run(stage.querySelector('.dealer-face'),[0,-6,3,-5,4,-6,0].map(a=>({transform:'rotate('+a+'deg)'})),1210,330,'linear')
    // A pair of cards crosses between the gloves on each shuffle.
    for(const [i,card] of stage.querySelectorAll('.riffle').entries()){
      const dir=i%2?1:-1
      run(card,[
        {transform:`translateX(${dir*92}%) rotate(${dir*18}deg)`,opacity:0},
        {opacity:1,offset:.12},
        {transform:`translateY(${dir>0?-38:-18}%) rotate(${dir*65}deg)`,opacity:1,offset:.5},
        {transform:`translateX(${-dir*85}%) rotate(${-dir*18}deg)`,opacity:0}
      ],255,475+Math.floor(i/2)*397+(i%2)*75,'ease-in-out')
    }
    // Independent translate/scale keep each card's final fan rotation intact.
    for(const [i,{el,target,seat}] of tracks.entries()){
      arrivals[seat].push(shuffle+i*beat+330)
      const start=(origin.x-target.x)+'px '+(origin.y-target.y)+'px'
      run(el,[{translate:start,rotate:'-24deg',scale:String(origin.w/target.w),opacity:0},
        {opacity:1,offset:.1},{translate:'0 0',rotate:'0deg',scale:'1',opacity:1}],
        330,shuffle+i*beat,'cubic-bezier(.22,.57,.36,1)')
    }
    run(stage,[{opacity:1},{opacity:0}],190,finish-150)
    run(board.querySelector('.piles'),[{opacity:0,scale:'.85'},{opacity:1,scale:'1'}],210,finish)
    // Roll counters on the same timeline, without one timeout per deal.
    const counters=arrivals.map((times,seat)=>{
      const number=$('p'+seat).querySelector('.count').lastChild
      const slot=document.createElement('span')
      const strip=document.createElement('span')
      strip.textContent=times.map((_,n)=>n).join('\n')
      slot.className='deal-window'
      slot.setAttribute('aria-hidden','true')
      slot.append(strip)
      number.replaceWith(slot)
      run(strip,times.map((ms,n)=>({offset:ms/finish,transform:'translateY('+(-n*1.2)+'em)',easing:'step-end'})),finish,0,'linear')
      return ()=>slot.replaceWith(number)
    })
    const sounds=[475,872,1269,...arrivals[first].slice(1).map(ms=>ms-330)].map(ms=>rustle(ms))
    return new Promise(resolve=>{
      const done=()=>{
        if(stop!==done)return
        stop=null
        for(const a of animations)a.cancel()
        for(const restore of counters)restore()
        for(const node of sounds)node?.stop()
        board.classList.remove('dealing')
        stage.hidden=true
        for(const el of blocked)el.inert=false
        resolve()
      }
      stop=done
      animations.at(-1).finished.then(done,done)
    })
  }
  return {deal,cancel,comment,quiet,preference,get active(){return !!stop}}
})()
