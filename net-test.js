// Запускать при работающем сервере: два клиента в одной комнате видят друг друга, бьются и общаются.
import assert from 'node:assert';import WebSocket from 'ws';
let over=false;const url='ws://localhost:'+(process.env.PORT||3000),Z=ms=>new Promise(r=>setTimeout(r,ms));
const cl=async()=>{const ws=new WebSocket(url),c={ws,log:[],send:m=>ws.send(JSON.stringify(m)),last:t=>c.log.findLast(m=>m.t===t)};ws.on('message',b=>c.log.push(JSON.parse(b)));ws.on('close',()=>{if(!over){console.error('Связь с сервером оборвалась');process.exit(1)}});await new Promise((r,e)=>{ws.on('open',r);ws.on('error',e)});return c};
const a=await cl(),b=await cl();
a.send({t:'create',name:'Аня',map:'observatory',size:1,open:false,team:0});await Z(300);const code=a.last('joined').code;
b.send({t:'join',name:'Боря',code:code.toLowerCase()});await Z(400);
const ia=a.last('joined').id,ib=b.last('joined').id,ros=a.last('roster').pl;assert.equal(ros.length,2);assert(ros.every(p=>!p.b));assert.notEqual(ros[0].t,ros[1].t);
const c=await cl();c.send({t:'join',name:'Лишний',code});c.send({t:'list'});await Z(300);assert(c.last('err'));assert(!c.last('list').rooms.some(r=>r.code===code));
b.send({t:'chat',text:'привет'});await Z(200);assert(a.log.some(m=>m.t==='chat'&&m.text==='привет'));
while(a.last('s').ph!=='live')await Z(200);
const s=a.last('spawn');a.send({t:'mv',x:s.x+.5,y:s.y,z:s.z,yaw:1,pitch:0});await Z(200);const seen=b.last('s').pl.find(p=>p[0]===ia);assert(Math.abs(seen[1]-s.x-.5)<.02,'движение видно второму');
a.send({t:'fire',o:[s.x+.5,s.y+1.62,s.z],d:[[0,0,-1]]});await Z(200);assert(b.last('shot')?.id===ia);
over=true;b.ws.close();await Z(300);assert(a.last('roster').pl.some(p=>p.b),'ушедшего заменяет бот');
const d=await cl();d.send({t:'join',name:'Поздний',code});await Z(400);const me=d.last('me');assert(me&&!me.alive&&me.team===ros.find(p=>p.id===ib).t,'вошедший посреди раунда знает свою команду и ждёт следующего');
// подбор: двое ищут 2 на 2 на одной карте и попадают в одну игру, третий с другой картой ждёт своих, отмена убирает из очереди
const e=await cl(),f=await cl(),g=await cl(),h=await cl();e.send({t:'find',name:'Е',size:2,map:'frost'});f.send({t:'find',name:'Ж',size:2,map:'frost'});g.send({t:'find',name:'З',size:5,map:'frost'});h.send({t:'find',name:'И',size:2,map:'frost'});await Z(700);
assert.equal(e.last('find').n,3);assert.equal(e.last('find').need,4);assert.equal(g.last('find').n,1);h.send({t:'cancel'});await Z(700);assert.equal(f.last('find').n,2);assert(!e.last('joined'));
for(let i=0;i<60&&!g.last('joined');i++)await Z(200);const je=e.last('joined'),jf=f.last('joined'),jg=g.last('joined');assert(je&&jf&&jg);assert.equal(je.code,jf.code);assert.notEqual(je.code,jg.code);assert.equal(je.map,'frost');assert.equal(e.last('roster').pl.length,4);assert.equal(g.last('roster').pl.length,10);assert(!h.last('joined'),'отменивший поиск остаётся в меню');
assert.notEqual(e.last('me').team,f.last('me').team);h.send({t:'find',name:'И',size:2,map:'frost'});await Z(300);assert.equal(h.last('joined')?.code,je.code,'место в идущем открытом матче занимают сразу');
console.log('Онлайн и подбор работают: комната',code);process.exit(0);
