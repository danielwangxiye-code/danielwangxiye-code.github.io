const sky = (() => {
  const canvas = document.getElementById('stardust')
  const ctx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let w, h, dust, last = 0, frame, time = 0, breeze = 0
  const cursor = {x: 0, y: 0, tx: 0, ty: 0}

  // Pre-render two small light sources to keep animated frames inexpensive.
  function glow(color) {
    const image = document.createElement('canvas')
    image.width = image.height = 64
    const pen = image.getContext('2d')
    const halo = pen.createRadialGradient(32,32,0,32,32,32)
    for (const [t,a] of [[0,1],[.075,1],[.13,.54],[.3,.2],[1,0]]) {
      halo.addColorStop(t, 'rgba(' + color + ',' + a + ')')
    }
    pen.fillStyle = halo
    pen.fillRect(0,0,64,64)
    return image
  }
  const lights = [glow('175,213,255'), glow('233,248,255')]
  const effects = createSkyEffects(ctx,lights,glint,reduce)
  const blue = glow('73,144,255')
  const random = (lo,hi) => lo + Math.random()*(hi-lo)
  let twinkles, nextFlight, routes, flight = 0
  const meteors = []

  // A narrow four-point glint echoes the stars at the end of the signature.
  function glint(x,y,size,intensity) {
    ctx.globalAlpha = intensity
    ctx.drawImage(blue,x-size*2,y-size*2,size*4,size*4)
    ctx.drawImage(lights[1],x-size,y-size,size*2,size*2)
    ctx.fillStyle = '#d7f4ff'
    ctx.beginPath()
    ctx.moveTo(x,y-size)
    for (const sign of [1,-1]) {
      ctx.quadraticCurveTo(x+sign*.07*size,y-sign*.08*size,x+sign*.76*size,y)
      ctx.quadraticCurveTo(x+sign*.07*size,y+sign*.08*size,x,y+sign*size)
    }
    ctx.fill()
  }

  // Paths run down and to the left. A separate lower lane stays visible on
  // portrait screens, where the covers occupy most of the middle of the sky.
  function launch() {
    const [sx,sy,ex,ey] = routes[flight++ % routes.length]
    const dx = (ex-sx)*w
    const dy = (ey-sy)*random(.89,1.09)*h
    const distance = Math.hypot(dx,dy)
    const angle = Math.atan2(dy,dx)
    const duration = random(1.25,1.75)
    const y = sy*h+random(0,Math.min(w,h)*.025)
    const size = Math.min(1.25, Math.max(.7, Math.min(w,h)/780))
    const pair = flight === 1 || Math.random() < .47
    for (let i=0;i<(pair?2:1);i++) {
      const length = Math.min(320, distance*random(.36,.51))*(i ? .65 : 1)
      const trail = ctx.createLinearGradient(-length,0,0,0)
      trail.addColorStop(0,'rgba(64,115,255,0)')
      trail.addColorStop(.45,'rgba(82,159,255,.33)')
      trail.addColorStop(.86,'rgba(164,225,255,.84)')
      trail.addColorStop(1,'#ffffff')
      meteors.push({
        start:time+i*.24, duration:duration*(i ? 1.1 : 1),
        x:sx*w, y:y+i*size*(w<h ? 24 : 46), dx, dy, angle, length, trail,
        size:size*(i ? .52 : 1), intensity:i ? .63 : 1,
        sparks:Array.from({length:i ? 7 : 16},()=>({
          delay:random(.03,.42), drift:random(-1,1), phase:random(0,6.28)
        }))
      })
    }
    nextFlight = time + random(2.15,3.35)
  }

  function drawFlights() {
    if (time >= nextFlight) launch()
    for (let i=meteors.length-1;i>=0;i--) {
      const m = meteors[i]
      const t = (time-m.start)/m.duration
      if (t<0) continue
      if (t>=1) { meteors.splice(i,1); continue }
      const alpha = m.intensity*Math.min(1,t*5,(1-t)*3.3)
      const x = m.x+m.dx*t, y = m.y+m.dy*t
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(m.angle)
      // Grow the tapered tail from the point of origin instead of drawing a
      // full streak on the very first frame.
      ctx.scale(Math.min(1,t*3.4),m.size)
      ctx.fillStyle = m.trail
      for (const width of [6,2.6,.9]) {
        ctx.globalAlpha = alpha*(width>3 ? .075 : width>1 ? .24 : 1)
        ctx.beginPath()
        ctx.moveTo(-m.length,0)
        ctx.lineTo(0,-width)
        ctx.lineTo(0,width)
        ctx.fill()
      }
      ctx.restore()
      for (const s of m.sparks) {
        // Sparks lag the head and spread out as the trail cools.
        const age = (t+s.delay)%.42
        if (age>t) continue
        const r = m.size*(1-age/.42)*4.5
        ctx.globalAlpha = alpha*(1-age/.42)*(.64+.33*Math.sin(time*13+s.phase))
        ctx.drawImage(lights[0],x-m.dx*age-r,y-m.dy*age+s.drift*(3+age*30)-r,2*r,2*r)
      }
      glint(x,y,m.size*(10+2*Math.sin(t*16)),alpha)
    }
  }

  function resize() {
    const scale = Math.min(1.6, window.devicePixelRatio || 1)
    w = innerWidth
    h = innerHeight
    canvas.width = w * scale
    canvas.height = h * scale
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    ctx.setTransform(scale,0,0,scale,0,0)
    effects.resize(w,h)
    meteors.length = 0
    nextFlight = time + .28
    flight = 0
    const inGallery=document.getElementById('projects').getBoundingClientRect().top < innerHeight*.5
    const title = document.querySelector(inGallery?'#projects-title':'#welcome').getBoundingClientRect()
    const top = document.querySelector(inGallery?'#cards':'#boy').getBoundingClientRect().top
    const gap = top-title.bottom
    // For a tall phone use the strip below the lettering. On a compact
    // display the same flight fits best in the upper left corner.
    const opening = gap > 60 && title.bottom > 0 && top < h
      ? [.55,(title.bottom+5)/h,-.05,(top+gap*.10)/h]
      : [.24,.004,-.035,.185]
    routes = w/h < .95
      ? [opening, [1.08,.025,.82,.285], [.69,.89,.03,1.009]]
      : [[.39,.255,-.05,.56], [1.06,.03,.64,.32], [.35,.57,-.035,.91]]
    twinkles = Array.from({length:w<600 ? 10 : 18},(_,i)=>({
      x:(i%2 ? random(.04,.29) : random(.71,.96))*w,
      y:random(.04,.96)*h, size:random(5,13),
      speed:random(.8,1.65), phase:random(0,6.28)
    }))
    const density = Math.max(.4, Math.min(1.8, w*h / 1100000))
    dust = [205, 89, 35].flatMap((count,layer) =>
      Array.from({length: Math.round(count*density)}, () => ({
        x: Math.random()*(w+80), y: Math.random()*(h+80),
        phase: Math.random()*6.28, depth: .35+layer*.51,
        radius: (2.5+layer*3+Math.random()*4) * Math.min(1,w/680+.36),
        light: lights[Math.random()>.44 ? 1 : 0]
      })))
    draw(0)
  }

  function draw(dt) {
    time += dt
    breeze *= Math.exp(-5*dt)
    for (const key of ['x','y']) cursor[key] += (cursor['t'+key]-cursor[key])*(1-Math.exp(-5*dt))
    ctx.clearRect(0,0,w,h)
    ctx.globalCompositeOperation = 'lighter'
    if (!reduce.matches) effects.draw(time,dt,cursor)
    for (const star of dust) {
      const {phase,depth,radius} = star
      star.x = (star.x+dt*(5+breeze+2*Math.sin(time+phase))*depth+w+80)%(w+80)
      star.y = (star.y-dt*(4+Math.cos(phase)*2)*depth+h+80)%(h+80)
      const x = star.x-40+cursor.x*depth, y = star.y-40+cursor.y*depth
      ctx.globalAlpha = .51+.35*Math.sin(phase+time*(.65+depth*.5))
      ctx.drawImage(star.light,x-radius,y-radius,radius*2,radius*2)
    }
    if (reduce.matches) return
    for (const star of twinkles) {
      const pulse = ((1+Math.sin(star.phase+star.speed*time))/2)**6
      if (pulse>.02) glint(star.x+cursor.x,star.y+cursor.y,star.size*(.28+.72*pulse),pulse*.78)
    }
    drawFlights()
  }
  function tick(now) {
    // A frame can see a changed preference before its media event arrives.
    // Stop the loop immediately, even when the browser coalesces that event.
    if (reduce.matches || document.hidden) return sync()
    if (now-last >= 15) {
      draw(Math.min(.06,(now-last)/1000))
      last = now
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    document.body.classList.toggle('paused', document.hidden)
    if (reduce.matches || document.hidden) {
      breeze = 0
      effects.clear()
      if (reduce.matches) {
        meteors.length = 0
        nextFlight = time + .28
        draw(0)
      }
      return
    }
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  window.addEventListener('resize',resize)
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduce.matches) return
    cursor.tx = (e.clientX/w-.5)*24
    cursor.ty = (e.clientY/h-.5)*18
  })
  document.addEventListener('visibilitychange',sync)
  reduce.addEventListener('change',sync)
  window.addEventListener('pageshow',sync)
  resize()
  sync()
  return {reduce, push: speed => { if (!reduce.matches) breeze = Math.max(-380, Math.min(380, speed)) }}
})()
