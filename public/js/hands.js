// Руки от первого лица: анатомическая кисть (tools/blender/hands.py), перчатки (gloves.py), рукав, хват по форме предмета.
import * as T from 'three';import {loadBin,geo,maps} from './bin.js';import {detail} from './tex.js';import {leather} from './viewmats.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),cl=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},FN=['index','middle','ring','pinky'],F5=[...FN,'thumb'];
// strap — цвет ремешка, guard — щитки костяшек, cut — обрезанные пальцы, mesh — чья форма у перчатки; base — цвет издалека
export const STYLE={
  field:{base:'#3a3f47',strap:'#2c3036',lift:1.45},
  rigger:{base:'#7a4f2b',strap:'#5a3a20',cut:1,hem:'#4b2f1a'},
  dunes:{base:'#a48c62',strap:'#3f382e',guard:{c:'#2f2a22',r:.72}},
  forge:{base:'#8d1720',strap:'#232326',guard:{c:'#26272b',r:.58},lift:1.1},
  rime:{base:'#c3ccd2',strap:'#2f4760',nap:['#eef5fa',.35,.5]},
  watch:{base:'#1f3a2d',strap:'#2c2117',guard:{c:'#b0843a',r:.36,m:.9},lift:1.15},
  wraps:{base:'#c4b79c',strap:'#8d8068',cut:1,hem:'#b3a588',nostrap:1,nap:['#d9cdb2',.5,.62]},
  marsh:{mesh:'field',base:'#555d3c',strap:'#2f2d24',lift:1.1},
  slalom:{mesh:'dunes',base:'#b9c6d6',strap:'#1b3f7c',guard:{c:'#1b2027',r:.6}},
  charoit:{mesh:'dunes',base:'#5a2f8f',strap:'#2a1a42',guard:{c:'#251a33',r:.55},lift:1.15},
  ivolga:{mesh:'forge',base:'#c9961c',strap:'#232326',guard:{c:'#232326',r:.58}},
  zarnitsa:{mesh:'watch',base:'#9c2a16',strap:'#2a100d',guard:{c:'#c08a35',r:.36,m:.9},lift:1.1},
};
let D=null,DS=null,DA=null,RQ,RP,RM,HB=null;
export async function loadHands(restQ,restP,restM){RQ=restQ;RP=restP;RM=restM;[D,DS,DA]=await Promise.all(['hand','sleeve','arm'].map(n=>loadBin(`/assets/hands/${n}.bin`)));for(const n of F5)J[n]={p:D.joints[n],r:D.r[n]};THUMB.d0.set(...D.thumb.d).normalize();THUMB.p0.set(...D.thumb.p);THUMB.p0.addScaledVector(THUMB.d0,-THUMB.p0.dot(THUMB.d0)).normalize()}
const J={},SF=s=>s>0?'_l':'_r',m0=new T.Matrix4();
export const PALM=()=>D.palm,restOf=()=>({q:RQ,p:RP});
// кости пальцев по нашей кисти + кости-помощники: в суставе поворот делится пополам, и сгиб остаётся округлым
export function fitBones(b){
  const out={};for(const side of[1,-1]){const S=SF(side),h=RP['hand'+S],M={};out[side]=M;M.hand=RM['hand'+S];Object.assign(M,helperBones(b,S));
    for(const f of F5)for(let k=1;k<=3;k++){const nm=`${f}_0${k}`,o=b[nm+S],par=k>1?`${f}_0${k-1}`:'hand',j=J[f].p[k-1],m=RM[nm+S].clone().setPosition(h.x+side*j[0],h.y+j[1],h.z+j[2]);M[nm]=m;const l=m0.copy(M[par]).invert().multiply(m);o.position.setFromMatrixPosition(l);
      let x=b[nm+'x'+S];if(!x){x=b[nm+'x'+S]=new T.Bone();x.name=nm+'x'+S;o.parent.add(x)}x.position.copy(o.position);x.quaternion.copy(o.quaternion);M[nm+'x']=m;b[nm+S].userData.q0=Q().setFromRotationMatrix(l)}}
  return out;
}
const TX={},texOf=k=>TX[k]??=maps('/assets/hands/'+k);
export const gloveReady=id=>Promise.all([STYLE[id]?id:'field','strap','sleeve_loose','arm'].map(k=>texOf(k).ready));
// вблизи у ткани виден ворс, у литых накладок — зерно и блеск; издалека хватает простого материала
let flat=null;const FLAT=()=>flat??=(()=>{const t=new T.DataTexture(new Uint8Array([128,128,255,255]),1,1);t.needsUpdate=true;return t})();
const lit=(m,k=1)=>{m.color.setScalar(k);return m}; // тёмная ткань чуть светлее рисунка: иначе в тени пропадают швы и складки
const GM={};export function gloveMats(id,fp){return GM[id+(fp?1:0)]??=(()=>{const st=STYLE[id]||STYLE.field,t=texOf(id),s=texOf('strap'),std=(q,o)=>new T.MeshStandardMaterial({map:q.c,normalMap:q.n,aoMap:q.o,roughnessMap:q.o,metalnessMap:q.o,roughness:1,metalness:1,...o}),g=st.guard;
  const near=m=>fp?leather(m):m;return{st,skin:near(lit(st.nap&&fp?new T.MeshPhysicalMaterial({map:t.c,normalMap:t.n,aoMap:t.o,roughnessMap:t.o,metalnessMap:t.o,roughness:1,metalness:1,sheen:st.nap[1],sheenColor:st.nap[0],sheenRoughness:st.nap[2]}):std(t),st.lift)),strap:near(std(s,{color:new T.Color(st.strap).multiplyScalar(1.9)})),hard:g&&(fp?detail(new T.MeshPhysicalMaterial({color:g.c,roughness:g.r,metalness:g.m||0,vertexColors:true,normalMap:FLAT(),clearcoat:g.coat?.[0]||0,clearcoatRoughness:g.coat?.[1]||0}),g.m>.3?'gsteel':'gpoly',14,14,g.m>.3?.22:.42):new T.MeshStandardMaterial({color:g.c,roughness:g.r,metalness:g.m||0,vertexColors:true})),hem:st.hem&&new T.MeshStandardMaterial({color:st.hem,roughness:.6,vertexColors:true})}})()}
const GC={};
// сетки одной кисти: [[геометрия, материал]…]
function pieces(side,glove,fp){const id=STYLE[glove]?glove:'field',mh=STYLE[id].mesh||id,m=gloveMats(id,fp),S=SF(side),h=RP['hand'+S],g=n=>GC[n+side]??=geo(D,D.g[n],{mirror:side<0,at:[h.x,h.y,h.z]}),l=[[g((m.st.cut?'cut':'full')+(fp?'A_':'_')+mh),m.skin]];if(!m.st.nostrap)l.push([g('strap'),m.strap]);if(fp)l.push([g('rim_'+mh),m.strap]);if(m.hard&&D.g['guard_'+mh])l.push([g('guard_'+mh),m.hard]);if(D.g['plate_'+mh])l.push([g('plate_'+mh),m.hard]);if(m.hem)l.push([g('hem_'+id),m.hem]);return l}
// добавить кисти к скелету бойца; root — узел, где лежат его сетки, bm — матрица привязки
export function addHands(b,root,bm,glove,sh,fp){
  const M=fitBones(b),out=[];for(const side of[1,-1]){const S=SF(side),bs=D.bones.map(n=>b[n+S]),sk=new T.Skeleton(bs,D.bones.map(n=>M[side][n].clone().invert()));
    for(const[g,m]of pieces(side,glove,fp)){const q=new T.SkinnedMesh(g,m);q.frustumCulled=false;q.receiveShadow=true;q.castShadow=!!sh;root.add(q);q.bind(sk,bm);out.push(q)}}return out;
}
// ---------- предплечье и запястье. Кости-помощники: lower_t1, lower_t2 — половина и вся скрутка предплечья, hand_h — половина сгиба запястья
const HB3=['lower_t1','lower_t2','hand_h'];
function helperBones(b,S){const h=RP['hand'+S],m=new T.Matrix4().makeTranslation(h.x,h.y,h.z),o={};for(const n of HB3){if(!b[n+S]){const x=b[n+S]=new T.Bone();x.name=n+S;b['lowerarm'+S].add(x)}o[n]=m}return o}
const pS=V(),pP=V(),pQ=Q(),mW=new T.Matrix4(),mL=new T.Matrix4();
function setW(o,p,q,s){mL.copy(o.parent.matrixWorld).invert().multiply(mW.compose(p,q,pS.setScalar(s)));mL.decompose(o.position,o.quaternion,o.scale);o.updateMatrixWorld(true)}
// поставить помощников по текущим предплечью и кисти
const X1=V(1,0,0),wL=Q(),wH=Q(),wR=Q(),wT=Q(),wB=Q(),wV=V();
export function wristHelpers(b,side){
  const S=SF(side);if(!b['hand_h'+S])return;const l=b['lowerarm'+S],h=b['hand'+S];l.updateMatrixWorld(true);l.matrixWorld.decompose(pP,pQ,pS);const s=pS.x;wL.copy(pQ).multiply(qa.copy(RQ['lowerarm'+S]).invert());h.matrixWorld.decompose(pP,pQ,pS);const p=wV.copy(pP);wH.copy(pQ).multiply(qa.copy(RQ['hand'+S]).invert());const r=wR.copy(wL).invert().multiply(wH);
  if(r.w<0)r.set(-r.x,-r.y,-r.z,-r.w);const tw=2*Math.atan2(r.x,r.w);wT.copy(wL).multiply(qb.setFromAxisAngle(X1,tw));wB.copy(wL).multiply(qb.setFromAxisAngle(X1,tw/2));setW(b['lower_t2'+S],p,wT,s);setW(b['lower_t1'+S],p,wB,s);setW(b['hand_h'+S],p,wT.slerp(wH,.5),s);
}
// пределы запястья, рад: к ладони, к тылу, к большому пальцу, к мизинцу
export const LIM={fl:.42,ex:.46,ra:.23,ul:.44};
// с ножом кисть свободна: рабочий ход настоящего запястья, а не хват двумя руками
export const KLIM={fl:.80,ex:.80,ra:.36,ul:.55};
const soft=(x,lo,hi)=>{const l=x>0?hi:lo,a=Math.abs(x)/l;return a<.55?x:Math.sign(x)*l*(.55+.45*Math.tanh((a-.55)/.45))};
const LW=[0,0];function limitWrist(fl,dv,L=LIM){LW[0]=soft(fl,L.ex,L.fl);LW[1]=soft(dv,L.ul,L.ra);return LW}
// рука от первого лица: кисть (p, q) задана, предплечье идёт к локтю E, но никогда не ломает запястье; лишний поворот берут локоть и скрутка предплечья.
// Все промежуточные величины — общие объекты: функция вызывается дважды за кадр
const sH=Q(),sF=V(),sP=V(),sT=V(),sn=V(),sN=V(),sU=Q(),s1=V(),s0=V(),sx=V(),sl=Q(),se=V(),su=V(),sv=Q(),s2=V();
export function solveArm(b,side,p,q,E,Sh,L=LIM){
  const S=SF(side),dh=sH.copy(q).multiply(qa.copy(RQ['hand'+S]).invert()),F=sF.set(side,0,0).applyQuaternion(dh),P=sP.set(0,-1,0).applyQuaternion(dh),Th=sT.set(0,0,1).applyQuaternion(dh),n=sn.copy(p).sub(E).normalize();
  const x=n.dot(F),y=n.dot(P),z=n.dot(Th);limitWrist(Math.atan2(-y,x),Math.atan2(-z,Math.hypot(x,y)),L);const fl=LW[0],dv=LW[1],N=sN.copy(F).multiplyScalar(Math.cos(dv)*Math.cos(fl)).addScaledVector(P,-Math.cos(dv)*Math.sin(fl)).addScaledVector(Th,-Math.sin(dv)).normalize();
  const full=sU.setFromUnitVectors(F,N).multiply(dh),T1=s1.set(0,0,1).applyQuaternion(full),T0=neutral(side,N,s0);let tw=Math.atan2(N.dot(sx.crossVectors(T0,T1)),T0.dot(T1));tw*=1-sm(2.1,3.1,Math.abs(tw));const low=sl.setFromAxisAngle(N,-tw).multiply(full);
  const s=b['hand'+S].parent.matrixWorld.getMaxScaleOnAxis(),e=se.copy(RP['lowerarm'+S]).sub(RP['hand'+S]).multiplyScalar(s).applyQuaternion(low).add(p),U=su.copy(e).sub(Sh).normalize(),up=sv.setFromUnitVectors(N,U).multiply(low),u0=s2.copy(RP['upperarm'+S]).sub(RP['lowerarm'+S]).multiplyScalar(s).applyQuaternion(up).add(e);
  setW(b['upperarm'+S],u0,up.multiply(RQ['upperarm'+S]),s);setW(b['lowerarm'+S],e,low.multiply(RQ['lowerarm'+S]),s);setW(b['hand'+S],p,q,s);wristHelpers(b,side);
}
// нейтральный поворот предплечья: большой палец смотрит вверх и чуть внутрь
export function neutral(side,N,out=V()){out.set(side*.35,1,0);return out.addScaledVector(N,-out.dot(N)).normalize()}
// кисть от предплечья: N — направление предплечья, fr — разворот (к ладони вверх +), wf — сгиб к ладони, wd — отклонение к большому пальцу
const ht=V(),hp=V(),hf=V();
export function handFrom(side,N,fr,wf,wd,out=Q()){
  limitWrist(wf,wd,KLIM);wf=LW[0];wd=LW[1];fr=soft(fr,1.55,1.6);const t=neutral(side,N,ht).applyAxisAngle(N,-side*fr),p=(side<0?hp.crossVectors(t,N):hp.crossVectors(N,t)).normalize(),f=hf.copy(N);qb.setFromAxisAngle(t,wf*-side);f.applyQuaternion(qb);p.applyQuaternion(qb);qb.setFromAxisAngle(p,wd*side);f.applyQuaternion(qb);return handQuat(side,f,p,out);
}
// ---------- предплечье от первого лица: голая рука (tools/blender/arm.py), у локтя — закатанный рукав в цвет одежды (sleeves.py)
const SM={},SG={},cloth=c=>{const q=new T.Color(c),h={};q.getHSL(h);return q.setHSL(h.h,h.s*.62,h.l).multiplyScalar(1.35)};
const sleeveMat=c=>SM[c]??=(()=>{const t=texOf('sleeve_loose');return detail(new T.MeshStandardMaterial({side:T.DoubleSide,map:t.c,normalMap:t.n,aoMap:t.o,roughnessMap:t.o,roughness:1,color:cloth(c)}),'fabric',11,6.4,.55)})();
// кожа: свет чуть заходит за границу тени и краснеет — так просвечивает живая ткань
const TONE='#c59377',skinMat=c=>SM['s'+c]??=(()=>{const t=texOf('arm'),k=new T.Color(c),b=new T.Color(TONE),m=new T.MeshPhysicalMaterial({map:t.c,normalMap:t.n,aoMap:t.o,roughnessMap:t.o,roughness:1,metalness:0,specularIntensity:.75,color:new T.Color(k.r/b.r*.84,k.g/b.g*.93,k.b/b.b*1.02)});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
{float w=dot(normal,directionalLights[0].direction);reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(.075,.028,.018)*smoothstep(-.34,.05,w)*smoothstep(.5,.0,w);}
#endif`)};m.customProgramCacheKey=()=>'skin';return m})();
export function addArms(b,root,bm,{skin=TONE,c='#8a7352'}={},sh){
  for(const side of[1,-1]){const S=SF(side),h=RP['hand'+S],H=helperBones(b,S);for(const[B,k,m]of[[DA,'arm',skinMat(skin)],[DS,'rolled',sleeveMat(c)]]){const sk=new T.Skeleton(B.bones.map(n=>b[n+S]),B.bones.map(n=>(H[n]||RM[n+S]).clone().invert())),o=new T.SkinnedMesh(SG[k+side]??=geo(B,B.g[k],{mirror:side<0,at:[h.x,h.y,h.z]}),m);o.frustumCulled=false;o.receiveShadow=true;o.castShadow=!!sh;root.add(o);o.bind(sk,bm)}}
}
// ---------- хват. Система кисти: F — вдоль пальцев, P — из ладони, T — к большому пальцу
const bf=V(),bp=V(),bt=V(),basis=(f,p,m)=>{bf.copy(f).normalize();bp.copy(p).addScaledVector(bf,-p.dot(bf)).normalize();return m.makeBasis(bf,bp,bt.crossVectors(bf,bp))},Bm=(f,p)=>basis(f,p,new T.Matrix4()),m1=new T.Matrix4(),m2=new T.Matrix4(),HI={};
export function handFrame(side,F,P){const f=F.clone().normalize(),p=P.clone().addScaledVector(f,-P.dot(f)).normalize(),t=f.clone().cross(p).multiplyScalar(side>0?-1:1);return{F:f,P:p,T:t}}
export function handQuat(side,F,P,out){return out.setFromRotationMatrix(basis(F,P,m1).multiply(HI[side]??=Bm(V(side,0,0),V(0,-1,0)).invert())).multiply(RQ['hand'+(side>0?'_l':'_r')])}
const Zax=V(0,0,1),qa=Q(),qb=Q();
export const THUMB={d0:V(1,0,0),p0:V(0,-1,0)};
// углы пальцев → локальные повороты костей; pose: {i,m,r,p:[пястный,средний,конечный], s:развод, t:{d,p,f}}
// постоянные величины сустава: имя кости и её помощника, исходный поворот от родителя, оси сгиба и разводки
const JC={},hx=nm=>nm.slice(0,-2)+'x'+nm.slice(-2),fR=Q(),fD=V(),fP=V();
function joints(side){const S=side>0?'_l':'_r',c={f:[],t:[]},ax=(v,rq)=>v.clone().applyQuaternion(rq.clone().invert());
  FN.forEach((n,i)=>{for(let k=0;k<3;k++){const nm=`${n}_0${k+1}${S}`,rq=RQ[nm];if(rq)c.f.push({nm,hx:hx(nm),n:n[0],i,k,rel:RQ[k?`${n}_0${k}${S}`:'hand'+S].clone().invert().multiply(rq),ax:ax(Zax,rq),sp:ax(V(0,1,0),rq)})}});
  const W=v=>V(side*v.x,v.y,v.z),d0=W(THUMB.d0),p0=W(THUMB.p0),a=d0.clone().cross(p0).normalize();c.b0=Bm(d0,p0).invert();c.hi=RQ['hand'+S].clone().invert();for(const k of[1,2,3]){const nm=`thumb_0${k}${S}`,rq=RQ[nm];c.t.push({nm,hx:hx(nm),rq,rel:k>1?RQ[`thumb_0${k-1}${S}`].clone().invert().multiply(rq):null,ax:ax(a,rq)})}return c}
export function fingers(b,side,pose){
  const c=JC[side]??=joints(side);for(const j of c.f){const o=b[j.nm];if(!o)continue;const q=qa.copy(j.rel);if(!j.k&&pose.s)q.multiply(qb.setFromAxisAngle(j.sp,(1.5-j.i)*pose.s*-side));o.quaternion.copy(q.multiply(qb.setFromAxisAngle(j.ax,(pose[j.n]||pose.m)[j.k]*-side)));half(b,j.hx,o)}
  const t=pose.t;if(!t)return;fR.setFromRotationMatrix(basis(fD.set(side*t.d.x,t.d.y,t.d.z),fP.set(side*t.p.x,t.p.y,t.p.z),m1).multiply(c.b0));const j=c.t[0];b[j.nm].quaternion.copy(c.hi).multiply(fR).multiply(j.rq);half(b,j.hx,b[j.nm]);
  for(let k=1;k<3;k++){const j=c.t[k];b[j.nm].quaternion.copy(qa.copy(j.rel).multiply(qb.setFromAxisAngle(j.ax,t.f[k-1])));half(b,j.hx,b[j.nm])}
}
// помощник сустава: половина поворота кости от исходного
function half(b,nm,o){const x=b[nm];if(x)x.quaternion.copy(o.userData.q0).slerp(o.quaternion,.5)}
// толщина фаланг в перчатке относительно замера по костям: подушечки выступают сильнее всего
const FAT=[.96,1.0,1.10];
// подобрать сгибы: каждая фаланга сгибается, пока не коснётся предмета. sdf — в системе кисти (вдоль пальцев, вверх, к большому)
export function wrap(sdf,only){
  const out={};for(const n of FN){const f=J[n],p=[...f.p[0]],A=[0,0,0];let ang=0,q=p;const mx=[1.5,1.75,1.15];
    for(let k=0;k<3;k++){const l=Math.hypot(f.p[k+1][0]-f.p[k][0],f.p[k+1][2]-f.p[k][2]),dz=(f.p[k+1][2]-f.p[k][2])/l;let a=k===2?.12:.0;const tip=x=>[q[0]+Math.cos(ang+a)*x,q[1]-Math.sin(ang+a)*x,q[2]+dz*x],lim=k===2?Math.min(mx[2],A[1]*.75+.12):mx[k];
      for(;a<lim;a+=.03){let c=9;for(const e of k===2?[.35,.7,.95]:[.4,.7,1]){const r=f.r[k]+(f.r[k+1]-f.r[k])*e,s=tip(l*e);c=Math.min(c,sdf(s[0],s[1],s[2])-r*FAT[k])}if(c<0)break}
      A[k]=a;const e=tip(l);ang+=a;q=e}
    // конечная фаланга упёрлась, ещё не согнувшись: отступает сначала она, затем средняя, затем первая
    const deep=()=>{let g=9;for(const[x,y,z,r]of fingerChain(n,A))g=Math.min(g,sdf(x,y,z)-r);return g};let g=deep();
    for(let i=0;g<-.0006&&i<60;i++){let bk=-1,bg=g;for(let k=2;k>=0;k--){const v=A[k];if(v<(k===2?.02:.03))continue;A[k]=v-.03;const c=deep();A[k]=v;if(c>bg+(k?0:.00015)){bg=c;bk=k}}if(bk<0)break;A[bk]-=.03;g=bg}
    out[n[0]]=A}return out;
}
// большой палец: ищем положение, при котором подушечка ложится в точку goal на предмете, не проходя сквозь него и сквозь указательный
const TH={d:V(.80,-.34,.50).normalize(),p:V(-.10,-.55,-.83)};
export function thumbTo(sdf,goal,pose,seed,hard){ // hard — несколько начальных положений и жёсткий запрет входить в предмет
  const j=J.thumb.p.map(p=>V(...p)),v=[1,2,3].map(k=>j[k].clone().sub(j[k-1])),R=J.thumb.r,base=Bm(THUMB.d0,THUMB.p0).invert(),ax0=THUMB.d0.clone().cross(THUMB.p0).normalize(),M=new T.Matrix4(),r1=Q(),pt=[V(),V(),V(),V()],ax=V(),d=V(),p=V(),a=V(),pad=V();
  // указательный палец как цепочка шаров
  const idx=[];for(const[f,n]of[['i','index'],['m','middle']]){const q=J[n],A=pose[f];let c=V(...q.p[0]),g=0;for(let k=0;k<3;k++){const l=V(...q.p[k+1]).distanceTo(V(...q.p[k]));g+=A[k];for(const e of[.15,.5,.85])idx.push([c.x+Math.cos(g)*l*e,c.y-Math.sin(g)*l*e,c.z,q.r[k]]);c.x+=Math.cos(g)*l;c.y-=Math.sin(g)*l}}
  const s0=seed||{d:TH.d,p:TH.p,f:[.3,.4]},d0=s0.d.clone().normalize(),p0=s0.p.clone().addScaledVector(d0,-s0.p.dot(d0)).normalize(),e0=d0.clone().cross(p0);
  const get=x=>{d.copy(d0).addScaledVector(p0,x[0]).addScaledVector(e0,x[1]).normalize();p.copy(p0).addScaledVector(e0,x[2]);p.addScaledVector(d,-p.dot(d)).normalize();return{d:d.clone(),p:p.clone(),f:[x[3],x[4]]}};
  const cost=x=>{get(x);r1.setFromRotationMatrix(M.copy(Bm(d,p)).multiply(base));ax.copy(ax0).applyQuaternion(r1);pt[0].copy(j[0]);pt[1].copy(v[0]).applyQuaternion(r1).add(pt[0]);pt[2].copy(v[1]).applyQuaternion(r1).applyAxisAngle(ax,x[3]).add(pt[1]);pt[3].copy(v[2]).applyQuaternion(r1).applyAxisAngle(ax,x[3]+x[4]).add(pt[2]);pad.copy(p).applyAxisAngle(ax,x[3]+x[4]);
    a.copy(pt[3]).lerp(pt[2],.3).addScaledVector(pad,R[3]*.95);let c=a.distanceToSquared(goal)*9e3;
    for(const[k,e]of[[0,.75],[1,.25],[1,.6],[1,1],[2,.35],[2,.7],[2,1]]){a.copy(pt[k]).lerp(pt[k+1],e);const r=(R[k]+(R[k+1]-R[k])*e)*.96,g=sdf(a.x,a.y,a.z)-r;if(g<0)c+=g*g*(hard?6e5:9e4);if(k)for(const q of idx){const w=Math.hypot(a.x-q[0],a.y-q[1],a.z-q[2])-(r+q[3])*.92;if(w<0)c+=w*w*4e4}}
    const lim=(v,l,h)=>{const o=v<l?l-v:v>h?v-h:0;return o*o*40};c+=.35*(x[0]*x[0]+x[1]*x[1])+.25*x[2]*x[2]+.05*x[3]*x[3]+.08*(x[4]-.25)**2;c+=lim(x[0],-.45,.55)+lim(x[1],-.5,.5)+lim(x[2],-.6,.6)+lim(x[3],-.05,.95)+lim(x[4],-.12,1.2);return c};
  let X=null,B=1e9;for(const z of hard?[[0,0,0],[.3,0,0],[-.25,.2,0],[0,-.3,.2],[.25,.3,-.2],[-.2,-.25,-.3]]:[[0,0,0]])for(const o of hard?[0,.35]:[0]){let x=[...z,s0.f[0]+o,s0.f[1]+o],b=cost(x);for(let st=.24;st>.006;st*=.62)for(let it=0;it<10;it++){let ok=false;for(let k=0;k<5;k++)for(const g of[st,-st]){const y=x.slice();y[k]+=g;const c=cost(y);if(c<b-1e-7){b=c;x=y;ok=true}}if(!ok)break}if(b<B){B=b;X=x}}
  return get(X);
}
// большой палец цепочкой шаров [x,y,z,r] — для проверки просвета
export function thumbChain(t){
  const j=J.thumb.p.map(p=>V(...p)),R=J.thumb.r,M=Bm(t.d,t.p).multiply(Bm(THUMB.d0,THUMB.p0).invert()),q=Q().setFromRotationMatrix(M),ax=THUMB.d0.clone().cross(THUMB.p0).normalize().applyQuaternion(q),out=[];let c=j[0].clone(),g=0;
  for(let k=0;k<3;k++){if(k)g+=t.f[k-1];const l=j[k+1].clone().sub(j[k]).applyQuaternion(q).applyAxisAngle(ax,g);for(const e of k?[.2,.5,.8,1]:[.7,.95])out.push([c.x+l.x*e,c.y+l.y*e,c.z+l.z*e,(R[k]+(R[k+1]-R[k])*e)*.93]);c.add(l)}return out}
// палец цепочкой шаров по трём сгибам
export function fingerChain(f,A){const j=J[f],q=[...j.p[0]],o=[];let g=0;for(let k=0;k<3;k++){const a=j.p[k],b=j.p[k+1],l=Math.hypot(b[0]-a[0],b[2]-a[2]),dz=(b[2]-a[2])/l;g+=A[k];const c=Math.cos(g),s=Math.sin(g);for(const e of k===2?[.35,.7,.95]:[.4,.7,1])o.push([q[0]+c*l*e,q[1]-s*l*e,q[2]+dz*l*e,(j.r[k]+(j.r[k+1]-j.r[k])*e)*FAT[k]]);q[0]+=c*l;q[1]-=s*l;q[2]+=dz*l}return o}
// рельеф раскрытой ладони с выпрямленными пальцами: высота поверхности над плоскостью костей по клеткам 2 мм. Ниже него ножу нельзя
let RL=null;
export function palmRelief(){
  if(RL)return RL;const g=geo(D,D.g.full),p=g.attributes.position,bi=g.attributes.skinIndex,bw=g.attributes.skinWeight,no=new Set(D.bones.map((n,i)=>/^thumb_0/.test(n)?i:-1)),s=.002,x0=-.05,z0=-.07,nx=130,nz=70;let h=new Float32Array(nx*nz).fill(-1);
  for(let i=0;i<p.count;i++){let w=0;for(let k=0;k<4;k++)if(no.has(bi.array[i*4+k]))w+=bw.array[i*4+k];if(w>90)continue;const a=Math.round((p.getX(i)-x0)/s),b=Math.round((p.getZ(i)-z0)/s);if(a>=0&&b>=0&&a<nx&&b<nz)h[b*nx+a]=Math.max(h[b*nx+a],-p.getY(i))}
  const q=h.slice();for(let b=1;b<nz-1;b++)for(let a=1;a<nx-1;a++){const i=b*nx+a;if(q[i]<0){let m=0,n=0;for(const e of[1,-1,nx,-nx])if(q[i+e]>0){m+=q[i+e];n++}if(n>1)h[i]=m/n}}
  const mk=h=>({at(x,z){const a=Math.round((x-x0)/s),b=Math.round((z-z0)/s);return a<0||b<0||a>=nx||b>=nz?-1:h[b*nx+a]},
    // копия рельефа с углублением там, где нож лежит в обычном хвате: точки [x,y,z,…]
    nest(P){const q=h.slice();for(const l of P)for(let i=0;i<l.length;i+=3){const y=-l[i+1]-.0008,a=Math.round((l[i]-x0)/s),b=Math.round((l[i+2]-z0)/s);for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){const c=a+u,d=b+v;if(c>=0&&d>=0&&c<nx&&d<nz&&y>-.01&&q[d*nx+c]>y)q[d*nx+c]=y}}return mk(q)}});return RL=mk(h)}
export const rbox=(x,y,z,hx,hy,hz,r)=>{const a=Math.abs(x)-hx+r,b=Math.abs(y)-hy+r,c=Math.abs(z)-hz+r;return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(c,0))+Math.min(Math.max(a,b,c),0)-r};
