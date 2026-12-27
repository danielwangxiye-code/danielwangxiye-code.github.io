// Load single-player games on demand so Daniel FM can keep playing underneath.
;(() => {
  const portable = null
  const games = new Map([
    ['#wolf-files', {id:'wolf-files', name:'狼人推理档案', frame:'danielFiles', exit:'daniel:close-wolf-files'}],
    ['#stellar-survivor', {id:'stellar-survivor', name:'星际幸存者', frame:'danielArcade', exit:'daniel:close-stellar'}]
  ])
  const shelf = document.querySelector('#projects')
  const stack = document.querySelector('#cards')
  const dialog = document.createElement('dialog')
  dialog.className = 'solo-room'
  document.body.append(dialog)
  let frame = null, active = null
  function openGame(game){
    if(active===game)return
    if(active)closeGame()
    active=game
    const selector=document.querySelector('#pages [aria-label="选择'+game.name+'"]')
    if(selector&&!selector.hasAttribute('aria-current'))selector.click()
    shelf.scrollIntoView({behavior:'instant',block:'start'})
    dialog.setAttribute('aria-label',game.name)
    frame=document.createElement('iframe')
    frame.name=game.frame
    frame.title=game.name
    frame.allowFullscreen=true
    // Key events inside an iframe do not reach the parent dialog.
    frame.addEventListener('load',event=>{
      const doc=event.currentTarget.contentDocument
      doc?.addEventListener('keydown',key=>{
        if(key.key!=='Escape'||key.repeat||key.defaultPrevented||doc.querySelector('dialog[open]'))return
        const back=doc.querySelector('[data-do="parent"],[data-op="parent"]')
        if(back&&back.getClientRects().length){key.preventDefault();back.click()}
      })
    })
    if(portable)frame.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(portable[game.id]),ch=>ch.charCodeAt(0)))
    else frame.src=game.id+'.html'
    dialog.replaceChildren(frame)
    dialog.showModal()
    frame.focus({preventScroll:true})
  }
  function closeGame(){
    if(!frame)return
    // Flush the current simulation synchronously before removing the document.
    const doc=frame.contentDocument
    if(doc)doc.dispatchEvent(new Event('daniel:save-flight'))
    dialog.close()
    frame.remove()
    frame=null
    active=null
    shelf.scrollIntoView({behavior:'instant',block:'start'})
    stack.querySelector('a[href]')?.focus({preventScroll:true})
    // A history traversal may restore a partial scroll position after popstate.
    requestAnimationFrame(()=>{
      if(!dialog.open&&Math.abs(shelf.getBoundingClientRect().top)>2)
        shelf.scrollIntoView({behavior:'instant',block:'start'})
    })
  }
  function leave(){
    if(history.state?.solo)history.back()
    else {
      if(games.has(location.hash))history.replaceState(history.state,'','#projects')
      closeGame()
    }
  }
  stack.addEventListener('click',e=>{
    const card=e.target.closest('a[href]')
    const link=card?.getAttribute('href')
    if(!games.has(link)||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    e.preventDefault()
    try{history.pushState({...history.state,solo:true},'',link)}catch{}
    openGame(games.get(link))
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();leave()})
  window.addEventListener('message',e=>{
    if(frame&&e.source===frame.contentWindow&&e.data===active.exit)leave()
  })
  const sync=()=>{if(games.has(location.hash))openGame(games.get(location.hash));else closeGame()}
  window.addEventListener('popstate',sync)
  window.addEventListener('hashchange',sync)
  if(games.has(location.hash))requestAnimationFrame(sync)
})()
