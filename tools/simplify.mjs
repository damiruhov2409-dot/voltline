// Упрощение сетки схлопыванием рёбер по квадрикам. Вершины только убираются, поэтому уровни детализации делят один набор вершин.
// P — точки, F — треугольники, target — сколько оставить, cost(i) — множитель важности вершины.
export function simplify(P,F,target,cost=()=>1){
  const n=P.length;if(F.length<=target)return F;
  // одинаковые точки (швы) считаются одной вершиной
  const key=new Map(),W=new Int32Array(n);for(let i=0;i<n;i++){const p=P[i],k=Math.round(p[0]*2e5)+','+Math.round(p[1]*2e5)+','+Math.round(p[2]*2e5);const v=key.get(k);if(v==null)key.set(k,i);W[i]=v??i}
  let T=F.map(f=>[W[f[0]],W[f[1]],W[f[2]]]).filter(t=>t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2]);
  const Q=new Float64Array(n*10),adj=Array.from({length:n},()=>null);
  const nr=t=>{const a=P[t[0]],b=P[t[1]],c=P[t[2]],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];return[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]};
  const plane=(i,a,b,c,d,w)=>{const o=i*10;Q[o]+=w*a*a;Q[o+1]+=w*a*b;Q[o+2]+=w*a*c;Q[o+3]+=w*a*d;Q[o+4]+=w*b*b;Q[o+5]+=w*b*c;Q[o+6]+=w*b*d;Q[o+7]+=w*c*c;Q[o+8]+=w*c*d;Q[o+9]+=w*d*d};
  const edges=new Map(),ek=(a,b)=>a<b?a*n+b:b*n+a;
  T.forEach((t,i)=>{const m=nr(t),l=Math.hypot(...m);if(l<1e-14)return;const a=m[0]/l,b=m[1]/l,c=m[2]/l,p=P[t[0]],d=-(a*p[0]+b*p[1]+c*p[2]);for(const v of t){plane(v,a,b,c,d,l*.5);(adj[v]??=[]).push(i)}for(let k=0;k<3;k++){const e=ek(t[k],t[(k+1)%3]);edges.set(e,(edges.get(e)||0)+1)}});
  // край сетки держит форму
  T.forEach(t=>{const m=nr(t),l=Math.hypot(...m)||1;for(let k=0;k<3;k++){const u=t[k],v=t[(k+1)%3];if(edges.get(ek(u,v))!==1)continue;const a=P[u],b=P[v],e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...e)||1,q=[e[1]*m[2]-e[2]*m[1],e[2]*m[0]-e[0]*m[2],e[0]*m[1]-e[1]*m[0]],r=Math.hypot(...q)||1,x=q[0]/r,y=q[1]/r,z=q[2]/r,d=-(x*a[0]+y*a[1]+z*a[2]);plane(u,x,y,z,d,L*L*4);plane(v,x,y,z,d,L*L*4)}});
  const err=(o,u,p)=>{const q=i=>Q[o*10+i]+Q[u*10+i],[x,y,z]=p;return q(0)*x*x+2*q(1)*x*y+2*q(2)*x*z+2*q(3)*x+q(4)*y*y+2*q(5)*y*z+2*q(6)*y+q(7)*z*z+2*q(8)*z+q(9)};
  // куча
  const H=[],ver=new Uint32Array(n),dead=new Uint8Array(n),td=new Uint8Array(T.length);const up=i=>{const x=H[i];while(i){const p=i-1>>1;if(H[p][0]<=x[0])break;H[i]=H[p];i=p}H[i]=x},down=i=>{const x=H[i],m=H.length;for(;;){let c=i*2+1;if(c>=m)break;if(c+1<m&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=x[0])break;H[i]=H[c];i=c}H[i]=x},push=e=>{H.push(e);up(H.length-1)},pop=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;down(0)}return t};
  const cand=(a,b)=>{const L=Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1],P[a][2]-P[b][2]),e1=err(a,b,P[a])*cost(b),e2=err(a,b,P[b])*cost(a),reg=L*L*L*L*2e-3;e1<=e2?push([Math.max(e1,0)+reg,a,b,ver[a],ver[b]]):push([Math.max(e2,0)+reg,b,a,ver[b],ver[a]])};
  for(const e of edges.keys())cand(Math.floor(e/n),e%n);
  let left=T.length;const near=v=>{const s=new Set();for(const i of adj[v]||[])if(!td[i])for(const q of T[i])if(q!==v)s.add(q);return s};
  while(left>target&&H.length){const[,a,b,va,vb]=pop();if(dead[a]||dead[b]||ver[a]!==va||ver[b]!==vb)continue;
    // b уходит в a: связность и отсутствие выворота
    const na=near(a),nb=near(b);let c=0;for(const x of nb)if(na.has(x))c++;if(c>2)continue;let bad=false;for(const i of adj[b]){if(td[i])continue;const t=T[i];if(t.includes(a))continue;const m=nr(t),t2=t.map(v=>v===b?a:v),k=nr(t2),l1=Math.hypot(...m),l2=Math.hypot(...k);if(l2<1e-13||(m[0]*k[0]+m[1]*k[1]+m[2]*k[2])<.35*l1*l2){bad=true;break}}if(bad)continue;
    for(const i of adj[b]){if(td[i])continue;const t=T[i];if(t.includes(a)){td[i]=1;left--;continue}T[i]=t.map(v=>v===b?a:v);adj[a].push(i)}
    dead[b]=1;for(let k=0;k<10;k++)Q[a*10+k]+=Q[b*10+k];ver[a]++;adj[a]=adj[a].filter(i=>!td[i]);adj[b]=null;for(const x of near(a))cand(a,x)}
  return T.filter((_,i)=>!td[i])}
