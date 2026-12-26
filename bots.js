// Боты уровня «Про»: десять бойцов, у каждого своя манера. Общее умение одинаково высокое: целятся в голову, гасят скорость перед выстрелом,
// ведут отдачу, держат углы, слышат шаги, передают позицию врага своим, мстят за товарища и бросают гранаты в цель, а не наугад.
import {WEAPONS,NADES,recoilAt,spreadOf} from './shared/weapons.js';
import {sees,floorAt,dirOf,stepNade,idx,raycast,heightOf,EYE,EYE_CR} from './shared/physics.js';
import {findPath} from './shared/nav.js';
const rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2,wrap=a=>{a=(a+Math.PI)%TAU;return a<0?a+Math.PI:a-Math.PI},gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5,DEG=Math.PI/180;
// react — реакция, с; err — промах первого наведения, град.; turn — скорость доводки; head — как часто целится в голову; ctl — доля отдачи, которую ведёт
// burst — патронов подряд [близко, средне, далеко]; run — до скольких метров стреляет на ходу; duck — приседает в длинной очереди; push — как охотно идёт вперёд; util — гранаты; hold — сколько стоит на позиции
// role: entry — входит первым, lurk — обходит в одиночку, awp — снайпер, lead — открывает вход гранатами, anchor — держит узел, all — всё понемногу
const B={react:.264,err:1.43,turn:11,head:.50,ctl:.86,burst:[12,6,3],run:0,duck:.3,push:.5,util:.7,hold:[4,9],guns:['granit','linza','klin'],role:'all'};
export const PROS=[
  // сами идут в упор, стреляют длинными очередями на подскоке
  {name:'Вихрь',role:'entry',react:.217,err:1.30,turn:12,head:.52,ctl:.93,burst:[18,9,3],run:9,duck:.25,push:1,hold:[.6,2],guns:['granit','linza']},
  // решают первым выстрелом: короткие серии точно в голову
  {name:'Осколок',role:'entry',react:.202,err:1.04,turn:13,head:.66,ctl:.88,burst:[8,3,2],run:4,duck:.15,push:.85,hold:[1,3],guns:['granit']},
  {name:'Наковальня',role:'all',react:.248,err:.99,turn:11,head:.70,ctl:.82,burst:[5,2,1],duck:.1,push:.6,hold:[3,7],guns:['granit','linza'],eco:'kulak'},
  // снайперы: выглянул — выстрелил — ушёл за угол
  {name:'Беркут',role:'awp',react:.232,err:1.09,turn:12,head:.25,push:.75,hold:[3,6],guns:['igla','lis','granit']},
  {name:'Стужа',role:'awp',react:.202,err:1.04,turn:14,head:.29,push:.95,hold:[2,5],guns:['igla','lis','granit']},
  {name:'Маяк',role:'awp',react:.248,err:.88,turn:11,head:.25,push:.2,util:.5,hold:[7,14],guns:['igla','linza']},
  // остальные роли
  {name:'Маэстро',role:'all',react:.232,err:1.09,head:.58,ctl:.9,push:.55,guns:['granit','igla','linza']},
  {name:'Тень',role:'lurk',react:.232,err:1.14,head:.58,ctl:.88,burst:[10,5,2],push:.3,util:.5,hold:[5,10],guns:['granit','linza']},
  {name:'Компас',role:'lead',react:.279,err:1.56,head:.43,push:.5,util:1,guns:['klin','granit','linza']},
  {name:'Якорь',role:'anchor',react:.248,err:1.30,head:.47,ctl:.92,burst:[16,8,3],duck:.6,push:.15,util:.9,hold:[9,18],guns:['linza','val','granit']},
].map(p=>({...B,...p}));
export const proOf=n=>PROS.find(p=>p.name===n)||{...B};
// составы: в каждом есть вход, снайпер, помощник. При игре пятеро на пятеро выходят все десять, вдвоём — самые заметные
const LINE=[['Компас','Тень','Наковальня','Стужа','Вихрь'],['Якорь','Маяк','Маэстро','Беркут','Осколок']];
export const lineup=size=>{const[a,b]=Math.random()<.5?LINE:[LINE[1],LINE[0]];return[...a.slice(-size),...b.slice(-size),...a.slice(0,-size),...b.slice(0,-size)]};

const eyeOf=p=>[p.x,p.y+(p.crouch?EYE_CR:EYE),p.z],headY=q=>q.y+heightOf(q)-.17,chestY=q=>q.y+(q.crouch?.80:1.22);
const hyp=Math.hypot,know=(a,x,z,t)=>{if(!a.last||t>=a.last.t)a.last={x,z,t}};
// ввод в осях бойца из направления в мире
const go=(p,inp,wx,wz,k=1)=>{const s=Math.sin(p.yaw),c=Math.cos(p.yaw);inp.x=(wx*c-wz*s)*k;inp.z=(wx*s+wz*c)*k};

export function proBuy(r,p){
  const X=p.pro,half=r.round===1||r.round===7;if(half){r.buy(p,Math.random()<.5?'armor':X.eco||'faza');if(X.role==='lead'){r.buy(p,'smoke');r.buy(p,'flash')}return}
  const cost=id=>WEAPONS[id].price,last=Math.max(...r.score)===6,kit=(p.armor<50?650:0)+(p.helmet?0:350);
  if(!p.primary){
    const full=X.guns.find(g=>cost(g)+kit<=p.money);
    if(full)r.buy(p,full);
    else if(last||p.money<2000&&Math.random()<.35){const g=['klin','shmel','osa'].find(g=>cost(g)+Math.min(650,kit)<=p.money);if(g)r.buy(p,g)}
    else{if(p.money>1500)r.buy(p,X.eco||'strizh');if(p.money>3000)r.buy(p,'armor');return} // копит на полную закупку
  }
  if(p.armor<50)r.buy(p,'armor');if(!p.helmet)r.buy(p,'helmet');if(p.team===1)r.buy(p,'kit');
  for(const g of X.role==='lead'||X.role==='anchor'?['smoke','flash','fire','flash','he']:['flash','smoke','he','fire'])if(Math.random()<X.util)r.buy(p,g);
}
// что боец узнаёт кроме глаз: шаги бегущего врага рядом и голос тех, кто врага видит
export function proSense(r,p){
  const a=p.ai;if(a.seen){for(const q of r.team(p.team))if(q.pro&&q!==p&&q.alive&&q.ai&&!q.ai.seen&&hyp(q.x-p.x,q.z-p.z)<45&&r.now-(q.ai.last?.t??-9)>.6)know(q.ai,a.seen.x+rnd(-.6,.6),a.seen.z+rnd(-.6,.6),r.now-.3);return}
  for(const q of r.players.values()){if(!q.alive||q.team===p.team)continue;const d=hyp(q.x-p.x,q.z-p.z),v=q.bot?hyp(q.vx,q.vz):q.sp||0;if(d<17&&v>3.6||d<40&&r.now-q.lastFire<.2){const e=d*.06;know(a,q.x+rnd(-e,e),q.z+rnd(-e,e),r.now-.4)}}
}
export function proAcquire(r,p,q){
  const a=p.ai,X=p.pro,pre=a.last&&r.now-a.last.t<4&&hyp(a.last.x-q.x,a.last.z-q.z)<4;
  a.since=r.now;a.wait=X.react*rnd(.85,1.3)*(pre?.8:1.15);const off=Math.abs(wrap(Math.atan2(p.x-q.x,p.z-q.z)-p.yaw)),k=1+Math.min(1.5,off*1.6);
  a.err=[gauss()*X.err*1.7*k,gauss()*X.err*k];a.aim=Math.random()<X.head;a.burst=0;a.nade=null;a.duck=Math.random()<X.duck;a.jab=0;
}
// перестрелка: доводка с упреждением, остановка перед серией, шаг в сторону между сериями
export function proFight(r,p,inp,dt,w){
  const a=p.ai,X=p.pro,q=a.seen,m=r.map,eye=eyeOf(p),h=q.hist,n=h.length,h0=h[Math.max(0,n-5)],h1=h[n-1],T=h1&&h0&&h1.t>h0.t?h1.t-h0.t:0,vx=T?(h1.x-h0.x)/T:0,vz=T?(h1.z-h0.z)/T:0;
  const awp=!!w.scope,S=X.turn*2,dx=q.x+vx/S-p.x,dz=q.z+vz/S-p.z,d=hyp(dx,dz)||.1,head=(a.aim&&!awp||!sees(m,eye,[q.x,chestY(q),q.z]))&&w.cat!=='shotgun',ty=(head?headY(q):chestY(q))-eye[1];
  a.err[0]*=1-Math.min(1,dt*2.8);a.err[1]*=1-Math.min(1,dt*2.8);
  // отдача: сколько рисунка осталось несведённым
  const k=recoilAt(w,(a.burst||0)*.75),yaw=Math.atan2(-dx,-dz),pt=Math.atan2(ty,d),u=Math.min(1,dt*S);
  p.yaw+=wrap(yaw+a.err[0]*DEG-p.yaw)*u;p.pitch+=(pt+a.err[1]*DEG-p.pitch)*u;
  const sp=hyp(p.vx,p.vz),off=Math.abs(wrap(Math.atan2(p.x-q.x,p.z-q.z)-p.yaw)),up=Math.abs(pt-p.pitch),size=head?.15:.27,ready=r.now-a.since>a.wait&&!p.reloadAt&&r.now>=(a.next||0),on=off<size/d+.006&&up<(head?.17:.34)/d+.006,run=d<X.run||w.cat==='smg'&&d<9||w.cat==='shotgun'||w.cat==='melee';
  if(w.cat==='melee'){go(p,inp,dx/d,dz/d);if(ready&&d<1.9&&r.shoot(p,eye,[dirOf(p.yaw,p.pitch)],r.now))a.next=r.now+.4;return}
  // шаг в сторону: чередует направления, у стены разворачивается
  a.jab-=dt;if(a.jab<=0){a.strafe*=-1;a.jab=rnd(.22,.55)}
  const tx=-dz/d*a.strafe,tz=dx/d*a.strafe;if(raycast(m,p.x,p.y+.7,p.z,tx,0,tz,.8)){a.strafe*=-1;a.jab=.3}
  // снайпер после выстрела уходит из прострела и выглядывает снова
  if(awp&&r.now<(a.back||0)){if(a.cov)go(p,inp,a.cov[0],a.cov[1]);else go(p,inp,tx,tz);return}
  const stop=()=>{if(sp>.8)go(p,inp,-p.vx/sp,-p.vz/sp,Math.min(1,sp/2.5));else{inp.x=0;inp.z=0}};
  if(ready||r.now>=(a.next||0)-.10){if(run&&!awp){go(p,inp,tx,tz,.9)}else stop()}else go(p,inp,tx,tz);
  if(w.cat==='shotgun'&&d>6)go(p,inp,dx/d,dz/d);
  if(a.duck&&a.burst>4&&d<24&&!run)inp.crouch=true;
  if(!ready||!on||!run&&sp>1.7&&!(d<4))return;
  if(r.now-p.lastFire>.35)a.burst=0;const lim=X.burst[d>28?2:d>13?1:0];
  if(!awp&&a.burst>=lim){a.next=r.now+rnd(.18,.36);a.burst=0;a.aim=Math.random()<X.head;a.err=[gauss()*X.err*.8,gauss()*X.err*.6];return}
  const s=spreadOf(w,{speed:run?Math.min(sp,2.6):sp,ground:p.ground,crouch:p.crouch,scoped:true,shots:a.burst||0})*.9+X.err*(awp?.05:.16),rest=1-X.ctl,dirs=[];
  for(let i=0;i<(w.pellets||1);i++)dirs.push(dirOf(p.yaw+(k[1]*rest+gauss()*s)*DEG,p.pitch+(k[0]*rest+gauss()*s)*DEG));
  if(r.shoot(p,eye,dirs,r.now)){a.burst=(a.burst||0)+1;const gap=60/w.rpm;a.next=r.now+(w.auto?gap:Math.max(gap,.17));if(awp){a.back=r.now+Math.max(.5,gap-.25);a.cov=cover(r,p,q)}}
}
// ближайший шаг, после которого враг не видит
function cover(r,p,q){const m=r.map,e=[q.x,headY(q),q.z],d=hyp(q.x-p.x,q.z-p.z)||1,ux=(q.x-p.x)/d,uz=(q.z-p.z)/d;for(const l of[1.2,2,2.8])for(const s of Math.random()<.5?[1,-1]:[-1,1])for(const b of[0,-.6]){const x=-uz*s+ux*b,z=ux*s+uz*b,g=hyp(x,z),X=p.x+x/g*l,Z=p.z+z/g*l,i=idx(m,X|0,Z|0);if(i<0||m.t[i]===1||Math.abs(m.h[i]-p.y)>.6||raycast(m,p.x,p.y+.7,p.z,x/g,0,z/g,l))continue;if(!sees(m,e,[X,p.y+1.4,Z]))return[x/g,z/g]}return null}
// куда смотреть, стоя на позиции: дальняя видимая точка пути, которым придёт враг
export function proWatch(r,p){
  const a=p.ai,m=r.map,s=m.spawns[1-p.team],l=findPath(m,s[0]+s[2]/2,s[1]+s[3]/2,p.x,p.z,rnd(.1,.9)),e=eyeOf(p);let best=null;
  if(l)for(let i=l.length-6;i>=0;i-=2){const[x,z]=l[i],d=hyp(x-p.x,z-p.z);if(d<4)continue;if(!sees(m,e,[x,floorAt(m,x,z)+1.5,z])){if(best)break;continue}best=[x,z];if(d>38)break}
  a.look=best?Math.atan2(p.x-best[0],p.z-best[1]):p.yaw+rnd(-1,1);a.watch=r.now+rnd(3,6);
}
// место у узла: угол с укрытием, а не середина площадки
export function proSpot(r,s){
  const m=r.map;let best=null,bs=-9;for(let k=0;k<26;k++){const x=rnd(s.x,s.x+s.w)|0,z=rnd(s.z,s.z+s.d)|0;if(m.t[z*m.W+x]!==0)continue;let w=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const c=idx(m,x+i,z+j);if(c<0||m.t[c]===1||m.h[c]-m.h[z*m.W+x]>.8)w++}
    let near=0;for(const q of r.players.values())if(q.alive&&q.ai?.goal&&hyp(q.ai.goal.x-x,q.ai.goal.z-z)<3)near++;const v=Math.min(w,4)*.5-near*1.5+Math.random();if(v>bs){bs=v;best={x:x+.5,z:z+.5}}}return best}
// бросок в точку: перебирает силу и наклон, считает настоящий полёт и берёт лучший
function solve(r,p,k,x,z){
  const yaw=Math.atan2(p.x-x,p.z-z);let best=null,bd=3.2;const t1=k==='smoke'?2.2:k==='fire'?3:1.7;
  for(const pow of[1,.75,.5])for(const pitch of[.02,.22,.45,.72]){
    const d=dirOf(yaw,pitch+.12),v=19*pow,g={x:p.x,y:p.y+(p.crouch?EYE_CR:EYE)-.05,z:p.z,vx:d[0]*v,vy:d[1]*v,vz:d[2]*v};
    for(let t=0;t<t1;t+=1/30){const vy=g.vy;stepNade(r.map,g,1/30);if(k==='fire'&&g.vy>vy+2)break}
    const q=hyp(g.x-x,g.z-z)+(hyp(g.x-p.x,g.z-p.z)<(k==='he'||k==='fire'?6:3)?9:0);if(q<bd){bd=q;best={k,yaw,pitch,pow}}}
  return best}
// когда и какую гранату: дым закрывает подход к узлу, вспышка открывает вход, осколочная и огонь летят туда, где только что был враг
export function proNade(r,p,goal){
  const a=p.ai,X=p.pro;if(r.phase!=='live'||r.now<(a.nadeAt||0)||p.reloadAt||!NADES.some(k=>p[k]>0))return;a.nadeAt=r.now+rnd(.7,1.3);if(Math.random()>X.util)return;
  const go=(k,x,z)=>{const q=p[k]>0&&solve(r,p,k,x,z);if(q){a.nade={...q,at:r.now+.42};a.nadeAt=r.now+rnd(2.5,4.5);return true}},near=(x,z,l)=>r.team(p.team).some(q=>q.alive&&hyp(q.x-x,q.z-z)<l);
  const L=a.last&&r.now-a.last.t<3.2?a.last:null,D=L?hyp(L.x-p.x,L.z-p.z):0;
  if(L&&D>8&&D<26){if(!near(L.x,L.z,6)&&(go('he',L.x,L.z)||go('fire',L.x,L.z)))return;if(X.push>.4&&go('flash',L.x,L.z))return;if(p.team===1&&D>11&&go('smoke',L.x,L.z))return}
  if(p.team===0&&goal&&(goal.k==='go'||goal.k==='plant')&&r.bomb?.state!=='set'){
    const s=r.map.sites.find(s=>s.n===r.plan),cx=s.x+s.w/2,cz=s.z+s.d/2,d=hyp(cx-p.x,cz-p.z),e=r.map.spawns[1],ex=e[0]+e[2]/2-cx,ez=e[1]+e[3]/2-cz,l=hyp(ex,ez)||1;
    if(d>11&&d<30){if(r.smokedR!==r.round&&go('smoke',cx+ex/l*8,cz+ez/l*8)){r.smokedR=r.round;return}if(d<24&&r.now-(r.flashAt||-9)>1.2&&go('flash',cx,cz))r.flashAt=r.now}}
}
// бросок занимает долю секунды: достал, навёлся, бросил
export function proThrow(r,p,inp,dt){
  const a=p.ai,g=a.nade;if(!g)return false;if(!(p[g.k]>0)){a.nade=null;return false}
  p.held=g.k;p.yaw+=wrap(g.yaw-p.yaw)*Math.min(1,dt*18);p.pitch+=(g.pitch-p.pitch)*Math.min(1,dt*18);inp.x=inp.z=0;
  if(r.now>=g.at){p.yaw=g.yaw;p.pitch=g.pitch;p.vx=p.vz=0;r.throwNade(p,g.k,g.pow);p.held=p.primary||p.secondary;a.next=r.now+.45;a.nade=null}return true}
// отворачивается от вспышки, которую успел заметить
export function proDodge(r,p,dt){
  const a=p.ai;if(a.dodge&&r.now<a.dodge.t){p.yaw+=wrap(a.dodge.yaw-p.yaw)*Math.min(1,dt*16);return true}a.dodge=null;
  for(const g of r.nades)if(g.k==='flash'&&a.fl!==g.id&&g.at-r.now<.6){const d=hyp(g.x-p.x,g.z-p.z);if(d>24||!sees(r.map,eyeOf(p),[g.x,g.y+.1,g.z]))continue;a.fl=g.id;const yaw=Math.atan2(p.x-g.x,p.z-g.z);if(Math.abs(wrap(yaw-p.yaw))<1.7&&(g.by===p.id||Math.random()<.6)&&!a.seen){a.dodge={t:g.at+.06,yaw:yaw+Math.PI};return true}}
  return false}
