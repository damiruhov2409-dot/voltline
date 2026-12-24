// Хват каждого предмета в осях оружия: x вправо, y вверх, -z вперёд. Пальцы подгоняются по коробкам boxes.
import * as T from 'three';import {handFrame,handQuat,wrap,rbox} from './hands.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),X=V(1,0,0);
// коробка: [вперёд, вверх, вбок, полуширина, полувысота, полудлина, скругление, наклон]
const PALM=.0158;
// поворот оружия по направлению клинка/ствола и верха (в осях камеры)
export const aim=(b,up)=>{const z=V(...b).normalize().negate(),y=V(...up),x=y.clone().cross(z).normalize();y.crossVectors(z,x);return new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z),'YXZ')};
// вид от первого лица: где середина хвата и куда повёрнут предмет
export const VIEW={long:{p:[.118,-.158,-.345],r:[0,.045,0]},pistol:{p:[.075,-.125,-.43],r:[.01,.03,0]},melee:{p:[.135,-.165,-.42],...(e=>({r:[e.x,e.y,e.z]}))(aim([-.36,.68,-.64],[.12,.62,.77]))},nade:{p:[.15,-.17,-.40],r:[.12,.2,-.16]},bomb:{p:[0,-.25,-.42],r:[.1,0,0]},
  serp:{p:[.115,-.125,-.40],...(e=>({r:[e.x,e.y,e.z]}))(aim([-.80,-.46,-.30],[.50,-.72,.48]))},val:{p:[.15,-.225,-.40],r:[0,.03,0]},linza:{p:[.12,-.178,-.35],r:[0,.045,0]},klin:{p:[.12,-.19,-.36],r:[0,.045,0]},igla:{p:[.115,-.155,-.36],r:[0,.045,0]}};
export const viewOf=(id,k)=>VIEW[id]||VIEW[k]||VIEW.nade;
// рукояти: [вперёд, вверх, наклон назад, полуглубина, полуширина] — сняты с сечений моделей
const GRIP={chizh:[-.0065,-.02,.235,.0235,.014],strizh:[-.0075,-.016,.235,.0255,.018],faza:[-.0075,-.016,.29,.024,.0145],kulak:[-.0045,-.018,.1,.019,.0125],osa:[-.008,-.02,.41,.0235,.014],shmel:[-.0015,-.022,.06,.024,.0145],strekot:[-.008,-.02,.36,.0215,.014],molot:[-.03,.004,.75,.021,.013],duplet:[-.027,-.028,.75,.021,.0135],granit:[-.003,-.01,.36,.02,.0105],linza:[-.0105,-.012,.58,.024,.0195],klin:[-.006,-.02,.41,.025,.0095],lis:[0,-.012,.2,.021,.0135],igla:[-.03,-.02,.35,.026,.014],val:[-.104,-.09,0,.022,.03]};
// опора левой руки: [вперёд, низ, верх, полуширина] или v — вертикальная рукоять
const FORE={osa:[.225,.072,.128,.023],strekot:[.285,.056,.115,.023],molot:[.345,-.022,.045,.019],duplet:[.30,.02,.072,.029],granit:[.315,.066,.125,.013],linza:[.275,.086,.137,.024],lis:[.30,-.013,.05,.018],igla:[.31,.017,.07,.018],val:[.22,-.085,.0,.05]};
const VERT={shmel:[.226,.0,.016,.0145],klin:[.306,.055,.016,.0145]};
export const THUMBS={ // направление пясти, куда смотрит подушечка, сгибы
  grip:{d:V(.70,-.62,.36),p:V(.30,.30,-.75),f:[.42,.5]},fist:{d:V(.82,-.52,.24),p:V(-.12,-.30,-.95),f:[.62,.72]},fore:{d:V(.60,-.36,.71),p:V(.45,.10,-.75),f:[.12,.3]},open:{d:V(.76,-.38,.52),p:V(-.12,-.35,-.9),f:[.1,.15]},
};
const TRIG=[.62,.62,.28],mirror=s=>s>0?1:-1;
const tilt=(v,a)=>v.applyAxisAngle(X,-a);
export function gripDefs(id,h,mb){
  const g=GRIP[id],out={};
  if(g){const[f,u,a,hd,hw]=g;out.r={F:tilt(V(.30,0,-.95),a),P:tilt(V(-.95,0,-.30),a),o:[f,u,0],c:[.080,PALM+hw*.98+hd*.22,-.004],box:[[f,u,0,hw,.09,hd,Math.min(hw,hd)*.72,a]],i:TRIG,t:THUMBS.grip,s:.02};
    if(h.k==='pistol')out.l={F:tilt(V(.38,-.16,-.91),a),P:tilt(V(.90,.12,.36),a),o:[f+.004,u-.012,0],c:[.086,PALM+hw+.012,-.006],box:[[f+.012,u-.01,0,hw+.0125,.09,hd+.008,.02,a]],t:THUMBS.fore,s:.02}}
  if(FORE[id]){const[f,lo,hi,hw]=FORE[id],hh=(hi-lo)/2;out.l={F:V(.74,.10,-.66),P:V(.10,.98,.12),o:[f,(lo+hi)/2,0],c:[.080,PALM+hh,.0],box:[[f,(lo+hi)/2,0,hw,hh,.2,Math.min(hw,hh)*.55,0]],t:THUMBS.fore,s:.03}}
  if(VERT[id]){const[f,u,hd,hw]=VERT[id];out.l={F:V(.12,0,-.99),P:V(.99,0,.12),o:[f,u,0],c:[.082,PALM+hw,-.004],box:[[f,u,0,hw,.09,hd,.011,0]],t:THUMBS.fist,s:.0}}
  if(h.k==='melee'){const[f,hh,hw]=h.h,b=V(0,0,h.rev?1:-1),P=V(...(h.P||[-.93,.36,0])).normalize(),F0=P.clone().cross(b),d=h.diag??.55,F=F0.multiplyScalar(Math.cos(d)).addScaledVector(b,Math.sin(d));out.r={F,P,o:[f,h.g[1],0],c:[h.cx||.085,PALM+hw*.95,h.cz??-.004],box:[[f,h.g[1],0,hw,hh,.085,Math.min(hw,hh)*.8,0]],i:h.i,t:THUMBS.fist,s:.0}}
  if(mb){const c=mb.c,z=mb.s;if(h.k==='pistol')out.mg={F:V(.55,.18,-.81),P:V(-.12,.98,.1),o:[c[0]-.012,mb.lo-.004,0],c:[.082,PALM+.004,0],box:[[c[0],mb.lo+.01,0,.014,.016,.022,.01,0]],t:THUMBS.fore,s:.03};
    else out.mg={F:V(.16,.10,-.98),P:V(.98,.05,.16),o:[c[0],mb.lo+.055,0],c:[.080,PALM+z[0],-.004],box:[[c[0],mb.lo+.055,0,z[0],.07,z[1],.008,0]],t:THUMBS.fist,s:.02}}
  if(h.k==='pistol')out.sl={F:V(.86,-.06,-.50),P:V(-.05,-1,.03),o:[-.012,.064,0],c:[.078,PALM+.022,-.006],box:[[-.012,.064,0,.0165,.02,.1,.008,0]],t:THUMBS.fore,s:.02};
  else if(h.k==='long'){const q0=FORE[id],e=h.b||(q0?[q0[0]-.075,q0[2]+.004]:h.e||[.1,.1]),hw=q0?q0[3]:.02;out.sl={F:V(.50,.30,-.81),P:V(.70,-.68,.20),o:[e[0],e[1],-hw-.004],c:[.100,PALM+.010,.004],box:[[e[0],e[1],-hw-.004,.010,.010,.024,.009,0]],t:THUMBS.fore,s:.03};
    const q=h.sh||[.10,-.03];out.sh={F:V(.72,.30,-.62),P:V(-.10,.92,.36),o:[q[0],q[1],-.004],c:[.112,PALM+.012,0],box:[[q[0],q[1],0,.012,.01,.03,.009,0]],t:THUMBS.fore,s:.05}}
  if(h.k==='nade'){out.sl={F:V(.80,.10,-.58),P:V(.45,-.55,.70),o:[.0,(h.u||0)+.052,-.018],c:[.150,.030,.012],box:[[0,.052,-.012,.006,.006,.006,.005,0]],t:THUMBS.fore,s:.02};const r=h.r||.029;out.r={F:V(.30,.06,-.95),P:V(-.95,.05,-.30),o:[0,h.u||0,0],c:[.084,PALM+r,-.004],box:[[0,0,0,r,.06,r,r*.98,0]],t:THUMBS.grip,s:.05}}
  if(h.k==='bomb'){out.r={F:V(-.12,-.22,-.97),P:V(-1,0,.12),o:[-.02,.03,.18],c:[.085,PALM,0],box:[[0,.03,0,.18,.045,.12,.012,0]],t:THUMBS.fore,s:.06};out.l={F:V(.12,-.22,-.97),P:V(1,0,.12),o:[-.02,.03,-.18],c:[.085,PALM,0],box:out.r.box,t:THUMBS.fore,s:.06}}
  return out;
}
const C={};
export function grips(id,h,mb){
  if(C[id])return C[id];const d=gripDefs(id,h,mb),out={};
  for(const k of['r','l','mg','sl','sh']){const q=d[k];if(!q)continue;const side=k==='r'?-1:1,{F,P,T:Th}=handFrame(side,q.F,q.P),o=V(q.o[2],q.o[1],-q.o[0]),w=o.clone().addScaledVector(F,-q.c[0]).addScaledVector(P,-q.c[1]).addScaledVector(Th,-q.c[2]);
    const p=V(),sdf=(x,y,z)=>{let m=9;for(const[f,u,s,hx,hy,hz,r,a]of q.box){p.copy(w).addScaledVector(F,x).addScaledVector(P,-y).addScaledVector(Th,z);p.x-=s;p.y-=u;p.z+=f;if(a)p.applyAxisAngle(X,a);m=Math.min(m,rbox(p.x,p.y,p.z,hx,hy,hz,r))}return m};
    const pose=wrap(sdf);if(q.i)pose.i=q.i;pose.t=q.t;pose.s=q.s;out[k]={w,q:handQuat(side,F,P,new T.Quaternion()),pose,F,P}}
  return C[id]=out;
}
export const reset=()=>{for(const k in C)delete C[k]};
// смешать позу пальцев с раскрытой ладонью
const OPEN={i:[.22,.28,.15],m:[.26,.34,.18],r:[.32,.40,.2],p:[.36,.44,.22]};
// keep — палец, который остаётся согнутым (кольцо серпа)
export function relax(pose,k,keep){if(!k)return pose;const o={t:{d:pose.t.d.clone().lerp(THUMBS.open.d,k),p:pose.t.p.clone().lerp(THUMBS.open.p,k),f:pose.t.f.map((v,i)=>v+(THUMBS.open.f[i]-v)*k)},s:(pose.s||0)+(.05-(pose.s||0))*k};for(const f of['i','m','r','p'])o[f]=f===keep?pose[f]:pose[f].map((v,i)=>v+(OPEN[f][i]-v)*k);return o}
export const mixPose=(a,b,k)=>k<=0?a:k>=1?b:{t:{d:a.t.d.clone().lerp(b.t.d,k),p:a.t.p.clone().lerp(b.t.p,k),f:a.t.f.map((v,i)=>v+(b.t.f[i]-v)*k)},s:(a.s||0)+((b.s||0)-(a.s||0))*k,...Object.fromEntries(['i','m','r','p'].map(f=>[f,a[f].map((v,i)=>v+(b[f][i]-v)*k)]))};
// левая рука без дела: ладонь к телу, пальцы полусогнуты
export const FREE={i:[.35,.5,.3],m:[.45,.6,.35],r:[.5,.65,.35],p:[.55,.7,.4],t:{d:V(.76,-.42,.48).normalize(),p:V(-.12,-.35,-.9),f:[.2,.25]}};
export const freeQuat=(()=>{let q;return()=>q??=handQuat(1,V(.22,.30,-.93),V(.86,-.42,.05),new T.Quaternion())})();
