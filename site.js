'use strict'
const $ = (selector, root = document) => root.querySelector(selector)
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector))
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const hasMotion = () => !reduced.matches && !!window.gsap
const header = $('header')
const command = $('#command')
const field = $('input', command)
const viewer = $('#case')
const gallery = $('.collection')
const projects = all('.project')
const nameOf = project => $('h3', project).textContent
let current = 0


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

// Contact sculpture: rendering stops outside the viewport. A local poster covers context loss and reduced motion.
function sculpture() {
  const canvas = $('figure canvas')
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
    visible = entry.isIntersecting && (!document.documentElement.classList.contains('telling') || $('#contact').classList.contains('here'))
    request()
  })
  visibility.observe(figure)
  const sizing = new ResizeObserver(resize)
  sizing.observe(figure)
  controls.hidden = false
  pause.title = 'Pause animation'
  pause.setAttribute('aria-label',pause.title)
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
  on(window,'story-depth',e=>{
    const isHere = e.detail.contact
    visible=isHere
    scroll=e.detail.depth
    if(visible) request()
  })
  function dispose() {
    if (events.signal.aborted) return
    events.abort()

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


initStory()
