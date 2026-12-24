// Собственные модели ножей. Клинок смотрит вдоль +X, верх +Y, начало координат у гарды; размеры в метрах.
import * as T from 'three';import {toCreasedNormals} from '/addons/utils/BufferGeometryUtils.js';import {pbr} from './tex.js';
const V2=(x,y)=>new T.Vector2(x,y),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=x=>x<0?0:x>1?1:x,mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const KM={};
export function knifeMats(){
  const s=(c,m,r)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});
  Object.assign(KM,{KSteel:pbr('steel','#c3c7cc',{roughness:.62}),KDark:pbr('steel','#5b5f66',{roughness:.8}),KEdge:s('#e4e7ea',1,.17),KDamask:pbr('damask','#d5d8dd',{roughness:.7}),KG10:pbr('g10','#26282b',{metalness:0}),KTeal:pbr('g10','#2f5f5b',{metalness:0}),KWood:pbr('stockwood','#7b4527',{metalness:0,roughness:.75}),KCord:pbr('fabric','#3d3a33',{metalness:0}),KBrass:s('#b58f52',1,.34),KPin:s('#8fa6bd',1,.25),KFrame:pbr('steel','#8d9299',{roughness:.7}),KHole:s('#0a0b0c',0,.9)});
}
function boxUV(g,s){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);u[i*2]=(a>b&&a>c?z:x)/s;u[i*2+1]=(b>a&&b>c?z:y)/s}g.setAttribute('uv',new T.BufferAttribute(u,2));return g}
const mesh=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,KM[m]);o.userData.m=m;o.castShadow=true;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
// поперечное сечение: доля пути от обуха к лезвию → половина толщины
const SEC={
  flat:[[0,.7],[.035,1],[.42,1],[.9,.2],[1,0]],
  fuller:[[0,.7],[.035,1],[.12,1],[.17,.5],[.33,.5],[.38,1],[.5,1],[.91,.18],[1,0]],
  dagger:[[0,0],[.09,.22],[.4,.96],[.44,.6],[.56,.6],[.6,.96],[.91,.22],[1,0]],
  claw:[[0,.6],[.04,1],[.34,1],[.88,.22],[1,0]],
  swedge:[[0,.12],[.1,.55],[.2,1],[.5,1],[.91,.18],[1,0]],
};
function blade(spine,edge,th,sec,n=64,uv=.11){ // spine(s), edge(s) → [x,y]
  const S=SEC[sec],m=S.length,P=[],U=[],I=[],E=[],ring=s=>{const a=spine(s),b=edge(s),t=th*(typeof s==='number'?1-.45*sm(.55,1,s):1),r=[];for(let i=0;i<m;i++)r.push([mix(a[0],b[0],S[i][0]),mix(a[1],b[1],S[i][0]),t*S[i][1]]);for(let i=m-2;i>0;i--)r.push([mix(a[0],b[0],S[i][0]),mix(a[1],b[1],S[i][0]),-t*S[i][1]]);return r},c=2*m-2;
  const R=[];for(let i=0;i<=n;i++)R.push(ring(i/n));const put=(q,e)=>{for(const[p,ei]of q){(e?E:P).push(...p)}};
  for(let i=0;i<n;i++)for(let j=0;j<c;j++){const k=(j+1)%c,a=R[i][j],b=R[i][k],d=R[i+1][j],f=R[i+1][k],e=j===m-2||j===m-1||(sec==='dagger'&&(j===0||j===c-1));(e?E:P).push(...a,...b,...d,...d,...b,...f)}
  for(let j=1;j+1<c;j++)P.push(...R[0][0],...R[0][j+1],...R[0][j]);
  const mk=(a,s)=>{let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();g=toCreasedNormals(g,.24);const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)/s;u[i*2+1]=p.getY(i)/s}g.setAttribute('uv',new T.BufferAttribute(u,2));return g};return[mk(P,uv),mk(E,uv)];
}
const addBlade=(o,b,m)=>{o.add(mesh(b[0],m),mesh(b[1],'KEdge'))};
const spl=pts=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1])),false,'centripetal');return s=>{const p=c.getPoint(cl(s));return[p.x,p.y]}},lin=pts=>s=>{const x=mix(pts[0][0],pts.at(-1)[0],s);for(let i=1;i<pts.length;i++)if(x<=pts[i][0]+1e-9){const a=pts[i-1],b=pts[i],k=(x-a[0])/(b[0]-a[0]||1);return[x,mix(a[1],b[1],k)]}return pts.at(-1)};
// пластина рукояти по контуру, со скруглённой фаской и вырезами
function slab(pts,d,bev,m,z=0,holes=[],curve=true,uv=.07){
  const s=new T.Shape();if(curve){const c=new T.SplineCurve([...pts,pts[0]].map(p=>V2(...p))).getPoints(pts.length*9);s.setFromPoints(c)}else s.setFromPoints(pts.map(p=>V2(...p)));
  for(const h of holes){const p=new T.Path();if(h.length===3)p.absarc(h[0],h[1],h[2],0,Math.PI*2);else{const[x,y,w,r]=h;p.absarc(x+w/2,y,r,-Math.PI/2,Math.PI/2);p.absarc(x-w/2,y,r,Math.PI/2,Math.PI*1.5)}s.holes.push(p)}
  let g=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:4,curveSegments:20});g.translate(0,0,-d/2);g=boxUV(toCreasedNormals(g,.7),uv);return mesh(g,m,0,0,z);
}
const pin=(o,m,x,y,r,w)=>{o.add(mesh(new T.CylinderGeometry(r,r,w,24),m,x,y,0,Math.PI/2));o.add(mesh(new T.CylinderGeometry(r*.45,r*.45,w+.0006,6),'KHole',x,y,0,Math.PI/2))};
// рукоять-лофт: сечения вдоль X; f(t,a) → [x, полувысота, полуширина, сдвиг по y]
function grip(f,n,seg,m,uv=.06){const P=[],U=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=seg;j++){const a=j/seg*6.28319,[x,h,w,y=0]=f(i/n,a);P.push(x,y+Math.sin(a)*h,Math.cos(a)*w);U.push(x/uv,a*.012/uv)}for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return mesh(g,m)}
export const KNIFE={
  klyk(o){ // скошенное остриё, рукоять в шнуре
    const L=.128;addBlade(o,blade(lin([[0,.0145],[L*.55,.0145],[L,.0128]]),lin([[0,-.0135],[.004,-.0145],[L*.74,-.0145],[L,.0126]]),.0026,'flat',70),'KDark');
    for(let i=0;i<5;i++)o.add(mesh(new T.BoxGeometry(.0018,.0022,.0056),'KDark',.012+i*.0042,.0146,0));
    o.add(slab([[-.006,-.021],[.001,-.022],[.002,0],[.001,.019],[-.006,.018]],.013,.0016,'KDark'));
    const G=grip((t,a)=>{const x=-.006-t*.103,w=Math.sin(t*3.1416*11+a)*.5+.5,v=Math.sin(-t*3.1416*11+a)*.5+.5,k=Math.max(w,v)**1.6*.0017;return[x,.0125+.0016*Math.sin(t*3.14)+k,.0085+k]},150,30,'KCord',.03);o.add(G);
    o.add(slab([[-.106,-.013],[-.121,-.0145],[-.127,-.004],[-.127,.006],[-.120,.0145],[-.106,.013]],.011,.0018,'KDark',0,[[-.1175,0,.0036]]));
    const c=new T.CatmullRomCurve3([V(-.1175,0,.007),V(-.128,-.012,.004),V(-.133,-.035,.002),V(-.127,-.052,-.002),V(-.121,-.036,-.004),V(-.12,-.012,-.006),V(-.1175,0,-.007)]);o.add(mesh(new T.TubeGeometry(c,40,.0016,8),'KCord'));
  },
  zhalo(o){ // узкий обоюдоострый клинок с долом
    const L=.148,w=s=>.0135*(1-.12*s)*(1-sm(.72,1.02,s))+.0004;addBlade(o,blade(s=>[s*L,w(s)],s=>[s*L,-w(s)],.0034,'dagger',80),'KSteel');
    o.add(slab([[-.008,-.030],[-.001,-.034],[.003,-.026],[.0035,0],[.003,.026],[-.001,.034],[-.008,.030],[-.0065,0]],.010,.0022,'KBrass'));
    o.add(grip((t,a)=>{const x=-.007-t*.094,q=Math.cos((a+t*13)*3)*.5+.5,b=.0092+.0026*Math.sin(t*3.14),r=b+.0016*q;return[x,r,r*.94]},140,48,'KG10'));
    for(const x of[-.0095,-.099])o.add(mesh(new T.TorusGeometry(.0098,.002,12,36),'KBrass',x,0,0,0,Math.PI/2));
    o.add(mesh(new T.LatheGeometry([[0,-.012],[.006,-.0115],[.0105,-.006],[.0115,0],[.0095,.006],[.006,.009],[.007,.012],[0,.0125]].map(p=>V2(...p)),32),'KBrass',-.112,0,0,0,0,-Math.PI/2));
  },
  kochevnik(o){ // тяжёлый изогнутый клинок
    const sp=spl([[0,.0135],[.05,.0165],[.088,.014],[.125,0],[.158,-.0215],[.1765,-.0405]]),ed=spl([[0,-.0125],[.034,-.0105],[.068,-.021],[.105,-.0405],[.145,-.0495],[.1765,-.0408]]);addBlade(o,blade(sp,ed,.0036,'fuller',90),'KSteel');
    o.add(mesh(new T.CylinderGeometry(.0028,.0028,.008,18),'KHole',.0095,-.012,0,Math.PI/2));
    for(const z of[-1,1])o.add(slab([[-.009,-.0125],[-.034,-.0145],[-.062,-.0112],[-.088,-.0135],[-.108,-.0215],[-.117,-.0165],[-.116,.004],[-.109,.0145],[-.076,.0142],[-.04,.0158],[-.009,.0142]],.0062,.0032,'KWood',z*.0052,[],true,.09));
    o.add(slab([[-.008,-.0115],[-.034,-.0135],[-.062,-.0102],[-.088,-.0125],[-.107,-.0202],[-.116,-.016],[-.115,.004],[-.108,.0135],[-.076,.0132],[-.04,.0148],[-.008,.0132]],.0042,.0004,'KSteel'));
    o.add(slab([[-.012,-.0155],[.0015,-.0165],[.0035,-.002],[.0015,.0168],[-.012,.0162]],.0135,.0028,'KBrass'));for(const x of[-.032,-.061,-.092])o.add(mesh(new T.CylinderGeometry(.0031,.0031,.0186,20),'KBrass',x,x===-.092?-.003:0,0,Math.PI/2));
  },
  serp(o){ // коготь с кольцом; кольцо сзади, лезвие по внутренней стороне дуги
    const R=.074,A=1.62,c=(s,k)=>{const f=.06+s*A,w=.0305*(1-Math.pow(s,2.1))*.5+.0002,r=R+k*w-.004*s;return[r*Math.sin(f)-.006,r*Math.cos(f)-R-.0015]};addBlade(o,blade(s=>c(s,1),s=>c(s,-1),.0029,'claw',84),'KSteel');
    for(let i=0;i<4;i++){const[x,y]=c(.05+i*.035,1);o.add(mesh(new T.BoxGeometry(.002,.0026,.0062),'KSteel',x,y,0,0,0,-.1-i*.06))}
    const out=[[.006,.0135],[-.012,.0165],[-.044,.0195],[-.078,.0165],[-.099,.0095],[-.103,-.003],[-.094,-.0075],[-.086,-.0045],[-.076,-.0125],[-.066,-.0055],[-.055,-.0125],[-.044,-.0065],[-.032,-.0135],[-.02,-.0085],[-.008,-.0185],[.004,-.0165]];
    for(const z of[-1,1])o.add(slab(out,.0052,.0026,'KG10',z*.0052));o.add(slab(out.map(([x,y])=>[x*1.01,y+(y>0?.0006:-.0006)]),.0046,.0004,'KSteel'));
    o.add(mesh(new T.TorusGeometry(.0158,.0047,18,48),'KSteel',-.1165,.0015,0));o.add(mesh(new T.TorusGeometry(.0158,.0024,12,48),'KTeal',-.1165,.0015,.0029),mesh(new T.TorusGeometry(.0158,.0024,12,48),'KTeal',-.1165,.0015,-.0029));
    for(const[x,y]of[[-.004,-.001],[-.050,.0065],[-.09,.004]])pin(o,'KPin',x,y,.0033,.0184);
  },
  mahaon(o){ // две рукояти на осях; bl — клинок со второй рукоятью, hb — вторая рукоять
    const L=.119,py=.0068,H=(s,holes)=>{const g=new T.Group();for(const z of[-1,1])g.add(slab([[.006,-.0035],[.0065,.0035],[.002,.0056],[-.05,.0052],[-.112,.006],[-.121,.0045],[-.1215,-.0045],[-.112,-.006],[-.05,-.0052],[.002,-.0056]],.0026,.0009,'KFrame',z*.0052,[[-.018,0,.0021],[-.034,0,.009,.0019],[-.052,0,.0021],[-.066,0,.0021],[-.084,0,.012,.0019],[-.102,0,.0021]],true,.05));for(const x of[-.0425,-.1125])g.add(mesh(new T.BoxGeometry(.009,.0042,.0088),'KTeal',x,-s*.002,0));pin(g,'KPin',0,0,.0036,.0158);pin(g,'KPin',-.1165,0,.0024,.0146);return g};
    const a=H(1);a.position.y=-py;o.add(a);const bl=new T.Group();bl.name='bl';bl.position.y=-py;o.add(bl);const b=new T.Group();b.position.y=py;bl.add(b);
    addBlade(b,blade(spl([[.0035,.0118],[.052,.0122],[.084,.0098],[.106,.0032],[L,-.0052]]),spl([[.0035,-.0112],[.012,-.0122],[.07,-.0134],[.1,-.0112],[L,-.0054]]),.0024,'swedge',80,.075),'KDamask');
    b.add(slab([[-.0055,-.0106],[.0045,-.0112],[.0062,0],[.0045,.0118],[-.0055,.0106],[-.007,0]],.0038,.0006,'KDamask',0,[],false));for(const s of[-1,1])b.add(mesh(new T.CylinderGeometry(.0017,.0017,.0088,14),'KPin',.0098,s*.0052,0,Math.PI/2));
    const hb=new T.Group();hb.name='hb';hb.position.y=py;b.add(hb);hb.add(H(-1));const lt=new T.Group();lt.position.x=-.121;hb.add(lt);lt.add(slab([[0,-.0025],[.001,.0025],[-.017,.0022],[-.019,0],[-.017,-.0022]],.0032,.0009,'KPin'));
  },
};
// раскрытие складного ножа: k 0 — сложен, 1 — открыт; лишние обороты делают движение похожим на бросок кисти
export function flip(w,k,turns=0){const u=w.userData;if(!u.bl)return;const a=1-sm(0,.72,k),b=1-sm(.22,1,k);u.bl.rotation.z=Math.PI*a+turns*Math.PI*2*(1-sm(0,1,k));u.hb.rotation.z=-Math.PI*b*1.0}
