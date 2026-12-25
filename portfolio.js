(() => {
  const get=selector=>document.querySelector(selector)
  const boy=get('#boy'), play=get('#play'), gameLink=get('#to-games')
  const moods=get('#moods'), album=get('#album'), photo=get('.still')
  const reels=Array.from(document.querySelectorAll('.reel'))
  const projects=get('#projects')
  const reduced=sky.reduce
  const clamp=value=>Math.max(0,Math.min(1,value))
  const arrow=step=>step>0?1:-1
  const visibleTiles=[
    ['nw','heart','w','party','ssw','blue','cross','ne','bubble','wink'],
    ['laugh','ene','angry','e','sse','pink','sw','s','wnw','se']
  ]
  const albumIds=Array.from(new Set([...visibleTiles.flat(),...boy.ids]))
  let index=0

  play.addEventListener('click',()=>boy.playing?boy.stop():boy.play())
  boy.addEventListener('clayplay',()=>{
    play.setAttribute('aria-pressed',String(boy.playing))
    play.querySelector('span').textContent=boy.playing?'停止播放':'播放一圈'
  })
  gameLink.addEventListener('pointerenter',e=>{
    if(!boy.playing && e.pointerType==='mouse')boy.react('heart',Infinity)
  })
  gameLink.addEventListener('pointerleave',e=>{
    if(!boy.playing && e.pointerType==='mouse') boy.react('laugh',460)
  })
  function showPhoto(n){
    index=(n+albumIds.length)%albumIds.length
    const id=albumIds[index]
    const {label,src}=boy.info(id)
    photo.src=src
    photo.alt='Daniel · '+label
    get('figcaption strong').textContent=label
    get('.count').textContent=String(index+1).padStart(2,'0')+' / '+albumIds.length
    const save=get('figcaption a')
    save.href=src
    save.download='Daniel-'+id+'.webp'
  }
  showPhoto(0)
  // A whole strip either side prevents a blank margin during the opposing scrolls.
  for(const [row,ids] of visibleTiles.entries()){
    const reel=reels[row]
    for(let copy=-1;copy<=1;copy++){
      for(const id of ids){
        const {src,label}=boy.info(id)
        const tile=document.createElement('button')
        tile.className='pose'
        tile.type='button'
        tile.dataset.id=id
        tile.setAttribute('aria-label','查看'+label)
        tile.setAttribute('aria-haspopup','dialog')
        const im=new Image()
        im.loading='eager'
        im.decoding='async'
        im.src=src
        im.alt=''
        im.draggable=false
        tile.append(im)
        reel.append(tile)
      }
    }
    reel.addEventListener('click',e=>{
      const tile=e.target.closest('.pose')
      if(!tile) return
      showPhoto(albumIds.indexOf(tile.dataset.id))
      boy.inert=true
      boy.stop()
      album.showModal()
    })
  }
  album.addEventListener('close',()=>{
    boy.inert=false
    boy.reset()
  })
  get('.close').addEventListener('click',()=>album.close())
  get('.prev').addEventListener('click',()=>showPhoto(index-1))
  get('.next').addEventListener('click',()=>showPhoto(index+1))
  album.addEventListener('click',e=>{ if(e.target===album) album.close() })
  let startX
  photo.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return
    startX=e.clientX
    photo.setPointerCapture(e.pointerId)
  })
  photo.addEventListener('pointerup',e=>{
    if(startX!=null && Math.abs(e.clientX-startX)>38)showPhoto(index+arrow(startX-e.clientX))
    startX=null
  })
  photo.addEventListener('pointercancel',()=>{startX=null})
  window.addEventListener('keydown',e=>{
    if(album.open){
      if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
        e.preventDefault()
        showPhoto(index+(e.key==='ArrowLeft'?-1:1))
      }
    }else if(e.key==='Escape')boy.stop()
  })
  const story=get('.story')
  const original=story.textContent
  story.setAttribute('aria-label',original)
  const letters=[...original].map(c=>{
    const span=document.createElement('span')
    span.textContent=c
    span.setAttribute('aria-hidden','true')
    return span
  })
  story.replaceChildren(...letters)
  let scheduled=0, previous=-1
  function onScroll(){
    scheduled=0
    const box=moods.getBoundingClientRect()
    if(box.top<innerHeight+120 && box.bottom>-120){
      const drift=reduced.matches?0:(innerHeight-box.top)*.31
      reels.forEach((reel,row)=>{
        const offset=(row?-1:1)*(drift-180)
        const stride=reel.children[1].offsetLeft-reel.children[0].offsetLeft
        const cycle=stride*visibleTiles[row].length
        const left=-cycle+offset+(row?-.6*stride:0)
        reel.style.transform='translate3d('+left+'px,0,0)'
        for(const [i,button] of [...reel.children].entries()){
          const x=left+i*stride
          const visible=x>=-2 && x+stride<=innerWidth+6
          button.tabIndex=visible?0:-1
        }
      })
    }
    const rect=story.getBoundingClientRect()
    const progress=reduced.matches?1:clamp((innerHeight*.86-rect.top)/(innerHeight*.36+rect.height*.26))
    if(progress!==previous){
      previous=progress
      letters.forEach((letter,i)=>{
        letter.style.opacity=.24+.76*clamp((progress*1.23-i/letters.length)/.23)
      })
    }
  }
  function schedule(){ if(!scheduled) scheduled=requestAnimationFrame(onScroll) }
  window.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('resize',schedule)
  reduced.addEventListener('change',schedule)
  document.fonts.ready.then(schedule)
  onScroll()

  // No extra history entries while moving around a one-page portfolio.
  for(const link of document.querySelectorAll('a[href^="#"]')){
    link.addEventListener('click',event=>{
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      const target=get(link.hash)
      if(!target) return
      boy.stop()
      target.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'})
      if(event.detail===0){
        const focus=target===projects?get('#cards a[href]'):target.querySelector('input,a,button,[tabindex="0"]')
        focus?.focus({preventScroll:true})
      } else link.blur()
    })
  }
  // Some WebKit history traversals reconstruct the document instead of keeping
  // its scroll position. Only a game departure needs this explicit return hint.
  get('#cards').addEventListener('click',e=>{
    if(e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !e.target.closest('a[href]'))return
    try{history.replaceState({...history.state,returnToGames:true},'')}catch{}
  })
  window.addEventListener('pageshow',()=>{
    if(history.state?.returnToGames){
      projects.scrollIntoView({behavior:'instant'})
      // WebKit can restore the old scroll position or initial #music anchor
      // after pageshow. Recheck only on an actual return from a game.
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(Math.abs(projects.getBoundingClientRect().top)>2)projects.scrollIntoView({behavior:'instant'})
      }))
      try{history.replaceState({...history.state,returnToGames:false},'')}catch{}
    }
    schedule()
  })
})()
