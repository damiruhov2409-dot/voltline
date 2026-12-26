// Рейтинговый матч: та же комната и та же стрельба, другие правила — без ботов, MR12, овертаймы, место за вышедшим держится.
import {Room} from '../room.js';import {target,swaps} from './elo.js';import {cleanLook} from '../shared/items.js';
export class RankedRoom extends Room{
  // squads: два списка {id,name,look}; sideB — за кого начинает команда B; on: {left(id), end(squad)}
  constructor({code,map,size,squads,sideB,cfg,on}){
    super({code,map,size,open:false,rules:cfg.rules});this.cfg=cfg;this.on=on;this.flip=sideB===0;this.ranked=true;this.back=new Map();this.fair=0; // fair — раунды, где в обеих командах кто-то был
    squads.forEach((l,s)=>l.forEach(q=>{const p=this.make(q.name,this.side(s),{});Object.assign(p,{ws:null,pid:q.id,sq:s,off:true,out:0,hs:0,look:cleanLook(q.look)});this.back.set(q.id,p)}));
    this.live=true;this.setPhase('warm',cfg.warm)}
  side(s){return this.flip?1-s:s}
  squadOf(t){return this.flip?1-t:t}
  get tally(){return this.flip?[this.score[1],this.score[0]]:[...this.score]} // счёт [A,B]
  get played(){return this.score[0]+this.score[1]}
  fillBots(){}
  join(){return null}
  team(t){return super.team(t).filter(p=>!p.off)}
  attach(id,link){
    const p=this.back.get(id);if(!p||p.gone)return null;p.ws=link.ws;p.off=false;p.link=link;
    this.send(p,{t:'joined',id:p.id,map:this.map.id,code:this.code,mode:'match',open:false,rank:1});
    if(this.phase==='warm'||this.phase==='buy'){if(!p.alive)this.spawn(p,this.team(p.team).indexOf(p));if(this.phase==='buy'&&p.team===0&&!this.bomb?.carrier&&this.bomb?.state!=='held'){this.bomb={state:'held',carrier:p.id,x:p.x,y:p.y,z:p.z};this.sync(p,true)}}else this.sync(p,true);
    for(const s of this.smokes)this.send(p,{t:'boom',k:'smoke',x:s.x,y:s.y-1.2,z:s.z,age:15-(s.until-this.now)});for(const f of this.fires)this.send(p,{t:'fire',id:f.id,sec:f.until-this.now,c:[...f.cells.values()].map(c=>[c.x,c.y,c.z,0])});
    this.roster();this.cast({t:'chat',sys:1,text:`${p.name} в игре`});return p}
  // обрыв связи и выход в меню — одно и то же: тело пропадает, место держится
  leave(p){
    if(p.off)return;const was=p.alive&&this.phase==='live';if(p.alive){if(this.bomb?.carrier===p.id)this.dropBomb(p);if(was){this.dropGun(p);p.d++}}
    Object.assign(p,{alive:false,hp:0,off:true,ws:null,link:null,use:false,act:0});this.roster();if(this.phase!=='end')this.cast({t:'chat',sys:1,text:`${p.name} теряет связь. Место держится ${Math.max(0,Math.ceil(this.cfg.back/1000-p.out))} с`});this.on.left(p.pid)}
  kill(q,by,w,head){const n=by?.k;super.kill(q,by,w,head);if(head&&by&&by.k>n)by.hs++}
  startRound(){
    if(!this.live)return;const n=this.played,{half,ot}=this.R,fresh=swaps(n,half,ot),over=n>=half*2&&(n-half*2)%ot===0;
    if(fresh){this.flip=!this.flip;for(const p of this.players.values())p.team=1-p.team;this.score.reverse()}
    if(fresh||over){this.loss=[0,0];for(const p of this.players.values())Object.assign(p,this.kit0(),{money:over?this.cfg.otMoney:800});this.cast({t:'note',text:over?fresh?'Овертайм: смена сторон':'Овертайм':'Смена сторон'})}
    const h=this.R.half;this.R.half=-1;super.startRound();this.R.half=h}
  endRound(win,why){if(this.phase!=='live')return;if(this.team(0).length&&this.team(1).length)this.fair++;this.R.win=target(this.played,this.R.half,this.R.ot);super.endRound(win,why);if(this.phase==='end')this.on.end(this.squadOf(win))}
  // вся команда ушла насовсем
  forfeit(squad){if(this.phase==='end')return;const t=this.side(squad);this.setPhase('end',8);this.cast({t:'win',team:t,why:'Соперники покинули матч',over:true,score:this.score});this.roster();this.on.end(squad)}
  rules(){
    if(this.phase==='end'){if(this.now>=this.until)this.closed=true;return}
    if(this.phase==='live'&&!this.team(0).length&&!this.team(1).length){this.until=this.now+this.R.live;return} // никого нет: раунд ждёт, а время ухода у каждого идёт
    super.rules()}
  tick(dt){super.tick(dt);if(this.phase==='end')return;for(const p of this.players.values())if(p.off&&!p.gone)p.out+=dt}
}
