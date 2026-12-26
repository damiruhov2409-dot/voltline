// Настройки и профиль игрока на диске: один файл для браузера на этом компьютере и для VOLTLINE.exe.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
export const dir=process.env.VOLT_KEEP||path.join(process.env.APPDATA||path.join(os.homedir(),'.config'),'VOLTLINE'),file=path.join(dir,'player.json'),KEYS=['volt','voltProfile'];
const ok=q=>q&&typeof q==='object'&&Number.isFinite(q.t)&&q.d&&typeof q.d==='object'&&!Array.isArray(q.d);
export function read(){try{const j=JSON.parse(fs.readFileSync(file,'utf8'));return Object.fromEntries(KEYS.filter(k=>ok(j[k])).map(k=>[k,j[k]]))}catch{return{}}}
// записывается только то, что новее; через временный файл, чтобы сбой питания не оставил половину
export function write(o){
  const j=read();let n=0;for(const k of KEYS)if(ok(o?.[k])&&o[k].t>=(j[k]?.t||0)&&o[k].t<Date.now()+6e4){j[k]={t:o[k].t,d:o[k].d};n++}
  if(!n)return false;try{fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(j));fs.renameSync(file+'.tmp',file);return true}catch{return false}}
// только для страницы, открытой на этом же компьютере: друзьям по сети чужие настройки не видны
export function serve(q,r){
  const a=q.socket.remoteAddress||'',h=q.headers.host||'',end=(c,b='')=>r.writeHead(c,{'content-type':'application/json','cache-control':'no-store'}).end(b);
  if(!/^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(a)||!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h))return end(403);
  if(q.method==='GET')return end(200,JSON.stringify(read()));if(q.method!=='POST'||q.headers.origin!=='http://'+h)return end(403);
  let b='';q.setEncoding('utf8');q.on('data',c=>{b+=c;if(b.length>3e5)q.destroy()});q.on('end',()=>{let j;try{j=JSON.parse(b)}catch{return end(400)}end(write(j)?204:409)})}
