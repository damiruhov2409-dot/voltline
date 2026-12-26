// Боты уровня «Про»: десять бойцов, у каждого своя манера. Общее умение одинаково высокое: целятся в голову, гасят скорость перед выстрелом, держат прицел на углу ещё до врага,
// ведут отдачу, держат углы, слышат шаги, передают позицию врага своим, мстят за товарища и бросают гранаты в цель, а не наугад.
// Команда играет вместе (proTeam): собирается у входа, заходит под гранаты, меняет узел, если там ждут, стягивается к месту атаки и отбивает узел сообща. Сквозь стены не видит никто: всё решают глаза, слух и голос.
import {WEAPONS,NADES,recoilAt,spreadOf} from './shared/weapons.js';
import {sees,floorAt,dirOf,stepNade,idx,raycast,heightOf,EYE,EYE_CR} from './shared/physics.js';
import {findPath} from './shared/nav.js';
const rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2,wrap=a=>{a=(a+Math.PI)%TAU;return a<0?a+Math.PI:a-Math.PI},gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5,DEG=Math.PI/180;
// react — реакция, с; err — промах первого наведения, град.; turn — скорость доводки; head — как часто целится в голову; ctl — доля отдачи, которую ведёт
// burst — патронов подряд [близко, средне, далеко]; run — до скольких метров стреляет на ходу; duck — приседает в длинной очереди; push — как охотно идёт вперёд; util — гранаты; hold — сколько стоит на позиции
// role: entry — входит первым, lurk — обходит в одиночку, awp — снайпер, lead — открывает вход гранатами, anchor — держит узел, all — всё понемногу
const B={react:.165,err:.78,turn:17,head:.74,ctl:.955,burst:[14,7,3],run:0,duck:.3,push:.55,util:.95,hold:[4,9],guns:['granit','linza','klin'],role:'all'};
export const PROS=[
  // сами идут в упор, стреляют длинными очередями на подскоке
  {name:'Вихрь',role:'entry',react:.132,err:.58,turn:21,head:.80,ctl:.975,burst:[20,11,4],run:10,duck:.25,push:1,hold:[.6,2],guns:['granit','linza']},
  // решают первым выстрелом: короткие серии точно в голову
  {name:'Осколок',role:'entry',react:.138,err:.52,turn:20,head:.90,ctl:.96,burst:[9,4,2],run:5,duck:.15,push:.85,hold:[1,3],guns:['granit']},
  {name:'Наковальня',role:'all',react:.158,err:.50,turn:18,head:.93,ctl:.94,burst:[6,3,2],duck:.1,push:.6,hold:[3,7],guns:['granit','linza'],eco:'kulak'},
  // снайперы: выглянул — выстрелил — ушёл за угол
  {name:'Беркут',role:'awp',react:.148,err:.52,turn:19,head:.35,push:.75,hold:[3,6],guns:['igla','lis','granit']},
  {name:'Стужа',role:'awp',react:.130,err:.48,turn:21,head:.40,push:.8,hold:[2,5],guns:['igla','lis','granit']},
  {name:'Маяк',role:'awp',react:.150,err:.44,turn:18,head:.35,push:.2,util:.8,hold:[7,14],guns:['igla','linza']},
  // остальные роли
  {name:'Маэстро',role:'all',react:.150,err:.56,head:.82,ctl:.965,push:.55,guns:['granit','igla','linza']},
  {name:'Тень',role:'lurk',react:.150,err:.58,head:.82,ctl:.96,burst:[12,6,3],push:.3,util:.8,hold:[5,10],guns:['granit','linza']},
  {name:'Компас',role:'lead',react:.172,err:.72,head:.70,push:.5,util:1,guns:['klin','granit','linza']},
  {name:'Якорь',role:'anchor',react:.155,err:.62,head:.72,ctl:.975,burst:[18,9,4],duck:.5,push:.15,util:1,hold:[9,18],guns:['linza','val','granit']},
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
  const cost=id=>WEAPONS[id].price,last=Math.max(...r.score)===6,mates=r.team(p.team).filter(q=>q.pro),poor=mates.filter(q=>!q.primary&&q.money<3400).length*2>mates.length,kit=(p.armor<50?650:0)+(p.helmet?0:350);
  if(!p.primary){
    const full=X.guns.find(g=>cost(g)+kit<=p.money);
    if(full&&(last||!poor||p.money>5200))r.buy(p,full);
    else if(last||r.loss?.[p.team]===1&&p.money>2300){const g=['klin','shmel','osa'].find(g=>cost(g)+Math.min(650,kit)<=p.money);if(g)r.buy(p,g)}
    else{if(p.money>1500)r.buy(p,X.eco||'strizh');if(p.money>3000)r.buy(p,'armor');return} // копит на полную закупку
  }
  if(p.armor<50)r.buy(p,'armor');if(!p.helmet)r.buy(p,'helmet');if(p.team===1)r.buy(p,'kit');
  for(const g of X.role==='lead'||X.role==='anchor'?['smoke','flash','fire','flash','he']:['flash','smoke','he','fire'])if(Math.random()<X.util)r.buy(p,g);
}
// что боец узнаёт кроме глаз: шаги бегущего врага рядом и голос тех, кто врага видит
export function proSense(r,p){
  const a=p.ai;if(a.seen){((r.info??=[{},{}])[p.team])[a.seen.id]={x:a.seen.x,z:a.seen.z,t:r.now,b:r.bomb?.carrier===a.seen.id};for(const q of r.team(p.team))if(q.pro&&q!==p&&q.alive&&q.ai&&!q.ai.seen&&hyp(q.x-p.x,q.z-p.z)<34&&r.now-(q.ai.last?.t??-9)>.6)know(q.ai,a.seen.x+rnd(-.6,.6),a.seen.z+rnd(-.6,.6),r.now-.3);return}
  for(const q of r.players.values()){if(!q.alive||q.team===p.team)continue;const d=hyp(q.x-p.x,q.z-p.z),v=q.bot?hyp(q.vx,q.vz):q.sp||0;if(d<20&&v>3.4||d<40&&r.now-q.lastFire<.2){const e=d*.05;know(a,q.x+rnd(-e,e),q.z+rnd(-e,e),r.now-.4)}}
}
export function proAcquire(r,p,q){
  const a=p.ai,X=p.pro,pre=a.last&&r.now-a.last.t<4&&hyp(a.last.x-q.x,a.last.z-q.z)<4;
  a.since=r.now;a.wait=X.react*rnd(.85,1.2)*(pre?.72:1.08);const off=Math.abs(wrap(Math.atan2(p.x-q.x,p.z-q.z)-p.yaw)),k=1+Math.min(1.2,off*1.3);
  a.err=[gauss()*X.err*1.7*k,gauss()*X.err*k];a.aim=Math.random()<X.head;a.burst=0;a.nade=null;a.duck=Math.random()<X.duck;a.jab=0;
}
// перестрелка: доводка с упреждением, остановка перед серией, шаг в сторону между сериями
export function proFight(r,p,inp,dt,w){
  const a=p.ai,X=p.pro,q=a.seen,m=r.map,eye=eyeOf(p),h=q.hist,n=h.length,h0=h[Math.max(0,n-5)],h1=h[n-1],T=h1&&h0&&h1.t>h0.t?h1.t-h0.t:0,vx=T?(h1.x-h0.x)/T:0,vz=T?(h1.z-h0.z)/T:0;
  const awp=!!w.scope,S=X.turn*2,dx=q.x+vx/S-p.x,dz=q.z+vz/S-p.z,d=hyp(dx,dz)||.1,head=(a.aim&&!awp||!sees(m,eye,[q.x,chestY(q),q.z]))&&w.cat!=='shotgun',ty=(head?headY(q):chestY(q))-eye[1];
  a.err[0]*=1-Math.min(1,dt*5.5);a.err[1]*=1-Math.min(1,dt*5.5);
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
  if(!awp&&a.burst>=lim){a.next=r.now+rnd(.13,.25);a.burst=0;a.aim=Math.random()<X.head;a.err=[gauss()*X.err*.8,gauss()*X.err*.6];return}
  const s=spreadOf(w,{speed:run?Math.min(sp,2.6):sp,ground:p.ground,crouch:p.crouch,scoped:true,shots:a.burst||0})*.9+X.err*(awp?.05:.14),rest=1-X.ctl,dirs=[];
  for(let i=0;i<(w.pellets||1);i++)dirs.push(dirOf(p.yaw+(k[1]*rest+gauss()*s)*DEG,p.pitch+(k[0]*rest+gauss()*s)*DEG));
  if(r.shoot(p,eye,dirs,r.now)){a.burst=(a.burst||0)+1;const gap=60/w.rpm;a.next=r.now+(w.auto?gap:Math.max(gap,.14));if(awp){a.back=r.now+Math.max(.5,gap-.25);a.cov=cover(r,p,q)}}
}
// ближайший шаг, после которого враг не видит
function cover(r,p,q){const m=r.map,e=[q.x,headY(q),q.z],d=hyp(q.x-p.x,q.z-p.z)||1,ux=(q.x-p.x)/d,uz=(q.z-p.z)/d;for(const l of[1.2,2,2.8])for(const s of Math.random()<.5?[1,-1]:[-1,1])for(const b of[0,-.6]){const x=-uz*s+ux*b,z=ux*s+uz*b,g=hyp(x,z),X=p.x+x/g*l,Z=p.z+z/g*l,i=idx(m,X|0,Z|0);if(i<0||m.t[i]===1||Math.abs(m.h[i]-p.y)>.6||raycast(m,p.x,p.y+.7,p.z,x/g,0,z/g,l))continue;if(!sees(m,e,[X,p.y+1.4,Z]))return[x/g,z/g]}return null}
// куда смотреть, стоя на позиции: дальняя видимая точка пути, которым придёт враг
export function proWatch(r,p){
  const a=p.ai,m=r.map,s=m.spawns[1-p.team],l=findPath(m,s[0]+s[2]/2,s[1]+s[3]/2,p.x,p.z,rnd(.1,.9)),e=eyeOf(p);let best=null;
  if(l)for(let i=l.length-6;i>=0;i-=2){const[x,z]=l[i],d=hyp(x-p.x,z-p.z);if(d<4)continue;if(!sees(m,e,[x,floorAt(m,x,z)+1.5,z])){if(best)break;continue}best=[x,z];if(d>38)break}
  a.look=best?Math.atan2(p.x-best[0],p.z-best[1]):p.yaw+rnd(-1,1);a.watch=r.now+rnd(3,6);
}
// на ходу прицел держится на ближайшем углу, из-за которого может выйти враг
export function proLead(r,p){
  const a=p.ai,m=r.map,e=eyeOf(p);if(r.now<(a.leadAt||0))return a.lead;a.leadAt=r.now+.09;a.lead=null;
  for(let i=a.pi+1;i<Math.min(a.path.length,a.pi+36);i++){const[x,z]=a.path[i];if(sees(m,e,[x,floorAt(m,x,z)+1.5,z]))continue;const d=hyp(x-p.x,z-p.z);if(d>1.6)a.lead=[Math.atan2(p.x-x,p.z-z),Math.atan2(floorAt(m,x,z)+1.55-e[1],d)];break}
  return a.lead}
// ---------- команда
const center=s=>[s.x+s.w/2,s.z+s.d/2],free=(m,x,z)=>{const i=idx(m,x|0,z|0);return i>=0&&m.t[i]===0},LATE={entry:0,all:.35,lead:.55,lurk:.2,awp:.8,anchor:.9};
// точка сбора: не доходя до узла, чтобы с узла её не было видно
function rally(r,from,to,via,far){
  const m=r.map,l1=via&&findPath(m,from[0],from[1],via[0]+.5,via[1]+.5,.4),l2=l1&&findPath(m,via[0]+.5,via[1]+.5,to[0],to[1],.4),l=l2?l1.concat(l2):findPath(m,from[0],from[1],to[0],to[1],.4);if(!l)return null;
  const e=[to[0],floorAt(m,to[0],to[1])+1.5,to[1]];for(let i=l.length-1,s=0;i>0;i--){s+=hyp(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);if(s>far&&!sees(m,e,[l[i][0],floorAt(m,l[i][0],l[i][1])+1.5,l[i][1]]))return l[i]}
  return l[l.length>>1]}
const around=(r,[x,z],R)=>{for(let k=0;k<24;k++){const X=x+rnd(-R,R),Z=z+rnd(-R,R);if(free(r.map,X,Z)&&!raycast(r.map,x,floorAt(r.map,x,z)+.8,z,(X-x)/(hyp(X-x,Z-z)||1),0,(Z-z)/(hyp(X-x,Z-z)||1),hyp(X-x,Z-z)))return[(X|0)+.5,(Z|0)+.5]}return[x,z]};
// позиция, с которой заряд виден, а самого не видно со всех сторон; занятые места пропускаются
function overwatch(r,p,x,z){
  const m=r.map,y=floorAt(m,x,z)+.5;let best=[x,z],bs=-9;for(let k=0;k<40;k++){const u=rnd(0,TAU),d=rnd(5,17),X=(x+Math.sin(u)*d|0)+.5,Z=(z+Math.cos(u)*d|0)+.5;if(!free(m,X,Z)||!sees(m,[X,floorAt(m,X,Z)+1.5,Z],[x,y,z]))continue;
    let v=Math.random();for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const c=idx(m,(X|0)+i,(Z|0)+j);if(c<0||m.t[c]===1)v+=.35}for(const q of r.team(p.team))if(q!==p&&q.alive&&q.ai?.goal&&hyp(q.ai.goal.x-X,q.ai.goal.z-Z)<5)v-=1.6;if(v>bs){bs=v;best=[X,Z]}}
  return best}
let ON=0;const give=(p,k,x,z,hold)=>{if(p.ai)p.ai.order={k,x,z,hold,n:++ON}};
// раз в полсекунды: кто где, что известно о врагах, что делать всем вместе
export function proTeam(r){
  if(r.phase!=='live'||r.now<(r.brainAt||0))return;r.brainAt=r.now+.4;const m=r.map;r.info??=[{},{}];if(r.tacR!==r.round){r.tacR=r.round;r.info=[{},{}];r.tac=[null,null]}
  for(const t of[0,1]){const L=r.team(t).filter(p=>p.pro&&p.alive&&p.ai&&!p.solo);if(L.length)(t?defend:attack)(r,L)}}
const known=(r,t,s,R,age)=>{const[x,z]=center(s),l=Object.values(r.info[t]).filter(q=>r.now-q.t<age&&hyp(q.x-x,q.z-z)<R);return{n:l.length,b:l.some(q=>q.b)}};
function attack(r,L){
  const m=r.map,b=r.bomb,left=r.until-r.now,site=()=>m.sites.find(s=>s.n===r.plan),c=center(site());let T=r.tac[0];
  if(b?.state==='set'){for(const p of L)if(p.ai.post!==r.round){p.ai.post=r.round;const[x,z]=overwatch(r,p,b.x,b.z);give(p,'guard',x,z,30)}
    // слышно, как снимают заряд, — выходить всем
    if([...r.players.values()].some(q=>q.alive&&q.team===1&&q.act>0&&hyp(q.x-b.x,q.z-b.z)<3))for(const p of L)if(!p.ai.seen&&!sees(m,eyeOf(p),[b.x,b.y+.9,b.z])&&hyp(p.x-b.x,p.z-b.z)<34){know(p.ai,b.x,b.z,r.now);give(p,'guard',b.x,b.z,2)}
    return}
  if(!T){const poor=L.filter(p=>!p.primary).length*2>L.length;T=r.tac[0]={stage:Math.random()<(poor?.6:.28)?'exec':'group',t:r.now,at:r.now,moved:false};start(T)}
  function start(T){const V=m.via?.[r.plan]||[];r.mainR=r.round;r.main=Math.random()*(V.length||1)|0;const s=m.spawns[0];T.at=r.now;T.first=0;T.pt=rally(r,T.moved?[L[0].x,L[0].z]:[s[0]+s[2]/2,s[1]+s[3]/2],center(site()),T.moved?null:V[r.main],21);if(!T.pt)T.stage='exec';
    if(T.stage==='group')for(const p of L){if(p.pro.role==='lurk'&&b?.carrier!==p.id&&L.length>3){const o=m.sites.find(s=>s.n!==r.plan),q=rally(r,[p.x,p.z],center(o),null,17);if(q){give(p,'wait',q[0],q[1],12);continue}}const[x,z]=around(r,T.pt,3.2);give(p,'wait',x,z,40)}}
  if(T.stage==='group'){
    const G=L.filter(p=>p.ai.order?.k==='wait'&&hyp(p.ai.order.x-T.pt[0],p.ai.order.z-T.pt[1])<6),near=G.filter(p=>hyp(p.x-T.pt[0],p.z-T.pt[1])<7.5);if(near.length>1&&!T.first)T.first=r.now;
    const K=known(r,0,site(),24,9);
    if(!T.moved&&K.n>=3&&left>58){T.moved=true;r.plan=m.sites.find(s=>s.n!==r.plan).n;for(const p of L)p.ai.goal=null;start(T);return}
    if(near.length>=G.length-(G.length>3?1:0)||T.first&&r.now-T.first>9||left<46){T.stage='exec';T.go=r.now;r.flashAt=-9;for(const p of L)if(p.ai.order?.k==='wait'){p.ai.nadeAt=r.now+rnd(0,.35);p.ai.exec=r.now+.95+LATE[p.pro.role]+(b?.carrier===p.id?.6:0)}}
  }else for(const p of L)if(p.ai.order?.k==='wait'&&r.now>(p.ai.exec||0)){const s=proSpot(r,site())||{x:c[0],z:c[1]};give(p,'go',s.x,s.z,rnd(...p.pro.hold)+3)}
}
function defend(r,L){
  const m=r.map,b=r.bomb,S=m.sites;let T=r.tac[1];
  if(!T){T=r.tac[1]={};const big=Math.random()*2|0,o=[...L].sort(()=>Math.random()-.5).sort((u,v)=>(v.pro.role==='anchor')-(u.pro.role==='anchor'));o.forEach((p,i)=>p.ai.side=i%2?big:1-big)}
  if(b?.state==='set'){
    const s=S.find(s=>s.n===b.site)||S[0],left=b.boomAt-r.now,def=L.some(p=>p.kit)?3.5:7,far=p=>hyp(p.x-b.x,p.z-b.z);
    if(!T.rt){T.rt={t:r.now};const G=[...L].sort((u,v)=>far(u)-far(v))[0];T.rt.pt=far(G)>15?rally(r,[G.x,G.z],[b.x,b.z],null,14):[G.x,G.z];for(const p of L){if(T.rt.pt&&far(p)>13){const[x,z]=around(r,T.rt.pt,2.6);give(p,'wait',x,z,40)}else p.ai.order=null}}
    if(!T.rt.go){const w=L.filter(p=>p.ai.order?.k==='wait'),n=w.filter(p=>hyp(p.x-p.ai.order.x,p.z-p.ai.order.z)<5).length;if(!w.length||n>=w.length||n>=3||left<def+15){T.rt.go=r.now;for(const p of L){p.ai.nadeAt=r.now;p.ai.exec=r.now+.7+LATE[p.pro.role]*.6}}}
    else{const lead=[...L].sort((u,v)=>far(u)-(u.kit?6:0)-far(v)+(v.kit?6:0))[0];for(const p of L)if(p===lead)p.ai.order=null;else if(r.now>p.ai.exec&&p.ai.cover!==r.round){p.ai.cover=r.round;const[x,z]=overwatch(r,p,b.x,b.z);give(p,'guard',x,z,20)}T.lead=lead.id}
    return}
  // стягиваются туда, где видели атаку; один остаётся, пока заряд не нашли
  const K=S.map(s=>known(r,1,s,30,10));for(const i of[0,1]){const q=K[i],o=K[1-i];if(q.n<2&&!q.b||q.n<=o.n&&!q.b)continue;const away=L.filter(p=>p.ai.side!==i).sort((u,v)=>hyp(u.x-S[i].x,u.z-S[i].z)-hyp(v.x-S[i].x,v.z-S[i].z)),n=q.b||q.n>=4?away.length:q.n===3?away.length-1:1;
    away.slice(0,Math.max(0,n)).forEach(p=>{if(p.ai.seen)return;p.ai.side=i;const s=proSpot(r,S[i]);if(s)give(p,'go',s.x,s.z,rnd(8,14))})}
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
  const B=r.bomb;if(p.team===1&&B?.state==='set'&&r.tac?.[1]?.rt?.go){const d=hyp(B.x-p.x,B.z-p.z);if(d>9&&d<26&&r.now-(r.flashAt||-9)>1&&(go('flash',B.x,B.z)||go('he',B.x+rnd(-4,4),B.z+rnd(-4,4)))){r.flashAt=r.now;return}}
  if(p.team===0&&goal&&(goal.k==='go'||goal.k==='plant'||goal.k==='wait'&&r.tac?.[0]?.stage==='exec')&&r.bomb?.state!=='set'){
    const s=r.map.sites.find(s=>s.n===r.plan),cx=s.x+s.w/2,cz=s.z+s.d/2,d=hyp(cx-p.x,cz-p.z),e=r.map.spawns[1],ex=e[0]+e[2]/2-cx,ez=e[1]+e[3]/2-cz,l=hyp(ex,ez)||1;
    if(d>11&&d<34){if(r.smokedR!==r.round&&go('smoke',cx+ex/l*8,cz+ez/l*8)){r.smokedR=r.round;return}if(r.now-(r.flashAt||-9)>.8&&go('flash',cx+rnd(-3,3),cz+rnd(-3,3))){r.flashAt=r.now;return}if(r.burnR!==r.round&&go('fire',cx+ex/l*4,cz+ez/l*4))r.burnR=r.round}}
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
