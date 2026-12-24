// Вид от первого лица: настройки (угол, сдвиги, слои по видам оружия, пресеты) и анимации оружия и ножей.
import * as T from 'three';import {WEAPONS} from '/shared/weapons.js';
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// ---------- настройки
export const RANGE={fov:{min:50,max:90,step:1,def:58,unit:'°',name:'Угол обзора рук'},x:{min:-6,max:6,step:.1,def:0,unit:'см',name:'По горизонтали'},y:{min:-6,max:6,step:.1,def:0,unit:'см',name:'По глубине'},z:{min:-6,max:6,step:.1,def:0,unit:'см',name:'По вертикали'}};
export const CLASS={rifle:'винтовки',smg:'пистолеты-пулемёты',shotgun:'дробовики',sniper:'снайперские',heavy:'пулемёт',pistol:'пистолеты',knife:'ножи',nade:'гранаты и заряд'};
export const classOf=id=>{const c=WEAPONS[id]?.cat;return c==='melee'?'knife':c||'nade'};
export const BUILTIN={standard:{fov:58,x:0,y:0,z:0},close:{fov:54,x:-.6,y:-3,z:.8},far:{fov:68,x:.4,y:3.2,z:-.4},center:{fov:60,x:-5,y:1,z:-.8},low:{fov:62,x:1.2,y:1,z:-2.6}};
let S,save;const base=()=>({fov:58,x:0,y:0,z:0}),okNum=(k,v)=>typeof v==='number'&&Number.isFinite(v)&&v>=RANGE[k].min&&v<=RANGE[k].max;
const clean=o=>{const r=base();if(o)for(const k in r)if(okNum(k,o[k]))r[k]=o[k];return r};
export function initVM(store,onSave){S=store;save=onSave;const v=S.vm&&typeof S.vm==='object'?S.vm:{};S.vm={all:clean(v.all),cls:{},presets:{}};for(const c in v.cls||{})if(CLASS[c])S.vm.cls[c]=clean(v.cls[c]);for(const n in v.presets||{})if(NAME.test(n)){const p=v.presets[n];S.vm.presets[n]={all:clean(p.all),cls:Object.fromEntries(Object.entries(p.cls||{}).filter(([c])=>CLASS[c]).map(([c,q])=>[c,clean(q)]))}}}
export const NAME=/^[\p{L}\d_-]{1,20}$/u;
export const get=c=>S.vm.cls[c]||S.vm.all,layers=()=>S.vm,own=c=>!!S.vm.cls[c];
export function set(k,v,c){if(!okNum(k,v))return false;if(c&&!S.vm.cls[c])S.vm.cls[c]={...S.vm.all};(c?S.vm.cls[c]:S.vm.all)[k]=v;save();return true}
export function reset(c){if(c)delete S.vm.cls[c];else{S.vm.all=base();S.vm.cls={}}save()}
export const presets=()=>[...Object.keys(BUILTIN),...Object.keys(S.vm.presets)];
export function usePreset(n,c){const b=Object.hasOwn(BUILTIN,n)?{all:BUILTIN[n],cls:{}}:Object.hasOwn(S.vm.presets,n)?S.vm.presets[n]:null;if(!b)return false;if(c)S.vm.cls[c]={...(b.cls[c]||b.all)};else{S.vm.all={...b.all};S.vm.cls=JSON.parse(JSON.stringify(b.cls))}save();return true}
export function savePreset(n){if(!NAME.test(n)||Object.hasOwn(BUILTIN,n))return false;if(!Object.hasOwn(S.vm.presets,n)&&Object.keys(S.vm.presets).length>=12)return null;S.vm.presets[n]=JSON.parse(JSON.stringify({all:S.vm.all,cls:S.vm.cls}));save();return true}
export function deletePreset(n){if(!Object.hasOwn(S.vm.presets,n))return false;delete S.vm.presets[n];save();return true}
export const current=()=>{const eq=(a,b)=>Object.keys(RANGE).every(k=>a[k]===b[k]);if(!Object.keys(S.vm.cls).length)for(const n in BUILTIN)if(eq(BUILTIN[n],S.vm.all))return n;const j=JSON.stringify({all:S.vm.all,cls:S.vm.cls});return Object.keys(S.vm.presets).find(n=>JSON.stringify(S.vm.presets[n])===j)||''};
// ---------- дорожки: ключи {t, p:[x,y,z] м, r:[тангаж, рыскание, крен] рад, каналы}. Каналы:
// F — левая рука свободна, B — левая рука на затворе, rk — затвор назад, ro — правая ладонь раскрыта,
// w — оборот предмета вокруг кольца/центра, up — подброс, fl — раскрытие складного ножа, tw — оборот вокруг клинка
const CH=['px','py','pz','rx','ry','rz','F','B','rk','ro','w','up','fl','tw'];
function track(d,keys,snd=[]){const c={};for(const k of keys){const put=(n,v)=>(c[n]??=[]).push([k.t,v]);if(k.p)k.p.forEach((v,i)=>put('p'+'xyz'[i],v));if(k.r)k.r.forEach((v,i)=>put('r'+'xyz'[i],v));for(const n of CH.slice(6))if(n in k)put(n,k[n])}
  for(const n in c){const a=c[n];for(let i=0;i<a.length;i++){const p=a[i-1],q=a[i+1],o=a[i];o[2]=p&&q&&(q[1]-o[1])*(o[1]-p[1])>0?(q[1]-p[1])/(q[0]-p[0]):0}}return{d,c,snd}}
function at(a,t){if(!a)return 0;if(t<=a[0][0])return a[0][1];const e=a.at(-1);if(t>=e[0])return e[1];let i=1;while(a[i][0]<t)i++;const p=a[i-1],q=a[i],h=q[0]-p[0],k=(t-p[0])/h,k2=k*k,k3=k2*k;return p[1]*(2*k3-3*k2+1)+p[2]*h*(k3-2*k2+k)+q[1]*(3*k2-2*k3)+q[2]*h*(k3-k2)}
export const sample=(tr,t)=>{const o={};for(const n in tr.c)o[n]=at(tr.c[n],t);return o};
const O=[0,0,0],TAU=Math.PI*2;
export const DRAW={
  long:track(.68,[{t:0,p:[.05,-.27,.08],r:[-.62,-.35,.6],F:1},{t:.2,F:1},{t:.34,p:[-.006,.014,-.012],r:[.09,.05,-.07]},{t:.44,F:0},{t:.52,p:[.002,-.004,.004],r:[-.02,0,.02]},{t:.68,p:O,r:O}],[[.1,'draw']]),
  pistol:track(.62,[{t:0,p:[.03,-.25,.06],r:[-.8,-.1,.4],F:1},{t:.2,F:1},{t:.26,p:[-.012,.02,.0],r:[.18,.10,.22]},{t:.42,F:0,p:[.002,-.006,-.004],r:[-.05,0,-.03]},{t:.62,p:O,r:O}],[[.05,'draw']]),
  knife:track(.5,[{t:0,p:[.07,-.27,.12],r:[-1,-.7,.6]},{t:.2,p:[-.02,.03,-.035],r:[.3,.25,-.25]},{t:.33,p:[.004,-.006,.006],r:[-.06,-.05,.04]},{t:.5,p:O,r:O}],[[.06,'unsheathe']]),
  zhalo:track(.72,[{t:0,p:[.05,-.27,.10],r:[-.5,-.4,.3],w:-TAU,up:0,ro:0},{t:.18,p:[-.03,.02,-.02],r:[.12,.2,-.1],w:-TAU,up:0,ro:.2},{t:.32,up:.075,ro:1},{t:.46,w:0,up:0,ro:.7,p:[-.02,.0,-.01]},{t:.54,ro:0,p:[-.012,-.02,0],r:[-.1,0,.06]},{t:.72,p:O,r:O}],[[.05,'unsheathe'],[.47,'catch']]),
  kochevnik:track(.6,[{t:0,p:[.12,-.24,.10],r:[-.3,-1.5,.9]},{t:.24,p:[-.05,.045,-.05],r:[.35,.65,-.45]},{t:.4,p:[.01,-.012,.01],r:[-.10,-.12,.08]},{t:.6,p:O,r:O}],[[.06,'unsheathe']]),
  serp:track(.95,[{t:0,p:[.05,-.25,.08],r:[-.3,-.3,.3],w:TAU*2.25,ro:1},{t:.2,p:[-.02,.015,-.01],r:[.05,.1,0]},{t:.62,w:0,ro:1,p:[-.015,.02,-.01]},{t:.72,ro:0,p:[.01,-.012,.0],r:[-.12,-.08,.10]},{t:.95,p:O,r:O}],[[.04,'spin'],[.3,'spin'],[.66,'catch']]),
  mahaon:track(1.05,[{t:0,p:[.05,-.25,.08],r:[-.5,-.4,.5],fl:0,ro:.35},{t:.2,p:[-.02,.02,-.02],r:[.12,.2,.5],fl:0},{t:.42,r:[-.12,-.1,-.55],fl:.45,ro:.7},{t:.62,r:[.12,.12,.42],fl:.8,ro:.6},{t:.8,r:[-.10,-.04,-.18],fl:1,ro:.25,p:[-.01,.0,0]},{t:.9,ro:0},{t:1.05,p:O,r:O}],[[.16,'flick'],[.42,'flick'],[.64,'flick'],[.82,'catch']]),
  nade:track(.52,[{t:0,p:[.05,-.24,.08],r:[-.5,-.2,.5]},{t:.24,p:[-.005,.016,-.01],r:[.1,.06,-.08]},{t:.52,p:O,r:O}],[[.05,'draw']]),
  bomb:track(.6,[{t:0,p:[0,-.26,.06],r:[-.4,0,0]},{t:.34,p:[0,.012,-.008],r:[.05,0,0]},{t:.6,p:O,r:O}],[[.05,'draw']]),
};
export const INSPECT={
  long:track(4.1,[{t:0,p:O,r:O,F:0},{t:.5,p:[-.075,.055,-.045],r:[.16,.72,.30]},{t:1.25,p:[-.08,.06,-.045],r:[.22,.82,.38]},{t:1.45,F:0},{t:1.85,p:[-.17,.05,.015],r:[.30,-.55,-.95],F:1},{t:2.75,p:[-.18,.058,.02],r:[.36,-.68,-1.08],F:1},{t:3.2,F:.0,p:[-.05,.02,0],r:[.1,.12,-.1]},{t:3.45,p:[-.01,.012,-.006],r:[.06,.06,.04]},{t:4.1,p:O,r:O}],[[.1,'cloth'],[1.6,'cloth'],[3.2,'grab']]),
  pistol:track(3.5,[{t:0,p:O,r:O,F:0},{t:.3,F:1},{t:.55,p:[-.05,.05,.02],r:[.2,.95,.30]},{t:1.25,p:[-.055,.055,.025],r:[.25,1.1,.38],F:1},{t:1.8,p:[-.085,.045,.03],r:[.35,-.75,-.9],F:1},{t:2.5,p:[-.09,.05,.035],r:[.4,-.85,-1.0],F:1},{t:3.0,F:.0},{t:3.5,p:O,r:O}],[[.1,'cloth'],[1.5,'cloth'],[2.95,'grab']]),
  blade:track(3.3,[{t:0,p:O,r:O,tw:0},{t:.45,p:[-.10,.06,.02],r:[.12,-.05,-.30]},{t:1.0,tw:0},{t:1.3,p:[-.11,.065,.02],r:[.05,.15,-.15],tw:0},{t:1.9,p:[-.12,.05,-.02],r:[-.1,.1,-.25],tw:-1.35},{t:2.6,p:[-.12,.055,-.02],r:[-.05,.2,-.32],tw:-1.5},{t:3.3,p:O,r:O,tw:0}],[[.1,'cloth'],[1.7,'cloth']]),
  klyk:track(3.0,[{t:0,p:O,r:O,w:0,up:0,ro:0},{t:.4,p:[-.09,.05,.01],r:[.1,.25,-.2],w:0},{t:.75,ro:.25},{t:.95,w:0,up:.02,ro:1},{t:1.2,up:.105},{t:1.45,w:-TAU,up:0,ro:.8},{t:1.55,ro:0,p:[-.085,.025,.01],r:[.0,.2,-.15]},{t:1.6,tw:0},{t:2.0,p:[-.11,.05,-.02],r:[-.05,.15,-.25],tw:-1.3},{t:2.45,p:[-.11,.055,-.02],r:[0,.2,-.3],tw:-1.4},{t:3.0,p:O,r:O,tw:0}],[[.1,'cloth'],[.95,'spin'],[1.47,'catch']]),
  zhalo:track(3.4,[{t:0,p:O,r:O,w:0,up:0,ro:0},{t:.4,p:[-.10,.05,.0],r:[-.05,.2,-.1],w:0,up:0},{t:.7,ro:.9,up:.01},{t:1.0,up:.14},{t:1.3,w:-TAU*2,up:0,ro:.85},{t:1.4,ro:0,p:[-.09,.02,.0],r:[-.12,.15,-.05]},{t:1.55,tw:0},{t:2.0,p:[-.12,.055,-.02],r:[-.05,.1,-.3],tw:-1.35},{t:2.75,p:[-.12,.06,-.02],r:[0,.2,-.4],tw:-1.55},{t:3.4,p:O,r:O,tw:0}],[[.1,'cloth'],[.7,'spin'],[1.32,'catch']]),
  kochevnik:track(3.6,[{t:0,p:O,r:O},{t:.55,p:[-.12,.07,.0],r:[-.15,.55,-.55]},{t:1.4,p:[-.125,.075,.01],r:[-.1,.7,-.65]},{t:1.5,tw:0},{t:2.15,p:[-.12,.055,-.02],r:[-.1,.15,-.2],tw:-1.4},{t:2.85,p:[-.12,.06,-.02],r:[-.05,.25,-.3],tw:-1.55},{t:3.6,p:O,r:O,tw:0}],[[.1,'cloth'],[1.7,'cloth']]),
  serp:track(3.4,[{t:0,p:O,r:O,w:0,ro:0},{t:.4,p:[-.09,.05,.0],r:[.1,.2,.15],w:0,ro:0},{t:.62,ro:1,w:0},{t:1.75,w:-TAU*4,ro:1,p:[-.09,.055,0]},{t:1.9,ro:0,p:[-.08,.03,0],r:[.0,.1,.0]},{t:2.0,tw:0},{t:2.4,p:[-.10,.07,.0],r:[.1,.35,-.35],tw:.7},{t:2.8,p:[-.10,.075,.0],r:[.12,.4,-.4],tw:.8},{t:3.4,p:O,r:O,tw:0}],[[.1,'cloth'],[.62,'spin'],[.9,'spin'],[1.18,'spin'],[1.46,'spin'],[1.8,'catch']]),
  mahaon:track(3.9,[{t:0,p:O,r:O,fl:1,ro:0},{t:.4,p:[-.09,.045,.0],r:[.1,.15,.35],fl:1,ro:.4},{t:.7,r:[-.1,-.1,-.6],fl:.5,ro:.7},{t:.95,r:[.1,.1,.5],fl:0,ro:.35},{t:1.25,fl:0,r:[.12,.25,.1]},{t:1.5,r:[-.12,-.1,-.6],fl:.45,ro:.7},{t:1.75,r:[.12,.1,.45],fl:.8,ro:.6},{t:1.95,fl:1,ro:0,r:[-.05,.0,-.1],p:[-.09,.03,0]},{t:2.05,tw:0},{t:2.5,p:[-.12,.055,-.02],r:[-.05,.1,-.25],tw:-1.35},{t:3.2,p:[-.12,.06,-.02],r:[0,.2,-.35],tw:-1.5},{t:3.9,p:O,r:O,tw:0}],[[.45,'flick'],[.72,'flick'],[1.0,'catch'],[1.3,'flick'],[1.55,'flick'],[1.78,'flick'],[1.97,'catch']]),
  nade:track(2.6,[{t:0,p:O,r:O},{t:.5,p:[-.09,.06,.03],r:[.15,.6,-.25]},{t:1.2,p:[-.09,.065,.03],r:[.2,.9,-.3]},{t:1.8,p:[-.08,.06,.03],r:[.1,-.7,.3]},{t:2.6,p:O,r:O}],[[.1,'cloth']]),
  bomb:track(2.2,[{t:0,p:O,r:O},{t:.7,p:[0,.04,.02],r:[.5,0,0]},{t:1.4,p:[0,.04,.02],r:[.5,0,.08]},{t:2.2,p:O,r:O}]),
};
// удары ножом: по очереди справа налево и слева направо
export const SLASH=[track(.46,[{t:0,p:O,r:O},{t:.07,p:[.06,.035,.03],r:[.15,-.55,-.35]},{t:.17,p:[-.17,.0,-.13],r:[-.15,.95,.55]},{t:.25,p:[-.21,-.05,-.08],r:[-.35,1.2,.7]},{t:.46,p:O,r:O}]),track(.46,[{t:0,p:O,r:O},{t:.08,p:[-.17,.03,.0],r:[.05,.9,.5]},{t:.18,p:[.02,.0,-.15],r:[-.10,-.35,-.75]},{t:.26,p:[.09,-.04,-.08],r:[-.25,-.8,-.9]},{t:.46,p:O,r:O}])];
export const THROW=track(.55,[{t:0,p:[.05,.12,.14],r:[.5,0,0],ro:0},{t:.1,p:[-.02,.09,-.17],r:[-.5,.1,.1],ro:1},{t:.22,p:[-.08,-.10,-.16],r:[-1.1,.2,.2],ro:1},{t:.4,p:[0,-.27,.0],r:[-.6,0,0]},{t:.55,p:[0,-.27,.0],r:[-.6,0,0]}]);
export const PIN=track(.4,[{t:0,F:1,B:0},{t:.16,F:0,B:1},{t:.22,F:0,B:1},{t:.4,F:1,B:1}],[[.2,'pin']]);
export const trackOf=(set,id,k)=>set[id]||(k==='melee'?set.knife||set.blade:set[k])||set.long;
// состояние: одна дорожка за раз, прерванный осмотр плавно возвращается
export class Anim{
  constructor(){this.tr=null;this.t=0;this.k=1;this.name='';this.si=0}
  play(tr,name){this.tr=tr;this.t=0;this.k=1;this.name=name;this.si=0;this.off=false}
  stop(){if(this.tr)this.off=true}
  get busy(){return!!this.tr&&!this.off}
  step(dt,snd){if(!this.tr)return null;this.t+=dt;if(this.off)this.k=Math.max(0,this.k-dt/.14);else while(this.si<this.tr.snd.length&&this.t>=this.tr.snd[this.si][0])snd(this.tr.snd[this.si++][1]);if(this.k<=0||this.t>=this.tr.d&&this.name!=='throw'){const o=sample(this.tr,this.tr.d);this.tr=null;return o.fl!=null?{fl:1}:null}
    const o=sample(this.tr,this.t);if(this.k<1)for(const n in o)if(n==='fl')o.fl=1-(1-o.fl)*this.k;else if(n==='w')o.w=Math.abs(o.w%TAU)<.01?0:(o.w-Math.round(o.w/TAU)*TAU)*this.k;else o[n]*=this.k;return o}
}
const q0=new T.Quaternion(),e0=new T.Euler(0,0,0,'YXZ');
// поворот дорожки добавляется в осях камеры поверх обычного положения
export function applyTrack(o,p,e){p.x+=o.px||0;p.y+=o.py||0;p.z+=o.pz||0;if(o.rx||o.ry||o.rz||o.tw){q0.setFromEuler(e);const d=new T.Quaternion().setFromEuler(e0.set(o.rx||0,o.ry||0,o.rz||0,'YXZ'));q0.premultiply(d);if(o.tw)q0.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),o.tw));e.setFromQuaternion(q0,'YXZ')}}
// самостоятельное движение предмета в руке: оборот вокруг кольца или центра тяжести, подброс
export function moveSelf(w,o,h){const c=h.rev?[.0015,.1165]:[h.g[1],-h.g[0]-.02],a=o?.w||0;w.rotation.x=a;w.position.set(0,c[0]-(c[0]*Math.cos(a)-c[1]*Math.sin(a))+(o?.up||0),c[1]-(c[0]*Math.sin(a)+c[1]*Math.cos(a)))}
export {sm};
// собрать кадр рук: обычное положение + d (отдача, шаг, качание) + дорожка o + настройки игрока vm
export function place(arms,vid,h,view,vm,o,d={},op={}){
  const p=new T.Vector3(...view.p),e=new T.Euler(...view.r,'YXZ'),w=arms.r.w,u=w.userData;if(o)applyTrack(o,p,e);applyTrack(d,p,e);p.x+=vm.x*.01;p.y+=vm.z*.01;p.z-=vm.y*.01;
  if(h.k==='melee'){moveSelf(w,o,h);if(u.bl){const f=o?.fl??1;u.bl.rotation.z=Math.PI*(1-sm(0,.72,f))-TAU*(1-sm(0,1,f))*0;u.hb.rotation.z=-Math.PI*(1-sm(.22,1,f))}}
  if(o){op.F=Math.max(op.F||0,o.F||0);op.B=Math.max(op.B||0,o.B||0);op.ro=o.ro||0;if(o.rk!=null&&u.slide){u.slide.position.x=-.034*o.rk;op.bd=[-.034*o.rk,0,0]}}
  arms.r.gun.rotation.order='YXZ';arms.pose(p,e,op);
}
