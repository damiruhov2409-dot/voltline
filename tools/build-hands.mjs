// Кисть в перчатке: поле расстояний по костям скелета → сетка (surface nets) → веса костей.
// node tools/build-hands.mjs → public/assets/hands.json. Оси: x вдоль пальцев от запястья, y вверх от ладони, z к большому пальцу (метры, поза привязки).
import fs from 'node:fs';
const V=(...a)=>a,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a),nrm=a=>{const l=len(a)||1;return a.map(x=>x/l)},mix=(a,b,k)=>a+(b-a)*k,cl=x=>x<0?0:x>1?1:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const F={ // суставы и радиусы
  index:{p:[V(.1199,-.002,.0309),V(.1606,-.002,.0309),V(.1954,-.002,.0309),V(.2255,-.002,.0309)],r:[.0121,.0110,.0100,.0086]},
  middle:{p:[V(.1216,.0004,.0052),V(.1639,.0004,.0032),V(.1978,.0004,.0017),V(.2322,.0004,.0001)],r:[.0123,.0113,.0103,.0088]},
  ring:{p:[V(.1191,.0001,-.0171),V(.1584,.0001,-.0185),V(.1893,.0001,-.0196),V(.2211,.0001,-.0208)],r:[.0117,.0107,.0097,.0083]},
  pinky:{p:[V(.1077,-.0016,-.0408),V(.1479,-.0016,-.0435),V(.1755,-.0016,-.0454),V(.2036,-.0016,-.0473)],r:[.0105,.0095,.0086,.0074]},
  thumb:{p:[V(.0273,-.0228,.0336),V(.0615,-.042,.0513),V(.1005,-.0639,.0715),V(.133,-.0821,.0883)],r:[.0165,.0133,.0119,.0095]},
};
const FN=Object.keys(F),smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const cone=(p,a,b,ra,rb)=>{const ab=sub(b,a),t=cl(dot(sub(p,a),ab)/dot(ab,ab));return[len(sub(p,add(a,ab,t)))-mix(ra,rb,t),t]};
const ell=(p,c,r)=>{const q=[(p[0]-c[0])/r[0],(p[1]-c[1])/r[1],(p[2]-c[2])/r[2]],k=len(q),g=len([q[0]/r[0],q[1]/r[1],q[2]/r[2]]);return g<1e-6?-Math.min(...r):k*(k-1)/g};
const rbox=(p,c,h,r)=>{const q=[0,1,2].map(i=>Math.abs(p[i]-c[i])-h[i]+r);return len(q.map(x=>Math.max(x,0)))+Math.min(Math.max(...q),0)-r};
function finger(p,n){const f=F[n];let d=9,s=0,acc=0;for(let i=0;i<3;i++){const a=f.p[i],b=i===2?add(f.p[3],nrm(sub(f.p[3],a)),-f.r[3]*.55):f.p[i+1],[e,t]=cone(p,a,b,f.r[i],f.r[i+1]);if(e<d){d=e;s=i+t}acc=0}
  // подушечки снизу и суставы сверху
  const th=n==='thumb';for(let i=0;i<3;i++){const c=[0,1,2].map(k=>mix(f.p[i][k],f.p[i+1][k],i===2?.5:.52));if(!th)d=smin(d,ell(p,add(c,[0,-1,0],.0035),[(i===2?.011:.014),f.r[i+1]*.95,f.r[i+1]*.95]),.004);if(i&&!th)d=smin(d,ell(p,add(f.p[i],[0,1,0],.0016),[.009,f.r[i]*.98,f.r[i]*.98]),.004)}
  return[d,s]}
function palm(p){
  let d=9;const w=[[.022,0,.017],[.02,.001,.006],[.02,.0005,-.006],[.02,-.001,-.017]];['index','middle','ring','pinky'].forEach((n,i)=>{const f=F[n],[e]=cone(p,w[i],f.p[0],.0125,f.r[0]*1.06);d=i?smin(d,e,.013):e});
  d=smin(d,rbox(p,[.062,-.006,-.004],[.042,.0125,.031],.011),.012);
  d=smin(d,cone(p,[.012,-.012,.02],add(F.thumb.p[1],[0,0,0]),.0165,.0142)[0],.018); // тенар
  d=smin(d,ell(p,[.044,-.0145,-.029],[.036,.0125,.0145]),.012); // гипотенар
  d=smin(d,ell(p,[.100,-.0085,-.004],[.018,.0098,.038]),.01); // подушка у пальцев
  d=smin(d,cone(p,[.075,-.018,.036],[.098,-.006,.034],.0085,.0095)[0],.02); // перепонка большого пальца
  const ax=Math.max(-.066-p[0],p[0]-.018),e=(Math.hypot(p[1]/.0195,p[2]/.0275)-1)*.0195;d=smin(d,ax>0?Math.hypot(Math.max(e,0),ax):Math.max(e,ax),.014);return d}
export function field(p){const pl=palm(p);let d=pl,id=0,s=0;for(let i=0;i<5;i++){const n=FN[i],[e,t]=finger(p,n),u=smin(pl,e,n==='thumb'?.016:.0075);if(u<d||e<d+1e-9&&e<pl){d=Math.min(d,u);if(e<pl+.004){id=i+1;s=t}}}return[d,id,s]}
const sdf=p=>field(p)[0];
function mesh(fn,lo,hi,h){
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),I=(i,j,k)=>(k*n[1]+j)*n[0]+i,D=new Float32Array(n[0]*n[1]*n[2]),at=(i,j,k)=>[lo[0]+i*h,lo[1]+j*h,lo[2]+k*h];
  for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)D[I(i,j,k)]=fn(at(i,j,k));
  const id=new Int32Array(D.length).fill(-1),P=[];const E=[];for(let a=0;a<8;a++)for(let b=0;b<3;b++)if(!(a>>b&1))E.push([a,a|1<<b]);
  for(let k=0;k+1<n[2];k++)for(let j=0;j+1<n[1];j++)for(let i=0;i+1<n[0];i++){const c=[];let m=0;for(let a=0;a<8;a++){const v=D[I(i+(a&1),j+(a>>1&1),k+(a>>2&1))];c.push(v);if(v<0)m|=1<<a}if(!m||m===255)continue;
    let q=[0,0,0],w=0;for(const[a,b]of E){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);for(let x=0;x<3;x++)q[x]+=mix(a>>x&1,b>>x&1,t);w++}let p=[lo[0]+(i+q[0]/w)*h,lo[1]+(j+q[1]/w)*h,lo[2]+(k+q[2]/w)*h];
    for(let z=0;z<3;z++){const g=grad(fn,p),l=dot(g,g)||1;p=add(p,g,-fn(p)/Math.max(l,.25)*.8)}id[I(i,j,k)]=P.length;P.push(p)}
  const T=[];for(let k=1;k+1<n[2];k++)for(let j=1;j+1<n[1];j++)for(let i=1;i+1<n[0];i++){const s=D[I(i,j,k)]<0;for(let a=0;a<3;a++){const o=[i,j,k];o[a]++;if(s===(D[I(...o)]<0))continue;const u=(a+1)%3,v=(a+2)%3,g=(x,y)=>{const c=[i,j,k];c[u]-=x;c[v]-=y;return id[I(...c)]},q=[g(0,0),g(1,0),g(1,1),g(0,1)];if(q.some(x=>x<0))continue;if(!s)q.reverse();T.push(q[0],q[1],q[2],q[0],q[2],q[3])}}
  return{P,T}}
const grad=(fn,p,e=6e-4)=>[0,1,2].map(i=>{const a=[...p],b=[...p];a[i]+=e;b[i]-=e;return(fn(a)-fn(b))/(2*e)});
const BN=['hand','lowerarm',...FN.flatMap(f=>[1,2,3].map(i=>`${f}_0${i}`))];
function weights(p){
  const pl=palm(p),W={};let bn=-1,bd=9,bs=0;FN.forEach((n,i)=>{const[d,s]=finger(p,n);if(d<bd){bd=d;bn=i;bs=s}});const f=F[FN[bn]],th=FN[bn]==='thumb',put=(n,w)=>{if(w>.002)W[n]=(W[n]||0)+w};
  const ax=nrm(sub(f.p[1],f.p[0])),s0=dot(sub(p,f.p[0]),ax),m=th?sm(.012,-.006,bd-pl)*sm(-.012,.022,s0):sm(.007,-.004,bd-pl)*sm(-.010,.011,s0+(p[1]>0?.003:-.002));const lw=sm(.016,-.040,p[0])*.92;put('hand',(1-m)*(1-lw));put('lowerarm',(1-m)*lw);
  const j=i=>{const a=nrm(sub(f.p[i+1],f.p[i-1]));return sm(-.0068,.0068,dot(sub(p,f.p[i]),a))},a=j(1),b=j(2);put(FN[bn]+'_01',m*(1-a));put(FN[bn]+'_02',m*a*(1-b));put(FN[bn]+'_03',m*a*b);
  const l=Object.entries(W).sort((x,y)=>y[1]-x[1]).slice(0,4),t=l.reduce((a,x)=>a+x[1],0);return l.map(([n,w])=>[BN.indexOf(n),w/t])}
function bake(fn,lo,hi,h,rigid){
  const{P,T}=mesh(fn,lo,hi,h),N=P.map(p=>nrm(grad(fn,p,9e-4)));// разрез развёртки: тыльная сторона и ладонь
  const key=new Map(),vs=[],ix=[];for(let i=0;i<T.length;i+=3){const t=[T[i],T[i+1],T[i+2]],side=N[t[0]][1]+N[t[1]][1]+N[t[2]][1]<-.45?1:0;for(const v of t){const k=v*2+side;if(!key.has(k)){key.set(k,vs.length);vs.push([v,side])}ix.push(key.get(k))}}
  const n=vs.length,pos=new Int16Array(n*3),nor=new Int8Array(n*3),uv=new Uint16Array(n*2),bi=new Uint8Array(n*4),bw=new Uint8Array(n*4),tt=new Uint8Array(n*2),ao=new Uint8Array(n);
  vs.forEach(([v,side],i)=>{const p=P[v],q=N[v];for(let k=0;k<3;k++){pos[i*3+k]=Math.round(p[k]*1e5);nor[i*3+k]=Math.round(q[k]*127)}uv[i*2]=cl((p[0]+.075)/.325)*65535;uv[i*2+1]=(cl((p[2]+.07)/.18)*.5+side*.5)*65535;
    const w=rigid?rigid(p):weights(p);let left=255;w.forEach(([b,x],k)=>{bi[i*4+k]=b;const r=k===w.length-1?left:Math.round(x*255);bw[i*4+k]=r;left-=r});const[,id,s]=field(p);tt[i*2]=id;tt[i*2+1]=Math.round(s/3*255);let o=0;for(const d of[.003,.007,.013])o+=cl(sdf(add(p,q,d))/d);ao[i]=Math.round(255*Math.pow(o/3,1.2))});
  const b=a=>Buffer.from(a.buffer).toString('base64');console.log('вершин',n,'треугольников',ix.length/3);return{n,pos:b(pos),nor:b(nor),uv:b(uv),bi:b(bi),bw:b(bw),t:b(tt),ao:b(ao),ix:b(Uint16Array.from(ix)),big:n>65535}}
// накладка на костяшки и пластины на первых фалангах
const K=['index','middle','ring','pinky'];
const guard=p=>{let d=9;for(const n of K){const f=F[n],c=add(f.p[0],[-.004,f.r[0]*.92,0]);d=smin(d,ell(p,c,[.0155,.0062,f.r[0]*.98]),.006)}const pl=sdf(p);return Math.max(d,-(pl-.0002),pl-.0062)};
const plates=p=>{let d=9;for(const n of K){const f=F[n],c=[0,1,2].map(k=>mix(f.p[0][k],f.p[1][k],.56));d=Math.min(d,rbox(p,add(c,[0,1,0],f.r[1]*.9),[.0105,.006,f.r[1]*.66],.003))}const pl=sdf(p);return Math.max(d,-(pl-.0002),pl-.0032)};
const near=q=>p=>{let b=0,bd=9;K.forEach((n,i)=>{const d=Math.abs(p[2]-F[n].p[0][2]);if(d<bd){bd=d;b=i}});return[[BN.indexOf(K[b]+'_01'),1]]};
const out={bones:BN,joints:Object.fromEntries(FN.map(n=>[n,F[n]])),hand:bake(sdf,[-.074,-.098,-.064],[.242,.024,.104],.002),guard:bake(guard,[.09,-.02,-.058],[.145,.03,.05],.0013,p=>[[0,1]]),plates:bake(plates,[.118,-.02,-.06],[.17,.03,.05],.0013,near())};
fs.writeFileSync('public/assets/hands.json',JSON.stringify(out));console.log((fs.statSync('public/assets/hands.json').size/1024|0)+' КБ');
