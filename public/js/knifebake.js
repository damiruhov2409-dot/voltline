// Сборка движения ножа. На входе — опоры «время → поза руки» и законы для частей ножа, на выходе — готовые дорожки в Float32Array, которые ProceduralKnifeAnimator только читает.
// Кулак идёт по кривой CatmullRomCurve3 (форма дуги отдельно, скорость вдоль неё отдельно), кисть поворачивается сплайном по кватернионам.
// Масса клинка и рукоятей толкает руку: их ускорение пересчитывается в отдачу кисти. Пальцы находят касание по карте столкновений (knifefield.js).
import * as T from 'three';import {HOLD,viewOf,gripOf,fieldFor} from './models.js';import {OPEN,thumbAt} from './grips.js';import {handFrom,handQuat,restOf,wrap,thumbChain,fingerChain,palmRelief} from './hands.js';import {solve,MID,SEAT} from './knifepose.js';
export const HZ=240,FZ=72,NT=19,NF=14; // NT: запястье 3, кисть 4, локоть 3, нож в кисти 3+4, углы складных частей 2. NF: 12 сгибов, большой палец, разведение
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),cl=x=>x<0?0:x>1?1:x,FN=['i','m','r','p'],FF=['index','middle','ring','pinky'],O5=[0,0,0,0,0];
export const ease5=u=>{u=cl(u);return u*u*u*(u*(u*6-15)+10)};
// ---------- повороты: вектор «ось × угол» и обратно, без новых объектов
export function qlog(q,out){const s=q.w<0?-1:1,n=Math.hypot(q.x,q.y,q.z),k=n<1e-9?2*s:2*Math.atan2(n,Math.abs(q.w))/n*s;return out.set(q.x*k,q.y*k,q.z*k)}
export function qexp(v,out,k=1){const a=v.length()*k,m=Math.abs(a)<1e-9?.5*k:Math.sin(a/2)/a*k;return out.set(v.x*m,v.y*m,v.z*m,Math.cos(a/2))}
// оси кисти: F — к костяшкам, P — из ладони, Th — к большому пальцу
const hq=Q();export function handAxes(q,F,P,Th){hq.copy(restOf().q.hand_r).invert().premultiply(q);F.set(-1,0,0).applyQuaternion(hq);P.set(0,-1,0).applyQuaternion(hq);Th?.set(0,0,1).applyQuaternion(hq)}
// ---------- покой: от него начинается и им заканчивается каждое движение
const REST={},aF=V(),aP=V(),aT=V();
export function restPose(id){return REST[id]??=(()=>{const v=viewOf(id,'melee'),w=V(...v.w),e=V(...v.e),q=handFrom(-1,w.clone().sub(e).normalize(),v.fr,v.wf,v.wd,Q());handAxes(q,aF,aP);return{q,w,e,C:w.clone().addScaledVector(aF,MID).addScaledVector(aP,SEAT)}})()}
// опора: поза, как она видна на экране (knifepose.js), или сдвиг от покоя {p, e, fr, wf, wd}
function anchor(id,k){
  const R=restPose(id);if(k.s){const r=solve(id,k);return{C:r.C,e:r.e,q:handQuat(-1,r.F,r.P,Q())}}
  const v=viewOf(id,'melee'),p=k.p||O5,x=k.e||O5,w=R.w.clone().add(V(...p.slice(0,3).map(n=>n||0),0)),e=V(v.e[0]+(p[0]||0)*.35+(x[0]||0),v.e[1]+(p[1]||0)*.35+(x[1]||0),v.e[2]+(p[2]||0)*.35+(x[2]||0));w.set(v.w[0]+(p[0]||0),v.w[1]+(p[1]||0),v.w[2]+(p[2]||0));
  if(!k.p&&!k.e&&!k.fr&&!k.wf&&!k.wd)return{C:R.C.clone(),e:R.e.clone(),q:R.q.clone()};
  const q=handFrom(-1,w.clone().sub(e).normalize(),v.fr+(k.fr||0),v.wf+(k.wf||0),v.wd+(k.wd||0),Q());handAxes(q,aF,aP);return{C:w.addScaledVector(aF,MID).addScaledVector(aP,SEAT),e,q}}
// ---------- скорость вдоль пути: [время, значение, h]. h — дойти и замереть, без h — пройти не останавливаясь. Отрезок — многочлен пятой степени
const Q5=(a,b,p,q,h,u)=>{const v=u*u*u;return a+(b-a)*v*(10-15*u+6*u*u)+p*h*(u-v*(6-8*u+3*u*u))+q*h*v*(-4+7*u-3*u*u)};
export function line(K){
  const n=K.length,m=K.map((k,i)=>{if(!i||i===n-1||k[2])return 0;const a=(k[1]-K[i-1][1])/(k[0]-K[i-1][0]),b=(K[i+1][1]-k[1])/(K[i+1][0]-k[0]);return a*b<=0?0:Math.sign(a)*Math.min(Math.abs(a+b)/2,2.4*Math.min(Math.abs(a),Math.abs(b)))});
  return t=>{if(t<=K[0][0])return K[0][1];if(t>=K[n-1][0])return K[n-1][1];let i=1;while(K[i][0]<t)i++;const h=K[i][0]-K[i-1][0];return Q5(K[i-1][1],K[i][1],m[i-1],m[i],h,(t-K[i-1][0])/h)}}
// дуга кулака: сама кривая проходит через опоры, а где на ней рука в этот момент — решает line по длине пути
function arcPath(K){
  const pts=[],ts=[],hs=[];for(const[t,p,h]of K){if(pts.length&&pts.at(-1).distanceToSquared(p)<1e-8)p.x+=1e-4;pts.push(p.clone());ts.push(t);hs.push(h)}
  const n=pts.length,c=new T.CatmullRomCurve3(pts,false,'centripetal'),M=60,l=c.getLengths((n-1)*M).slice(),L=l.at(-1);c.arcLengthDivisions=(n-1)*M;c.needsUpdate=true;const s=line(ts.map((t,i)=>[t,l[i*M],hs[i]]));
  return L<1.1e-4*n?(t,o)=>o.copy(pts[0]):(t,o)=>c.getPointAt(cl(s(t)/L),o)}
// поворот кисти: через опоры с непрерывной угловой скоростью (накопительная кривая Безье по кватернионам)
function turnPath(K){
  const n=K.length,D=[],W=[],q=Q(),a=V(),b=V();for(let i=0;i<n-1;i++)D.push(qlog(q.copy(K[i][1]).invert().multiply(K[i+1][1]),V()));
  for(let i=0;i<n;i++){const w=V();if(i&&i<n-1&&!K[i][2]){const h0=K[i][0]-K[i-1][0],h1=K[i+1][0]-K[i][0];a.copy(D[i-1]).divideScalar(h0);b.copy(D[i]).divideScalar(h1);w.copy(a).multiplyScalar(h1).addScaledVector(b,h0).divideScalar(h0+h1);const m=2.4*Math.min(a.length(),b.length()),l=w.length();if(l>m)w.multiplyScalar(m/l);if(a.dot(b)<0)w.multiplyScalar(Math.max(0,1+a.dot(b)/(a.length()*b.length()+1e-9)))}W.push(w)}
  const S=D.map((_,i)=>{const h=(K[i+1][0]-K[i][0])/3,A=W[i].clone().multiplyScalar(h),B=W[i+1].clone().multiplyScalar(h),m=qexp(A,Q()).invert().multiply(q.copy(K[i][1]).invert()).multiply(K[i+1][1]).multiply(qexp(B,Q()).invert());return[A,qlog(m,V()),B]}),x=Q();
  return(t,o)=>{if(t<=K[0][0])return o.copy(K[0][1]);if(t>=K[n-1][0])return o.copy(K[n-1][1]);let i=1;while(K[i][0]<t)i++;const u=(t-K[i-1][0])/(K[i][0]-K[i-1][0]),v=1-u,s=S[i-1];return o.copy(K[i-1][1]).multiply(qexp(s[0],x,1-v*v*v)).multiply(qexp(s[1],x,u*u*(3-2*u))).multiply(qexp(s[2],x,u*u*u))}}
// опоры-числа → плавная функция
const curve=l=>typeof l==='function'?l:line(l);
// ---------- нож в кисти: каждый поворот — вокруг своей настоящей точки (ось рукояти, пальцы, кольцо), в осях ножа
const sq=Q(),sv=V(),X=V(1,0,0),Z=V(0,0,1);
const around=(p,q,ax,a,y,z)=>{if(!a)return;sq.setFromAxisAngle(ax,a);sv.set(0,y,z);const vx=0,vy=y,vz=z;sv.applyQuaternion(sq);sv.set(vx-sv.x,vy-sv.y,vz-sv.z).applyQuaternion(q);p.add(sv);q.multiply(sq)};
// roll — перекат рукояти вокруг своей длины, tilt — наклон в пальцах, spin — оборот вокруг кольца или пальца, lift — просвет над ладонью
export function seat(id,roll,tilt,spin,lift,p,q){const h=HOLD[id],f=h.g[1],P=gripOf(id).P;p.set(P.x*lift,P.y*lift,P.z*lift);q.identity();around(p,q,Z,-roll,h.rc??f,0);around(p,q,X,tilt,f,-h.g[0]-.03);const c=h.c;around(p,q,X,spin,c?c[0]:f,c?c[1]:-h.g[0]-.02);return p}
// ---------- отдача. Точки массы ножа, кг и метры; [вперёд, вверх]. У складных клинок и вторая рукоять считаются отдельно
const HAND=1.5,TURNI=.0058,WP=23,WR=24,ZP=.62,ZR=.44;
const parts=id=>{const h=HOLD[id],k=h.kg||.17;return id==='mahaon'?[[.042,-.060,.004,0],[.050,.055,.004,1],[.042,-.062,.006,2]]:h.piv?[[k*.6,h.g[0],h.g[1],0],[k*.4,h.m[0]*.5,h.m[1]*.5,1]]:[[k*.55,h.g[0],h.g[1],0],[k*.45,h.m[0]*.5,h.m[1]*.5,0]]};
function mass(id,fa,fb,kp,kq,out){ // центр масс и положения частей в осях ножа
  const h=HOLD[id],A=h.piv||O5,L=parts.c[id]??=parts(id);let n=0;for(const[m,x0,y0,k]of L){let x=x0,y=y0;if(k===2){const c=Math.cos(-fb),s=Math.sin(-fb),u=x*c-y*s,v=x*s+y*c;x=u-2*A[0];y=v-2*A[1];const d=Math.cos(-fa),e=Math.sin(-fa),r=x*d-y*e;y=x*e+y*d+A[1];x=r+A[0]}else if(k===1){const d=Math.cos(-fa),e=Math.sin(-fa),u=x-A[0],v=y-A[1];x=u*d-v*e+A[0];y=u*e+v*d+A[1]}
    sv.set(0,y,-x).applyQuaternion(kq).add(kp);out[n++]=m;out[n++]=sv.x;out[n++]=sv.y;out[n++]=sv.z}return n}
parts.c={};
// ---------- движение как описание: собирается при первом показе
export const film=(id,d,L,x={},snd=[],lag=.6)=>({id,d,L,x,snd,lag});
// дорожка руки и ножа, без пальцев
function* body(c){
  const{id,d,L,x,lag}=c,last=L.length-1,A=L.map(([,k])=>anchor(id,k)),tm=(s,i)=>!i||i===last?L[i][0]:Math.max(.02*i,Math.min(d-.02*(last-i),L[i][0]+s*lag)),K=(f,s)=>L.map((k,i)=>[tm(s,i),f(A[i]),k[2]]);
  // локоть начинает раньше, кисть доворачивается позже: движение идёт волной от плеча к клинку
  const pos=arcPath(K(a=>a.C,0)),rot=turnPath(K(a=>a.q,.040)),elb=[0,1,2].map(i=>line(K(a=>a.e.getComponent(i),-.045))),fn=n=>x[n]?curve(x[n]):null,F={fa:fn('fa'),fb:fn('fb'),w:fn('w'),hr:fn('hr'),gt:fn('gt')},AD=['px','py','pz','fr','wf','wd'].filter(n=>x[n]).map(n=>[n,curve(x[n])]);
  const n=c.n=Math.ceil(d*HZ-1e-6)+1,tr=new Float32Array(n*NT),C=V(),q=Q(),r=V(),dq=Q(),kp=V(),kq=Q(),w=V(),wp=V(),gq=Q(),ri=gripOf(id).q.clone().invert(),m0=new Float64Array(16),mv=new Float64Array(16),mp=new Float64Array(16),of=V(),ov=V(),ac=V(),pv=V(),g=HOLD[id].g;let an=0,av=0,H0=0,pw=null;
  for(let j=0;j<n;j++){
    const t=Math.min(d,j/HZ);pos(t,C);rot(t,q);const fa=F.fa?F.fa(t):0,fb=F.fb?F.fb(t):0,W=F.w?F.w(t):0;seat(id,F.hr?F.hr(t):0,F.gt?F.gt(t):0,W,0,kp,kq);
    // отдача: сила — ускорение центра масс, момент — изменение вращения частей вокруг хвата
    const k=mass(id,fa,fb,kp,kq,m0);if(!j){mp.set(m0);mv.fill(0)}let H=0;ac.set(0,0,0);for(let i=0;i<k;i+=4){const m=m0[i];for(let e=1;e<4;e++){const v=(m0[i+e]-mp[i+e])*HZ,a=(v-mv[i+e])*HZ;mv[i+e]=v;ac.setComponent(e-1,ac.getComponent(e-1)+a*m)}H+=m*((m0[i+2]-g[1])*mv[i+3]-(m0[i+3]+g[0])*mv[i+2])}mp.set(m0);
    if(j<2){ac.set(0,0,0);H0=H}gq.copy(q).multiply(ri);ac.applyQuaternion(gq);const dt=1/HZ;ov.addScaledVector(of,-WP*WP*dt).multiplyScalar(1-2*ZP*WP*dt).addScaledVector(ac,-dt/HAND);of.addScaledVector(ov,dt);av+=(-WR*WR*an-2*ZR*WR*av)*dt-(H-H0)/TURNI;H0=H;an+=av*dt;
    const fade=ease5((d-t)/.16)*(x.react??1);C.addScaledVector(of,fade);q.premultiply(dq.setFromAxisAngle(r.set(1,0,0).applyQuaternion(gq),an*fade));
    // добавки поверх: дыхание, просадка груза. Поворачивают вокруг запястья: сгиб, отклонение, разворот
    let px=0,py=0,pz=0,fr=0,wf=0,wd=0;const put=(n,v)=>{if(n==='px')px+=v;else if(n==='py')py+=v;else if(n==='pz')pz+=v;else if(n==='fr')fr+=v;else if(n==='wf')wf+=v;else wd+=v};for(const[n,f]of AD)put(n,f(t));for(const f of x.add||[]){const o=f(t);for(const n in o)put(n,o[n])}
    handAxes(q,aF,aP,aT);w.copy(C).addScaledVector(aF,-MID).addScaledVector(aP,-SEAT);const ex=elb[0](t),ey=elb[1](t),ez=elb[2](t);
    if(fr||wf||wd){pv.set(w.x-ex,w.y-ey,w.z-ez).normalize();r.copy(aT).multiplyScalar(wf).addScaledVector(aP,-wd).addScaledVector(pv,fr);q.premultiply(qexp(r,dq))}w.x+=px;w.y+=py;w.z+=pz;
    if(pw&&q.dot(pw)<0)q.set(-q.x,-q.y,-q.z,-q.w);const o=j*NT;if(j&&kq.x*tr[o-NT+13]+kq.y*tr[o-NT+14]+kq.z*tr[o-NT+15]+kq.w*tr[o-NT+16]<0)kq.set(-kq.x,-kq.y,-kq.z,-kq.w);pw=(pw||Q()).copy(q);
    tr[o]=w.x;tr[o+1]=w.y;tr[o+2]=w.z;tr[o+3]=q.x;tr[o+4]=q.y;tr[o+5]=q.z;tr[o+6]=q.w;tr[o+7]=ex+px*.35;tr[o+8]=ey+py*.35;tr[o+9]=ez+pz*.35;tr[o+10]=kp.x;tr[o+11]=kp.y;tr[o+12]=kp.z;tr[o+13]=kq.x;tr[o+14]=kq.y;tr[o+15]=kq.z;tr[o+16]=kq.w;tr[o+17]=fa;tr[o+18]=fb;if(j%60===59)yield}
  c.tr=tr}
// ---------- пальцы. Расступаются до того, как часть ножа пройдёт рядом, и смыкаются в момент касания
const slide=(a,n,c,lo,hi,f)=>{const q=new Float32Array(n);for(let i=0;i<n;i++)q[i]=a[i*NF+c];for(let i=0;i<n;i++){let v=q[i];for(let k=Math.max(0,i-lo);k<=Math.min(n-1,i+hi);k++)v=f(v,q[k]);a[i*NF+c]=v}},
  blur=(a,n,c,r)=>{for(let p=0;p<2;p++){const q=new Float32Array(n);for(let i=0;i<n;i++)q[i]=a[i*NF+c];for(let i=0;i<n;i++){let s=0;for(let k=-r;k<=r;k++)s+=q[Math.max(0,Math.min(n-1,i+k))];a[i*NF+c]=s/(2*r+1)}}};
const I4=new T.Matrix4(),ONE=V(1,1,1),NEST={},RESTF={};
const nest=(id,F,G)=>NEST[id]??=(F.pose(G.hand,I4),palmRelief().nest([...F.points()]));
// насколько нож надо поднять над ладонью, чтобы он в неё не вошёл
const EDGE=.106; // дальше от запястья — уже пальцы: они уступают сами
function sink(F,R){let m=0;for(const q of F.points())for(let i=0;i<q.length;i+=3){const y=-q[i+1];if(y<-.004||q[i]>EDGE)continue;const h=R.at(q[i],q[i+2]);if(h>0&&h-y>m)m=h-y}return m}
const contact=(id,F)=>{const c=wrap((x,y,z)=>F.at(x,y,z)),h=HOLD[id];return FN.map(f=>c[f])};
function digits(id,c,o,out,j){const h=HOLD[id];let op=0;for(let q=0;q<4;q++){const f=FN[q],u=o[q]||0,a=!q&&h.i&&!u?h.i:c[q];op+=u/4;for(let k=0;k<3;k++)out[j*NF+q*3+k]=Math.min(a[k],a[k]+(OPEN[f][k]-a[k])*u)}out[j*NF+13]=op*.05}
// пальцы в покое: одни и те же в начале и в конце любого движения
export function restFingers(id){return RESTF[id]??=(()=>{const F=fieldFor(id),G=gripOf(id),f=new Float32Array(NF);F.pose(G.hand,I4);digits(id,contact(id,F),O5,f,0);return f})()}
// Большой палец: просвет в каждый момент для 17 раскрытий, потом самый дешёвый путь по времени. Палец уходит из-под рукояти и возвращается, когда дорога свободна
const TU=17,thumbRow=(F,t,cl,j)=>{for(let v=0;v<TU;v++){let g=9;for(const[x,y,z,q]of thumbChain(thumbAt(t,v/8)))g=Math.min(g,F.at(x,y,z)-q);cl[j*TU+v]=g*1e3}};
function thumbPath(cl,n,want,base,a,z){ // a, z — начало и конец закреплены в покое
  const C=new Float32Array(n*TU),B=new Uint8Array(n*TU),lim=Math.max(1,-base+.3);
  for(let j=0;j<n;j++)for(let v=0;v<TU;v++){const p=Math.max(0,-cl[j*TU+v]-lim),d=v-want[j]*8;let b=0,m=1e9;if(!j)m=a&&v?1e6*v:0;else for(let k=Math.max(0,v-3);k<=Math.min(TU-1,v+3);k++){const c=C[(j-1)*TU+k]+.08*(v-k)*(v-k);if(c<m){m=c;b=k}}C[j*TU+v]=m+p*p*.5+.02*d*d;B[j*TU+v]=b}
  const out=new Float32Array(n);let v=0;if(!z)for(let k=1;k<TU;k++)if(C[(n-1)*TU+k]<C[(n-1)*TU+v])v=k;for(let j=n-1;j>=0;j--){out[j]=v/8;v=B[j*TU+v]}return out}
// выпрямить палец: до 1 — разгибаются все суставы, дальше отводится назад сам палец
const away=(v,k,u)=>v*(1-Math.min(1,u))-(k?0:Math.max(0,u-1)*.7);
// палец в кольце: первый сустав остаётся согнут и держит нож, разгибаются только два дальних
const ringAway=(v,k,u)=>k?v*(1-Math.min(1,u)):v;
const clearOf=(F,f,A)=>{let g=9;for(const[x,y,z,r]of fingerChain(f,A)){const d=F.at(x,y,z)-r;if(d<g)g=d}return g};
// раскрытие пальцев по замыслу: [время, [указ., сред., безым., миз., большой]]
const opens=l=>{const K=l||[[0,O5]];return(t,o)=>{let i=0;while(i<K.length&&K[i][0]<=t)i++;const a=K[Math.max(0,i-1)],b=K[Math.min(K.length-1,i)],u=b[0]>a[0]?cl((t-a[0])/(b[0]-a[0])):0,k=u*u*(3-2*u);for(let q=0;q<5;q++)o[q]=a[1][q]+(b[1][q]-a[1][q])*k;return o}};
function* hand(c){
  const{id,d,x,tr}=c,F=fieldFor(id),h=HOLD[id],G=gripOf(id),n=Math.ceil(d*FZ-1e-6)+1,f=new Float32Array(n*NF),tmp=new Float32Array(n*NF),K=new T.Matrix4(),kp=V(),kq=Q(),op=opens(x.o),O=[],R=restFingers(id),a0=!c.from,z0=!c.to,S=[],same=[];
  const N=nest(id,F,G),deep=(F.pose(G.hand,I4),Math.min(.02,sink(F,palmRelief()))),gp=new Float32Array(n*TU),rest=new Float32Array(TU),li=new Float32Array(n);F.pose(G.hand,I4);thumbRow(F,G.pose.t,rest,0);
  // нож крутится на пальце: пока идёт оборот, палец почти прямой, а кольцо сидит посередине него (HOLD.rs: сгибы, сдвиг вперёд, от ладони, к большому пальцу)
  const rs=h.rs,rr=new Float32Array(n),Th=G.F.clone().cross(G.P).normalize(),W=rs&&x.w?curve(x.w):null;
  if(W){for(let j=0;j<n;j++){const a=W(j/FZ),b=W((j+1)/FZ),m=Math.abs(a-Math.PI*2*Math.round(a/Math.PI/2));tmp[j*NF]=(m>.03||Math.abs(b-a)>.01)&&!op(j/FZ,[0,0,0,0,0])[0]?1:0}slide(tmp,n,0,5,6,Math.max);blur(tmp,n,0,3);for(let j=0;j<n;j++){rr[j]=tmp[j*NF]*(a0?1-ease5(1-j/4):1)*(z0?1-ease5(1-(n-1-j)/12):1);tmp[j*NF]=0}}
  const shift=(k,o,i)=>{o[i]+=(G.F.x*rs[3]+G.P.x*rs[4]+Th.x*rs[5])*k;o[i+1]+=(G.F.y*rs[3]+G.P.y*rs[4]+Th.y*rs[5])*k;o[i+2]+=(G.F.z*rs[3]+G.P.z*rs[4]+Th.z*rs[5])*k},s3=[0,0,0];
  const at=j=>{const i=Math.min(c.n-1,Math.round(j/FZ*HZ))*NT;return i},set=(j,g)=>{const i=at(j);s3.fill(0);if(rr[j])shift(rr[j],s3,0);kp.set(tr[i+10]+G.P.x*li[j]+s3[0],tr[i+11]+G.P.y*li[j]+s3[1],tr[i+12]+G.P.z*li[j]+s3[2]);kq.set(tr[i+13],tr[i+14],tr[i+15],tr[i+16]);F.pose(G.hand,K.compose(kp,kq,ONE),tr[i+17],tr[i+18],g)};
  for(let j=0;j<n;j++){const i=at(j),p=at(Math.max(0,j-1));O.push(op(Math.min(d,j/FZ),[0,0,0,0,0]));let e=j>0;for(let k=10;k<NT&&e;k++)e=Math.abs(tr[i+k]-tr[p+k])<1e-6;if(rr[j]!==rr[j-1])e=false;same.push(e);S.push(Math.min(.003,(Math.abs(tr[i+17]-tr[p+17])+Math.abs(tr[i+18]-tr[p+18]))*FZ*.0002));if(e)tmp[j*NF]=tmp[(j-1)*NF];else{set(j,0);tmp[j*NF]=Math.min(.03,sink(F,N))}if(j%8===7&&!e)yield}
  // раскрытая ладонь выпрямляется и сама приподнимает рукоять
  for(let j=0;j<n;j++){const o=O[j],u=cl((o[1]+o[2]+o[3])/2.4);tmp[j*NF]=Math.max(tmp[j*NF],deep*u*u*(3-2*u))}slide(tmp,n,0,4,5,Math.max);blur(tmp,n,0,3);for(let j=0;j<n;j++)li[j]=tmp[j*NF];
  let C=null;for(let j=0;j<n;j++){const e=same[j]&&li[j]===li[j-1]&&S[j]===S[j-1];if(!e){set(j,S[j]);C=contact(id,F);thumbRow(F,G.pose.t,gp,j)}else gp.copyWithin(j*TU,(j-1)*TU,j*TU);digits(id,C,O[j],f,j);if(rr[j])for(let k=0;k<3;k++)f[j*NF+k]+=(rs[k]-f[j*NF+k])*rr[j];if(j%8===7&&!e)yield}
  // просвет берётся худший из соседних моментов: после сглаживания палец не срежет угол через рукоять
  const gw=new Float32Array(n*TU);for(let j=0;j<n;j++)for(let v=0;v<TU;v++){let g=9e9;for(let k=Math.max(0,j-2);k<=Math.min(n-1,j+2);k++)g=Math.min(g,gp[k*TU+v]);gw[j*TU+v]=g}
  const th=thumbPath(gw,n,O.map(o=>Math.min(2,o[4]||0)),rest[0],a0,z0);for(let j=0;j<n;j++)f[j*NF+12]=th[j];
  for(let c=0;c<NF;c++){if(c<12)slide(f,n,c,4,6,Math.min);blur(f,n,c,c===12?1:2)}
  let ring0=0;if(h.i){F.pose(G.hand,I4);ring0=Math.min(-.0004,clearOf(F,'index',[R[0],R[1],R[2]])-.0005)} // насколько палец прижат к кольцу в покое
  // после сглаживания каждый палец проверяется ещё раз: где задевает — выпрямляется заранее
  for(let it=0;it<4;it++){let bad=0;tmp.fill(0);for(let j=0;j<n;j++){if(same[j]&&li[j]===li[j-1]&&!O[j].some((v,q)=>v!==O[j-1][q])&&it){for(let q=0;q<4;q++)tmp[j*NF+q]=tmp[(j-1)*NF+q];continue}set(j,0);for(let q=0;q<4;q++){const go=!q&&h.i&&!O[j][0]?ringAway:away;
      const A=[0,1,2].map(k=>f[j*NF+q*3+k]);let u=0,c=clearOf(F,FF[q],A);if(c<(go===away?-.0004:ring0)){let bu=0,bc=c;for(u=.1;u<=(go===away?1.401:.901);u+=.1){c=clearOf(F,FF[q],A.map((v,k)=>go(v,k,u)));if(c>bc+.0001){bc=c;bu=u}if(c>.0002)break}u=c>.0002?u:bu;bad++}tmp[j*NF+q]=u}if(j%8===7)yield}
    if(!bad)break;for(let q=0;q<4;q++){slide(tmp,n,q,5,6,Math.max);blur(tmp,n,q,2);for(let j=0;j<n;j++)for(let k=0;k<3;k++)f[j*NF+q*3+k]=(!q&&h.i&&!O[j][0]?ringAway:away)(f[j*NF+q*3+k],k,tmp[j*NF+q])}}
  // начало и конец — ровно хват покоя
  const e=Math.min(12,n/3|0);for(let i=0;i<=e;i++){const k=ease5(1-i/e),s=ease5(1-i/4);for(let q=0;q<NF;q++){if(a0)f[i*NF+q]+=(R[q]-f[i*NF+q])*s;if(z0){const j=(n-1-i)*NF+q;f[j]+=(R[q]-f[j])*k}}if(a0)li[i]*=1-s;if(z0)li[n-1-i]*=1-k}
  // просвет над ладонью уходит в дорожку ножа
  let top=0;for(let j=0;j<c.n;j++){const u=Math.min(n-1.001,j/HZ*FZ),i=u|0,l=li[i]+(li[i+1]-li[i])*(u-i),o=j*NT;tr[o+10]+=G.P.x*l;tr[o+11]+=G.P.y*l;tr[o+12]+=G.P.z*l;if(l>top)top=l;const r=rr[i]+(rr[i+1]-rr[i])*(u-i);if(r)shift(r,tr,o+10)}
  c.lift=top;c.m=n;c.f=f}
function* work(c){yield*body(c);yield*hand(c)}
// ---------- очередь: движения ножа собираются понемногу, не больше 5 мс за раз, чтобы кадр не дёргался. Понадобилось раньше — досчитывается остаток
let cur=null,run=0;const JOBS=[];
export function bake(c){if(!c.f){const g=cur?.c===c?cur.g:work(c);for(const _ of g);if(cur?.c===c)cur=null}return c}
const pump=()=>{const t=performance.now();while(performance.now()-t<5){if(!cur){let c;while((c=JOBS.shift())&&c.f);if(!c){run=0;return}cur={c,g:work(c)}}if(cur.g.next().done)cur=null}setTimeout(pump,6)};
export function queue(l){JOBS.push(...l);if(!run){run=1;setTimeout(pump,0)}}
