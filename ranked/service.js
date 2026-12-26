// Связывает очередь, подтверждение, баны и матч. Сервер зовёт hello/msg/closed/tick, остальное клиент узнаёт из сообщений {t:'rk'}.
// queue → ready → veto → match (warm → live) → post → idle
import {CFG} from './config.js';import {QueueService} from './queue.js';import {VetoManager} from './veto.js';import {RankedRoom} from './room.js';import {avg,delta,level,farmScale,split} from './elo.js';import {randomBytes} from 'node:crypto';
const local=ip=>!ip||/^(::1|(::ffff:)?127\.)/.test(ip),clean=n=>String(n||'').replace(/[\p{C}<>]/gu,'').trim().slice(0,16)||'Игрок';
export class RankedService{
  constructor(store,{open,close,clock=Date.now,cfg=CFG}){this.db=store;this.open=open;this.close=close;this.clock=clock;this.c=cfg;this.q=new QueueService(cfg);this.on=new Map();this.m=new Map();this.made=new Map();this.beat=0}
  // ---------- соединения. link: {ws,ip,send,enter(room,p),exit(),room}
  hello(link,m){
    let p=this.db.byToken(m.token),token;
    if(!p){const now=this.clock(),h=(this.made.get(link.ip)||[]).filter(t=>now-t<3600e3);if(!local(link.ip)&&h.length>=8)return link.send({t:'rk',err:'С этого адреса создано слишком много профилей. Попробуйте через час'});h.push(now);this.made.set(link.ip,h);({p,token}=this.db.create(this.c.elo.start))}
    if(link.pid&&link.pid!==p.id)this.closed(link);
    const old=this.on.get(p.id);if(old&&old!==link){old.pid=null;old.send({t:'rk',st:'moved'});this.kick(old)}
    link.pid=p.id;link.look=Array.isArray(m.look)?m.look:null;p.name=clean(m.name);this.on.set(p.id,link);this.push(p.id,{token,me:this.me(p)})}
  kick(link){const r=link.room;if(r?.ranked){r.leave(link.p);link.exit();link.send({t:'bye'})}}
  closed(link){const id=link.pid;if(!id||this.on.get(id)!==link)return;this.on.delete(id);this.q.remove(id)}
  matchOf(id){return this.m.get(this.db.players.get(id)?.activeMatchId)}
  // пока идёт подбор или матч, в обычные комнаты нельзя; поиск при входе в них снимается
  busy(link){if(!link.pid)return false;if(this.matchOf(link.pid))return true;if(this.q.remove(link.pid))this.push(link.pid);return false}
  msg(link,m){
    if(m.a==='hi')return this.hello(link,m);const id=link.pid,p=id&&this.db.players.get(id);if(!p)return;const x=this.matchOf(id),now=this.clock();
    if(m.a==='cancel'){this.q.remove(id);return this.push(id)}
    if(m.a==='queue'){if(x||link.room)return;if(p.banUntil>now)return this.push(id,{err:'Поиск пока закрыт',me:this.me(p)});if(!this.c.sizes.includes(m.size))return;if(Array.isArray(m.look))link.look=m.look;this.q.add({id,elo:p.elo,size:m.size,at:now,ip:local(link.ip)?null:link.ip});return this.push(id)}
    if(!x)return;
    if(m.a==='ready'&&x.st==='ready'){x.ok.add(id);if(x.ok.size===x.ids.length)this.veto(x,now);return this.cast(x)}
    if(m.a==='decline'&&x.st==='ready')return this.fail(x,now,[id]);
    if(m.a==='ban'&&x.st==='veto'&&x.v.ban(id,m.map,now)||m.a==='side'&&x.st==='veto'&&x.v.choose(id,m.side,now)){this.vetoed(x);return this.cast(x)}
    if(m.a==='back'&&x.st==='match'&&!link.room)this.enter(x,id)}
  // ---------- ход матча
  tick(){
    const now=this.clock();for(const g of this.q.take(now)){const x={id:randomBytes(5).toString('hex'),size:g.size,st:'ready',ids:g.players.map(p=>p.id),src:g.players,ok:new Set(),until:now+this.c.ready};this.m.set(x.id,x);for(const i of x.ids)this.db.players.get(i).activeMatchId=x.id;this.cast(x)}
    for(const x of this.m.values()){
      if(x.st==='ready'&&now>=x.until)this.fail(x,now);
      else if(x.st==='veto'&&x.v.tick(now)){this.vetoed(x);this.cast(x)}
      else if(x.st==='match'){const r=x.room;
        if(!x.settled)for(const p of r.players.values())if(!p.gone&&p.off&&p.out>=this.c.back/1000)this.abandon(x,p,now);
        if(!x.settled&&r.phase!=='end'){const alive=[0,1].map(s=>[...r.players.values()].some(p=>p.sq===s&&!p.gone));if(!alive[0]&&!alive[1])this.finish(x,null);else if(!alive[0]||!alive[1])r.forfeit(alive[0]?0:1)}
        if(r.closed||x.void)this.drop(x)}}
    if(now-this.beat>=1000){this.beat=now;for(const id of this.q.l.keys())this.push(id)}}
  // кто-то не подтвердил: остальные возвращаются в начало очереди с прежним временем ожидания
  fail(x,now,no=null){
    this.m.delete(x.id);const bad=no||x.ids.filter(i=>!x.ok.has(i));
    for(const e of x.src){const p=this.db.players.get(e.id);p.activeMatchId=null;if(bad.includes(e.id)){p.banUntil=Math.max(p.banUntil,now+this.c.missBan);this.push(e.id,{me:this.me(p),err:'Матч не подтверждён. Поиск откроется через минуту'})}else if(this.on.has(e.id)){this.q.add({...e,elo:p.elo,pr:1});this.push(e.id,{err:'Кто-то не подтвердил матч. Вы первые в очереди'})}}this.db.save()}
  veto(x,now){
    const ps=x.ids.map(i=>this.db.players.get(i));x.sq=split(ps).map(l=>l.map(p=>({id:p.id,name:p.name,elo:p.elo,...this.lv(p.elo),look:this.on.get(p.id)?.look})).sort((a,b)=>b.elo-a.elo));
    x.avg=x.sq.map(l=>avg(l.map(p=>p.elo)));x.st='veto';x.v=new VetoManager(this.c.maps,x.sq.map(l=>l[0].id),this.c,now)}
  vetoed(x){
    if(x.v.phase!=='done')return;x.st='match';x.res=new Map();x.room=new RankedRoom({code:'R'+x.id.slice(0,5).toUpperCase(),map:x.v.map,size:x.size,squads:x.sq,sideB:x.v.side,cfg:this.c,on:{left:id=>this.push(id),end:s=>this.finish(x,s)}});
    this.open(x.room);for(const i of x.ids)this.enter(x,i)}
  enter(x,id){const l=this.on.get(id);if(!l||l.room)return;const p=x.room.attach(id,l);if(p){l.enter(x.room,p);this.push(id)}}
  // сумма за итог матча. Считается один раз на игрока: ушедшему — при уходе, остальным — в конце
  gain(x,s,win){const o=x.avg[1-s];return delta(x.avg[s],o,win,this.c.elo.k)}
  put(p,d){const was=p.elo;p.elo=Math.max(this.c.elo.floor,p.elo+d);return p.elo-was}
  abandon(x,q,now){
    if(q.gone||x.settled)return;q.gone=true;const p=this.db.players.get(q.pid),L=this.c.leave;if(now-p.leftAt>L.reset)p.leaves=0;
    p.banUntil=now+L.bans[Math.min(p.leaves,L.bans.length-1)];p.leaves++;p.leftAt=now;p.losses++;p.activeMatchId=null;x.res.set(p.id,this.put(p,this.gain(x,q.sq,false)-L.elo));
    x.room.cast({t:'chat',sys:1,text:`${q.name} покидает матч: поражение и запрет на поиск`});this.db.save();this.push(p.id,{me:this.me(p),post:{left:true,delta:x.res.get(p.id),elo:p.elo}})}
  finish(x,s){
    if(x.settled)return;x.settled=true;const now=this.clock(),r=x.room,score=r.tally,f=this.c.farm,early=r.fair<f.rounds,k=farmScale(this.db.same(x.ids,now-f.window),f)*(early?0:1);if(s===null)x.void=true;
    const all=[...r.players.values()];for(const q of all){const p=this.db.players.get(q.pid);p.kills+=q.k;p.deaths+=q.d;p.headshots+=q.hs;if(q.gone)continue;const w=q.sq===s;p[w?'wins':'losses']++;p.activeMatchId=null;x.res.set(p.id,this.put(p,Math.round(this.gain(x,q.sq,w)*k)))}
    const rec={id:x.id,at:now,map:r.map.id,size:x.size,score,winner:s,scale:k,early,avg:x.avg.map(Math.round),players:all.map(q=>({id:q.pid,name:q.name,squad:q.sq,k:q.k,d:q.d,a:q.a,hs:q.hs,left:!!q.gone,delta:x.res.get(q.pid)}))};this.db.add(rec);
    for(const q of all)if(!q.gone)this.push(q.pid,{me:this.me(this.db.players.get(q.pid)),post:{...rec,players:rec.players.map(({id,...o})=>({...o,you:id===q.pid})),win:q.sq===s,squad:q.sq,delta:x.res.get(q.pid),elo:this.db.players.get(q.pid).elo}})}
  drop(x){for(const p of x.room.players.values())if(p.link){const l=p.link;p.off=true;p.link=p.ws=null;l.exit();l.send({t:'bye'})}this.m.delete(x.id);this.close(x.room);for(const i of x.ids)this.push(i)}
  // ---------- что видит клиент
  lv(e){return level(e,this.c.elo.levels)}
  me(p){const now=this.clock();return{name:p.name,elo:p.elo,...this.lv(p.elo),wins:p.wins,losses:p.losses,kills:p.kills,deaths:p.deaths,hs:p.headshots,ban:Math.max(0,p.banUntil-now),recent:this.db.recent(p.id)}}
  cast(x){for(const i of x.ids)this.push(i)}
  push(id,more={}){
    const l=this.on.get(id);if(!l)return;const now=this.clock(),e=this.q.get(id),x=this.matchOf(id),o={t:'rk',st:'idle',sizes:this.c.sizes,...more};
    if(e)Object.assign(o,{st:'queue',size:e.size,sec:(now-e.at)/1000,n:this.q.count(e.size),need:e.size*2,range:this.q.range(e,now)});
    else if(x){o.st=x.st;o.size=x.size;
      if(x.st==='ready')Object.assign(o,{left:x.until-now,total:this.c.ready,n:x.ok.size,need:x.ids.length,ok:x.ok.has(id)});
      if(x.sq){const s=x.sq[0].some(p=>p.id===id)?0:1,v=x.v;o.squad=s;o.squads=x.sq.map(l=>l.map(({name,elo,level,id:i})=>({name,elo,level,you:i===id})));o.avg=x.avg.map(Math.round);
        o.v={left:v.left,log:v.log,phase:v.phase,turn:v.turn,map:v.map,ms:Math.max(0,v.until-now),total:v.phase==='side'?this.c.side:this.c.ban,mine:v.cap[v.turn]===id}}
      if(x.st==='match'){const q=x.room.back.get(id);o.in=!q.off;o.score=x.room.tally;o.back=Math.max(0,this.c.back-q.out*1000)}}
    l.send(o)}
}
