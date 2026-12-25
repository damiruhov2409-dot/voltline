// Запускает готовый .exe и проверяет, что окно открылось, а внутренний сервер отвечает: node smoke.mjs ../dist/VOLTLINE.exe
import {spawn,execSync} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const Z=ms=>new Promise(r=>setTimeout(r,ms)),port=9351,dir=fs.mkdtempSync(path.join(os.tmpdir(),'volt-smoke-'));fs.writeFileSync(path.join(dir,'window.json'),'{"full":false}');
const p=spawn(path.resolve(process.argv[2]),['--user-data-dir='+dir,'--remote-debugging-port='+port],{stdio:'ignore'});let bad=null,page;p.on('error',e=>bad=e.message);
for(let i=0;i<180&&!page&&!bad;i++){await Z(500);try{page=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.url==='volt://game/')}catch{}}
if(!page)bad??='окно не появилось за 90 секунд';
if(!bad)try{
  const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(Error('нет связи с окном'))});
  const ask=(id,method,params={})=>new Promise((r,j)=>{setTimeout(()=>j(Error('окно не отвечает')),30000).unref();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id===id)r(m.result)});ws.send(JSON.stringify({id,method,params}))});
  const r=await ask(1,'Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`new Promise((r,j)=>{const w=new WebSocket('ws://'+volt.host);w.onopen=()=>w.send('{"t":"list"}');w.onmessage=e=>r(document.title+' '+JSON.parse(e.data).v);w.onerror=()=>j(Error('сервер молчит'))})`});
  if(r.exceptionDetails)bad=r.exceptionDetails.exception?.description||'ошибка на странице';else console.log('Программа запускается:',r.result.value);
  ask(2,'Browser.close').catch(()=>{});await Z(3000);
}catch(e){bad=e.message}
if(p.exitCode===null&&p.pid)try{execSync(`taskkill /T /F /PID ${p.pid}`,{stdio:'ignore'})}catch{}
if(bad){console.error('Программа не прошла проверку:',bad);process.exit(1)}process.exit(0);
