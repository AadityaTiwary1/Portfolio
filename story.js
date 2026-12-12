'use strict'

// One list defines document order, chapter destinations, and the previous/next controls.
function initStory() {
  const root = document.documentElement
  const bar = $('.transport')
  const track = $('#track')
  const dots = $('.stops')
  const meter = $('#progress')
  const toggle = $('#reading')
  const sections = all('main > section')
  const shortcuts = all('nav a')
  const groups = {
    projects: '.project', skills: 'dl > div',
    achievements: '.honors li', certifications: '.credential'
  }
  const stops = []
  const start = new Map()
  const shortName = {skills:'about', certifications:'achievements'}
  const pad = n => String(n).padStart(2,'0')
  const clamp = n => Math.max(0,Math.min(stops.length-1,n))
  for (const section of sections) {
    const id = section.id
    start.set(id, stops.length)
    const items = groups[id] ? all(groups[id],section) : [section]
    const group = {id,section,items}
    section.tabIndex = -1
    items.forEach((item,local)=>{
      const title = $('h3,dt,h1,h2',item)?.textContent || id
      const index = stops.length
      stops.push({group,item,local,title,index})
      if (item.id) start.set(item.id,index)
      track.append(document.createElement('i'))
    })
  }
  const last=stops.length-1
  let leaving=null, selection=-1, unit=0, story=false, manualPage=false, layout='gallery'
  let sky, orb, destroyModel, tween, frame, resizeFrame, anchorTop=[], focusOnArrival=false
  let bookmark=null
  const media=matchMedia('(min-height: 550px) and (min-width: 320px)')
  const progress = () => Math.min(last,Math.max(0,scrollY/unit))
  const previous=$('#prev-work'), next=$('#next-work')
  const go = index => {
    if(!story)return
    index=clamp(index)
    window.scrollTo({top:Math.round(index*unit),behavior:'instant'})
    update()
  }
  function nextBy(delta){
    go(Math.round(progress())+delta)
  }
  previous.onclick=()=>nextBy(-1)
  next.onclick=()=>nextBy(1)

  function markNav(id){
    shortcuts.forEach(a=>{
      if(a.hash==='#'+(shortName[id]||id))a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    })
  }
  function buildRail(group){
    const single=group.items.length===1
    const list=single?sections.slice(1):group.items
    const dest=single?list.map(section=>start.get(section.id)):list.map((_,i)=>start.get(group.id)+i)
    dots.replaceChildren()
    dest.forEach(index=>{
      const btn=document.createElement('button')
      const label=single?stops[index].group.id:stops[index].title
      btn.setAttribute('aria-label','Show '+label)
      btn.title=label
      btn.dataset.stop=index
      btn.onclick=()=>go(index)
      dots.append(btn)
    })
  }

  function enter(stop,dir,old) {
    const {item,group:{section,id}}=stop
    if(tween)tween.revert()
    const tl=gsap.timeline({defaults:{duration:.65,ease:'power3.out'}})
    tween=tl
    const from=(selector,props,at=0,root=section)=>{
      const targets=typeof selector==='string'?all(selector,root):selector
      if(!targets || targets.length===0)return
      tl.from(targets,props,at)
    }
    const rise={y:dir*21,opacity:0,stagger:.065}
    if(old?.group!==stop.group && groups[id]){
      from('.heading h2',{clipPath:'inset(0 0 100% 0)',y:dir*14,duration:.65})
      from('.heading small i',{scaleX:0,duration:.55})
      from('.views',{opacity:0},.1)
    }
    switch(id){
      case 'home':
        from('h1 span',{y:20*dir,opacity:.1,filter:'blur(7px)',scale:.92,stagger:.08,duration:old?.7:1.08})
        from('.status,.intro p,.actions',rise,.1)
        from('.baseline',{opacity:0},.22)
        break
      case 'projects': {
        from('.cover',{opacity:.1,scale:dir>0?.68:1.12,rotateY:dir*16,xPercent:-dir*6,duration:.8},0,item)
        // Its stretched pseudo-element covers the entire article. Transforming
        // this button would make that hit area shrink to the icon.
        from('.expand',{opacity:0},.14,item)
        from('.stack,h3,.tagline,.story,.links',rise,.06,item)
        from('.task,.photos img,.railmap i,.clinic div,.weather,.monitor b',
          {y:dir*24,rotation:dir*4,opacity:0,duration:.64,stagger:.055},.16,item)
        from('.workbench,.rail',{scale:.86,opacity:0,duration:.72},.11,item)
        const path=$('.route,.monitor path',item)
        if(path)tl.fromTo(path,{strokeDasharray:1,strokeDashoffset:dir},{strokeDashoffset:0,duration:.9,ease:'power2.inOut'},.18)
        break
      }
      case 'research':
        from('.signal img',{clipPath:dir>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)',duration:1.05,ease:'power2.inOut'})
        from('h2,.abstract > *',rise,.05)
        break
      case 'about':
        from('.portrait',{clipPath:'inset(0 0 100% 0)',duration:.76})
        from('.portrait img',{scale:1.15,duration:1})
        from('.bio > *',rise,.09)
        break
      case 'skills':
        from('dt',{x:dir*38,opacity:0},0,item)
        from('dd span',{opacity:0,y:dir*16,duration:.48,stagger:.036},.13,item)
        break
      case 'achievements':
        from('strong',{opacity:.1,scale:.68,duration:.8},0,item)
        from('h3,p',rise,.1,item)
        break
      case 'certifications':
        from('.issuer,h3,a',rise,0,item)
        break
      case 'contact':
        from('figure',{rotation:-24*dir,scale:.58,opacity:0,duration:1.1})
        from('.heading,p,.mail,.links',rise,.07)
        break
    }
  }

  function show(index){
    if(index===selection)return
    const old=stops[selection], stop=stops[index]
    const {group,local,item}=stop
    const dir=index>selection?1:-1
    const keyboardMove=old && (old.item.contains(document.activeElement)||dots.contains(document.activeElement))
    selection=index
    if(old?.group!==group){
      sections.forEach(section=>{
        section.classList.toggle('here',section===group.section)
        section.inert=section!==group.section
      })
      buildRail(group)
      markNav(group.id)
    }
    if(group.items.length>1)group.items.forEach(el=>{
      el.classList.toggle('focused',el===item)
      el.inert=el!==item
    })
    if(keyboardMove||focusOnArrival)group.section.focus({preventScroll:true})
    focusOnArrival=false
    const n=group.items.length
    const number=n===1?sections.indexOf(group.section):local+1
    $('.reel-count').textContent=pad(number)+' / '+pad(n===1?sections.length-1:n)
    all('button',dots).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stop===index)))
    $('#announcement').textContent=stop.title
    bar.hidden=index===0||index===last
    root.dataset.part=group.id
    root.style.setProperty('--tint', [212,228,254,204,218,237,261,216][sections.indexOf(group.section)])
    enter(stop,dir,old)
    orb?.form(group.id,local,dir)
  }
  function update(){
    frame=0
    if(!story){
      const y=scrollY+innerHeight*.38
      const total=Math.max(1,document.documentElement.scrollHeight-innerHeight)
      const i=scrollY>=total-1?sections.length-1:Math.max(0,anchorTop.findLastIndex(t=>t<=y))
      markNav(sections[i].id)
      header.classList.toggle('travelling',scrollY>24)
      meter.style.transform='scaleX('+Math.min(1,scrollY/total)+')'
      return
    }
    const pos=progress()
    const index=clamp(Math.round(pos))
    if(index!==selection && selection>=0 && !leaving) {
      const prior=stops[selection]
      const target=prior.group!==stops[index].group ? prior.group.section : prior.item
      // An achievement or certificate uses display:contents so its title and
      // graphic can share a grid. Animate the visible children in that case.
      const layers=getComputedStyle(target).display==='contents' ? [...target.children] : [target]
      const sign=index>selection?1:-1
      sky?.jump(sign)
      leaving=layers.map(el=>el.animate([
        {opacity:1,scale:1},
        {opacity:0,scale:sign>0?1.09:.9,translate:'0 '+(-sign*14)+'px'}
      ],{duration:165,easing:'cubic-bezier(.55,0,.93,.48)'}))
      leaving[0].onfinish=()=>{
        leaving=null
        show(clamp(Math.round(progress())))
        update()
      }
    }else if(selection===-1)show(index)
    const delta=pos-index
    const section=stops[index].group.section
    section.style.setProperty('--travel',delta.toFixed(4))
    meter.style.transform='scaleX('+(pos/last)+')'
    sky?.seek(pos,last)
    orb?.seek(delta)
    window.dispatchEvent(new CustomEvent('story-depth',{detail:{contact:index===last,depth:Math.abs(delta)}}))
  }

  function refresh(){
    if(story){
      const size=track.firstElementChild.getBoundingClientRect().height
      if(size===unit)return
      unit=size
      go(Math.max(0,selection))
    }else{
      anchorTop=sections.map(s=>s.getBoundingClientRect().top+scrollY)
      update()
    }
  }
  function setMode(mode,requested){
    const currentStop=stops[selection]
    const pageSection=sections[anchorTop.findLastIndex(t=>scrollY+innerHeight*.4>=t)]
    const target=requested || (story ? currentStop?.item.id || currentStop?.group.id : pageSection?.id) || 'home'
    const allow=hasMotion()&&media.matches
    const enabled=mode==='tour'&&allow
    const resume=!requested && !story && bookmark && Math.abs(scrollY-bookmark.y)<4 ? bookmark.index : null
    bookmark=null
    if(!enabled)layout=mode==='list'?'list':'gallery'
    leaving?.forEach(animation=>animation.cancel())
    leaving=null
    focusOnArrival=false
    if(tween)tween.revert()
    tween=null
    orb?.destroy();sky?.destroy();destroyModel?.()
    orb=null;sky=null;destroyModel=null
    selection=-1
    for(const {item,group} of stops){
      item.inert=false
      item.classList.remove('focused')
      group.section.classList.remove('here')
      group.section.inert=false
      group.section.style.removeProperty('--travel')
    }
    story=enabled
    root.classList.toggle('telling',story)
    root.classList.toggle('can-tour',!!allow)
    root.removeAttribute('data-part')
    header.classList.remove('travelling')
    gallery.classList.toggle('compact',!story&&layout==='list')
    toggle.hidden=!allow
    toggle.title=story?'Switch to continuous page':'Switch to cinematic view'
    toggle.setAttribute('aria-label',toggle.title)
    $('use',toggle).setAttribute('href',story?'#ico-read':'#ico-play')
    viewButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===(story?'tour':layout))))
    bar.hidden=true
    if(story){
      unit=track.firstElementChild.getBoundingClientRect().height
      sky=flyThrough()
      orb=createConstellation()
      try { destroyModel=sculpture() } catch { /* static poster */ }
      go(resume??start.get(target)??0)
    }else{
      const dest=(!requested && currentStop?.local) ? currentStop.item : document.getElementById(target)
      if(dest)dest.scrollIntoView({behavior:'instant'})
      refresh()
      if(!requested && currentStop)bookmark={index:currentStop.index,y:scrollY}
    }
  }
  function choose(mode,anchor){
    manualPage=mode!=='tour'
    setMode(mode,anchor)
  }
  viewButtons.forEach(b=>b.onclick=()=>choose(b.dataset.view,'projects'))
  toggle.onclick=()=>choose(story?'gallery':'tour')
  function navigate(id,focus=false){
    if(!start.has(id))return
    if(story){
      const index=start.get(id)
      focusOnArrival=focus && index!==selection
      go(index)
      if(focusOnArrival)return
    }else document.getElementById(id)?.scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
    if(focus)document.getElementById(id)?.focus({preventScroll:true})
  }
  document.addEventListener('click',event=>{
    const a=event.target.closest('a[href^="#"]')
    if(!a||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.defaultPrevented)return
    const id=a.hash.slice(1)
    if(!start.has(id))return
    event.preventDefault()
    if(location.hash!==a.hash)history.pushState(null,'',a.hash)
    navigate(id,true)
  })
  window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)||'home'))
  document.addEventListener('keydown',event=>{
    if(!story||viewer.open||command.open||event.metaKey||event.altKey||event.ctrlKey||event.defaultPrevented)return
    if(event.key==='Home'||event.key==='End'){
      event.preventDefault()
      go(event.key==='Home'?0:last)
      return
    }
    const keys={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1}
    if(event.key in keys){
      event.preventDefault()
      nextBy(keys[event.key])
    }
  })
  // One deliberate wheel gesture advances a step. Let browser zoom,
  // dialogs, touch scrolling and the reading layout handle their own input.
  let wheelAt=0, steppedAt=-Infinity, amount=0, direction=0
  window.addEventListener('wheel',event=>{
    if(!story||command.open||viewer.open||event.ctrlKey||event.metaKey||
      event.shiftKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY)return
    event.preventDefault()
    const now=event.timeStamp
    const delta=event.deltaY*(event.deltaMode===1?18:event.deltaMode===2?unit:1)
    const sign=Math.sign(delta)
    const pause=Math.abs(delta)<12 ? 285 : 160
    if(sign!==direction||now-wheelAt>pause){
      amount=0
      steppedAt=-Infinity
    }
    // Small deltas count toward the first step. Only filter them as
    // momentum once this gesture has actually moved to another item.
    const tail=steppedAt!==-Infinity && (now-steppedAt<620||Math.abs(delta)<7)
    wheelAt=now
    direction=sign
    if(tail)return
    amount+=Math.abs(delta)
    if(amount<22)return
    amount=0
    steppedAt=now
    nextBy(sign)
  },{passive:false})
  // Keep native touch scrolling, including pinch zoom. A short, deliberate
  // swipe should still reach the next scene on tall screens.
  let swipe
  window.addEventListener('touchstart',event=>{
    swipe=null
    if(!story||viewer.open||command.open||event.touches.length!==1||window.visualViewport?.scale>1)return
    const point=event.touches[0]
    swipe={x:point.clientX,y:point.clientY,index:Math.round(progress())}
  },{passive:true})
  window.addEventListener('touchcancel',()=>swipe=null,{passive:true})
  window.addEventListener('touchend',event=>{
    if(!swipe||!story||viewer.open||command.open)return
    const {x,y,index}=swipe
    swipe=null
    const point=event.changedTouches[0], dy=y-point.clientY
    if(Math.abs(dy)<Math.max(54,Math.abs(x-point.clientX)*1.35))return
    const dest=clamp(index+Math.sign(dy))
    requestAnimationFrame(()=>{
      if(story&&index!==dest&&Math.round(progress())===index)
        window.scrollTo({top:Math.round(dest*unit),behavior:'smooth'})
    })
  },{passive:true})
  window.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true})
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(resizeFrame)
    resizeFrame=requestAnimationFrame(refresh)
  })
  const adapt=()=>setMode(manualPage?layout:'tour')
  media.addEventListener('change',adapt)
  reduced.addEventListener('change',adapt)
  for(const dd of all('#skills dd')){
    const nodes=[]
    // Keep grouped names such as AWS (EC2, S3, CloudWatch) intact.
    dd.textContent.split(/(, (?![^()]*\))| and (?!algorithms))/).forEach((text,i)=>{
      if(i%2)return nodes.push(document.createTextNode(text))
      const word=document.createElement('span')
      word.textContent=text
      nodes.push(word)
    })
    dd.replaceChildren(...nodes)
  }
  const hash=location.hash.slice(1)
  setMode('tour',start.has(hash)?hash:'home')
  document.fonts.ready.then(refresh)
}
