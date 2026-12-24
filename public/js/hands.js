// Руки от первого лица: своя сетка кисти (tools/build-hands.mjs), рисованные перчатки, рукав, хват по форме предмета.
import * as T from 'three';import {GLOVES} from '/shared/items.js';import {pbr} from './tex.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),cl=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},FN=['index','middle','ring','pinky'];
export const STYLE={
  field:{base:'#3b3e42',knit:1,panel:'#26272a',accent:'#8f949b',palm:'#4a463f',rough:.86},
  rigger:{base:'#6a4527',panel:'#4a2f1b',accent:'#b98a4e',palm:'#7d5735',rough:.62,cut:1},
  dunes:{base:'#a08a66',knit:1,panel:'#5d4a34',accent:'#d8c49a',palm:'#6b563c',rough:.84,guard:'#3b3329'},
  forge:{base:'#1c1c1f',panel:'#7c1722',accent:'#c8323c',palm:'#29282a',rough:.5,guard:'#141417',plates:1},
  rime:{base:'#c6ced4',knit:1,panel:'#6d7b87',accent:'#eef3f6',palm:'#525c65',rough:.7,guard:'#9aa7b1',metal:1},
  watch:{base:'#24382f',panel:'#16241e',accent:'#c79a4a',palm:'#2e2a22',rough:.52,guard:'#b98b3d',plates:1,metal:1},
};
let D=null,RQ,RP;const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
export async function loadHands(restQ,restP){RQ=restQ;RP=restP;D=await fetch('/assets/hands.json').then(r=>r.json())}
// ---------- рисованная развёртка: миллиметры от запястья, верхняя половина — тыл, нижняя — ладонь
const TX={},noise=(()=>{let c;return()=>{if(c)return c;c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256);for(let i=0;i<65536;i++){const v=Math.random()*255;im.data.set([v,v,v,255],i*4)}g.putImageData(im,0,0);return c}})();
function paint(st){
  const W=2048,H=2048,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c.getContext('2d')},C=mk(),B=mk(),S=[W/325,H/360],sh=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
  const both=(col,hi,f)=>{for(const[g,s]of[[C,col],[B,hi]]){if(s==null)continue;g.fillStyle=g.strokeStyle=s;f(g)}},gr=v=>`rgb(${v*255|0},${v*255|0},${v*255|0})`,gra=(v,a)=>`rgba(${v*255|0},${v*255|0},${v*255|0},${a})`;
  const side=(s,f)=>{for(const g of[C,B]){g.save();g.setTransform(S[0],0,0,S[1],75*S[0],(70+180*s)*S[1]);g.beginPath();g.rect(-75,-70,325,180);g.clip();g.lineCap='round';g.lineJoin='round'}f();for(const g of[C,B])g.restore()};
  const J=D.joints,mm=p=>[p[0]*1e3,p[2]*1e3],fz=n=>J[n].p.map(mm);
  const wear=(a,sc,comp='overlay')=>{for(const g of[C]){g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation=comp;g.globalAlpha=a;g.imageSmoothingEnabled=true;for(let y=0;y<H;y+=256*sc)for(let x=0;x<W;x+=256*sc)g.drawImage(noise(),x,y,256*sc,256*sc);g.restore()}};
  const knit=(x0,y0,w,h,a)=>{for(const g of[C,B]){g.save();g.lineWidth=.42;g.strokeStyle=g===C?`rgba(0,0,0,${a*.5})`:gra(.2,a);g.beginPath();g.rect(x0,y0,w,h);g.clip();for(let x=x0-h;x<x0+w;x+=1.05){g.beginPath();g.moveTo(x,y0);g.lineTo(x+h*.5,y0+h);g.stroke();g.beginPath();g.moveTo(x+h*.5,y0);g.lineTo(x,y0+h);g.stroke()}g.restore()}};
  const stitch=(path,off=1)=>{for(const g of[C,B]){g.save();g.lineWidth=.55;g.strokeStyle=g===C?sh(st.accent,.8):gr(.86);g.setLineDash([1.7,1.15]);g.beginPath();path(g);g.stroke();g.restore()}};
  const seam=path=>{for(const g of[C,B]){g.save();g.lineWidth=.9;g.strokeStyle=g===C?'rgba(0,0,0,.6)':gr(.05);g.beginPath();path(g);g.stroke();g.restore()}};
  const poly=pts=>g=>{g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++){const p=pts[i],n=pts[(i+1)%pts.length];g.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2)}g.closePath()};
  const patch=(pts,col,h=.62)=>{const f=poly(pts);both(col,gr(h),g=>{g.beginPath();f(g);g.fill()});seam(f);const c=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0]);stitch(poly(pts.map(p=>{const d=[p[0]-c[0],p[1]-c[1]],l=Math.hypot(...d);return[p[0]-d[0]/l*2.3,p[1]-d[1]/l*2.3]})))};
  const strip=(a,b,w,col,h=.62,r=.7)=>{const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d),u=[d[0]/l,d[1]/l],n=[-u[1],u[0]],q=w*r;patch([[a[0]-u[0]*2,a[1]],[a[0]+n[0]*w,a[1]+n[1]*w],[(a[0]+b[0])/2+n[0]*w*1.08,(a[1]+b[1])/2+n[1]*w*1.08],[b[0]+n[0]*w,b[1]+n[1]*w],[b[0]+u[0]*2,b[1]+u[1]*2],[b[0]-n[0]*w,b[1]-n[1]*w],[(a[0]+b[0])/2-n[0]*w*1.08,(a[1]+b[1])/2-n[1]*w*1.08],[a[0]-n[0]*w,a[1]-n[1]*w]],col,h)};
  const ribs=(p,w,n=5,st2=2.3)=>{for(let i=-(n-1)/2;i<=(n-1)/2;i++)for(const g of[C,B]){g.save();g.lineWidth=.95;g.strokeStyle=g===C?'rgba(0,0,0,.42)':gr(.12);g.beginPath();g.moveTo(p[0]+i*st2-.5,p[1]-w);g.quadraticCurveTo(p[0]+i*st2+.7,p[1],p[0]+i*st2-.5,p[1]+w);g.stroke();g.restore()}};
  const L=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
  side(0,()=>{both(st.base,gr(.5),g=>g.fillRect(-75,-70,325,180));if(st.knit)knit(-75,-70,325,180,.75);
    patch([[-6,-22],[30,-30],[74,-37],[98,-45],[103,-30],[106,-8],[107,14],[104,36],[88,36],[60,29],[24,25],[-6,20]],st.panel);
    // знак на тыльной стороне
    both(st.accent,gr(.8),g=>{g.lineWidth=2;g.beginPath();g.moveTo(40,-8);g.lineTo(47,-8);g.lineTo(51,6);g.lineTo(57,-20);g.lineTo(62,-4);g.lineTo(69,-4);g.stroke()});
    for(const n of FN){const f=fz(n),r=J[n].r.map(x=>x*1e3);ribs([f[0][0]+1,f[0][1]],r[0]*.9,3);strip(L(f[0],f[1],.32),L(f[0],f[1],.76),r[1]*.62,st.panel);ribs(f[1],r[1]*.85,6,2);strip(L(f[1],f[2],.36),L(f[1],f[2],.74),r[2]*.6,st.base,.58);ribs(f[2],r[2]*.8,4,1.9);strip(L(f[2],f[3],.34),L(f[2],f[3],.84),r[3]*.68,n==='index'?st.accent===st.base?st.panel:st.panel:st.panel,.6)}
    const t=fz('thumb');strip(L(t[0],t[1],.35),L(t[0],t[1],1.05),8.5,st.panel);strip(L(t[1],t[2],.3),L(t[1],t[2],.8),6.6,st.base,.58);strip(L(t[2],t[3],.2),L(t[2],t[3],.9),6,st.panel);
  });
  side(1,()=>{both(st.palm,gr(.5),g=>g.fillRect(-75,-70,325,180));
    patch([[4,8],[20,34],[48,48],[62,42],[52,20],[30,4]],sh(st.palm,.72),.66);patch([[6,-14],[20,-38],[70,-46],[84,-36],[60,-18],[24,-8]],sh(st.palm,.72),.66);patch([[84,-46],[108,-46],[114,-10],[114,34],[96,40],[90,8]],sh(st.palm,.8),.66);
    for(const n of[...FN,'thumb']){const f=fz(n),r=J[n].r.map(x=>x*1e3);for(const i of[1,2])ribs(f[i],r[i]*.8,2,3);const e=f[3],a=L(f[2],f[3],.25);both(null,gr(.8),g=>{for(let u=0;u<8;u++)for(let v=-3;v<=3;v++){g.beginPath();g.arc(a[0]+(e[0]-a[0])*u/7+(v%2)*.6,a[1]+(e[1]-a[1])*u/7+v*2,.55,0,7);g.fill()}});both(sh(st.palm,.6),null,g=>{g.globalAlpha=.5;for(let u=0;u<8;u++)for(let v=-3;v<=3;v++){g.beginPath();g.arc(a[0]+(e[0]-a[0])*u/7+(v%2)*.6,a[1]+(e[1]-a[1])*u/7+v*2,.55,0,7);g.fill()}g.globalAlpha=1})}
  });
  wear(.16,1);wear(.22,5);wear(.2,14);
  if(st.cut)for(const s of[0,1])side(s,()=>{for(const n of[...FN,'thumb']){const f=fz(n),r=J[n].r.map(x=>x*1e3),a=n==='thumb'?L(f[1],f[2],.62):L(f[1],f[2],.3),e=L(f[2],f[3],1.5),d=[e[0]-a[0],e[1]-a[1]],l=Math.hypot(...d),u=[d[0]/l,d[1]/l],nn=[-u[1],u[0]],w=n==='thumb'?17:n==='index'?13:11.6;
      both(s?'#c98f73':'#bd8266',gr(.44),g=>{g.beginPath();g.moveTo(a[0]+nn[0]*w,a[1]+nn[1]*w);g.lineTo(e[0]+nn[0]*w,e[1]+nn[1]*w);g.lineTo(e[0]-nn[0]*w,e[1]-nn[1]*w);g.lineTo(a[0]-nn[0]*w,a[1]-nn[1]*w);g.fill()});
      for(const[g,c,c2]of[[C,'rgba(120,58,44,.30)','rgba(235,170,145,.35)'],[B,gr(.3),gr(.5)]]){g.lineWidth=.45;for(let i=-3;i<=3;i++){const q=f[2];g.strokeStyle=c;g.beginPath();g.moveTo(q[0]+i*1.35,q[1]-r[2]*.75);g.quadraticCurveTo(q[0]+i*1.7,q[1],q[0]+i*1.35,q[1]+r[2]*.75);g.stroke()}}
      if(!s){const q=L(f[2],f[3],.72);both('#d9a691',gr(.6),g=>{g.save();g.translate(...q);g.rotate(Math.atan2(u[1],u[0]));g.beginPath();g.ellipse(0,0,6.2,4.6,0,0,7);g.fill();g.fillStyle=g===C?'#f0d7c8':gr(.62);g.beginPath();g.ellipse(4.6,0,1.6,3.5,0,-1.4,1.4);g.fill();g.restore()})}
      both(sh(st.panel,.7),gr(.95),g=>{g.lineWidth=2.4;g.beginPath();g.moveTo(a[0]+nn[0]*w,a[1]+nn[1]*w);g.lineTo(a[0]-nn[0]*w,a[1]-nn[1]*w);g.stroke()})}});
  const tx=(g,s)=>{const t=new T.CanvasTexture(g.canvas);t.flipY=false;t.anisotropy=8;if(s)t.colorSpace=T.SRGBColorSpace;return t};return{map:tx(C,1),bump:tx(B)};
}
const GM={};export function gloveMats(id){return GM[id]??=(()=>{const st=STYLE[id],t=paint(st),hard=st.guard?new T.MeshStandardMaterial({color:st.guard,metalness:st.metal?.95:.1,roughness:st.metal?.32:.42,vertexColors:true}):null;return{st,skin:new T.MeshStandardMaterial({map:t.map,bumpMap:t.bump,bumpScale:2.2,roughness:st.rough,metalness:0,vertexColors:true}),hard,strap:pbr('fabric',st.panel,{metalness:0}),tab:new T.MeshStandardMaterial({color:st.accent,roughness:.6})}})()}
// ---------- сетки
const CO=[Q(),Q()];
function skinned(d,side,joints,cut){ // side: 1 — левая, -1 — правая
  const p=new Int16Array(b64(d.pos)),n=new Int8Array(b64(d.nor)),u=new Uint16Array(b64(d.uv)),bi=new Uint8Array(b64(d.bi)),bw=new Uint8Array(b64(d.bw)),tt=new Uint8Array(b64(d.t)),ao=new Uint8Array(b64(d.ao)),ix=new Uint16Array(b64(d.ix)),N=d.n,S=side>0?'_l':'_r',H=RP['hand'+S],map=D.bones.map(b=>joints.indexOf(b+S));
  const P=new Float32Array(N*3),O=new Float32Array(N*3),U=new Float32Array(N*2),C=new Float32Array(N*3),BI=new Uint16Array(N*4),BW=new Float32Array(N*4);
  for(let i=0;i<N;i++){const a=[p[i*3]*1e-5,p[i*3+1]*1e-5,p[i*3+2]*1e-5],q=[n[i*3]/127,n[i*3+1]/127,n[i*3+2]/127];if(cut&&tt[i*2]){const s=tt[i*2+1]/85,k=(tt[i*2]===5?sm(1.58,1.66,s):sm(1.27,1.33,s))*.0013;for(let z=0;z<3;z++)a[z]-=q[z]*k}
    P.set([H.x+side*a[0],H.y+a[1],H.z+a[2]],i*3);O.set([side*q[0],q[1],q[2]],i*3);U.set([u[i*2]/65535,u[i*2+1]/65535],i*2);const k=.42+.58*ao[i]/255;C.set([k,k,k],i*3);for(let z=0;z<4;z++){BI[i*4+z]=map[bi[i*4+z]]??0;BW[i*4+z]=bw[i*4+z]/255}}
  const I=new Uint16Array(ix.length);for(let i=0;i<ix.length;i+=3){I[i]=ix[i];I[i+1]=ix[i+(side>0?1:2)];I[i+2]=ix[i+(side>0?2:1)]}
  const g=new T.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',O,3],['uv',U,2],['color',C,3],['skinIndex',BI,4],['skinWeight',BW,4]])g.setAttribute(k,new T.BufferAttribute(a,s));g.setIndex(new T.BufferAttribute(I,1));return g;
}
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)},vn=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=t=>t*t*(3-2*t),a=f(x-i),b=f(y-j),c=f(z-k),m=(p,q,t)=>p+(q-p)*t;return m(m(m(hash(i,j,k),hash(i+1,j,k),a),m(hash(i,j+1,k),hash(i+1,j+1,k),a),b),m(m(hash(i,j,k+1),hash(i+1,j,k+1),a),m(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b),c)};
function tube(side,joints,rings,seg,f,wt){ // f(t)->[x вдоль руки, ry, rz], кольца вокруг предплечья
  const S=side>0?'_l':'_r',H=RP['hand'+S],P=[],U=[],C=[],BI=[],BW=[],I=[],ji=n=>joints.indexOf(n+S);let run=0,px=null;
  for(let i=0;i<=rings;i++){for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,q=f(i/rings,a%(Math.PI*2)),[x,ry,rz,ao=1]=q,cz=x<-.02?(x+.02)*.017:0;P.push(H.x+side*x,H.y+Math.sin(a)*ry,H.z+cz+Math.cos(a)*rz);U.push(j/seg*3,x*-9.5);C.push(ao,ao,ao);const w=wt(x).filter(k=>k[1]>0);for(let z=0;z<4;z++){BI.push(w[z]?ji(w[z][0]):0);BW.push(w[z]?.[1]||0)}}}
  for(let i=0;i<rings;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;side>0?I.push(a,a+1,b,b,a+1,b+1):I.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(BI,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(BW,4));g.setIndex(I);g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<=rings;i++){const a=i*(seg+1),b=a+seg,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;for(const k of[a,b])n.setXYZ(k,x/l,y/l,z/l)}return g;
}
const mix=(a,b,k)=>a+(b-a)*k,EL=-.2726;
const sleeve=(side,J)=>tube(side,J,190,56,(t,a)=>{ // отворот, складки гармошкой у манжеты и у локтя
  const k=Math.max(0,(t-.06)/.94),hem=t<.06,x=hem?-.040+.014*Math.sin(t/.06*Math.PI*.5)-.012*0:-.026-k*.52,d=-x,ry=mix(.0265,.047,sm(.03,.17,d))+.004*sm(.2,.3,d),rz=mix(.0335,.05,sm(.03,.17,d))+.005*sm(.2,.3,d),c=Math.cos(a),s=Math.sin(a);
  const nn=vn(d*46+side*7,c*1.7+3,s*1.7+9),n2=vn(d*105,c*3+13,s*3+4),am=.0026+.0052*Math.exp(-Math.pow((d-.075)/.045,2))+.0068*Math.exp(-Math.pow((d-.27)/.06,2)),fold=1-Math.abs(nn*2-1)*1.5,f=hem?0:am*(fold*.9+.25*(n2-.5)),in0=hem?-.0035*(1-t/.06):0,rib=hem||d<.046?.0011*Math.sin(d*2600):0;
  return[x,ry+f+in0+rib,rz+f+in0+rib,hem?.6+.4*t/.06:.70+.30*cl(.5+fold*.6)]},x=>{const w=sm(-.055,-.012,x)*.42,e=sm(EL+.05,EL-.05,x);return[['hand',w*(1-e)],['lowerarm',(1-w)*(1-e)],['upperarm',e]]});
const band=(side,J)=>tube(side,J,14,48,(t,a)=>{const e=Math.sin(Math.PI*t),x=.006-.022*t;return[x,.0208+.0016*Math.pow(e,.3),.0288+.0016*Math.pow(e,.3),.85]},x=>[['hand',.8],['lowerarm',.2]]);
const cache={};
export function handParts(side,joints,glove){
  const k=side+glove;if(cache[k])return cache[k];const m=gloveMats(glove),l=[[skinned(D.hand,side,joints,m.st.cut),m.skin],[band(side,joints),m.strap]];if(m.hard)l.push([skinned(D.guard,side,joints),m.hard]);if(m.st.plates)l.push([skinned(D.plates,side,joints),m.hard]);return cache[k]=l;
}
const SL={};export const sleeveGeo=(side,joints)=>SL[side]??=sleeve(side,joints);
// ---------- хват. Система кисти: F — вдоль пальцев, P — из ладони, T — к большому пальцу
const Bm=(f,p)=>{const F=f.clone().normalize(),P=p.clone().addScaledVector(F,-p.dot(F)).normalize();return new T.Matrix4().makeBasis(F,P,F.clone().cross(P))},m1=new T.Matrix4(),m2=new T.Matrix4();
export function handFrame(side,F,P){const f=F.clone().normalize(),p=P.clone().addScaledVector(f,-P.dot(f)).normalize(),t=f.clone().cross(p).multiplyScalar(side>0?-1:1);return{F:f,P:p,T:t}}
export function handQuat(side,F,P,out){m1.copy(Bm(F,P));m2.copy(Bm(V(side,0,0),V(0,-1,0))).invert();return out.setFromRotationMatrix(m1.multiply(m2)).multiply(RQ['hand'+(side>0?'_l':'_r')])}
const Zax=V(0,0,1),qa=Q(),qb=Q();
export const THUMB={d0:V(.794,-.446,.411).normalize(),p0:V(-.12,-.35,-.9)};THUMB.p0.addScaledVector(THUMB.d0,-THUMB.p0.dot(THUMB.d0)).normalize();
// углы пальцев → локальные повороты костей; pose: {i,m,r,p:[пястный,средний,конечный], s:развод, t:{d,p,f}}
export function fingers(b,side,pose){
  const S=side>0?'_l':'_r';
  FN.forEach((n,i)=>{const a=pose[n[0]]||pose.m;for(let k=0;k<3;k++){const nm=`${n}_0${k+1}${S}`,o=b[nm];if(!o)continue;const rq=RQ[nm],par=RQ[k?`${n}_0${k}${S}`:'hand'+S],ax=Zax.clone().applyQuaternion(qa.copy(rq).invert());o.quaternion.copy(qa.copy(par).invert().multiply(rq));if(!k&&pose.s){const sp=V(0,1,0).applyQuaternion(qb.copy(rq).invert());o.quaternion.multiply(qb.setFromAxisAngle(sp,(1.5-i)*pose.s*-side))}o.quaternion.multiply(qb.setFromAxisAngle(ax,a[k]*-side))}});
  const t=pose.t;if(!t)return;const W=v=>V(side*v.x,v.y,v.z),d0=W(THUMB.d0),p0=W(THUMB.p0),R=Q().setFromRotationMatrix(m1.copy(Bm(W(t.d),W(t.p))).multiply(m2.copy(Bm(d0,p0)).invert())),n1='thumb_01'+S;
  b[n1].quaternion.copy(qa.copy(RQ['hand'+S]).invert()).multiply(R).multiply(RQ[n1]);const ax=d0.clone().cross(p0).normalize();
  for(const k of[2,3]){const nm=`thumb_0${k}${S}`,rq=RQ[nm];b[nm].quaternion.copy(qa.copy(RQ[`thumb_0${k-1}${S}`]).invert().multiply(rq)).multiply(qb.setFromAxisAngle(ax.clone().applyQuaternion(qa.copy(rq).invert()),t.f[k-2]))}
}
// подобрать сгибы: каждая фаланга сгибается, пока не коснётся предмета. sdf — в системе кисти (вдоль пальцев, вверх, к большому)
export function wrap(sdf,only){
  const out={};for(const n of FN){const J=D.joints[n],p=[...J.p[0]],A=[0,0,0];let ang=0,q=p;const mx=[1.5,1.75,1.15];
    for(let k=0;k<3;k++){const l=Math.hypot(J.p[k+1][0]-J.p[k][0],J.p[k+1][2]-J.p[k][2]),dz=(J.p[k+1][2]-J.p[k][2])/l;let a=k===2?.12:.0;const tip=x=>[q[0]+Math.cos(ang+a)*x,q[1]-Math.sin(ang+a)*x,q[2]+dz*x],lim=k===2?Math.min(mx[2],A[1]*.75+.12):mx[k];
      for(;a<lim;a+=.03){let c=9;for(const e of k===2?[.35,.7,.95]:[.4,.7,1]){const r=J.r[k]+(J.r[k+1]-J.r[k])*e,s=tip(l*e);c=Math.min(c,sdf(s[0],s[1],s[2])-r*.93)}if(c<0)break}
      A[k]=a;const e=tip(l);ang+=a;q=e}
    out[n[0]]=A}return out;
}
export const rbox=(x,y,z,hx,hy,hz,r)=>{const a=Math.abs(x)-hx+r,b=Math.abs(y)-hy+r,c=Math.abs(z)-hz+r;return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(c,0))+Math.min(Math.max(a,b,c),0)-r};
