// These layers share the star field's clock, canvas and motion preference.
function createSkyEffects(ctx,lights,glint,reduce) {
  const aurora=document.createElement('canvas')
  const pen=aurora.getContext('2d')
  const tau=2*Math.PI
  const motes=[]
  let w=0,h=0,small=false,refresh=-1,lastPoint=null
  let charts=[]
  const pointer={x:-1e4,y:-1e4}
  // The bottom of each light curtain is brighter and sharper than its crown.
  const ray=stops=>{
    const strip=document.createElement('canvas')
    strip.width=1
    strip.height=180
    const brush=strip.getContext('2d')
    const g=brush.createLinearGradient(0,0,0,strip.height)
    for(const [offset,color] of stops)g.addColorStop(offset,color)
    brush.fillStyle=g
    brush.fillRect(0,0,1,strip.height)
    return strip
  }
  const ice=ray([[0,'#445aeb00'],[.39,'#4977ed28'],[.67,'#4597fc65'],
    [.81,'#4accffc7'],[.84,'#71e7ffd4'],[.88,'#356ac780'],[1,'#17257900']])
  const iris=ray([[0,'#592bbe00'],[.45,'#5a40dc26'],[.65,'#7044e161'],
    [.79,'#975affae'],[.84,'#aa84ffcc'],[.90,'#47319756'],[1,'#6132b000']])

  function curtains(t) {
    // Draw into a small texture at 24 Hz. Interpolating the enlarged texture
    // softens the folds without blurring the stars, labels or portrait.
    const width=aurora.width,height=aurora.height
    pen.clearRect(0,0,width,height)
    pen.globalCompositeOperation='lighter'
    const flow=t*.36
    for(let i=0;i<width;i++){
      const u=i/width
      const x=u*8.8
      const swell=Math.sin(x-flow+.32*Math.sin(2*x+flow*.7))
      const fold=Math.cos(2.38*x+flow*1.45)
      const ripple=Math.sin(4.1*x-flow*1.9)
      const row=.65-.19*u+.085*swell+.035*fold+.009*ripple
      const sides=.18+.82*Math.min(1,Math.abs(u-.5)*3.8)
      const shimmer=.88+.08*Math.sin(13*x-flow*3)+.04*Math.sin(37*x+flow*4)
      const glow=sides*shimmer*(small?.76:1)
      const beam=height*(.43+.08*swell+.025*Math.sin(3*x-flow))
      pen.globalAlpha=glow*(.29+.13*Math.sin(x*.8-flow))
      pen.drawImage(ice,i,row*height-.84*beam,1,beam)
      const crest=row+.075*Math.sin(1.43*x+flow)+.016*fold
      pen.globalAlpha=glow*(.30+.12*Math.cos(x+flow*1.3))
      pen.drawImage(iris,i,crest*height-.62*beam,1,.74*beam)
    }
  }

  // The Big Dipper and Cassiopeia occupy the free space either side of the boy.
  function resize(width,height) {
    w=width
    h=height
    small=w<h
    aurora.width=Math.round(Math.min(520,Math.max(200,w*.42)))
    aurora.height=Math.round(Math.min(400,Math.max(155,h*.36)))
    refresh=-1
    const span=Math.min(w*(small?.227:.184),h*.34)
    charts=[
      {x:w*(small?.036:.063),y:h*(small?.354:.385),span,delay:0,
       points:[[0,.14],[.155,.07],[.302,.123],[.49,.27],[.82,.19],[.808,.45],[.556,.51],[.49,.27]]},
      {x:w*(small?.764:.767),y:h*(small?.793:.664),span:span*.9,delay:3.7,
       points:[[0,.33],[.15,.52],[.397,.138],[.605,.256],[.88,0]]}
    ]
    clear()
  }
  function constellations(t,cursor) {
    ctx.save()
    ctx.lineCap='round'
    const unit=small?.73:Math.min(1.3,Math.max(.75,w/1330))
    for(const {x,y,span,points,delay} of charts){
      const phase=t+delay
      const ox=x+Math.sin(phase*.39)*span*.037+cursor.x*.76
      const oy=y+Math.cos(phase*.5)*span*.065+cursor.y*.76
      const distance=Math.hypot(pointer.x-ox-span*.42,pointer.y-oy-span*.26)
      const near=Math.max(0,1-distance/span)
      const length=points.length-1
      const step=(phase%8)/8*(length+4)-.65
      const light=.5+.5*Math.cos((step-.5*length)/(length+4)*tau)
      const px=i=>ox+points[i][0]*span,py=i=>oy+points[i][1]*span
      ctx.strokeStyle=delay?'#c4acff':'#a2dfff'
      for(let i=1;i<=length;i++){
        ctx.lineWidth=unit*.94
        ctx.globalAlpha=.11+light*.19+near*.27
        ctx.beginPath()
        ctx.moveTo(px(i-1),py(i-1))
        ctx.lineTo(px(i),py(i))
        ctx.stroke()
      }
      if(step>0 && step<length){
        const i=Math.floor(step),f=step-i
        const sx=px(i)+(px(i+1)-px(i))*f,sy=py(i)+(py(i+1)-py(i))*f
        const flare=Math.sin(Math.PI*f)
        ctx.globalAlpha=flare*.85
        ctx.drawImage(lights[1],sx-8,sy-8,16,16)
        ctx.drawImage(lights[0],sx-4,sy-4,8,8)
      }
      // The last point of the Dipper is shared by its bowl and handle.
      for(let i=0;i<points.length-(delay?0:1);i++){
        const flash=Math.max(0,1-Math.abs(step-i)*1.65)
        const size=unit*(3.1+(i%3===0?2.8:0)+flash*7+near*2.8)
        glint(px(i),py(i),size,Math.min(1,.52+.24*light+flash*.45+near*.23))
      }
    }
    ctx.restore()
  }

  function clear(){
    lastPoint=null
    pointer.x=pointer.y=-1e4
    motes.length=0
  }
  function particle(x,y,burst) {
    const angle=Math.random()*tau
    const speed=burst?60+Math.random()*156:12+Math.random()*46
    const size=(burst?4:2)+Math.random()*(burst?5:3.8)
    motes.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
      age:0,life:burst?.63+Math.random()*.46:.30+Math.random()*.43,size,
      star:Math.random()<(burst?.42:.19)})
    if(motes.length>(small?48:84))motes.shift()
  }
  function scatter(e) {
    if(reduce.matches || document.hidden || !e.isPrimary)return
    const x=e.clientX,y=e.clientY
    pointer.x=x
    pointer.y=y
    if(e.type==='pointerdown' && e.button===0){
      for(let i=0;i<(small?14:21);i++)particle(x,y,true)
    }else if(lastPoint && e.timeStamp-lastPoint.time<130){
      const dx=x-lastPoint.x,dy=y-lastPoint.y
      const d=Math.hypot(dx,dy)
      if(d<9)return
      const n=Math.min(9,Math.ceil(d/15))
      for(let i=0;i<n;i++){
        const f=(i+Math.random())/n
        particle(x-dx*f,y-dy*f,false)
      }
    }
    lastPoint={x,y,time:e.timeStamp}
  }
  function trail(dt) {
    for(let i=motes.length-1;i>=0;i--){
      const p=motes[i]
      p.age+=dt
      if(p.age>=p.life){motes.splice(i,1);continue}
      const f=p.age/p.life
      const d=(1-Math.exp(-3*p.age))/3
      const x=p.x+p.vx*d,y=p.y+p.vy*d+44*p.age*p.age
      const r=p.size*(1-.68*f)
      const alpha=(1-f*f)*.95
      if(p.star) glint(x,y,r,alpha)
      else{
        ctx.globalAlpha=alpha
        ctx.drawImage(lights[0],x-r,y-r,r*2,r*2)
      }
    }
  }
  window.addEventListener('pointermove',scatter,{passive:true})
  window.addEventListener('pointerdown',scatter,{passive:true})
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget){lastPoint=null;pointer.x=-1e4}})
  window.addEventListener('pointercancel',clear)
  return {resize,clear,draw(t,dt,cursor){
    if(t>=refresh){
      curtains(t)
      refresh=t+1/24
    }
    ctx.globalAlpha=1
    ctx.drawImage(aurora,-14+cursor.x*.55,-10+cursor.y*.48,w+28,h+20)
    constellations(t,cursor)
    trail(dt)
  }}
}
