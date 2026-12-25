// Сервер матчей в отдельном процессе: пока окно двигают или сворачивают, матч идёт дальше.
import {listen,lan} from './server.js';
const out=m=>process.parentPort.postMessage(m);let shared=null;
// вход для друзей открывается только по кнопке: до этого игра не слушает сеть и Windows ни о чём не спрашивает
process.parentPort.on('message',async({data})=>{
  if(data.t==='own'){const s=await listen(data.port,'127.0.0.1').catch(()=>listen(0,'127.0.0.1'));out({t:'own',port:s.address().port})}
  if(data.t==='share'){const ips=lan();for(let port=3000;ips.length&&!shared&&port<3010;port++)try{shared=await listen(port,'0.0.0.0')}catch{}
    out({t:'share',list:shared?ips.map(a=>`${a}:${shared.address().port}`):[]})}
});
