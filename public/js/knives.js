// Собственные модели ножей. Клинок смотрит вдоль +X, верх +Y, начало координат у гарды; размеры в метрах.
import * as T from 'three';import {toCreasedNormals,mergeGeometries} from '/addons/utils/BufferGeometryUtils.js';import {pbr} from './tex.js';import {steel} from './viewmats.js';
const V2=(x,y)=>new T.Vector2(x,y),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=x=>x<0?0:x>1?1:x,mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const KM={};
// красное покрытие клинка: свой рисунок из угловатых граней разной густоты и тонкая шлифовка
// кость: ровный тёплый тон, редкие пятна и волоски
function bone(){const W=512,cv=document.createElement('canvas');cv.width=cv.height=W;const g=cv.getContext('2d');let q=19;const R=()=>(q=q*16807%2147483647)/2147483647;g.fillStyle='#8d886b';g.fillRect(0,0,W,W);
  for(let i=0;i<60;i++){const x=R()*W,y=R()*W,r=30+R()*90,a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,R()<.5?'rgba(150,138,104,.16)':'rgba(222,218,200,.18)');a.addColorStop(1,'rgba(180,170,140,0)');g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)}for(let i=0;i<240;i++){g.fillStyle='rgba(104,92,62,.10)';g.fillRect(R()*W,R()*W,3+R()*26,1)}
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,roughness:.42})}
function crimson(c,ro,me,base='#b3282e'){const W=1024,H=660,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');let q=71;const R=()=>(q=q*16807%2147483647)/2147483647;g.fillStyle=base;g.fillRect(0,0,W,H);
  for(let i=0;i<34;i++){const x=R()*W,y=R()*H,l=60+R()*150,w=30+R()*80,a=-.55+R()*.5+(R()<.3?1.5:0),n=4+(R()*2|0);g.save();g.translate(x,y);g.rotate(a);g.beginPath();for(let k=0;k<n;k++){const t=k/n*6.283+R()*.5;g[k?'lineTo':'moveTo'](Math.cos(t)*l,Math.sin(t)*w)}g.closePath();g.fillStyle=['rgba(86,12,18,.62)','rgba(120,20,26,.55)','rgba(214,58,62,.45)','rgba(150,28,34,.6)'][R()*4|0];g.fill();g.restore()}
  for(let i=0;i<900;i++){g.fillStyle=R()<.5?'rgba(0,0,0,.045)':'rgba(255,190,190,.04)';g.fillRect(R()*W,R()*H,40+R()*260,1)}
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({color:c,map:t,metalness:me,roughness:ro})}
// металл: рельеф из тысяч штрихов. satin — шлифовка поперёк клинка, wash — матовое полотно в мелких рисках, coat — зернистое покрытие
const MT={};function grain(kind){if(MT[kind])return MT[kind];const W=512,h=new Float32Array(W*W);let q={satin:31,wash:57,coat:83}[kind];const R=()=>(q=q*16807%2147483647)/2147483647;
  if(kind==='coat')for(let i=0;i<W*W;i++)h[i]=(R()-.5)*1.1;
  for(let i=0,n={satin:15000,wash:5200,coat:700}[kind];i<n;i++){const a=kind==='satin'?Math.PI/2+(R()-.5)*.03:R()*Math.PI,l=kind==='satin'?40+R()*330:5+R()*R()*70,d=(R()-.5)*(kind==='satin'?.62:R()<.06?1.9:.85),c=Math.cos(a),e=Math.sin(a);let x=R()*W,y=R()*W;for(let k=0;k<l;k++){h[((y|0)&511)*W+((x|0)&511)]+=d*Math.min(1,k/6,(l-k)/6);x=(x+c+W)%W;y=(y+e+W)%W}}
  const mk=(f,srgb)=>{const cv=document.createElement('canvas');cv.width=cv.height=W;const g=cv.getContext('2d'),im=g.createImageData(W,W),d=im.data;for(let y=0;y<W;y++)for(let x=0;x<W;x++){const i=y*W+x;f(d,i*4,h[i],h[y*W+(x+1&511)]-h[y*W+(x-1&511)],h[(y+1&511)*W+x]-h[(y-1&511)*W+x]);d[i*4+3]=255}g.putImageData(im,0,0);const t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t};
  return MT[kind]={map:mk((d,i,v)=>{d[i]=d[i+1]=d[i+2]=238+v*9},1),normalMap:mk((d,i,v,a,b)=>{d[i]=128-a*46;d[i+1]=128+b*46;d[i+2]=255}),roughnessMap:mk((d,i,v)=>{d[i]=d[i+2]=255;d[i+1]=196+v*30})}}
const metal=(kind,color,rough,n=.5,o={})=>new T.MeshStandardMaterial({color,metalness:1,roughness:rough,...grain(kind),normalScale:new T.Vector2(n,n),...o});
// гравировка: одна картинка на все ножи, строка на нож. Надписи свои
const MARK=['VOLTLINE','VL-M9  0417','ШТЫК  5841','КЛЫК  Х-9','ЖАЛО  148','VL · 1891','VOLTLINE  104','VL-01'];
function marks(){const cv=document.createElement('canvas');cv.width=512;cv.height=64*MARK.length;const g=cv.getContext('2d');g.fillStyle='#fff';g.font='700 58px "Sofia Sans Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';MARK.forEach((t,i)=>g.fillText(t,256,i*64+34));const t=new T.CanvasTexture(cv);t.anisotropy=8;return new T.MeshStandardMaterial({color:'#17191c',alphaMap:null,map:t,transparent:true,opacity:.72,metalness:.4,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})}
export function knifeMats(){
  const s=(c,m,r)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});
  Object.assign(KM,{KSteel:metal('wash','#858b92',.54),KDark:metal('coat','#5a5e65',.6,.32),KForge:metal('coat','#54575c',.62,.7),KEdge:s('#eef1f3',1,.2),KMark:marks(),KDamask:pbr('damask','#d5d8dd',{roughness:.7}),KG10:pbr('g10','#26282b',{metalness:0}),KTeal:pbr('g10','#2f5f5b',{metalness:0}),KWood:pbr('stockwood','#5a2f1b',{metalness:0,roughness:.62}),KCord:pbr('fabric','#3d3a33',{metalness:0}),KBrass:metal('wash','#86662f',.5,.4),KPin:s('#8fa6bd',1,.25),KFrame:metal('satin','#848a91',.5,.4),KHole:s('#0a0b0c',0,.9),
    KBlack:pbr('g10','#2a2b2f',{roughness:.52,metalness:.72}),KAmber:metal('satin','#d8851c',.42,.35),KTanG:s('#75664f',0,.82),KNight:s('#1d1f23',.35,.5),KTemper:metal('satin','#ffffff',.42,.4,{vertexColors:true}),KPoly:pbr('g10','#2b2f2c',{metalness:0,roughness:.95}),KOlive:pbr('g10','#4a5038',{metalness:0,roughness:.95}),KBlue:pbr('steel','#46759c',{roughness:.5}),KGrind:metal('satin','#bcc1c6',.42,.5),KRed:s('#c4454a',.85,.28),KCrimson:crimson('#d2c6c6',.36,.66,'#b8343a'),KCrimsonB:crimson('#ffffff',.22,.40,'#e8636a'),KBone:bone(),KMold:pbr('g10','#25272b',{metalness:0,roughness:.9}),KWall:new T.MeshStandardMaterial({color:'#9aa0a6',metalness:1,roughness:.35,side:T.DoubleSide}),KInk:new T.MeshStandardMaterial({color:'#1c1210',metalness:.6,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})});
  // клинок отражает ярче всего, покрытия и фурнитура — сдержаннее
  for(const[n,k,g]of[['KSteel',1.45,1],['KGrind',1.5,1.1],['KEdge',1.6,1.2],['KTemper',1.4,1],['KDamask',1.35,.9],['KBlue',1.35,.9],['KCrimson',1.35,.9],['KCrimsonB',1.45,1],['KDark',1.25,.55],['KForge',1.25,.6],['KFrame',1.3,.7],['KPin',1.3,.8],['KBrass',1.3,.7],['KAmber',1.3,.8],['KBlack',1.15,.4]])steel(KM[n],k,g);
}
function boxUV(g,s){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);u[i*2]=(a>b&&a>c?z:x)/s;u[i*2+1]=(b>a&&b>c?z:y)/s}g.setAttribute('uv',new T.BufferAttribute(u,2));return g}
const mesh=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,KM[m]);o.userData.m=m;o.castShadow=true;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
// поперечное сечение: доля пути от обуха к лезвию → половина толщины
const SEC={
  flat:[[0,.7],[.035,1],[.42,1],[.9,.2],[1,0]],
  fuller:[[0,.7],[.035,1],[.12,1],[.17,.5],[.33,.5],[.38,1],[.5,1],[.91,.18],[1,0]],
  dagger:[[0,0],[.09,.22],[.4,.96],[.44,.6],[.56,.6],[.6,.96],[.91,.22],[1,0]],
  claw:[[0,.6],[.04,1],[.34,1],[.88,.22],[1,0]],
  heavy:[[0,.45],[.06,.8],[.10,1],[.52,1],[.56,.94],[.93,.16],[1,0]],
  swedge:[[0,.12],[.1,.55],[.2,1],[.5,1],[.91,.18],[1,0]],
};
// ric — [начало, конец] перехода от толстой пятки к спуску; ful — где дол начинается и сходит на нет; grind — спуск отдельным материалом
function blade(spine,edge,th,sec,{n=64,uv=.07,tone,notch,grind=1,ric,ful}={}){ // spine(s), edge(s) → [x,y]
  const S=SEC[sec],m=S.length,P=[],E=[],B=[],dag=sec==='dagger',pl=x=>ric?sm(ric[0],ric[1],x):1,ring=s=>{const a=spine(s),b=edge(s),t=th*(typeof s==='number'?1-.45*sm(.55,1,s):1),r=[],cut=notch?notch(s)/Math.hypot(a[0]-b[0],a[1]-b[1]):0,v=i=>cut?Math.max(S[i][0],cut+i*.004):S[i][0],kr=pl(a[0]),kf=ful?sm(ful[0],ful[1],a[0])*(1-sm(ful[2],ful[3],a[0])):1,
    h=i=>{let q=S[i][1];if((i===3||i===4)&&(dag||sec==='fuller'))q=mix(1,q,kf);if(i===m-2||(dag&&i===1))q=mix(.88,q,kr);return q};for(let i=0;i<m;i++)r.push([mix(a[0],b[0],v(i)),mix(a[1],b[1],v(i)),t*(cut&&v(i)>S[i][0]?(i?1:.8):h(i))]);for(let i=m-2;i>0;i--)r.push([mix(a[0],b[0],v(i)),mix(a[1],b[1],v(i)),-r[i][2]]);return r},c=2*m-2;
  const R=[];for(let i=0;i<=n;i++)R.push(ring(i/n));
  for(let i=0;i<n;i++)for(let j=0;j<c;j++){const k=(j+1)%c,a=R[i][j],b=R[i][k],d=R[i+1][j],f=R[i+1][k],on=pl((R[i][0][0]+R[i+1][0][0])/2)>.5,e=on&&(j===m-2||j===m-1||(dag&&(j===0||j===c-1))),g=grind&&((on&&(j===m-3||j===m||(dag&&(j===1||j===c-2))))||(!dag&&!notch&&(j===0||j===c-1)));(e?E:g?B:P).push(...a,...b,...d,...d,...b,...f)}
  for(let j=1;j+1<c;j++)P.push(...R[0][0],...R[0][j+1],...R[0][j]);
  const mk=(a,s)=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();g=toCreasedNormals(g,.2);const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)/s;u[i*2+1]=p.getY(i)/s}g.setAttribute('uv',new T.BufferAttribute(u,2));if(tone){const c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)tone(p.getX(i),p.getY(i)).toArray(c,i*3);g.setAttribute('color',new T.BufferAttribute(c,3))}return g};return[mk(P,uv),mk(E,uv),grind&&mk(B,uv)];
}
// bl — часть клинка, которую красит knifepaint.js: 1 — голомень, 2 — спуск
const part=(o,bl)=>{o.userData.bl=bl;return o},addBlade=(o,b,m,gm='KGrind')=>{o.add(part(mesh(b[0],m),1),mesh(b[1],'KEdge'));if(b[2])o.add(part(mesh(b[2],gm),2))};
const spl=pts=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1])),false,'centripetal');return s=>{const p=c.getPoint(cl(s));return[p.x,p.y]}},lin=pts=>s=>{const x=mix(pts[0][0],pts.at(-1)[0],s);for(let i=1;i<pts.length;i++)if(x<=pts[i][0]+1e-9){const a=pts[i-1],b=pts[i],k=(x-a[0])/(b[0]-a[0]||1);return[x,mix(a[1],b[1],k)]}return pts.at(-1)};
// пластина рукояти по контуру, со скруглённой фаской и вырезами
function slab(pts,d,bev,m,z=0,holes=[],curve=true,uv=.07){
  const s=new T.Shape();if(curve){const c=new T.SplineCurve([...pts,pts[0]].map(p=>V2(...p))).getPoints(pts.length*9);s.setFromPoints(c)}else s.setFromPoints(pts.map(p=>V2(...p)));
  for(const h of holes){const p=new T.Path();if(h.length===3)p.absarc(h[0],h[1],h[2],0,Math.PI*2);else{const[x,y,w,r]=h;p.absarc(x+w/2,y,r,-Math.PI/2,Math.PI/2);p.absarc(x-w/2,y,r,Math.PI/2,Math.PI*1.5)}s.holes.push(p)}
  let g=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:4,curveSegments:20});g.translate(0,0,-d/2);g=boxUV(toCreasedNormals(g,.7),uv);return mesh(g,m,0,0,z);
}
// винт: точёная головка и шестилучевой шлиц, z — плоскость накладки со знаком стороны
const STAR=(()=>{const s=new T.Shape();for(let i=0;i<36;i++){const a=i/36*6.28318,r=.80+.20*Math.cos(a*6);s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}return s})();
function bolt(o,x,y,z,r,h=.0010,m='KPin'){const k=Math.sign(z),hd=mesh(new T.LatheGeometry([[0,-.0012],[r,-.0012],[r,h*.55],[r*.84,h],[0,h]].map(p=>V2(...p)),28),m,x,y,z,k*Math.PI/2);hd.geometry=toCreasedNormals(hd.geometry,.4);const st=mesh(new T.ShapeGeometry(STAR),'KHole',x,y,z+k*(h+.00006),0,k<0?Math.PI:0);st.geometry.scale(r*.52,r*.52,1);st.castShadow=false;o.add(hd,st)}
// жгут вдоль кривой: f(t) → [центр, наружу]; rw, rt — полуширина и полутолщина
function strand(f,n,seg,rw,rt,m){const P=[],U=[],I=[],q=V(),b=V();let len=0,pr=null;for(let i=0;i<=n;i++){const t=i/n,[c,u]=f(t),[d]=f(Math.min(1,t+.002)),[e]=f(Math.max(0,t-.002));q.copy(d).sub(e).normalize();b.crossVectors(q,u).normalize();u.crossVectors(b,q);if(pr)len+=c.distanceTo(pr);pr=c;for(let j=0;j<=seg;j++){const a=j/seg*6.28319,x=Math.cos(a)*rw,y=Math.sin(a)*rt;P.push(c.x+b.x*x+u.x*y,c.y+b.y*x+u.y*y,c.z+b.z*x+u.z*y);U.push(len/.02,j/seg*.6)}}
  for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,d=a+seg+1;I.push(a,a+1,d,a+1,d+1,d)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return mesh(g,m)}
// скруглённый прямоугольник в полярном угле: 1 — овал, больше — квадратнее
const sq=(a,p)=>1/Math.pow(Math.pow(Math.abs(Math.cos(a)),p)+Math.pow(Math.abs(Math.sin(a)),p),1/p);
// надпись на клинке с обеих сторон: k — строка MARK, h — высота строки
function mark(o,k,x,y,z,h){for(const s of[-1,1]){const g=new T.PlaneGeometry(h*12,h*1.5),u=g.attributes.uv,n=MARK.length;for(let i=0;i<4;i++)u.setY(i,1-(k+1-u.getY(i))/n);const q=mesh(g,'KMark',x,y,s*(z+.00004),0,s<0?Math.PI:0);q.castShadow=false;q.userData.soft=1;o.add(q)}}
// детали одного материала внутри одной части — в один меш: меньше вызовов отрисовки
export function pack(o){for(const c of[...o.children])if(!c.isMesh)pack(c);const L=new Map();for(const c of o.children)if(c.isMesh&&!c.children.length){const k=c.material.uuid+c.castShadow+!!c.userData.soft+(c.userData.bl||0);L.has(k)?L.get(k).push(c):L.set(k,[c])}
  for(const l of L.values()){const a=l[0],col=a.material.vertexColors,G=l.map(q=>{q.updateMatrix();let g=q.geometry.index?q.geometry.toNonIndexed():q.geometry.clone();for(const n of Object.keys(g.attributes))if(!['position','normal','uv'].includes(n)&&!(col&&n==='color'))g.deleteAttribute(n);if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g.applyMatrix4(q.matrix)}),r=new T.Mesh(l.length>1?mergeGeometries(G):G[0],a.material);r.castShadow=a.castShadow;r.userData={...a.userData};for(const q of l){o.remove(q);q.geometry.dispose()}o.add(r)}return o}
// рукоять-лофт: сечения вдоль X; f(t,a) → [x, полувысота, полуширина, сдвиг по y]
function grip(f,n,seg,m,uv=.06){const P=[],U=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=seg;j++){const a=j/seg*6.28319,[x,h,w,y=0]=f(i/n,a);P.push(x,y+Math.sin(a)*h,Math.cos(a)*w);U.push(x/uv,a*.012/uv)}for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return mesh(g,m)}
// пластина по готовому контуру с вырезами-контурами
function plate(pts,d,bev,m,z=0,holes=[],curve=false,uv=.07){
  const s=new T.Shape();s.setFromPoints(curve?new T.SplineCurve([...pts,pts[0]].map(p=>V2(...p))).getPoints(pts.length*8):pts.map(p=>V2(...p)));for(const h of holes)s.holes.push(new T.Path(h.map(p=>V2(...p))));
  let g=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:4,curveSegments:16});g.translate(0,0,-d/2);g=boxUV(toCreasedNormals(g,.7),uv);return mesh(g,m,0,0,z);
}
// гладкая кривая y(x) по точкам; каждый список — свой участок, на стыке остаётся угол
const byX=(...L)=>{const S=L.map(p=>{const n=p.length,m=p.map((q,i)=>i&&i<n-1?(p[i+1][1]-p[i-1][1])/(p[i+1][0]-p[i-1][0]):i?(p[i][1]-p[i-1][1])/(p[i][0]-p[i-1][0]):(p[1][1]-p[0][1])/(p[1][0]-p[0][0]));return x=>{let i=1;while(i<n-1&&p[i][0]<x)i++;const a=p[i-1],b=p[i],h=b[0]-a[0],k=cl((x-a[0])/h),k2=k*k,k3=k2*k;return a[1]*(2*k3-3*k2+1)+m[i-1]*h*(k3-2*k2+k)+b[1]*(3*k2-2*k3)+m[i]*h*(k3-k2)}});return x=>S[Math.max(0,L.findIndex((p,i)=>x<=p.at(-1)[0]||i===L.length-1))](x)};
const oval=(x,y,l,h)=>{const p=[];for(let i=0;i<=10;i++){const t=-Math.PI/2+Math.PI*i/10;p.push([x+l-h+Math.cos(t)*h,y+Math.sin(t)*h])}for(let i=0;i<=10;i++){const t=Math.PI/2+Math.PI*i/10;p.push([x-l+h+Math.cos(t)*h,y+Math.sin(t)*h])}return p};
const CC=new T.Color(),C2=(a,b,k)=>new T.Color(a).lerp(CC.set(b),cl(k));
// капля-инкрустация на плоскости клинка
function drop(x,y,l,w,r,z,m='KInk'){const s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(l*.35,w*.55,l*.7,w*1.05,l*.92,w*.55);s.absarc(l*.92,0,w*.55,Math.PI/2,-Math.PI/2,true);s.bezierCurveTo(l*.7,-w*1.05,l*.35,-w*.55,0,0);const g=new T.ShapeGeometry(s,10);if(z<0)g.scale(1,1,-1).index&&g.setIndex([...g.index.array].reverse());const o=mesh(boxUV(g,.07),m,x,y,z,0,0,r);o.castShadow=false;return o}
// кольцо, лежащее в плоскости ножа
const ring=(R,r,m,x,y,z=0)=>mesh(new T.TorusGeometry(R,r,16,44),m,x,y,z);
// зубья по обуху, доля длины s: n зубьев между a и b глубиной d; у зуба ровная площадка, крутой срез и косой подъём
const saw=(a,b,n,d)=>s=>{if(s<=a||s>=b)return 0;const k=((s-a)/(b-a)*n)%1;return d*(k<.40?0:k<.50?(k-.40)/.10:k<.72?1:(1-k)/.28)};
// сквозные окна в клинке: [x, y, полудлина, радиус, угол]. Материал не рисуется внутри окна, стенку даёт трубка
export function cutWin(mt,H){const was=mt.onBeforeCompile,key=mt.customProgramCacheKey?.()||'';mt.onBeforeCompile=q=>{was?.call(mt,q);q.uniforms.wH={value:H.map(h=>new T.Vector4(h[0],h[1],h[2]-h[3],h[3]))};q.uniforms.wA={value:H.map(h=>h[4]||0)};q.vertexShader='varying vec3 vWP;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;');
    q.fragmentShader=`varying vec3 vWP;uniform vec4 wH[${H.length}];uniform float wA[${H.length}];\n`+q.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nfor(int i=0;i<${H.length};i++){vec2 p=vWP.xy-wH[i].xy;float c=cos(wA[i]),s=sin(wA[i]);p=vec2(p.x*c+p.y*s,p.y*c-p.x*s);p.x-=clamp(p.x,-wH[i].z,wH[i].z);if(dot(p,p)<wH[i].w*wH[i].w)discard;}`)};mt.customProgramCacheKey=()=>'win'+H.length+(key.length<9?key:'');return mt}
function windows(o,b,m,H,half,gm='KGrind'){
  for(const[g,k,bl]of[[b[0],m,1],[b[2],gm,2]]){if(!g)continue;const M=mesh(g,k);M.material=cutWin(KM[k].clone(),H);M.userData.bl=bl;M.userData.win=H;o.add(M)}o.add(mesh(b[1],'KEdge'));
  for(const[x,y,l,r,a=0]of H){const P=oval(0,0,l,r),g=new T.BufferGeometry(),p=[],N=P.length,w=half(x,y);for(let i=0;i<N;i++){const u=P[i],v=P[(i+1)%N];p.push(u[0],u[1],w,u[0],u[1],-w,v[0],v[1],w,v[0],v[1],w,u[0],u[1],-w,v[0],v[1],-w)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();const q=mesh(g,'KWall',x,y,0,0,0,a);q.userData.m=null;q.castShadow=false;o.add(q)}
}
// тело рукояти между верхней и нижней кривой: w(t,v,x,y) — полуширина, v от верха 0 до низа 1
function shell(top,bot,w,n,k,m,map=(x,y)=>[x,y],uv=.05){
  const R=[],P=[];for(let i=0;i<=n;i++){const t=i/n,a=top(t),b=bot(t),r=[];for(let j=0;j<=k;j++){const v=j/k,x=mix(a[0],b[0],v),y=mix(a[1],b[1],v);r.push([...map(x,y),w(t,v,x,y)])}for(let j=k-1;j>0;j--)r.push([r[j][0],r[j][1],-r[j][2]]);R.push(r)}
  const c=2*k;for(let i=0;i<n;i++)for(let j=0;j<c;j++){const q=(j+1)%c;P.push(...R[i][j],...R[i][q],...R[i+1][j],...R[i+1][j],...R[i][q],...R[i+1][q])}for(const[r,d]of[[R[0],1],[R[n],0]])for(let j=1;j+1<c;j++)P.push(...r[0],...r[d?j+1:j],...r[d?j:j+1]);
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();
  // обход мог получиться изнанкой наружу: проверяем знак объёма
  let vol=0;for(let i=0;i<P.length;i+=9)vol+=P[i]*(P[i+4]*P[i+8]-P[i+5]*P[i+7])-P[i+1]*(P[i+3]*P[i+8]-P[i+5]*P[i+6])+P[i+2]*(P[i+3]*P[i+7]-P[i+4]*P[i+6]);if(vol<0){for(let i=0;i<P.length;i+=9)for(let e=0;e<3;e++){const q=P[i+3+e];P[i+3+e]=P[i+6+e];P[i+6+e]=q}g.setAttribute('position',new T.Float32BufferAttribute(P,3))}
  return mesh(boxUV(toCreasedNormals(g,.85),uv),m);
}
// эскиз → система ножа: O — начало у гарды, a — наклон рукояти, k — масштаб
const sketch=(ox,oy,a,k,dy=0)=>(px,py)=>{const c=Math.cos(a),s=Math.sin(a),x=px-ox,y=py-oy;return[-(x*c+y*s)*k,(x*s-y*c)*k+dy]};
const SERP_DY=-.0146; // сдвиг, чтобы середина рукояти легла в ладонь
const circle=(x,y,r,n=48)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*6.28318)*r,y+Math.sin(i/n*6.28318)*r]);
export const KNIFE={
  blade(o){ // штык: узкий клинок с долом, крестовина поперёк с кольцом под ствол, накладки на винтах, пята с защёлкой
    const L=.158,sy=byX([[0,.0112],[.05,.0114],[.100,.0112],[.112,.0106]],[[.112,.0106],[.130,.0060],[.146,.0030],[L,.0012]]),ey=byX([[0,-.0108],[.004,-.0114],[.09,-.0118],[.118,-.0104],[.142,-.0056],[L,.0008]]);
    addBlade(o,blade(s=>[s*L,sy(s*L)],s=>[s*L,ey(s*L)],.0029,'fuller',{n:120,ric:[.008,.013],ful:[.014,.024,.104,.120]}),'KSteel');mark(o,2,.0290,-.0030,.0029,.0034);
    const G=[],arc=(cx,cy,r,a,b,n)=>{for(let i=0;i<=n;i++){const t=mix(a,b,i/n);G.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r])}};arc(0,.0305,.0116,-1.0,Math.PI+1.0,36);G.push([-.0060,.0165],[-.0088,.0110],[-.0094,-.0060],[-.0076,-.0170],[-.0052,-.0212]);arc(0,-.0222,.0042,Math.PI+.3,2*Math.PI-.3,10);G.push([.0052,-.0212],[.0076,-.0170],[.0094,-.0060],[.0088,.0110],[.0060,.0165]);
    const g=plate(G,.0036,.0012,'KDark',0,[circle(0,.0305,.0084)]);g.rotation.y=Math.PI/2;g.position.x=-.0036;o.add(g);
    const RR=(a,p=2.9)=>sq(a,p);o.add(grip((t,a)=>[-.0060-t*.0042,(.0126-.0006*t)*RR(a),(.0106-.0004*t)*RR(a)],3,44,'KDark',.07));
    // накладки: девять косых канавок по бокам, шов сверху и снизу
    o.add(grip((t,a)=>{const x=-.0095-t*.0955,f=(t*11.5+.35*Math.sin(a)*Math.sign(Math.cos(a)))%1,side=sm(.30,.52,Math.abs(Math.cos(a)))*sm(.05,.09,t)*(1-sm(.91,.95,t)),gr=(1-sm(.06,.20,Math.abs(f-.5)))*side,seam=1-sm(.02,.07,Math.abs(Math.cos(a))),b=.0117+.0013*Math.sin(t*3.14)-.0010*gr-.0007*seam;return[x,b*1.05*RR(a),b*.86*RR(a)]},170,60,'KPoly',.05));
    for(const z of[-1,1])for(const x of[-.0185,-.0955])bolt(o,x,0,z*(x>-.05?.0107:.0104),.0032,.0008,'KDark');
    o.add(plate([[-.1050,-.0128],[-.1190,-.0142],[-.1255,-.0100],[-.1265,.0060],[-.1215,.0132],[-.1050,.0128]],.0148,.0022,'KDark'));for(const z of[-1,1]){o.add(mesh(new T.CylinderGeometry(.0040,.0044,.0014,28),'KFrame',-.1155,-.0010,z*.0100,Math.PI/2),mesh(new T.CylinderGeometry(.0026,.0026,.0004,24),'KHole',-.1155,-.0010,z*.0108,Math.PI/2))}o.add(plate([[-.1282,.0016],[-.1180,.0020],[-.1180,.0066],[-.1282,.0062]],.0060,.0003,'KHole'));
  },
  tesak(o){ // М9: широкий клинок со срезанным острием, зубья по обуху, окно у острия, кольцо под ствол
    const L=.172,sy=byX([[0,.0160],[.05,.0162],[.092,.0160]],[[.092,.0160],[.112,.0118],[.135,.0076],[.155,.0046],[L,.0022]]),ey=byX([[0,-.0152],[.0155,-.0152]],[[.0155,-.0152],[.0185,-.0168],[.075,-.0172],[.108,-.0164],[.134,-.0128],[.155,-.0066],[L,.0018]]);
    windows(o,blade(s=>[s*L,sy(s*L)],s=>[s*L,ey(s*L)],.0031,'heavy',{n:460,notch:saw(.016/L,.090/L,8,.0044),ric:[.0165,.0205]}),'KDark',[[.1170,.0022,.0056,.0032,-.12]],()=>.0030);mark(o,1,.0270,-.0010,.0031,.0036);
    // крестовина стоит поперёк клинка, кольцо надевается на ствол
    const G=[],arc=(cx,cy,r,a,b,n)=>{for(let i=0;i<=n;i++){const t=mix(a,b,i/n);G.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r])}};arc(0,.0372,.0138,-1.05,Math.PI+1.05,40);G.push([-.0072,.0190],[-.0098,.0120],[-.0104,-.0040],[-.0086,-.0170]);arc(0,-.0235,.0070,Math.PI,2*Math.PI,16);G.push([.0086,-.0170],[.0104,-.0040],[.0098,.0120],[.0072,.0190]);
    const g=plate(G,.0040,.0012,'KDark',0,[circle(0,.0372,.0102)]);g.rotation.y=Math.PI/2;g.position.x=-.0040;o.add(g);o.add(plate([[.0000,-.0300],[.0062,-.0318],[.0082,-.0294],[.0068,-.0268],[.0000,-.0244]],.0076,.0012,'KDark'));
    // рукоять: шесть широких поясов с продольной насечкой
    o.add(grip((t,a)=>{const n=t*6,f=n-Math.floor(n),d=Math.min(f,1-f),gr=n<.4||n>5.6?0:1-sm(.03,.10,d),e=sm(0,.03,t)*(1-sm(.97,1,t)),b=.0131+.0011*Math.sin(t*3.14)-.0013*gr+.00045*Math.sign(Math.sin(a*16))*sm(.14,.2,d)*(Math.abs(Math.cos(a))>.35?1:0)*e;return[-.0075-t*.0985,b*1.06,b*.97]},168,84,'KMold',.024));
    o.add(mesh(new T.LatheGeometry([[0,-.0052],[.0132,-.0050],[.0146,-.0038],[.0146,.0020],[.0136,.0034],[0,.0036]].map(p=>V2(...p)),48),'KDark',-.1108,0,0,0,0,-Math.PI/2));o.add(mesh(new T.CylinderGeometry(.0030,.0030,.0016,6),'KHole',-.1148,0,0,0,0,Math.PI/2));
    for(const z of[-1,1])o.add(mesh(new T.BoxGeometry(.0052,.0068,.0030),'KDark',-.1080,0,z*.0142));
  },
  ostov(o){ // остов: широкий клинок, чёрная плоская рукоять с кольцом под палец и тремя окнами, каждое меньше прошлого
    const L=.104,sy=byX([[-.004,.0150],[.012,.0158],[.034,.0156]],[[.034,.0156],[.054,.0124],[.078,.0066],[.094,.0008],[L,-.0046]]),ey=byX([[-.004,-.0176],[.004,-.0184],[.040,-.0192],[.064,-.0176],[.084,-.0134],[.097,-.0084],[L,-.0048]]),tone=(x,y)=>{const k=cl((x-.012+(y+.004)*.9)/.062);return C2('#454d57','#6d93a1',sm(0,.45,k)).lerp(CC.set('#dfe9ec'),sm(.4,1,k))};
    addBlade(o,blade(s=>{const x=mix(-.004,L,s);return[x,sy(x)]},s=>{const x=mix(-.004,L,s);return[x,ey(x)]},.0024,'heavy',{n:110,tone,ric:[.004,.011]}),'KTemper');
    for(const z of[-1,1])bolt(o,.0125,.0070,z*.0026,.0040,.0018,'KBlack');mark(o,0,.0330,.0050,.0024,.0034);
    const out=[[-.0040,.0132],[-.0120,.0180],[-.0230,.0180],[-.0360,.0134],[-.0520,.0122],[-.0700,.0106],[-.0880,.0082],[-.0985,.0062],[-.1010,.0078],[-.1048,.0068],[-.1105,.0010],[-.1130,-.0070],[-.1095,-.0142],[-.1010,-.0166],[-.0900,-.0152],[-.0760,-.0128],[-.0620,-.0112],[-.0500,-.0120],[-.0420,-.0162],[-.0320,-.0212],[-.0200,-.0226],[-.0080,-.0190],[-.0005,-.0130],[.0016,-.0060],[.0010,.0050]];
    const H=[[-.0228,-.0025,.0168],[-.0535,.0004,.0060],[-.0715,-.0010,.0046],[-.0865,-.0030,.0034]],hs=(g,k=0)=>H.slice(k).map(([x,y,r])=>circle(x,y,r+g)),back=[[-.0436,.0128],...out.filter(q=>q[0]<-.045),[-.0436,-.0156]],mid=out.map(([x,y])=>[mix(x,-.055,.014),mix(y,-.001,.06)]);
    o.add(plate(out,.0042,.0009,'KMold',0,hs(0),true,.024)); // кольцо тонкое, накладки начинаются за ним
    for(const z of[-1,1]){o.add(plate(back,.0026,.0010,'KMold',z*.0044,hs(0,1),true,.024));for(const[x,y]of[[-.0465,.0088],[-.0960,.0000]])bolt(o,x,y,z*.0066,.0021,.0007,'KDark')}
    o.add(plate(mid,.0036,.0002,'KFrame',0,hs(-.0003),true));
  },
  sharnir(o){ // шарнир: складной нож с плавником. Клинок уходит в рукоять лезвием вперёд; bl — клинок
    const py=-.0010,L=.104,sy=byX([[.004,.0088],[.024,.0112],[.050,.0114],[.076,.0070],[.092,.0020],[L,-.0044]]),ey=byX([[.004,-.0082],[.016,-.0090],[.046,-.0116],[.074,-.0112],[.092,-.0084],[L,-.0046]]);
    const out=[[.0100,.0040],[.0082,.0092],[.0010,.0122],[-.0180,.0140],[-.0460,.0152],[-.0760,.0128],[-.0980,.0072],[-.1130,-.0020],[-.1180,-.0104],[-.1125,-.0158],[-.1010,-.0142],[-.0820,-.0082],[-.0600,-.0070],[-.0400,-.0100],[-.0200,-.0122],[-.0060,-.0116],[.0060,-.0092],[.0100,-.0040]],ins=(g)=>out.map(([x,y])=>{const c=-.052,m=.002;return[c+(x-c)*(1-g/.06),m+(y-m)*(1-g/.0125)]});
    const slotA=Array.from({length:3},(_,i)=>oval(-.034-i*.019,.0036-i*.0010,.0062,.0021));
    for(const z of[-1,1]){o.add(plate(out,.0014,.0003,'KFrame',z*.0032,[],true));o.add(plate(ins(.0008),.0030,.0012,'KTeal',z*.0058,slotA,true));for(const h of slotA)o.add(plate(h.map(([x,y])=>[x,y]),.0010,.0002,'KAmber',z*.0050));o.add(mesh(new T.TorusGeometry(.0056,.0007,10,36),'KAmber',0,py,z*.0076));bolt(o,0,py,z*.0076,.0050,.0011,'KFrame');for(const[x,y]of[[-.0230,-.0070],[-.0960,-.0045]])bolt(o,x,y,z*.0084,.0022,.0006,'KFrame')}
    o.add(plate([[-.0140,.0126],[-.0460,.0140],[-.0760,.0117],[-.0970,.0064],[-.1120,-.0030],[-.1090,-.0058],[-.0950,.0034],[-.0750,.0082],[-.0460,.0104],[-.0140,.0092]],.0052,.0003,'KAmber',0,[],true));
    o.add(plate([[-.0560,.0070],[-.1010,.0010],[-.1105,-.0030],[-.1095,-.0070],[-.1000,-.0032],[-.0550,.0036]],.0010,.0004,'KFrame',.0098,[],true),mesh(new T.CylinderGeometry(.0024,.0024,.0032,18),'KFrame',-.1040,-.0018,.0088,Math.PI/2));
    const bl=new T.Group();bl.name='bl';bl.position.set(0,py,0);o.add(bl);const b=new T.Group();b.position.set(0,-py,0);bl.add(b);addBlade(b,blade(s=>{const x=mix(.004,L,s);return[x,sy(x)]},s=>{const x=mix(.004,L,s);return[x,ey(x)]},.0022,'flat',{n:90,ric:[.0255,.0305]}),'KSteel');mark(b,6,.0500,.0060,.0022,.0028);
    b.add(plate([[.0070,.0098],[.0070,-.0086],[.0010,-.0090],[-.0010,-.0150],[-.0050,-.0190],[-.0098,-.0184],[-.0082,-.0130],[-.0076,-.0060],[-.0080,.0020],[-.0050,.0078],[.0010,.0098]],.0030,.0005,'KSteel',0,[],true));
    for(const z of[-1,1])b.add(mesh(new T.CylinderGeometry(.0030,.0032,.0022,22),'KAmber',.0195,.0066,z*.0030,Math.PI/2));
  },
  klyk(o){ // тёмный клинок со скошенным остриём и двумя гранями спуска, насечка на обухе, рукоять в шнуре вперехлёст
    const L=.128;addBlade(o,blade(lin([[0,.0145],[L*.55,.0145],[L,.0128]]),lin([[0,-.0135],[.004,-.0145],[L*.74,-.0145],[L,.0126]]),.0027,'flat',{n:256,ric:[.0085,.0125],notch:s=>{const x=s*L;return x>.010&&x<.034?.0011*(Math.sin((x-.010)/.0024*6.283-1.57)>0?1:0):0}}),'KDark');mark(o,3,.0300,.0060,.0027,.0036);
    o.add(plate([[-.0068,-.0200],[-.0040,-.0228],[.0002,-.0222],[.0020,-.0170],[.0020,.0150],[.0004,.0184],[-.0040,.0192],[-.0068,.0165]],.0118,.0016,'KDark'));for(const z of[-1,1])for(const y of[-.0105,0,.0105])o.add(mesh(new T.BoxGeometry(.0056,.0012,.0008),'KHole',-.0024,y,z*.0074));
    const hh=t=>.0112+.0014*Math.sin(t*3.14),ww=t=>.0078+.0005*Math.sin(t*3.14),X=t=>-.0095-t*.0975,at=(t,a,k)=>{const q=sq(a,2.5),y=Math.sin(a)*(hh(t)*q+k),z=Math.cos(a)*(ww(t)*q+k);return[V(X(t),y,z),V(0,Math.sin(a)/hh(t),Math.cos(a)/ww(t)).normalize()]};
    o.add(grip((t,a)=>[X(t),hh(t)*sq(a,2.5),ww(t)*sq(a,2.5)],24,36,'KG10',.03));
    const N=5.5;for(const d of[-1,1])for(const st of[0,Math.PI])o.add(strand(t=>at(t,st+d*t*N*6.28319,.0011+.0005*d*Math.cos(t*N*4*Math.PI)*(st?-1:1)),190,8,.0024,.0012,'KCord'));
    for(const[x,l]of[[-.0062,.0042],[-.1050,.0036]])o.add(grip((t,a)=>[x-t*l,.0134*sq(a,2.6),.0102*sq(a,2.6)],2,40,'KDark',.05));
    o.add(plate([[-.1070,-.0132],[-.1190,-.0142],[-.1262,-.0086],[-.1290,.0010],[-.1262,.0098],[-.1190,.0140],[-.1070,.0132]],.0098,.0022,'KDark',0,[circle(-.1180,0,.0036,32)]));for(const z of[-1,1])o.add(mesh(new T.TorusGeometry(.0039,.0006,8,30),'KFrame',-.1180,0,z*.0070));
    const c=new T.CatmullRomCurve3([V(-.1180,0,.007),V(-.128,-.012,.004),V(-.133,-.035,.002),V(-.127,-.052,-.002),V(-.121,-.036,-.004),V(-.12,-.012,-.006),V(-.1180,0,-.007)]);o.add(mesh(new T.TubeGeometry(c,40,.0016,8),'KCord'));
  },
  zhalo(o){ // кинжал: узкий обоюдоострый клинок с тёмным долом, изогнутая гарда с шишками, витая рукоять с проволокой, гранёная пята
    const L=.148,w=s=>.0135*(1-.12*s)*(1-sm(.72,1.02,s))+.0004;addBlade(o,blade(s=>[s*L,w(s)],s=>[s*L,-w(s)],.0034,'dagger',{n:110,ric:[.0065,.0105],ful:[.011,.020,.088,.106]}),'KSteel');mark(o,4,.0230,0,.0022,.0034);
    const gp=[[0,-.0350],[.0026,-.0345],[.0040,-.0325],[.0036,-.0302],[.0024,-.0288],[.0026,-.0270],[.0034,-.0190],[.0046,-.0100],[.0058,-.0050],[.0060,0]],gg=new T.LatheGeometry([...gp,...gp.slice(0,-1).reverse().map(([a,b])=>[a,-b])].map(p=>V2(...p)),28),P=gg.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i);P.setX(i,P.getX(i)*.82+Math.pow(Math.abs(y)/.035,2)*.0062);P.setZ(i,P.getZ(i)*1.18)}gg.computeVertexNormals();o.add(mesh(gg,'KBrass',-.0040,0,0));
    o.add(plate([[-.0070,-.0100],[.0016,-.0086],[.0052,0],[.0016,.0086],[-.0070,.0100]],.0080,.0012,'KBrass'));
    const rb=t=>.0092+.0026*Math.sin(t*3.14),X=t=>-.0095-t*.0900;o.add(grip((t,a)=>{const q=Math.cos((a+t*13)*3)*.5+.5,r=rb(t)+.0016*Math.pow(q,.7);return[X(t),r,r*.94]},150,54,'KG10',.04));
    for(const k of[0,1,2])o.add(strand(t=>{const a=(1+2*k)*Math.PI/3-t*13,r=rb(t)+.0004;return[V(X(t),Math.sin(a)*r,Math.cos(a)*r*.94),V(0,Math.sin(a),Math.cos(a))]},70,6,.0008,.0008,'KBrass'));
    for(const[x,l]of[[-.0068,1],[-.0985,-1]])o.add(mesh(new T.LatheGeometry([[.0070,-.0022],[.0104,-.0020],[.0112,-.0008],[.0104,.0004],[.0108,.0014],[.0100,.0024],[.0070,.0024]].map(p=>V2(...p)),40),'KBrass',x-.0010,0,0,0,0,l*Math.PI/2));
    const pm=new T.LatheGeometry([[0,-.0125],[.0062,-.0120],[.0082,-.0085],[.0128,-.0030],[.0132,.0010],[.0098,.0070],[.0052,.0098],[.0044,.0112],[.0056,.0128],[.0040,.0148],[0,.0150]].map(p=>V2(...p)),10);o.add(mesh(toCreasedNormals(pm,.3),'KBrass',-.1125,0,0,0,0,-Math.PI/2));
  },
  kochevnik(o){ // тяжёлый изогнутый клинок: кованое полотно, светлый спуск, вырез у пятки; деревянные накладки, кольца, стальной затыльник
    const sp=spl([[0,.0135],[.05,.0165],[.088,.014],[.125,0],[.158,-.0215],[.1765,-.0405]]),e0=spl([[0,-.0125],[.034,-.0105],[.068,-.021],[.105,-.0405],[.145,-.0495],[.1765,-.0408]]),ed=s=>{const p=e0(s);return[p[0],p[1]+.0046*Math.exp(-Math.pow((p[0]-.0128)/.0013,2))]};addBlade(o,blade(sp,ed,.0038,'fuller',{n:230,ric:[.0165,.0205],ful:[.016,.030,.118,.142]}),'KForge');mark(o,5,.0300,-.0005,.0038,.0036);
    const sc=[[-.0145,-.0133],[-.034,-.0145],[-.062,-.0112],[-.088,-.0135],[-.1030,-.0192],[-.1096,-.0175],[-.1096,.0110],[-.1030,.0144],[-.076,.0142],[-.04,.0158],[-.0145,.0148]];
    for(const z of[-1,1])o.add(plate(sc,.0062,.0030,'KWood',z*.0052,[],true,.09));
    o.add(slab([[-.008,-.0115],[-.034,-.0135],[-.062,-.0102],[-.088,-.0125],[-.107,-.0202],[-.116,-.016],[-.115,.004],[-.108,.0135],[-.076,.0132],[-.04,.0148],[-.008,.0132]],.0042,.0004,'KSteel'));
    // кольца на середине рукояти, затыльник по контуру дерева
    for(const x of[-.0480,-.0520])o.add(grip((t,a)=>[x-.0008+t*.0016,.0137*sq(a,2.6)+.0004,.0116*sq(a,2.6)+.0003,.0012],2,40,'KBrass',.05));
    o.add(plate([[-.1090,-.0212],[-.1130,-.0214],[-.1185,-.0165],[-.1192,-.0030],[-.1178,.0080],[-.1135,.0146],[-.1090,.0152]],.0150,.0024,'KDark'));o.add(mesh(new T.LatheGeometry([[0,-.0010],[.0040,-.0010],[.0044,.0004],[.0030,.0018],[0,.0022]].map(p=>V2(...p)),24),'KBrass',-.1202,-.0030,0,0,0,Math.PI/2));
    o.add(plate([[-.0142,-.0160],[-.0020,-.0172],[.0030,-.0150],[.0040,-.0020],[.0030,.0150],[-.0020,.0176],[-.0142,.0168]],.0140,.0028,'KDark'));for(const x of[-.0112,-.0085])o.add(plate([[x-.0005,-.0166],[x+.0005,-.0166],[x+.0005,.0174],[x-.0005,.0174]],.0196,.0002,'KBrass'));
    for(const x of[-.030,-.070,-.095])for(const z of[-1,1]){const y=x<-.09?-.003:0;o.add(mesh(new T.CylinderGeometry(.0033,.0033,.0010,26),'KBrass',x,y,z*.0112,Math.PI/2),mesh(new T.CylinderGeometry(.0022,.0022,.0011,24),'KHole',x,y,z*.0112,Math.PI/2),mesh(new T.CylinderGeometry(.0011,.0011,.0013,18),'KPin',x,y,z*.0112,Math.PI/2))}
  },
  serp(o){ // серп: клинок по снятым точкам — обух, спуск, лезвие и пятка заданы кривыми, зубья глубиной выреза. a — точки клинка, b — рукояти
    const K=.00045,M=sketch(298,146,.873,K,SERP_DY),a=(x,y)=>M(x/5,y/5),b=(x,y)=>M(270+x/4,70+y/4),k=.385;
    const sp=byX([[2,540],[18,502],[58,446],[130,381],[200,330],[300,275],[400,235],[500,207],[600,190],[700,181],[800,178],[900,184],[1000,195],[1100,210],[1168,225],[1243,245],[1313,266],[1392,292],[1445,318],[1540,362],[1610,403],[1660,436]]),
      ed=byX([[2,540.6],[40,511],[100,488],[200,470],[300,463],[400,462],[500,464],[600,472],[700,485],[800,503],[900,527],[1000,558],[1100,592],[1200,635],[1330,698]],[[1330,698],[1362,738],[1395,778],[1418,842],[1445,910],[1480,970],[1510,995],[1560,1002]]),
      gr=byX([[2,540.3],[28,498],[95,449],[200,404],[340,362],[450,354],[600,356],[700,367],[800,383],[900,402],[1000,425],[1100,453],[1200,487],[1300,525],[1400,576]]),
      cutAt=x=>{for(const[x0,x1,d]of[[1165,1243,46],[1240,1313,46],[1310,1392,42],[1388,1445,50]])if(x>x0&&x<x1)return d*(1-(x-x0)/(x1-x0));return x>1538?Math.max(0,x>1610?0:66*(1610-x)/72):x>1488&&x<=1538?0:0};
    const meet=(f,u,x1)=>{let l=2,h=x1;for(let q=0;q<26;q++){const m=(l+h)/2;if(m+(f(m)-435)*k<u)l=m;else h=m}return[(l+h)/2,f((l+h)/2)]};
    const rows=u=>{const A=meet(sp,u,1658),E=meet(ed,u,1558),x=A[0],hl=u>1437,G=hl?[E[0]+14*k,E[1]-14]:meet(gr,u,1400),c=cutAt(x),t=.0028*(1-.55*sm(420,0,x)),w=Math.min(77,(G[1]-A[1])*.6),y0=A[1]+c,at=y=>[Math.min(1652,u-(y-435)*k),y];
      const y1=Math.max(y0+3,A[1]+w),y3=hl?E[1]-5:mix(E[1],G[1],.13);return[[...at(y0),t*mix(.5,1,cl(c/Math.max(8,w)))],[...at(Math.min(y1,G[1]-.2)),t],[...at(G[1]),t],[...at(y3),t*(hl?.86:.20)],[...at(E[1]),hl?t*.55:0]]};
    const us=[];for(let i=0;i<=560;i++)us.push(mix(42.6,1436.5,i/560));for(let i=0;i<=70;i++)us.push(mix(1437.5,1756,i/70));
    const F=[],B=[],E=[],R=us.map(rows).map(r=>[...r.map(([x,y,z])=>[...a(x,y),z,x/1700,y/1100]),...r.slice().reverse().map(([x,y,z])=>[...a(x,y),-z,x/1700,y/1100])]);
    for(let i=0;i+1<R.length;i++)for(let j=0;j<10;j++){const q=(j+1)%10,hl=us[i]>=1437;(!hl&&(j===2||j===6)?B:!hl&&(j===3||j===5)?E:F).push(R[i][j],R[i+1][j],R[i][q],R[i+1][j],R[i+1][q],R[i][q])}
    const mk=l=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(l.flatMap(p=>p.slice(0,3)),3));g.setAttribute('uv',new T.Float32BufferAttribute(l.flatMap(p=>[p[3],1-p[4]]),2));g.computeVertexNormals();return toCreasedNormals(g,.085)};
    windows(o,[mk(F),mk(E),mk(B)],'KCrimson',[[1128,370,34],[1240,398,38],[1355,440,45]].map(([x,y,r])=>[...a(x,y),r/5*K,r/5*K]),()=>.00275,'KCrimsonB');
    // рукоять: верх и низ накладок, перед — дугой, у кольца накладка обнимает его сверху
    const C=p=>spl(p.map(q=>b(...q))),top=C([[235,68],[270,130],[310,205],[370,275],[435,340],[520,405],[600,465],[660,520],[710,585],[770,667],[830,748],[880,832],[915,910],[940,985],[952,1045]]),bot=C([[148,518],[180,505],[236,484],[285,496],[332,515],[380,558],[418,615],[448,680],[477,752],[540,796],[607,838],[648,890],[672,945],[676,1010],[662,1080],[645,1145]]),front=C([[235,68],[186,120],[155,190],[135,260],[122,330],[120,390],[130,450],[148,518]]);
    const near=(f,p)=>{let m=0,d=9;for(let i=0;i<=600;i++){const q=f(i/600),e=Math.hypot(q[0]-p[0],q[1]-p[1]);if(e<d){d=e;m=i/600}}return m},t1=near(top,b(435,340)),b1=near(bot,b(332,515)),t2=near(top,b(770,667)),b2=near(bot,b(607,838)),run=(f,u,v,n)=>Array.from({length:n+1},(_,i)=>f(mix(u,v,i/n))),e=.004;
    const ringArc=[];for(let i=0;i<=26;i++){const t=mix(-.47,-Math.PI-.21,i/26);ringArc.push(b(797+Math.cos(t)*116,1115+Math.sin(t)*116))}
    const seg=[[...run(front,0,1,18),...run(bot,.02,b1-e,16),...run(top,t1-e,.02,16)],[...run(bot,b1+e,b2-e,22),...run(top,t2-e,t1+e,22)],[...run(top,t2+e,1,22),...ringArc,...run(bot,1,b2+e,20)]];
    for(const z of[-1,1]){for(const g of seg)o.add(plate(g,.0044,.0020,'KBone',z*.0050,[],false,.06));
      for(const[u,v]of[[b1,t1],[b2,t2]]){const p=bot(u),q=top(v),l=Math.hypot(q[0]-p[0],q[1]-p[1]);o.add(mesh(new T.BoxGeometry(l*.985,.0013,.0080),'KBrass',(p[0]+q[0])/2,(p[1]+q[1])/2,z*.0051,0,0,Math.atan2(q[1]-p[1],q[0]-p[0])))}
      for(const[x,y]of[[238,187],[312,351],[207,420],[473,489],[665,697],[839,855],[727,906]]){const[u,v]=b(x,y);o.add(mesh(new T.CylinderGeometry(.0019,.0021,.0007,20),'KBrass',u,v,z*.0093,Math.PI/2))}
      const[u,v]=b(568,604);o.add(mesh(new T.CylinderGeometry(.0048,.0049,.0007,36),'KHole',u,v,z*.0093,Math.PI/2));for(let i=0;i<6;i++){const t=i*Math.PI/3;const q=mesh(new T.CylinderGeometry(.00125,.00125,.0004,16),'KBrass',u+Math.cos(t)*.0027,v+Math.sin(t)*.0027,z*.0098,Math.PI/2);o.add(q)}}
    o.add(plate([...run(front,.04,.98,16),...run(bot,.02,1,60),...ringArc.slice().reverse(),...run(top,1,.02,50)],.0044,.0006,'KRed'));
    const[cx,cy]=b(794,1118);o.add(plate(circle(cx,cy,.0186,64),.0066,.0016,'KRed',0,[circle(cx,cy,.0130,64)]));
  },
  kerambit(o){ // керамбит: длинный воронёный коготь со светлым спуском, гарда-крыло у мизинца, чёрная рукоять с выемками, гладкое кольцо
    const K=.00029,M=sketch(420,172,.977,K,-.0165),C=p=>spl(p.map(q=>M(...q))),SP=[[486,150],[450,108],[398,75],[334,49],[262,36],[190,36],[122,49],[56,71],[-10,99]],ED=[[402,262],[388,222],[354,180],[304,142],[246,115],[184,98],[120,90],[56,89],[-10,99.6]],sp=C(SP),ed=C(ED);
    // тон: воронёная сталь, вдоль выпуклой стороны — шлифованная полоса, она сужается к острию
    const back=byX(SP.map(q=>[-q[0],q[1]])),c0=Math.cos(.977),s0=Math.sin(.977),raw=(u,v)=>{const X=-u/K,Y=(v+.0165)/K;return[420+X*c0+Y*s0,172+X*s0-Y*c0]};
    addBlade(o,blade(sp,ed,.0030,'claw',{n:120,tone:(u,v)=>{const[x,y]=raw(u,v),d=y-back(-x);return C2(C2('#141b25','#33414f',sm(10,90,d)),'#7f8993',.9*sm(60,330,x)*(1-sm(20,34,d)))}}),'KTemper','KTemper');
    const top=spl([[448,102],[478,110],[498,144],[522,178],[557,204],[592,224],[634,268],[670,322],[702,378],[724,420],[724,462]]),bot=spl([[374,268],[398,300],[428,268],[478,268],[512,315],[548,324],[572,352],[578,388],[606,394],[616,428],[618,470]]);
    const jm=(t,a,b,n)=>t>a&&t<b?Math.max(0,Math.sin((t-a)/(b-a)*n*Math.PI*2))*4.2:0,tj=t=>{const p=top(t),j=jm(t,.10,.34,8);return[p[0]-j*.55,p[1]+j*.8]};
    const SC=[[536,262,36,27,.75],[586,336,36,25,.75],[634,408,31,23,.75]];
    o.add(shell(tj,bot,(t,v,x,y)=>{const e=Math.pow(1-Math.pow(Math.abs(2*v-1),3.2),.5),bol=mix(.0056,.0098,sm(.0,.28,t))-.0030*sm(.74,1,t);let w=bol*e;for(const[cx,cy,a,b,r]of SC){const c=Math.cos(r),s=Math.sin(r),dx=x-cx,dy=y-cy,d=Math.hypot((dx*c+dy*s)/a,(dy*c-dx*s)/b);w-=.0026*(1-sm(.55,1.02,d))*e}return Math.max(w,.0004)},260,44,'KMold',M,.024));
    for(const z of[-1,1]){const[u,v]=M(428,236);o.add(mesh(new T.CylinderGeometry(.0021,.0023,.0012,20),'KDark',u,v,z*.0052,Math.PI/2),mesh(new T.CylinderGeometry(.0010,.0010,.0004,6),'KHole',u,v,z*.0059,Math.PI/2))}
    const[cx,cy]=M(668,500);o.add(plate(circle(cx,cy,.0194,64),.0062,.0022,'KBlack',0,[circle(cx,cy,.0135,60)]));o.add(plate([[636,424],[708,420],[718,456],[626,460]].map(p=>M(...p)),.0062,.0014,'KBlack'));
  },
  mahaon(o){ // дуговые рукояти на двух осях. Корень — рукоять со стороны пальцев; bl — клинок, hb — вторая рукоять. Канал открыт наружу: клинок складывается внутрь
    const pA=[.0030,-.0080],pB=[-.0030,.0080],N=54,E=-.124,mid=x=>{const k=x/E;return k<0?0:.0185*k*(1-k)-.0062*k*k*k},hw=x=>mix(.0076,.0055,sm(-.002,-.017,x))+.0013*sm(-.018,-.060,x),
      rim=(g=0,x0=0,x1=E)=>{const up=[],dn=[];for(let i=0;i<=N;i++){const x=mix(x0,x1,i/N),h=hw(x)-g;up.push([x,mid(x)+h]);dn.push([x-(x1===E?.0026*sm(.9,1,i/N):0),mid(x)-h])}return[up,dn]},
      nose=(r)=>{const a=[];for(let i=1;i<12;i++){const t=-Math.PI/2+Math.PI*i/12;a.push([Math.cos(t)*r,Math.sin(t)*r])}return a},body=g=>{const[u,d]=rim(g);return[...u,...d.reverse(),...nose(.0076-g)]},
      slot=(x0,x1,h,y=0)=>{const p=[],m=14;for(let i=0;i<=m;i++){const x=mix(x0,x1,i/m);p.push([x,mid(x)+y+h])}for(let i=1;i<7;i++){const t=Math.PI/2+Math.PI*i/7;p.push([x1+Math.cos(t)*h,mid(x1)+y+Math.sin(t)*h])}for(let i=m;i>=0;i--){const x=mix(x0,x1,i/m);p.push([x,mid(x)+y-h])}for(let i=1;i<7;i++){const t=-Math.PI/2+Math.PI*i/7;p.push([x0+Math.cos(t)*h,mid(x0)+y+Math.sin(t)*h])}return p},
      // рукоять: чёрная рама, длинная светлая накладка, стальные оси, штифт на конце; у второй рукояти — защёлка-тройник
      H=s=>{const g=new T.Group();for(const z of[-1,1]){g.add(plate(body(0),.0026,.0010,'KNight',z*.0056),plate(slot(-.0310,-.0980,.0037),.0010,.0005,'KTanG',z*.0072));
          g.add(mesh(new T.CylinderGeometry(.0054,.0056,.0009,36),'KNight',0,0,z*.0074,Math.PI/2),mesh(new T.CylinderGeometry(.0033,.0036,.0011,32),'KPin',0,0,z*.0080,Math.PI/2),mesh(new T.CylinderGeometry(.0014,.0014,.0004,6),'KHole',0,0,z*.00846,Math.PI/2));
          const x=-.1150;g.add(mesh(new T.CylinderGeometry(.0019,.0021,.0009,20),'KPin',x,mid(x),z*.0073,Math.PI/2),mesh(new T.CylinderGeometry(.0008,.0008,.0003,6),'KHole',x,mid(x),z*.0078,Math.PI/2))}
        const e=[],q=[];for(let i=0;i<=30;i++){const x=mix(-.020,E+.001,i/30);e.push([x,mid(x)+s*(hw(x)-.0004)]);q.push([x,mid(x)+s*(hw(x)-.0021)])}g.add(plate([...e,...q.reverse()],.0074,.0002,'KNight',0));g.add(mesh(new T.CylinderGeometry(.0024,.0024,.0112,18),'KPin',0,0,0,Math.PI/2));
        if(s<0){const x=E-.0010,y=mid(E)-.0012,l=new T.Group();l.position.set(x,y,0);l.rotation.z=.16;const c=mesh(new T.CylinderGeometry(.0010,.0012,.0110,14),'KPin',-.0052,0,0);c.rotation.z=Math.PI/2;l.add(c,mesh(new T.CylinderGeometry(.0013,.0013,.0070,14),'KPin',-.0108,0,0));g.add(l)}return g};
    const a=H(1);a.position.set(...pA,0);o.add(a);const bl=new T.Group();bl.name='bl';bl.position.set(...pA,0);o.add(bl);const b=new T.Group();b.position.set(-pA[0],-pA[1],0);bl.add(b);
    // клинок: лезвие идёт прямо и плавно взлетает к острию, обух расходится до острого угла и уходит к острию вогнутой дугой
    const L=.122,sy=byX([[.004,.0076],[.027,.0072],[.045,.0086],[.060,.0126],[.0745,.0196]],[[.0745,.0196],[.085,.0156],[.097,.0142],[.110,.0157],[L,.0207]]),ey=byX([[.004,-.0078],[.030,-.0072],[.055,-.0071],[.074,-.0063],[.088,-.0030],[.100,.0030],[.112,.0110],[L,.0205]]),
      tone=(x,y)=>{const k=cl((sy(x)-y)/Math.max(.004,sy(x)-ey(x)));return C2(C2('#8f969d','#4a5663',sm(.22,.42,k)),'#262f3b',.8*sm(.45,1,k)*sm(.0,.05,x))};
    addBlade(b,blade(s=>{const x=mix(.004,L,s);return[x,sy(x)]},s=>{const x=mix(.004,L,s);return[x,ey(x)]},.0024,'swedge',{n:110,tone}),'KTemper','KTemper');
    // пятка со шпорой, насечка под палец, упорные штифты
    b.add(plate([[.0062,.0080],[.0062,-.0088],[.0030,-.0158],[-.0045,-.0215],[-.0105,-.0222],[-.0062,-.0186],[-.0030,-.0150],[-.0055,-.0120],[-.0072,-.0060],[-.0078,.0010],[-.0106,.0060],[-.0098,.0126],[-.0040,.0158],[.0014,.0136]],.0036,.0006,'KGrind',0,[],true));
    for(let i=0;i<4;i++)b.add(mesh(new T.CylinderGeometry(.0011,.0011,.0052,10),'KNight',.0095+i*.0030,ey(.0095+i*.003)-.0001,0,Math.PI/2));for(const[x,y]of[[.0098,-.0040],[-.0125,.0012]])b.add(mesh(new T.CylinderGeometry(.0022,.0022,.0094,20),'KNight',x,y,0,Math.PI/2),mesh(new T.CylinderGeometry(.0012,.0012,.0098,16),'KPin',x,y,0,Math.PI/2));
    // узкий дол вдоль обуха, до самого угла
    for(const z of[-1,1]){const g=[],q=[];for(let i=0;i<=24;i++){const x=mix(.020,.0715,i/24),w=.0011*Math.sin(Math.PI*Math.min(1,i/24*3+.12)/2)*(1-.55*i/24);g.push([x,sy(x)-.0052-.0012*i/24+w]);q.push([x,sy(x)-.0052-.0012*i/24-w])}b.add(plate([...g,...q.reverse()],.0003,.0001,'KDark',z*.00238))}
    const hb=new T.Group();hb.name='hb';hb.position.set(pB[0]-pA[0],pB[1]-pA[1],0);bl.add(hb);hb.add(H(-1));
  },
};
// складные части: a, b — углы частей, 0 — раскрыт, π — сложен. Клинок уходит в канал через сторону лезвия, вторая рукоять — через сторону обуха
export function fold(u,a=0,b=0){if(u.bl)u.bl.rotation.z=-a;if(u.hb)u.hb.rotation.z=-b}
