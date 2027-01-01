// The poster, game menu and standalone catalogue share one card viewer.
;(()=>{
  const assets=new URL('../assets/',document.currentScript.src)
  const root=new URL('decks/pererva/',assets).href
  const page=document.querySelector('main.deck-view')
  const viewer=page||document.createElement('dialog')
  const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.classList.contains('still')
  const colors={
    red:['Червона','коло'],blue:['Синя','ромб'],green:['Зелена','квадрат'],yellow:['Жовта','трикутник']
  }
  const numbers=['одиниця','двійка','трійка','четвірка','п’ятірка','шістка','сімка','вісімка']
  const actions={
    boost:['Ривок','Ходи ще раз. Немає ходу? Візьми одну карту.'],
    reverse:['Розворот','Зміни напрямок гри. Якщо граєте вдвох, ходиш ще раз.'],
    plus2:['Вантаж +2','Наступний гравець бере дві карти, а потім робить свій хід.'],
    prism:['Призма','Зіграй на будь-яку карту й вибери наступний колір.']
  }
  const kinds=['1','2','3','4','5','6','7','8',...Object.keys(actions)]
  const paths={
    close:'M5 5l14 14M5 19 19 5',
    flip:'M3 10a9 9 0 0 1 15-5l3 3m0-6v6h-6M21 14a9 9 0 0 1-15 5l-3-3m6 0H3v6',
    zoom:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14Zm5 12 6 6M7 10h6m-3-3v6',
    prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7'
  }
  const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
  let suit='red',kind='7',back=false
  const file=k=>root+(k==='prism'?k:suit+'-'+k)+'.webp'
  const label=k=>k==='prism'?'Призма':colors[suit][0]+' · '+(actions[k]?.[0]||k)
  const find=cls=>viewer.querySelector('.dv-'+cls)

  let showCard
  function build(){
    viewer.className='deck-view'
    viewer.setAttribute('aria-labelledby','deck-name')
    viewer.innerHTML=`
    <div class="dv-head">
      <img src="${assets.href}brand/card.svg" alt="">
      <h1 id="deck-name">Колода «Перерва»</h1>
      <span class="dv-total">92 карти <b>✦</b> 4 кольори</span>
      ${page?'':'<button class="dv-close" aria-label="Закрити колоду" autofocus>'+icon('close')+'</button>'}
    </div>
    <div class="dv-scroll">
      <div class="dv-layout">
        <div class="dv-felt" role="group" aria-label="Перегляд карти">
          <div class="dv-stage">
            <button class="dv-prev" aria-label="Попередня карта">${icon('prev')}</button>
            <button class="dv-card" aria-label="Перевернути карту">
              <span class="dv-flipper">
                <img class="dv-face" width="600" height="900" alt="">
                <img class="dv-back" src="${root}back.webp" width="600" height="900" alt="Сорочка">
              </span>
            </button>
            <button class="dv-next" aria-label="Наступна карта">${icon('next')}</button>
          </div>
          <div class="dv-tools">
            <button class="dv-flip" aria-label="Перевернути" title="Перевернути">${icon('flip')}<span>Перевернути</span></button>
            <button class="dv-zoom" aria-label="Збільшити карту" title="Збільшити карту">${icon('zoom')}</button>
          </div>
        </div>
        <div class="dv-paper">
          <div class="dv-info" aria-live="polite" aria-atomic="true">
            <h2 class="dv-name"></h2>
            <p class="dv-hint"></p>
          </div>
          <div class="dv-colors" role="group" aria-label="Колір карти"></div>
          <div class="dv-row"><strong>Карти</strong><span class="dv-count"></span></div>
          <div class="dv-choices" role="group" aria-label="Карти"></div>
        </div>
      </div>
    </div>
    <dialog class="dv-detail" aria-label="Карта зблизька">
      <button aria-label="Закрити збільшення"><img alt=""><span>${icon('close')}</span></button>
    </dialog>`
    const card=find('card'),face=find('face'),zoom=find('detail')
    const swatches=find('colors'),choices=find('choices')

    function render(){
      const [color,mark]=colors[suit]
      const title=actions[kind]?.[0]||color+' '+numbers[Number(kind)-1]
      face.src=file(kind)
      face.alt=label(kind)
      face.setAttribute('aria-hidden',back)
      find('back').setAttribute('aria-hidden',!back)
      card.setAttribute('aria-pressed',back)
      find('flip').setAttribute('aria-pressed',back)
      find('name').textContent=back?'Сорочка':title
      find('hint').textContent=back?'Усі 92 карти мають однаковий малюнок на звороті.':
        actions[kind]?.[1]||'Мітка — '+mark+'. У пару підійде '+numbers[Number(kind)-1]+' іншого кольору.'
      find('count').textContent=(kinds.indexOf(kind)+1)+' / '+kinds.length
      for(const b of swatches.children)b.setAttribute('aria-pressed',b.value===suit)
      for(const b of choices.children){
        b.setAttribute('aria-pressed',b.value===kind)
        if(b.firstChild.src!==file(b.value))b.firstChild.src=file(b.value)
        b.firstChild.alt=label(b.value)
        b.setAttribute('aria-label',label(b.value))
      }
    }
    function select(k,s=suit){
      const changed=kind!==k||suit!==s
      kind=k
      suit=s
      back=false
      render()
      if(changed&&motion())card.animate([
        {translate:'0 8px',rotate:'-5deg',opacity:.65},{translate:'0 0',rotate:'0deg',opacity:1}
      ],{duration:210,easing:'ease-out'})
    }
    for(const [key,[name]] of Object.entries(colors)){
      const b=document.createElement('button')
      b.value=key
      b.setAttribute('aria-label',name)
      b.innerHTML='<i></i><span>'+name+'</span>'
      b.onclick=()=>select(kind==='prism'?'7':kind,key)
      swatches.append(b)
    }
    for(const k of kinds){
      const b=document.createElement('button')
      b.value=k
      b.append(new Image())
      b.onclick=()=>select(k)
      choices.append(b)
    }
    const step=offset=>select(kinds[(kinds.indexOf(kind)+offset+kinds.length)%kinds.length])
    find('prev').onclick=()=>step(-1)
    find('next').onclick=()=>step(1)
    card.onclick=find('flip').onclick=()=>{back=!back;render()}
    find('zoom').onclick=()=>{
      const img=zoom.querySelector('img')
      img.src=back?root+'back.webp':face.src
      img.alt=back?'Сорочка':face.alt
      zoom.showModal()
    }
    zoom.onclick=()=>zoom.close()
    viewer.onkeydown=e=>{
      if(zoom.open||e.metaKey||e.ctrlKey||e.altKey)return
      if(!page&&['PageDown','PageUp','Home','End'].includes(e.key)){
        e.preventDefault()
        const scroller=find('scroll')
        if(e.key==='Home'||e.key==='End')scroller.scrollTop=e.key==='Home'?0:scroller.scrollHeight
        else scroller.scrollTop+=(e.key==='PageDown'?1:-1)*scroller.clientHeight*.85
      }
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        step(e.key==='ArrowLeft'?-1:1)
      }
    }
    showCard=select
    card.onpointermove=e=>{
      if(e.pointerType!=='mouse'||!motion())return
      const r=card.getBoundingClientRect(),u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height
      card.style.cssText='--u:'+u*100+'%;--v:'+v*100+'%;--x:'+(0.5-v)*14+'deg;--y:'+(u-.5)*18+'deg'
    }
    card.onpointerleave=()=>card.style.cssText=''
    render()
  }

  if(page){build();return}
  const doc=document.documentElement
  let scrollTop=0
  function open(event){
    if(!viewer.isConnected){
      build()
      document.body.append(viewer)
      find('close').onclick=()=>viewer.close()
    }
    const key=event.currentTarget.dataset.gallery
    if(key){
      const [color,action]=key.split('-')
      if(key==='prism')showCard('prism')
      else if(colors[color]&&actions[action])showCard(action,color)
    }
    scrollTop=window.scrollY
    doc.classList.add('deck-open')
    viewer.showModal()
    find('scroll').scrollTop=0
  }
  viewer.addEventListener('click',e=>{
    if(e.target===viewer)viewer.close()
  })
  viewer.addEventListener('close',()=>{
    if(viewer.open)return
    doc.classList.remove('deck-open')
    window.scrollTo({top:scrollTop,behavior:'instant'})
  })
  for(const trigger of document.querySelectorAll('[data-gallery]'))trigger.onclick=open
})()
