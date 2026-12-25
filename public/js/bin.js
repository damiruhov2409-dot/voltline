// Чтение моделей, собранных в tools/blender: заголовок JSON и массивы подряд.
import * as T from 'three';
const AR={b:Int8Array,B:Uint8Array,h:Int16Array,H:Uint16Array,I:Uint32Array,f:Float32Array};
export async function loadBin(url){const r=await fetch(url);if(!r.ok)throw Error('нет файла '+url);const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));h.get=([o,t,c])=>new AR[t](b,4+n+o,c);return h}
// геометрия; f(P,N) может передвинуть точки (отражение, перенос)
export function geo(h,d,{mirror=0,at=[0,0,0],bones}={}){
  const g=new T.BufferGeometry(),n=d.n,p=h.get(d.p),P=new Float32Array(n*3),nr=h.get(d.nr),N=new Int8Array(n*4),s=mirror?-1:1;
  for(let i=0;i<n;i++){P[i*3]=s*p[i*3]*d.q+at[0];P[i*3+1]=p[i*3+1]*d.q+at[1];P[i*3+2]=p[i*3+2]*d.q+at[2];N[i*4]=s*nr[i*4];N[i*4+1]=nr[i*4+1];N[i*4+2]=nr[i*4+2]}
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));
  if(d.uv)g.setAttribute('uv',new T.BufferAttribute(h.get(d.uv),2,true));
  if(d.a){const a=h.get(d.a),k=d.a[2]/n;if(k===1){const c=new Uint8Array(n*4);for(let i=0;i<n;i++)c[i*4]=c[i*4+1]=c[i*4+2]=a[i];g.setAttribute('color',new T.BufferAttribute(c,4,true))}else g.setAttribute('a',new T.BufferAttribute(a,k,true))}
  if(d.b)g.setAttribute('b',new T.BufferAttribute(h.get(d.b),d.b[2]/n,true));
  if(d.bi){let bi=h.get(d.bi);if(bones)bi=bi.map(i=>bones[i]);g.setAttribute('skinIndex',new T.BufferAttribute(bi,4));g.setAttribute('skinWeight',new T.BufferAttribute(h.get(d.bw),4,true))}
  let ix=h.get(d.ix);if(mirror){ix=ix.slice();for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}}g.setIndex(new T.BufferAttribute(ix,1));return g;
}
const TL=new T.TextureLoader();
// карты _c/_n/_o; ready — обещание, что всё пришло
export function maps(base,{rep=false,ani=8}={}){const o={},w=[];for(const k of['c','n','o']){let ok;w.push(new Promise(r=>ok=r));const t=o[k]=TL.load(`${base}_${k}.webp`,()=>ok(true),undefined,()=>{console.error('нет текстуры',base,k);ok(false)});t.anisotropy=ani;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;if(k==='c')t.colorSpace=T.SRGBColorSpace}o.ready=Promise.all(w);return o}
