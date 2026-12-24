// Голова: череп, лицо, веки, уши, шея. Черты задаются числами, у каждого агента свои.
import {grad,nrm,cross,smin,smax,gs,mix,cl,sm,len,add,sub,ell,cone,sph,rot,box,noise} from '../sculpt.mjs';
export const HC=[0,1.692,.018];
export const DEF={w:1,jaw:1,chin:1,cheek:1,brow:1,nose:1,noseW:1,noseB:0,lip:1,eye:1,eyeH:.0050,eyeT:0,age:0,neck:1,long:1,mw:1,mz:1,es:1,lash:0,full:0};
export function head(o={}){
  const q={...DEF,...o},W=q.w,C=HC,E=[.0315*q.eye,.004,.0672],er=.0145;
  const L=p=>[p[0],p[1]-C[1],p[2]-C[2]];
  const skull=p=>{const a=[Math.abs(p[0]),p[1],p[2]];let d=ell(a,[0,.034,-.014],[.0765*W,.086,.0945]);d=smin(d,ell(a,[0,.020,.030],[.0665*W,.070,.056]),.03);
    d=smin(d,ell(a,[0,-.040*q.long,.022],[.0535*W*q.jaw,.052*q.long,.058]),.032);d=smin(d,cone(a,[.050*W*q.jaw,-.040,-.012],[.018,-.088*q.long,.052],.0145*q.jaw,.0125),.026);
    d=smin(d,ell(a,[0,-.0915*q.long,.0615],[.0205*q.chin,.0145,.0165]),.022);d=smin(d,ell(a,[.0455*W,-.018,.0545],[.0205*q.cheek,.0155,.0205]),.022);
    if(q.full)d=smin(d,ell(a,[.036*W,-.044,.044],[.0225,.030,.030]),.030);
    d=smin(d,cone(a,[0,.0265,.0815],[.043*W,.0235,.0585],.0078*q.brow,.0070),.017);return d};
  const nose=p=>{const a=[Math.abs(p[0]),p[1],p[2]],n=q.nose;let d=cone(a,[0,.014,.0800],[0,-.022*n,.1005*1+q.noseB*.004],.0062*q.noseW,.0076*q.noseW);d=smin(d,sph(a,[0,-.0295*n,.1015+(n-1)*.02],.0094*q.noseW),.010);d=smin(d,ell(a,[.0118*q.noseW,-.0325*n,.0905],[.0066,.0066,.0088]),.008);d=smax(d,-ell(a,[.0062*q.noseW,-.0400*n,.0955],[.0036,.0030,.0062]),.004);return d};
  const make=carve=>P=>{
    const p=L(P),a=[Math.abs(p[0]),p[1],p[2]];let d=skull(p);
    d=smax(d,-ell(a,[E[0]-.0015,E[1]-.001,.0900],[.0205,.0125,.0165]),.016); // глазницы
    d=smin(d,nose(p),.011);d=smin(d,ell(a,[0,-.0620,.0790-.0045*(1-q.mz)*2],[.0245*q.mw,.0165,.0140]),.018); // область рта
    const lp=q.lip,ly=-.0640*q.long;d=smin(d,ell(a,[.0048*q.mw,ly+.0050*lp,.0898],[.0148*q.mw,.0042*lp,.0062]),.0058);d=smin(d,ell(a,[0,ly-.0056*lp,.0878],[.0158*q.mw,.0054*lp,.0070]),.0062);
    const cr=ly+.0004-Math.pow(a[0]/.024/q.mw,2)*.0022*(q.smile??1);d+=.0030*gs(p[1],cr,.0016)*sm(.0265*q.mw,.0205*q.mw,a[0])*sm(.075,.088,p[2]);d=smax(d,-ell(a,[.0268*q.mw,ly-.001,.0790],[.0030,.0036,.0080]),.006);
    d+=.0011*gs(a[0],0,.0032)*gs(p[1],-.049,.006)*sm(.08,.09,p[2]);
    // носогубная складка, морщины, скулы
    {const nx=mix(.0165,.0310,cl((-.034-p[1])/.036));d+=(.0010+.0016*q.age)*gs(a[0],nx,.0030)*sm(-.030,-.038,p[1])*sm(-.076,-.062,p[1])*sm(.05,.07,p[2])}
    d+=.0009*q.age*(gs(p[1],.052,.0022)+gs(p[1],.062,.0022)+gs(p[1],.043,.0022))*sm(.050,.030,a[0])*sm(.05,.07,p[2]);d+=.0010*q.age*gs(a[0],.0065,.0018)*gs(p[1],.026,.008);
    // под глазом в сетке лица отверстие, веки лежат отдельной точной лентой
    if(carve)d=smax(d,-ell(a,[E[0],E[1],.086],[.0172,.0098,.030]),.0015);
    // уши
    if(q.ears!==0){const r=rot(a,[.0765*W,.000,-.014],0,.42,-.10);let k=ell(r,[0,0,0],[.0060,.0310,.0185]);k=smin(k,ell(r,[-.001,-.0255,.004],[.0050,.0095,.0090]),.006);k=smax(k,-ell(r,[.0062,.0035,.0005],[.0052,.0225,.0118]),.003);k=smin(k,ell(r,[.0025,-.004,.0125],[.0030,.0075,.0036]),.003);d=smin(d,k,.0055)}
    // шея и кадык
    const Y=P[1];let nk=cone(P,[0,1.44,-.012],[0,1.63,-.004],.0605*q.neck,.0535*q.neck);nk=smin(nk,cone([Math.abs(P[0]),P[1],P[2]],[.014,1.465,.046],[.052,1.64,-.018],.010,.012),.020);if(q.adam)nk=smin(nk,sph(P,[0,1.560,.0470],.0085),.014);d=smin(d,nk,.026);
    if(q.extra)d=q.extra(d,p,a);return d},fn=make(true),whole=make(false);
  // цвет кожи: румянец, губы, тени у глаз, щетина, брови
  const h=q.skin||[.62,.43,.33],br=q.browC||[.12,.085,.06],T=(c,k)=>c.map((v,i)=>v*k[i]),bl=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
  const col=P=>{const p=L(P),a=[Math.abs(p[0]),p[1],p[2]];let c=[...h];const f=sm(.02,.05,p[2]);const n=noise(P[0]*70,P[1]*70,P[2]*70),n2=noise(P[0]*340,P[1]*340,P[2]*340);
    c=bl(c,T(h,[1.08,.84,.80]),.38*f*(gs(a[0],.044,.018)*gs(p[1],-.022,.018)+gs(len(sub(a,[0,-.030,.10])),0,.017)));if(a[0]>.070)c=bl(c,T(h,[1.08,.78,.72]),.6);
    c=bl(c,T(h,[.72,.62,.62]),(.35+.25*q.age)*f*gs(a[0],E[0],.017)*(gs(p[1],E[1]-.011,.006)+.5*gs(p[1],E[1]+.007,.005)));
    const ly=-.0640*q.long,lm=sm(.0245*q.mw,.0190*q.mw,a[0])*sm(ly+.0125*q.lip,ly+.0095*q.lip,p[1]+a[0]*.10)*sm(ly-.0135*q.lip,ly-.0105*q.lip,p[1])*sm(.080,.086,p[2]);c=bl(c,q.lipC||T(h,[.94,.60,.58]),lm*.70);c=bl(c,T(h,[.34,.22,.21]),lm*gs(p[1],ly+.0004-Math.pow(a[0]/.024/q.mw,2)*.0022,.0014)*.75);
    {const x=(a[0]-.012)/.036,by=.0215+q.browY*1+.0075*Math.sin(cl(x)*2.2)-.0035*cl(x)*cl(x)*1.6,w=.0040*q.browT*(1-.55*cl(x))+.0006;const k=sm(1,.55,Math.abs(p[1]-by)/w)*sm(-.10,.08,x)*sm(1.04,.86,x)*f*(.72+.5*n2);c=bl(c,br,cl(k))}
    if(q.beard){const jw=Math.max(sm(-.030,-.052,p[1]+ (a[0]>.045?(a[0]-.045)*-1.4:0))*sm(-.02,.012,p[2]),0)*(1-lm)*sm(.0105,.014,Math.hypot(a[0]*.55,p[1]-ly))*sm(1.565,1.585,P[1]);c=bl(c,bl(h,br,.62),jw*q.beard*(.55+.7*n2))}
    if(q.hairline){const k=sm(q.hairline+.004,q.hairline+.016,p[1]-Math.max(0,p[2]-.02)*.15+Math.max(0,-p[2])*.75+(a[0]>.055?.016:0))*(.5+.8*n2);c=bl(c,br,cl(k*.85))}
    if(q.paint)c=q.paint(c,p,a,n,n2)||c;const s=.93+.10*n+.05*(n2-.5);return c.map(v=>v*s)};
  q.browY??=0;q.browT??=1;
  return{fn,whole,col,skull:P=>skull(L(P)),L,E:[E[0],C[1]+E[1],C[2]+E[2]],er,q}}
// веки: лента от разреза глаза до кожи вокруг, ровный край с ресницами
export function lids(H,side){
  const q=H.q,[ex,ey,ez]=H.E,r=H.er,HW=.0130*q.es,n=40,rows=[-1,0,.10,.24,.38,.52,.68,.84,1,1.18],P=[],N=[],F=[],K=[];
  const zf=(x,y)=>{let z=ez+.075;for(let i=0;i<60;i++){const d=H.whole([x,y,z]);if(d<1e-4)break;z-=Math.max(d*.8,2e-4)}return z};
  for(const s of rows)for(let j=0;j<=n;j++){const a=j/n*Math.PI*2,c=Math.cos(a),sn=Math.sin(a),tl=q.eyeT*c*.0012,up=sn>=0,h=up?q.eyeH*Math.pow(Math.max(0,1-Math.pow(Math.abs(c+.10*(1-c*c)),2.4)),.62):-q.eyeH*.80*Math.pow(Math.max(0,1-Math.pow(Math.abs(c-.08*(1-c*c)),2.2)),.62);
    const ix=c*HW,iy=h+tl,ox=c*.0232,oy=sn*(up?.0150:.0142)+.0004,k=Math.max(0,s),x=mix(ix,ox,k),y=mix(iy,oy,k),R=r+(s<0?-.0004:.0013)-(up?.0011*gs(k,.40,.09):.0005*gs(k,.52,.12)),zz=R*R-x*x-y*y,sp=ez+(zz>0?Math.sqrt(zz):-.02);let z=sp;if(s>=0){const f=zf(ex+x,ey+y);z=k>=1?f+(s>1?-.0022:.0001):-smin(-sp,-f-.0,.0045*(1-k)+.0004)}else z=Math.min(sp,ez+Math.sqrt(Math.max(0,r*r-ix*ix-iy*iy))-.0002);
    P.push([side*(ex+x),ey+y,z]);K.push([s,up,c])}
  const m=n+1;for(let i=0;i+1<rows.length;i++)for(let j=0;j<n;j++){const a=i*m+j,b=a+m;F.push([a,b,a+1],[a+1,b,b+1])}
  for(let i=0;i<rows.length;i++)for(let j=0;j<=n;j++){const A=P[Math.min(rows.length-1,i+1)*m+j],B=P[Math.max(0,i-1)*m+j],C=P[i*m+(j+1)%n],D=P[i*m+(j-1+n)%n];let v=nrm(cross(sub(A,B),sub(C,D)));if(v[2]<0)v=v.map(t=>-t);if(i>=rows.length-2)v=nrm(grad(H.whole,P[i*m+j]));N.push(v)}
  const at=new Map(P.map((p,i)=>[p.join(),K[i]]));
  return{g:{P,N,F},rgb:p=>{const c=H.col(p),[s,up,x]=at.get(p.join())||[1,true,0];let k=1;if(s<=0)k=up?.16-.10*q.lash:.52;else if(s<.12)k=up?.30-.22*q.lash:.82-.2*q.lash;else if(up&&s<.26)k=1-.45*q.lash;else if(up)k=1-.30*gs(s,.40,.10);const o=c.map(v=>v*k);if(s<=0&&x*1<-.86){o[0]+=.14;o[1]+=.05;o[2]+=.05}return o}}}
// глазное яблоко: кольца точно по границе зрачка и радужки
export function eyeball(H,side,iris=[.20,.30,.34]){
  const r=H.er,P=[],N=[],F=[],K=[],rr=[0,.0022,.0024,.0038,.0060,.0064,.0084,.0106,.0126,r],seg=24;rr.forEach((q,i)=>{for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,z=Math.sqrt(Math.max(0,r*r-q*q)),n=[Math.cos(a)*q/r,Math.sin(a)*q/r,z/r];P.push([side*H.E[0]+n[0]*r,H.E[1]+n[1]*r,H.E[2]+n[2]*r]);N.push(n);const b=.75+.4*noise(j*1.7,i,3);K.push(i<2?[.008,.008,.01]:i<4?iris.map(v=>v*b*1.25):i<5?iris.map(v=>v*.55):i<6?[.10,.10,.10]:[.60-.03*i,.565-.04*i,.54-.04*i])}});
  for(let i=0;i+1<rr.length;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;F.push([a,b,a+1],[a+1,b,b+1])}return{g:{P,N,F},rgb:p=>{let bi=0,bd=9;for(let i=0;i<P.length;i++){const d=(P[i][0]-p[0])**2+(P[i][1]-p[1])**2+(P[i][2]-p[2])**2;if(d<bd){bd=d;bi=i}}return K[bi]}}}
