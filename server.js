import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {fileURLToPath} from 'node:url';
import {WebSocketServer} from 'ws';import {Room,TICK} from './room.js';import {MAPS} from './shared/maps.js';
const root=path.dirname(fileURLToPath(import.meta.url)),PORT=+process.env.PORT||3000;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.woff2':'font/woff2'};
const mounts=[['/shared/',path.join(root,'shared')],['/three/',path.join(root,'node_modules/three/build')],['/addons/',path.join(root,'node_modules/three/examples/jsm')],['/fonts/',path.join(root,'node_modules/@fontsource-variable/sofia-sans-condensed/files')],['/',path.join(root,'public')]];
const srv=http.createServer((q,s)=>{
  let u;try{u=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch{s.writeHead(400).end();return}
  if(u==='/')u='/index.html';const [pre,dir]=mounts.find(m=>u.startsWith(m[0])),f=path.join(dir,u.slice(pre.length));
  if(!f.startsWith(dir+path.sep)){s.writeHead(403).end();return}
  fs.readFile(f,(e,b)=>{if(e)s.writeHead(404).end('404');else s.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'}).end(b)});
});
const rooms=new Map(),wss=new WebSocketServer({server:srv,maxPayload:8192});
const code=()=>{let c;do c=Array.from({length:4},()=>'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.random()*23|0]).join('');while(rooms.has(c));return c};
const create=o=>{const c=code(),r=new Room({...o,code:c});rooms.set(c,r);return r};
const list=()=>[...rooms.values()].filter(r=>r.open&&r.mode==='match').map(r=>({code:r.code,map:r.map.id,n:r.humans.length,max:r.size*2,score:r.score}));
wss.on('connection',ws=>{
  let room=null,p=null,n=0,win=Date.now();const err=text=>ws.send(JSON.stringify({t:'err',text}));
  ws.on('error',()=>{});
  ws.on('message',raw=>{
    if(Date.now()-win>1000){win=Date.now();n=0}if(++n>150)return;
    let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;
    if(p){if(m.t==='quit'){room.leave(p);p=room=null}else room.onMsg(p,m);return}
    if(m.t==='list'){ws.send(JSON.stringify({t:'list',rooms:list(),on:wss.clients.size}));return}
    if(!['create','join','quick'].includes(m.t))return;
    const name=String(m.name||'').replace(/[\p{C}<>]/gu,'').trim().slice(0,16)||'Игрок';let r;
    if(m.t==='create'){if(rooms.size>=40)return err('Сервер заполнен');r=create({map:Object.hasOwn(MAPS,m.map)?m.map:'shipyard',mode:m.mode,size:+m.size,diff:m.diff,open:m.open})}
    else if(m.t==='join'){r=rooms.get(String(m.code||'').toUpperCase().trim());if(!r)return err('Комната с таким кодом не найдена')}
    else r=[...rooms.values()].find(r=>r.open&&r.mode==='match'&&r.humans.length&&r.humans.length<r.size*2)||create({map:Object.keys(MAPS)[Math.random()*Object.keys(MAPS).length|0],diff:'normal',open:true});
    const q=r.join(ws,name,m.team,Array.isArray(m.look)?m.look:null);if(!q)return err('В комнате нет мест');p=q;room=r;
  });
  ws.on('close',()=>{if(p)room.leave(p)});
});
let last=performance.now();
setInterval(()=>{const t=performance.now(),dt=Math.min(.1,(t-last)/1000);last=t;
  for(const [c,r] of rooms){if(!r.humans.length){if((r.empty=(r.empty||0)+dt)>20)rooms.delete(c);continue}r.empty=0;try{r.tick(dt)}catch(e){console.error('Комната',c,e)}}},1000/TICK);
srv.on('error',e=>{console.error(e.code==='EADDRINUSE'?`Порт ${PORT} занят. Закройте другую копию или задайте PORT.`:e);process.exit(1)});
srv.listen(PORT,()=>{console.log(`VOLTLINE: http://localhost:${PORT}`);for(const a of Object.values(os.networkInterfaces()).flat())if(a.family==='IPv4'&&!a.internal)console.log(`По локальной сети: http://${a.address}:${PORT}`)});
