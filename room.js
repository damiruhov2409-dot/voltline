import {MAPS,siteAt} from './shared/maps.js';
import {WEAPONS,GEAR,NADES,recoilAt,spreadOf} from './shared/weapons.js';
import {movePlayer,raycast,sees,floorAt,dirOf,stepNade,heightOf,idx,EYE,EYE_CR,STEP,BODY} from './shared/physics.js';
import {findPath} from './shared/nav.js';import {cleanLook,KNIVES,AGENTS} from './shared/items.js';import {FINISH,KFIN,SK,packLook} from './shared/skins.js';import {SLOT} from './shared/slots.js';
import {proOf,lineup,proBuy,proSense,proAcquire,proFight,proWatch,proSpot,proNade,proThrow,proDodge,proLead,proTeam,spot,corner} from './bots.js';

export const TICK=30;
const RULES={buy:10,live:105,post:5,fuse:40,plant:3,defuse:7,defuseKit:3.5,win:7,half:6,maxMoney:12000};
const BOT_NAMES=['Кварц','Рысь','Болт','Мятный','Тайга','Гром','Пиксель','Север','Штиль','Уголь','Комета','Филин'];
const DIFF={easy:{react:.75,err:4.2,turn:4},normal:{react:.42,err:2.3,turn:7},hard:{react:.24,err:1.2,turn:12},pro:{react:.16,err:.5,turn:17}};
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5;
const r2=v=>Math.round(v*100)/100;
let nextId=1;

// боты чаще выходят агентами, иногда в стандартной форме
const botSkin=()=>Math.random()<.7?pick(Object.keys(AGENTS)):Math.random()*3|0;
// у ботов часть оружия раскрашена, иногда с наклейками
const botGuns=()=>{const r={};for(const id in SLOT)if(Math.random()<.4)r[id]=packLook(pick(Object.keys(FINISH)),[0,1,2,3].map(()=>Math.random()<.35?pick(SK):null));if(Math.random()<.6)r.knife=pick(Object.keys(KFIN));return r};
export class Room{
  constructor({code,map,mode='match',size=5,diff='normal',open=true,rules}){this.R={...RULES,...rules};
    this.code=code;this.map=MAPS[map]||MAPS.shipyard;this.mode=mode==='range'?'range':'match';
    this.size=Math.max(1,Math.min(5,size|0||5));this.diff=DIFF[diff]?diff:'normal';this.open=!!open;this.pros=this.diff==='pro'&&this.mode==='match';
    this.players=new Map();this.nades=[];this.smokes=[];this.fires=[];this.items=[];this.bomb=null;this.now=0;this.score=[0,0];this.round=0;this.loss=[0,0];
    this.names=this.pros?lineup(this.size):[...BOT_NAMES].sort(()=>Math.random()-.5);
    this.fillBots();this.startRound();
  }
  get humans(){return [...this.players.values()].filter(p=>!p.bot)}
  team(t){return [...this.players.values()].filter(p=>p.team===t)}
  send(p,m){if(p.ws&&p.ws.readyState===1)p.ws.send(JSON.stringify(m))}
  cast(m){const s=JSON.stringify(m);for(const p of this.players.values())if(p.ws&&p.ws.readyState===1)p.ws.send(s)}
  make(name,team,ws){
    const p={id:nextId++,name,team,ws,bot:!ws,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:true,crouch:false,hp:0,alive:false,k:0,d:0,a:0,dmgBy:new Map(),money:800,hist:[],budget:1,lastFire:-9,blind:0,use:false,act:0,look:ws?cleanLook(null):cleanLook([botSkin(),botSkin(),pick(Object.keys(KNIVES)),'field',botGuns()]),...this.kit0()};
    if(p.bot&&this.pros)p.pro=proOf(name);this.players.set(p.id,p);return p;
  }
  kit0(){return {primary:null,px:null,secondary:'chizh',held:'chizh',armor:0,helmet:false,bought:{},kit:false,he:0,flash:0,smoke:0,fire:0,ammo:{chizh:[WEAPONS.chizh.mag,WEAPONS.chizh.res]},reloadAt:0,insp:0}}
  fillBots(){
    for(const t of [0,1]){
      const want=this.mode==='range'?(t===1?6:0):this.size; let list=this.team(t);
      while(list.length<want){const n=this.names.find(n=>![...this.players.values()].some(p=>p.name===n))||'Бот';this.make(n,t,null);list=this.team(t)}
      while(list.length>want){const b=list.find(p=>p.bot);if(!b)break;this.remove(b);list=this.team(t)}
    }
  }
  join(ws,name,prefer,look){
    const c=[0,1].map(t=>this.team(t).filter(p=>!p.bot).length);
    let t=this.mode==='range'?0:(prefer===0||prefer===1)&&c[prefer]<this.size&&c[prefer]<=c[1-prefer]+1?prefer:c[0]<=c[1]?0:1;
    if(this.mode==='match'&&c[t]>=this.size) return null;
    const first=this.humans.length===0, p=this.make(name,t,ws);p.look=cleanLook(look); this.fillBots();
    this.send(p,{t:'joined',id:p.id,map:this.map.id,code:this.code,mode:this.mode,open:this.open});
    if(this.mode==='range'){p.money=this.R.maxMoney;this.spawn(p,0);this.dummies()}
    else if(first){this.score=[0,0];this.round=0;for(const q of this.players.values())Object.assign(q,this.kit0(),{money:800,k:0,d:0,a:0});this.startRound()}
    else if(this.phase==='buy') this.spawn(p,this.team(t).length-1);
    else this.sync(p,true);
    for(const s of this.smokes)this.send(p,{t:'boom',k:'smoke',x:r2(s.x),y:r2(s.y-1.2),z:r2(s.z),age:r2(15-(s.until-this.now))});for(const f of this.fires)this.send(p,{t:'fire',id:f.id,sec:r2(f.until-this.now),c:[...f.cells.values()].map(c=>[c.x,r2(c.y),c.z,0])});
    this.roster();this.cast({t:'chat',sys:1,text:`${name} заходит в игру`});return p;
  }
  leave(p){this.remove(p);this.fillBots();this.roster();this.cast({t:'chat',sys:1,text:`${p.name} выходит`})}
  remove(p){if(p.alive&&this.bomb?.carrier===p.id)this.dropBomb(p);this.players.delete(p.id)}
  roster(){this.cast({t:'roster',score:this.score,round:this.round,win:this.R.win,pl:[...this.players.values()].map(p=>({id:p.id,n:p.name,t:p.team,b:p.bot,k:p.k,d:p.d,a:p.a,m:p.money,al:p.alive,v:p.look[p.team],kn:p.look[2],gl:p.look[3],gs:p.px&&p.primary?{...p.look[4],[p.primary]:p.px}:p.look[4]}))})}
  // раскраска основного оружия: у подобранного она прежнего владельца (px), у купленного — своя
  gunLook(p){return p.px||p.look[4]?.[p.primary]||'std'}
  setPhase(ph,sec){this.phase=ph;this.until=this.now+sec}
  spawn(p,i){
    const [x,z,w,d]=this.map.spawns[p.team],cols=3; 
    p.x=x+w*(i%cols+.5)/cols;p.z=z+d*((i/cols|0)+.5)/4+.01;p.y=floorAt(this.map,p.x,p.z);
    Object.assign(p,{vx:0,vy:0,vz:0,ground:true,crouch:false,hp:100,alive:true,blind:0,act:0,use:false,reloadAt:0,hist:[],budget:1,spawnedAt:this.now,ai:null});p.dmgBy.clear();
    p.yaw=Math.atan2(p.x-this.map.W/2,p.z-this.map.H/2);p.pitch=0;
    for(const id of [p.primary,p.secondary]) if(id)p.ammo[id]=[WEAPONS[id].mag,WEAPONS[id].res];
    p.held=p.primary||p.secondary;p.bought={};
    this.send(p,{t:'spawn',x:p.x,y:p.y,z:p.z,yaw:p.yaw});this.sync(p,true);
  }
  sync(p,ammo){
    if(p.bot) return;
    const m={t:'me',hp:Math.ceil(p.hp),armor:Math.ceil(p.armor),money:p.money,helmet:p.helmet,bought:Object.keys(p.bought),primary:p.primary,secondary:p.secondary,kit:p.kit,he:p.he,flash:p.flash,smoke:p.smoke,fire:p.fire,alive:p.alive,team:p.team,bomb:this.bomb?.carrier===p.id};if(p.px&&p.primary)m.px=p.px;
    if(ammo) m.ammo=p.ammo; this.send(p,m);
  }
  startRound(){
    if(this.mode==='match'&&this.round===this.R.half){
      for(const p of this.players.values()){p.team=1-p.team;Object.assign(p,this.kit0(),{money:800})}
      this.score.reverse();this.loss=[0,0];this.cast({t:'note',text:'Смена сторон'});
    }
    this.round++;this.nades=[];this.smokes=[];this.fires=[];this.items=[];this.bomb=null;
    this.setPhase(this.mode==='range'?'live':'buy',this.mode==='range'?1e9:this.R.buy);
    this.plan=pick(this.map.sites).n;
    for(const t of [0,1]) this.team(t).forEach((p,i)=>{if(!p.alive)Object.assign(p,this.kit0());if(this.mode==='range')p.money=this.R.maxMoney;this.spawn(p,i);if(p.bot)this.botBuy(p)});
    if(this.mode==='match'){const a=this.team(0);if(a.length){const c=pick(a);this.bomb={state:'held',carrier:c.id,x:c.x,y:c.y,z:c.z}}}
    if(this.mode==='range') for(const p of this.team(1)) this.placeDummy(p);
    for(const p of this.humans)this.sync(p,true);
    this.cast({t:'round',n:this.round,score:this.score});this.roster();
  }
  // мишени в тренировке: видны игроку, стоят или ходят вбок; range — какие именно
  dummies(){this.team(1).forEach((p,i)=>{p.kind=i%2;this.placeDummy(p)})}
  placeDummy(p){
    const m=this.map,h=this.humans.find(q=>q.alive);p.mv=null;p.kind??=nextId&1;if(h&&this.aimSpot(p,h))return;
    for(let k=0;k<200;k++){const x=rnd(2,m.W-2)|0,z=rnd(2,m.H-2)|0,i=z*m.W+x;if(m.t[i]===0){const y=floorAt(m,x+.5,z+.5);if(y===m.h[i]){p.x=x+.5;p.z=z+.5;p.y=y;p.yaw=rnd(0,6.28);p.hist=[];return}}}
  }
  aimSpot(p,h){
    const m=this.map,eye=[h.x,h.y+EYE,h.z],go=this.range==='move'||this.range!=='still'&&p.kind,flat=(x,z,y)=>{const i=idx(m,x|0,z|0);return i>=0&&m.t[i]===0&&Math.abs(m.h[i]-y)<.01&&!(m.c&&m.c[i]-m.h[i]<2)};
    for(let k=0;k<420;k++){
      const wide=k<240?.75:k<340?1.6:3.14,a=h.yaw+rnd(-wide,wide),d=rnd(7,k%3?26:46),x=(h.x-Math.sin(a)*d|0)+.5,z=(h.z-Math.cos(a)*d|0)+.5;if(x<1||z<1||x>m.W-1||z>m.H-1)continue;const i=idx(m,x|0,z|0);if(i<0||m.t[i]!==0)continue;const y=floorAt(m,x,z);if(y!==m.h[i]||!sees(m,eye,[x,y+1.2,z]))continue;
      if(this.team(1).some(q=>q!==p&&q.alive&&Math.hypot(q.x-x,q.z-z)<(k<300?3.5:1.5)))continue;const yaw=Math.atan2(x-h.x,z-h.z);let mv=null;
      if(go){const u=Math.cos(yaw),v=-Math.sin(yaw),dirs=Math.abs(u)>Math.abs(v)?[[Math.sign(u),0],[Math.sign(u),Math.sign(v)],[0,1]]:[[0,Math.sign(v)],[Math.sign(u),Math.sign(v)],[1,0]];
        for(const[q,r]of dirs){const l=Math.hypot(q,r)||1,sx=q/l,sz=r/l,run=s=>{let n=0;while(n<4&&flat(x+sx*s*(n+.9),z+sz*s*(n+.9),y)&&flat(x+sx*s*(n+.5)+sz*.35,z+sz*s*(n+.5)-sx*.35,y)&&flat(x+sx*s*(n+.5)-sz*.35,z+sz*s*(n+.5)+sx*.35,y))n+=.5;return n},a0=run(-1),b0=run(1);if(a0+b0>=3){mv={x,z,dx:sx,dz:sz,a:-a0,b:b0,s:0,dir:Math.random()<.5?-1:1,sp:rnd(2,4.4),hold:0};break}}
        if(!mv&&k<400)continue}
      Object.assign(p,{x,z,y,yaw,pitch:0,hist:[],mv});return true}
    return false;
  }
  walkDummy(p,dt){
    const v=p.mv,h=this.humans.find(q=>q.alive);if(h)p.yaw=Math.atan2(p.x-h.x,p.z-h.z);if(!v)return;if(v.hold>0){v.hold-=dt;return}
    if(h&&Math.hypot(h.x-p.x,h.z-p.z)<BODY+.12&&((h.x-p.x)*v.dx+(h.z-p.z)*v.dz)*v.dir>0){v.dir*=-1;v.hold=.2;return}
    const left=v.dir>0?v.b-v.s:v.s-v.a,sp=v.sp*Math.min(1,.25+left/.7);v.s+=v.dir*Math.min(left,sp*dt);p.x=v.x+v.dx*v.s;p.z=v.z+v.dz*v.s;if(left<=sp*dt+.01){v.dir*=-1;v.hold=Math.random()<.4?rnd(.15,.7):0;v.sp=rnd(2,4.4)}
  }
  endRound(win,why){
    if(this.phase!=='live')return;
    this.score[win]++;this.loss[win]=0;this.loss[1-win]=Math.min(4,this.loss[1-win]+1);
    for(const p of this.players.values())this.pay(p,p.team===win?3000:1300+this.loss[p.team]*450);
    const over=this.score[win]>=this.R.win;this.setPhase(over?'end':'post',over?12:this.R.post);
    this.cast({t:'win',team:win,why,over,score:this.score});this.roster();
  }
  pay(p,n){p.money=Math.max(0,Math.min(this.R.maxMoney,p.money+n));this.sync(p)}
  canBuy(p){
    if(!p.alive)return false;if(this.mode==='range')return true;
    const [x,z,w,d]=this.map.spawns[p.team];return (this.phase==='buy'||this.phase==='live'&&this.until-this.now>this.R.live-15)&&p.x>x-3&&p.x<x+w+3&&p.z>z-3&&p.z<z+d+3;
  }
  buy(p,id){
    if(!this.canBuy(p))return; const w=Object.hasOwn(WEAPONS,id)&&WEAPONS[id],g=Object.hasOwn(GEAR,id)&&GEAR[id],it=w||g;if(!it||id==='blade'||p.money<it.price)return;
    if(w){const s=w.slot===1?'primary':'secondary';if(p[s]===id)return;if(p[s]&&p.bought[p[s]])this.sell(p,p[s]);else if(s==='primary'&&p.primary)this.dropGun(p);if(s==='primary'&&p.px){p.px=null;this.roster()}p[s]=id;p.ammo[id]=[w.mag,w.res];p.held=id;p.reloadAt=0}
    else if(id==='armor'){if(p.armor>=100)return;p.armor=100}
    else if(id==='helmet'){if(p.helmet)return;p.helmet=true}
    else if(id==='kit'){if(p.team!==1||p.kit)return;p.kit=true}
    else{if(p[id]>=(g.max||1))return;p[id]++}
    if(this.mode!=='range')p.money-=it.price;p.bought[id]=(p.bought[id]||0)+1;this.sync(p,true);this.send(p,{t:'bought',id});
  }
  // вернуть купленное в этом раунде, пока открыта закупка
  sell(p,id){
    if(!this.canBuy(p)||!Object.hasOwn(p.bought,id))return;const w=WEAPONS[id],it=w||GEAR[id];
    if(w){const s=w.slot===1?'primary':'secondary',a=p.ammo[id];if(p[s]!==id||!a||a[0]<w.mag)return;p[s]=s==='primary'?null:'chizh';if(s==='primary')p.px=null;if(s==='secondary')p.ammo.chizh=[WEAPONS.chizh.mag,WEAPONS.chizh.res];if(p.held===id)p.held=p.primary||p.secondary}
    else if(id==='armor'){if(p.armor<100)return;p.armor=0}else if(id==='helmet'||id==='kit')p[id]=false;else{if(p[id]<=0)return;p[id]--}
    if(--p.bought[id]<=0)delete p.bought[id];p.money=Math.min(this.R.maxMoney,p.money+it.price);this.sync(p,true);this.send(p,{t:'sold',id});
  }
  botBuy(p){
    if(this.mode==='range')return;if(p.pro)return proBuy(this,p);if(this.round===1||this.round===this.R.half+1){if(Math.random()<.5)this.buy(p,pick(['strizh','faza','armor']));return}
    if(!p.primary){const can=['granit','linza','klin','linza','igla','val','strekot','shmel','osa','molot','lis'].filter(i=>WEAPONS[i].price<=p.money-(p.money>3500?900:0));const best=p.money>3600?can.slice(0,6):can;if(best.length)this.buy(p,pick(best))}
    if(p.armor<50)this.buy(p,'armor');if(!p.helmet)this.buy(p,'helmet'); if(p.team===1)this.buy(p,'kit'); for(const g of ['smoke','flash','he','fire'])if(Math.random()<(g==='fire'?.3:.5))this.buy(p,g);
  }
  dropGun(p){if(!p.primary)return;this.items.push({id:nextId++,w:p.primary,am:p.ammo[p.primary],sk:this.gunLook(p),x:p.x-Math.sin(p.yaw)*.4,y:p.y,z:p.z-Math.cos(p.yaw)*.4,at:this.now});const x=p.px;p.primary=null;p.px=null;if(x)this.roster();if(p.held!==p.secondary)p.held=p.secondary}
  dropBomb(p){this.bomb={state:'down',x:p.x,y:p.y,z:p.z,at:this.now};this.cast({t:'note',team:0,text:'Перегрузчик на земле'})}
  // --- входящие сообщения
  onMsg(p,m){
    const num=v=>typeof v==='number'&&Number.isFinite(v);
    switch(m.t){
      case 'mv':{
        if(!num(m.yaw)||!num(m.pitch))return;p.yaw=m.yaw;p.pitch=Math.max(-1.56,Math.min(1.56,m.pitch));p.use=!!m.use;p.sc=!!m.sc;
        if(!p.alive||![m.x,m.y,m.z].every(num))return;
        const frozen=this.phase==='buy',d=Math.hypot(m.x-p.x,m.z-p.z),fl=floorAt(this.map,m.x,m.z,.3);
        const bad=frozen?d>.6:(d>p.budget||fl>m.y+.15||m.y>Math.max(p.y,fl)+1.5||this.inside(p,m));
        if(bad){if(this.now-(p.fixAt||-9)>.25){p.fixAt=this.now;this.send(p,{t:'fix',x:p.x,y:p.y,z:p.z})}return}
        if(m.y>fl+.08)p.airAt=this.now;p.budget-=d;p.moved=d;if(d>.01)p.goAt=this.now;p.x=m.x;p.y=Math.max(m.y,fl);p.z=m.z;p.crouch=!!m.cr;p.sp=num(m.sp)?m.sp:0;break}
      case 'held':if(m.w==='blade'||m.w===p.primary||m.w===p.secondary||NADES.includes(m.w)&&p[m.w]>0||m.w==='bomb'&&this.bomb?.carrier===p.id){p.held=m.w;p.reloadAt=0;p.insp=0}break;
      case 'insp':if(p.alive&&!p.reloadAt&&!(this.now<p.insp))p.insp=this.now+3.4;break;
      case 'reload':this.reload(p);break;
      case 'fire':{
        if(!Array.isArray(m.o)||!Array.isArray(m.d)||m.o.length!==3||!m.o.every(num))return;
        const w=WEAPONS[p.held];if(!w||m.d.length!==(w.pellets||1)||!m.d.every(d=>Array.isArray(d)&&d.length===3&&d.every(num)&&Math.abs(Math.hypot(...d)-1)<.02))return;
        if(Math.hypot(m.o[0]-p.x,m.o[1]-p.y-1.4,m.o[2]-p.z)>1.6)return;
        if(!this.shoot(p,m.o,m.d,num(m.at)?Math.max(this.now-.3,Math.min(this.now,m.at)):this.now))this.sync(p,true);break}
      case 'nade':if(num(m.pow))this.throwNade(p,m.k,Math.max(.3,Math.min(1,m.pow)));break;
      case 'buy':this.buy(p,m.id);break;
      case 'range':if(this.mode==='range'&&['mix','still','move'].includes(m.k)&&this.now-(p.rngAt||-9)>.2){p.rngAt=this.now;this.range=m.k;this.dummies()}break;
      case 'sell':this.sell(p,String(m.id));break;
      case 'drop':if(p.alive){if(p.held==='bomb'){this.dropBomb(p);p.held=p.primary||p.secondary}else this.dropGun(p);this.sync(p,true)}break;
      case 'pick':{const it=this.items.find(i=>Math.hypot(i.x-p.x,i.z-p.z)<2&&Math.abs(i.y-p.y)<2);if(p.alive&&it){this.dropGun(p);this.take(p,it)}break}
      case 'chat':{const s=String(m.text||'').slice(0,120).trim();if(s&&this.now-(p.chatAt||-9)>.5){p.chatAt=this.now;this.cast({t:'chat',id:p.id,name:p.name,team:p.team,text:s})}break}
      case 'ping':this.send(p,{t:'pong',c:m.c,now:this.now});break;
    }
  }
  take(p,it){this.items.splice(this.items.indexOf(it),1);p.primary=it.w;p.px=it.sk;p.ammo[it.w]=it.am;p.held=it.w;p.reloadAt=0;p.insp=0;this.roster();this.sync(p,true);this.send(p,{t:'bought',id:it.w})}
  reload(p){const w=WEAPONS[p.held],a=p.ammo[p.held];if(!w||!a||!p.alive||p.reloadAt||a[0]>=w.mag||a[1]<=0)return;p.insp=0;p.reloadAt=this.now+w.reload;this.cast({t:'rel',id:p.id})}
  shoot(p,o,dirs,at){
    const w=WEAPONS[p.held];if(!w||!p.alive||!(this.phase==='live'||this.phase==='post'))return false;
    if(this.now-p.lastFire<60/w.rpm-.05)return false;
    if(p.reloadAt){if(this.now>=p.reloadAt-.12)this.finishReload(p);else return false}
    if(w.cat!=='melee'){const a=p.ammo[p.held];if(!a||a[0]<=0)return false;a[0]--}
    p.insp=0;p.lastFire=Math.max(this.now-.05,Math.min(this.now,p.lastFire+60/w.rpm));p.act=0;
    const ends=[],dm=new Map();
    for(const d of dirs){
      const wall=raycast(this.map,...o,...d,w.range),max=wall?wall.t:w.range;let best=null;
      for(const q of this.players.values()){
        if(!q.alive||q.team===p.team)continue;const h=hitBody(this.past(q,at),o,d,max,w.cat==='melee');if(h&&(!best||h.t<best.t))best={...h,q};
      }
      const t=best?best.t:max;ends.push([r2(o[0]+d[0]*t),r2(o[1]+d[1]*t),r2(o[2]+d[2]*t),best?(best.part==='head'?3:2):wall?1:0]);
      if(best){
        let v=w.dmg*Math.pow(w.fall||1,t/15)*(best.part==='head'?(w.cat==='melee'?1:3.8):best.part==='legs'?.75:1);
        const e=dm.get(best.q)||{v:0,head:false};const hd=best.part==='head';if(hd?best.q.helmet:best.q.armor>0&&best.part!=='legs'){const s=v*(1-w.armor);if(hd)e.helm=true;else e.arm=(e.arm||0)+s*.6;v-=s}
        e.v+=v;e.head||=best.part==='head';dm.set(best.q,e);
      }
    }
    this.cast({t:'shot',id:p.id,w:p.held,o:o.map(r2),e:ends});
    for(const [q,e] of dm){if(e.arm)q.armor=Math.max(0,q.armor-e.arm);if(e.helm)q.helmet=false;if(e.head)this.cast({t:'head',q:q.id,helm:!!e.helm});this.hurt(q,e.v,p,p.held,e.head)}
    return true;
  }
  past(q,at){const h=q.hist;for(let i=h.length-1;i>0;i--)if(h[i-1].t<=at&&h[i].t>=at){const k=(at-h[i-1].t)/(h[i].t-h[i-1].t||1),a=h[i-1],b=h[i];return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,crouch:b.crouch}}return q}
  hurt(q,v,by,w,head,quiet){
    if(!q.alive)return;v=Math.min(q.hp,v);q.hp-=v;
    if(by&&by!==q){by.team!==q.team&&q.dmgBy.set(by.id,(q.dmgBy.get(by.id)||0)+v);this.send(by,{t:'hit',q:q.id,v:Math.round(v),head,kill:q.hp<=0.5,x:r2(q.x),y:r2(q.y+heightOf(q)),z:r2(q.z)});}
    if(by)this.send(q,quiet?{t:'ouch',v,hot:1}:{t:'ouch',x:by.x,z:by.z,v});if(q.ai&&by&&!quiet){const e=Math.hypot(by.x-q.x,by.z-q.z)*.12;q.ai.alert={x:by.x+rnd(-e,e),z:by.z+rnd(-e,e),t:this.now}}
    if(q.hp<=.5)this.kill(q,by,w,head);this.sync(q);
  }
  kill(q,by,w,head){
    q.hp=0;q.alive=false;q.d++;let as=null;
    if(by&&by.team!==q.team){by.k++;for(const z of this.players.values())if(z.pro&&z.alive&&z.team===q.team&&z.ai&&!z.ai.seen&&Math.hypot(z.x-q.x,z.z-q.z)<22)z.ai.last={x:by.x+rnd(-2,2),z:by.z+rnd(-2,2),t:this.now};this.pay(by,(WEAPONS[w]||{reward:300}).reward);for(const [id,v] of q.dmgBy)if(id!==by.id&&v>=40&&this.players.has(id)){as=this.players.get(id);as.a++}}
    if(this.mode==='match'){this.dropGun(q);if(this.bomb?.carrier===q.id)this.dropBomb(q)}else q.back=this.now+1.5;
    this.cast({t:'kill',by:by?.id,q:q.id,as:as?.id,w,head});this.roster();
  }
  finishReload(p){const w=WEAPONS[p.held],a=p.ammo[p.held];p.reloadAt=0;if(!w||!a)return;const n=Math.min(w.mag-a[0],a[1]);a[0]+=n;if(this.mode!=='range')a[1]-=n}
  throwNade(p,k,pow){
    if(!NADES.includes(k)||!p.alive||p[k]<=0||this.phase==='buy'||this.phase==='end')return;p[k]--;
    const d=dirOf(p.yaw,Math.min(1.5,p.pitch+.12)),v=19*pow,y=p.y+(p.crouch?EYE_CR:EYE)-.05;
    this.nades.push({id:nextId++,k,by:p.id,x:p.x,y,z:p.z,vx:d[0]*v+p.vx*.5,vy:d[1]*v,vz:d[2]*v+p.vz*.5,at:this.now+(k==='smoke'?2.2:k==='fire'?3:1.7)});
    if(p.held===k&&!p[k])p.held=p.primary||p.secondary;this.sync(p);
  }
  // «Жар»: бутылка бьётся об пол, огонь растекается по клеткам, куда можно дойти ногами
  ignite(g){
    const m=this.map,i0=idx(m,g.x|0,g.z|0),y=i0<0?0:floorAt(m,g.x,g.z,.3);this.cast({t:'boom',k:'fire',x:r2(g.x),y:r2(g.y),z:r2(g.z)});
    if(i0<0||m.t[i0]===1||g.y-y>2.5)return;const doused=(x,yy,z)=>this.smokes.some(s=>Math.hypot(s.x-x,s.y-1.2-yy,s.z-z)<3.1);if(doused(g.x,y,g.z)){this.cast({t:'douse',id:0,x:r2(g.x),y:r2(y),z:r2(g.z)});return}
    const cells=[],seen=new Set([i0]),q=[[i0,0,m.h[i0]]];while(q.length&&cells.length<32){const[i,d,h]=q.shift(),x=i%m.W,z=i/m.W|0;cells.push({i,x:x+.5,y:h,z:z+.5,at:d*.09});for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const j=idx(m,x+a,z+b);if(j<0||seen.has(j)||m.t[j]===1||m.h[j]-h>STEP||h-m.h[j]>1.2)continue;const r=Math.hypot(x+a+.5-g.x,z+b+.5-g.z);if(r>3.1||m.c&&m.c[j]-m.h[j]<.5)continue;seen.add(j);q.push([j,r,m.h[j]])}q.sort((a,b)=>a[1]-b[1])}
    const f={id:nextId++,by:g.by,from:this.now,until:this.now+7,cells:new Map(cells.map(c=>[c.i,c]))};this.fires.push(f);this.cast({t:'fire',id:f.id,sec:7,c:cells.map(c=>[c.x,r2(c.y),c.z,r2(c.at)])});
  }
  burning(x,y,z){const i=idx(this.map,x|0,z|0);for(const f of this.fires){const c=f.cells.get(i);if(c&&this.now-f.from>c.at&&y-c.y<1&&y-c.y>-.6)return f}return null}
  burn(dt){
    for(const f of [...this.fires])if(this.now>f.until||!f.cells.size)this.fires.splice(this.fires.indexOf(f),1);
    for(const p of this.players.values()){
      const f=p.alive&&this.fires.length?this.burning(p.x,p.y,p.z):null;if(!f){p.heat=Math.max(0,(p.heat||0)-dt*2);continue}
      const by=this.players.get(f.by);if(by&&by.team===p.team&&by!==p)continue;p.heat=Math.min(1,(p.heat||0)+dt*1.6);p.burnAcc=(p.burnAcc||0)+dt*(14+26*p.heat);if(this.now>=(p.burnAt||0)){p.burnAt=this.now+.2;const v=p.burnAcc;p.burnAcc=0;if(v>.5)this.hurt(p,v,by,'fire',false,true)}
    }
  }
  boom(g){
    if(g.k==='fire')return this.ignite(g);
    this.cast({t:'boom',k:g.k,x:r2(g.x),y:r2(g.y),z:r2(g.z)});const by=this.players.get(g.by);
    if(g.k==='smoke'){this.smokes.push({x:g.x,y:g.y+1.2,z:g.z,until:this.now+15});
      for(const f of this.fires){let n=0;for(const[i,c]of f.cells)if(Math.hypot(c.x-g.x,c.y-g.y,c.z-g.z)<3.1){f.cells.delete(i);n++}if(n)this.cast({t:'douse',id:f.id,x:r2(g.x),y:r2(g.y),z:r2(g.z)})}return}
    for(const p of this.players.values()){
      if(!p.alive)continue;const e=[p.x,p.y+(p.crouch?EYE_CR:EYE),p.z],d=Math.hypot(e[0]-g.x,e[1]-g.y,e[2]-g.z);
      const vis=sees(this.map,[g.x,g.y+.15,g.z],e);
      if(g.k==='he'){if(d<8&&(!by||p.team!==by.team||p===by)){let v=95*Math.pow(1-d/8,1.2)*(vis?1:.25);if(p.armor>0){p.armor=Math.max(0,p.armor-v*.3);v*=.6}this.hurt(p,v,by,'he',false)}}
      else if(vis&&d<32&&!this.fogged([g.x,g.y,g.z],e)){const f=dirOf(p.yaw,p.pitch),dot=(f[0]*(g.x-e[0])+f[1]*(g.y-e[1])+f[2]*(g.z-e[2]))/(d||1);const s=(dot>.55?1:dot>0?.6:.2)*(1-d/40)*3.2;p.blind=Math.max(p.blind,this.now+s*.8);this.send(p,{t:'blind',s})}
    }
  }
  fogged(a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l2=dx*dx+dy*dy+dz*dz||1;
    return this.smokes.some(s=>{const k=Math.max(0,Math.min(1,((s.x-a[0])*dx+(s.y-a[1])*dy+(s.z-a[2])*dz)/l2));return Math.hypot(a[0]+dx*k-s.x,a[1]+dy*k-s.y,a[2]+dz*k-s.z)<3});
  }
  // шаг вглубь чужого тела. Противник виден с задержкой, поэтому лёгкое касание — не нарушение, его разводит movePlayer
  inside(p,m){
    const ht=heightOf({crouch:m.cr});for(const q of this.players.values()){if(q===p||!q.alive||m.y>=q.y+heightOf(q)-STEP||m.y+ht<=q.y)continue;const d=Math.hypot(m.x-q.x,m.z-q.z);if(d<BODY*.45&&d<Math.hypot(p.x-q.x,p.z-q.z)-.001)return true}
    return false;
  }
  // кто мешает пройти боту: живому товарищу он уступает дорогу; застряв, протискивается мимо другого бота, а мимо живого — только если тот давно не двигается
  bodies(p){
    const l=[],soft=p.ai.soft>this.now;for(const q of this.players.values())if(q!==p&&q.alive&&!(soft&&q.team===p.team&&(q.bot||this.now-(q.goAt||0)>5))&&Math.abs(q.x-p.x)<2&&Math.abs(q.z-p.z)<2)l.push(q.bot||q.team!==p.team||p.use?q:{x:q.x,y:q.y,z:q.z,crouch:q.crouch,r:BODY+.16});return l;
  }
  // --- тик
  tick(dt){
    this.now+=dt;const m=this.map;if(this.pros)proTeam(this);
    for(const p of this.players.values()){
      p.budget=Math.min(2.2,p.budget+(this.now-(p.airAt??-9)<.3?9.8:7.2)*dt);
      if(p.alive){if(p.reloadAt&&this.now>=p.reloadAt)this.finishReload(p);if(p.bot)this.mode==='range'?this.walkDummy(p,dt):this.think(p,dt);p.hist.push({t:this.now,x:p.x,y:p.y,z:p.z,crouch:p.crouch});if(p.hist.length>15)p.hist.shift()}
      else if(this.mode==='range'&&this.now>(p.back||0)){if(!p.bot)p.money=this.R.maxMoney;this.spawn(p,0);if(p.bot)this.placeDummy(p)}
    }
    for(const g of [...this.nades]){const vy=g.vy;stepNade(m,g,dt);if(g.k==='fire'&&g.vy>vy+2&&g.y-floorAt(m,g.x,g.z,.3)<.35)g.at=0;if(this.now>=g.at){this.nades.splice(this.nades.indexOf(g),1);this.boom(g)}}
    this.smokes=this.smokes.filter(s=>s.until>this.now);this.burn(dt);
    for(const p of this.players.values()){
      if(!p.alive)continue;
      if(!p.primary&&this.mode==='match'){const it=this.items.find(i=>this.now-i.at>1&&Math.hypot(i.x-p.x,i.z-p.z)<1&&Math.abs(i.y-p.y)<1);if(it)this.take(p,it)}
      if(this.bomb?.state==='down'&&p.team===0&&this.now-this.bomb.at>1.2&&Math.hypot(this.bomb.x-p.x,this.bomb.z-p.z)<1.1&&Math.abs(this.bomb.y-p.y)<1.5){this.bomb={state:'held',carrier:p.id,x:p.x,y:p.y,z:p.z};this.sync(p);this.send(p,{t:'note',text:'Перегрузчик у вас'})}
    }
    this.objective(dt);
    if(this.mode==='match')this.rules();
    this.snap();
  }
  objective(dt){
    const b=this.bomb;if(!b)return;
    for(const p of this.players.values()){
      let kind=null;
      if(p.alive&&p.use&&this.phase==='live'&&p.ground!==false){
        if(b.carrier===p.id&&siteAt(this.map,p.x,p.z))kind='plant';
        else if(b.state==='set'&&p.team===1&&Math.hypot(b.x-p.x,b.z-p.z)<1.7&&Math.abs(b.y-p.y)<1.5)kind='defuse';
      }
      if(!kind){p.act=0;p.actPos=null;continue}
      p.actPos??=[p.x,p.z];if(Math.hypot(p.x-p.actPos[0],p.z-p.actPos[1])>.5){p.act=0;p.actPos=null;continue}
      const need=kind==='plant'?this.R.plant:p.kit?this.R.defuseKit:this.R.defuse;if(!p.act)this.cast({t:'act',id:p.id,k:kind});
      p.act+=dt/need;p.actKind=kind;
      if(p.act>=1){p.act=0;p.actPos=null;
        if(kind==='plant'){const s=siteAt(this.map,p.x,p.z);this.bomb={state:'set',x:p.x,y:p.y,z:p.z,site:s.n,boomAt:this.now+this.R.fuse};if(p.held==='bomb')p.held=p.primary||p.secondary;this.pay(p,300);this.cast({t:'planted',site:s.n});for(const q of this.players.values())if(q.ai){q.ai.goal=null;q.ai.path=null}}
        else{this.pay(p,300);b.state='safe';this.endRound(1,'Перегрузчик отключён')}
        return}
    }
    if(b.state==='set'&&this.now>=b.boomAt){
      b.state='gone';this.cast({t:'boom',k:'bomb',x:b.x,y:b.y,z:b.z});
      for(const p of this.players.values()){const d=Math.hypot(p.x-b.x,p.z-b.z);if(p.alive&&d<20)this.hurt(p,220*(1-d/20),null,'bomb')}
      this.endRound(0,'Узел '+b.site+' перегружен');
    }
  }
  rules(){
    const over=this.now>=this.until;
    if(this.phase==='buy'){if(over){this.setPhase('live',this.R.live);this.cast({t:'go'})}}
    else if(this.phase==='live'){
      const a=this.team(0).some(p=>p.alive),d=this.team(1).some(p=>p.alive),set=this.bomb?.state==='set';
      if(!d)this.endRound(0,'Заслон выбит');else if(!a&&!set)this.endRound(1,'Разряд выбит');else if(over&&!set)this.endRound(1,'Время вышло');
    }
    else if(over){if(this.phase==='end'){this.score=[0,0];this.round=0;this.loss=[0,0];for(const p of this.players.values())Object.assign(p,this.kit0(),{money:800,k:0,d:0,a:0})}this.startRound()}
  }
  snap(){
    if(!this.humans.length)return;const b=this.bomb;
    const base={t:'s',now:this.now,ph:this.phase,left:r2(b?.state==='set'?b.boomAt-this.now:this.until-this.now),
      pl:[...this.players.values()].map(p=>[p.id,r2(p.x),r2(p.y),r2(p.z),+p.yaw.toFixed(4),+p.pitch.toFixed(4),(p.alive?1:0)|(p.crouch?2:0)|(p.act>0?4:0)|(p.reloadAt?8:0)|(this.now<p.insp?16:0)|((p.bot?p.ai?.seen&&WEAPONS[p.held]?.scope:p.sc)?32:0),p.held,p.team]),
      g:this.nades.map(g=>[g.id,g.k,r2(g.x),r2(g.y),r2(g.z)]),it:this.items.map(i=>i.sk==='std'?[i.id,i.w,r2(i.x),r2(i.y),r2(i.z)]:[i.id,i.w,r2(i.x),r2(i.y),r2(i.z),i.sk]),b:b&&{s:b.state,x:r2(b.x),y:r2(b.y),z:r2(b.z),c:b.carrier,site:b.site,at:b.boomAt}};
    for(const p of this.humans)this.send(p,{...base,act:r2(p.act),buy:this.canBuy(p)});
  }
  // --- боты
  // в начале раунда атака выбирает один из подходов к узлу: большинство идёт вместе, остальные заходят с другой стороны
  route(p,goal){
    const m=this.map,a=p.ai,go=(x,z,u,v)=>findPath(m,x,z,u,v,a.jit),L=m.via?.[this.plan];
    if(L&&p.team===0&&this.phase==='live'&&a.viaR!==this.round&&(goal.k==='go'||goal.k==='plant')){
      a.viaR=this.round;if(this.mainR!==this.round){this.mainR=this.round;this.main=Math.random()*L.length|0}
      const v=L[p.pro?.role==='lurk'?(this.main+1+(Math.random()*(L.length-1)|0))%L.length:Math.random()<(p.pro?.8:.62)?this.main:Math.random()*L.length|0],u=go(p.x,p.z,v[0]+.5,v[1]+.5),w=u&&go(v[0]+.5,v[1]+.5,goal.x,goal.z);if(w)return u.concat(w);
    }
    return go(p.x,p.z,goal.x,goal.z)||null;
  }
  think(p,dt){
    const X=p.pro,D=X||DIFF[this.diff],m=this.map;p.ai??={seen:null,since:0,soft:0,jam:0,look:0,scan:0,path:null,goal:null,strafe:1,stuck:0,burst:0,err:[0,0],jit:rnd(.1,.9)};const a=p.ai;
    const inp={x:0,z:0,jump:false,crouch:false};p.use=false;
    if(this.phase==='buy')return;
    const eye=[p.x,p.y+(p.crouch?EYE_CR:EYE),p.z],blind=p.blind>this.now;
    if((a.scan-=dt)<=0){
      a.scan=X?.05:.12;let best=null,bd=1e9;
      if(!blind)for(const q of this.players.values()){
        if(!q.alive||q.team===p.team)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d>(X?90:70)||d>=bd)continue;
        const ang=Math.abs(wrap(Math.atan2(-dx,-dz)-p.yaw));if(ang>(X?1.15:1)&&d>4&&a.seen!==q)continue;
        if(spot(this,p,q)){best=q;bd=d}
      }
      if(best){if(a.seen!==best)if(X)proAcquire(this,p,best);else{a.since=this.now;a.err=[gauss()*D.err*1.6,gauss()*D.err]}a.seen=best;a.last={x:best.x,z:best.z,t:this.now}}else a.seen=null;if(X)proSense(this,p);
    }
    if(X&&a.seen&&p.held!==p.primary&&p.held!==p.secondary){const g=p.primary&&p.ammo[p.primary][0]>0?p.primary:p.secondary;if(g){p.held=g;a.next=Math.max(a.next||0,this.now+.30)}}
    const w=WEAPONS[p.held]||WEAPONS.blade,b=this.bomb;
    const turn=(yaw,pitch,s)=>{p.yaw+=wrap(yaw-p.yaw)*Math.min(1,dt*s);p.pitch+=(pitch-p.pitch)*Math.min(1,dt*s)};
    const mag=p.ammo[p.held];
    if(mag&&mag[0]===0){if(mag[1]>0&&!a.seen)this.reload(p);else if(p.held!==p.secondary&&p.ammo[p.secondary][0]>0){p.held=p.secondary;p.reloadAt=0}else this.reload(p)}
    if(X&&a.seen)proFight(this,p,inp,dt,w);
    else if(X&&(proDodge(this,p,dt)||proThrow(this,p,inp,dt)));
    else if(a.seen){
      const q=a.seen,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),ty=q.y+(q.crouch?.85:1.3)-eye[1];
      a.err[0]*=1-dt*1.5;a.err[1]*=1-dt*1.5;
      turn(Math.atan2(-dx,-dz)+a.err[0]*Math.PI/180,Math.atan2(ty,d)+a.err[1]*Math.PI/180,D.turn*2);
      if(Math.random()<dt*1.4)a.strafe*=-1;
      const gap=60/w.rpm;
      if(this.now-a.since>D.react&&!p.reloadAt){
        const off=Math.abs(wrap(Math.atan2(-dx,-dz)-p.yaw));
        if(off<.12+.4/d&&this.now>=(a.next||0)&&spot(this,p,q)){
          if(this.now-p.lastFire>.35)a.burst=0;const lim=d>28?3:d>14?6:12;
          if(a.burst>=lim){a.next=this.now+rnd(.25,.5);a.burst=0}
          else{const dirs=[];const k=recoilAt(w,a.burst*.75),sp=spreadOf(w,{speed:Math.hypot(p.vx,p.vz),ground:p.ground,crouch:p.crouch,scoped:true})+D.err*.45;
            for(let i=0;i<(w.pellets||1);i++)dirs.push(dirOf(p.yaw+(k[1]*.35+gauss()*sp)*Math.PI/180,p.pitch+(k[0]*.3+gauss()*sp)*Math.PI/180));
            if(this.shoot(p,eye,dirs,this.now)){a.burst++;a.next=this.now+(w.auto?gap:Math.max(gap,.22))}}
        }
        inp.x=d<30&&w.cat!=='sniper'?a.strafe*(d<12?.8:.35):0;if((w.cat==='shotgun'||w.cat==='melee')&&d>6)inp.z=-1;
      }
    } else {
      // цель
      const near=(x,z,r)=>Math.hypot(x-p.x,z-p.z)<r;let goal=a.goal;
      const spot=s=>{const v=X&&proSpot(this,s);if(v)return v;for(let k=0;k<30;k++){const x=rnd(s.x,s.x+s.w)|0,z=rnd(s.z,s.z+s.d)|0;if(m.t[z*m.W+x]===0)return{x:x+.5,z:z+.5}}return{x:s.x+.5,z:s.z+.5}};
      const site=n=>m.sites.find(s=>s.n===n);
      if(b?.state==='set'){
        if(p.team===1&&X&&a.order){}else if(p.team===1){const lead=this.team(1).filter(q=>q.alive&&q.bot&&!q.ai?.order).sort((u,v)=>Math.hypot(u.x-b.x,u.z-b.z)-Math.hypot(v.x-b.x,v.z-b.z))[0];
          if(near(b.x,b.z,1.4)&&lead===p){p.use=true;a.path=null;goal=a.goal={x:p.x,z:p.z,k:'def'}}else if(goal?.k!=='def'||goal.x!==b.x)goal=a.goal={x:b.x,z:b.z,k:'def'},a.path=null}
        else if(goal?.k!=='guard'&&!(X&&a.order?.k==='guard')){goal=a.goal={...spot(site(b.site)),k:'guard'};a.path=null}
      } else if(p.team===0&&b?.state==='down'&&(goal?.k!=='fetch'||goal.x!==b.x)){goal=a.goal={x:b.x,z:b.z,k:'fetch'};a.path=null}
      else if(b?.carrier===p.id&&goal?.k!=='plant'&&!(X&&a.order?.k==='wait')){goal=a.goal={...spot(site(this.plan)),k:'plant'};a.path=null}
      // приказ команды важнее своих дел: сбор у входа, прикрытие, переход на другой узел
      if(X&&a.order&&a.on!==a.order.n&&goal?.k!=='fetch'&&!(goal?.k==='plant'&&a.order.k!=='wait')){const o=a.order;a.on=o.n;goal=a.goal={x:o.x,z:o.z,k:o.k};a.path=null;a.replan=0;a.hold=o.hold;a.watch=0}
      if(b?.carrier===p.id&&goal?.k==='plant'&&siteAt(m,p.x,p.z)&&near(goal.x,goal.z,1.2)){p.use=true;a.path=null;a.hold=0}
      else if(a.last&&this.now-a.last.t<4&&goal?.k!=='def'&&goal?.k!=='plant'&&goal?.k!=='hunt'&&!(X&&(p.hp<30||w.scope&&X.push<.5||(goal?.k==='wait'||p.team===1&&X.push<.8)&&Math.hypot(a.last.x-p.x,a.last.z-p.z)>13))&&Math.random()<(X?.05*X.push:.02)){goal=a.goal={x:a.last.x,z:a.last.z,k:'hunt'};a.path=null}
      if(!goal||(near(goal.x,goal.z,1.2)&&(a.hold=(a.hold||0)-dt)<=0&&!p.use&&goal.k!=='def')){
        const s=p.team===0?site(this.plan):m.sites[X&&a.side!=null?a.side:(p.id+(Math.random()<.25?1:0))%2];const fwd=p.team===1&&m.via&&Math.random()<.3&&m.via[s.n][Math.random()*m.via[s.n].length|0];goal=a.goal={...(fwd?{x:fwd[0]+.5,z:fwd[1]+.5}:spot(s)),k:'go'};a.path=null;a.hold=X?rnd(...X.hold)*(p.team===1?1.5:1):p.team===1?rnd(6,16):rnd(3,7);a.watch=0;
      }
      if(goal&&!a.path&&!p.use&&!near(goal.x,goal.z,1.0)&&this.now>=(a.replan||0)){a.path=this.route(p,goal);a.pi=0;a.replan=this.now+.6;if(!a.path){a.goal=null}}
      if(a.path){
        while(a.pi<a.path.length&&Math.hypot(a.path[a.pi][0]-p.x,a.path[a.pi][1]-p.z)<.45)a.pi++;
        const n=a.path[a.pi];if(!n){a.path=null}
        else{
          const dx=n[0]-p.x,dz=n[1]-p.z,l=Math.hypot(dx,dz)||1,s=Math.sin(p.yaw),c=Math.cos(p.yaw),ux=dx/l,uz=dz/l;inp.x=ux*c-uz*s;inp.z=ux*s+uz*c;
          const f=a.path[Math.min(a.path.length-1,a.pi+7)];
          const L=X&&a.last&&this.now-a.last.t<4&&Math.hypot(a.last.x-p.x,a.last.z-p.z)>1.5?a.last:null;if(L){const c=corner(this,p,L);turn(c.yaw,c.pitch,D.turn*.7)}else if(!(a.alert&&this.now-a.alert.t<1.2)){const u=X&&proLead(this,p);if(u)turn(u[0],u[1],13);else turn(Math.atan2(p.x-f[0],p.z-f[1]),0,X?11:D.turn)}if(X?.role==='lurk'&&(L||near(goal.x,goal.z,16)))inp.walk=true;
          if(Math.hypot(p.vx,p.vz)<.6){if((a.stuck+=dt)>.8){a.stuck=0;a.path=null;a.replan=0;inp.x=a.strafe*=-1}}else a.stuck=0;
        }
      } else if(X&&!p.use){if(this.now>(a.watch||0))proWatch(this,p);const L=a.last&&this.now-a.last.t<5?a.last:null,c=L&&corner(this,p,L);turn(c?c.yaw:a.look+.10*Math.sin(this.now*.9+p.id),c?c.pitch:0,8)}
      else {if(Math.random()<dt*.6)a.look=p.yaw+rnd(-1.3,1.3);if(!p.use)turn(a.look||p.yaw,0,2);inp.crouch=p.use}
      if(a.alert&&this.now-a.alert.t<1.2)turn(Math.atan2(p.x-a.alert.x,p.z-a.alert.z),0,D.turn*1.5);
      if(mag&&mag[0]<w.mag*(X&&a.last&&this.now-a.last.t<3?.15:.4))this.reload(p);
      const dash=X&&this.phase==='live'&&a.path&&a.path.length-a.pi>14&&!(a.last&&this.now-a.last.t<6)&&this.R.live-(this.until-this.now)<9;if(dash&&!p.reloadAt)p.held='blade';else if(X&&p.held==='blade'&&!p.primary)p.held=p.secondary;
      if(!dash&&p.held!==p.primary&&p.primary&&(p.ammo[p.primary][0]+p.ammo[p.primary][1])>0&&!p.reloadAt)p.held=p.primary;
      if(X){if(!p.use&&!dash)proNade(this,p,goal)}else if(goal&&near(goal.x,goal.z,20)&&Math.random()<dt*.12){const k=NADES.filter(k=>p[k]>0).sort(()=>Math.random()-.5)[0];if(k){const pi=p.pitch;p.pitch=.35;this.throwNade(p,k,rnd(.6,.9));p.pitch=pi}}
    }
    // выйти из огня по кратчайшему пути
    const hot=this.fires.length&&this.burning(p.x,p.y,p.z);
    if(hot){let bx=0,bz=0,bd=99;for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){const j=idx(m,(p.x|0)+dx,(p.z|0)+dz),d=Math.hypot(dx,dz);if(d<bd&&j>=0&&m.t[j]!==1&&Math.abs(m.h[j]-p.y)<1&&!hot.cells.has(j)){bd=d;bx=dx;bz=dz}}if(bd<99){const l=Math.hypot(bx,bz)||1,s=Math.sin(p.yaw),c=Math.cos(p.yaw);inp.x=bx/l*c-bz/l*s;inp.z=bx/l*s+bz/l*c;inp.crouch=false;p.use=false}}
    else if(a.path&&this.fires.length&&!a.seen){const n=a.path[Math.min(a.path.length-1,a.pi+1)];if(n&&this.burning(n[0],p.y,n[1])){inp.x=0;inp.z=0;a.stuck=0}}
    if(blind){inp.x=0;inp.z=0}
    // встречного обходят справа; если двое упёрлись друг в друга в узком месте, через секунду один протиснется
    const near=this.bodies(p),wish=Math.hypot(inp.x,inp.z);
    if(wish>.1){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),wx=(inp.x*c+inp.z*s)/wish,wz=(-inp.x*s+inp.z*c)/wish;let jam=false;
      for(const q of near){const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1,f=(dx*wx+dz*wz)/d;if(d<1.25&&f>.35&&Math.abs(q.y-p.y)<1.5){const g=(1.25-d)*1.7*f,rx=-wz,rz=wx;inp.x+=(rx*c-rz*s)*g;inp.z+=(rx*s+rz*c)*g;if(d<(q.r||BODY)+.12)jam=true}}
      if(jam&&Math.hypot(p.vx,p.vz)<1.5){if((a.jam+=dt)>1){a.jam=0;a.soft=this.now+.7}}else a.jam=Math.max(0,a.jam-dt)}
    movePlayer(m,p,inp,dt,(w.speed||5.5)*.95,near);
  }
}
const wrap=a=>{a=(a+Math.PI)%(Math.PI*2);return a<0?a+Math.PI:a-Math.PI};
// голова — сфера, корпус и ноги — вертикальные цилиндры
export function hitBody(p,o,d,max,melee){
  const top=heightOf(p),k=melee?.35:0;let best=null;const put=(t,part)=>{if(t>=0&&t<=max&&(!best||t<best.t))best={t,part}};
  {const cx=p.x-o[0],cy=p.y+top-.17-o[1],cz=p.z-o[2],b=cx*d[0]+cy*d[1]+cz*d[2],q=cx*cx+cy*cy+cz*cz-b*b,r=.17+k;if(q<r*r)put(b-Math.sqrt(r*r-q),'head')}
  const cyl=(y0,y1,r,part)=>{
    const ox=o[0]-p.x,oz=o[2]-p.z,a=d[0]*d[0]+d[2]*d[2],b=ox*d[0]+oz*d[2],c=ox*ox+oz*oz-r*r,D=b*b-a*c;if(a<1e-9||D<0)return;
    const s=Math.sqrt(D),lo=(-b-s)/a,hi=(-b+s)/a,y=o[1]+d[1]*lo;if(lo>=0&&y>=y0&&y<=y1)return put(lo,part);
    if(d[1]){const t=((d[1]<0?y1:y0)-o[1])/d[1];if(t>=Math.max(lo,0)&&t<=hi)put(t,part)}};
  cyl(p.y+top*.42,p.y+top-.3,.3+k,'body');cyl(p.y,p.y+top*.42,.22+k,'legs');return best;
}
