// Проверка моделей агентов: файл читается, номера вершин в пределах, веса костей в сумме 255, рост и размах в пределах человека. node tools/agent-check.mjs
import fs from 'node:fs';import assert from 'node:assert';import {AGENTS} from '../shared/items.js';
const AR={b:Int8Array,B:Uint8Array,h:Int16Array,H:Uint16Array,I:Uint32Array,f:Float32Array};
for(const id of Object.keys(AGENTS)){const f=fs.readFileSync(`public/assets/agents/${id}.bin`),b=f.buffer.slice(f.byteOffset,f.byteOffset+f.length),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),get=([o,t,c])=>new AR[t](b,4+n+o,c),T=[];
  for(const l of h.lod){let tr=0;for(const d of [l].flat().flatMap(x=>x.p?[x]:Object.values(x).flat().filter(y=>y?.p))){const p=get(d.p),ix=get(d.ix);tr+=ix.length/3;for(const i of ix)assert(i<d.n,id+': номер вершины вне сетки');let lo=9,hi=-9,w=0;for(let i=0;i<d.n;i++){const y=p[i*3+1]*d.q;lo=Math.min(lo,y);hi=Math.max(hi,y);w=Math.max(w,Math.hypot(p[i*3]*d.q,p[i*3+2]*d.q))}assert(lo>-.08&&hi<2.05&&w<1.1,id+': размеры '+[lo,hi,w]);
    if(d.bw){const s=get(d.bw);for(let i=0;i<d.n;i++)assert.equal(s[i*4]+s[i*4+1]+s[i*4+2]+s[i*4+3],255,id+': веса')}}T.push(tr)}
  assert(T[0]>T[1]&&T[1]>T[2]&&T[2]>500,id+': подробности '+T);assert.equal(h.pal.length,2,id+': нет цветов команд');console.log(id.padEnd(9),'треугольников',T.join(' / '))}
console.log('Модели агентов в порядке');
