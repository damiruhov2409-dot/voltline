// Проверка моделей агентов: веса костей в сумме 255, вершины без дыр в числах, голова и корпус в пределах зон попадания сервера (в стойке привязки), обе стороны отличаются.
import fs from 'node:fs';import assert from 'node:assert';import {AGENTS} from '../shared/items.js';
for(const id of Object.keys(AGENTS)){const b=fs.readFileSync(`public/assets/agents/${id}.bin`),n=b.readUInt32LE(0),h=JSON.parse(b.subarray(4,4+n)),o=4+n;let V=0,Tr=0,bad=0,hd=0,hdOut=0,bt=0,bo=0;const teams=[0,0],mats=new Set();
  for(const p of h.parts){mats.add(p.mat);V+=p.n;Tr+=p.ni/3;if(p.team!=null)teams[p.team]+=p.ni/3;const P=(i,k)=>b.readInt16LE(o+p.pos+(i*3+k)*2)/16e3;
    for(let i=0;i<p.n;i++){let s=0;for(let k=0;k<4;k++)s+=b[o+p.bw+i*4+k];if(s!==255)bad++;const x=P(i,0),y=P(i,1),z=P(i,2);if(p.mat==='skin'&&y>1.62){hd++;if(Math.hypot(x,y-1.700,z-.018)>.17)hdOut++}if(y>.85&&y<1.33&&Math.abs(x)<.35&&p.mat==='cloth'){bt++;if(Math.hypot(x,z)>.30)bo++}}
    const m=p.big?4:2;for(let i=0;i<p.ni;i++){const v=m===4?b.readUInt32LE(o+p.ix+i*4):b.readUInt16LE(o+p.ix+i*2);if(v>=p.n)bad++}}
  assert.equal(bad,0,id+': повреждённые данные');assert(hd&&hdOut===0,id+': лицо вне зоны головы');assert(bo/bt<.02,id+': корпус шире зоны попадания '+(bo/bt));assert(teams[0]>60&&teams[1]>60,id+': нет отличий команд');assert.notDeepEqual(h.pal[0],h.pal[1]);assert.equal(h.pal[0].length,h.pal[1].length);
  console.log(id.padEnd(9),'вершин',V,'треугольников',Tr,'материалов',mats.size,'отличия команд',teams.join('/'))}
console.log('Модели агентов в порядке');
