// node tools/build-agents.mjs [ghost raven …] → public/assets/agents/<id>.bin. Агенты считаются одновременно, по одному потоку на каждого.
import fs from 'node:fs';import os from 'node:os';import {Worker,isMainThread,workerData} from 'node:worker_threads';import {pack} from './sculpt.mjs';
if(isMainThread){
  const all=fs.readdirSync(new URL('./agents',import.meta.url)).filter(f=>f!=='head.mjs'&&f!=='kit.mjs').map(f=>f.replace('.mjs','')),q=process.argv.length>2?process.argv.slice(2):all;fs.mkdirSync('public/assets/agents',{recursive:true});const t=Date.now();
  const run=async()=>{for(let id;id=q.shift();)await new Promise((ok,no)=>new Worker(new URL(import.meta.url),{workerData:id}).on('error',no).on('exit',ok))};
  await Promise.all(Array.from({length:Math.max(1,Math.min(q.length,os.cpus().length-2))},run));console.log('готово за',((Date.now()-t)/1000).toFixed(1),'с');
}else{
  const id=workerData,{S,meta}=(await import(`./agents/${id}.mjs`)).default(),{buf,V,T,T1}=pack(id,meta,S.build());fs.writeFileSync(`public/assets/agents/${id}.bin`,buf);console.log(id,'вершин',V,'треугольников',T,'вдали',T1,(buf.length/1024|0)+' КБ');
}
