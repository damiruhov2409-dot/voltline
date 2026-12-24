// Объёмный свет карты: сетка 1 м хранит долю видимого неба и свет ламп с учётом стен. Один образец на пиксель, без теней от каждой лампы.
import * as T from 'three';import {raycast,LINTEL} from '/shared/physics.js';
const dot=new T.Data3DTexture(new Float32Array([0,0,0,1]),1,1,1);dot.format=T.RGBAFormat;dot.type=T.FloatType;dot.needsUpdate=true;
const U={lvT:{value:dot},lvO:{value:new T.Vector3()},lvD:{value:new T.Vector3(1,1,1)},lvOn:{value:0}};
export const useLight=v=>{if(v){U.lvT.value=v.tex;U.lvO.value.copy(v.o);U.lvD.value.copy(v.d);U.lvOn.value=1}else U.lvOn.value=0};
export const bindLight=u=>Object.assign(u,U);
export function inject(s){
  if(!s.fragmentShader.includes('#include <lights_physical_pars_fragment>')||!s.fragmentShader.includes('#include <lights_fragment_end>'))return;Object.assign(s.uniforms,U);
  s.vertexShader='varying vec3 vLw;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
#ifdef USE_INSTANCING
vLw=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vLw=(modelMatrix*vec4(transformed,1.)).xyz;
#endif`);
  s.fragmentShader='varying vec3 vLw;uniform highp sampler3D lvT;uniform vec3 lvO,lvD;uniform float lvOn;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`if(lvOn>.5){vec3 lwn=inverseTransformDirection(normal,viewMatrix),lq=(vLw+lwn*.62-lvO)/lvD;vec4 lv=texture(lvT,lq.xzy);vec3 lb=texture(lvT,((vLw+lwn*1.5-lvO)/lvD).xzy).rgb;
vec3 li=lv.rgb*clamp(.45+.55*(dot(lb,vec3(1.))+.02)/(dot(lv.rgb,vec3(1.))+.02),.4,1.5);irradiance*=lv.a;irradiance+=li;
#ifdef USE_ENVMAP
radiance=radiance*mix(.10,1.,lv.a)+li*.16;
#endif
}
#include <lights_fragment_end>`);
}
T.Material.prototype.onBeforeCompile=function(s){inject(s)};
// направления по полусфере, гуще к зениту
const DIRS=[];for(let i=0;i<20;i++){const u=(i+.5)/20,y=Math.sqrt(1-u*.96),a=i*2.39996,r=Math.sqrt(1-y*y);DIRS.push([Math.cos(a)*r,y,Math.sin(a)*r])}
export function buildLight(m,lamps,o={}){
  const W=m.W,H=m.H,L=m.lin||LINTEL;let lo=9;for(let i=0;i<m.h.length;i++)if(m.t[i]!==1)lo=Math.min(lo,m.h[i]);const y0=Math.floor(lo*2)/2,NY=Math.ceil((m.top||5.5)+3-y0),n=W*H*NY,vis=new Float32Array(n),sol=new Uint8Array(n),E=new Float32Array(n*3),at=(x,y,z)=>(y*H+z)*W+x;
  const sun=new T.Vector3(...m.pal.dir).normalize(),sc=new T.Color(o.sun||m.pal.sun).multiplyScalar((o.sunI??m.pal.sunI)*.17);
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const c=z*W+x,h=m.h[c],ce=m.c[c],edge=!x||!z||x===W-1||z===H-1;for(let y=0;y<NY;y++){const k=at(x,y,z),Y=y0+y+.5,py=Math.max(Y,h+.25);if(edge){vis[k]=1;continue}
    if(Y+.35<h||ce<99&&Y-.15>ce&&Y<L){sol[k]=1;continue}
    if(Y>(m.top||5.5)+2.2){vis[k]=1;continue}
    const Q=ce<99&&Y<L?Math.min(py,ce-.1):py;let v=0;for(const d of DIRS)if(!raycast(m,x+.5,Q,z+.5,d[0],d[1],d[2],40))v++;vis[k]=v/DIRS.length;
    if(Y-1.05<h&&!raycast(m,x+.5,Q,z+.5,sun.x,sun.y,sun.z,60)){E[k*3]+=sc.r;E[k*3+1]+=sc.g;E[k*3+2]+=sc.b}}}
  for(const l of lamps){const c=new T.Color(l.c),r=l.r,cx=l.x,cz=l.z,cy=l.y;for(let z=Math.max(1,cz-r|0);z<Math.min(H-1,cz+r+1);z++)for(let x=Math.max(1,cx-r|0);x<Math.min(W-1,cx+r+1);x++)for(let y=0;y<NY;y++){const k=at(x,y,z);if(sol[k])continue;const dx=x+.5-cx,dy=y0+y+.5-cy,dz=z+.5-cz,d=Math.hypot(dx,dy,dz);if(d>=r)continue;
    if(d>.8&&raycast(m,cx,cy,cz,dx/d,dy/d,dz/d,d-.35))continue;const w=1-Math.pow(d/r,4),q=l.i*6.4/(d*d+1.3)*w*w*(l.omni?1:.30+.70*Math.max(0,-dy/(d+.01)));E[k*3]+=c.r*q;E[k*3+1]+=c.g*q;E[k*3+2]+=c.b*q}}
  // рассеянный отскок: свет перетекает в соседние открытые клетки
  let A=vis.slice(),B=E.slice();const N=[1,-1,W,-W,W*H,-W*H];
  for(let p=0;p<7;p++){const A2=A.slice(),B2=B.slice();for(let y=0;y<NY;y++)for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){const k=at(x,y,z);if(sol[k])continue;let a=0,c=0,r=0,g=0,b=0;for(let i=0;i<6;i++){if(i===4&&y===NY-1||i===5&&y===0)continue;const j=k+N[i];if(sol[j])continue;c++;a+=A[j];r+=B[j*3];g+=B[j*3+1];b+=B[j*3+2]}if(!c)continue;const f=.62/6;A2[k]=vis[k]+(1-vis[k])*Math.min(1,a/6*.80);B2[k*3]=E[k*3]+r*f;B2[k*3+1]=E[k*3+1]+g*f;B2[k*3+2]=E[k*3+2]+b*f}A=A2;B=B2}
  // клетки внутри стен берут среднее соседей, чтобы не было тёмной каймы
  for(let p=0;p<2;p++){const s2=sol.slice();for(let y=0;y<NY;y++)for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){const k=at(x,y,z);if(!sol[k])continue;let a=0,c=0,r=0,g=0,b=0;for(let i=0;i<6;i++){if(i===4&&y===NY-1||i===5&&y===0)continue;const j=k+N[i];if(sol[j])continue;c++;a+=A[j];r+=B[j*3];g+=B[j*3+1];b+=B[j*3+2]}if(c){A[k]=a/c;B[k*3]=r/c;B[k*3+1]=g/c;B[k*3+2]=b/c;s2[k]=0}}sol.set(s2)}
  const D=new Uint16Array(n*4),hf=T.DataUtils.toHalfFloat,am=o.amb??.05;for(let k=0;k<n;k++){D[k*4]=hf(B[k*3]);D[k*4+1]=hf(B[k*3+1]);D[k*4+2]=hf(B[k*3+2]);D[k*4+3]=hf(Math.max(am,A[k]*(1+.12*(1-A[k]))))}
  const tex=new T.Data3DTexture(D,W,H,NY);tex.format=T.RGBAFormat;tex.type=T.HalfFloatType;tex.minFilter=tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=tex.wrapR=T.ClampToEdgeWrapping;tex.needsUpdate=true;
  // значение в точке для рук и оружия от первого лица
  const get=(x,y,z)=>{const i=Math.max(0,Math.min(W-1,x|0)),j=Math.max(0,Math.min(H-1,z|0)),q=Math.max(0,Math.min(NY-1,Math.floor(y-y0))),k=at(i,q,j);return[B[k*3],B[k*3+1],B[k*3+2],A[k]]};
  return{tex,o:new T.Vector3(0,y0,0),d:new T.Vector3(W,NY,H),get,free:()=>tex.dispose()};
}
