// Карта столкновений ножа: строится из самой модели. Каждая часть (корпус, клинок, вторая рукоять) — плоский силуэт с расстояниями и толщиной,
// поэтому прорези, кольцо и изгибы учитываются как есть. По ней пальцы находят касание, а ладонь — просвет.
import * as T from 'three';
const S=.0008,PAD=10,mG=new T.Matrix4().makeRotationY(-Math.PI/2),m0=new T.Matrix4(),m1=new T.Matrix4(),v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
// точное расстояние до ближайшей занятой клетки: проход по строкам, затем по столбцам
function edt(on,nx,ny,near){
  const INF=1e9,g=new Float64Array(nx*ny),src=new Int32Array(nx*ny).fill(-1);
  for(let y=0;y<ny;y++){let l=-1;for(let x=0;x<nx;x++){const i=y*nx+x;if(on[i])l=x;src[i]=l;g[i]=l<0?INF:(x-l)**2}l=-1;for(let x=nx-1;x>=0;x--){const i=y*nx+x;if(on[i])l=x;if(l>=0&&(l-x)**2<g[i]){g[i]=(l-x)**2;src[i]=l}}}
  const out=new Float32Array(nx*ny),V=new Int32Array(ny),Z=new Float64Array(ny+1);
  for(let x=0;x<nx;x++){let k=-1;for(let q=0;q<ny;q++){const f=g[q*nx+x];if(f>=INF)continue;let s=-INF;while(k>=0){const p=V[k],h=g[p*nx+x];s=((f+q*q)-(h+p*p))/(2*q-2*p);if(s<=Z[k])k--;else break}k++;V[k]=q;Z[k]=k?s:-INF;Z[k+1]=INF}
    if(k<0){for(let q=0;q<ny;q++)out[q*nx+x]=1e3;continue}let j=0;for(let q=0;q<ny;q++){while(Z[j+1]<q)j++;const p=V[j];out[q*nx+x]=Math.sqrt((q-p)**2+g[p*nx+x]);if(near)near[q*nx+x]=p*nx+src[p*nx+x]}}
  return out}
function part(tris){ // tris: [x,y,z]*3 подряд
  let a=9,b=9,c=-9,d=-9;for(let i=0;i<tris.length;i+=3){a=Math.min(a,tris[i]);c=Math.max(c,tris[i]);b=Math.min(b,tris[i+1]);d=Math.max(d,tris[i+1])}
  const x0=a-PAD*S,y0=b-PAD*S,nx=Math.ceil((c-a)/S)+2*PAD+1,ny=Math.ceil((d-b)/S)+2*PAD+1,on=new Uint8Array(nx*ny),th=new Float32Array(nx*ny),put=(x,y,z)=>{const i=Math.round((y-y0)/S)*nx+Math.round((x-x0)/S);on[i]=1;const q=Math.abs(z);if(q>th[i])th[i]=q};
  for(let i=0;i<tris.length;i+=9){const[ax,ay,az,bx,by,bz,cx,cy,cz]=tris.subarray(i,i+9),l=Math.max(Math.hypot(bx-ax,by-ay),Math.hypot(cx-ax,cy-ay),Math.hypot(cx-bx,cy-by)),n=Math.min(400,Math.ceil(l/S*1.3)+1);for(let p=0;p<=n;p++)for(let q=0;q<=n-p;q++){const u=p/n,w=q/n,r=1-u-w;put(ax*r+bx*u+cx*w,ay*r+by*u+cy*w,az*r+bz*u+cz*w)}}
  const near=new Int32Array(nx*ny),o=edt(on,nx,ny,near),off=new Uint8Array(nx*ny);for(let i=0;i<off.length;i++)off[i]=on[i]?0:1;const n=edt(off,nx,ny),D=new Float32Array(nx*ny),H=new Float32Array(nx*ny);for(let i=0;i<D.length;i++){D[i]=(o[i]>0?o[i]-.5:.5-n[i])*S;H[i]=th[near[i]]}
  const pts=[];for(let y=0;y<ny;y+=5)for(let x=0;x<nx;x+=5){let k=-1,bd=9;for(let j=0;j<5;j++)for(let q=0;q<5;q++){const X=x+q,Y=y+j;if(X<nx&&Y<ny&&on[Y*nx+X]){const e=Math.abs(q-2)+Math.abs(j-2);if(e<bd){bd=e;k=Y*nx+X}}}if(k>=0)for(const s of[-1,1])pts.push(x0+(k%nx)*S,y0+(k/nx|0)*S,s*th[k])}
  return{x0,y0,nx,ny,D,H,pts,m:new Float64Array(12),k:new T.Matrix4()}}
export class Field{
  constructor(w){
    w.updateMatrixWorld(true);const gun=w.getObjectByName('gun'),inv=gun.matrixWorld.clone().invert(),u={bl:w.getObjectByName('bl'),hb:w.getObjectByName('hb')},L={root:[],bl:[],hb:[]},base={root:inv};for(const n of['bl','hb'])if(u[n])base[n]=u[n].matrixWorld.clone().invert();
    gun.traverse(m=>{if(!m.isMesh||m.userData.soft)return;let n='root',q=m;while(q&&q!==gun){if(q===u.hb){n='hb';break}if(q===u.bl){n='bl';break}q=q.parent}const M=m0.copy(base[n]).multiply(m.matrixWorld).clone(),p=m.geometry.attributes.position,ix=m.geometry.index,N=ix?ix.count:p.count;for(let i=0;i<N;i++){v[0].fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(M);L[n].push(v[0].x,v[0].y,v[0].z)}});
    this.P={};for(const n in L)if(L[n].length)this.P[n]=part(new Float32Array(L[n]));this.L=Object.values(this.P);this.bl=u.bl?.position.clone();this.hb=u.hb?.position.clone();
  }
  // hand — система кисти в осях ножа, K — движение ножа в кисти, a и b — углы частей, gap — запас вокруг подвижных частей
  pose(hand,K,a=0,b=0,gap=0){
    const G=m1.copy(mG).multiply(m0.copy(K).invert()).multiply(hand),set=(p,M,g)=>{const e=M.elements;for(let r=0;r<3;r++)for(let c=0;c<4;c++)p.m[r*4+c]=e[c*4+r];p.k.copy(M);p.g=g};
    set(this.P.root,G,0);if(this.P.bl){const R=new T.Matrix4().makeRotationZ(a).multiply(m0.makeTranslation(-this.bl.x,-this.bl.y,-this.bl.z)).multiply(G);set(this.P.bl,R,gap);if(this.P.hb)set(this.P.hb,new T.Matrix4().makeRotationZ(b).multiply(m0.makeTranslation(-this.hb.x,-this.hb.y,-this.hb.z)).multiply(R),gap)}return this}
  // расстояние от точки в системе кисти до ножа
  at(x,y,z){let best=9;for(const p of this.L){const m=p.m,X=m[0]*x+m[1]*y+m[2]*z+m[3],Y=m[4]*x+m[5]*y+m[6]*z+m[7],Z=Math.abs(m[8]*x+m[9]*y+m[10]*z+m[11]);let i=(X-p.x0)/S,j=(Y-p.y0)/S,e=0;if(i<0){e+=i*i;i=0}else if(i>p.nx-1.001){e+=(i-p.nx+1.001)**2;i=p.nx-1.001}if(j<0){e+=j*j;j=0}else if(j>p.ny-1.001){e+=(j-p.ny+1.001)**2;j=p.ny-1.001}
      const a=i|0,b=j|0,u=i-a,w=j-b,k=b*p.nx+a,D=p.D;let d=(D[k]*(1-u)+D[k+1]*u)*(1-w)+(D[k+p.nx]*(1-u)+D[k+p.nx+1]*u)*w;if(e)d=Math.hypot(d,Math.sqrt(e)*S);const t=Z-p.H[k+(u>.5?1:0)+(w>.5?p.nx:0)],r=(d>0?t>0?Math.hypot(d,t):d:Math.max(t,d))-p.g;if(r<best)best=r}return best}
  // точки поверхности ножа в системе кисти
  *points(){for(const p of this.L){const I=m0.copy(p.k).invert(),q=[];for(let i=0;i<p.pts.length;i+=3){v[0].set(p.pts[i],p.pts[i+1],p.pts[i+2]).applyMatrix4(I);q.push(v[0].x,v[0].y,v[0].z)}yield q}}
}
