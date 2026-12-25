// Боты сами играют матчи на всех картах без окна.
import assert from 'node:assert';import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';import {Room,hitBody} from './room.js';import {MAPS} from './shared/maps.js';import {WEAPONS,GEAR,recoilAt} from './shared/weapons.js';import {KNIVES,GLOVES,AGENTS,cleanLook} from './shared/items.js';
// у каждого предмета свой код: одинаковые коды подменяют один предмет другим; blade — штатный нож, он и оружие, и предмет
{const ids=[KNIVES,GLOVES,AGENTS,WEAPONS,GEAR].flatMap(o=>Object.keys(o));assert.deepEqual(ids.filter((v,i)=>v!=='blade'&&ids.indexOf(v)!==i),[],'повтор кода предмета');for(const a of Object.values(AGENTS))assert(GLOVES[a.glove],'нет перчаток '+a.glove);assert.deepEqual(cleanLook(['нет','ghost','__proto__','raven']),[0,'ghost','blade','field',{}])}
const body={x:0,y:0,z:-10,crouch:false};
assert.equal(hitBody(body,[0,1.63,0],[0,0,-1],50).part,'head');assert.equal(hitBody(body,[0,1.1,0],[0,0,-1],50).part,'body');assert.equal(hitBody(body,[0,.4,0],[0,0,-1],50).part,'legs');assert.equal(hitBody(body,[1,1.1,0],[0,0,-1],50),null);
assert(recoilAt(WEAPONS.granit,10)[0]>recoilAt(WEAPONS.granit,2)[0]);
// матчи ботов: каждая карта в своём потоке; node test.js [id…] — только эти карты
function play(map,minutes=75){
  const r=new Room({code:'T',map}),st={plant:{},kills:0,why:{},stuck:0,zone:{}},win=[0,0],m=MAPS[map];r.cast=q=>{if(q.t==='planted')st.plant[q.site]=(st.plant[q.site]||0)+1;if(q.t==='kill')st.kills++;if(q.t==='win'){win[q.team]++;st.why[q.why]=(st.why[q.why]||0)+1}};
  const t0=performance.now(),was=new Map();let ticks=0;for(;ticks<30*60*minutes;ticks++){r.tick(1/30);for(const p of r.players.values()){assert(Number.isFinite(p.x+p.y+p.z),'позиция');
    if(ticks%30===0&&p.alive){const i=Math.floor(p.z)*m.W+Math.floor(p.x);assert(m.t[i]!==1||p.y>=m.h[i]-.01,'игрок внутри стены');if(m.c[i]<99)assert(p.y+1.2<=m.c[i]+.01,'игрок в потолке');const w=was.get(p.id),go=p.ai?.path&&!p.ai.seen&&r.phase==='live'&&!r.fires.some(f=>[...f.cells.values()].some(c=>Math.hypot(c.x-p.x,c.z-p.z)<4));/* у огня бот ждёт нарочно */if(go&&w&&Math.hypot(w[0]-p.x,w[1]-p.z)<.15)w[2]++;else was.set(p.id,[p.x,p.z,0]);if(go&&w?.[2]===6){st.stuck++;const k=(p.x|0)+','+(p.z|0)+' '+(p.ai?.goal?.k||'');(st.at??={})[k]=(st.at[k]||0)+1}let l=null,d=99;for(const q of m.labels){const e=Math.hypot(q.x-p.x,q.z-p.z);if(e<d){d=e;l=q.name}}st.zone[l]=(st.zone[l]||0)+1}}}
  const sum=Object.values(st.zone).reduce((a,b)=>a+b,0);for(const k in st.zone)st.zone[k]=Math.round(st.zone[k]/sum*100);return{map,win,...st,ms:+((performance.now()-t0)/ticks).toFixed(3)};
}
if(!isMainThread){parentPort.postMessage(play(workerData));process.exit(0)}
const only=process.argv.slice(2);await Promise.all((only.length?only:Object.keys(MAPS)).map(id=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:id});w.on('error',no);w.on('message',q=>{
  console.log(q.map,'раунды атака/оборона',q.win.join('/'),'закладки',JSON.stringify(q.plant),'убийств',q.kills,'застреваний',q.stuck,q.stuck>9?JSON.stringify(q.at):'','мс/тик',q.ms,'\n  исходы',JSON.stringify(q.why),'\n  где находятся, %',JSON.stringify(q.zone));
  assert(q.win[0]+q.win[1]>8,'мало раундов');assert(q.kills>20);{const s=q.win[0]/(q.win[0]+q.win[1]);assert(s>.24&&s<.76,'стороны не равны')}assert(Object.keys(q.plant).length===2,'закладывают не на обоих узлах');assert(q.stuck<18,'боты застревают');ok()})})));
// игрок по сети: движение, стрельба, защита от телепорта
{const out=[],ws={readyState:1,send:s=>out.push(JSON.parse(s))},r=new Room({code:'N',map:'shipyard',mode:'range'}),p=r.join(ws,'Т',0);r.tick(1/30);
 const x=p.x;r.onMsg(p,{t:'mv',x:p.x+20,y:p.y,z:p.z,yaw:0,pitch:0});assert.equal(p.x,x);assert(out.some(m=>m.t==='fix'));
 const q=r.team(1)[0];Object.assign(q,{x:p.x+4,y:p.y,z:p.z,hist:[]});r.onMsg(p,{t:'buy',id:'granit'});assert.equal(p.held,'granit');
 for(let i=0;i<8&&q.alive;i++){r.onMsg(p,{t:"fire",o:[p.x,1.1+p.y,p.z],d:[[1,0,0]]});for(let k=0;k<4;k++)r.now+=1/30}
 assert(!q.alive);assert.equal(p.k,1);r.onMsg(p,{t:'buy',id:'constructor'});{p.money=5000;const m=p.money;p.ammo.granit=[30,90];r.onMsg(p,{t:'sell',id:'granit'});assert.equal(p.money,m+2700);assert.equal(p.primary,null);r.onMsg(p,{t:'sell',id:'granit'});assert.equal(p.money,m+2700);
  const t=r.team(1)[1];Object.assign(t,{x:p.x+4,y:p.y,z:p.z,hist:[],hp:100,helmet:true,alive:true});p.held='chizh';p.ammo.chizh=[14,56];r.now+=1;r.onMsg(p,{t:'fire',o:[p.x,1.62+p.y,p.z],d:[[1,0,0]]});assert(t.alive&&!t.helmet,'шлем спасает один раз');r.now+=1;t.hp=100;r.onMsg(p,{t:'fire',o:[p.x,1.62+p.y,p.z],d:[[1,0,0]]});assert(!t.alive,'в голову без шлема')}r.onMsg(p,{t:'fire',o:[NaN,0,0],d:[[1,0,0]]});}
// горючая смесь: жжёт врага и бросившего, не жжёт своих, гаснет от дыма и сама через 7 секунд
{const mk=()=>{const out=[],r=new Room({code:'F',map:'shipyard',mode:'range'}),p=r.join({readyState:1,send:s=>out.push(JSON.parse(s))},'Т',0);r.tick(1/30);const foe=r.team(1)[0],pal=r.team(0).find(q=>q!==p)||null;return{r,p,foe,pal,out}},
  put=(q,x,y,z)=>Object.assign(q,{x,y,z,vx:0,vy:0,vz:0}),run=(s,sec,each)=>{for(let i=0;i<sec*30;i++){each?.();s.r.now+=1/30;s.r.burn(1/30)}};
 {const s=mk(),{r,p,foe}=s,[x,y,z]=[p.x,p.y,p.z];Object.assign(foe,{hp:100,armor:0,alive:true});p.hp=100;put(foe,x,y,z);r.boom({k:'fire',by:p.id,x,y:y+.1,z});assert.equal(r.fires.length,1,'пламя появилось');assert(r.fires[0].cells.size>8,'пламя растеклось');run(s,1.5);assert(foe.hp<85&&foe.hp>20,'враг горит: '+foe.hp);assert(p.hp<100,'бросивший тоже горит');const h=foe.hp;put(foe,x+30,y,z);put(p,x+30,y,z);run(s,1);assert.equal(foe.hp,h,'вне пламени урона нет');run(s,6);assert.equal(r.fires.length,0,'пламя гаснет само')}
 {const s=mk(),{r,p,foe}=s,[x,y,z]=[p.x,p.y,p.z];foe.team=0;foe.hp=100;foe.alive=true;put(foe,x,y,z);r.boom({k:'fire',by:p.id,x,y:y+.1,z});run(s,1.5);assert.equal(foe.hp,100,'своих не жжёт')}
 {const s=mk(),{r,p}=s,[x,y,z]=[p.x,p.y,p.z];r.boom({k:'fire',by:p.id,x,y:y+.1,z});run(s,.5);const n=r.fires[0].cells.size;r.boom({k:'smoke',by:p.id,x,y:y+.1,z});assert(!r.fires[0]||r.fires[0].cells.size<n*.5,'дым гасит пламя');assert(s.out.some(m=>m.t==='douse'));const h=p.hp;run(s,1);assert.equal(p.hp,h,'в дыму не горит');r.fires=[];r.boom({k:'fire',by:p.id,x,y:y+.1,z});assert.equal(r.fires.length,0,'в дыму не загорается')}}
console.log('Все проверки пройдены');
