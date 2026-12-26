// Поза руки с ножом, описанная так, как её видно на экране, и перевод в каналы движения (см. knifeanim.js).
// Описание: s:[x, y] — где на кадре середина кулака, доли ширины и высоты от левого верхнего угла (16:9, угол обзора 58°); z — расстояние до глаз, м;
// N — куда смотрит тыльная сторона кисти; tip:[x, y] — где на кадре остриё (near — оно ближе к игроку, чем кулак) или B — куда оно смотрит (нож зажат в кулаке) или F — куда смотрят костяшки (нож крутится сам по себе); A — куда от запястья уходит предплечье.
// Оси камеры: x вправо, y вверх, z к игроку.
import * as T from 'three';import {VIEW} from './grips.js';import {gripOf,HOLD} from './models.js';import {neutral,KLIM} from './hands.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),v3=a=>V(...a).normalize(),HY=Math.tan(29*Math.PI/180),HX=HY*16/9,MID=.088; // MID — от запястья до середины кулака
export const spot=(s,z)=>V((s[0]*2-1)*HX*z,(1-s[1]*2)*HY*z,-z);
// обратно к soft() из hands.js: какое значение канала даст нужный угол
const hard=(y,lo,hi)=>{const l=y>0?hi:lo,a=Math.min(.985,Math.abs(y)/l);return a<.55?y:Math.sign(y)*l*(.55+.45*Math.atanh((a-.55)/.45))},ang=(a,b,ax)=>Math.atan2(V().crossVectors(a,b).dot(ax),a.dot(b));
// разворот, сгиб и отклонение кисти по её осям (F — к костяшкам, P — из ладони) и направлению предплечья n (от локтя к запястью)
function joint(side,F,P,n){
  const Th=V().crossVectors(F,P).multiplyScalar(side>0?-1:1),t=V().crossVectors(n,P).normalize();if(t.dot(Th)<0)t.negate();const f=V().crossVectors(P,t).normalize();if(f.dot(n)<0)f.negate();
  return{fr:-side*ang(neutral(side,n),t,n),wf:-side*ang(n,f,t),wd:side*ang(f,F,P)}}
const cost=j=>{const o=(x,l,h)=>{const a=x>0?x/h:-x/l;return a*a+(a>.8?(a-.8)*30:0)};return o(j.wf,KLIM.ex,KLIM.fl)+o(j.wd,KLIM.ul,KLIM.ra)*1.2+(Math.abs(j.fr)>1.45?(Math.abs(j.fr)-1.45)*20:0)};
// предплечье слегка отходит от заказанного направления, если иначе кисть пришлось бы вывернуть
function arm(side,F,P,A){
  const a=v3(A),u=V().crossVectors(a,V(0,1,0)).normalize(),w=V().crossVectors(u,a),p=V();let best=null,bc=1e9;
  for(let r=0;r<=8;r++)for(let k=0;k<(r?6+r*2:1);k++){const g=r*.11,h=k/(6+r*2)*Math.PI*2;p.copy(a).multiplyScalar(Math.cos(g)).addScaledVector(u,Math.sin(g)*Math.cos(h)).addScaledVector(w,Math.sin(g)*Math.sin(h));const j=joint(side,F,P,V().copy(p).negate()),c=cost(j)+g*g*2.2;if(c<bc){bc=c;best={j,a:p.clone()}}}
  best.c=bc;return best}
// направление на остриё: точка на луче взгляда, удалённая от кулака на длину ножа
function toTip(id,C,t,near){const h=HOLD[id],L=h.m[0]-h.g[0],u=spot(t,1).normalize(),b=u.dot(C),d=b*b-C.lengthSq()+L*L;return u.multiplyScalar(b+(d>0?Math.sqrt(d)*(near?-1:1):0)).sub(C).normalize()}
// полное решение: запястье w, локоть e, каналы
export function solve(id,k,side=-1){
  const N=v3(k.N),C=spot(k.s,k.z);let F,P;
  if(k.B||k.tip){const g=gripOf(id),b=k.tip?toTip(id,C,k.tip,k.near):v3(k.B),K=new T.Matrix4(),z=b.clone().negate(),y=V(),x=V(),m=g.P.clone().negate();
    // остриё точно по B, тыльная сторона — как можно ближе к N
    m.z=0;m.normalize();const n=N.clone().addScaledVector(b,-N.dot(b)).normalize(),q=V().crossVectors(z,n);
    const c=Math.atan2(m.y,m.x);x.copy(n).multiplyScalar(Math.cos(c)).addScaledVector(q,-Math.sin(c));y.crossVectors(z,x).normalize();K.makeBasis(x,y,z);F=g.F.clone().transformDirection(K);P=g.P.clone().transformDirection(K)}
  else{F=v3(k.F);P=N.clone().negate();P.addScaledVector(F,-P.dot(F)).normalize()}
  const r=arm(side,F,P,k.A||[.35,-.45,.82]),w=C.clone().addScaledVector(F,-MID).addScaledVector(P,-.022);
  return{w,e:w.clone().addScaledVector(r.a,.42),fr:hard(r.j.fr,1.55,1.6),wf:hard(r.j.wf,KLIM.ex,KLIM.fl),wd:hard(r.j.wd,KLIM.ul,KLIM.ra),raw:r.j,c:r.c,F,P}}
// то же для левой руки у ножа: каналы Wx…Wd
export function left(k){const q=solve('',{A:[-.45,-.50,.74],...k},1);return{Wx:q.w.x,Wy:q.w.y,Wz:q.w.z,Ex:q.e.x,Ey:q.e.y,Ez:q.e.z,Wr:q.fr,Wf:q.wf,Wd:q.wd}}
// опора движения: чем поза отличается от покоя. prev — прошлая опора: угол предплечья идёт коротким путём
export function key(id,k){const v=VIEW[id],q=solve(id,k),p=[q.w.x-v.w[0],q.w.y-v.w[1],q.w.z-v.w[2]];return{p,e:[q.e.x-v.e[0]-p[0]*.35,q.e.y-v.e[1]-p[1]*.35,q.e.z-v.e[2]-p[2]*.35],fr:q.fr-v.fr,wf:q.wf-v.wf,wd:q.wd-v.wd,c:q.c}}
