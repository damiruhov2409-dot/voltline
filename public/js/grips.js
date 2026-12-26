// Хват каждого предмета в осях оружия: x вправо, y вверх, -z вперёд. Пальцы подгоняются по коробкам boxes.
import * as T from 'three';import {PALM as palmH,handFrame,handQuat,wrap,rbox,thumbTo,fingerChain,thumbChain} from './hands.js';import {FIT} from './gripfit.js';
// карта столкновений ножа (knifefield.js); без неё хват считается по коробкам
let FIELD=null;export const useField=f=>{FIELD=f},fieldOf=id=>FIELD?.(id);
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),X=V(1,0,0);
// коробка: [вперёд, вверх, вбок, полуширина, полувысота, полудлина, скругление, наклон]
const HX=.012; // HX — насколько наша ладонь короче исходной
// поворот оружия по направлению клинка/ствола и верха (в осях камеры)
export const aim=(b,up)=>{const z=V(...b).normalize().negate(),y=V(...up),x=y.clone().cross(z).normalize();y.crossVectors(z,x);return new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z),'YXZ')};
// вид от первого лица: где середина хвата и куда повёрнут предмет
export const VIEW={long:{p:[.118,-.158,-.345],r:[0,.045,0]},pistol:{p:[.075,-.125,-.43],r:[.01,.03,0]},melee:{hand:1,w:[.144,-.153,-.36],e:[.27,-.42,-.03],fr:-.62,wf:-.10,wd:-.28},nade:{p:[.128,-.142,-.355],r:[.10,.26,-.10]},bomb:{p:[0,-.25,-.42],r:[.1,0,0]},
  // у каждого ножа своё место и свой поворот кисти: кулак крупно справа внизу, тыльной стороной к глазам, предплечье уходит в угол кадра
  serp:{hand:1,w:[.107,-.163,-.264],e:[.211,-.351,.097],fr:-1.649,wf:.037,wd:.061},kerambit:{hand:1,w:[.104,-.176,-.266],e:[.214,-.393,.076],fr:-1.595,wf:-.01,wd:-.011},
  blade:{hand:1,w:[.126,-.191,-.273],e:[.05,-.427,.066],fr:-1.054,wf:-.237,wd:-.31},tesak:{hand:1,w:[.128,-.191,-.273],e:[.052,-.427,.066],fr:-1.025,wf:-.245,wd:-.322},klyk:{hand:1,w:[.128,-.19,-.27],e:[.052,-.426,.069],fr:-1.056,wf:-.205,wd:-.275},zhalo:{hand:1,w:[.112,-.185,-.274],e:[-.01,-.413,.057],fr:-.987,wf:-.189,wd:-.288},
  kochevnik:{hand:1,w:[.101,-.182,-.277],e:[-.021,-.411,.054],fr:-.864,wf:-.215,wd:-.417},sharnir:{hand:1,w:[.124,-.191,-.274],e:[.048,-.427,.065],fr:-1.079,wf:-.234,wd:-.335},ostov:{hand:1,w:[.117,-.187,-.274],e:[-.005,-.415,.057],fr:-.971,wf:-.211,wd:-.266},mahaon:{hand:1,w:[.118,-.182,-.273],e:[.042,-.419,.066],fr:-1.084,wf:-.185,wd:-.367},
  val:{p:[.122,-.165,-.32],r:[0,.04,0]},linza:{p:[.12,-.178,-.35],r:[0,.045,0]},klin:{p:[.12,-.19,-.36],r:[0,.045,0]},igla:{p:[.115,-.155,-.36],r:[0,.045,0]}};
export const viewOf=(id,k)=>VIEW[id]||VIEW[k]||VIEW.nade;
// рукояти: [вперёд, вверх, наклон назад, полуглубина, полуширина] — сняты с сечений моделей
const GRIP={chizh:[-.0065,-.02,.235,.0235,.014],strizh:[-.0075,-.016,.235,.0255,.0165],faza:[-.0075,-.016,.29,.024,.0145],kulak:[-.0165,-.008,.42,.0200,.0138],osa:[-.0135,-.02,.41,.0235,.0142],shmel:[-.0035,-.022,.06,.024,.0148],strekot:[-.0098,-.02,.36,.0220,.0142],molot:[-.046,.003,1.08,.0225,.0160],duplet:[-.042,.000,.45,.0228,.0156],granit:[-.0115,-.01,.36,.0203,.0123],linza:[-.0180,-.002,.52,.023,.015],klin:[-.0118,.008,.30,.024,.0125],lis:[-.024,-.035,.50,.022,.0150],igla:[-.017,-.036,.30,.024,.015],val:[-.1127,-.042,.30,.0235,.0148]};
// опора левой руки: [вперёд, низ, верх, полуширина] или v — вертикальная рукоять
const FORE={osa:[.262,.072,.129,.022],strekot:[.290,.056,.130,.0215],molot:[.345,-.020,.046,.0215],duplet:[.29,.026,.073,.027],granit:[.310,.060,.127,.020],linza:[.290,.088,.143,.022],lis:[.29,.002,.054,.017],igla:[.31,.005,.076,.021],val:[.235,-.026,.030,.0275]};
const VERT={shmel:[.226,.0,.0165,.0150],klin:[.306,.045,.0165,.0148]};
// рукоятка затвора: [вперёд, вверх, вбок, приём] — l: слева крючком, o: справа через верх, t: сверху; bt — шарик продольного затвора
const HANDLE={osa:[.101,.115,-.030,'l'],strekot:[.126,.109,-.030,'l'],klin:[.105,.1395,-.034,'l'],granit:[.132,.098,.040,'o'],val:[.064,.019,.045,'o'],shmel:[.126,.1255,0,'t'],linza:[-.066,.138,0,'t']},KNOB={lis:[-.002,.021,.044,.0105],igla:[.044,.038,.050,.0125]};
export const THUMBS={ // направление пясти, куда смотрит подушечка, сгибы
  grip:{d:V(.70,-.62,.36),p:V(.30,.30,-.75),f:[.42,.5]},fist:{d:V(.82,-.52,.24),p:V(-.12,-.30,-.95),f:[.62,.72]},wide:{d:V(.70,.05,.72),p:V(-.10,-.80,-.55),f:[.05,.08]},fore:{d:V(.60,-.36,.71),p:V(.45,.10,-.75),f:[.12,.3]},lift:{d:V(.42,-.75,.40),p:V(.30,.10,-.9),f:[.15,.2]},low:{d:V(.89,-.43,.15),p:V(-.10,-.42,-.90),f:[.45,.55]},open:{d:V(.76,-.38,.52),p:V(-.12,-.35,-.9),f:[.1,.15]},side:{d:V(.433,-.055,1.377),p:V(-.021,-.373,-.199),f:[.153,.422]},via:{d:V(-.098,-.587,.804),p:V(-.938,.345,-.045),f:[1,-.02]},
};
const TRIG=[.62,.62,.28],mirror=s=>s>0?1:-1;
const tilt=(v,a)=>v.applyAxisAngle(X,-a);
export function gripDefs(id,h,mb){
  const g=GRIP[id],out={},PALM=palmH()-.0005;
  if(g){const[f,u,a,hd,hw]=g,ha=Math.max(-.05,Math.min(.2,a-.30)),hb=a-.38;out.r={F:tilt(V(.30,0,-.95),ha),P:tilt(V(-.95,0,-.30),ha),o:[f,u,0],c:[.080,PALM+hw*.98+hd*.22,-.004],box:[[f,u,0,hw,.09,hd,Math.min(hw,hd)*.72,a]],i:TRIG,t:THUMBS.grip,tt:[f+hd*.75,u+.030,-hw],s:.02};
    if(h.k==='pistol')out.l={F:tilt(V(.36,0,-.93),hb),P:tilt(V(.92,.10,.36),hb),o:[f+.004,u-.012,0],c:[.086,PALM+hw+.012,-.006],box:[[f+.012,u-.01,0,hw+.0125,.09,hd+.008,.02,a]],t:THUMBS.fore,tt:[f+.045,u+.052,-hw-.004],s:.02}}
  if(FORE[id]){const[f,lo,hi,hw]=FORE[id],hh=(hi-lo)/2;out.l={F:V(.66,.16,-.73),P:V(.34,.92,.12),o:[f,(lo+hi)/2,0],c:[.080,PALM+hh*.92+hw*.2,.0],box:[[f,(lo+hi)/2,0,hw,hh,.2,Math.min(hw,hh)*.55,0]],t:THUMBS.fore,tt:[f+.055,(lo+hi)/2+hh*.25,-hw],s:.03}}
  if(VERT[id]){const[f,u,hd,hw]=VERT[id];out.l={F:V(.12,.26,-.96),P:V(.99,0,.12),o:[f,u,0],c:[.082,PALM+hw,-.004],box:[[f,u,0,hw,.09,hd,.011,0]],t:THUMBS.fist,tt:[f+hd*.6,u+.030,-hw],s:.0}}
  if(h.k==='melee'){const[f,hh,hw]=h.h,b=V(0,0,h.rev?1:-1),P=V(...(h.P||[-.93,.36,0])).normalize(),F0=P.clone().cross(b),d=h.diag??.42,F=F0.multiplyScalar(Math.cos(d)).addScaledVector(b,Math.sin(d));const H=h.hole;out.r={F,P,o:H?[H[0],H[1],0]:[f,h.g[1],0],c:H?(h.cr||[.1165,PALM+hw*.95,.0350]):[h.cx||.096,PALM+hw*.95,h.cz??-.004],box:[[f,h.g[1],0,hw,hh,.085,Math.min(hw,hh)*.8,0]],i:h.i,th:h.th,hd:h.hd,t:THUMBS[h.ts]||THUMBS.fist,tt:h.tt||[f+.034,h.g[1]+hh*.35,-hw],s:.0}}
  if(mb){const c=mb.c,z=mb.s;if(h.k==='pistol')out.mg={F:V(.55,.18,-.81),P:V(-.12,.98,.1),o:[c[0]-.012,mb.lo-.004,0],c:[.082,PALM+.004,0],box:[[c[0],mb.lo+.01,0,.014,.016,.022,.01,0]],t:THUMBS.fore,s:.03};
    else out.mg={F:V(.16,.10,-.98),P:V(.98,.05,.16),o:[c[0],mb.lo+.055,0],c:[.080,PALM+z[0],-.004],box:[[c[0],mb.lo+.055,0,z[0],.07,z[1],.008,0]],t:THUMBS.fist,s:.02}}
  if(h.k==='pistol')out.sl={F:V(.90,.36,.02),P:V(.36,-.90,-.06),o:[-.016,.066,0],c:[.098,PALM+.019,.000],box:[[-.012,.064,0,.0165,.02,.1,.008,0]],t:THUMBS.fore,s:.02};
  if(h.k==='long'){const H=HANDLE[id];if(H){const[x,y,z,m]=H;out.sl={...(m==='l'?{F:V(.50,.30,-.81),P:V(.70,-.68,.20),c:[.104,PALM+.008,.002]}:m==='o'?{F:V(.97,.02,.12),P:V(-.02,-.99,.10),c:[.118,PALM+.004,.004]}:{F:V(.88,.34,-.10),P:V(.34,-.93,-.04),c:[.112,PALM+.004,.004]}),o:[x,y,z],box:[[x,y,z,.010,.008,.010,.007,0]],t:THUMBS.fore,s:.03}}
    if(id==='linza')out.pd={F:V(.10,.52,-.85),P:V(1,-.06,.10),o:[.086,.086,-.0175],c:[.066,PALM+.003,0],box:[[.086,.09,0,.0165,.03,.09,.004,0]],t:THUMBS.open,s:.02};
    const q=h.sh||[.10,-.03];out.sh={F:V(.72,.30,-.62),P:V(-.10,.92,.36),o:[q[0],q[1],-.004],c:[.112,PALM+.012,0],box:[[q[0],q[1],0,.012,.01,.03,.009,0]],t:THUMBS.fore,s:.05}}
  if(KNOB[id]){const[x,y,z,r]=KNOB[id];out.bt={F:V(-.42,.30,-.86),P:V(-.80,-.50,.20),o:[x,y,z],c:[.118,PALM+r*.6,.010],box:[[x,y,z,r,r,r,r*.95,0]],t:THUMBS.grip,tt:[x+r*.4,y-r*.6,z-r],s:.02}}
  if(id==='lis')out.sh={F:V(.82,.36,-.44),P:V(.44,-.89,-.04),o:[.070,.052,-.002],c:[.148,.022,.010],box:[[.075,.052,0,.006,.006,.036,.005,0]],t:THUMBS.fore,s:.02};
  if(id==='duplet')out.sh={F:V(.62,.40,-.68),P:V(.72,-.66,.16),o:[.070,.060,-.012],c:[.134,PALM-.002,.006],box:[[.083,.060,0,.0225,.0095,.030,.009,0]],t:THUMBS.fore,s:.02};
  if(id==='kulak'){out.cy={F:V(.62,.22,-.75),P:V(.62,.76,.10),o:[.0765,.0545,-.004],c:[.100,PALM+.019,0],box:[[.0765,.0545,0,.0215,.0215,.023,.02,0]],t:THUMBS.fore,s:.02};out.er={F:V(.74,.52,.20),P:V(-.10,.12,1),o:[.120,.0545,-.004],c:[.074,PALM+.002,0],box:[[.111,.0545,0,.004,.004,.008,.003,0]],t:THUMBS.open,s:.03};out.ld={F:V(.24,.36,-.90),P:V(.94,-.26,.14),o:[.034,.0545,-.006],c:[.146,.026,.010],box:[[.042,.0545,0,.009,.009,.008,.008,0]],t:THUMBS.fore,s:.03}}
  if(id==='val'){out.cv={F:V(.88,.32,-.34),P:V(.34,-.93,-.06),o:[-.105,.081,-.004],c:[.106,PALM+.004,0],box:[[-.105,.070,0,.022,.012,.06,.006,0]],t:THUMBS.fore,s:.04};out.bl={F:V(.84,.30,-.44),P:V(.36,-.92,-.08),o:[.030,.066,-.012],c:[.142,.020,.004],box:[[.03,.064,-.01,.03,.006,.028,.005,0]],t:THUMBS.fore,s:.03}}
  if(h.k==='nade'){out.sl={F:V(.80,.10,-.58),P:V(.45,-.55,.70),o:[.0,(h.u||0)+.052,-.018],c:[.150,.030,.012],box:[[0,.052,-.012,.006,.006,.006,.005,0]],t:THUMBS.fore,s:.02};const r=h.r||.029;out.r={F:V(.06,.27,-.96),P:V(-.99,.06,-.05),o:[0,h.u||0,0],c:[.076,PALM+r+.001,-.004],box:[[0,0,0,r,.06,r,r*.98,0]],t:THUMBS.grip,tt:h.tt,s:.04}}
  if(h.k==='bomb'){out.r={F:V(-.12,-.22,-.97),P:V(-1,0,.12),o:[-.02,.03,.18],c:[.085,PALM,0],box:[[0,.03,0,.18,.045,.12,.012,0]],t:THUMBS.fore,s:.06};out.l={F:V(.12,-.22,-.97),P:V(1,0,.12),o:[-.02,.03,-.18],c:[.085,PALM,0],box:out.r.box,t:THUMBS.fore,s:.06}}
  return out;
}
const C={},ID=new T.Matrix4();
// готовая посадка из gripfit.js; raw — считать заново по коробкам (нужно только расчёту)
let raw=false;export const useRaw=v=>{raw=v;reset()};
function fitted(side,f){const F=V(...f.F),P=V(...f.P),w=V(...f.w),Th=handFrame(side,F,P).T;return{hand:new T.Matrix4().makeBasis(F,P.clone().negate(),Th).setPosition(w),w,q:handQuat(side,F,P,new T.Quaternion()),F,P,pose:{i:f.i,m:f.m,r:f.r,p:f.p,t:{d:V(...f.t.d),p:V(...f.t.p),f:f.t.f},s:f.s}}}
export const elbow=(id,k)=>raw?null:FIT[id]?.e?.[k];
export function grips(id,h,mb){
  if(C[id])return C[id];const d=gripDefs(id,h,mb),out={};
  for(const k in d){const q=d[k];if(!q)continue;const side=k==='r'||k==='bt'?-1:1,ft=!raw&&FIT[id]?.[k];if(ft){out[k]=fitted(side,ft);continue}const {F,P,T:Th}=handFrame(side,q.F,q.P),o=V(q.o[2],q.o[1],-q.o[0]),w=o.clone().addScaledVector(F,HX-q.c[0]).addScaledVector(P,-q.c[1]).addScaledVector(Th,-q.c[2]);
    const hand=new T.Matrix4().makeBasis(F,P.clone().negate(),Th).setPosition(w),fld=h.k==='melee'&&k==='r'?fieldOf(id)?.pose(hand,ID):null;
    const p=V(),sdf=fld?(x,y,z)=>fld.at(x,y,z):(x,y,z)=>{let m=9;for(const[f,u,s,hx,hy,hz,r,a]of q.box){p.copy(w).addScaledVector(F,x).addScaledVector(P,-y).addScaledVector(Th,z);p.x-=s;p.y-=u;p.z+=f;if(a)p.applyAxisAngle(X,a);m=Math.min(m,rbox(p.x,p.y,p.z,hx,hy,hz,r))}return m};
    const pose=wrap(sdf);if(q.i)pose.i=q.i;if(q.th)pose.t=thumbTo(sdf,V(...q.th),pose,q.t,1);else if(q.tt){p.set(q.tt[2],q.tt[1],-q.tt[0]).sub(w);pose.t=thumbTo(sdf,V(p.dot(F),-p.dot(P),p.dot(Th)),pose,q.t,q.hd)}else pose.t=q.t;if(h.k==='melee'&&!h.hole)pose.t={...pose.t,v:id==='mahaon'?2:1};pose.s=q.s;out[k]={hand,w,q:handQuat(side,F,P,new T.Quaternion()),pose,F,P}}
  return C[id]=out;
}
export const reset=()=>{for(const k in C)delete C[k]};
// большой палец: 0 — в хвате, 1 — раскрыт, 2 — отведён в сторону. v — рукоять лежит под пальцем: 1 — он сперва поднимается над ней, отводится назад, огибая её, опускается вдоль и уходит вбок, 2 — сразу ложится вдоль и уходит вбок
export function thumbAt(t,u,out){if(u<=0){if(!out)return t;out.d.copy(t.d);out.p.copy(t.p);out.f[0]=t.f[0];out.f[1]=t.f[1];return out}const M=t.v===2?THUMBS.side:t.v?THUMBS.lift:THUMBS.open,m=t.v===1&&u>1,a=u<=1?t:m&&u>1.25?u>1.5?THUMBS.side:THUMBS.via:M,b=u<=1?M:m&&u<=1.5?u>1.25?THUMBS.side:THUMBS.via:THUMBS.wide,k=u<=1?u:m?u>1.5?Math.min(1,u*2-3):u>1.25?u*4-5:u*4-4:Math.min(1,u-1);if(out){out.d.copy(a.d).normalize().lerp(b.d,k);out.p.copy(a.p).normalize().lerp(b.p,k);for(let i=0;i<2;i++)out.f[i]=a.f[i]+(b.f[i]-a.f[i])*k;return out}return{d:a.d.clone().normalize().lerp(b.d,k),p:a.p.clone().normalize().lerp(b.p,k),f:a.f.map((v,i)=>v+(b.f[i]-v)*k)}}
// поза из просчитанных каналов: f0…f11 — сгибы четырёх пальцев, f12 — большой палец, f13 — разведение
const PO={i:[0,0,0],m:[0,0,0],r:[0,0,0],p:[0,0,0],t:{d:V(),p:V(),f:[0,0]},s:0},OF=[['i','f0','f1','f2'],['m','f3','f4','f5'],['r','f6','f7','f8'],['p','f9','f10','f11']];
export function poseOf(id,o){const r=C[id].r.pose;for(const[f,a,b,c]of OF){const q=PO[f];q[0]=o[a];q[1]=o[b];q[2]=o[c]}thumbAt(r.t,o.f12,PO.t);PO.s=(r.s||0)+(o.f13||0);return PO}
// смешать позу пальцев с раскрытой ладонью
export const OPEN={i:[.22,.28,.15],m:[.26,.34,.18],r:[.32,.40,.2],p:[.36,.44,.22]};
// keep — палец, который остаётся согнутым (кольцо серпа)
export function relax(pose,k,keep,fo){if(fo){const q=relax(pose,k,keep),A={i:0,m:1,r:2,p:3};for(const f in A){const u=fo[A[f]]||0;if(u)q[f]=q[f].map((v,i)=>v+(OPEN[f][i]-v)*u)}const u=fo[4]||0;if(u)q.t={d:q.t.d.clone().lerp(THUMBS.open.d,u),p:q.t.p.clone().lerp(THUMBS.open.p,u),f:q.t.f.map((v,i)=>v+(THUMBS.open.f[i]-v)*u)};return q}if(!k)return{...pose};const o={t:{d:pose.t.d.clone().lerp(THUMBS.open.d,k),p:pose.t.p.clone().lerp(THUMBS.open.p,k),f:pose.t.f.map((v,i)=>v+(THUMBS.open.f[i]-v)*k)},s:(pose.s||0)+(.05-(pose.s||0))*k};for(const f of['i','m','r','p'])o[f]=f===keep?pose[f]:pose[f].map((v,i)=>v+(OPEN[f][i]-v)*k);return o}
export const mixPose=(a,b,k)=>k<=0?a:k>=1?b:{t:{d:a.t.d.clone().lerp(b.t.d,k),p:a.t.p.clone().lerp(b.t.p,k),f:a.t.f.map((v,i)=>v+(b.t.f[i]-v)*k)},s:(a.s||0)+((b.s||0)-(a.s||0))*k,...Object.fromEntries(['i','m','r','p'].map(f=>[f,a[f].map((v,i)=>v+(b[f][i]-v)*k)]))};
// позы левой руки у ножа: вытянутый указательный, щепоть, кулак; якорь — точка касания в осях кисти [вдоль пальцев, вверх, к большому]
const SOFT={i:[.30,.42,.22],m:[.42,.55,.30],r:[.55,.68,.34],p:[.62,.74,.38]};
export const LP={soft:{...SOFT,t:{d:V(.80,-.36,.48).normalize(),p:V(-.12,-.40,-.9),f:[.18,.25]},s:.03},point:{i:[.30,.38,.20],m:[1.02,1.28,.66],r:[1.18,1.38,.72],p:[1.22,1.42,.74],t:{d:V(.86,-.46,.22).normalize(),p:V(-.10,-.45,-.88),f:[.45,.55]},s:0},pinch:{i:[.72,.70,.28],m:[.86,.82,.38],r:[.98,.92,.44],p:[1.05,.98,.46],t:{d:V(.86,-.46,.24).normalize(),p:V(.20,.25,-.94),f:[.10,.22]},s:.02},fist:{i:[1.25,1.45,.75],m:[1.3,1.5,.8],r:[1.32,1.5,.8],p:[1.34,1.5,.8],t:THUMBS.fist,s:0}};
const PL={i:[0,0,0],m:[0,0,0],r:[0,0,0],p:[0,0,0],t:{d:V(),p:V(),f:[0,0]},s:0},LG=[['G2','fist'],['G1','point'],['G0','pinch']],F4=['i','m','r','p'];
export function leftPose(o){const p=PL,mix=(b,k)=>{for(const f of F4)for(let i=0;i<3;i++)p[f][i]+=(b[f][i]-p[f][i])*k;p.t.d.lerp(b.t.d,k);p.t.p.lerp(b.t.p,k);for(let i=0;i<2;i++)p.t.f[i]+=(b.t.f[i]-p.t.f[i])*k;p.s+=((b.s||0)-p.s)*k};mix(LP.soft,1);for(const q of LG)if(o[q[0]])mix(LP[q[1]],Math.min(1,o[q[0]]));return p}
const pad=(f,A)=>{const c=fingerChain(f,A).at(-1),g=A[0]+A[1]+A[2];return[c[0]-Math.sin(g)*c[3],c[1]-Math.cos(g)*c[3],c[2]]};
export function anchor(p,pinch){const a=pad('index',p.i);if(!pinch)return a;const t=thumbChain(p.t).at(-1);return a.map((v,i)=>v+((v+t[i])/2-v)*pinch)}
// левая рука без дела: ладонь к телу, пальцы полусогнуты
export const FREE={i:[.35,.5,.3],m:[.45,.6,.35],r:[.5,.65,.35],p:[.55,.7,.4],t:{d:V(.76,-.42,.48).normalize(),p:V(-.12,-.35,-.9),f:[.2,.25]}};
export const freeQuat=(()=>{let q;return()=>q??=handQuat(1,V(.22,.30,-.93),V(.86,-.42,.05),new T.Quaternion())})();
