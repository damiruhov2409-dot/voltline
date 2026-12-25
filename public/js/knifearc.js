// Удары ножом задаются дугой в пространстве камеры: где кисть и куда смотрит клинок. Отсюда считаются предплечье, его разворот, сгиб и отклонение запястья —
// поэтому сустав никогда не «едет по прямой», а работает так, как нужно для этой дуги. Один и тот же приём годится любому ножу: хват учитывается сам.
import * as T from 'three';import {handState,sample} from './viewmodel.js';import {viewOf,gripOf,knifeAxes,HOLD} from './models.js';import {handFrom,LIM} from './hands.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),AX=V(1,0,0),VM0={x:0,y:0,z:0},HZ=60,sm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
// кубический сплайн с непрерывным ускорением, на концах скорость ноль: движение нигде не замирает на ключах
export function spline(ts,ys){
  const n=ts.length,a=new Float64Array(n),b=new Float64Array(n),c=new Float64Array(n),r=new Float64Array(n),m=new Float64Array(n);b[0]=b[n-1]=1;
  for(let i=1;i<n-1;i++){const h0=ts[i]-ts[i-1],h1=ts[i+1]-ts[i];a[i]=1/h0;b[i]=2*(1/h0+1/h1);c[i]=1/h1;r[i]=3*((ys[i]-ys[i-1])/(h0*h0)+(ys[i+1]-ys[i])/(h1*h1))}
  for(let i=1;i<n;i++){const w=a[i]/b[i-1];b[i]-=w*c[i-1];r[i]-=w*r[i-1]}m[n-1]=r[n-1]/b[n-1];for(let i=n-2;i>=0;i--)m[i]=(r[i]-c[i]*m[i+1])/b[i];
  return t=>{if(t<=ts[0])return ys[0];if(t>=ts[n-1])return ys[n-1];let i=1;while(ts[i]<t)i++;const h=ts[i]-ts[i-1],k=(t-ts[i-1])/h,k2=k*k,k3=k2*k;return ys[i-1]*(2*k3-3*k2+1)+m[i-1]*h*(k3-2*k2+k)+ys[i]*(3*k2-2*k3)+m[i]*h*(k3-k2)}}
const v3=(ts,l)=>{const f=[0,1,2].map(k=>spline(ts,l.map(v=>v[k])));return t=>V(f[0](t),f[1](t),f[2](t))};
// решить систему 5×5 (Холецкий не нужен: матрица мала и хорошо обусловлена)
function solve5(A,b){const n=5;for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];for(let j=i+1;j<n;j++){const f=A[j][i]/A[i][i];for(let k=i;k<n;k++)A[j][k]-=f*A[i][k];b[j]-=f*b[i]}}for(let i=n-1;i>=0;i--){for(let k=i+1;k<n;k++)b[i]-=A[i][k]*b[k];b[i]/=A[i][i]}return b}
// arc: [[t, кисть [вправо,вверх,назад] от покоя, клинок — направление в осях камеры, лезвие — куда смотрит (можно не задавать)],…]; null вместо кисти и клинка — поза покоя
export function solveArc(id,tr){
  const view=viewOf(id,'melee'),h=HOLD[id],rq=gripOf(id).q.clone().invert(),B0=V(0,0,h.rev?1:-1),E0=V(0,-1,0),H=knifeAxes(id,handState(view,VM0,null)),bR=B0.clone().applyQuaternion(H.q),eR=E0.clone().applyQuaternion(H.q),w0=V(...view.w),K=tr.arc,ts=K.map(k=>k[0]);
  const P=v3(ts,K.map(k=>k[1]||[0,0,0])),dir=v3(ts,K.map(k=>k[2]?V(...k[2]).normalize().toArray():bR.toArray())),ed=v3(ts,K.map(k=>(k[3]?V(...k[3]).normalize():eR).toArray())),ARM=w0.distanceTo(V(...view.e));
  const n=Math.round(tr.d*HZ),N0=w0.clone().sub(V(...view.e)).normalize(),yp=v=>[Math.atan2(v.x,-v.z),Math.asin(v.y)],toN=(y,p)=>V(Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)),r0=yp(N0),rest=[r0[0],r0[1],view.fr,view.wf,view.wd],LO=[0,0,0,-LIM.ex,-LIM.ul],HI=[0,0,0,LIM.fl,LIM.ra];
  const out={px:[],py:[],pz:[],ex:[],ey:[],ez:[],fr:[],wf:[],wd:[]};let x=rest.slice();const S=[];
  for(let j=0;j<=n;j++){const t=Math.min(tr.d,j/HZ),p=P(t),b=dir(t).normalize(),e=ed(t);e.addScaledVector(b,-e.dot(b)).normalize();const w=w0.clone().add(p),Nn=w.clone().sub(V(view.e[0]+p.x*.35,view.e[1]+p.y*.35,view.e[2]+p.z*.35)).normalize(),nn=yp(Nn),px=x.slice(),q=new T.Quaternion(),far=1-sm(0,.05,Math.min(t,tr.d-t)); // у краёв поза обязана совпасть с покоем
    const gt=sample({c:tr.c},t).gt||0,Bt=B0.clone().applyAxisAngle(AX,gt),Et=E0.clone().applyAxisAngle(AX,gt);
    const res=x=>{q.copy(handFrom(-1,toN(x[0],x[1]),x[2],x[3],x[4])).multiply(rq);const B=Bt.clone().applyQuaternion(q),E=Et.clone().applyQuaternion(q),R=[(B.x-b.x)*3,(B.y-b.y)*3,(B.z-b.z)*3,(E.x-e.x)*.5,(E.y-e.y)*.5,(E.z-e.z)*.5,(x[0]-nn[0])*1.5,(x[1]-nn[1])*1.5,(x[2]-view.fr)*.05,(x[3]-view.wf)*.16,(x[4]-view.wd)*.16];
      for(const k of[3,4]){const o=x[k]>HI[k]*.95?x[k]-HI[k]*.95:x[k]<LO[k]*.95?x[k]-LO[k]*.95:0;R.push(o*5)}R.push(x[2]>1.7?(x[2]-1.7)*3:x[2]<-1.7?(x[2]+1.7)*3:0);for(let k=0;k<5;k++)R.push((x[k]-px[k])*.35,(x[k]-rest[k])*far*3);return R};
    let r=res(x),c=r.reduce((s,v)=>s+v*v,0),mu=.02;for(let it=0;it<14;it++){const J=[];for(let k=0;k<5;k++){const y=x.slice();y[k]+=1e-4;const q=res(y);J.push(q.map((v,i)=>(v-r[i])/1e-4))}
      const A=J.map((a,i)=>J.map((b,k)=>a.reduce((s,v,m)=>s+v*b[m],0)+(i===k?mu:0))),g=J.map(a=>-a.reduce((s,v,m)=>s+v*r[m],0)),dx=solve5(A,g),y=x.map((v,k)=>v+Math.max(-.4,Math.min(.4,dx[k]))),ry=res(y),cy=ry.reduce((s,v)=>s+v*v,0);if(cy<c){const st=c-cy;x=y;r=ry;c=cy;mu*=.4;if(st<1e-7)break}else{mu*=6;if(mu>1e4)break}}
    S.push([t,p,w,x.slice()])}
  // лёгкое сглаживание по времени: решатель идёт по кадрам, и мелкая рябь ему простительна, глазу — нет
  for(let pass=0;pass<2;pass++){const q=S.map(s=>s[3].slice());for(let j=1;j<S.length-1;j++)for(let k=0;k<5;k++)S[j][3][k]=(q[j-1][k]+2*q[j][k]+q[j+1][k])/4}
  for(const[t,p,w,x]of S){const E=w.clone().addScaledVector(toN(x[0],x[1]),-ARM);out.px.push([t,p.x]);out.py.push([t,p.y]);out.pz.push([t,p.z]);out.ex.push([t,E.x-view.e[0]-p.x*.35]);out.ey.push([t,E.y-view.e[1]-p.y*.35]);out.ez.push([t,E.z-view.e[2]-p.z*.35]);out.fr.push([t,x[2]-view.fr]);out.wf.push([t,x[3]-view.wf]);out.wd.push([t,x[4]-view.wd])}
  for(const c in out){const a=out[c];for(let i=0;i<a.length;i++){const p=a[i-1],q=a[i+1];a[i][2]=p&&q?(q[1]-p[1])/(q[0]-p[0]):0}tr.c[c]=a}return tr}
