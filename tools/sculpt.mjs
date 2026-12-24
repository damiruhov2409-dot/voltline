// Лепка персонажей: поля расстояний → сетка, веса костей, затенение щелей. Поза привязки: лицом к +z, руки в стороны.
import {rest} from './rest.mjs';import {simplify} from './simplify.mjs';
export const R=rest(),BI=Object.fromEntries(R.bones.map((n,i)=>[n,i])),J=n=>R.pos[n];
export const mix=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},len=a=>Math.hypot(a[0],a[1],a[2]),add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k),gs=(x,c,s)=>{const q=(x-c)/s;return Math.exp(-q*q)};
const hs=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
export function noise(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);const h=(u,v,w)=>hs(i+u,j+v,k+w);return mix(mix(mix(h(0,0,0),h(1,0,0),a),mix(h(0,1,0),h(1,1,0),a),b),mix(mix(h(0,0,1),h(1,0,1),a),mix(h(0,1,1),h(1,1,1),a),b),c)}
// ---------- примитивы
export const sph=(p,c,r)=>len(sub(p,c))-r;
export const ell=(p,c,r)=>{const x=(p[0]-c[0])/r[0],y=(p[1]-c[1])/r[1],z=(p[2]-c[2])/r[2],k=Math.hypot(x,y,z),g=Math.hypot(x/r[0],y/r[1],z/r[2]);return g<1e-6?-Math.min(...r):k*(k-1)/g};
export const cone=(p,a,b,ra,rb=ra)=>{const ab=sub(b,a),t=cl(dot(sub(p,a),ab)/dot(ab,ab));return len(sub(p,add(a,ab,t)))-mix(ra,rb,t)};
export const rot=(p,c,rx=0,ry=0,rz=0)=>{let[x,y,z]=sub(p,c);if(ry){const s=Math.sin(-ry),k=Math.cos(ry);[x,z]=[x*k+z*s,-x*s+z*k]}if(rx){const s=Math.sin(-rx),k=Math.cos(rx);[y,z]=[y*k-z*s,y*s+z*k]}if(rz){const s=Math.sin(-rz),k=Math.cos(rz);[x,y]=[x*k-y*s,x*s+y*k]}return[x,y,z]};
export const box=(p,h,r=.01)=>{const q=[Math.abs(p[0])-h[0]+r,Math.abs(p[1])-h[1]+r,Math.abs(p[2])-h[2]+r];return Math.hypot(Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0))+Math.min(Math.max(q[0],q[1],q[2]),0)-r};
// труба переменного сечения вдоль оси (0 — x, 1 — y): [t, r1, r2, c1, c2]; степень pw задаёт «квадратность»
export function tube(p,ax,S,pw=2.2,cap=1){
  const t=p[ax],u=ax?p[0]:p[1],v=p[2];let i=0;while(i<S.length-2&&t>S[i+1][0])i++;const a=S[i],b=S[i+1],k=cl((t-a[0])/(b[0]-a[0])),s=k*k*(3-2*k),g=j=>mix(a[j]??0,b[j]??0,s),r1=g(1),r2=g(2),x=(u-g(3))/r1,y=(v-g(4))/r2,q=Math.pow(Math.pow(Math.abs(x),pw)+Math.pow(Math.abs(y),pw),1/pw);
  let d=(q-1)*Math.min(r1,r2)*(q<1?1:1/(1+.0*q));if(cap){const e=Math.max(S[0][0]-t,t-S[S.length-1][0]);d=e>0?Math.hypot(Math.max(d,0),e):Math.max(d,e)}return d}
// ---------- складки ткани: заломы у локтей, коленей и щиколоток, рваные и косые, а не ровные кольца
const ridge=(ph,sh=1.7)=>Math.pow(.5+.5*Math.sin(ph),sh);
export function folds(p,k=1,o={}){
  const[x,y,z]=p,ax=Math.abs(x),sd=x>0?0:7.3;let d=0;const big=(noise(x*9+3,y*9,z*9+sd)-.5)*.0075,m=(f,q=0)=>sm(.36,.66,noise(x*f+q,y*f,z*f+sd));
  if(ax>.17&&y>1.3){const a=Math.atan2(z+.066,y-1.441),n=noise(ax*11,y*8,z*8+sd)*8.5;
    const el=gs(ax,.455,.060)*(o.elbow??1)*(.35+.65*sm(-.4,.7,Math.cos(a-2.2))),cu=gs(ax,.675,.050)*(o.cuff??.9),up=(gs(ax,.265,.06)*.8+.16)*m(13);
    d=(el*ridge(ax*165+n*.8)*.0062+cu*ridge(ax*205+n)*.0046*(.35+.65*m(17,2))+up*ridge(ax*95+a*1.9+n)*.0070)}
  else if(y<.86){const a=Math.atan2(z,ax-.089),n=noise(x*9+sd,y*10,z*9)*8.5;
    const kn=gs(y,.520,.055)*(o.knee??1)*(.25+.75*sm(.2,-.6,Math.sin(a))),an=gs(y,.200,.070)*(o.ankle??1.15)*(.30+.70*m(12,4)),th=(gs(y,.80,.07)*.9+.20)*m(10,1),sh=gs(y,.36,.08)*.35*m(11,6);
    d=kn*ridge(y*150+n*.7)*.0066+an*ridge(y*120+Math.sin(a+.6)*2.6+n)*.0085+th*ridge(y*62+a*1.6*(x>0?1:-1)+n)*.0080+sh*ridge(y*80-a*2.1+n)*.0070}
  else{const n=noise(x*9,y*7,z*9)*8,wa=gs(y,1.07,.055)*(o.waist??.9)*(.35+.65*m(11,3)),ar=gs(y,1.34,.09)*sm(.07,.17,ax)*.9,ot=.18*m(8,5);
    d=wa*ridge(y*100+ax*26+n)*.0072+ar*ridge(y*70+ax*62+n)*.0068+ot*ridge(y*46+x*22+n)*.0080}
  return-(d+big+(noise(x*46,y*46,z*46)-.5)*.0014)*k}
// ---------- веса костей
export function skinW(p,mode='body'){
  const[x,y,z]=p,s=x>=0?'_l':'_r',ax=Math.abs(x),W={},put=(n,w)=>{if(w>.004)W[n]=(W[n]||0)+w};
  if(BI[mode]!=null)return[[BI[mode],1]];
  if(mode==='head'){const n=sm(1.60,1.525,y),c=sm(1.505,1.44,y);put('Head',1-n);put('neck_01',n*(1-c));put('spine_03',n*c);return norm(W)}
  const arm=mode==='torso'||mode==='legs'?0:sm(.145,.235,ax+(y-1.441)*.30)*sm(1.20,1.33,y);
  if(arm>0){const e=sm(.416,.516,ax),h=sm(.752,.778,ax);put('upperarm'+s,arm*(1-e));put('lowerarm'+s,arm*e*(1-h));put('hand'+s,arm*e*h)}
  const T=1-arm,leg=mode==='torso'?sm(.93,.80,y)*.55:sm(.965,.815,y);
  if(leg>0){const L=sm(-.028,.028,x),k=sm(.592,.472,y),f=sm(.135,.085,y),b=sm(.085,.125,z)*sm(.13,.09,y);for(const[q,w]of[['_l',L],['_r',1-L]]){if(w<=0)continue;const m=T*leg*w;put('thigh'+q,m*(1-k));put('calf'+q,m*k*(1-f));put('foot'+q,m*k*f*(1-b));put('ball'+q,m*k*f*b)}}
  const U=T*(1-leg);if(U>0){const a=sm(.975,1.075,y),b=sm(1.10,1.21,y),c=sm(1.22,1.33,y),n=mode==='torso'?0:sm(1.475,1.535,y),h=sm(1.55,1.605,y),v=c*(1-n)*sm(.05,.16,ax)*sm(1.36,1.43,y)*.55;put('pelvis',U*(1-a));put('spine_01',U*a*(1-b));put('spine_02',U*b*(1-c));put('spine_03',U*(c*(1-n)-v));put('clavicle'+s,U*v);put('neck_01',U*n*(1-h));put('Head',U*n*h)}
  return norm(W)}
function norm(W){const l=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4),t=l.reduce((a,q)=>a+q[1],0);return l.map(([n,w])=>[BI[n],w/t])}
// ---------- сетка: разреженный обход блоками, вершины ложатся точно на поверхность
export const grad=(f,p,e=7e-4)=>[0,1,2].map(i=>{const a=[...p],b=[...p];a[i]+=e;b[i]-=e;return(f(a)-f(b))/(2*e)});
export function mesh(fn,lo,hi,h){
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),I=(i,j,k)=>(k*n[1]+j)*n[0]+i,D=new Float32Array(n[0]*n[1]*n[2]),B=6;
  for(let k=0;k<n[2];k+=B)for(let j=0;j<n[1];j+=B)for(let i=0;i<n[0];i+=B){const c=fn([lo[0]+(i+B/2-.5)*h,lo[1]+(j+B/2-.5)*h,lo[2]+(k+B/2-.5)*h]),far=Math.abs(c)>B*h*1.55;for(let w=k;w<Math.min(k+B,n[2]);w++)for(let v=j;v<Math.min(j+B,n[1]);v++)for(let u=i;u<Math.min(i+B,n[0]);u++)D[I(u,v,w)]=far?c:fn([lo[0]+u*h,lo[1]+v*h,lo[2]+w*h])}
  const id=new Map(),P=[],E=[];for(let a=0;a<8;a++)for(let b=0;b<3;b++)if(!(a>>b&1))E.push([a,a|1<<b]);const c=new Float32Array(8);
  for(let k=0;k+1<n[2];k++)for(let j=0;j+1<n[1];j++)for(let i=0;i+1<n[0];i++){let m=0;for(let a=0;a<8;a++){const v=c[a]=D[I(i+(a&1),j+(a>>1&1),k+(a>>2&1))];if(v<0)m|=1<<a}if(!m||m===255)continue;
    let q=[0,0,0],w=0;for(const[a,b]of E){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);for(let x=0;x<3;x++)q[x]+=mix(a>>x&1,b>>x&1,t);w++}let p=[lo[0]+(i+q[0]/w)*h,lo[1]+(j+q[1]/w)*h,lo[2]+(k+q[2]/w)*h];
    for(let z=0;z<2;z++){const g=grad(fn,p),l=dot(g,g)||1,d=cl(-fn(p)/Math.max(l,.3)*.85,-h*.6,h*.6);p=add(p,g,d)}id.set(I(i,j,k),P.length);P.push(p)}
  const F=[];for(let k=1;k+1<n[2];k++)for(let j=1;j+1<n[1];j++)for(let i=1;i+1<n[0];i++){if(!id.has(I(i,j,k))&&!id.has(I(i-1,j-1,k-1)))continue;const s=D[I(i,j,k)]<0;for(let a=0;a<3;a++){const o=[i,j,k];o[a]++;if(s===(D[I(...o)]<0))continue;const u=(a+1)%3,v=(a+2)%3,g=(x,y)=>{const c=[i,j,k];c[u]-=x;c[v]-=y;return id.get(I(...c))},q=[g(0,0),g(1,0),g(1,1),g(0,1)];if(q.some(x=>x==null))continue;if(!s)q.reverse();F.push([q[0],q[1],q[2]],[q[0],q[2],q[3]])}}
  return{P,F,N:P.map(p=>nrm(grad(fn,p,1.1e-3)))}}
// ---------- жёсткие детали: скруглённый ящик, тело вращения, кольцо, лента по поверхности
export function rbox(w,h,d,r=.006,s=2){const H=[w/2,h/2,d/2],P=[],N=[],F=[];r=Math.min(r,w/2.02,h/2.02,d/2.02);const T=[];for(let i=0;i<=s;i++)T.push(-1+i/s*(1-0)*1);const row=[...Array(s+1).keys()].map(i=>[-1,-Math.cos(i/s*Math.PI/2)]).concat([...Array(s+1).keys()].map(i=>[1,Math.sin(i/s*Math.PI/2)]));
  for(let a=0;a<3;a++)for(const q of[-1,1]){const u=(a+1)%3,v=(a+2)%3,o=P.length,m=row.length;for(let j=0;j<m;j++)for(let i=0;i<m;i++){const n=[0,0,0],c=[0,0,0];n[a]=q;const[eu,nu]=row[i],[ev,nv]=row[j];n[u]=nu*(i<=s?Math.cos(0):1);n[v]=nv;const nn=nrm([a===0?q:u===0?tn(nu):tn(nv),a===1?q:u===1?tn(nu):tn(nv),a===2?q:u===2?tn(nu):tn(nv)]);c[a]=q*(H[a]-r);c[u]=eu*(H[u]-r);c[v]=ev*(H[v]-r);P.push(add(c,nn,r));N.push(nn)}
    for(let j=0;j+1<m;j++)for(let i=0;i+1<m;i++){const x=o+j*m+i,y=x+1,z=x+m,w2=z+1;if(q>0)F.push([x,y,w2],[x,w2,z]);else F.push([x,w2,y],[x,z,w2])}}
  return{P,N,F};function tn(k){return k<=-1?-1:k>=1?1:k===0?0:Math.sign(k)*Math.tan(Math.asin(Math.min(.7072,Math.abs(k)*.7072)))}}
export function lathe(S,seg=20){const P=[],N=[],F=[];for(let i=0;i<S.length;i++){const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],n=[b[1]-a[1],a[0]-b[0]],l=Math.hypot(...n)||1;for(let j=0;j<=seg;j++){const t=j/seg*Math.PI*2,c=Math.cos(t),s=Math.sin(t);P.push([S[i][0]*c,S[i][1],S[i][0]*s]);N.push([n[0]/l*c,n[1]/l,n[0]/l*s])}}for(let i=0;i+1<S.length;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;F.push([a,b,a+1],[a+1,b,b+1])}return{P,N,F}}
export const cyl=(r,h,seg=18,b=.0015)=>lathe([[0,-h/2],[r-b,-h/2],[r,-h/2+b],[r,h/2-b],[r-b,h/2],[0,h/2]],seg);
export function torus(R0,r,a=28,b=8,arc=Math.PI*2){const P=[],N=[],F=[];for(let i=0;i<=a;i++){const t=i/a*arc,c=Math.cos(t),s=Math.sin(t);for(let j=0;j<=b;j++){const q=j/b*Math.PI*2,x=Math.cos(q),y=Math.sin(q);P.push([(R0+r*x)*c,(R0+r*x)*s,r*y]);N.push([x*c,x*s,y])}}for(let i=0;i<a;i++)for(let j=0;j<b;j++){const u=i*(b+1)+j,v=u+b+1;F.push([u,v,u+1],[u+1,v,v+1])}return{P,N,F}}
export function ball(r,seg=18,ring=12){const S=[];for(let i=0;i<=ring;i++){const a=-Math.PI/2+i/ring*Math.PI;S.push([Math.cos(a)*r,Math.sin(a)*r])}return lathe(S,seg)}
export function place(g,o=[0,0,0],rx=0,ry=0,rz=0,s=[1,1,1]){const t=q=>{let[x,y,z]=q;if(rz){const a=Math.cos(rz),b=Math.sin(rz);[x,y]=[x*a-y*b,x*b+y*a]}if(rx){const a=Math.cos(rx),b=Math.sin(rx);[y,z]=[y*a-z*b,y*b+z*a]}if(ry){const a=Math.cos(ry),b=Math.sin(ry);[x,z]=[x*a+z*b,-x*b+z*a]}return[x,y,z]};return{P:g.P.map(p=>add(t([p[0]*s[0],p[1]*s[1],p[2]*s[2]]),o)),N:g.N.map(n=>nrm(t([n[0]/s[0],n[1]/s[1],n[2]/s[2]]))),F:g.F}}
// проекция точки на поверхность: along — направление подхода, если точка далеко
export function drop(fn,p,off=0){for(let i=0;i<14;i++){const g=grad(fn,p,1.5e-3),l=Math.max(.3,dot(g,g)),d=fn(p)-off;p=add(p,g,-d/l);if(Math.abs(d)<2e-4)break}return p}
export function band(fn,path,w,t=.0035,o={}){
  const step=o.step||.012,C=[],n=path.length,cr=(a,b,c,d,k)=>[0,1,2].map(i=>.5*(2*b[i]+(c[i]-a[i])*k+(2*a[i]-5*b[i]+4*c[i]-d[i])*k*k+(3*b[i]-a[i]-3*c[i]+d[i])*k*k*k)),at=i=>o.loop?path[(i+n)%n]:path[cl(i,0,n-1)],m=o.loop?n:n-1;
  for(let i=0;i<m;i++){const q=Math.max(1,Math.round(len(sub(at(i+1),at(i)))/step));for(let j=0;j<q;j++)C.push(cr(at(i-1),at(i),at(i+1),at(i+2),j/q))}if(!o.loop)C.push([...path[n-1]]);
  const S=o.free?C:C.map(p=>drop(fn,p,o.off||0)),P=[],N=[],F=[],K=S.length,prof=[[-w/2,-.002],[-w/2,t*.6],[-w/2+t*.45,t],[w/2-t*.45,t],[w/2,t*.6],[w/2,-.002]],pn=[[-1,0],[-.9,.4],[-.3,.95],[.3,.95],[.9,.4],[1,0]];
  S.forEach((p,i)=>{const a=S[o.loop?(i-1+K)%K:Math.max(0,i-1)],b=S[o.loop?(i+1)%K:Math.min(K-1,i+1)],tg=nrm(sub(b,a)),up=o.up?o.up(p):nrm(grad(fn,p,3e-3)),sd=nrm(cross(tg,up)),nn=nrm(cross(sd,tg));prof.forEach(([u,v],j)=>{let q=add(add(p,sd,u),nn,v);if(!o.free&&o.hug!==0){const e=fn(add(p,sd,u))-(o.off||0);q=add(q,nn,-cl(e,-.02,.02))}P.push(q);N.push(nrm(add([sd[0]*pn[j][0],sd[1]*pn[j][0],sd[2]*pn[j][0]],nn,pn[j][1])))})});
  const g=prof.length;for(let i=0;i<(o.loop?K:K-1);i++)for(let j=0;j+1<g;j++){const a=i*g+j,b=((i+1)%K)*g+j;F.push([a,a+1,b],[a+1,b+1,b])}if(!o.loop)for(const[i,f]of[[0,0],[K-1,1]])for(let j=1;j+1<g;j++)F.push(f?[i*g,i*g+j,i*g+j+1]:[i*g,i*g+j+1,i*g+j]);
  return{P,N,F,C:S}}
export function tubeAlong(path,r,seg=8,o={}){const C=[],n=path.length,at=i=>path[cl(i,0,n-1)],cr=(a,b,c,d,k)=>[0,1,2].map(i=>.5*(2*b[i]+(c[i]-a[i])*k+(2*a[i]-5*b[i]+4*c[i]-d[i])*k*k+(3*b[i]-a[i]-3*c[i]+d[i])*k*k*k));for(let i=0;i<n-1;i++)for(let j=0;j<(o.sub||6);j++)C.push(cr(at(i-1),at(i),at(i+1),at(i+2),j/(o.sub||6)));C.push(path[n-1]);const P=[],N=[],F=[];let u=nrm(cross(sub(C[1],C[0]),[.13,.98,.21]));C.forEach((p,i)=>{const t=nrm(sub(C[Math.min(C.length-1,i+1)],C[Math.max(0,i-1)]));u=nrm(add(u,t,-dot(u,t)));const v=cross(t,u),rr=typeof r==='function'?r(i/(C.length-1)):r;for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,q=[0,1,2].map(k=>u[k]*Math.cos(a)+v[k]*Math.sin(a));P.push(add(p,q,rr));N.push(q)}});for(let i=0;i+1<C.length;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;F.push([a,a+1,b],[a+1,b+1,b])}return{P,N,F}}
// ---------- сборка файла агента
export class Sculpt{
  constructor(){this.parts=[];this.solids=[]}
  // слой ткани или брони, заданный полем; hide — поля, под которыми треугольники не нужны
  layer(o){this.parts.push({kind:'sdf',...o});if(o.solid!==false)this.solids.push(o);return o.fn}
  add(mat,slot,g,o={}){this.parts.push({kind:'geo',mat,slot,g,...o})}
  build(){
    const G={},all=p=>{let d=9;for(const s of this.solids){if(p[1]<s.lo[1]-.03||p[1]>s.hi[1]+.03||p[0]<s.lo[0]-.03||p[0]>s.hi[0]+.03)continue;const e=s.fn(p);if(e<d)d=e}return d};
    for(const q of this.parts){
      let g=q.g;if(q.kind==='sdf'){g=mesh(q.fn,q.lo,q.hi,q.h);if(q.hide){const H=q.hide,hid=g.P.map(p=>H.some(f=>f(p)<-(q.under??.004)));g.F=g.F.filter(f=>!(hid[f[0]]&&hid[f[1]]&&hid[f[2]]))}if(q.keep)g.F=g.F.filter(f=>f.some(i=>q.keep(g.P[i])))}
      // повёрнутые грани жёстких деталей смотрят наружу
      else g={...g,F:g.F.map(f=>{const n=cross(sub(g.P[f[1]],g.P[f[0]]),sub(g.P[f[2]],g.P[f[0]])),m=add(add(g.N[f[0]],g.N[f[1]]),g.N[f[2]]);return dot(n,m)<0?[f[0],f[2],f[1]]:f}).filter(f=>!q.hide||!f.every(i=>q.hide.some(h=>h(g.P[i])<-(q.under??.001))))};
      const L0=simplify(g.P,g.F,Math.round(g.F.length*(q.l0??(q.kind==='sdf'?(q.name==='plate'?.20:.31):.62))),q.cost?i=>q.cost(g.P[i]):undefined),L1=q.far===false?[]:simplify(g.P,L0,Math.round(L0.length*(q.l1??.24)));(this.stat??=[]).push([q.name||q.mat+'/'+q.kind,g.F.length,L0.length,L1.length]);
      const key=q.mat+'|'+(q.team??'')+'|'+(q.fp?1:0)+'|'+(q.rgb?1:0),o=G[key]??={mat:q.mat,team:q.team??null,fp:!!q.fp,rgb:!!q.rgb,P:[],N:[],A:[],W:[],C:[],F:[],F1:[]},mp=new Map(),ao=[];
      const big=q.kind==='geo'&&q.bone,W=typeof q.w==='function'?q.w:p=>skinW(p,q.w||'body'),cen=q.kind==='geo'&&q.rigid?W(g.P.reduce((a,p)=>add(a,p,1/g.P.length),[0,0,0])):null;
      for(const[FF,out]of[[L0,o.F],[L1,o.F1]])for(const f of FF){const m=add(add(g.N[f[0]],g.N[f[1]]),g.N[f[2]]).map(Math.abs),a=m[0]>m[1]&&m[0]>m[2]?0:m[1]>m[2]?1:2;const r=f.map(i=>{const k=i*3+a;let v=mp.get(k);if(v==null){v=o.P.length;mp.set(k,v);const p=g.P[i],n=g.N[i];o.P.push(p);o.N.push(n);o.A.push(a);o.W.push(big?[[BI[big],1]]:cen||W(p));
        ao[i]??=(()=>{let s=0;for(const d of[.006,.014,.030])s+=cl(all(add(p,n,d))/d,-.2,1);return cl(.30+.70*Math.pow(cl(s/3),1.1))})();const a8=Math.round((q.flat?1:ao[i])*255);if(q.rgb){const c=q.rgb(p,n);o.C.push([c[0]*255,c[1]*255,c[2]*255,a8])}else o.C.push([typeof q.slot==='function'?q.slot(p,n):q.slot,Math.round(cl(q.tone?q.tone(p,n):.5)*255),0,a8])}return v});out.push(r)}
    }
    return Object.values(G)}
}
export function pack(id,meta,G){
  const bufs=[];let off=0;const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=off;bufs.push(b);off+=b.length;const r=(4-off%4)%4;if(r){bufs.push(Buffer.alloc(r));off+=r}return o};let V=0,Tn=0,T1=0;
  const parts=G.map(o=>{const n=o.P.length,pos=new Int16Array(n*3),nor=new Int8Array(n*4),bi=new Uint8Array(n*4),bw=new Uint8Array(n*4),col=new Uint8Array(n*4);o.P.forEach((p,i)=>{for(let k=0;k<3;k++){pos[i*3+k]=Math.round(p[k]*16e3);nor[i*4+k]=Math.round(cl(o.N[i][k],-1,1)*127)}nor[i*4+3]=o.A[i];let l=255;o.W[i].forEach(([b,w],k)=>{bi[i*4+k]=b;const r=k===o.W[i].length-1?l:Math.min(l,Math.round(w*255));bw[i*4+k]=r;l-=r});for(let k=0;k<4;k++)col[i*4+k]=cl(Math.round(o.C[i][k]),0,255)});
    const IX=n>65535?Uint32Array:Uint16Array,ix=IX.from(o.F.flat()),i1=IX.from(o.F1.flat());V+=n;Tn+=o.F.length;T1+=o.F1.length;return{mat:o.mat,team:o.team,fp:o.fp,rgb:o.rgb,n,pos:put(pos),nor:put(nor),bi:put(bi),bw:put(bw),col:put(col),ix:put(ix),ni:ix.length,i1:put(i1),n1:i1.length,big:n>65535}});
  const h=Buffer.from(JSON.stringify({id,...meta,parts})),pad=(4-(h.length+4)%4)%4,H=Buffer.alloc(4);H.writeUInt32LE(h.length+pad);return{buf:Buffer.concat([H,h,Buffer.alloc(pad,32),...bufs]),V,T:Tn,T1}}
