'use strict'
const $ = (selector, root = document) => root.querySelector(selector)
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector))
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const hasMotion = () => !reduced.matches && window.gsap && window.ScrollTrigger
const header = $('header')
const command = $('#command')
const field = $('input', command)
const viewer = $('#case')
const gallery = $('.collection')
const projects = all('.project')
const nameOf = project => $('h3', project).textContent
let current = 0
let smooth

document.documentElement.classList.add('enhanced')
all('#menu, #commands, .views, .expand').forEach(el => el.hidden = false)
gallery.classList.add('interactive')
if (/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd').textContent = '⌘ K'

const clock = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})
function tick() {
  $('time').textContent = clock.format(new Date()) + ' IST'
}
tick()
setInterval(tick, 10000)

// Native dialogs retain focus trapping, Escape and keyboard focus return.
for (const dialog of [command, viewer]) {
  $('.dismiss', dialog).onclick = () => dialog.close()
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return
    const {left, right, top, bottom} = dialog.getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close()
  })
}
function openProject(index) {
  current = index
  const project = projects[current]
  const copy = $('.description', project).cloneNode(true)
  $('.expand', copy).remove()
  $('h3', copy).id = 'case-name'
  $('.case-body').replaceChildren($('.cover', project).cloneNode(true), ...Array.from(copy.children))
  // A card may be halfway through its reveal. The detail view always starts at rest.
  all('[style]', viewer).forEach(el => el.removeAttribute('style'))
  $('.case-bar small').textContent = (index+1) + ' / ' + projects.length + '  ·  Concept preview'
  $('#next').setAttribute('aria-label', 'Next project, ' + nameOf(projects[(index + 1) % projects.length]))
  if (!viewer.open) viewer.showModal()
  $('.dismiss', viewer).focus({preventScroll:true})
  viewer.scrollTop = 0
  if (hasMotion()) gsap.fromTo('.case-body', {y:10, opacity:.4}, {y:0,opacity:1,duration:.27,ease:'power3.out',overwrite:true})
}
projects.forEach((project,i) => {
  $('.expand', project).onclick = () => openProject(i)
  const option = document.createElement('button')
  const kind = document.createElement('small')
  kind.textContent = 'Project'
  option.append(nameOf(project),kind)
  option.onclick = () => {
    command.close()
    openProject(i)
  }
  $('.choices').append(option)
})
$('#next').onclick = () => openProject((current+1) % projects.length)

const choices = all('.choices > *')
function filter() {
  const query = field.value.trim().toLowerCase()
  choices.forEach(el => el.hidden = !el.textContent.toLowerCase().includes(query))
  $('#command p').hidden = choices.some(el => !el.hidden)
}
function openNavigation() {
  field.value = ''
  filter()
  command.showModal()
  command.scrollTop = 0
  field.focus()
}
$('#menu').onclick = $('#commands').onclick = openNavigation
field.oninput = filter
field.onkeydown = e => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault()
    choices.find(el => !el.hidden)?.click()
  }
}
$('.choices').addEventListener('click', e => {
  if (e.target.closest('a')) command.close()
})
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if (viewer.open) viewer.close()
    if (command.open) command.close()
    else openNavigation()
  }
})

const viewButtons = all('.views button')
viewButtons.forEach(button => {
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    viewButtons.forEach(el => el.setAttribute('aria-pressed', String(el === button)))
    gallery.classList.toggle('compact', button.dataset.view === 'list')
    if (hasMotion()) {
      ScrollTrigger.refresh()
      gsap.fromTo(gallery, {opacity:.5}, {opacity:1,duration:.3,overwrite:true})
    }
    smooth?.resize()
    measure()
  }
})

const copyButton = $('#copy')
if (navigator.clipboard?.writeText) {
  copyButton.hidden = false
  let clear
  copyButton.onclick = async () => {
    const label = $('.mail [role="status"]')
    try {
      await navigator.clipboard.writeText($('.mail a').href.slice(7))
      label.textContent = 'Email copied'
    } catch {
      label.textContent = 'Copy unavailable. Select the address above.'
    }
    clearTimeout(clear)
    clear = setTimeout(() => label.textContent = '',2500)
  }
}

// The progress line tracks real scroll distance. Recalculate geometry only on layout changes.
const progress = $('#progress')
const navLinks = all('nav a')
let starts = [], maxScroll = 1, active
function track() {
  const fraction = Math.max(0, Math.min(scrollY / maxScroll, 1))
  progress.style.transform = 'scaleX(' + fraction + ')'
  const index = fraction >= .998 ? starts.length-1 : starts.findLastIndex(y => scrollY + innerHeight*.39 >= y)
  if (index === active) return
  active = index
  navLinks.forEach((link,i) => {
    if (i === index) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  })
}
function measure() {
  starts = navLinks.map(a => $(a.hash).getBoundingClientRect().top + scrollY)
  maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight)
  track()
}
measure()
new ResizeObserver(measure).observe(document.body)
window.addEventListener('scroll',track,{passive:true})
window.addEventListener('resize',measure,{passive:true})
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]')
  if (!smooth || !a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
  const destination = $(a.hash)
  if (!destination) return
  e.preventDefault()
  if (location.hash !== a.hash) history.pushState(null,'',a.hash)
  destination.setAttribute('tabindex','-1')
  destination.focus({preventScroll:true})
  smooth.scrollTo(destination, {
    offset:-header.offsetHeight,
    duration:Math.min(1.25,.58+Math.abs(destination.getBoundingClientRect().top)/8000),
    easing:t=>1-(1-t)**4
  })
})

// Cover: rendering stops outside the viewport. A local poster covers context loss and reduced motion.
function sculpture() {
  const canvas = $('canvas')
  const figure = $('figure')
  const controls = $('figcaption')
  const pause = $('#pause')
  const model = createSculpture(canvas)
  if (!model) return
  let rx = 0, ry = 0, twist = 0, targetX = 0, targetY = 0, targetZ = 0
  let scroll = 0, elapsed = 0, last = 0, frame = 0
  let visible = false, playing = true, drag = null
  const events = new AbortController()
  const on = (el,type,fn) => el.addEventListener(type,fn,{signal:events.signal})
  function paint(t) {
    frame = 0
    const dt = Math.min(.06, Math.max(0,t-last)/1000)
    if (dt < .029 && last) return request()
    last = t
    const step = 1-Math.exp(-dt*9)
    if (playing) elapsed += dt
    rx += (targetX-rx)*step
    ry += (targetY-ry)*step
    twist += (targetZ-twist)*step
    const sway = Math.sin(elapsed*.55)
    model.draw(.5+rx+.084*sway+.44*scroll, -.25+ry+.11*Math.sin(elapsed*.42), -.7+twist+.076*sway+1.36*scroll)
    figure.classList.add('live')
    if (playing || Math.max(Math.abs(rx-targetX),Math.abs(ry-targetY),Math.abs(twist-targetZ))>.0005) request()
  }
  function request(){
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint)
  }
  function resize() {
    const size = Math.max(1,Math.min(1280, Math.round(figure.clientWidth*Math.min(1.65,devicePixelRatio))))
    if (size !== canvas.width) canvas.width = canvas.height = size
    request()
  }
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    request()
  })
  visibility.observe(figure)
  const sizing = new ResizeObserver(resize)
  sizing.observe(figure)
  controls.hidden = false
  on(document,'visibilitychange',request)
  on(pause,'click',()=>{
    playing = !playing
    pause.title = playing ? 'Pause animation' : 'Play animation'
    pause.setAttribute('aria-label',pause.title)
    request()
  })
  on($('#rotate'),'click',()=>{targetZ += Math.PI/3;request()})
  on(canvas,'pointerdown',e=>{
    drag = {x:e.clientX,start:targetZ}
    canvas.setPointerCapture(e.pointerId)
  })
  on(canvas,'pointermove', e=>{
    if (drag) targetZ = drag.start + (e.clientX-drag.x)*.009
    else if (e.pointerType === 'mouse' && playing){
      targetX = (e.offsetY/canvas.clientHeight-.5)*.72
      targetY = (e.offsetX/canvas.clientWidth-.5)*.88
    }
    request()
  })
  on(canvas,'lostpointercapture',()=>drag = null)
  on(canvas,'pointerleave',()=>{targetX=targetY=0;request()})
  const rotation = ScrollTrigger.create({trigger:'#home',start:'top top',end:'bottom top',
    onUpdate:self=>{scroll=self.progress;request()}})
  function dispose() {
    if (events.signal.aborted) return
    events.abort()
    rotation.kill()
    sizing.disconnect()
    visibility.disconnect()
    cancelAnimationFrame(frame)
    model.dispose()
    controls.hidden = true
    figure.classList.remove('live')
  }
  on(canvas,'webglcontextlost',dispose)
  return dispose
}

function choreography() {
  const cover = gsap.timeline({defaults:{ease:'power3.out'}})
  if (scrollY < innerHeight / 2 && (!location.hash || location.hash === '#home')) {
    cover.from('.status',{opacity:0,y:10,duration:.5})
      .from('h1 span',{opacity:0,yPercent:24,stagger:.085,duration:.85},.03)
      .from('.intro p,.actions',{y:18,opacity:0,stagger:.07,duration:.65},.23)
      .from('.stage',{scale:.85,rotation:-14,duration:1.25,ease:'power4.out'},0)
      .from('.baseline',{opacity:0,duration:.5},.36)
      .fromTo('.scroll i',{y:-2},{y:3,repeat:3,yoyo:true,duration:.53,ease:'sine.inOut'},.72)
  }
  const desktop = matchMedia('(min-width: 701px)').matches
  const hero = gsap.timeline({scrollTrigger:{trigger:'#home',start:'top top',end:'bottom top',scrub:.5}})
  hero.to('.intro',{yPercent:desktop?-12:-5,ease:'none'},0)
    .to('figure',{scale:desktop ? .82 : .92,yPercent:desktop?18:7,ease:'none'},0)
    .to('.baseline',{opacity:0,ease:'none',duration:.16},0)

  // Play entrances on first approach; nothing below the fold is hidden while waiting.
  function approach(element, play) {
    ScrollTrigger.create({
      trigger:element, start:'top 94%', once:true,
      onEnter:() => {
        if (element.getBoundingClientRect().bottom>0 && !reduced.matches) play()
      }
    })
  }
  for (const heading of all('.heading')) {
    approach(heading,()=>{
      gsap.from($('i',heading),{scaleX:0,duration:.52,ease:'power3.out'})
      gsap.from($('h2',heading),{y:36,opacity:.15,duration:.8,ease:'power3.out'})
    })
  }
  for (const card of projects){
    const scene = $('.scene',card)
    const parts = all('.task,.photos img,.railmap i,.clinic div,.weather,.monitor b',card)
    approach(card,()=>{
      gsap.from(card,{y:32,opacity:.24,duration:.78,ease:'power3.out'})
      if(gallery.classList.contains('compact'))return
      if(parts.length) gsap.from(parts,{y:22,opacity:0,duration:.7,stagger:.06,delay:.16,ease:'power3.out'})
      const trace = $('.route,.monitor path',card)
      if(trace) gsap.fromTo(trace,{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:1.25,delay:.18,ease:'power2.inOut'})
    })
    const layer = $('.workbench,.rail,.photos,.clinic,.weather,.monitor,.map',scene)
    // Translate the outer scene, leaving the internal 3D mockup transforms untouched.
    if (layer && !$('.fields',scene)) gsap.fromTo(scene,{yPercent:desktop?6:3},{yPercent:desktop?-6:-3,ease:'none',
      scrollTrigger:{trigger:card,start:'top bottom',end:'bottom top',scrub:.65}})
  }
  gsap.fromTo('.signal img',{clipPath:'inset(0 100% 0 0)',xPercent:-3},{clipPath:'inset(0 0% 0 0)',xPercent:0,ease:'none',
    scrollTrigger:{trigger:'.signal',start:'top 96%',end:'center 77%',scrub:.5}})
  gsap.fromTo('.portrait img',{scale:1.12,yPercent:-4},{scale:1.12,yPercent:4,ease:'none',
    scrollTrigger:{trigger:'.about-grid',start:'top bottom',end:'bottom top',scrub:.65}})
  all('.bio > p,.abstract,dl div,.honors li,.cert a,#contact p,.mail,#contact .links').forEach(el=>{
    approach(el,()=>gsap.from(el,{y:22,opacity:.25,duration:.68,ease:'power3.out'}))
  })
  const list = $('.honors')
  gsap.to('.honors-track', {scaleY:1,ease:'none',scrollTrigger:{trigger:list,start:'top 65%',end:'bottom 65%',scrub:true}})
  all('li',list).forEach(el=>{
    ScrollTrigger.create({trigger:el,start:()=>innerWidth<=700?'top+=45 65%':'center 65%',
      end:'max',toggleClass:{targets:el,className:'reached'}})
  })
  gsap.from('#contact .wrap',{y:50,ease:'none',scrollTrigger:{trigger:'#contact',start:'top bottom',end:'bottom bottom',scrub:.65}})
}

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger)
  const media=gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference)',()=>{
    if (window.Lenis) {
      smooth = new Lenis({lerp:.115,smoothWheel:true,syncTouch:false,prevent:()=>command.open||viewer.open})
      smooth.on('scroll',ScrollTrigger.update)
    }
    const update = seconds => smooth?.raf(seconds*1000)
    if (smooth) gsap.ticker.add(update)
    let dispose
    try { dispose = sculpture() } catch { /* The poster is already in place. */ }
    choreography()
    return ()=>{
      all('.honors li').forEach(el=>el.classList.remove('reached'))
      dispose?.()
      gsap.ticker.remove(update)
      smooth?.destroy()
      smooth = null
    }
  })
  window.addEventListener('load',()=>ScrollTrigger.refresh(),{once:true})
  window.addEventListener('pagehide',e=>{if(!e.persisted)media.revert()})
}
