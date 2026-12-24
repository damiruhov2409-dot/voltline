// Проверка карт: пути, время подхода, просторность входов, высота проходов, прострелы от точки появления, недостижимые клетки.
// node maps-check.js [id] [-m показать план]
import {MAPS} from './shared/maps.js';import {findPath} from './shared/nav.js';import {sees} from './shared/physics.js';
let bad=0;const only=process.argv.slice(2).filter(a=>a[0]!=='-'),show=process.argv.includes('-m'),fail=t=>{bad++;console.log('  ОШИБКА:',t)};
for(const m of Object.values(MAPS)){if(only.length&&!only.includes(m.id))continue;
  const at=(x,z)=>z*m.W+x,c=r=>[r[0]+r[2]/2|0,r[1]+r[3]/2|0],cells=s=>{const o=[];for(let z=s.z;z<s.z+s.d;z++)for(let x=s.x;x<s.x+s.w;x++)if(m.t[at(x,z)]===0)o.push([x,z]);return o},len=p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l};
  console.log(m.name);const T={};
  for(const[n,sp]of[['атака',m.spawns[0]],['оборона',m.spawns[1]]])for(const s of m.sites){const f=cells(s),mid=f.sort((a,b)=>Math.hypot(a[0]-s.x-s.w/2,a[1]-s.z-s.d/2)-Math.hypot(b[0]-s.x-s.w/2,b[1]-s.z-s.d/2))[0],p=findPath(m,...c(sp),...mid);if(!p){fail(`${n} → ${s.n}: нет пути`);continue}T[n+s.n]=len(p);
    // запасной путь: закрываем узкое место основного и ищем обход
    const M={...m,t:m.t.slice()};let alt=null;const k=p.length*.55|0;for(let r=0;r<9&&k+r<p.length;r++){const[x,z]=p[k+r];if(cells(s).some(q=>Math.hypot(q[0]-x,q[1]-z)<5))break;for(let a=-6;a<=6;a++)for(const[i,j]of[[x|0,(z|0)+a],[(x|0)+a,z|0]]){}}
    for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++){const x=(p[k][0]|0)+a,z=(p[k][1]|0)+b;if(x>0&&z>0&&x<m.W&&z<m.H&&Math.hypot(a,b)<6)M.t[at(x,z)]=1}alt=findPath(M,...c(sp),...mid);
    console.log('  '+(n+' → '+s.n).padEnd(13),T[n+s.n].toFixed(0).padStart(3)+' м,',(T[n+s.n]/5.4).toFixed(1)+' с; обход',alt?len(alt).toFixed(0)+' м':'нет')}
  for(const s of m.sites){const r=T['атака'+s.n]/T['оборона'+s.n];console.log(`  ${s.n}: оборона ближе в ${r.toFixed(2)} раза, места для закладки ${cells(s).length}`);if(r<.65||r>2.8)fail('узел '+s.n+' не сбалансирован по времени');if(cells(s).length<30)fail('на узле мало места')}
  // блок целиком стоит на одной высоте: иначе модель разойдётся со столкновениями
  for(const b of m.boxes){if(m.boxes.some(o=>o!==b&&o.x<b.x+b.w&&b.x<o.x+o.w&&o.z<b.z+b.d&&b.z<o.z+o.d))continue;let lo=1e9,hi=-1e9;for(let z=b.z;z<b.z+b.d;z++)for(let x=b.x;x<b.x+b.w;x++){lo=Math.min(lo,m.h[at(x,z)]);hi=Math.max(hi,m.h[at(x,z)])}if(hi-lo>.05)fail(`блок ${b.k||'ящик'} ${b.x},${b.z} стоит на разных высотах`)}
  const seen=new Uint8Array(m.W*m.H),[sx,sz]=c(m.spawns[0]),q=[at(sx,sz)];seen[q[0]]=1;while(q.length){const i=q.pop();for(const d of[1,-1,m.W,-m.W]){const j=i+d;if(!seen[j]&&m.t[j]!==1&&Math.abs(m.h[j]-m.h[i])<=.55){seen[j]=1;q.push(j)}}}
  let lost=0,low=0,open=0;for(let i=0;i<seen.length;i++){if(m.t[i]===0||m.t[i]===3){open++;if(!seen[i])lost++;if(m.c[i]<99&&m.c[i]-m.h[i]<2.35)low++}}if(lost)fail('недостижимо клеток '+lost);if(low)fail('низкий потолок, клеток '+low);
  const roof=[...m.c].filter((c,i)=>c<99&&m.t[i]!==1).length;console.log(`  открытых клеток ${open}, под крышей ${(roof/open*100).toFixed(0)}%`);
  // с точки появления не видно ни врага, ни узлов
  const E=r=>[[r[0]+.5,r[1]+.5],[r[0]+r[2]-.5,r[1]+.5],[r[0]+.5,r[1]+r[3]-.5],[r[0]+r[2]-.5,r[1]+r[3]-.5],[r[0]+r[2]/2,r[1]+r[3]/2]].map(([x,z])=>[x,m.h[at(x|0,z|0)]+1.6,z]);let los=0;for(const a of E(m.spawns[0]))for(const b of E(m.spawns[1]))if(sees(m,a,b))los++;if(los)fail('точки появления видят друг друга');
  for(const[n,sp]of[['атаки',0],['обороны',1]])for(const a of E(m.spawns[sp])){const i=at(a[0]|0,a[2]|0);if(m.t[i]!==0)fail('точка появления '+n+' занята')}
  for(const[n,r]of[['атаки',m.spawns[0]],['обороны',m.spawns[1]]]){let b=0;for(let z=r[1];z<r[1]+r[3];z++)for(let x=r[0];x<r[0]+r[2];x++)if(m.t[at(x,z)]!==0)b++;if(b)fail(`зона появления ${n}: занято клеток ${b}`)}
  // самые длинные прострелы
  const L=[];for(let k=0;k<open;k+=1){}let mx=0,sum=0,cnt=0;const pts=[];for(let z=1;z<m.H;z+=2)for(let x=1;x<m.W;x+=2)if(m.t[at(x,z)]===0)pts.push([x+.5,m.h[at(x,z)]+1.6,z+.5]);for(let i=0;i<pts.length;i+=3)for(let j=i+1;j<pts.length;j+=3){const d=Math.hypot(pts[i][0]-pts[j][0],pts[i][2]-pts[j][2]);if(d>18&&sees(m,pts[i],pts[j])){cnt++;sum+=d;if(d>mx){mx=d;L[0]=[pts[i],pts[j]]}}}
  console.log(`  самый длинный прострел ${mx.toFixed(0)} м${L[0]?' ('+L[0].map(p=>(p[0]|0)+','+(p[2]|0)).join(' — ')+')':''}`);if(mx>75)fail('слишком длинный прострел');
  if(show)for(let z=0;z<m.H;z++)console.log(String(z).padStart(2)+' '+[...Array(m.W)].map((_,x)=>{const i=at(x,z);return m.t[i]===2?'o':m.t[i]===3?'/':m.t[i]===1?'#':m.sites.some(s=>x>=s.x&&x<s.x+s.w&&z>=s.z&&z<s.z+s.d)?'x':m.c[i]<99?'=':m.h[i]<0?'.':' '}).join(''));
}
console.log(bad?'Ошибок: '+bad:'Карты в порядке');process.exit(bad?1:0);
