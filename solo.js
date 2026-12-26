// 006 is loaded on demand so Daniel FM can keep playing underneath.
;(() => {
  const portable = null
  const link = '#wolf-files'
  const shelf = document.querySelector('#projects')
  const stack = document.querySelector('#cards')
  const selector = document.querySelector('#pages [aria-label="选择狼人推理档案"]')
  const dialog = document.createElement('dialog')
  dialog.className = 'solo-room'
  dialog.setAttribute('aria-label','狼人推理档案')
  document.body.append(dialog)
  let frame = null
  function openGame(){
    if(dialog.open)return
    if(!selector.hasAttribute('aria-current'))selector.click()
    shelf.scrollIntoView({behavior:'instant',block:'start'})
    frame=document.createElement('iframe')
    frame.name='danielFiles'
    frame.title='狼人推理档案'
    if(portable)frame.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(portable),ch=>ch.charCodeAt(0)))
    else frame.src='wolf-files.html'
    dialog.replaceChildren(frame)
    dialog.showModal()
    frame.focus({preventScroll:true})
  }
  function closeGame(){
    if(!frame)return
    dialog.close()
    frame.remove()
    frame=null
    shelf.scrollIntoView({behavior:'instant',block:'start'})
    stack.querySelector('a[href]')?.focus({preventScroll:true})
  }
  function leave(){
    if(history.state?.solo)history.back()
    else {
      if(location.hash===link)history.replaceState(history.state,'','#projects')
      closeGame()
    }
  }
  stack.addEventListener('click',e=>{
    const card=e.target.closest('a[href]')
    if(!card||card.getAttribute('href')!==link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    e.preventDefault()
    try{history.pushState({...history.state,solo:true},'',link)}catch{}
    openGame()
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();leave()})
  window.addEventListener('message',e=>{
    if(frame&&e.source===frame.contentWindow&&e.data==='daniel:close-wolf-files')leave()
  })
  const sync=()=>{if(location.hash===link)openGame();else closeGame()}
  window.addEventListener('popstate',sync)
  window.addEventListener('hashchange',sync)
  if(location.hash===link)requestAnimationFrame(sync)
})()
