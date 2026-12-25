// One complete transparent clay pose at a time, shared by the hero and the album.
(() => {
  if (customElements.get('daniel-clay')) return
  const base=document.currentScript?.src || document.baseURI
  const layout=`
    :host { display:block; position:relative; aspect-ratio:1; user-select:none; -webkit-user-select:none; }
    .stage, .puppet, img, .burst { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
    .stage { isolation:isolate }
    .puppet { will-change:transform; filter:drop-shadow(0 8px 15px #00092345) }
    .floor { position:absolute; top:91.5%; left:21%; width:58%; height:9.5%; border-radius:100%;
      background:radial-gradient(ellipse, rgb(var(--clay-shadow, 69 138 255) / .44), transparent 69%); }
    .puppet::after { clip-path:var(--gear-front,none) }
    .puppet::before, .puppet::after { content:''; position:absolute; inset:-1.98% 5.5% 5.5%;
      background:var(--listening-gear, none) center / contain no-repeat;
      transform:var(--fit-gear, none); pointer-events:none }
    .burst { z-index:1; overflow:visible }
    .burst i { display:block; position:absolute; left:50%; top:44%; width:5%; aspect-ratio:1;
      background: url('art/clay-star.webp') center / contain no-repeat; }
    .burst i:nth-child(odd){ background-image:url('art/clay-honey.webp') }
    .burst i:nth-child(3n){ width:2%; border-radius:50%; background:radial-gradient(circle at 30% 24%,#fff5da,#ffb348 84%) }
    img { object-fit:contain; box-sizing:border-box; padding:5.5%; }
    .hit { position:absolute; inset:6% 13% 6%; pointer-events:auto; cursor:grab; touch-action:pan-y pinch-zoom;
       clip-path:polygon(32% 1%,68% 1%,89% 10%,97% 23%,97% 48%,91% 59%,73% 70%,88% 81%,86% 100%,14% 100%,12% 81%,27% 70%,9% 59%,3% 48%,3% 23%,11% 10%) }
    .hit:active {cursor:grabbing}
    [hidden] { display:none !important }
  `.replace(/url\('([^']+)'\)/g,(_,url)=>'url("'+new URL(url,base).href+'")')
  const poses={
    center:['正面微笑','art/clay-center.webp'],
    n:['抬头捧脸','art/clay-n.webp'],
    nne:['抱头惊叹','art/clay-nne.webp'],
    ne:['灵光一闪','art/clay-ne.webp'],
    ene:['给你点赞','art/clay-ene.webp'],
    e:['调皮吐舌','art/clay-e.webp'],
    ese:['嘘，保密','art/clay-ese.webp'],
    se:['捂嘴偷笑','art/clay-se.webp'],
    sse:['摘颗星星','art/clay-sse.webp'],
    s:['捏脸嘟嘴','art/clay-s.webp'],
    ssw:['快看下面','art/clay-ssw.webp'],
    sw:['托腮思考','art/clay-sw.webp'],
    wsw:['难以置信','art/clay-wsw.webp'],
    w:['鼓起腮帮','art/clay-w.webp'],
    wnw:['侧耳偷听','art/clay-wnw.webp'],
    nw:['抬手张望','art/clay-nw.webp'],
    nnw:['满心期待','art/clay-nnw.webp'],
    party:['眨眼比耶','art/clay-party.webp'],
    blink:['眯眼笑','art/clay-blink.webp'],
    half:['睡眼惺忪','art/clay-half.webp'],
    wink:['眨眨左眼','art/clay-wink.webp'],
    winkr:['眨眨右眼','art/clay-winkr.webp'],
    cross:['盯住鼻尖','art/clay-cross.webp'],
    kiss:['送个飞吻','art/clay-kiss.webp'],
    laugh:['开怀大笑','art/clay-laugh.webp'],
    heart:['两手比心','art/clay-heart.webp'],
    dizzy:['晕头转向','art/clay-dizzy.webp'],
    angry:['假装生气','art/clay-angry.webp'],
    bubble:['吹个泡泡','art/clay-bubble.webp'],
    ouch:['揉揉眼睛','art/clay-ouch.webp'],
    cry:['委屈巴巴','art/clay-cry.webp'],
    yawn:['打哈欠','art/clay-yawn.webp'],
    pink:['草莓粉','art/clay-pink.webp'],
    blue:['星空蓝','art/clay-blue.webp'],
    gold:['蜂蜜金','art/clay-gold.webp']
  }
  const directions=['e','ese','se','sse','s','ssw','sw','wsw','w','wnw','nw','nnw','n','nne','ne','ene']
  const tour=[...directions.slice(10),...directions.slice(0,10),'party']
  const byKey={ArrowLeft:'w',ArrowRight:'e',ArrowUp:'n',ArrowDown:'s',
    7:'nw',8:'n',9:'ne',4:'w',5:'center',6:'e',1:'sw',2:'s',3:'se'}
  const idle=[
    [['half',350],['yawn',1260],['blink',720],['half',176]],
    [['cross',424],['bubble',1500],['blink',130],['laugh',975]],
    [['w',650],['e',650],['nw',760],['party',1000]],
    [['sse',880],['heart',1100],['wink',790]]
  ]
  const hairs=['center','pink','blue','gold']
  const hover={eyeLeft:'wink',eyeRight:'winkr',nose:'cross',mouth:'kiss'}
  const tap={forehead:'angry',eyeLeft:'ouch',eyeRight:'ouch',mouth:'e',cheek:'w',chin:'laugh',shirt:'party'}
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const TAU=Math.PI*2
  const waitForIdle=()=>30000+Math.random()*15000
  function hitZone(u,v){
    if(v<.315) return 'hair'
    if(v<.411) return 'forehead'
    if(v<.51 && Math.abs(u-.5)<.215 && Math.abs(u-.5)>.038) return u<.5?'eyeLeft':'eyeRight'
    if(v>=.484 && v<.57 && Math.abs(u-.5)<.068) return 'nose'
    if(v>=.565 && v<.65 && Math.abs(u-.5)<.124) return 'mouth'
    if(v<.648) return 'cheek'
    return v<.712?'chin':'shirt'
  }
  class DanielClay extends HTMLElement {
    constructor(){
      super()
      const root=this.attachShadow({mode:'open'})
      root.innerHTML='<style>'+layout+'</style><div class="stage" aria-hidden="true"><div class="floor"></div><div class="puppet"></div><div class="burst"></div><div class="hit"></div></div>'
      this.puppet=root.querySelector('.puppet')
      this.floor=root.querySelector('.floor')
      this.burst=root.querySelector('.burst')
      this.hit=root.querySelector('.hit')
      this.images={}
      for(const [id,[,file]] of Object.entries(poses)){
        const img=new Image()
        img.alt=''
        img.draggable=false
        img.hidden=id!=='center'
        img.fetchPriority=id==='center'?'high':directions.includes(id)?'auto':'low'
        img.addEventListener('load',()=>this.request())
        img.src=new URL(file,base).href
        this.images[id]=img
        this.puppet.append(img)
      }
      this.frame=this.direction='center'
      this.tx=this.ty=this.x=this.y=this.vx=this.vy=0
      this.clock=this.chosenAt=this.zoneStart=this.hair=this.idleIndex=0
      this.idleAt=waitForIdle()
      this.blinkAt=3200
      this.pulls=[]
      this.tick=this.tick.bind(this)
    }
    get playing(){return this.sequence?.kind==='tour'}
    get ids(){return Object.keys(poses)}
    info(id){return {label:poses[id][0],src:this.images[id].src}}
    connectedCallback(){
      this.setAttribute('role','button')
      if(!this.hasAttribute('tabindex')) this.tabIndex=0
      this.describe()
      this.controller=new AbortController()
      const on=(target,event,cb,extra)=>target.addEventListener(event,cb,{signal:this.controller.signal,...extra})
      const isUI=e=>e.target.closest?.('button, a, input, select, textarea, [data-clay-ignore], dialog')
      const coords=e=>{
        const box=this.getBoundingClientRect()
        return [(e.clientX-box.left)/box.width-.5, (e.clientY-box.top)/box.height-.5]
      }
      const zoneAt=([x,y])=>hitZone(x/.89+.5,y/.89+.5)
      on(window,'pointermove',e=>{
        if(!e.isPrimary || this.offscreen || this.inert) return
        if(this.sequence?.kind==='idle') this.stop()
        this.active()
        if(this.playing) return
        if(this.drag){
          const d=this.drag
          if(e.pointerId!==d.id) return
          const dx=e.clientX-d.x,dy=e.clientY-d.y
          d.distance=Math.hypot(dx,dy)
          if(d.distance>8) d.moved=true
          if(d.moved){
            // A finger can steer from wherever it first landed. Vertical page
            // scrolling still belongs to the browser via touch-action: pan-y.
            if(e.pointerType==='touch'){
              this.look(1.8*dx/this.size,1.8*dy/this.size)
              return
            }
            const k=Math.min(1.9, d.distance/this.size*5)/(d.distance||1)
            this.tx=dx*k;this.ty=dy*k
            this.request()
          }
          return
        }
        if(isUI(e) && e.pointerType!=='mouse'){this.zone=null;return}
        const pos=coords(e)
        const zone=e.composedPath().includes(this.hit)?zoneAt(pos):null
        if(zone!==this.zone){this.zone=zone;this.zoneStart=this.clock}
        // Count actual direction reversals, not a single fast sweep across a large display.
        if(e.pointerType==='mouse' && this.prev && !reduced.matches){
          const dx=e.clientX-this.prev.x
          if(Math.abs(dx)>7 && e.timeStamp-this.prev.t<120){
            this.changes=(this.changes||[]).filter(t=>e.timeStamp-t<660)
            if(dx*this.prevDX<0) this.changes.push(e.timeStamp)
            this.prevDX=dx
            if(this.changes.length>=6){
              this.changes=[]
              this.react('dizzy',940)
            }
          }
        }
        this.prev={x:e.clientX,t:e.timeStamp}
        this.look(...pos)
      },{passive:true})
      on(window,'pointerdown',e=>{
        if(this.offscreen || !e.isPrimary || e.button!==0 || isUI(e) || this.inert) return
        this.active()
        this.stop()
        const pos=coords(e)
        if(e.composedPath().includes(this.hit)){
          this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0,touch:e.pointerType==='touch',zone:zoneAt(pos),since:e.timeStamp}
          if(e.isTrusted) this.hit.setPointerCapture(e.pointerId)
        }else this.look(...pos)
      })
      on(window,'pointerup',e=>{
        if(!e.isPrimary) return
        const d=this.drag
        if(d && e.pointerId===d.id){
          this.drag=null
          if(d.moved && e.pointerType==='touch'){
            this.recenter=setTimeout(()=>this.reset(),1100)
            return
          }
          this.aim('center')
          if(!d.moved && e.timeStamp-d.since<650) this.tap(d.zone)
          else if(d.moved){
            this.pulls=this.pulls.filter(t=>e.timeStamp-t<14000)
            this.pulls.push(e.timeStamp)
            const n=this.pulls.length
            this.react(n>=8?'cry':n>=5?'angry':d.distance>this.size*.16?'dizzy':'ouch',n>=5?1950:900)
          }
        }else if(e.pointerType!=='mouse' && !this.playing){
          this.recenter=setTimeout(()=>this.reset(),1100)
        }
      })
      on(this,'click',e=>{if(e.detail===0) this.tap('shirt')})
      on(window,'pointerout',e=>{if(!e.relatedTarget && e.pointerType==='mouse' && !this.drag) this.reset()})
      on(window,'pointercancel',()=>this.reset())
      on(this.hit,'lostpointercapture',()=>{if(this.drag) this.reset()})
      on(window,'blur',()=>this.reset())
      on(window,'scroll',()=>{
        if(this.offscreen || this.inert) return
        this.active()
        if(this.playing || this.sequence?.kind==='idle') this.stop()
        if(!reduced.matches){
          this.scrollUntil=this.clock+395
          this.request()
        }
      },{passive:true})
      on(this,'keydown',e=>{
        if(e.metaKey || e.ctrlKey || e.altKey) return
        if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)this.tap('shirt')}
        if(byKey[e.key]){
          e.preventDefault()
          this.stop()
          this.aim(byKey[e.key])
        }
        if(e.key==='Escape') this.stop()
      })
      on(reduced,'change',()=>{
        this.burst.replaceChildren()
        if(this.sequence?.kind==='idle') this.stop()
        this.request()
      })
      on(document,'visibilitychange',()=>{
        if(document.hidden) this.pause()
        else this.request()
      })
      this.observer=new IntersectionObserver(([entry])=>{
        this.offscreen=!entry.isIntersecting
        if(this.offscreen){this.stop();this.pause()}
        else this.request()
      })
      this.observer.observe(this)
      this.resizeObserver=new ResizeObserver(()=>{
        this.size=this.getBoundingClientRect().width
        this.request()
      })
      this.resizeObserver.observe(this)
      this.size=this.getBoundingClientRect().width
      this.request()
    }
    disconnectedCallback(){
      this.controller.abort()
      this.observer.disconnect()
      this.resizeObserver.disconnect()
      clearTimeout(this.recenter)
      this.pause()
    }
    describe(){
      this.dataset.pose=this.frame
      this.setAttribute('aria-label','Daniel 的黏土分身，'+poses[this.frame][0]+'。回车比耶，方向键或数字键换动作')
    }
    active(){
      clearTimeout(this.recenter)
      this.idleAt=this.clock+waitForIdle()
    }
    reset(){
      this.zone=this.drag=this.prev=null
      if(!this.playing) this.aim('center')
      this.active()
    }
    stop(){
      const playing=this.playing
      this.sequence=null
      this.effect=null
      this.scrollUntil=0
      if(playing) this.dispatchEvent(new Event('clayplay'))
      this.reset()
    }
    play(){
      this.stop()
      this.start('tour',tour.map(id=>[id,id==='party'?1100:760]))
      this.dispatchEvent(new Event('clayplay'))
    }
    start(kind,steps){
      this.sequence={kind,steps,index:-1,until:0}
      this.request()
    }
    react(id,duration=1120){
      this.active()
      this.effect=id?{id,until:this.clock+duration}:null
      this.request()
    }
    tap(zone){
      this.stop()
      if(zone==='nose'){
        this.start('sneeze',[['cross',470],['half',130],['ouch',310],['laugh',830]])
      }else if(zone==='hair'){
        this.hair=(this.hair+1)%hairs.length
        this.react(hairs[this.hair],820)
        this.sparks()
      }else{
        const pose=tap[zone]||'party'
        this.react(pose)
        if(pose==='party'||pose==='laugh')this.sparks()
      }
    }
    aim(id){
      const i=directions.indexOf(id)
      this.tx=i<0?0:Math.cos(i*TAU/16)
      this.ty=i<0?0:Math.sin(i*TAU/16)
      this.choose(id)
    }
    look(x,y){
      // Measure from a fixed center, never from the drifting picture. A calm zone
      // around the eyes prevents feedback loops when the pointer barely moves.
      const center=this.direction==='center'
      this.tx=Math.tanh(2.65*x)
      this.ty=Math.tanh(2.65*y)
      let id='center'
      if(Math.hypot(x,y)>(center ? .155 : .119)){
        // Only limit the spring's travel. The angle must stay true even at
        // the edges of a wide screen, where the travel has saturated.
        const sector=Math.atan2(y,x)*16/TAU
        const previous=directions.indexOf(this.direction)
        const gap=Math.abs((sector-previous+24)%16-8)
        id=previous>=0 && gap<.64?this.direction:directions[(Math.round(sector)+16)%16]
      }
      this.choose(id)
    }
    choose(id){
      if(id!==this.direction) this.chosenAt=this.clock
      this.direction=id
      this.request()
    }
    sparks(){
      if(reduced.matches) return
      this.burst.replaceChildren()
      for(let i=0;i<14;i++){
        const spark=document.createElement('i')
        const angle=(i+.3)*TAU/14
        const speed=.34+.14*Math.random()
        const dx=Math.cos(angle)*speed,dy=Math.sin(angle)*speed-.135
        this.burst.append(spark)
        const frames=Array.from({length:16},(_,k)=>{
          const t=k/15
          const x=this.size*(dx*t+.18*Math.cos(angle))
          const y=this.size*(dy*t+.17*t*t+.21*Math.sin(angle))
          return {transform:'translate(-50%,-50%) translate('+x+'px,'+y+'px) rotate('+((i%2?1:-1)*t*190)+'deg) scale('+Math.sin(Math.PI*t**.69)+')',opacity:Math.min(1,(1-t)*3)}
        })
        const animation=spark.animate(frames,{duration:620+Math.random()*310,easing:'ease-out',fill:'both'})
        animation.onfinish=()=>spark.remove()
      }
    }
    request(){
      if(!this.raf && !document.hidden && !this.offscreen && this.isConnected) this.raf=requestAnimationFrame(this.tick)
    }
    pause(){
      cancelAnimationFrame(this.raf)
      this.raf=0
      this.lastTime=0
      this.burst.replaceChildren()
    }
    poseAt(time){
      if(this.drag?.moved && !this.drag.touch) return this.drag.distance>this.size*.21?'ouch':'n'
      if(this.effect){
        if(this.effect.until>time) return this.effect.id
        this.effect=null
      }
      if(this.scrollUntil>time)return 's'
      if(!this.sequence && !this.drag && time>this.idleAt && !reduced.matches){
        this.start('idle',idle[this.idleIndex++%idle.length])
      }
      const act=this.sequence
      if(act){
        if(time>=act.until){
          const step=act.steps[++act.index]
          if(!step) this.stop()
          else{
            act.until=time+step[1]
            this.aim(step[0])
            if(step[0]==='party')this.sparks()
          }
        }
        return this.direction
      }
      if(this.zone && time-this.zoneStart>=80 && hover[this.zone]) return hover[this.zone]
      if(this.direction!=='center') return this.direction
      if(this.hair) return hairs[this.hair]
      if(!reduced.matches && time>=this.blinkAt){
        const phase=time-this.blinkAt
        if(phase<154) return phase<43 || phase>116?'half':'blink'
        this.blinkAt=time+2200+Math.random()*3400
      }
      return 'center'
    }
    tick(now){
      this.raf=0
      const dt=this.lastTime?Math.min(80,now-this.lastTime):16.7
      this.lastTime=now
      this.clock+=dt
      const time=this.clock
      const next=this.poseAt(time)
      const reducedMotion=reduced.matches
      const loaded=this.images[next].naturalWidth>0
      const waiting=!this.sequence && !this.effect && !reducedMotion && time-this.chosenAt<38
      if(next!==this.frame && loaded && !waiting){
        this.images[this.frame].hidden=true
        this.frame=next
        this.images[next].hidden=false
        if(!['half','blink'].includes(next) && !['half','blink'].includes(this.previous)) this.changedAt=time
        this.previous=next
        this.describe()
        this.dispatchEvent(new CustomEvent('claychange',{detail:{pose:next,label:poses[next][0]}}))
      }
      // Exact damped spring integration makes travel and release independent of frame rate.
      const spring=(position,speed,target)=>{
        if(reducedMotion) return [0,0]
        const w=.026,delta=position-target, v=speed+w*delta, decay=Math.exp(-w*dt)
        return [target+(delta+v*dt)*decay,(speed-w*v*dt)*decay]
      }
      ;[this.x,this.vx]=spring(this.x,this.vx,this.tx)
      ;[this.y,this.vy]=spring(this.y,this.vy,this.ty)
      const age=(time-(this.changedAt??-1000))*.001
      const jump=reducedMotion?0:Math.sin(Math.min(Math.PI,age*9))*Math.exp(-age*4)*(this.frame==='party'?6:1.5)
      const rise=reducedMotion?0:Math.sin(.0019*time)*.5+jump
      const x=this.x*4.65,y=this.y*(this.drag?.moved?4.25:1.86)-rise
      this.puppet.style.transform='translate3d('+x+'%,'+y+'%,0)'
      this.floor.style.transform='translateX('+x*1.35+'%) scale('+(1+y*.035)+')'
      this.floor.style.opacity=Math.max(.2,.84+y*.063)
      if(!reducedMotion || Number.isFinite(this.effect?.until) || this.sequence || this.scrollUntil>time ||
        (hover[this.zone] && time-this.zoneStart<100)) this.request()
      else this.lastTime=0
    }
  }
  customElements.define('daniel-clay',DanielClay)
})()

