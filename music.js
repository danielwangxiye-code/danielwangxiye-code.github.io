(() => {
  const $=id=>document.getElementById(id)
  const audio=$('audio'), seek=$('seek'), volume=$('volume'), queue=$('queue'), mini=$('mini')
  const fallback='url("art/moonlake.svg")'
  let songs=musicDemos, index=0, shuffle=false, history=[], line=-2
  let started=false, dismissed=false, inStudio=false, generation=0
  const current=()=>songs[index]
  const buttonState=(id,on)=>$(id).setAttribute('aria-pressed',String(on))
  const label=(el,text)=>{el.setAttribute('aria-label',text);el.title=text}
  const status=text=>{ $('music-status').textContent=text }
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
  const art=song=>song.cover?'url("'+song.cover+'")':fallback
  const tone=song=>song.cover?'none':['none','hue-rotate(146deg) saturate(1.3)','hue-rotate(50deg)'][song.demo??0]
  const fill=el=>el.style.setProperty('--fill',el.valueAsNumber/el.max*100+'%')
  document.querySelectorAll('#music [aria-label],#mini [aria-label]').forEach(el=>el.title=el.getAttribute('aria-label'))
  function centerLyric(animate=false){
    const list=$('verse-lines')
    const row=list.children[Math.max(0,line)]
    if(!row)return
    // Lines wrap differently with each screen width and script.
    const y=($('verses').clientHeight-row.offsetHeight)/2-row.offsetTop
    list.style.transitionDuration=animate?'':'0s'
    list.style.transform='translateY('+y+'px)'
  }
  const verseObserver=new ResizeObserver(()=>centerLyric())
  verseObserver.observe($('verses'))
  function timeline(){
    const time=audio.currentTime||0
    // WebKit can estimate the length of VBR Vorbis from the first packets.
    // The local index has the final sample count for these tracks.
    const total=(current().folder&&current().duration)||
      (Number.isFinite(audio.duration)?audio.duration:current().duration||0)
    seek.disabled=!total
    seek.max=total||1
    seek.value=time
    fill(seek)
    $('elapsed').textContent=clock(time)
    $('duration').textContent=clock(total)
    seek.setAttribute('aria-valuetext',clock(time)+' / '+clock(total))
    const lines=current().lines||[]
    const next=lines.findIndex(l=>l.time>time)
    const active=(next<0?lines.length:next)-1
    if(active===line)return
    const container=$('verse-lines')
    container.children[line]?.classList.remove('current')
    container.children[active]?.classList.add('current')
    const animate=line>=0&&active===line+1&&!audio.seeking
    line=active
    centerLyric(animate)
  }
  function lyrics(){
    const rows=(current().lines||[]).map(entry=>{
      const p=document.createElement('p')
      p.textContent=entry.text
      p.title=entry.text
      return p
    })
    if(!rows.length){
      const p=document.createElement('p')
      p.textContent='暂无歌词'
      rows.push(p)
    }
    $('verse-lines').replaceChildren(...rows)
    line=-2
    timeline()
  }
  document.fonts.ready.then(()=>centerLyric())
  function metadata(){
    const song=current()
    $('track-title').textContent=$('track-title').title=$('mini-name').textContent=song.title
    $('artist').textContent=song.artist
    document.querySelectorAll('.sticker').forEach(el=>{
      el.style.backgroundImage=art(song)
      el.style.filter=tone(song)
    })
    ;[...$('tracks').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
    lyrics()
  }
  function buildQueue(){
    $('track-count').textContent=songs.length+' 首'
    $('tracks').replaceChildren(...songs.map((song,i)=>{
      const b=document.createElement('button')
      b.type='button'
      b.innerHTML='<span class="song-icon"></span><span class="song-text"><strong></strong><small></small></span><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-play"/></svg>'
      b.firstChild.style.backgroundImage=art(song)
      b.firstChild.style.filter=tone(song)
      b.querySelector('strong').textContent=song.title
      b.querySelector('small').textContent=song.artist
      b.addEventListener('click',()=>{
        queue.close()
        history=[]
        choose(i,true)
      })
      return b
    }))
  }
  function prepare(){
    if(audio.hasAttribute('src'))return
    const song=current()
    song.url??=URL.createObjectURL(song.makeAudio())
    audio.src=song.url
  }
  function failed(){
    status(current().cloud?'音频暂时不可用，请重试或换一首。':'这首歌无法解码，请换一首或尝试 MP3、WAV 文件。')
    playback(false)
  }
  async function start(){
    const token=++generation
    status('')
    prepare()
    try{ await audio.play() }
    catch(e){
      if(token!==generation||e.name==='AbortError')return
      if(e.name==='NotAllowedError')status('请点播放继续收听。')
      else failed()
    }
  }
  function choose(i,play){
    generation++
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    index=i
    status('')
    metadata()
    if(play)start()
    else if(current().folder&&!current().cloud)prepare()
  }
  function skip(step){
    let i=(index+step+songs.length)%songs.length
    if(shuffle&&songs.length>1){
      if(step<0&&history.length)i=history.pop()
      else{
        if(step>0)history.push(index)
        if(history.length>100)history.shift()
        i=(index+1+Math.floor(Math.random()*(songs.length-1)))%songs.length
      }
    }
    choose(i,true)
  }
  function miniState(){
    mini.hidden=!started||dismissed||inStudio
  }
  function playback(on){
    document.body.classList.toggle('listening',on)
    const name=on?'暂停':'播放'
    document.querySelectorAll('[data-toggle]').forEach(b=>label(b,name+(b.classList.contains('turntable')?'唱片':'')))
    if(on){ started=true; dismissed=false }
    miniState()
  }
  document.querySelectorAll('[data-toggle]').forEach(b=>b.addEventListener('click',()=>{
    if(audio.paused)start()
    else audio.pause()
  }))
  audio.addEventListener('playing',()=>playback(true))
  audio.addEventListener('pause',()=>playback(false))
  audio.addEventListener('error',()=>{if(audio.error&&audio.hasAttribute('src'))failed()})
  audio.addEventListener('ended',()=>skip(1))
  for(const event of ['timeupdate','loadedmetadata','durationchange','seeked'])audio.addEventListener(event,timeline)
  seek.addEventListener('input',()=>{
    const position=seek.valueAsNumber
    prepare()
    audio.currentTime=position
    timeline()
  })
  $('music-prev').onclick=()=>skip(-1)
  $('music-next').onclick=$('mini-next').onclick=()=>skip(1)
  $('music-repeat').onclick=()=>{
    audio.loop=!audio.loop
    buttonState('music-repeat',audio.loop)
    if(audio.loop){shuffle=false;buttonState('music-shuffle',false)}
  }
  $('music-shuffle').onclick=()=>{
    shuffle=!shuffle
    history=[]
    buttonState('music-shuffle',shuffle)
    if(shuffle){audio.loop=false;buttonState('music-repeat',false)}
  }
  function volumeUI(){
    const silent=audio.muted||audio.volume===0
    buttonState('mute',silent)
    label($('mute'),silent?'取消静音':'静音')
    volume.value=audio.muted?0:Math.round(audio.volume*100)
    fill(volume)
  }
  audio.volume=.7
  volumeUI()
  volume.oninput=()=>{audio.muted=false;audio.volume=volume.valueAsNumber/100;volumeUI()}
  $('mute').onclick=()=>{
    if(!audio.volume){audio.volume=.7;audio.muted=false}
    else audio.muted=!audio.muted
    volumeUI()
  }
  $('show-lyrics').onclick=()=>buttonState('show-lyrics',!$('verses').classList.toggle('off'))
  $('music-list').onclick=()=>{
    queue.showModal()
    $('tracks').children[index].scrollIntoView({block:'nearest'})
  }
  $('close-queue').onclick=()=>queue.close()
  queue.addEventListener('click',e=>{
    const r=queue.getBoundingClientRect()
    if(e.target===queue&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))queue.close()
  })
  $('mini-hide').onclick=()=>{dismissed=true;miniState()}
  new IntersectionObserver(([entry])=>{
    inStudio=entry.isIntersecting
    if(inStudio)dismissed=false
    miniState()
  }).observe($('music-play'))
  for(const [id,name] of [['hello','hero'],['projects','games']]){
    new IntersectionObserver(([entry])=>mini.classList.toggle('over-'+name,entry.isIntersecting),{threshold:0.01}).observe($(id))
  }

  function parseLyrics(text){
    const offset=Number(/\[offset:([+-]?\d+)\]/i.exec(text)?.[1]||0)/1000
    const result=[]
    for(const row of text.split(/\r?\n/)){
      const stamp=/\[(\d+):(\d{1,2}(?:\.\d+)?)\]/g
      const words=row.replace(stamp,'').trim()
      if(!words)continue
      for(const match of row.matchAll(stamp))result.push({time:Math.max(0,Number(match[1])*60+Number(match[2])-offset),text:words})
    }
    // Simultaneous voices or a translation should light up together.
    const grouped=[]
    for(const entry of result.sort((a,b)=>a.time-b.time)){
      const last=grouped[grouped.length-1]
      if(last?.time===entry.time){
        if(last.text!==entry.text)last.text+='\n'+entry.text
      }else grouped.push(entry)
    }
    return grouped
  }
  function updateLibrary(entries){
    if(!entries.length&&songs===musicDemos)return
    const active=current().url
    if(songs===musicDemos){
      for(const song of songs){
        if(song.url){URL.revokeObjectURL(song.url);delete song.url}
      }
    }
    songs=entries.length?entries.map(({lrc,...item})=>({
      ...item,folder:true,lines:lrc?parseLyrics(lrc):[]
    })):musicDemos
    const match=active?songs.findIndex(s=>s.url===active):-1
    history=[]
    buildQueue()
    if(match>=0){
      index=match
      metadata()
    }else{
      started=false
      choose(0,false)
      miniState()
    }
  }

  // A public catalog is data, never a script. Only accept simple object names
  // in the same folder as the explicitly configured catalog.
  function readCloudTracks(rows,catalog){
    if(!Array.isArray(rows)||!rows.length||rows.length>500)throw Error('Bad playlist')
    function asset(name,format){
      if(typeof name!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$/.test(name)||!format.test(name))
        throw Error('Invalid media name')
      return new URL(name,catalog).href
    }
    return rows.map(row=>{
      if(typeof row?.title!=='string'||!row.title.trim()||typeof row.artist!=='string')throw Error('Bad song')
      return {
        cloud:true,title:row.title.slice(0,300),artist:row.artist.slice(0,300),
        url:asset(row.url,/\.(mp3|m4a|flac|ogg|oga|opus|wav|aac|webm)$/i),
        duration:Number.isFinite(row.duration)&&row.duration>0?row.duration:0,
        cover:row.cover?asset(row.cover,/\.(webp|png|jpe?g)$/i):null,
        lrc:typeof row.lrc==='string'?row.lrc.slice(0,100000):''
      }
    })
  }
  function connectCloud(address){
    const list=$('music-list'), showList=list.onclick
    const controls=document.querySelectorAll('#music [data-toggle],#music-next,#music-prev,#seek')
    controls.forEach(el=>el.disabled=true)
    async function load(){
      list.disabled=true
      $('track-title').textContent='正在读取歌单…'
      status('')
      const controller=new AbortController()
      const timeout=setTimeout(()=>controller.abort(),10000)
      try{
        const catalog=new URL(address)
        const local=catalog.protocol==='http:'&&catalog.hostname==='127.0.0.1'&&location.hostname==='127.0.0.1'
        if((catalog.protocol!=='https:'&&!local)||catalog.username||catalog.password||catalog.search||catalog.hash)
          throw Error('Expected a public playlist URL')
        const response=await fetch(catalog,{credentials:'omit',referrerPolicy:'no-referrer',
          cache:'no-cache',redirect:'error',signal:controller.signal})
        if(!response.ok)throw Error('Playlist unavailable')
        const entries=readCloudTracks(await response.json(),catalog)
        controls.forEach(el=>el.disabled=false)
        updateLibrary(entries)
        list.onclick=showList
      }catch{
        $('track-title').textContent='歌单暂时不可用'
        status('点「歌单」重新加载。')
        list.onclick=load
      }finally{
        clearTimeout(timeout)
        list.disabled=false
      }
    }
    load()
  }

  // Local previews and the portable HTML never request a public catalog.
  const mode=$('music').dataset.library
  const catalog=$('music').dataset.playlist
  if(!mode&&catalog){connectCloud(catalog);return}
  buildQueue()
  metadata()
  const localFile=mode==='file'&&location.protocol==='file:'&&/\/outputs\/Daniel(?:-Clay)?\.html$/.test(location.pathname)
  if(!localFile&&!(mode==='local'&&['localhost','127.0.0.1'].includes(location.hostname)))return
  let revision='', loading=false
  function readIndex(name){
    return new Promise(resolve=>{
      const tag=document.createElement('script')
      tag.src='../work/library/'+name+'.js?check='+Date.now()
      tag.onerror=()=>{tag.remove();resolve(null)}
      tag.onload=()=>{tag.remove();resolve(tag)}
      document.head.append(tag)
    })
  }
  async function sync(){
    if(loading||document.hidden)return
    loading=true
    try{
      const marker=await readIndex('version')
      if(!marker?.revision){
        // A copy away from the project still works as a standalone player.
        if(localFile)clearInterval(poll)
        return
      }
      if(marker.revision===revision)return
      const next=await readIndex('playlist')
      if(!Array.isArray(next?.library))return
      updateLibrary(next.library)
      revision=marker.revision
    }finally{loading=false}
  }
  const poll=setInterval(sync,2000)
  sync()
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('focus',sync)
  $('music-list').addEventListener('click',sync)
})()
