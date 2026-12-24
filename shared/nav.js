import {idx,STEP} from './physics.js';
// A* по сетке; срезать углы у стен нельзя.
export function findPath(m,ax,az,bx,bz,jitter=0){
  ax|=0;az|=0;bx|=0;bz|=0; const s=idx(m,ax,az),e=idx(m,bx,bz); if(s<0||e<0) return null;
  const N=m.W*m.H,g=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),heap=[];
  const push=(f,i)=>{let k=heap.push([f,i])-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
  const pop=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){let c=2*k+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[k][0]<=heap[c][0])break;[heap[c],heap[k]]=[heap[k],heap[c]];k=c}}return r};
  const ok=(a,b)=>b>=0&&m.t[b]!==1&&Math.abs(m.h[b]-m.h[a])<=STEP;
  g[s]=0;push(0,s);
  while(heap.length){
    const i=pop()[1]; if(done[i]) continue; done[i]=1;
    if(i===e){const out=[];for(let k=e;k!==-1;k=from[k])out.push([k%m.W+.5,(k/m.W|0)+.5]);return out.reverse()}
    const x=i%m.W,z=i/m.W|0;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dz) continue; const j=idx(m,x+dx,z+dz); if(j<0||done[j]||!ok(i,j)) continue;
      if(dx&&dz&&!(ok(i,idx(m,x+dx,z))&&ok(i,idx(m,x,z+dz))&&ok(idx(m,x+dx,z),j)&&ok(idx(m,x,z+dz),j))) continue;
      let c=dx&&dz?1.42:1;
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if(!ok(j,idx(m,x+dx+a,z+dz+b))) c+=.35;
      if(jitter) c+=jitter*(.5+.5*Math.sin(x*.21+jitter*40)*Math.cos(z*.19+jitter*70));
      const ng=g[i]+c; if(ng<g[j]){g[j]=ng;from[j]=i;push(ng+Math.hypot(x+dx-bx,z+dz-bz),j)}
    }
  }
  return null;
}
