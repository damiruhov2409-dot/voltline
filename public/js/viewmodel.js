// Вид от первого лица: настройки (угол, сдвиги, слои по видам оружия, пресеты) и анимации оружия и ножей.
import * as T from 'three';import {WEAPONS} from '/shared/weapons.js';import {fold} from './knives.js';import {poseOf} from './grips.js';import {applyParts} from './gunanim.js';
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
const CH=['px','py','pz','rx','ry','rz','F','B','rk','ro','w','up','ux','uz','fr','wf','wd','gt','hr','fa','fb','an','li','sl','fd','mo','mr','mv','bo','bp','pu','cw','cs','ej','br','sf','xr','xv','rv','lv','sv','hv','bv','cv','hm','th','Wr','Wf','Wd','Wk','Wq','wv','hk'],STEP=new Set(['mv','xv','rv','lv','sv','hv','bv','Wq']),OF=['oi','om','or','op','ot'];
export function track(d,keys,snd=[]){const c={};for(const k of keys){const put=(n,v)=>(c[n]??=[]).push([k.t,v]);if(k.p)k.p.forEach((v,i)=>put('p'+'xyz'[i],v));if(k.r)k.r.forEach((v,i)=>put('r'+'xyz'[i],v));if(k.e)k.e.forEach((v,i)=>put('e'+'xyz'[i],v));if(k.o)k.o.forEach((v,i)=>put(OF[i],v));if(k.m)k.m.forEach((v,i)=>put('m'+i,v));for(const n of['W','E','K'])if(k[n])k[n].forEach((v,i)=>put(n+'xyz'[i],v));if(k.G)k.G.forEach((v,i)=>put('G'+i,v));if(k.x)k.x.forEach((v,i)=>put('x'+i,v));for(const n of CH.slice(6))if(n in k)put(n,k[n])}
  for(const n in c){const a=c[n];for(let i=0;i<a.length;i++){const p=a[i-1],q=a[i+1],o=a[i];o[2]=p&&q&&(q[1]-o[1])*(o[1]-p[1])>0?(q[1]-p[1])/(q[0]-p[0]):0}}return{d,c,snd}}
// кубический сплайн с непрерывным ускорением, на концах скорость ноль: движение нигде не замирает на ключах
export function spline(ts,ys){
  const n=ts.length,a=new Float64Array(n),b=new Float64Array(n),c=new Float64Array(n),r=new Float64Array(n),m=new Float64Array(n);b[0]=b[n-1]=1;
  for(let i=1;i<n-1;i++){const h0=ts[i]-ts[i-1],h1=ts[i+1]-ts[i];a[i]=1/h0;b[i]=2*(1/h0+1/h1);c[i]=1/h1;r[i]=3*((ys[i]-ys[i-1])/(h0*h0)+(ys[i+1]-ys[i])/(h1*h1))}
  for(let i=1;i<n;i++){const w=a[i]/b[i-1];b[i]-=w*c[i-1];r[i]-=w*r[i-1]}m[n-1]=r[n-1]/b[n-1];for(let i=n-2;i>=0;i--)m[i]=(r[i]-c[i]*m[i+1])/b[i];
  return t=>{if(t<=ts[0])return ys[0];if(t>=ts[n-1])return ys[n-1];let i=1;while(ts[i]<t)i++;const h=ts[i]-ts[i-1],k=(t-ts[i-1])/h,k2=k*k,k3=k2*k;return ys[i-1]*(2*k3-3*k2+1)+m[i-1]*h*(k3-2*k2+k)+ys[i]*(3*k2-2*k3)+m[i]*h*(k3-k2)}}
function at(a,t){if(!a)return 0;if(t<=a[0][0])return a[0][1];const e=a.at(-1);if(t>=e[0])return e[1];let i=1;if(a.length>12){let l=1,r=a.length-1;while(l<r){const m=l+r>>1;if(a[m][0]<t)l=m+1;else r=m}i=l}else while(a[i][0]<t)i++;const p=a[i-1],q=a[i],h=q[0]-p[0],k=(t-p[0])/h,k2=k*k,k3=k2*k;return p[1]*(2*k3-3*k2+1)+p[2]*h*(k3-2*k2+k)+q[1]*(3*k2-2*k3)+q[2]*h*(k3-k2)}
const mono=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// где рука в момент t: между опорами a и b, arc — обход вокруг оружия. Перехваты: [начало, конец, опора, дуга]
export function handAt(list,t,base){let a=base,b=base,k=1,arc=null;for(const m of list){if(t<m[0])break;a=b;b=m[2];k=m[1]>m[0]?mono(m[0],m[1],t):1;arc=m[3]}return{a,b,k,d:arc&&k>0&&k<1?arc.map(v=>v*Math.sin(Math.PI*k)):null}}
const step=(a,t)=>{let v=a[0][1];for(const k of a){if(k[0]>t)break;v=k[1]}return v};
export const sample=(tr,t)=>{const o={};for(const n in tr.c)o[n]=STEP.has(n)?step(tr.c[n],t):at(tr.c[n],t);if(tr.L)o.L=handAt(tr.L,t,'l');if(tr.R)o.R=handAt(tr.R,t,'r');return o};
// то же в готовый объект, без нового на каждый кадр
export const sampleTo=(o,tr,t)=>{for(const n in tr.c)o[n]=STEP.has(n)?step(tr.c[n],t):at(tr.c[n],t);return o};
const O=[0,0,0],TAU=Math.PI*2;
export const DRAW={
  long:track(.68,[{t:0,p:[.05,-.27,.08],r:[-.62,-.35,.6],F:1},{t:.2,F:1},{t:.34,p:[-.006,.014,-.012],r:[.09,.05,-.07]},{t:.44,F:0},{t:.52,p:[.002,-.004,.004],r:[-.02,0,.02]},{t:.68,p:O,r:O}],[[.1,'draw']]),
  pistol:track(.62,[{t:0,p:[.03,-.25,.06],r:[-.8,-.1,.4],F:1},{t:.2,F:1},{t:.26,p:[-.012,.02,.0],r:[.18,.10,.22]},{t:.42,F:0,p:[.002,-.006,-.004],r:[-.05,0,-.03]},{t:.62,p:O,r:O}],[[.05,'draw']]),
  nade:track(.52,[{t:0,p:[.05,-.24,.08],r:[-.5,-.2,.5]},{t:.24,p:[-.005,.016,-.01],r:[.1,.06,-.08]},{t:.52,p:O,r:O}],[[.05,'draw']]),
  bomb:track(.6,[{t:0,p:[0,-.26,.06],r:[-.4,0,0]},{t:.34,p:[0,.012,-.008],r:[.05,0,0]},{t:.6,p:O,r:O}],[[.05,'draw']]),
};
export const INSPECT={
  long:track(4.1,[{t:0,p:O,r:O,F:0},{t:.5,p:[-.075,.055,-.045],r:[.16,.72,.30]},{t:1.25,p:[-.08,.06,-.045],r:[.22,.82,.38]},{t:1.45,F:0},{t:1.85,p:[-.17,.05,.015],r:[.30,-.55,-.95],F:1},{t:2.75,p:[-.18,.058,.02],r:[.36,-.68,-1.08],F:1},{t:3.2,F:.0,p:[-.05,.02,0],r:[.1,.12,-.1]},{t:3.45,p:[-.01,.012,-.006],r:[.06,.06,.04]},{t:4.1,p:O,r:O}],[[.1,'cloth'],[1.6,'cloth'],[3.2,'grab']]),
  pistol:track(3.5,[{t:0,p:O,r:O,F:0},{t:.3,F:1},{t:.55,p:[-.05,.05,.02],r:[.2,.95,.30]},{t:1.25,p:[-.055,.055,.025],r:[.25,1.1,.38],F:1},{t:1.8,p:[-.085,.045,.03],r:[.35,-.75,-.9],F:1},{t:2.5,p:[-.09,.05,.035],r:[.4,-.85,-1.0],F:1},{t:3.0,F:.0},{t:3.5,p:O,r:O}],[[.1,'cloth'],[1.5,'cloth'],[2.95,'grab']]),
  nade:track(2.6,[{t:0,p:O,r:O},{t:.5,p:[-.09,.06,.03],r:[.15,.6,-.25]},{t:1.2,p:[-.09,.065,.03],r:[.2,.9,-.3]},{t:1.8,p:[-.08,.06,.03],r:[.1,-.7,.3]},{t:2.6,p:O,r:O}],[[.1,'cloth']]),
  bomb:track(2.2,[{t:0,p:O,r:O},{t:.7,p:[0,.04,.02],r:[.5,0,0]},{t:1.4,p:[0,.04,.02],r:[.5,0,.08]},{t:2.2,p:O,r:O}]),
};
export const HOLSTER={
  long:track(.20,[{t:0,p:O,r:O,F:0},{t:.20,p:[.05,-.27,.07],r:[-.55,-.3,.5],F:.6}],[[.03,'cloth']]),pistol:track(.17,[{t:0,p:O,r:O,F:0},{t:.17,p:[.04,-.25,.05],r:[-.7,-.1,.3],F:1}],[[.03,'cloth']]),nade:track(.16,[{t:0,p:O,r:O},{t:.16,p:[.05,-.24,.06],r:[-.4,-.1,.3]}]),bomb:track(.18,[{t:0,p:O,r:O},{t:.18,p:[0,-.26,.05],r:[-.4,0,0]}])};
export const THROW=track(.55,[{t:0,p:[.05,.12,.14],r:[.5,0,0],ro:0},{t:.1,p:[-.02,.09,-.17],r:[-.5,.1,.1],ro:1},{t:.22,p:[-.08,-.10,-.16],r:[-1.1,.2,.2],ro:1},{t:.4,p:[0,-.27,.0],r:[-.6,0,0]},{t:.55,p:[0,-.27,.0],r:[-.6,0,0]}]);
export const PIN=track(.4,[{t:0,F:1,B:0},{t:.16,F:0,B:1},{t:.22,F:0,B:1},{t:.4,F:1,B:1}],[[.2,'pin']]);
// прерванная дорожка гаснет: каналы к нулю, руки к обычному хвату, видимость деталей — как в покое
export function fade(o,k){if(k<1)for(const n in o)if(STEP.has(n))delete o[n];else if(n==='L'||n==='R')o[n].w=k;else o[n]*=k;return o}
export const trackOf=(set,id,k)=>set[id]||set[k]||set.long;
// состояние: одна дорожка за раз, прерванный осмотр плавно возвращается
export class Anim{
  constructor(){this.tr=null;this.t=0;this.k=1;this.name='';this.si=0}
  play(tr,name){this.tr=tr;this.t=0;this.k=1;this.name=name;this.si=0;this.off=false}
  stop(){if(this.tr)this.off=true}
  get busy(){return!!this.tr&&!this.off}
  // можно ли уже начать осмотр
  get free(){return!this.busy}
  step(dt,snd){if(!this.tr)return null;this.t+=dt;if(this.off)this.k=Math.max(0,this.k-dt/.14);else while(this.si<this.tr.snd.length&&this.t>=this.tr.snd[this.si][0])snd(this.tr.snd[this.si++][1],this.id);if(this.k<=0||this.t>=this.tr.d&&this.name!=='throw'){this.tr=null;return null}
    return fade(sample(this.tr,this.t),this.k)}
}
// левая рука у ножа: W — запястье и E — локоть в осях камеры, Wr/Wf/Wd — разворот, сгиб, отклонение; G:[щепоть, указание, кулак] — поза пальцев;
// Wk — доля касания: подушечка пальца (или щепоть) ставится в точку K:[вперёд, вверх, вбок] части Wq (0 корпус, 1 клинок, 2 вторая рукоять) и идёт за ней
export const LEFT0={Wx:-.34,Wy:-.52,Wz:-.30,Ex:-.36,Ey:-.62,Ez:.06,Wr:0,Wf:0,Wd:0,Wk:0,Wq:0,G0:0,G1:0,G2:0};
const q0=new T.Quaternion(),e0=new T.Euler(0,0,0,'YXZ');
// поворот дорожки добавляется в осях камеры поверх обычного положения
export function applyTrack(o,p,e){p.x+=o.px||0;p.y+=o.py||0;p.z+=o.pz||0;if(o.rx||o.ry||o.rz){q0.setFromEuler(e);const d=new T.Quaternion().setFromEuler(e0.set(o.rx||0,o.ry||0,o.rz||0,'YXZ'));q0.premultiply(d);e.setFromQuaternion(q0,'YXZ')}}
// собственное движение ножа в кисти. H — {g, piv — ось складной части, c — центр вращения, F,P — оси кисти в осях ножа, q — поворот ножа к камере}. Порядок: подброс, сдвиг, перекат, наклон, оборот, опора на клинок
const mA=new T.Matrix4(),mB=new T.Matrix4(),mC=new T.Matrix4(),mv=(x,y,z)=>mC.makeTranslation(x,y,z),vU=new T.Vector3(),qU=new T.Quaternion(),around=(M,y,z)=>mA.multiply(mv(0,y,z)).multiply(M).multiply(mv(0,-y,-z));
export function selfMatrix(o,H){
  mA.identity();if(!o)return mA;const g=n=>o[n]||0,f=H.g[1],z0=-H.g[0];
  if(g('up')||g('ux')||g('uz')){vU.set(g('ux'),g('up'),g('uz')).applyQuaternion(qU.copy(H.q).invert());mA.multiply(mv(vU.x,vU.y,vU.z))}
  const li=g('li'),fd=g('fd'),sl=g('sl');if(li||fd||sl)mA.multiply(mv(H.P.x*li+H.F.x*fd,H.P.y*li+H.F.y*fd,H.P.z*li+H.F.z*fd-sl));
  if(g('hr'))around(mB.makeRotationZ(-g('hr')),H.rc??f,0);if(g('gt'))around(mB.makeRotationX(g('gt')),f,z0-.03);if(g('w')){const k=H.v?g('wv'):0;around(mB.makeRotationX(g('w')),H.c[0]+(k?(H.v[0]-H.c[0])*k:0),H.c[1]+(k?(H.v[1]-H.c[1])*k:0))}if(g('an'))around(mB.makeRotationX(g('fa')*g('an')),H.piv[1],-H.piv[0]);return mA}
// запястье, локоть и повороты по настройкам вида и дорожке
export function handState(view,vm,o,d={},out){
  const s=out||{w:new T.Vector3(),e:new T.Vector3()},g=n=>o?.[n]||0,D=n=>d[n]||0,X=vm.x*.01,Y=vm.z*.01,Z=-vm.y*.01;s.w.set(view.w[0]+g('px')+D('px')+X,view.w[1]+g('py')+D('py')+Y,view.w[2]+g('pz')+D('pz')+Z);s.e.set(view.e[0]+g('px')*.35+g('ex')+X+D('px'),view.e[1]+g('py')*.35+g('ey')+Y+D('py'),view.e[2]+g('pz')*.35+g('ez')+Z+D('pz'));s.fr=view.fr+g('fr');s.wf=view.wf+g('wf');s.wd=view.wd+g('wd');return s}
export {sm};
// собрать кадр рук: обычное положение + d (отдача, шаг, качание) + дорожка o + настройки игрока vm
export function place(arms,vid,h,view,vm,o,d={},op={}){
  if(view.hand)return placeHand(arms,h,view,vm,o,d,op);
  const p=new T.Vector3(...view.p),e=new T.Euler(...view.r,'YXZ'),w=arms.r.w,u=w.userData;if(o)applyTrack(o,p,e);applyTrack(d,p,e);p.x+=vm.x*.01;p.y+=vm.z*.01;p.z-=vm.y*.01;
  if(o){op.F=Math.max(op.F||0,o.F||0);op.B=Math.max(op.B||0,o.B||0);op.ro=o.ro||0;if(o.L)op.L=o.L;if(o.R)op.R=o.R;if(o.th)op.fo=[0,0,0,0,o.th]}
  applyParts(u,o);
  arms.r.gun.rotation.order='YXZ';arms.pose(p,e,op);
}

// рука ведёт предмет: дорожка двигает запястье и локоть, разворачивает предплечье, сгибает кисть; нож следует за кистью
const HS={w:new T.Vector3(),e:new T.Vector3(),q:null,hq:null},HQ=new T.Quaternion(),HK=new T.Quaternion();
function placeHand(arms,h,view,vm,o,d,op){
  const w=arms.r.w,u=w.userData,s=o?.kn?HS:handState(view,vm,o,d,HS);s.q=s.hq=null;
  if(o?.kn){const X=vm.x*.01+(d.px||0),Y=vm.z*.01+(d.py||0),Z=-vm.y*.01+(d.pz||0);s.w.copy(o.w);s.w.x+=X;s.w.y+=Y;s.w.z+=Z;s.e.copy(o.e);s.e.x+=X;s.e.y+=Y;s.e.z+=Z;s.hq=HK.copy(o.hq)}
  if(d.rx||d.ry||d.rz)s.q=HQ.setFromEuler(e0.set((d.rx||0)*.6,(d.ry||0)*.6,(d.rz||0)*.6,'YXZ'));fold(u,o?.fa,o?.fb);if(o?.ro)op.ro=o.ro;
  op.lh=o&&'Wx'in o?o:null;op.pose=o&&'f0'in o?poseOf(arms.r.id,o):null;if(o?.kn){w.position.copy(o.kp);w.quaternion.copy(o.kq);w.scale.set(1,1,1)}else selfMatrix(o,arms.knife(s)).decompose(w.position,w.quaternion,w.scale);arms.poseHand(s,op);
}
