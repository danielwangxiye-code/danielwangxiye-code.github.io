(() => {
  const shelf = document.querySelector('#shelf')
  const stack = document.querySelector('#cards')
  const pages = document.querySelector('#pages')
  const status = document.querySelector('#selected-game')
  const count = sites.length
  if (!count) return
  const loop = count > 2
  const mod = n => ((n % count) + count) % count
  const bound = n => loop ? n : Math.max(0, Math.min(n, count-1))
  const distance = (i,p) => loop ? mod(i-p+count/2)-count/2 : i-p
  const saved = sites.findIndex(s => s.id === history.state?.site)
  let selected = Math.max(0,saved), position = selected, goal = selected
  let animation = 0, gesture = null, blockTap = false
  let writtenAt = -Infinity, pendingState = 0

  // Reduced-motion key repeats can finish several turns in one frame.
  // Keep the visual update synchronous and coalesce only history writes.
  function remember(immediate = false) {
    if (pendingState) clearTimeout(pendingState)
    pendingState = 0
    if (history.state?.site === sites[selected].id) return
    const delay = 145 - (performance.now() - writtenAt)
    if (!immediate && delay > 0) {
      pendingState = setTimeout(() => remember(true), delay)
      return
    }
    try {
      history.replaceState({...history.state, site:sites[selected].id},'')
      writtenAt = performance.now()
    } catch {}
  }

  const cards = sites.map((site,i) => {
    const card = document.createElement('a')
    card.className = 'card'
    card.draggable = false
    card.style.setProperty('--color',site.color)
    const image = new Image()
    image.alt = ''
    image.draggable = false
    image.src = site.cover
    const cover = document.createElement('span')
    cover.className = 'cover'
    cover.append(image)
    const title = document.createElement('span')
    title.className = 'label'
    title.textContent = site.name
    const length = [...site.name].length
    const typeSize = Math.min(12.8, 55/length)
    title.style.setProperty('--size', typeSize+'cqw')
    card.append(cover,title)
    stack.append(card)
    card.addEventListener('click',e => {
      if (gesture || animation || (e.detail && blockTap)) {
        e.preventDefault()
        return
      }
      if (i !== selected) {
        e.preventDefault()
        go(position+distance(i,position))
      } else {
        // Flush before entering the game, even on an immediate second tap.
        remember(true)
      }
    })
    const page = document.createElement('button')
    page.setAttribute('aria-label','选择'+site.name)
    page.style.setProperty('--color',site.color)
    page.addEventListener('click', () => {
      if (!gesture) go(goal+distance(i,goal))
    })
    pages.append(page)
    // Relative width after tracking, perspective and foreshortening.
    return {card,page, sideWidth: typeSize * length * 1.23 * .75 / 100}
  })
  pages.hidden = count < 2

  // Side titles stay inside the part of the page visible beyond the front cover.
  let spacing, labelSpace
  function measure() {
    const peek = Math.min(.46, Math.max(0,(innerWidth/stack.getBoundingClientRect().width-1)/2))
    spacing = Math.min(.705, .50+peek/2)
    labelSpace = Math.min(.35, peek-.055)
    render()
  }
  measure()
  window.addEventListener('resize',measure)
  new ResizeObserver(measure).observe(stack)

  function render() {
    cards.forEach(({card,sideWidth},i) => {
      const delta = distance(i,position)
      const d = Math.abs(delta)
      // Open a temporary gap before swapping depth, so neither face cuts through the other.
      const x = Math.sign(delta) * (spacing*d + .235*Math.sin(Math.PI*Math.min(1,d)))
      const fade = Math.max(0, Math.min(1,(1.49-d)/.49))
      card.hidden = !fade
      if (!fade) return
      const labelScale = Math.min(1, labelSpace/sideWidth)
      card.style.setProperty('--side-scale', 1+(labelScale-1)*Math.min(1,d))
      card.style.transform = d===0 ? 'none' : 'translateX('+x*100+'%) perspective(1250px) rotateY('+
        delta*32+'deg) scale('+(1-.168*d)+')'
      card.style.zIndex = Math.round(1000-500*d)
      card.style.opacity = fade
      card.style.setProperty('--dim', Math.min(.55,d*.32))
    })
  }

  function settle() {
    cancelAnimationFrame(animation)
    animation = 0
    const moveFocus = stack.contains(document.activeElement) && document.activeElement.matches(':focus-visible')
    selected = position = goal = mod(Math.round(goal))
    render()
    cards.forEach(({card,page},i) => {
      const active = i === selected
      if (active) {
        card.href = sites[i].url
        card.removeAttribute('role')
        page.setAttribute('aria-current','true')
      } else {
        card.removeAttribute('href')
        card.setAttribute('role','button')
        page.removeAttribute('aria-current')
      }
      card.tabIndex = active ? 0 : -1
      card.setAttribute('aria-label',(active?'打开':'选择')+sites[i].name)
    })
    if (moveFocus) cards[selected].card.focus({preventScroll:true})
    status.textContent = sites[selected].name + '，第' + (selected+1) + '项，共' + count + '项'
    // A history-entry key survives Back without adding a page for each selection.
    remember()
  }

  function go(target) {
    const start = position
    goal = bound(Math.round(target))
    const change = goal-start
    cancelAnimationFrame(animation)
    if (sky.reduce.matches || Math.abs(change)<.001) return settle()
    sky.push(-change*310)
    const duration = 550*Math.max(.42, Math.min(1, Math.sqrt(Math.abs(change))))
    const begin = performance.now()
    function step(now) {
      const t = Math.max(0,Math.min(1,(now-begin)/duration))
      if (t===1) return settle()
      position = start+change*t*t*(3-2*t)
      render()
      animation = requestAnimationFrame(step)
    }
    animation = requestAnimationFrame(step)
  }

  shelf.addEventListener('pointerdown',e => {
    if (!e.isPrimary || e.button!==0 || gesture) return
    blockTap = !!animation
    gesture = {id:e.pointerId, x:e.clientX, y:e.clientY, dragged:false, vertical:false,
      base:goal, width:stack.offsetWidth*.8}
  })
  window.addEventListener('pointermove',e => {
    const g = gesture
    if (!g || g.id !== e.pointerId || g.vertical) return
    const dx = e.clientX-g.x, dy = e.clientY-g.y
    if (!g.dragged) {
      if (Math.hypot(dx,dy)<7) return
      blockTap = true
      if (Math.abs(dx)<Math.abs(dy)) { g.vertical=true; return }
      g.dragged = true
      g.start = position
      g.base = Math.round(position)
      cancelAnimationFrame(animation)
      animation = 0
      shelf.classList.add('dragging')
      if (shelf.hasPointerCapture(e.pointerId) === false && e.isTrusted) shelf.setPointerCapture(e.pointerId)
    }
    const previous = position
    position = bound(Math.min(g.base+1, Math.max(g.base-1, g.start-dx/g.width)))
    sky.push((previous-position)*4500)
    render()
  })
  function release(e,cancel=false) {
    const g = gesture
    if (!g || (e && e.pointerId!==g.id)) return
    gesture = null
    shelf.classList.remove('dragging')
    if (cancel || (e && Math.hypot(e.clientX-g.x,e.clientY-g.y)>7)) blockTap = true
    if (!g.dragged) return
    const dx = cancel ? 0 : g.x-e.clientX
    const direction = Math.abs(dx)>g.width*.22 ? Math.sign(dx) : 0
    go(g.base+direction)
  }
  window.addEventListener('pointerup',e=>release(e))
  window.addEventListener('pointercancel',e=>release(e,true))
  shelf.addEventListener('lostpointercapture',e=>{ if(e.target===shelf) release(e,true) })
  window.addEventListener('blur',()=>release(null,true))
  window.addEventListener('keydown',e => {
    if (e.altKey || e.ctrlKey || e.metaKey || gesture || e.defaultPrevented || document.querySelector('dialog[open]')) return
    const rect = shelf.getBoundingClientRect()
    if (rect.top > innerHeight*.54 || rect.bottom < innerHeight*.54) return
    if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault()
      if (e.repeat && animation) return
      go(goal+(e.key==='ArrowLeft'?-1:1))
    } else if (e.key==='Enter' && !animation && [document.body,shelf].includes(document.activeElement)) {
      cards[selected].card.click()
    }
  })
  sky.reduce.addEventListener('change',()=>{ if (animation) settle() })
  document.addEventListener('visibilitychange',()=> {
    if (document.hidden) { release(null,true); if (animation) settle() }
  })
  window.addEventListener('pageshow',()=>{ blockTap=false })
  settle()
})()
