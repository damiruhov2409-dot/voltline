import * as T from 'three';
import {VERSION} from '/shared/news.js';
import {MAPS,siteAt} from '/shared/maps.js';import {WEAPONS,GEAR,NADES,recoilAt,spreadOf} from '/shared/weapons.js';
import {movePlayer,raycast,dirOf,floorAt,EYE,EYE_CR} from '/shared/physics.js';
import {buildWorld,setRenderer} from './world.js';import {preload} from './tex.js';import {useLight} from './light.js';import * as M from './models.js';import * as A from './audio.js';import * as FX from './fx.js';import * as PR from './profile.js';import * as UI from './ui.js';import * as RK from './ranked.js';import {Stage} from './stage.js';import {KNIVES,gloveFor} from '/shared/items.js';import {ProceduralKnifeAnimator,preload as preloadKnife} from './ProceduralKnifeAnimator.js';import {ViewmodelController} from './ViewmodelController.js';import {LEVEL} from './viewmats.js';import * as VM from './viewmodel.js';import * as CON from './console.js';import * as ST from './store.js';import {Post,level,TONE} from './post.js';import {Probe} from './probe.js';import {Recoil} from './recoil.js';import * as XH from './crosshair.js';import {Range,GUNS} from './range.js';import {FINISH,parseLook} from '/shared/skins.js';const skinName=l=>{const f=parseLook(l).fin;return f==='std'?', с наклейками':` · ${FINISH[f].name}`};
const {$,esc,fmt,TEAM}=UI,RAD=Math.PI/180,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const S={sens:1,zoom:1,fov:80,vol:.6,bob:1,q:2,...ST.get('volt')};
const sight=()=>{S.xh=XH.clean(S.xh||{len:S.cross,gap:S.gap,c:S.cc});if(!S.xhp||typeof S.xhp!=='object')S.xhp={};delete S.cross;delete S.gap;delete S.cc};sight();
let full0;if(window.volt){full0=S.full=window.volt.full?'1':'0';window.volt.onFull(v=>{full0=S.full=v?'1':'0';ST.put('volt',S);for(const b of document.querySelectorAll('[data-s=full]'))b.setAttribute('aria-pressed',b.dataset.v===S.full)});
  addEventListener('keydown',e=>{if(e.code!=='F11'&&!(e.altKey&&e.code==='Enter'))return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)window.volt.setFull(S.full!=='1')},true)}
VM.initVM(S,()=>{ST.put('volt',S)});const anim=new ProceduralKnifeAnimator(),vidOf=id=>id==='blade'?G.eye?G.eye.knife:PR.knife():id;
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.shadowMap.autoUpdate=false;ren.toneMapping=TONE;ren.autoClear=false;setRenderer(ren);const post=new Post(ren),probe=new Probe(ren);
const cam=new T.PerspectiveCamera(S.fov,1,.05,700);cam.rotation.order='YXZ';const vcam=new T.PerspectiveCamera(56,1,.01,10),vs=new T.Scene();
const vh=new T.HemisphereLight('#fff','#777',.8),vl=new T.DirectionalLight('#fff',3),vf=new T.PointLight('#ffb56a',0,3,1.4);const vb=new T.HemisphereLight('#000','#000',1),vb0=new T.Color(),LVk={a:1};const vr=new T.DirectionalLight('#dfe9f5',1);vr.position.set(-.9,1.3,-1.5);vs.add(vh,vl,vl.target,vf,vb,vr,vr.target);vl.target.position.set(0,-.12,-.42);vl.castShadow=true;vl.shadow.mapSize.set(1536,1536);Object.assign(vl.shadow.camera,{left:-.62,right:.62,top:.62,bottom:-.62,near:.1,far:3});vl.shadow.bias=-.0005;vl.shadow.normalBias=.0014;
const vflash=new T.Group();{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.translate(64,64);for(let i=0;i<9;i++){g.rotate(.698+Math.random()*.3);const l=26+Math.random()*36,r=g.createLinearGradient(0,0,l,0);r.addColorStop(0,'rgba(255,236,190,.95)');r.addColorStop(1,'rgba(255,130,30,0)');g.fillStyle=r;g.beginPath();g.moveTo(0,-7);g.lineTo(l,0);g.lineTo(0,7);g.fill()}const r=g.createRadialGradient(0,0,0,0,0,24);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=r;g.fillRect(-64,-64,128,128);const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false});for(const[x,y]of[[0,0],[0,Math.PI/2],[Math.PI/2,0]]){const p=new T.Mesh(new T.PlaneGeometry(.34,.34),m);p.rotation.set(x,y,0);vflash.add(p)}}vflash.visible=false;vs.add(vflash);
function size(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(Math.min(devicePixelRatio,level(S.q).pr));ren.setSize(w,h,false);post.size(S.q,ren.domElement.width,ren.domElement.height);{const s=scene?.userData.sun,n=level(S.q).sh;if(s&&s.shadow.mapSize.x!==n){s.shadow.mapSize.setScalar(n);s.shadow.map?.dispose();s.shadow.map=null;ren.shadowMap.needsUpdate=true}if(scene?.userData.litter)scene.userData.litter.visible=S.q>0}cam.aspect=vcam.aspect=w/h;cam.updateProjectionMatrix();vcam.updateProjectionMatrix()}addEventListener('resize',size);
// значок ножа в раскраске рисуется один раз и запоминается
const knifeIcon=(id,f)=>!f||f==='std'?ICON[id]:ICON[id+'|'+f]??=M.icons([id],f)[id];
let ICON={},scene=null,map=null,arms=null,stage=null,mini=null;
const G={on:false,id:0,me:{},ammo:{},roster:[],score:[0,0],pl:new Map(),snaps:[],off:null,ph:'',left:0,held:'chizh',prev:'blade',shots:0,lastShot:-9,next:0,relEnd:0,relStart:0,shake:0,blind:0,land:0,step:0,smooth:0,cook:0,scoped:false,mode:'match',lit:1,sw:[0,0]};
const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:true,crouch:false},K={};let fire=false,trig=false,alt=false;
// ---------- мир
const dyn={sold:new Map(),nade:new Map(),item:new Map(),bomb:null};
const free=s=>s&&s.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!o.userData.keep&&o.geometry.type!=='x')o.geometry.dispose?.();if(o.isLight&&o.shadow?.map)o.shadow.map.dispose()});
function load(id){
  for(const s of dyn.sold.values())scene.remove(s.o);const old=scene;old?.userData.lv?.free();scene=new T.Scene();map=MAPS[id];A.loadMap(map);const w=buildWorld(map,scene,{shadow:level(S.q).sh});if(old)free(old);
  dyn.sold.clear();dyn.nade.clear();dyn.item.clear();FX.reset(scene,map,cam);dyn.bomb=M.weapon('bomb');dyn.bomb.visible=false;scene.add(dyn.bomb);
  vs.environment=scene.environment;vs.environmentIntensity=.75;vh.color.set(map.pal.hemi[0]);vh.groundColor.set(map.pal.hemi[1]);vl.color.set(map.pal.sun).lerp(WH,.42);vh.groundColor.lerp(WH.clone().multiplyScalar(vh.groundColor.g),.55);ren.shadowMap.needsUpdate=true;mini=radar(map);Object.assign(post.grade,map.pal.grade);if(post.A)ren.setRenderTarget(post.A);ren.compile(scene,cam);ren.setRenderTarget(null);probe.clear();return w;
}
const RC={};
export function radar(m,s=10){
  if(RC[m.id])return RC[m.id];const c=document.createElement('canvas');c.width=m.W*s;c.height=m.H*s;const g=c.getContext('2d'),at=(x,z)=>x<0||z<0||x>=m.W||z>=m.H?1:m.t[z*m.W+x],h=(x,z)=>m.h[z*m.W+x];
  for(let z=0;z<m.H;z++)for(let x=0;x<m.W;x++){const t=at(x,z);if(t===1)continue;const k=Math.round(96+h(x,z)*15);g.fillStyle=t===2?(m.h[z*m.W+x]>0?`rgb(${k+34},${k+18},${k-14})`:'#8b7758'):`rgb(${k},${k+3},${k+9})`;g.fillRect(x*s,z*s,s+.6,s+.6);if(t===3){g.fillStyle='#0003';g.fillRect(x*s,z*s,s,2)}if(m.c[z*m.W+x]<99){g.fillStyle='#0006';g.fillRect(x*s,z*s,s,s)}}
  g.strokeStyle='#f1efea';g.lineWidth=2.4;g.beginPath();for(let z=0;z<m.H;z++)for(let x=0;x<m.W;x++){if(at(x,z)===1)continue;const X=x*s,Z=z*s;if(at(x-1,z)===1){g.moveTo(X,Z);g.lineTo(X,Z+s)}if(at(x+1,z)===1){g.moveTo(X+s,Z);g.lineTo(X+s,Z+s)}if(at(x,z-1)===1){g.moveTo(X,Z);g.lineTo(X+s,Z)}if(at(x,z+1)===1){g.moveTo(X,Z+s);g.lineTo(X+s,Z+s)}}g.stroke();
  for(const q of m.sites){g.fillStyle='#c4202f55';g.fillRect(q.x*s,q.z*s,q.w*s,q.d*s);g.strokeStyle='#ee5a60';g.setLineDash([12,8]);g.strokeRect(q.x*s,q.z*s,q.w*s,q.d*s);g.setLineDash([]);g.font=`900 ${s*6}px "Sofia Sans Condensed",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(q.n,(q.x+q.w/2)*s,(q.z+q.d/2+.4)*s)}
  return RC[m.id]=c;
}
// ---------- сеть
let ws,open=false,wait=[],pingAt=0;
// в программе страница своя, а сервер — внутренний или у друга
const APP=window.volt,HOME=APP?APP.host:location.host;let host=HOME,seen=false,why='';
function server(a){const m=/^\s*(?:(https?|wss?):\/\/)?([\w.-]+)(:\d{1,5})?\/?\s*$/i.exec(a||'');if(a&&!m){UI.err('Адрес выглядит так: 192.168.1.5:3000');return}
  host=a?(/^(https|wss)$/i.test(m[1]||'')?'wss://':'')+m[2]+(m[3]||(m[1]?'':':3000')):HOME;seen=open=false;ws.onclose=ws.onmessage=ws.onopen=null;ws.close();UI.status({ok:false,rooms:[],host:a?host:''});UI.err(a?`Подключаюсь к ${host}…`:'');connect()}
function connect(){const w=ws=new WebSocket(host.includes('://')?host:(location.protocol==='https:'?'wss://':'ws://')+host),late=setTimeout(()=>w.readyState===0&&w.close(),6000);ws.onopen=()=>{clearTimeout(late);open=seen=true;UI.err(why);why='';RK.hello();wait.splice(0).forEach(send);poll()};ws.onclose=()=>{clearTimeout(late);open=false;if(G.on)toMenu();RK.lost();if(host!==HOME){const h=host,was=seen;server('');UI.err(why=was?`Связь с ${h} пропала`:`Не удалось подключиться к ${h}. Проверьте адрес и что друг открыл игру для друзей`);return}UI.status({ok:false,rooms:[]});UI.err('Нет связи с сервером, подключаюсь снова…');setTimeout(connect,1500)};ws.onmessage=e=>{const m=JSON.parse(e.data);on[m.t]?.(m)}}
function send(m){if(open)ws.send(JSON.stringify(m));else if(['create','join','quick'].includes(m.t))wait=[m]}
const poll=()=>{if(open&&!G.on){pingAt=performance.now();send({t:'list'})}};setInterval(poll,2500);
const now=()=>performance.now()/1000,srvNow=()=>now()+(G.off??0),nameOf=id=>G.roster.find(p=>p.id===id),txt=(i,t)=>{const e=$(i);if(e.textContent!==t)e.textContent=t},note=(t,s=3)=>{txt('note',t);clearTimeout(note.h);note.h=setTimeout(()=>txt('note',''),s*1000)};
const on={
  list(m){if(m.v!==VERSION)UI.err(`У друга другая версия игры: ${m.v||'старая'}, у вас ${VERSION}`);UI.status({ok:true,rooms:m.rooms,on:m.on,ping:Math.max(1,Math.round(performance.now()-pingAt))})},
  err(m){UI.finding(null);UI.err(m.text);hideLoad()},find(m){UI.finding(m)},rk(m){RK.on(m)},bye(){if(G.on)toMenu()},
  joined(m){UI.finding(null);UI.err('');showLoad('Строю карту «'+MAPS[m.map].name+'»');setTimeout(()=>{Object.assign(G,{on:true,id:m.id,code:m.code,mode:m.mode,mapId:m.map});load(m.map);UI.closePage();$('menu').hidden=true;$('hud').hidden=false;$('feed').innerHTML=$('chat').innerHTML='';$('pcode').innerHTML=m.rank?'Рейтинговый матч. Если выйти, место держится 3 минуты':m.mode==='range'?'Тренировка: мишени не стреляют, деньги и патроны не кончаются':`Код комнаты <b>${m.code}</b>. По нему зайдут друзья.`;PR.startSession();m.mode==='range'?rng.start():rng.stop();lock();hideLoad();if(G.me.hp!=null)gear();if(G.mode==='match'&&G.me.alive===false)note('Раунд уже идёт. Вы появитесь в следующем, а пока смотрите за командой',7)},30);Object.assign(G,{snaps:[],off:null,me:{},id:m.id,mode:m.mode,roster:[]});G.pl.clear()},
  s(m){const o=m.now-now();G.off=G.off==null||Math.abs(o-G.off)>.5?o:Math.max(G.off-.0004,o);G.snaps.push(m);if(G.snaps.length>40)G.snaps.shift();G.ph=m.ph;G.left=m.left;G.act=m.act;G.canBuy=m.buy;G.b=m.b},
  spawn(m){leaveEye();Object.assign(P,{x:m.x,y:m.y,z:m.z,vx:0,vy:0,vz:0,yaw:m.yaw,pitch:0,ground:true,crouch:false});rec.clear();rig.clear();Object.assign(G,{shots:0,blind:0,smooth:0,relEnd:0,shake:0,fresh:true,wantBuy:G.mode==='match'})},
  me(m){const x=G.me?.px,w=G.me?.primary;G.me=m;if(m.ammo)G.ammo=m.ammo;if(G.on){gear();/* то же оружие, но с чужой раскраской */if(m.px!==x&&m.primary===w&&G.held===w&&w)hold(w,true)}if(!$('buy').hidden)UI.buyDraw()},
  bought(m){A.play('buy');if(WEAPONS[m.id])hold(m.id)},sold(){A.play('sell')},fix(m){Object.assign(P,{x:m.x,y:m.y,z:m.z,vx:0,vz:0})},
  roster(m){G.roster=m.pl;G.score=m.score;G.round=m.round;txt('sa',''+m.score[0]);txt('sd',''+m.score[1]);for(const t of[0,1])$(t?'sqd':'sqa').innerHTML=m.pl.filter(p=>p.t===t).map(p=>`<i class="${p.al?'':'x'}"></i>`).join('');if(!$('board').hidden)board()},
  round(m){$('banner').hidden=true;FX.clear();A.stop();if(G.mode==='match')note(`Раунд ${m.n}. Закупка: B, в ней F — свой набор`)},
  go(){A.play('go');showBuy(false);note(G.me.bomb?'Перегрузчик у вас: донесите до узла A или B':G.me.team?'Защищайте узлы A и B':'Вперёд, к узлам')},
  win(m){const w=m.team===G.me.team,b=$('banner');A.play(w?'win':'lose');b.hidden=false;b.className=w?'w':'l';b.firstChild.textContent=m.over?(w?'Матч выигран':'Матч проигран'):`Раунд за командой «${TEAM[m.team]}»`;let x=`${m.why}. Счёт ${m.score.join(' : ')}`;showBuy(false);
    if(G.mode==='match'){let up=PR.earn(w?60:25,w?20:8);if(m.over){const s=PR.session();PR.stat('m');if(w)PR.stat('w');up=PR.earn(w?300:120,w?150:50)||up;PR.me.last.unshift({map:G.mapId,score:m.score.join(' : '),k:s.k||0,d:s.d||0,w});PR.me.last.length=Math.min(8,PR.me.last.length);PR.note(`${w?'Победа':'Поражение'} на карте «${map.name}», ${m.score.join(' : ')}. Опыт +${s.xp}, кредиты +${s.cr}.`);x+=`. Опыт +${s.xp}, кредиты +${s.cr}`;PR.startSession();PR.save()}if(up){A.play('level');x+=`. Новый уровень ${up}`}}b.lastChild.textContent=x},
  planted(m){A.play('plant');note(`Перегрузчик установлен на узле ${m.site}`,4);if(G.act>0&&!G.me.team){PR.stat('plant');PR.earn(30,10)}},act(m){const p=G.pl.get(m.id);A.play('click',p&&m.id!==G.id?[p.x,p.y,p.z]:null)},
  note(m){if(m.team==null||m.team===G.me.team)note(m.text)},
  rel(m){const p=G.pl.get(m.id);if(m.id===G.id||m.id===G.eye?.id||!p||Math.hypot(p.x-P.x,p.z-P.z)>30)return;const w=p.w,c=M.reloadClip(w,false);if(c)for(const[t,n]of c.snd)if(!/cloth|grab|pouch/.test(n))setTimeout(()=>{const q=G.pl.get(m.id);if(G.on&&q?.alive&&q.w===w)A.fx(n,w,1,[q.x,q.y+1.1,q.z])},t*1e3)},
  shot(m){
    if(!G.on||!map)return;if(m.id===G.eye?.id){setTimeout(()=>{if(m.id===G.eye?.id)mateShot(m)},95);return}const w=WEAPONS[m.w],mine=m.id===G.id,s=dyn.sold.get(m.id);if(mine){if(m.e.some(e=>e[3]>=2)){if(w.cat==='melee')A.fx('flesh',vidOf(m.w));else{if(G.mode==='match')PR.stat('hit')}}if(w.cat!=='melee')rng.res(m.e)}else if(w.cat==='melee')A.fx('swing',nameOf(m.id)?.kn||'blade',1,m.o);else A.shot(m.w,m.o);if(s)s.shot=0;
    if(!mine&&w.cat!=='melee'){const a=V(...m.o),d=V(m.e[0][0],m.e[0][1],m.e[0][2]).sub(a).normalize();if(s?.o.visible)s.muzzle(a);for(const e of m.e)FX.tracer(a,e);FX.flash(a,24);FX.starburst(a,w.cat==='pistol'?.22:.36);FX.muzzle(a,d,w.cat==='shotgun'?2:1)}
    for(const e of m.e){if(mine&&e[3]<2)continue;FX.impact(e,m.o,e[3]);if(e[3]===1)A.impact(map,[e[0],e[1],e[2]],.35)}},
  head(m){const s=dyn.sold.get(m.q),me=m.q===G.id,p=me?V(P.x,P.y+1.62,P.z):s?.head;if(!p)return;A.play(m.helm?'head':'headb',me?null:[p.x,p.y,p.z]);if(!me){FX.head(p,m.helm);s?.hit(true)}},
  hit(m){if(rng.on){const p=V(m.x,m.y+.12,m.z).project(cam);rng.damage(m,[P.x,P.y+eye(),P.z],now(),p.z<1?[(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]:null)}A.play(m.kill?'kill':'hit');const k=$('mark');k.className=m.head||m.kill?'h':'';k.animate([{opacity:1,transform:'scale(1.35)'},{opacity:1,transform:'scale(1)',offset:.35},{opacity:0}],m.kill?460:230);
    if(m.head){A.play(m.kill?'headb':'head');$('hs').animate([{opacity:0,transform:'scale(1.7) rotate(-25deg)'},{opacity:1,transform:'scale(1) rotate(0)',offset:.22},{opacity:1,transform:'scale(.97)',offset:.6},{opacity:0,transform:'scale(.9)'}],{duration:m.kill?620:380,easing:'cubic-bezier(.2,.8,.2,1)'})}},
  ouch(m){A.play(m.hot?'sear':'ouch');if(m.hot){$('hurt').animate([{opacity:.4},{opacity:0}],360);return}$('hurt').animate([{opacity:Math.min(1,.35+m.v/60)},{opacity:0}],520);const a=Math.atan2(P.x-m.x,P.z-m.z);$('dirw').style.transform=`rotate(${-(a-P.yaw)}rad)`;$('dirw').animate([{opacity:.9},{opacity:0}],900);G.shake=Math.min(1,G.shake+.12+m.v/160)},
  kill(m){const a=nameOf(m.by),b=nameOf(m.q);if(!b)return;const wi=m.w==='blade'?a?.kn||'blade':m.w,d=document.createElement('div'),n=p=>`<span class="${p.t?'d':'a'}">${esc(p.n)}</span>`;if(m.by===G.id||m.q===G.id)d.className='me';d.innerHTML=(a&&a!==b?n(a):'')+(m.as&&nameOf(m.as)?'<span>+</span>'+n(nameOf(m.as)):'')+(ICON[wi]?`<img src="${m.w==='blade'?knifeIcon(wi,a?.gs?.knife):ICON[wi]}" alt="">`:'')+(m.head?UI.ICO.head:'')+n(b);$('feed').append(d);setTimeout(()=>d.remove(),6500);while($('feed').children.length>6)$('feed').firstChild.remove();
    const s=dyn.sold.get(m.q);if(s){s.die();s.deadAt=now()}if(m.q===G.id){showBuy(false);unscope();PR.session().d=(PR.session().d||0)+1;if(G.mode==='match'){PR.stat('d');PR.save()}}
    if(m.by===G.id&&m.q!==G.id&&a?.t!==b.t){const f=$('frag'),r=WEAPONS[m.w]?.reward||300;f.innerHTML=`${m.head?UI.ICO.head+'<span>В голову</span>':'<span>Убит</span>'}<span class="${b.t?'d':'a'}">${esc(b.n)}</span>${G.mode==='match'?`<em>+$ ${r}</em>`:''}`;f.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0',offset:.12},{opacity:1,offset:.8},{opacity:0}],1900);if(G.mode==='match'){const s=PR.session();s.k=(s.k||0)+1;PR.stat('k');if(m.head)PR.stat('hs');PR.earn(m.head?35:20,m.head?8:5)}}else if(m.as===G.id&&G.mode==='match'){PR.stat('a');PR.earn(10,2)}},
  boom(m){const p=[m.x,m.y+.2,m.z];if(!m.age)A.play(m.k,p);if(m.k==='smoke')FX.smoke([m.x,m.y,m.z],m.age||0);else if(m.k==='fire')FX.shatter(p);else{FX.blast(p,m.k);const R=m.k==='bomb'?70:14,r=Math.hypot(P.x-p[0],P.z-p[2]);if(r<R)G.shake=Math.min(1.6,G.shake+(m.k==='bomb'?1.8:.8)*(1-r/R));if(m.k==='bomb'&&r<40)$('white').animate([{opacity:.75*(1-r/40)},{opacity:0}],700)}},
  fire(m){FX.fire(m);A.loop('burn'+m.id,'burn',[m.c[0][0],m.c[0][1]+.4,m.c[0][2]],m.sec)},douse(m){if(m.id){if(!FX.douse(m))A.stop('burn'+m.id)}A.play('douse',[m.x,m.y+.3,m.z]);FX.steam([m.x,m.y,m.z])},
  blind(m){G.blind=Math.max(G.blind,now()+m.s);G.blindLen=m.s},
  chat(m){const d=document.createElement('div');d.innerHTML=m.sys?esc(m.text):`<b class="${m.team?'d':'a'}">${esc(m.name)}</b> ${esc(m.text)}`;$('chat').append(d);while($('chat').children.length>6)$('chat').firstChild.remove();setTimeout(()=>d.remove(),9000)},
};
// ---------- оружие в руках
const own=id=>id==='blade'||id===G.me.primary||id===G.me.secondary||NADES.includes(id)&&G.me[id]>0||id==='bomb'&&G.me.bomb;
function gear(){
  if(G.eye){if(!G.me.alive){hud();return}leaveEye()}
  const m=G.me,sk=PR.skin(m.team),k=m.team+'-'+sk+'-'+PR.glove()+(M.isAgent(sk)&&!M.agentReady(sk)?'?':'');if(k.endsWith('?'))M.needAgent(sk).then(r=>r&&G.on&&gear());if(!arms||arms.k!==k){arms=new M.Arms(m.team,sk,PR.glove());arms.k=k;rig.hold(arms.o);G.held=''}preloadKnife(PR.knife());A.loadKnife(PR.knife());
  if(G.fresh){G.fresh=false;G.held='';if(arms.r)arms.r.id=null;hold(PR.trialKnife()?'blade':m.primary||m.secondary,true)}else if(!own(G.held)){const d=(G.thr||0)-now();d>0?setTimeout(()=>{if(G.on&&G.me.alive&&!own(G.held))hold(G.me.primary||G.me.secondary)},d*1000):hold(m.primary||m.secondary)}hud();if(G.wantBuy&&m.alive){G.wantBuy=false;showBuy(true)}
}
// звуки ствола готовятся заранее, как только он в руках
function gunSnd(id){if(!WEAPONS[id]||WEAPONS[id].cat==='melee')return;const n=new Set(['dry','shell','clickw']);for(const c of[M.reloadClip(id,false),M.reloadClip(id,true),M.cycleClip(id),M.clip(M.GDRAW[id]),...[M.GINSP[id]||[]].flat().map(M.clip)])for(const e of c?.snd||[])n.add(e[1]);A.loadGun(id,n)}
function hold(id,force){if(!id||!arms||(id===G.held&&!force)||!own(id))return;if(G.held&&G.held!==id)G.prev=G.held;G.held=id;G.relEnd=0;G.cook=0;const v=vidOf(id),k=M.HOLD[v].k;G.next=Math.max(G.next,now()+(k==='melee'?.3:.45));G.shots=0;unscope();gunSnd(id);
  // смена предмета: прежний опускается, затем достаётся новый; стрелять можно в те же сроки, что и раньше
  const was=arms.r.id;if(was&&was!==v&&!force&&!(anim.name==='throw'&&anim.tr)){if(!G.hol)anim.holster();G.hol=v}else equip(v);send({t:'held',w:id});hud()}
// у подобранного оружия остаётся раскраска прежнего владельца
const paintIn=v=>G.eye?nameOf(G.eye.id)?.gs?.[KNIVES[v]?'knife':v]||'std':v===G.me.primary&&G.me.px||PR.paintOf(v);
function equip(v){G.hol=null;arms.hold(v,paintIn(v));const k=M.HOLD[v].k==='melee';rig.equip(v,M.viewOf(v,M.HOLD[v].k),k);anim.equip(v);if(k)rig.draw()}
// нажатие во время доставания или удара не пропадает: осмотр начнётся, как только рука освободится
function inspect(){if(arms&&!G.relEnd&&!G.scoped&&!G.cook&&!(G.act>0)&&M.HOLD[vidOf(G.held)]){G.wi=now()+2.4;tryInspect()}}
function tryInspect(){if(now()>G.wi||G.relEnd||G.scoped||G.cook||G.act>0||fire||alt){G.wi=0;return}if(G.hol||!anim.free)return;G.wi=0;anim.inspect();send({t:'insp'})}
const unscope=()=>{G.scoped=false;$('scope').hidden=true};
function reload(){const w=WEAPONS[G.held],a=G.ammo[G.held];if(!w||!a||G.relEnd||a[0]>=w.mag||a[1]<=0)return;if(G.hol)equip(G.hol);G.relStart=now();G.relEnd=now()+w.reload;G.relS=0;G.relE=a[0]===0;unscope();anim.stop();send({t:'reload'})}
const rig=new ViewmodelController(vs);anim.on=(n,g,late)=>rig.event(n,g,late);const rec=new Recoil(),rng=new Range(),ea=V(),eb=V();
// удар ножом: свист сразу, звон о стену — в момент касания
function strike(o,d,range,heavy){const v=vidOf(G.held);A.fx(heavy?'heavy':'swing',v);const h=raycast(map,...o,...d,range);if(h)setTimeout(()=>{A.fx('hit',v);rig.event('hit',heavy?1.3:1);FX.impact([o[0]+d[0]*h.t,o[1]+d[1]*h.t,o[2]+d[2]*h.t],o,1);G.shake=Math.min(1,G.shake+.12)},heavy?190:130)}
// вспышка у ствола и гильза: свой выстрел и выстрел товарища, чьими глазами смотрит павший
function muzzle(w,t,mz,right,d){
  FX.flash(mz,34);FX.muzzle(mz,d,w.recoil.kick);if(M.HOLD[G.held].e)FX.shell(V(.09,-.09,-.42).applyEuler(cam.rotation).add(cam.position),right);if(!G.scoped){vflash.visible=true;vflash.scale.setScalar((w.cat==='pistol'?.75:1)*(.75+Math.random()*.6));vflash.rotation.z=Math.random()*6;G.vf=t+.032;vf.intensity=5}G.shots++;
  if(!M.cycleClip(G.held)&&G.held!=='kulak'){const h=G.held;setTimeout(()=>A.fx('shell',h,.8),380+Math.random()*160)}
}
function shoot(t,heavy){
  const w=WEAPONS[G.held];if(!w||t<G.next||G.relEnd||!['live','post'].includes(G.ph))return;const a=G.ammo[G.held];if(G.hol)equip(G.hol);
  if(w.cat!=='melee'){if(!a||a[0]<=0){if(trig)A.fx('dry',G.held);G.next=t+.25;reload();return}a[0]--}
  const gap=60/w.rpm;G.next=Math.max(t-.02,G.next)+gap;if(!w.recoil||t-G.lastShot>.6)G.shots=Math.min(G.shots,1.5);
  const k=rec.fire(G.held,w,P.crouch?.82:1),sp=spreadOf(w,{speed:Math.hypot(P.vx,P.vz),ground:P.ground,crouch:P.crouch,scoped:G.scoped,shots:G.shots}),o=[P.x,P.y+eye(),P.z],ds=[];
  for(let i=0;i<(w.pellets||1);i++){const r=sp*Math.sqrt(Math.random()),q=Math.random()*6.283;ds.push(dirOf(P.yaw-(k[1]+r*Math.cos(q))*RAD,P.pitch+(k[0]+r*Math.sin(q))*RAD))}
  send({t:'fire',o,d:ds,at:srvNow()-.1});if(w.cat==='melee')strike(o,ds[0],w.range,heavy);else A.shot(G.held);G.sinceShot=0;G.cyS=0;if(G.mode==='match'&&w.cat!=='melee')PR.stat('sh');
  if(w.cat!=='melee'){
    rng.shot(G.held,w,ds,P.yaw,P.pitch,t);
    const right=V(1,0,0).applyQuaternion(cam.quaternion),mz=V(.11,-.1,-.75).applyEuler(cam.rotation).add(cam.position);
    for(const d of ds){const h=raycast(map,...o,...d,w.range),l=h?h.t:w.range,e=[o[0]+d[0]*l,o[1]+d[1]*l,o[2]+d[2]*l];FX.tracer(mz,e);if(h){FX.impact(e,o,1);if(ds.length<2||Math.random()<.4)A.impact(map,e,.18)}}
    muzzle(w,t,mz,right,V(...ds[0]));
  }else rig.attack(anim.attack(heavy)||0,heavy) // кадр чуть ведёт за взмахом, прицел при этом стоит на месте
  if(w.cat!=='melee'&&anim.name!=='slash')anim.stop();
  G.lastShot=t;if(w.scope)setTimeout(unscope,60);hud();
}
let eyeH=EYE;const eye=()=>P.crouch?EYE_CR:EYE;
// ---------- ввод
const locked=()=>document.pointerLockElement===$('c')||G.test,panel=()=>CON.isOpen()||!$('buy').hidden||!$('pause').hidden||!$('say').hidden;
function pause(){UI.settings($('sets'));$('pause').hidden=false}
function lock(){A.init();try{$('c').requestPointerLock()?.catch?.(()=>{})}catch{}}
$('c').onclick=()=>{if(G.on&&!panel())lock()};
document.addEventListener('pointerlockerror',()=>{if(G.on&&!panel())note('Щёлкните по экрану, чтобы продолжить',5)});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&G.on&&$('buy').hidden&&$('say').hidden&&!CON.isOpen()&&!G.test)pause();if(document.pointerLockElement){$('pause').hidden=true;if($('note').textContent.startsWith('Щёлкните'))note('')}fire=alt=false});
addEventListener('mousemove',e=>{if(!G.on&&stage){stage.mx=e.clientX/innerWidth*2-1;stage.my=e.clientY/innerHeight*2-1}if(!locked()||panel()||G.eye)return;const s=.0021*S.sens*(G.scoped?.3*S.zoom:1),dx=Math.max(-300,Math.min(300,e.movementX))*s,dy=e.movementY*s;P.yaw-=dx;const p0=P.pitch;P.pitch=Math.max(-1.54,Math.min(1.54,P.pitch-dy));rec.mouse((P.pitch-p0)/RAD,dx/RAD);G.sw[0]+=dx;G.sw[1]+=dy});
// вращение агента в меню: тянуть можно за любое свободное место
let dragX=null;$('menu').addEventListener('pointerdown',e=>{if(stage&&UI.pageName()==='agents'&&(e.target===$('menu')||e.target===$('bar')))dragX=e.clientX});addEventListener('pointermove',e=>{if(dragX!=null){stage.drag(e.clientX-dragX);dragX=e.clientX}});addEventListener('pointerup',()=>dragX=null);$('menu').addEventListener('wheel',e=>{if(stage&&UI.pageName()==='agents'&&e.target===$('menu'))stage.wheel(e.deltaY)},{passive:true});
addEventListener('mousedown',e=>{if(!locked()||panel()||!G.on)return;if(!G.me.alive){G.specGo=e.button===2?-1:1;return}if(e.button===0)fire=trig=true;if(e.button===2){alt=true;const w=WEAPONS[G.held];if(w?.scope&&!G.relEnd&&now()-G.lastShot>.25){G.scoped=!G.scoped;$('scope').hidden=!G.scoped;A.fx('clickw',G.held)}}});
addEventListener('mouseup',e=>{if(e.button===0)fire=false;if(e.button===2)alt=false});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(!locked()||panel())return;const l=loadout();hold(l[(l.indexOf(G.held)+(e.deltaY>0?1:l.length-1))%l.length])},{passive:true});
const loadout=()=>[G.me.primary,G.me.secondary,'blade',...NADES.filter(n=>G.me[n]>0),G.me.bomb&&'bomb'].filter(Boolean);
addEventListener('keydown',e=>{
  if(!G.on)return;const c=e.code;if(c==='Escape'&&!panel()){e.preventDefault();document.exitPointerLock?.();pause();return}/* в своём окне Esc некому обработать, кроме игры */if(!$('say').hidden){if(c==='Enter'){const v=$('say').value.trim();if(v)send({t:'chat',text:v});$('say').value='';$('say').hidden=true;lock()}if(c==='Escape')$('say').hidden=true;return}
  if(['Tab','Space','F1'].includes(c)||e.ctrlKey)e.preventDefault();if(e.repeat)return;K[c]=true;
  if(c==='Tab'){$('board').hidden=false;board()}
  if(!$('buy').hidden){if(c==='KeyB'||c==='Escape'&&!UI.buyBack())showBuy(false);else if(UI.buyKey(c))return;return}
  if(c==='KeyB')showBuy(true);
  if(c==='Enter'){$('say').hidden=false;document.exitPointerLock?.();setTimeout(()=>$('say').focus())}
  if(!G.me.alive||panel())return;if(c==='KeyR')reload();if(c==='KeyF')inspect();if(c==='KeyQ')hold(G.prev);if(c==='KeyG'&&G.held!=='blade')send({t:'drop'});if(c==='KeyE'&&G.near)send({t:'pick'});
  if(rng.on){if(c==='KeyT'){rng.k={mix:'still',still:'move',move:'mix'}[rng.k];rng.show();send({t:'range',k:rng.k});A.play('ui')}if(c==='KeyX'){rng.reset();A.play('ui')}if((c==='BracketLeft'||c==='BracketRight')&&!G.act){const i=GUNS.indexOf(G.held),d=c==='BracketLeft'?-1:1,id=GUNS[i<0?0:(i+d+GUNS.length)%GUNS.length];own(id)?hold(id):send({t:'buy',id})}}
  if(c==='Digit1')hold(G.me.primary);if(c==='Digit2')hold(G.me.secondary);if(c==='Digit3')hold('blade');if(c==='Digit4'){const l=NADES.filter(n=>G.me[n]>0);if(l.length)hold(l[(l.indexOf(G.held)+1)%l.length])}if(c==='Digit5'||c==='Digit6')hold('bomb');
});
addEventListener('keyup',e=>{K[e.code]=false;if(e.code==='Tab')$('board').hidden=true});addEventListener('blur',()=>{for(const k in K)K[k]=false;fire=alt=false});
// ---------- интерфейс
function hud(){
  const m=G.me;if(m.hp==null)return;txt('hp',''+m.hp);$('hpb').style.transform=`scaleX(${m.hp/100})`;$('vit').className=m.hp<=30?'low':'';txt('ar',''+m.armor);const ic=m.helmet?'helmet':'armor';if($('ari').dataset.k!==ic){$('ari').dataset.k=ic;$('ari').innerHTML=UI.ICO[ic]}$('arw').style.opacity=m.armor||m.helmet?1:.4;$('arb').style.transform=`scaleX(${m.armor/100})`;txt('cash',G.mode==='range'?'':'$ '+fmt(m.money));
  const w=WEAPONS[G.held],a=G.ammo[G.held];txt('mag',a&&w?.mag?''+a[0]:NADES.includes(G.held)?''+m[G.held]:'');txt('res',a&&w?.mag?''+a[1]:'');$('ammo').className=a&&w?.mag&&a[0]<=w.mag*.25?'low':'';txt('gname',G.held==='blade'?KNIVES[PR.knife()].name:w?.name||GEAR[G.held]?.name||(G.held==='bomb'?'Перегрузчик':''));
  const h=loadout().map(id=>`<div class="${id===G.held?'on':''}"><img src="${(id==='blade'?knifeIcon(vidOf(id),PR.finish(vidOf(id))):ICON[id])||''}" alt="">${id===m.primary?1:id===m.secondary?2:id==='blade'?3:id==='bomb'?5:4}</div>`).join('');if($('slots').h!==h){$('slots').h=h;$('slots').innerHTML=h}
}
function showBuy(v){if(v&&(!G.me.alive||G.canBuy===false&&G.ph!=='buy')){note('Закупка только на своей базе в начале раунда');return}if($('buy').hidden===!v)return;$('buy').hidden=!v;if(v){UI.buyOpen();if(!G.test)document.exitPointerLock?.()}else if(G.on)lock()}
function board(){$('board').innerHTML=[0,1].map(t=>`<table class="${t?'d':'a'}"><tr><th>${TEAM[t]}, ${G.score[t]}</th><th>Убил</th><th>Помог</th><th>Погиб</th><th>Деньги</th></tr>${G.roster.filter(p=>p.t===t).sort((a,b)=>b.k-a.k).map(p=>`<tr class="${p.al?'':'x'} ${p.id===G.id?'me':''}"><td>${esc(p.n)}${p.b?' <span class="mut">бот</span>':''}</td><td>${p.k}</td><td>${p.a}</td><td>${p.d}</td><td>${t===G.me.team?'$ '+fmt(p.m):''}</td></tr>`).join('')}</table>`).join('')+`<span class="mut">Комната ${G.code}, карта «${map.name}»</span>`}
// другая открытая копия игры изменила настройки
ST.onSync('volt',o=>{Object.assign(S,o);sight();VM.initVM(S,()=>ST.put('volt',S));A.setVol(S.vol);size();UI.vmChanged()});
function apply(){ST.put('volt',S);if(APP&&S.full!==full0)APP.setFull((full0=S.full)==='1');A.setVol(S.vol);size();ren.shadowMap.needsUpdate=true}
$('resume').onclick=()=>{$('pause').hidden=true;lock()};$('quit').onclick=()=>{send({t:'quit'});toMenu()};
function toMenu(){leaveEye();mates.clear();G.on=false;A.stop();PR.tryOn(null);PR.save();CON.toggle(false);for(const i of['hud','pause','buy','board'])$(i).hidden=true;$('menu').hidden=false;document.exitPointerLock?.();$('white').style.opacity=$('fog').style.opacity=0;ren.shadowMap.needsUpdate=true;poll();RK.refresh()}
const showLoad=t=>{$('loadt').textContent=t;$('load').hidden=false;$('load').style.opacity=1},hideLoad=()=>{$('load').style.opacity=0;setTimeout(()=>{if($('load').style.opacity==='0')$('load').hidden=true},620)};
// ---------- кадр
let last=now(),acc=0,mvT=0,fn=0;const lerpA=(a,b,k)=>{let d=(b-a)%6.28318;if(d>Math.PI)d-=6.28318;if(d<-Math.PI)d+=6.28318;return a+d*k};
function interp(dt){
  const t=srvNow()-.1,s=G.snaps;if(!s.length)return;let i=s.length-1;while(i>0&&s[i].now>t)i--;const a=s[i],b=s[i+1]||a,k=b===a?0:Math.max(0,Math.min(1,(t-a.now)/(b.now-a.now))),ids=new Set();
  for(const q of b.pl){
    const [id,x,y,z,yaw,pit,f,w,team]=q,p0=a.pl.find(r=>r[0]===id)||q,far=Math.hypot(x-p0[1],z-p0[3])>3,k2=far?1:k,L=(u,v)=>u+(v-u)*k2,o={id,x:L(p0[1],x),y:L(p0[2],y),z:L(p0[3],z),yaw:lerpA(p0[4],yaw,k2),pitch:L(p0[5],pit),alive:!!(f&1),crouch:!!(f&2),act:f&4,reload:!!(f&8),insp:!!(f&16),scope:!!(f&32),w,team,vx:0,vz:0};
    const pr=G.pl.get(id);if(pr&&dt>0){const e=Math.min(1,dt*14),c=v=>Math.max(-7,Math.min(7,v));o.vx=pr.vx+(c((o.x-pr.x)/dt)-pr.vx)*e;o.vz=pr.vz+(c((o.z-pr.z)/dt)-pr.vz)*e}G.pl.set(id,o);ids.add(id);if(id===G.id)continue;
    const ro=nameOf(id),wv=ro?.v||0,rd=!M.isAgent(wv)||M.agentReady(wv)||(M.needAgent(wv),false),va=(rd?wv:0)+'/'+(ro?.gl||'field');o.knife=ro?.kn||'blade';o.paint=ro?.gs?.[o.w==='blade'?'knife':o.w];let g=dyn.sold.get(id);if(!g||g.team!==team||ro&&g.va!==va){if(g)scene.remove(g.o);g=new M.Soldier(team,rd?wv:0,gloveFor(rd?wv:0,ro?.gl));g.team=team;g.va=va;g.st=0;g.o.visible=false;scene.add(g.o);dyn.sold.set(id,g)}
    if(g.r.cast){const d=Math.hypot(o.x-P.x,o.z-P.z)/(G.scoped?4:1);const l=g.r.far||0;g.r.lod(d>(l===2?21:24)?2:d>(l?6:7.5)?1:0)}if((f&16)&&!g.si)g.inspect();g.si=f&16;
    if(o.alive){if(g.dead){if(now()-g.deadAt<.45){g.update(dt,o);continue}g.revive()}{const dx=o.x-cam.position.x,dz=o.z-cam.position.z,d=Math.hypot(dx,dz);cam.getWorldDirection(eb);g.o.visible=id!==G.eye?.id&&(!G.me.alive||d>.5)&&(d<5||dx*eb.x+dz*eb.z>-3)}o.ground=o.y-floorAt(map,o.x,o.z,.3)<.12;g.update(dt,o);const sp=Math.hypot(o.vx,o.vz);if(sp>3.6&&!o.crouch&&o.ground){g.st+=sp*dt;if(g.st>2.2){g.st=0;if(Math.hypot(o.x-P.x,o.z-P.z)<28)A.step(map,o)}}}
    else if(g.dead){if(now()-g.deadAt>9)g.o.visible=false;else g.update(dt,{x:g.o.position.x,y:floorAt(map,g.o.position.x,g.o.position.z,.05),z:g.o.position.z})}else g.o.visible=false;
  }
  for(const[id,g]of dyn.sold)if(!ids.has(id)){scene.remove(g.o);dyn.sold.delete(id);G.pl.delete(id)}
  const syn=(mp,list,mk)=>{const h=new Set();for(const n of list){h.add(n[0]);let o=mp.get(n[0]);if(!o){o=mk(n);scene.add(o);mp.set(n[0],o);o.position.set(n[2],n[3],n[4])}o.position.lerp(V(n[2],n[3],n[4]),Math.min(1,dt*22))}for(const[i,o]of mp)if(!h.has(i)){scene.remove(o);mp.delete(i)}};
  const n=s.at(-1);syn(dyn.nade,n.g,q=>{const o=M.weapon(q[1]);o.userData.k=q[1];if(o.userData.flame)o.userData.flame.visible=true;return o});syn(dyn.item,n.it,q=>{const o=M.weapon(q[1],q[5]||'std',true);o.children[0].position.y+=.0;o.rotation.set(0,q[0],Math.PI/2,'YXZ');return o});for(const o of dyn.nade.values()){o.rotation.x+=dt*9;o.rotation.z+=dt*4;if(o.userData.k==='fire')FX.wick(o.localToWorld(V(0,.12,0)),dt)}for(const[,o]of dyn.item)o.children[0].position.x=.03;
  const bm=n.b,B=dyn.bomb;B.visible=!!bm&&['down','set','safe'].includes(bm.s);if(B.visible){B.position.set(bm.x,bm.y,bm.z);if(bm.s==='set'){G.beep=(G.beep||0)-dt;G.led=(G.led||0)-dt;if(G.beep<=0){G.beep=Math.max(.11,n.left/38);G.led=.09;A.play('beep',[bm.x,bm.y,bm.z]);FX.flash(V(bm.x,bm.y+.5,bm.z),7,'#ff3a24',7)}const l=Math.max(0,bm.at-t);M.screen(B,l<10?l.toFixed(1):String(Math.ceil(l)),G.led>0)}else M.screen(B,bm.s==='safe'?'СТОП':'----',false)}
}
function frame(){requestAnimationFrame(frame);loop()}
function loop(){
  const t=now(),dt=Math.min(.05,t-last);last=t;if(document.hidden&&!G.test)return;fn++;
  if(G.on&&map){play(t,dt);FX.update(dt);if(fn%level(S.q).every===0)ren.shadowMap.needsUpdate=true;reflect();post.sun=scene.userData.sun;post.ray=map.pal.ray??.028;post.render(()=>{useLight(scene.userData.lv);ren.render(scene,cam);useLight(null)},cam,(G.me.alive||G.eye)&&!G.scoped&&arms?()=>{vl.castShadow=S.q>0;ren.shadowMap.needsUpdate=S.q>0;ren.render(vs,vcam)}:null,vcam,t)}
  else if(stage){if(fn%2)ren.shadowMap.needsUpdate=true;stage.render(ren,dt,innerWidth/innerHeight,document.body.classList.contains('paged'),post)}trig=false;
}
// отражения вокруг игрока; бойцы и подвижные предметы в них не попадают
const WH=new T.Color('#fff'),pv=V(),eq=new T.Quaternion(),worldTo=c=>{useLight(scene.userData.lv);ren.render(scene,c);useLight(null)};
function reflect(){
  const L=level(S.q);if(!L.probe||!arms){if(vs.environment!==scene.environment)vs.environment=scene.environment;return}
  pv.set(P.x,P.y+EYE-.12,P.z);const hid=[];for(const g of dyn.sold.values())if(g.o.visible){g.o.visible=false;hid.push(g.o)}
  if(probe.at.x>1e8)probe.full(scene,pv,worldTo);else probe.step(scene,pv,worldTo,L.probe>1?1.4:2.6);for(const o of hid)o.visible=true;vs.environmentRotation.setFromQuaternion(eq.copy(cam.quaternion).conjugate());vs.environment=probe.texture;
}
function play(t,dt){
  const m=G.me,w=WEAPONS[G.held],act=locked()&&!panel();
  if(G.relEnd){const c=M.reloadClip(G.held,G.relE),u=t-G.relStart;while(c&&G.relS<c.snd.length&&u>=c.snd[G.relS][0])A.fx(c.snd[G.relS++][1],G.held);if(t>=G.relEnd){const a=G.ammo[G.held];G.relEnd=0;if(a&&w&&!G.eye){const n=Math.min(w.mag-a[0],a[1]);a[0]+=n;if(G.mode!=='range')a[1]-=n}hud()}}
  if(m.alive){
    const frozen=G.ph==='buy',inp=act&&!frozen?{x:(K.KeyD?1:0)-(K.KeyA?1:0),z:(K.KeyS?1:0)-(K.KeyW?1:0),jump:K.Space,crouch:K.ControlLeft||K.KeyC,walk:K.ShiftLeft}:{crouch:act&&(K.ControlLeft||K.KeyC)};
    if(G.act>0)inp.x=inp.z=0;acc=Math.min(acc+dt,.1);const mx=(w?.speed||5.6)*(G.scoped?.5:1),y0=P.y,near=frozen?null:[...G.pl.values()].filter(o=>o.alive&&o.id!==G.id&&Math.abs(o.x-P.x)<2.5&&Math.abs(o.z-P.z)<2.5);while(acc>=1/120){movePlayer(map,P,inp,1/120,mx,near);acc-=1/120;if(P.land>3){G.land=Math.min(.18,P.land*.016);rig.land(P.land);A.step(map,P,true,'land')}}
    if(P.ground&&Math.abs(P.y-y0)>.05&&Math.abs(P.y-y0)<.7)G.smooth+=y0-P.y;G.smooth*=Math.exp(-dt*14);
    const sp=Math.hypot(P.vx,P.vz);if(P.ground){G.step+=sp*dt;if(G.step>2.2){G.step=0;if(sp>3.4&&!P.crouch&&!K.ShiftLeft)A.step(map,P,true)}}
    if(act){
      if(NADES.includes(G.held)){if(t<(G.thr||0));else if(fire||alt){if(!G.cook){G.cook=t;anim.play(VM.PIN,'pin')}G.under=alt&&!fire}else if(G.cook){G.cook=0;if(t>=G.next&&!frozen){send({t:'mv',x:P.x,y:P.y,z:P.z,yaw:P.yaw,pitch:P.pitch,cr:P.crouch});send({t:'nade',k:G.held,pow:G.under?.45:1});A.play('knife');anim.play(VM.THROW,'throw');G.thr=t+.5;G.next=t+.6;const k=G.held;setTimeout(()=>{if(G.on&&G.held===k&&own(k))hold(k,true)},520)}}}
      else if(w&&(w.auto?fire:trig))shoot(t);else if(w?.cat==='melee'&&alt)shoot(t,true);
    }
    const use=act&&(K.KeyE||G.held==='bomb'&&fire);
    if((mvT+=dt)>=1/40){mvT=0;send({t:'mv',x:+P.x.toFixed(3),y:+P.y.toFixed(3),z:+P.z.toFixed(3),yaw:+P.yaw.toFixed(4),pitch:+P.pitch.toFixed(4),cr:P.crouch,sp:+sp.toFixed(1),use,sc:G.scoped})}
    // разброс очереди спадает сам; отдачу камеры, оружия и рук считает recoil.js
    if(w?.recoil&&t-G.lastShot>60/w.rpm*1.25)G.shots=Math.max(0,G.shots-dt*w.recoil.recover);const fix=rec.step(dt);P.pitch=Math.max(-1.54,Math.min(1.54,P.pitch+fix[0]*RAD));P.yaw-=fix[1]*RAD;
    G.shake*=Math.exp(-dt*7);const j=G.shake*G.shake*2.2,s1=Math.sin(t*61)*j,s2=Math.sin(t*47+1)*j;eyeH+=(eye()-eyeH)*Math.min(1,dt*14);G.land*=Math.exp(-dt*9);
    cam.position.set(P.x,P.y+eyeH+G.smooth-G.land,P.z);cam.rotation.set(P.pitch+(rec.up+s1)*RAD+rig.pitch,P.yaw-(rec.side+s2)*RAD,(s1*.7+rec.roll)*RAD+rig.roll);view(t,dt,sp,w);txt('spec','');
  }else{
    const l=[...G.pl.values()].filter(p=>p.alive&&p.team===m.team&&p.id!==G.id),n=l.length;let i=l.findIndex(p=>p.id===G.eye?.id);i=G.specGo&&n?(i+G.specGo+n)%n:Math.max(0,i);G.specGo=0;if(n)through(t,dt,l[i]);else leaveEye()
  }
  interp(dt);const f=G.scoped?20:S.fov;if(Math.abs(cam.fov-f)>.1){cam.fov+=(f-cam.fov)*Math.min(1,dt*18);cam.updateProjectionMatrix()}
  A.listen(cam.position.x,cam.position.y,cam.position.z,P.yaw);const bl=G.blind-t;$('white').style.opacity=bl>0?Math.min(1,bl/Math.min(1.4,G.blindLen||1)):0;
  const sm=FX.inSmoke(cam.position),fg=$('fog').style;if(fg.opacity!==String(sm)){fg.opacity=sm;fg.background=map.pal.fog}overlay(w);
}
// ---------- глазами товарища: те же руки, анимации и отдача, что у своего бойца, только состояние берётся из снимков сервера
const mates=new Map();let own0=null;
function leaveEye(){
  if(!G.eye)return;G.eye=null;$('hud').classList.remove('watch');unscope();rec.clear();rig.clear();anim.stop();Object.assign(G,{relEnd:0,hol:null,held:'',shots:0,smooth:0,sw:[0,0]});txt('spec','');
  if(arms!==own0){arms=own0;rig.hold(arms?.o)}if(arms)arms.r.id=null}
function through(t,dt,p){
  const ro=nameOf(p.id),v=ro&&(!M.isAgent(ro.v)||M.agentReady(ro.v))?ro.v||0:0,key=p.team+'-'+v+'-'+(ro?.gl||'field');let e=G.eye;
  if(!e||e.id!==p.id||e.key!==key){
    if(!e){own0=arms;$('hud').classList.add('watch')}let a=mates.get(key);if(!a){if(mates.size>5)mates.delete(mates.keys().next().value);mates.set(key,a=new M.Arms(p.team,v,ro?.gl))}
    if(arms!==a){arms=a;rig.hold(a.o)}rec.clear();rig.clear();unscope();const kn=ro?.kn||'blade';preloadKnife(kn);A.loadKnife(kn);
    e=G.eye={id:p.id,key,knife:kn,bot:!!ro?.b,yaw:p.yaw,pitch:p.pitch,rel:false,insp:p.insp,act:0,fall:0};Object.assign(G,{held:p.w,relEnd:0,shots:0,sinceShot:9,hol:null,land:0,smooth:0,cook:0,wi:0,sw:[0,0]});
    P.y=p.y;eyeH=p.crouch?EYE_CR:EYE;a.r.id=null;gunSnd(p.w);equip(vidOf(p.w));anim.stop();txt('spec',`Глазами бойца: ${ro?.n||''}. ЛКМ — следующий`)}
  if(p.w!==G.held){const was=arms.r.id,n=(G.held=p.w,vidOf(p.w));G.relEnd=0;G.shots=0;gunSnd(p.w);if(was&&was!==n){if(!G.hol)anim.holster();G.hol=n}else equip(n)}
  const w=WEAPONS[G.held];
  if(p.reload&&!e.rel&&w?.reload){if(G.hol)equip(G.hol);anim.stop();Object.assign(G,{relStart:t,relEnd:t+w.reload,relS:0,relE:false})}else if(!p.reload&&e.rel)G.relEnd=0;e.rel=p.reload;
  if(p.insp&&!e.insp&&!G.hol&&!G.relEnd&&anim.free&&M.HOLD[vidOf(G.held)])anim.inspect();e.insp=p.insp;e.act=p.act?e.act+dt/3.2:0;
  const sc=p.scope&&!!w?.scope&&!G.relEnd;if(sc!==G.scoped){G.scoped=sc;$('scope').hidden=!sc}
  const dy=P.y-p.y;if(p.ground===false)e.fall=Math.min(14,Math.max(e.fall*Math.exp(-dt*2),dy/Math.max(dt,.004)));else if(e.fall){if(e.fall>2.5)rig.land(e.fall);e.fall=0}if(p.ground&&Math.abs(dy)>.02&&Math.abs(dy)<.7)G.smooth+=dy;G.smooth*=Math.exp(-dt*14);G.land*=Math.exp(-dt*9);
  let da=(p.yaw-e.yaw)%6.28318;if(da>Math.PI)da-=6.28318;if(da<-Math.PI)da+=6.28318;G.sw[0]-=da;G.sw[1]-=p.pitch-e.pitch;e.yaw=p.yaw;e.pitch=p.pitch;
  const sp=Math.hypot(p.vx,p.vz);if(p.ground)G.step+=sp*dt;Object.assign(P,{x:p.x,y:p.y,z:p.z,vx:p.vx,vz:p.vz,yaw:p.yaw,pitch:p.pitch,crouch:p.crouch,ground:p.ground!==false});
  if(w?.recoil&&t-G.lastShot>60/w.rpm*1.25)G.shots=Math.max(0,G.shots-dt*w.recoil.recover);rec.step(dt);eyeH+=((p.crouch?EYE_CR:EYE)-eyeH)*Math.min(1,dt*14);
  // бот наводит ствол уже с поправкой на отдачу, поэтому его камере достаются только толчки
  const up=e.bot?rec.pu.x:rec.up,side=e.bot?rec.ps.x:rec.side;cam.position.set(p.x,p.y+eyeH+G.smooth,p.z);cam.rotation.set(p.pitch+up*RAD+rig.pitch,p.yaw-side*RAD,rec.roll*RAD+rig.roll);view(t,dt,sp,w)}
// выстрел приходит раньше снимка, в котором товарищ уже навёлся, поэтому показывается с той же задержкой
function mateShot(m){
  const w=WEAPONS[m.w],t=now();if(!w||m.w!==G.held)return;if(G.hol)equip(G.hol);
  if(w.cat==='melee'){A.fx('swing',vidOf('blade'));rig.attack(anim.attack(false)||0,false);for(const e of m.e)if(e[3])FX.impact(e,m.o,e[3]);G.lastShot=t;return}
  if(!w.recoil||t-G.lastShot>.6)G.shots=0;rec.fire(m.w,w,P.crouch?.82:1);A.shot(m.w);G.sinceShot=0;G.cyS=0;if(anim.name!=='slash')anim.stop();
  const right=V(1,0,0).applyQuaternion(cam.quaternion),mz=V(.11,-.1,-.75).applyEuler(cam.rotation).add(cam.position);
  for(const e of m.e){FX.tracer(mz,e);FX.impact(e,m.o,e[3]);if(e[3]===1)A.impact(map,[e[0],e[1],e[2]],.18)}muzzle(w,t,mz,right,V(...m.e[0]).sub(V(...m.o)).normalize());G.lastShot=t}
const MV={step:0,speed:0,side:0,fwd:0,vy:0,ground:true,crouch:false,bob:1};
function view(t,dt,sp,w){
  if(t>(G.vf||0)){vflash.visible=false}vf.intensity*=Math.exp(-dt*40);
  G.sinceShot=(G.sinceShot??9)+dt;
  const v=(G.hol&&(anim.name!=='holster'||!anim.tr||anim.t+dt>=anim.tr.d)&&equip(G.hol),G.hol?arms.r.id:vidOf(G.held)),h=M.HOLD[v]||M.HOLD.chizh,k=h.k,W=arms.r.w,u=W.userData,op={},d={px:0,py:0,pz:0,rx:0,ry:0,rz:0};
  if(G.wi)tryInspect();{const c=Math.cos(P.yaw),n=Math.sin(P.yaw),q=MV;q.step=G.step%2.2;q.speed=sp;q.side=P.vx*c-P.vz*n;q.fwd=-P.vx*n-P.vz*c;q.vy=P.vy||0;q.ground=P.ground;q.crouch=P.crouch;q.bob=S.bob;rig.look(G.sw[0],G.sw[1]);G.sw[0]=G.sw[1]=0;rig.update(dt,q);anim.env(rig.sx,rig.sy,rig.bc,rig.bs,rig.ld)}const o=anim.step(dt,A.fx);W.visible=!(anim.name==='throw'&&anim.tr&&anim.t>.12);
  // перезарядка и работа затвора после выстрела — такие же дорожки, как осмотр: они ведут оружие, детали и обе руки
  let o2=o;if(G.relEnd)o2=M.reloadAt(G.held,t-G.relStart,G.relE);else if(w?.recoil&&!G.hol&&!o){o2=M.shotState(W,G.sinceShot,G.ammo[G.held]?.[0]===0);const c=M.cycleClip(v);if(c){while(G.cyS<c.snd.length&&G.sinceShot>=c.snd[G.cyS][0])A.fx(c.snd[G.cyS++][1],v)}}
  G.ck=(G.ck||0)+((G.cook?1:0)-(G.ck||0))*Math.min(1,dt*12);if(anim.name!=='throw'||!anim.tr){const c=G.ck*(G.held==='fire'?.32:1);d.px+=.05*c;d.py+=.12*c;d.pz+=.14*c;d.rx+=.5*c}
  if(u.flame){const lit=G.cook&&t-G.cook>.28||anim.name==='throw';u.flame.visible=!!lit;if(lit)u.flame.scale.set(1+.12*Math.sin(t*31),1+.2*Math.sin(t*23),1)}
  const ac=G.eye?G.eye.act:G.act;if(ac>0){d.py-=.05+.012*Math.sin(t*9);d.rx-=.35;if(k==='bomb')M.screen(W,'*'.repeat(1+Math.min(5,ac*6|0)),Math.sin(t*20)>0)}
  rec.view(d); // шаг, взгляд, стрейф и приземление двигают весь вид целиком — ViewmodelController
  const vm=VM.get(k==='melee'?'knife':VM.classOf(v));VM.place(arms,v,h,M.viewOf(v,k),vm,o2,d,op);if(Math.abs(vcam.fov-vm.fov)>.05){vcam.fov+=(vm.fov-vcam.fov)*Math.min(1,dt*16);vcam.updateProjectionMatrix()}
  if(vflash.visible){vflash.position.set(0,h.m[1],-h.m[0]-.03).applyMatrix4(arms.r.gun.matrixWorld);vf.position.copy(vflash.position)}
  // тень на руках, если игрок в тени
  if(fn%6===0){const d=V(...map.pal.dir).normalize();G.litT=raycast(map,P.x,P.y+eyeH,P.z,d.x,d.y,d.z,60)?.12:1}G.lit+=((G.litT??1)-G.lit)*Math.min(1,dt*7);vl.position.set(...map.pal.dir).normalize().applyQuaternion(cam.quaternion.clone().invert()).multiplyScalar(1.5).add(vl.target.position);vl.intensity=map.pal.sunI*.8*G.lit;vr.intensity=.25+1.35*LVk.a;{const q=scene.userData.lv.get(P.x,P.y+eyeH,P.z),e=Math.min(1,dt*6);LVk.a+=(q[3]-LVk.a)*e;vb0.setRGB(q[0]*.8,q[1]*.8,q[2]*.8);vb.color.lerp(vb0,e);vb.groundColor.copy(vb.color).multiplyScalar(.45);vh.intensity=(.30+.95*LVk.a)*(.85+.25*G.lit);LEVEL.value=.07+.50*LVk.a*(.45+.55*G.lit);vs.environmentIntensity=vs.environment===scene.environment?.75*(.12+.88*LVk.a):1.55}
}
function overlay(w){
  const s=Math.max(0,G.left),q=Math.ceil(s);txt('time',G.mode==='range'?'∞':`${q/60|0}:${String(q%60).padStart(2,'0')}`);$('clock').className=G.b?.s==='set'||G.ph==='live'&&q<=10?'hot':'';txt('phase',G.mode==='range'?'Тренировка':G.b?.s==='set'?'Перегрузка '+G.b.site:{warm:'Разминка',buy:'Закупка',live:'Раунд '+(G.round||''),post:'Конец раунда',end:'Матч окончен'}[G.ph]||'');
  if(!$('buy').hidden){UI.buyTime(G.mode==='range'?'':G.ph==='buy'?`До начала раунда ${q} с`:'');if(G.canBuy===false&&G.ph!=='buy')showBuy(false)}
  const sp=w?spreadOf(w,{speed:Math.hypot(P.vx,P.vz),ground:P.ground,crouch:P.crouch,scoped:G.scoped,shots:G.shots}):0,vis=!!(G.me.alive||G.eye)&&!G.scoped&&!w?.scope,off=G.eye?.bot?[0,0]:rec.off;rng.gun(G.held);
  // линии стоят на границе разброса: пули ложатся внутри них
  XH.hud($('cross'),S.xh,vis,Math.min(80,XH.px(sp,cam.fov,innerHeight)),XH.px(off[1],cam.fov,innerHeight),-XH.px(off[0],cam.fov,innerHeight));
  const st=siteAt(map,P.x,P.z),b=G.b,it=G.snaps.at(-1)?.it||[];G.near=G.me.alive&&it.find(q=>Math.hypot(q[2]-P.x,q[4]-P.z)<1.8);
  const nb=b?.s==='set'&&Math.hypot(b.x-P.x,b.z-P.z)<1.7;txt('hint',!G.me.alive||G.act>0?'':G.me.bomb&&st?`Удерживайте E: установить на узле ${st.n}`:nb&&G.me.team?'Удерживайте E: отключить':G.near?`E: взять «${WEAPONS[G.near[1]]?.name}»${G.near[5]?skinName(G.near[5]):''}`:'');
  $('prog').hidden=!(G.act>0);if(G.act>0){$('prog').firstChild.textContent=G.me.team?(G.me.kit?'Отключение с декодером':'Отключение'):'Установка';$('prog').querySelector('i').style.transform=`scaleX(${G.act})`}
  let best=null,bd=1e9;for(const l of[...map.labels,...map.sites.map(s=>({name:'Узел '+s.n,x:s.x+s.w/2,z:s.z+s.d/2}))]){const d=Math.hypot(l.x-P.x,l.z-P.z);if(d<bd){bd=d;best=l}}txt('place',bd<13?best.name:'');
  const N=440,g=$('mini').getContext('2d'),z=9.2;g.save();g.clearRect(0,0,N,N);g.translate(N/2,N/2);g.rotate(P.yaw);g.scale(z,z);g.translate(-P.x,-P.z);g.drawImage(mini,0,0,map.W,map.H);
  if(b&&(b.s==='set'||b.s==='down'&&!G.me.team)){g.fillStyle=b.s==='set'&&G.led>0?'#fff':'#ff4a50';g.beginPath();g.arc(b.x,b.z,1.1,0,7);g.fill()}
  for(const p of G.pl.values())if(p.alive&&p.id!==G.id&&(p.team===G.me.team||p.seen>now())){const c=Math.cos(P.yaw),s=Math.sin(P.yaw);let dx=p.x-P.x,dz=p.z-P.z;const R=22.4,m=Math.max(Math.abs(dx*c-dz*s),Math.abs(dx*s+dz*c));if(m>R){dx*=R/m;dz*=R/m}g.save();g.translate(P.x+dx,P.z+dz);g.rotate(-p.yaw);g.fillStyle=p.team?'#7fc1cc':'#e79a55';g.strokeStyle='#0b0c0e';g.lineWidth=.25;g.beginPath();g.moveTo(0,-1.75);g.lineTo(1.15,1.1);g.lineTo(0,.6);g.lineTo(-1.15,1.1);g.closePath();g.fill();g.stroke();g.restore()}
  g.restore();const f=S.fov*RAD*.75;g.fillStyle='#ffffff14';g.beginPath();g.moveTo(N/2,N/2);g.arc(N/2,N/2,150,-Math.PI/2-f,-Math.PI/2+f);g.fill();g.fillStyle='#fff';g.strokeStyle='#0b0c0e';g.lineWidth=2;g.beginPath();g.moveTo(N/2,N/2-19);g.lineTo(N/2+12,N/2+13);g.lineTo(N/2,N/2+7);g.lineTo(N/2-12,N/2+13);g.closePath();g.fill();g.stroke();
}
// ---------- запуск
size();
try{
  await Promise.all([M.loadModels(),document.fonts.load('800 20px "Sofia Sans Condensed"','АB')]);$('loadt').textContent='Готовлю материалы';await preload(['gun','fabric','stockwood','metal','concrete']);
  ICON=M.icons([...Object.keys(WEAPONS),...Object.keys(KNIVES),...NADES,'bomb']);
  RK.init({send,who:()=>({name:PR.me.name,look:PR.look()}),host:()=>APP&&host===HOME?'home':host,playing:()=>G.on});UI.init({S,apply,save:()=>ST.put('volt',S),send,server,radar,icon:i=>ICON[i]||'',me:()=>G.me,who:()=>{A.init();return{name:PR.me.name,look:PR.look()}},stage:q=>{if(!stage)return;preloadKnife(PR.knife());const o=typeof q==='object'&&q?q:null,a=o?o.team:q??0,v=o?o.skin:q==null&&PR.me.fav&&PR.has(PR.me.fav)?PR.me.fav:PR.skin(a),k=a+'-'+v+'-'+PR.glove()+PR.paintOf(a?'linza':'granit');stage.look(!!o);if(stage.k!==k){stage.k=k;stage.dress(a,v,a?'linza':'granit',PR.glove(),PR.paintOf(a?'linza':'granit'))}if(o)stage.act(o.pose);else stage.act('idle')}});
  apply();$('loadt').textContent='Готовлю сцену';const mm=MAPS.blacksite||MAPS.caravan;stage=new Stage(mm,mm.stage||[31,33,-Math.PI/2]);stage.k='0-0';stage.dress(0,PR.me.fav&&PR.has(PR.me.fav)?PR.me.fav:PR.skin(0),'granit',PR.glove());
  $('menu').hidden=false;hideLoad();setTimeout(()=>preloadKnife(PR.knife()),300);
}catch(e){console.error(e);$('loadt').textContent='Не удалось загрузить игру: '+e.message}
CON.init({cls:()=>G.on&&G.me.alive?VM.classOf(G.held):null,changed:()=>UI.vmChanged?.(),toggle(v){if(!G.on)return;if(v){for(const k in K)K[k]=false;fire=alt=false;if(!G.test)document.exitPointerLock?.()}else if($('pause').hidden&&$('buy').hidden)lock()}});
connect();frame();window.__v={VM,CON,anim,inspect,vidOf,gear,G,P,K,send,hold,S,cam,dyn,loop,ren,post,UI,PR,M,A,FX,get stage(){return stage},get arms(){return arms},get scene(){return scene},vs,vcam,rec,rig,rng,XH,showBuy,reload,set(f){fire=trig=f}};
