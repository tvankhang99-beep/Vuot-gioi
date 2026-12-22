(() => {
'use strict';
const cv=document.getElementById('pvModel');
if(!cv)return;
let renderer=null,pending=null,failed=false,visible=false;
const api=window.VGModel={ready:false,sync(active,now){
  if(!active){if(visible){visible=false;cv.hidden=true;delete cv.dataset.ready;api.ready=false;}return;}
  if(failed)return;
  if(!visible){visible=true;cv.hidden=false;renderer?.show();}
  if(!renderer){
    if(!pending)pending=load().then(v=>{renderer=v;}).catch(e=>{failed=true;cv.hidden=true;api.ready=false;console.warn('Cao Viem 3D fallback:',e.message);});
    return;
  }
  try{renderer.frame(now);}catch(e){failed=true;cv.hidden=true;api.ready=false;console.warn('Cao Viem 3D fallback:',e.message);}
},cast(){if(visible&&api.ready)renderer?.cast();}};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;cv.hidden=true;api.ready=false;});

'use strict';
async function load() {
  const response=await fetch('/cao-viem-v194.glb');
  if(!response.ok) throw Error('Model HTTP '+response.status);
  const bytes=new Uint8Array(await response.arrayBuffer());
  const dv=new DataView(bytes.buffer),len=dv.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len))),bin=20+len+8;
  if(dv.getUint32(0,true)!==0x46546c67) throw Error('Bad GLB');
  const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL2 unavailable');
const ID=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mul(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
function trs(t,q,s){const[x,y,z,w]=q,[a,b,c]=s;return new Float32Array([(1-2*y*y-2*z*z)*a,2*(x*y+w*z)*a,2*(x*z-w*y)*a,0,2*(x*y-w*z)*b,(1-2*x*x-2*z*z)*b,2*(y*z+w*x)*b,0,2*(x*z+w*y)*c,2*(y*z-w*x)*c,(1-2*x*x-2*y*y)*c,0,t[0],t[1],t[2],1])}
const norm=v=>{let l=Math.hypot(...v);return v.map(x=>x/l)};const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function look(eye,at){const z=norm(eye.map((x,i)=>x-at[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function ortho(w,h,n,f){return new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])}
const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
function acc(i){let a=J.accessors[i],v=J.bufferViews[a.bufferView],C=CT[a.componentType];let o=bin+(v.byteOffset||0)+(a.byteOffset||0),n=sizes[a.type];if(!v.byteStride||v.byteStride===n*C.BYTES_PER_ELEMENT)return new C(bytes.buffer,o,a.count*n);let out=new C(a.count*n);for(let k=0;k<a.count;k++)out.set(new C(bytes.buffer,o+k*v.byteStride,n),k*n);return out}
const vs='#version 300 es\nprecision highp float;layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;layout(location=2) in vec4 joints;layout(location=3) in vec4 weights;uniform mat4 vp;uniform mat4 bones[16];out vec3 n;out vec3 p;void main(){mat4 sk=weights.x*bones[int(joints.x)]+weights.y*bones[int(joints.y)]+weights.z*bones[int(joints.z)]+weights.w*bones[int(joints.w)];vec4 q=sk*vec4(pos,1.);p=q.xyz;n=mat3(sk)*normal;gl_Position=vp*q;}';
const fs='#version 300 es\nprecision highp float;in vec3 n;in vec3 p;uniform vec3 color;out vec4 outColor;void main(){vec3 N=normalize(n);float key=max(0.,dot(N,normalize(vec3(-.5,1.,.8))));float fill=max(0.,dot(N,normalize(vec3(.8,.4,.2))));float rim=max(0.,dot(N,normalize(vec3(.2,1.,-.8))));vec3 lit=color*(.43+.64*key+.23*fill)+color*vec3(.25,.13,.08)*rim;outColor=vec4(pow(max(lit,vec3(0.)),vec3(1./2.2)),1); }';
function shader(t,s){let sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const U={vp:gl.getUniformLocation(prog,'vp'),bones:gl.getUniformLocation(prog,'bones[0]'),color:gl.getUniformLocation(prog,'color')};
let prims=J.meshes[0].primitives.map(p=>{let vao=gl.createVertexArray();gl.bindVertexArray(vao);for(let [k,i] of [['POSITION',0],['NORMAL',1],['JOINTS_0',2],['WEIGHTS_0',3]]){let a=J.accessors[p.attributes[k]],data=acc(p.attributes[k]);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,sizes[a.type],a.componentType,!!a.normalized,0,0)}let idx=acc(p.indices),buf=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);return{vao,count:idx.length,type:J.accessors[p.indices].componentType,color:(J.materials[p.material].pbrMetallicRoughness.baseColorFactor||[1,1,1,1]).slice(0,3)}});
const skin=J.skins[0],ib=acc(skin.inverseBindMatrices),parent=Array(J.nodes.length).fill(-1);J.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parent[k]=i));
const animations=J.animations.map(a=>({name:a.name,channels:a.channels.map(c=>{const s=a.samplers[c.sampler];return{node:c.target.node,path:c.target.path,t:acc(s.input),v:acc(s.output),n:sizes[J.accessors[s.output].type]}}),duration:Math.max(...a.samplers.map(s=>{let d=acc(s.input);return d[d.length-1]}))}));
function sample(c,t){let i=0;while(i<c.t.length-1&&c.t[i+1]<t)i++;let j=Math.min(i+1,c.t.length-1),f=j===i?0:Math.max(0,Math.min(1,(t-c.t[i])/(c.t[j]-c.t[i]))),a=Array.from(c.v.slice(i*c.n,(i+1)*c.n)),b=Array.from(c.v.slice(j*c.n,(j+1)*c.n));if(c.path==='rotation'&&dot(a,b)<0)b=b.map(x=>-x);let v=a.map((x,k)=>x+(b[k]-x)*f);return c.path==='rotation'?norm(v):v}
let anim=0,start=performance.now(),yaw=.28,pitch=.035,zoom=1,castUntil=0,lastFrame=0;
function bones(now){let local=J.nodes.map(n=>({translation:n.translation||[0,0,0],rotation:n.rotation||[0,0,0,1],scale:n.scale||[1,1,1]}));if(anim>=0){let a=animations[anim],t=((now-start)/1000)%a.duration;a.channels.forEach(c=>local[c.node][c.path]=sample(c,t))}let ws=[];function world(i){if(ws[i])return ws[i];let n=local[i],m=trs(n.translation,n.rotation,n.scale);return ws[i]=parent[i]>=0?mul(world(parent[i]),m):m}let data=new Float32Array(256);skin.joints.forEach((j,i)=>data.set(mul(world(j),ib.subarray(i*16,i*16+16)),i*16));return data}
function frame(now) {
 if(!visible||document.hidden||now-lastFrame<32)return;
 lastFrame=now;
 const scale=Math.min(devicePixelRatio||1,1.6);
 const w=Math.round(cv.clientWidth*scale),h=Math.round(cv.clientHeight*scale);
 if(w<4||h<4)return;
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
 if(anim===3&&now>=castUntil){anim=0;start=now;}
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
 const r=9,at=[0,2.00,0],yy=yaw+(dragging?0:Math.sin(now*.0008)*.075),eye=[r*Math.sin(yy)*Math.cos(pitch),at[1]+r*Math.sin(pitch),r*Math.cos(yy)*Math.cos(pitch)];
 const hh=Math.max(2.17,1.04*h/w)/zoom,ww=hh*w/h;
 gl.uniformMatrix4fv(U.vp,false,mul(ortho(ww,hh,.01,40),look(eye,at)));
 gl.uniformMatrix4fv(U.bones,false,bones(now));
 for(let p of prims){gl.bindVertexArray(p.vao);gl.uniform3fv(U.color,p.color);gl.drawElements(gl.TRIANGLES,p.count,p.type,0);}
 if(!api.ready){api.ready=true;cv.dataset.ready='true';}
}
let dragging=false,px=0,py=0;
cv.addEventListener('pointerdown',e=>{if(!visible)return;dragging=true;px=e.clientX;py=e.clientY;cv.setPointerCapture?.(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(!dragging)return;yaw-=(e.clientX-px)*.014;pitch=Math.max(-.23,Math.min(.75,pitch+(e.clientY-py)*.009));px=e.clientX;py=e.clientY;});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,()=>dragging=false);
cv.addEventListener('dblclick',()=>{yaw=.28;pitch=.035;});
return {frame,cast(){anim=3;start=performance.now();castUntil=start+(animations[3]?.duration||1)*1000;},show(){yaw=.28;pitch=.035;anim=0;start=performance.now();}};
} // load

})();
