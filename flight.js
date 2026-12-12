// Project points in camera space. Scroll advances depth, while the pointer
// changes the viewing direction. Stop drawing as soon as both settle.
function flyThrough() {
  const space=$('#cosmos'), canvas=$('#dust'), ctx=canvas.getContext('2d')
  if(!ctx)return null
  const sky=$('.sky'), planet=$('.limb')
  const clamp=v=>Math.max(0,Math.min(1,v))
  const field=[]
  let seed=4135
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<920;i++){
    const angle=random()*Math.PI*2, radius=.05+random()*.91
    field.push({x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,z:random(),light:random()**2})
  }
  let w,h,frame=0,cx=0,cy=0,targetX=0,targetY=0,velocity=0
  let camera=0,goal=0,started=false,last=performance.now(),count=0
  function request(){
    if(!frame&&!document.hidden)frame=requestAnimationFrame(render)
  }
  function layout(){
    w=space.clientWidth;h=space.clientHeight
    const dpr=Math.min(devicePixelRatio,1.45,1950/w)
    canvas.width=w*dpr
    canvas.height=h*dpr
    ctx.setTransform(dpr,0,0,dpr,0,0)
    request()
  }
  function render(now){
    frame=0
    const dt=Math.min(.05,(now-last)/1000)
    last=now
    const gain=1-Math.exp(-dt*7)
    cx+=(targetX-cx)*gain
    cy+=(targetY-cy)*gain
    const gap=goal-camera
    camera+=gap*gain
    velocity*=Math.exp(-dt*5.8)
    const lift=clamp(camera)
    const tail=clamp(camera-count+1)
    const travel=camera/Math.max(1,count)
    const sx=cx*12, sy=cy*11
    sky.style.transform='translate3d('+(-sx-5*travel)+'px,'+(-sy)+'px,0) scale('+(1+lift*.25+.09*Math.sin(camera*.7))+')'
    sky.style.opacity=1-.59*lift+.16*tail
    planet.style.transform='translate3d('+(-2*sx)+'px,'+(h*(lift*.61-tail*.47)-sy)+'px,0) scale('+(1+lift*.95-tail*.28)+')'
    planet.style.opacity=1-clamp(lift*1.4)+tail*.65
    ctx.clearRect(0,0,w,h)
    ctx.lineCap='round'
    ctx.strokeStyle='#c1deff'
    const span=Math.max(w,h)
    const phase=camera*.43
    const stretch=clamp(Math.abs(velocity)+Math.abs(gap)*.68)*.19*Math.sign(velocity||gap)
    const n=w<700?360:field.length
    for(let i=0;i<n;i++){
      const s=field[i], z=(s.z-phase%1+1)%1
      const zoom=.25/(.135+z)
      const dx=s.x*span*zoom,dy=s.y*span*zoom
      const x=w*.5+dx-sx*zoom*4, y=h*.47+dy-sy*zoom*4
      if(x<0||x>w||y<0||y>h)continue
      const fade=clamp(z*8)*clamp((1-z)*8)
      ctx.globalAlpha=clamp(fade*(.21+.75*s.light)*(.28+.56*zoom))*(.98-.3*lift)
      ctx.lineWidth=.43+s.light*zoom*Math.min(1.2,w/820)
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x+dx*stretch+.12,y+dy*stretch)
      ctx.stroke()
    }
    if(Math.abs(cx-targetX)+Math.abs(cy-targetY)+Math.abs(velocity)+Math.abs(gap)>.003)request()
  }
  function point(e){
    if(e.pointerType!=='mouse')return
    targetX=e.clientX/w-.5
    targetY=e.clientY/h-.5
    request()
  }
  window.addEventListener('pointermove',point,{passive:true})
  const size=new ResizeObserver(layout)
  size.observe(space)
  layout()
  return {
    seek(pos,end){
      count=end
      if(!started||Math.abs(pos-goal)>1.6)camera=pos
      started=true
      goal=pos
      request()
    },
    jump(direction){
      if(started)velocity=direction*.88
      request()
    },
    destroy(){
      window.removeEventListener('pointermove',point)
      size.disconnect()
      cancelAnimationFrame(frame)
      ctx.clearRect(0,0,w,h)
      sky.removeAttribute('style')
      planet.removeAttribute('style')
    }
  }
}

// A single point cloud changes geometry with each skill, achievement and course.
// Interpolating the actual current coordinates allows fast direction changes.
function createConstellation(){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  const {PI,sin,cos}=Math
  const tau=PI*2
  const count=innerWidth<740?1450:3200
  const points=new Float32Array(count*3), from=points.slice(),to=points.slice()
  const palette=['#567fe4','#88b9ff','#adcaff','#edfbff']
  let frame=0,begin=0,tilt=0,startAngle=0,theta=0,angle=0,size=0,selected='',progress=0
  function vertices(group,k){
    for(let i=0;i<count;i++){
      const f=i/count,u=tau*f,v=tau*((i*.618033989)%1)
      let x,y,z
      if(group==='skills'){
        if(k===0){
          // Two interlaced strands with evenly spaced rungs.
          const phase=u*2.15
          const r=i%6<2?.47*cos(v):i%2?.5:-.5
          x=r*cos(phase);z=r*sin(phase);y=1.62*f-.81
        }else if(k===1){
          const level=i%5
          const edge=i%4
          x=edge===0?-.61:edge===1?.61:1.22*f-.61
          z=edge===2?-.61:edge===3?.61:1.22*f-.61
          y=(level-2)*.27
        }else if(k===2){
          const ring=i%5
          const r=.64+.065*sin(v*11)
          x=cos(u)*r;z=sin(u)*r;y=(ring-2)*.27+.05*sin(v*9)
        }else{
          const r=Math.sqrt(1-(2*f-1)**2)
          x=.79*cos(v)*r;z=.79*sin(v)*r;y=.79*(2*f-1)
        }
      }else{
        const cert=group==='certifications'
        const turns=cert?9+k:3+k
        const ripple=cos(turns*u+v)
        const r=(cert?.66:.8)+.083*ripple+.058*sin(v)
        x=r*cos(u);y=r*sin(u);z=.13*sin(turns*u+v)+.075*cos(2*v)
      }
      const j=i*3
      to[j]=x;to[j+1]=y;to[j+2]=z
    }
  }
  function draw(time){
    frame=0
    if(!selected||!size)return
    const t=Math.min(1,(time-begin)/880)
    const ease=1-(1-Math.max(0,t))**3
    angle=startAngle+(theta-startAngle)*ease
    const pitch=tilt+.18*progress
    const yaw=angle+.35*progress
    const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch)
    const roll=selected==='skills'?.31:0
    const e=cos(roll),g=sin(roll)
    ctx.clearRect(0,0,size,size)
    for(let i=0;i<count;i++){
      const j=i*3
      const x=points[j]=from[j]+(to[j]-from[j])*ease
      const y=points[j+1]=from[j+1]+(to[j+1]-from[j+1])*ease
      const z=points[j+2]=from[j+2]+(to[j+2]-from[j+2])*ease
      const X=x*a-z*b,Z=x*b+z*a,Y=y*c-Z*d
      const depth=Z*c+y*d
      const scale=.478/(1-.17*depth)
      const px=size*(.5+scale*(X*e-Y*g)),py=size*(.5+scale*(X*g+Y*e))
      const r=Math.max(.92,size*(.002+.0013*depth+.0011*(i%7===0)))
      ctx.fillStyle=palette[i%4]
      ctx.globalAlpha=Math.min(.99,Math.max(.15,.52+depth*.45+.20*sin(i)))
      ctx.fillRect(px,py,r,r)
    }
    if(t<1)request()
  }
  function request(){
    if(!frame&&selected)frame=requestAnimationFrame(draw)
  }
  function resize(){
    size=Math.min(1050,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)))
    canvas.width=canvas.height=size
    request()
  }
  const observer=new ResizeObserver(resize)
  return {
    form(id,k,dir){
      const host=$('#'+id+' .orb')
      observer.disconnect()
      if(!host){selected='';canvas.remove();return}
      if(!selected)points.fill(0)
      selected=id
      from.set(points)
      vertices(id,k)
      startAngle=angle
      const dest=id==='skills'?[.46,.8,.15,.93][k]:.13
      tilt=id==='skills'?[.08,.42,.34,.19][k]:.17
      theta=dest+tau*(Math.round(angle/tau)+dir)
      begin=performance.now()
      host.append(canvas)
      observer.observe(host)
      resize()
    },
    seek(value){progress=value;request()},
    destroy(){cancelAnimationFrame(frame);observer.disconnect();canvas.remove()}
  }
}
