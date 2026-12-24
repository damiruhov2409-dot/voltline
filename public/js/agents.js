// Агенты: загрузка вылепленных моделей (tools/build-agents.mjs), материалы, цвета сторон.
import * as T from 'three';import {inject} from './light.js';import {pbr} from './tex.js';import {AGENTS} from '/shared/items.js';
const D={},W={};export const isAgent=id=>typeof id==='string'&&Object.hasOwn(AGENTS,id),ready=id=>!!D[id];
export function need(id){if(!isAgent(id))return Promise.resolve(false);return W[id]??=fetch(`/assets/agents/${id}.bin`).then(r=>{if(!r.ok)throw Error('нет модели '+id);return r.arrayBuffer()}).then(b=>{const n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));h.b=b;h.o=4+n;return D[id]=h}).catch(e=>{console.error(e);delete W[id];return false})}
export const meta=id=>D[id];
// вид материала: ткань по текстуре, кожа, жёсткие детали; размер рисунка в метрах
const KIND={cloth:['fabric',.15,{roughness:1.02}],knit:['fabric',.085,{roughness:1.1}],suede:['fabric',.05,{roughness:.86}],nylon:['fabric',.05,{roughness:.86}],strap:['fabric',.032,{roughness:.80}],fur:['fabric',.03,{roughness:1.2}],leather:['gun',.12,{metalness:0,roughness:.95}],plastic:['gun',.20,{metalness:.04,roughness:1.15}],armor:['gun',.26,{metalness:.10,roughness:1.05}],metal:['gun',.18,{metalness:.9,roughness:.95}],rubber:['gun',.10,{metalness:0,roughness:1.5}]};
const MT={};function mat(k){
  if(MT[k])return MT[k];if(KIND[k]){const[t,,o]=KIND[k];return MT[k]=pbr(t,'#fff',{metalness:0,vertexColors:true,...o})}
  const s=o=>new T.MeshStandardMaterial({vertexColors:true,...o});
  return MT[k]=k==='skin'?skin(s({roughness:.60})):k==='eye'?s({roughness:.10,envMapIntensity:1.1}):k==='hair'?s({roughness:.78,envMapIntensity:.6}):k==='lens'?s({roughness:.06,metalness:.55}):k==='glass'?s({roughness:.05,transparent:true,opacity:.42,depthWrite:false}):k==='glow'?new T.MeshStandardMaterial({vertexColors:true,emissive:'#ffffff',emissiveIntensity:1.6,roughness:.3,onBeforeCompile(x){x.fragmentShader=x.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=vColor.rgb;')}}):s({roughness:.8})}
// кожа: поры и мягкий край света
function skin(m){m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');s.fragmentShader=`varying vec3 vRest;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 q=vRest*900.;float a=v3(q)+.5*v3(q*2.1);vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(a),hy=dFdy(a);float fade=clamp(1.-length(fwidth(vRest))*1500.,0.,1.);vec3 g=cross(dy,normal)*hx+cross(normal,dx)*hy;float det=dot(dx,cross(dy,normal));normal=normalize(normal-g*sign(det)/max(abs(det),1e-9)*.00016*fade);}`).replace('#include <opaque_fragment>','float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*vec3(.55,.16,.10)*rim*.20;\n#include <opaque_fragment>');inject(s)};return m}
const G={};
// {near:[{g,m,fp}], far:геометрия одним куском} для стороны team
export function parts(id,team){
  const k=id+team;if(G[k])return G[k];const h=D[id];if(!h)return null;const pal=h.pal[team].map(c=>new T.Color(c)),near=[],c=new T.Color(),F={p:[],n:[],u:[],c:[],i:[],w:[],x:[]};
  for(const p of h.parts){if(p.team!=null&&p.team!==team)continue;const o=h.o,n=p.n,pos=new Float32Array(n*3),q=new Int16Array(h.b,o+p.pos,n*3);for(let i=0;i<n*3;i++)pos[i]=q[i]/16e3;
    const nr=new Int8Array(h.b,o+p.nor,n*4),nor=new Float32Array(n*3),uv=new Float32Array(n*2),cc=new Uint8Array(h.b,o+p.col,n*4),col=new Float32Array(n*3),s=KIND[p.mat]?.[1]||.2,soft=KIND[p.mat]?.[0]==='fabric',bi=new Uint8Array(h.b,o+p.bi,n*4),bw=new Uint8Array(h.b,o+p.bw,n*4),Ix=p.big?Uint32Array:Uint16Array;
    for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],a=nr[i*4+3];for(let j=0;j<3;j++)nor[i*3+j]=nr[i*4+j]/127;uv[i*2]=(a===0?z:x)/s;uv[i*2+1]=(a===1?z:y)/s;const ao=cc[i*4+3]/255;
      if(p.rgb)c.setRGB(cc[i*4]/255,cc[i*4+1]/255,cc[i*4+2]/255,T.SRGBColorSpace);else{c.copy(pal[cc[i*4]]||pal[0]);const v=.72+.56*cc[i*4+1]/255+.10*Math.sin(x*23+y*17+z*29);c.multiplyScalar(v*(soft?1.18:1.05))}col[i*3]=c.r*ao;col[i*3+1]=c.g*ao;col[i*3+2]=c.b*ao}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('skinIndex',new T.BufferAttribute(bi,4));g.setAttribute('skinWeight',new T.BufferAttribute(bw,4,true));g.setIndex(new T.BufferAttribute(new Ix(h.b,o+p.ix,p.ni),1));const e={g,m:mat(p.mat),mat:p.mat};near.push(e);
    // от первого лица нужны только рукава и то, что на них надето
    if(p.fp){const A=g.index.array,B=[];for(let i=0;i<A.length;i+=3)if([0,1,2].every(k=>Math.abs(pos[A[i+k]*3])>.31))B.push(A[i],A[i+1],A[i+2]);const f=new T.BufferGeometry();for(const n in g.attributes)f.setAttribute(n,g.attributes[n]);f.setIndex(B);e.fg=f}
    const mp=new Map(),kk=p.mat==='skin'||soft?1:1.25;for(const v of new Ix(h.b,o+p.i1,p.n1)){let j=mp.get(v);if(j==null){j=F.p.length/3;mp.set(v,j);for(let e=0;e<3;e++){F.p.push(pos[v*3+e]);F.n.push(nor[v*3+e]);F.c.push(col[v*3+e]*kk)}F.u.push(uv[v*2]*s/.12,uv[v*2+1]*s/.12);for(let e=0;e<4;e++){F.i.push(bi[v*4+e]);F.w.push(bw[v*4+e])}}F.x.push(j)}}
  const g=new T.BufferGeometry(),A=(n,a,k)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(a),k));A('position',F.p,3);A('normal',F.n,3);A('uv',F.u,2);A('color',F.c,3);g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(F.i),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(F.w),4,true));g.setIndex(F.x);
  return G[k]={near,far:g}}
export const farMat=()=>MT.far??=pbr('fabric','#fff',{metalness:0,vertexColors:true,roughness:1});
// тень рисует упрощённая сетка, на экране её не видно
export const castMat=()=>MT.cast??=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
