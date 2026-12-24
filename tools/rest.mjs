import fs from 'node:fs';
export function rest(file='public/assets/soldier.glb'){const b=fs.readFileSync(file),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),W={};
  const mul=(a,b)=>{const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
  const loc=q=>{if(q.matrix)return q.matrix;const[t,r,s]=[q.translation||[0,0,0],q.rotation||[0,0,0,1],q.scale||[1,1,1]],[x,y,z,w]=r;return[(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,...t,1]};
  const go=(i,m)=>{const q=j.nodes[i],w=mul(m,loc(q));W[q.name]=[w[12],w[13],w[14]];for(const c of q.children||[])go(c,w)};for(const i of j.scenes[0].nodes)go(i,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);return{pos:W,bones:j.skins[0].joints.map(i=>j.nodes[i].name)}}
