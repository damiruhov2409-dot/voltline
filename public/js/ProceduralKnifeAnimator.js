// ProceduralKnifeAnimator — единственный контроллер ножа от первого лица. Никаких записанных клипов: всё движение считается кодом.
// Состояния: draw → idle → inspect / slash / stab → holster. Каждое — готовая дорожка из knifebake.js (описания — в knifeanim.js):
//   кулак и локоть (Vector3), кисть (Quaternion), нож внутри кисти (Vector3 + Quaternion вокруг настоящих точек), углы складных частей, сгибы пальцев.
// Кадр: дорожка → стык с прошлым движением → инерция → левая рука. Всё пишется в заранее созданные объекты, новых в кадре нет.
// Стык и инерция каждый раз отсчитываются от самой дорожки, поэтому ошибка не копится, сколько ни повторяй осмотр.
// Для огнестрельного и гранат работает прежний Anim (viewmodel.js): нож и остальное оружие не спорят за руки.
import * as T from 'three';import {Anim,LEFT0,trackOf,DRAW,INSPECT,HOLSTER} from './viewmodel.js';import {PROFILES} from './knifeanim.js';import {GDRAW,GINSP,clip} from './gunanim.js';import {HOLD} from './models.js';import {loadKnife} from './audio.js';import {KNIFE_PROFILES} from './KnifeProfiles.js';import {AnimEventRunner,KIND} from './AnimEventRunner.js';import {Spring} from './recoil.js';import {HZ,FZ,NT,NF,bake,queue,qlog,qexp,handAxes,restPose,restFingers} from './knifebake.js';
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),PI=Math.PI,LK=Object.keys(LEFT0),FC=Array.from({length:NF},(_,i)=>'f'+i),flat=p=>[p.inspect].flat();
export const clipsOf=p=>[p.idle,p.draw,...flat(p),...p.attack,p.heavy,p.holster];
// собрать движения ножа заранее, понемногу, чтобы кадр не дёрнулся в момент первого показа
export function preload(id){const p=PROFILES[id]||null;if(p&&!p.ready){p.ready=true;queue(clipsOf(p))}return p}
// за сколько гаснет разница между прошлой позой и новым движением, с
const MIX={draw:0,holster:.14,insp:.20,slash:.13,idle:.30},COMBO=1.15,SUB=1/240;
// рука — груз на пружинах, у каждого класса ножей свой (KnifeProfiles.js). Кисть мягче плеча: догоняет последней и чуть проскакивает
// левая рука наготове: раскрытая кисть внизу слева, пальцы свободно смотрят к ножу
const GUARD={...LEFT0,Wx:-.211,Wy:-.16,Wz:-.307,Ex:-.479,Ey:-.257,Ez:.002,Wr:-2.275,Wf:-.066,Wd:.228};
// левая рука, пока нож показывают: ниже и левее, ладонь развёрнута к ножу
const WATCH={Wx:-.026,Wy:-.030,Ex:-.028,Ey:-.050,Wr:.42,Wf:.10,Wd:-.10,G2:.12};
// как левая рука вздрагивает от событий правой: [сгиб, отклонение, разворот рад, вниз м, кулак]
const LK5={flick:[.05,-.06,.09,0,.05],catch:[.11,.03,-.06,-.005,.16],grip:[.05,0,-.03,-.002,.08],draw:[.06,.05,.08,-.004,.10],inspect_start:[-.07,.04,.10,.004,-.04],inspect_loop:[-.05,-.04,.08,.003,-.04]};
// разница x0 со скоростью v0 уходит в ноль за T многочленом пятой степени: положение, скорость и ускорение непрерывны
function ease(x0,v0,T,t){if(x0*v0<0)T=Math.min(T,-5*x0/v0);if(t>=T||T<1e-4)return 0;const s=x0<0?-1:1,x=x0*s,v=v0*s,T2=T*T,a=Math.max(0,(-8*v*T-20*x)/T2),A=-(a*T2+6*v*T+12*x)/(2*T2*T2*T),B=(3*a*T2+16*v*T+30*x)/(2*T2*T2),C=-(3*a*T2+12*v*T+20*x)/(2*T2*T);return s*((((A*t+B)*t+C)*t+a/2)*t+v)*t+x0}
// поза целиком: три точки, два поворота и числа (углы частей и пальцы)
const pose=()=>({p:V(),e:V(),q:Q(),kp:V(),kq:Q(),s:new Float64Array(2+NF)}),PTS=['p','e','kp'],ROT=['q','kq'],AX=['x','y','z'];
const copy=(a,b)=>{for(const n of PTS)a[n].copy(b[n]);for(const n of ROT)a[n].copy(b[n]);a.s.set(b.s)};
const qA=Q();
// прочитать дорожку в момент t
export function sample(c,t,o){
  bake(c);const x=Math.max(0,Math.min(c.n-1.001,t*HZ)),i=(x|0)*NT,k=x-(x|0),a=c.tr,j=i+NT,m=n=>a[i+n]+(a[j+n]-a[i+n])*k;
  o.p.set(m(0),m(1),m(2));o.q.set(m(3),m(4),m(5),m(6)).normalize();o.e.set(m(7),m(8),m(9));o.kp.set(m(10),m(11),m(12));o.kq.set(m(13),m(14),m(15),m(16)).normalize();o.s[0]=m(17);o.s[1]=m(18);
  const y=Math.max(0,Math.min(c.m-1.001,t*FZ)),u=(y|0)*NF,w=y-(y|0);for(let q=0;q<NF;q++)o.s[2+q]=c.f[u+q]+(c.f[u+NF+q]-c.f[u+q])*w;return o}
// поза → то, что понимают руки (viewmodel.js: place)
export const frame=()=>{const o={kn:1,w:V(),e:V(),hq:Q(),kp:V(),kq:Q(),fa:0,fb:0};for(const n of FC)o[n]=0;for(const n of LK)o[n]=LEFT0[n];return o};
export function write(s,o){o.w.copy(s.p);o.e.copy(s.e);o.hq.copy(s.q);o.kp.copy(s.kp);o.kq.copy(s.kq);o.fa=Math.max(0,Math.min(PI,s.s[0]));o.fb=Math.max(0,Math.min(PI,s.s[1]));for(let i=0;i<NF;i++)o[FC[i]]=s.s[2+i];return o}
// исходный хват: поза покоя без дыхания
export function gripPose(id,o=pose()){const r=restPose(id);o.p.copy(r.w);o.e.copy(r.e);o.q.copy(r.q);o.kp.set(0,0,0);o.kq.identity();o.s.fill(0);o.s.set(restFingers(id),2);return o}
export {pose};
export class ProceduralKnifeAnimator extends Anim{
  constructor(){super();this.pf=null;this.id='';this.state='none';this.it=0;this.at=0;this.ai=0;this.idleFor=9;this.clk=0;this.seen=false;this.lg=this.lv=0;this.kp=KNIFE_PROFILES.blade;this.on=null;this.snd=null;
    this.ev=new AnimEventRunner((n,g,late)=>this.emit(n,g,late));this.lw=new Spring();this.lr=new Spring();this.lk=LK5.catch.map(()=>new Spring());this.ls=1;this.rq=Q();
    this.cur=pose();this.was=pose();this.dif=pose();this.vel=pose();this.dv=pose();for(const n of ROT)for(const o of[this.dif,this.vel,this.dv])o[n]=V(); // у поворотов разница и скорость — вектор «ось × угол»
    this.mix=0;this.mt=0;this.md=0;this.yp=V();this.vp=V();this.tp=V();this.yq=Q();this.vq=V();this.tq=Q();this.out=frame();this.ax=this.ay=this.bc=this.bs=this.ld=0;
    this.tmp=[V(),V(),V(),V(),V(),V()];this.tmq=[Q(),Q(),Q()]}
  // что чувствует рука: поворот взгляда, шаг (косинус и синус фазы), приземление
  env(ax,ay,bc,bs,ld){this.ax=ax;this.ay=ay;this.bc=bc;this.bs=bs;this.ld=ld}
  // ---------- управление
  equip(id){this.id=id;this.pf=preload(id);this.kp=KNIFE_PROFILES[id]||KNIFE_PROFILES.blade;loadKnife(id);this.seen=false;this.at=0;this.lg=this.lv=0;if(this.pf)this.rq.copy(restPose(id).q).invert();this.draw()}
  // событие дорожки: звук, толчок руке и камере (on), отклик левой руки
  emit(n,g=1,late=0){if(n!=='inspect_start'&&n!=='inspect_loop')this.snd?.(n,this.id,g);this.on?.(n,g,late);const k=KIND[n],q=LK5[k];if(!q)return;if(k==='flick')this.ls=-this.ls;const[w,z]=this.kp.left,m=g*Math.max(0,1-late/.2);for(let i=0;i<5;i++)this.lk[i].kick(q[i]*m*(i===1||i===2?this.ls:1),w*1.25,z*.8)}
  clip(name,i=0){const p=this.pf;if(p)return name==='draw'?p.draw:name==='insp'?flat(p)[i%flat(p).length]:name==='holster'?p.holster:i<0?p.heavy:p.attack[i%p.attack.length];const own=(name==='draw'?GDRAW:name==='insp'?GINSP:{})[this.id];if(own)return clip(own);const k=HOLD[this.id]?.k;return trackOf(name==='draw'?DRAW:name==='insp'?INSPECT:HOLSTER,this.id,k)}
  // осмотр можно начать прямо из доставания и удара, как только нож лёг в ладонь: стык сглажен
  get free(){if(!this.pf||!this.tr)return super.free;const k={draw:this.tr.free??.62,slash:.62,insp:.93}[this.name];return k!=null&&this.t>=this.tr.d*k}
  draw(){this.play(this.clip('draw'),'draw')}
  inspect(){const again=this.name==='insp'&&!!this.tr;this.play(this.clip('insp',this.ai++),'insp');if(this.pf)this.emit(again?'inspect_loop':'inspect_start')} // варианты осмотра идут по кругу
  holster(){this.play(this.clip('holster'),'holster')}
  // серия: следующий взмах начинается там, где закончился прошлый; после паузы — снова с первого
  attack(heavy){if(this.idleFor>COMBO)this.at=0;this.idleFor=0;const c=this.clip('slash',heavy?-1:this.at++);this.play(c,'slash');return c.dir||0}
  play(c,name){super.play(c,name);this.state=name;if(this.pf){bake(c);this.ev.start(c.snd,c.d);this.blend(name)}}
  stop(){if(!this.pf)return super.stop();if(this.tr){this.tr=null;this.rest()}}
  rest(){this.state='idle';this.it=0;this.ev.start(this.pf.idle.snd,this.pf.idle.d,true);this.blend('idle')}
  blend(name){this.md=this.seen?MIX[name]??.12:0;this.mt=0;this.mix=this.md?1:0}
  // ---------- кадр
  step(dt,snd){
    if(!this.pf)return super.step(dt,snd);const p=this.pf,s=this.cur;this.snd=snd;this.idleFor+=dt;this.clk+=dt;
    if(this.tr){this.t+=dt;this.ev.seek(this.t);if(this.t>=this.tr.d){if(this.name==='holster')this.t=this.tr.d;else{const over=this.t-this.tr.d;this.tr=null;this.rest();this.it=over-dt}}}
    if(this.tr)sample(this.tr,this.t,s);else{const i=p.idle;this.it=(this.it+dt)%i.d;this.ev.seek(this.it);sample(i,this.it,s)}
    this.join(dt,s);this.swing(dt,s);write(s,this.out);this.left(dt,this.out);return this.out}
  // стык движений: разница старой позы с новой и её скорость гаснут, пока новое движение уже идёт
  join(dt,s){
    const{was,dif,vel,dv}=this,N=s.s.length;
    if(this.mix===1){for(const n of PTS){dif[n].copy(was[n]).sub(s[n]);dv[n].copy(vel[n])}for(const n of ROT){qlog(qA.copy(s[n]).invert().premultiply(was[n]),dif[n]);dv[n].copy(vel[n])}for(let i=0;i<N;i++){dif.s[i]=was.s[i]-s.s[i];dv.s[i]=i<2?vel.s[i]:0}this.mix=2}
    if(this.mix===2){this.mt+=dt;const T=this.md,t=this.mt,v=this.tmp[0];for(const n of PTS)for(const a of AX)s[n][a]+=ease(dif[n][a],dv[n][a],T,t);for(const n of ROT){v.set(ease(dif[n].x,dv[n].x,T,t),ease(dif[n].y,dv[n].y,T,t),ease(dif[n].z,dv[n].z,T,t));s[n].premultiply(qexp(v,qA)).normalize()}for(let i=0;i<N;i++)s.s[i]+=ease(dif.s[i],dv.s[i],T,t);if(t>=T)this.mix=0}
    if(this.seen&&dt>1e-4){for(const n of PTS)vel[n].copy(s[n]).sub(was[n]).divideScalar(dt);for(const n of ROT)qlog(qA.copy(was[n]).invert().premultiply(s[n]),vel[n]).divideScalar(dt);for(let i=0;i<N;i++)vel.s[i]=(s.s[i]-was.s[i])/dt}
    else if(!this.seen){for(const n of PTS)vel[n].set(0,0,0);for(const n of ROT)vel[n].set(0,0,0);vel.s.fill(0)}copy(was,s)}
  // инерция. Пружины идут мелким шагом, поэтому при 60 и 240 кадрах движение одинаковое
  swing(dt,s){
    const{yp,vp,tp,yq,vq,tq}=this,[r,F,P,Th,N,g]=this.tmp,[a,b,c]=this.tmq,{mass:m,arm:ARM,wrist:WRIST}=this.kp;
    // поворот взгляда, шаг и приземление: сгиб, отклонение и разворот кисти вокруг её осей
    handAxes(s.q,F,P,Th);N.copy(s.p).sub(s.e).normalize();r.copy(Th).multiplyScalar(this.ax*1.25*m-this.ld*1.6*m+this.bs*.016*m).addScaledVector(P,-(this.ay*1.1*m+this.bc*.014*m)).addScaledVector(N,this.ax*.5);s.q.premultiply(qexp(r,a)).normalize();
    if(!this.seen){yp.copy(s.p);tp.copy(s.p);vp.set(0,0,0);yq.copy(s.q);tq.copy(s.q);vq.set(0,0,0);this.seen=true;return}
    const T=Math.min(dt,.06),n=Math.max(1,Math.ceil(T/SUB)),h=T/n;if(T<1e-6){s.p.copy(yp);s.q.copy(yq);return}
    let w=ARM[0],k=w*w,d=2*ARM[1]*w,u=ARM[2];g.copy(s.p).sub(tp).divideScalar(T);for(let i=1;i<=n;i++){r.copy(tp).lerp(s.p,i/n).sub(yp).multiplyScalar(k);r.addScaledVector(g,d*u).addScaledVector(vp,-d);vp.addScaledVector(r,h);yp.addScaledVector(vp,h)}
    w=WRIST[0]/Math.sqrt(m);k=w*w;d=2*WRIST[1]*w;u=WRIST[2];qlog(a.copy(tq).invert().premultiply(s.q),g).divideScalar(T);for(let i=1;i<=n;i++){b.copy(tq).slerp(s.q,i/n);qlog(b.multiply(c.copy(yq).invert()),r).multiplyScalar(k);r.addScaledVector(g,d*u).addScaledVector(vq,-d);vq.addScaledVector(r,h);r.copy(vq).multiplyScalar(h);yq.premultiply(qexp(r,c)).normalize()}
    tp.copy(s.p);tq.copy(s.q);s.p.copy(yp);s.q.copy(yq)}
  // левая рука. В покое наготове. Пока нож показывают — ниже и левее: кисть поворачивается вслед за правой и вздрагивает от каждого щелчка и захвата, потом плавно возвращается.
  // На ударе уходит вниз и влево, чтобы не встретиться с ножом
  left(dt,o){
    const c=this.tr,n=this.name,[w,z]=this.kp.left,to=!c?1:n==='insp'?1:n==='draw'?(this.t>c.d*.34?1:0):n==='slash'?(this.t>c.d-.34?1:0):0,look=c&&n==='insp'&&this.t<c.d-.62?1:0,h=Math.min(dt,.05),L=this.lk,W=this.lw,r=this.tmp[0];
    // уходит быстро и без отскока, возвращается с весом своего класса
    const f=to>this.lg?w:n==='slash'?this.kp.arm[0]*.95:12.5;if(to>this.lg||this.lv>.01&&to===1){const y=this.lg-to,d=f*Math.sqrt(1-z*z),B=(this.lv+z*f*y)/d,C=Math.cos(d*h),S=Math.sin(d*h),e=Math.exp(-z*f*h);this.lg=to+e*(y*C+B*S);this.lv=e*(-z*f*(y*C+B*S)+d*(-y*S+B*C))}else{const x=this.lg-to,j=(this.lv+f*x)*h,e=Math.exp(-f*h);this.lg=to+(x+j)*e;this.lv=(this.lv-f*j)*e}
    W.step(h,look?6.5:7.5,.92,look);for(const s of L)s.step(h,w*1.25,z*.8);
    qlog(qA.copy(this.cur.q).multiply(this.rq),r);this.lr.step(h,7,.8,look?Math.max(-1.2,Math.min(1.2,r.z*.55+r.y*.35)):0);
    const k=this.lg,t=this.clk,q=W.x,a=this.lr.x;for(const c of LK)o[c]=LEFT0[c]+(GUARD[c]-LEFT0[c])*k;for(const c in WATCH)o[c]+=WATCH[c]*q*k;o.Wq=0;
    o.Wy+=(.0016*Math.sin(t*1.6+.8)+this.bs*.006-this.ld*.30+this.ay*.25+L[3].x)*k;o.Wx+=(.0009*Math.sin(t*.9)+this.bc*.005-this.ax*.30)*k;o.Wf+=(.025*Math.sin(t*1.1+2)+this.ld*1.2+L[0].x)*k;o.Wd+=(.018*Math.sin(t*.8)-this.ax*.6+L[1].x+a*.10)*k;o.Wr+=(L[2].x+a*.24)*k;o.G2=Math.max(0,Math.min(1,o.G2+L[4].x*k));
    if(n==='slash'){o.Wx-=.16*(1-k);o.Wy-=.12*(1-k);o.Ex-=.12*(1-k);o.Ey-=.10*(1-k)}}
}
