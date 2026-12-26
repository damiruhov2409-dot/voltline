// Игроки и история матчей на диске сервера. Клиент сюда ничего не пишет, у него есть только ключ от своей записи.
import fs from 'node:fs';import path from 'node:path';import {createHash,randomBytes} from 'node:crypto';
const hash=t=>createHash('sha256').update(t).digest('hex'),KEEP=3000;
export class Store{
  constructor(file){this.file=file;this.players=new Map();this.keys=new Map();this.matches=[];this.tm=0;
    if(file)try{const j=JSON.parse(fs.readFileSync(file,'utf8'));for(const p of j.players){p.activeMatchId=null;this.players.set(p.id,p);this.keys.set(p.key,p)}this.matches=j.matches}
    catch(e){if(e.code!=='ENOENT'){console.error('Рейтинг: база не читается, старая сохранена рядом',e.message);try{fs.copyFileSync(file,file+'.bad-'+Date.now())}catch{}}}} // матчи, прерванные выключением сервера, никому не засчитываются
  byToken(t){return typeof t==='string'&&t.length===48?this.keys.get(hash(t)):undefined}
  create(elo){const token=randomBytes(24).toString('hex'),p={id:randomBytes(6).toString('hex'),key:hash(token),name:'Игрок',elo,wins:0,losses:0,kills:0,deaths:0,headshots:0,banUntil:0,activeMatchId:null,leaves:0,leftAt:0,at:Date.now()};
    this.players.set(p.id,p);this.keys.set(p.key,p);this.save();return{p,token}}
  add(m){this.matches.push(m);if(this.matches.length>KEEP)this.matches.splice(0,this.matches.length-KEEP);this.flush()}
  recent(id,n=8){const r=[];for(let i=this.matches.length-1;i>=0&&r.length<n;i--){const m=this.matches[i],q=m.players.find(p=>p.id===id);if(q)r.push({id:m.id,map:m.map,score:q.squad?[m.score[1],m.score[0]]:m.score,win:m.winner===q.squad&&!q.left,left:q.left,delta:q.delta,k:q.k,d:q.d,at:m.at})}return r}
  // сколько матчей этим же составом уже сыграно
  same(ids,since){const k=[...ids].sort().join();let n=0;for(let i=this.matches.length-1;i>=0&&this.matches[i].at>since;i--)if(this.matches[i].players.map(p=>p.id).sort().join()===k)n++;return n}
  save(){if(this.file)this.tm||=setTimeout(()=>this.flush(),400)}
  flush(){clearTimeout(this.tm);this.tm=0;if(!this.file)return;try{fs.mkdirSync(path.dirname(this.file),{recursive:true});fs.writeFileSync(this.file+'.tmp',JSON.stringify({v:1,players:[...this.players.values()],matches:this.matches}));fs.renameSync(this.file+'.tmp',this.file)}catch(e){console.error('Рейтинг: не удалось записать базу',e.message)}}
}
