// Сохранение настроек и профиля. Пишется сразу в браузер и на диск; при запуске берётся самое свежее. Открытые копии игры видят изменения друг друга и не затирают их.
const KEYS=['volt','voltProfile'],app=window.volt,here=!app&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname),subs={},L=localStorage,at=k=>+L[k+'At']||0,rd=k=>{try{return JSON.parse(L[k]||'null')}catch{return null}};
let disk=app?.keep||null;if(here)try{const r=await fetch('/keep',{signal:AbortSignal.timeout(900)});if(r.ok)disk=await r.json()}catch{}
for(const k of KEYS){const q=disk?.[k],m=rd(k);if(!q?.d||q.t<=at(k))continue;if(m&&!at(k)&&(m.xp||0)>(q.d.xp||0))continue;L[k]=JSON.stringify(q.d);L[k+'At']=q.t}
let wait={},tm=0;
function flush(bye){clearTimeout(tm);tm=0;const o=wait;if(!Object.keys(o).length)return;wait={};if(app)app.save?.(o);else if(here){const b=JSON.stringify(o);if(bye)navigator.sendBeacon('/keep',b);else fetch('/keep',{method:'POST',body:b,keepalive:b.length<6e4}).catch(()=>{})}}
export const get=rd;
export function put(k,d){const t=Date.now();try{L[k]=JSON.stringify(d);L[k+'At']=t}catch{}wait[k]={t,d};tm||=setTimeout(flush,250)}
export const onSync=(k,f)=>subs[k]=f;
addEventListener('storage',e=>{if(subs[e.key]&&e.newValue)try{subs[e.key](JSON.parse(e.newValue))}catch{}});
addEventListener('pagehide',()=>flush(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)flush(true)});
for(const k of KEYS){const m=rd(k);if(m&&at(k)>(disk?.[k]?.t||0)||m&&!disk?.[k])wait[k]={t:at(k)||Date.now(),d:m}}if(Object.keys(wait).length)tm=setTimeout(flush,400);
