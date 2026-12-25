import http from 'node:http';import os from 'node:os';
import {WebSocketServer} from 'ws';import {Room,TICK} from './room.js';import {MAPS} from './shared/maps.js';import {VERSION} from './shared/news.js';import {asset} from './files.js';import {serve as keep} from './keep.js';
const PORT=+process.env.PORT||3000;
export const listen=(port,host)=>new Promise((ok,no)=>{
  const s=http.createServer(async(q,r)=>{if(q.url==='/keep')return keep(q,r);const a=await asset(q.url);r.writeHead(a.code,{'content-type':a.type||'text/plain','cache-control':'no-cache'}).end(a.body)});
  s.on('upgrade',(q,k,h)=>wss.handleUpgrade(q,k,h,w=>wss.emit('connection',w,q)));s.once('error',no);s.listen(port,host,()=>ok(s));
});
export const lan=()=>{const l=Object.entries(os.networkInterfaces()).flatMap(([n,a])=>a.filter(a=>a.family==='IPv4'&&!a.internal).map(a=>[n,a.address])),r=l.filter(([n])=>!/vEthernet|VirtualBox|VMware|WSL|Hyper-V/i.test(n));return(r.length?r:l).map(a=>a[1])};
const rooms=new Map(),wss=new WebSocketServer({noServer:true,maxPayload:8192});
const code=()=>{let c;do c=Array.from({length:4},()=>'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.random()*23|0]).join('');while(rooms.has(c));return c};
const create=o=>{const c=code(),r=new Room({...o,code:c});rooms.set(c,r);return r};
const list=()=>[...rooms.values()].filter(r=>r.open&&r.mode==='match').map(r=>({code:r.code,map:r.map.id,n:r.humans.length,max:r.size*2,score:r.score}));
// подбор: кто ищет один размер на одной карте, попадает в одну игру; через WAIT секунд свободные места занимают боты
const WAIT=8,seek=[],drop=ws=>{const i=seek.findIndex(s=>s.ws===ws);if(i>=0)seek.splice(i,1)};
function pair(){
  for(const l of Map.groupBy(seek,s=>s.size+s.map).values()){
    const {size,map,diff}=l[0],need=size*2,age=(Date.now()-l[0].at)/1000;
    let r=[...rooms.values()].find(r=>r.open&&r.mode==='match'&&r.size===size&&r.map.id===map&&r.phase!=='end'&&r.humans.length&&r.humans.length<need);const free=r?need-r.humans.length:need;
    if(!r&&l.length<need&&age<WAIT){for(const s of l)s.ws.send(JSON.stringify({t:'find',n:l.length,need,left:Math.ceil(WAIT-age)}));continue}
    if(!r&&rooms.size>=40){for(const s of l){drop(s.ws);s.err('Сервер заполнен')}continue}
    r??=create({map,size,diff,mode:'match',open:true});for(const s of l.slice(0,free)){drop(s.ws);s.enter(r)}
  }
}
wss.on('connection',ws=>{
  let room=null,p=null,n=0,win=Date.now();const err=text=>ws.send(JSON.stringify({t:'err',text}));
  ws.on('error',()=>{});
  ws.on('message',raw=>{
    if(Date.now()-win>1000){win=Date.now();n=0}if(++n>150)return;
    let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;
    if(p){if(m.t==='quit'){room.leave(p);p=room=null}else room.onMsg(p,m);return}
    if(m.t==='list'){ws.send(JSON.stringify({t:'list',rooms:list(),on:wss.clients.size,v:VERSION}));return}
    if(m.t==='cancel')return drop(ws);if(!['create','join','quick','find'].includes(m.t))return;drop(ws);
    const name=String(m.name||'').replace(/[\p{C}<>]/gu,'').trim().slice(0,16)||'Игрок';let r;
    const enter=r=>{const q=r.join(ws,name,m.team,Array.isArray(m.look)?m.look:null);if(!q)return err('В комнате нет мест');p=q;room=r};
    if(m.t==='find'){seek.push({ws,at:Date.now(),size:+m.size===2?2:5,map:Object.hasOwn(MAPS,m.map)?m.map:'shipyard',diff:m.diff,enter,err});return pair()}
    if(m.t==='create'){if(rooms.size>=40)return err('Сервер заполнен');r=create({map:Object.hasOwn(MAPS,m.map)?m.map:'shipyard',mode:m.mode,size:+m.size,diff:m.diff,open:m.open})}
    else if(m.t==='join'){r=rooms.get(String(m.code||'').toUpperCase().trim());if(!r)return err('Комната с таким кодом не найдена')}
    else r=[...rooms.values()].find(r=>r.open&&r.mode==='match'&&r.humans.length&&r.humans.length<r.size*2)||create({map:Object.keys(MAPS)[Math.random()*Object.keys(MAPS).length|0],diff:'normal',open:true});
    enter(r);
  });
  ws.on('close',()=>{drop(ws);if(p)room.leave(p)});
});
setInterval(()=>{if(seek.length)pair()},500);
let last=performance.now();
setInterval(()=>{const t=performance.now(),dt=Math.min(.1,(t-last)/1000);last=t;
  for(const [c,r] of rooms){if(!r.humans.length){if((r.empty=(r.empty||0)+dt)>20)rooms.delete(c);continue}r.empty=0;try{r.tick(dt)}catch(e){console.error('Комната',c,e)}}},1000/TICK);
if(!process.versions.electron)listen(PORT).then(()=>{console.log(`VOLTLINE: http://localhost:${PORT}`);for(const a of lan())console.log(`По локальной сети: http://${a}:${PORT}`)},e=>{console.error(e.code==='EADDRINUSE'?`Порт ${PORT} занят. Закройте другую копию или задайте PORT.`:e);process.exit(1)});
