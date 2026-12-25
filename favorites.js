(() => {
  const get=id=>document.getElementById(id)
  const grid=get('favorite-grid'), search=get('favorite-search'), detail=get('cover-detail')
  const fallback='art/moonlake.svg'
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s’'.,()/&-]+/gu,'')
  const buttons=detail.querySelectorAll('button')
  let visible=[], index=0
  function show(i){
    index=(i+visible.length)%visible.length
    const song=visible[index]
    detail.querySelector('img').src=song.cover||fallback
    get('cover-name').textContent=song.title
    detail.querySelector('p').textContent=song.artist
    get('cover-name').parentElement.scrollTop=0
    buttons[1].disabled=buttons[2].disabled=visible.length<2
    if(!detail.open)detail.showModal()
  }
  const pages=[...document.querySelectorAll('.collection-pages')]
  const size=20
  const entries=favoriteRecords.map(song=>({song,key:norm(song.title+' '+song.artist)}))
  let page=0
  function tile(song){
    const item=document.createElement('li')
    const button=document.createElement('button')
    button.type='button'
    button.setAttribute('aria-haspopup','dialog')
    const art=new Image()
    art.alt=''
    art.src=song.cover||fallback
    const title=document.createElement('strong'), artist=document.createElement('span')
    button.title=song.title+' · '+song.artist
    title.textContent=song.title
    artist.textContent=song.artist
    button.append(art,title,artist)
    item.append(button)
    button.onclick=()=>show(visible.indexOf(song))
    return item
  }
  function render(n,scroll=false){
    page=n
    const count=Math.ceil(visible.length/size)
    grid.replaceChildren(...visible.slice(page*size,(page+1)*size).map(tile))
    for(const nav of pages){
      nav.hidden=count<2
      if(count<2)continue
      const [prev,next]=nav.querySelectorAll('button')
      prev.disabled=page===0
      next.disabled=page===count-1
      const select=nav.querySelector('select')
      if(select.length!==count){
        select.replaceChildren(...Array.from({length:count},(_,i)=>new Option((i+1)+' / '+count,i)))
      }
      select.value=page
      nav.querySelector('span').textContent=(1+page*size)+' – '+Math.min((page+1)*size,visible.length)
    }
    if(scroll){
      get('favorites').scrollIntoView({behavior:'instant'})
      if(pages[1].contains(document.activeElement))pages[0].querySelector('select').focus({preventScroll:true})
    }
  }
  for(const nav of pages){
    nav.innerHTML='<span></span><button type="button" aria-label="上一页">←</button><select aria-label="跳至收藏页"></select><button type="button" aria-label="下一页">→</button>'
    const [prev,next]=nav.querySelectorAll('button')
    prev.onclick=()=>render(page-1,true)
    next.onclick=()=>render(page+1,true)
    nav.querySelector('select').onchange=e=>render(Number(e.target.value),true)
  }
  function filter(){
    const query=norm(search.value)
    visible=entries.filter(t=>t.key.includes(query)).map(t=>t.song)
    render(0)
    get('favorite-total').textContent=visible.length.toLocaleString('en-US')+' 首'
    get('favorite-empty').hidden=!!visible.length
  }
  search.oninput=filter
  get('favorite-empty').querySelector('button').onclick=()=>{search.value='';filter();search.focus()}
  buttons[0].onclick=()=>detail.close()
  buttons[1].onclick=()=>show(index-1)
  buttons[2].onclick=()=>show(index+1)
  detail.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      show(index+(e.key==='ArrowRight'?1:-1))
    }
  }
  detail.onclick=e=>{
    const r=detail.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)detail.close()
  }
  window.addEventListener('pageshow',e=>{if(!e.persisted&&search.value)filter()})
  filter()
})()
