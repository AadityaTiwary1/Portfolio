// The same trefoil curve as the original cover, swept through a fluted cross section.
// No model files or remote environment maps. Studio lights are evaluated in the shader.
function createSculpture(canvas) {
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'})
  if (!gl) return null
  const vertex = `#version 300 es
    in vec3 point;
    in vec3 normal;
    in vec2 surface;
    uniform vec3 turn;
    out vec3 pos;
    out vec3 norm;
    out vec2 uv;
    mat2 rotate(float angle){
      float c=cos(angle),s=sin(angle);
      return mat2(c,s,-s,c);
    }
    vec3 move(vec3 p){
      p.yz=rotate(turn.x)*p.yz;
      p.xz=rotate(turn.y)*p.xz;
      p.xy=rotate(turn.z)*p.xy;
      return p;
    }
    void main(){
      uv=surface;
      pos=move(point);
      norm=move(normal);
      gl_Position=vec4(pos.xy/3.99,-pos.z/5.,1.);
    }`
  const fragment = `#version 300 es
    precision highp float;
    in vec3 pos;
    in vec3 norm;
    in vec2 uv;
    out vec4 color;
    float band(float v, float middle, float softness) {
      float t=(v-middle)/softness;
      return exp(-t*t);
    }
    void main(){
      vec3 n=normalize(norm);
      vec3 eye=normalize(vec3(-pos.xy,16.-pos.z));
      vec3 r=reflect(-eye,n);
      float f=1.-clamp(abs(dot(n,eye)),0.,1.);
      float a=r.y+.34*r.x+.21*r.z+.14*sin(r.z*5.+r.x*2.+pos.y*.43);
      float b=r.x-.25*r.y+.32*r.z;
      vec3 metal=vec3(.012,.021,.06);
      metal+=vec3(.09,.14,.36)*band(a,.65,.45);
      metal+=vec3(.56,.66,.89)*band(a,.75,.22);
      metal+=vec3(.56,.59,.57)*band(a,.56,.067);
      metal+=vec3(.05,.24,1.)*band(a,.36,.105);
      metal+=vec3(.15,.32,1.)*band(a,-.53,.145);
      metal+=vec3(.54,.73,1.)*band(a,-.59,.028);
      metal+=vec3(.06,.08,.26)*band(a,-.83,.21);
      metal+=vec3(.11,.19,.82)*band(b,-.76,.19);
      metal+=vec3(.73,.81,1.)*band(b,-.85,.074);
      metal+=vec3(.23,.33,.64)*band(b,.96,.14);
      metal+=vec3(.38,.52,1.)*pow(f,3.);
      float rib=uv.x*128.+.7*sin(uv.x*8.);
      float aa=1.-smoothstep(.5,3.5,fwidth(rib));
      metal*=1.+aa*(.045*cos(rib)-.26*pow(.5+.5*sin(rib),8.));
      float occlusion=smoothstep(-1.3,1.,pos.z);
      metal*=mix(vec3(.18,.23,.43),vec3(1.),occlusion);
      metal+=vec3(.12,.22,.74)*pow(f,2.1);
      float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
      color=vec4(metal*.90+.023*(grain-.5),1.);
    }`
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)

  const {PI,sin,cos,hypot}=Math
  const along=320, around=128
  const vertices=new Float32Array(along*around*8)
  const indices=new Uint16Array(along*around*6)
  const center=t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.12*sin(3*t)]
  const unit=v=>{const length=hypot(...v);return v.map(x=>x/length)}
  const diff=(u,v)=>u.map((x,i)=>x-v[i])
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  const index=(i,j)=>((i+along)%along)*around+(j+around)%around
  for(let i=0;i<along;i++){
    const t=2*PI*i/along,p=center(t)
    const [a,b,c]=unit(diff(center(t+.001),center(t-.001)))
    const d=hypot(a,b)
    for(let j=0;j<around;j++){
      const u=2*PI*j/around
      const radius=.79+.042*cos(3*u+t*6)+.016*cos(5*u-3*t)
      const x=radius*cos(u),y=radius*sin(u)
      const k=index(i,j)
      vertices.set([p[0]-(b*x+a*c*y)/d,p[1]+(a*x-b*c*y)/d,p[2]+d*y,0,0,0,u,t],k*8)
      indices.set([k,index(i+1,j),index(i,j+1),index(i,j+1),index(i+1,j),index(i+1,j+1)],k*6)
    }
  }
  const point=(i,j)=>vertices.subarray(index(i,j)*8,index(i,j)*8+3)
  for(let i=0;i<along;i++){
    for(let j=0;j<around;j++){
      const s=diff(point(i+1,j),point(i-1,j))
      const w=diff(point(i,j+1),point(i,j-1))
      vertices.set(unit(cross(w,s)),index(i,j)*8+3)
    }
  }
  const buffer=gl.createBuffer(),faces=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  for(const [name,width,offset] of [['point',3,0],['normal',3,12],['surface',2,24]]){
    const loc=gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc,width,gl.FLOAT,false,32,offset)
  }
  const turn=gl.getUniformLocation(program,'turn')
  gl.enable(gl.DEPTH_TEST)
  return {
    draw(x,y,z){
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform3f(turn,x,y,z)
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
    },
    dispose(){
      gl.deleteBuffer(buffer)
      gl.deleteBuffer(faces)
      gl.deleteProgram(program)
    }
  }
}
