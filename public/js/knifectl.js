// KnifeAnimationController: сам узнаёт, какой нож в руке, загружает его профиль (knifeanim.js) и ведёт состояния draw → idle → inspect / slash → holster
// с плавными переходами. Пальцы считаются заранее по карте столкновений ножа (knifefield.js): расступаются до того, как часть ножа пройдёт рядом, и смыкаются в момент касания.
import * as T from 'three';import {Anim,LEFT0,sample,sampleTo,selfMatrix,handState,trackOf,DRAW,INSPECT,HOLSTER} from './viewmodel.js';import {PROFILES} from './knifeanim.js';import {GDRAW,GINSP,clip} from './gunanim.js';import {HOLD,viewOf,gripOf,knifeAxes,fieldFor} from './models.js';import {OPEN,thumbAt} from './grips.js';import {loadKnife} from './audio.js';import {wrap,thumbChain,fingerChain,palmRelief} from './hands.js';
// hk — указательный палец крюком проходит между рукоятями: вокруг него нож и вращается
const HOOK=[.05,1.64,.98],HZ=72,NF=14,VM0={x:0,y:0,z:0},FN=['i','m','r','p'],OC=['oi','om','or','op'],TAU=Math.PI*2,sm=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
// за сколько гаснет разница между прошлой позой и новым движением, с. Гаснет она с сохранением скорости (см. ease), поэтому рука не замирает на стыке
const FC=Array.from({length:NF},(_,i)=>'f'+i),LK=Object.keys(LEFT0);
// все каналы ножа: у каждого состояния своё место в одних и тех же массивах, поэтому кадр ничего не создаёт
const CHN=['px','py','pz','ex','ey','ez','fr','wf','wd','w','gt','hr','fa','fb','li','sl','fd','hk',...OC,'ot',...FC],NC=CHN.length,TURN=new Set(['w','hr']),STILL=CHN.map(n=>/^f\d|^o/.test(n)),blank=()=>{const o={};for(const n of CHN)o[n]=0;for(const n of LK)o[n]=LEFT0[n];return o};
// ---------- инерция. Рука — груз на пружинах: плечо ведёт, предплечье доворачивается следом, кисть догоняет последней и чуть проскакивает. [канал, частота, затухание, доля скорости цели]
const BODY=[['px',38,.95,.85],['py',38,.95,.85],['pz',38,.95,.85],['fr',26,.64,.74],['wf',20,.46,.64],['wd',20,.46,.64]],BI=BODY.map(b=>CHN.indexOf(b[0])),SUB=1/240;
// левая рука наготове: раскрытая кисть внизу слева, тыльной стороной вверх, пальцы свободно смотрят к ножу. claw — у ножей с кольцом она чуть ближе и выше
const GUARD={blade:{...LEFT0,Wx:-.211,Wy:-.16,Wz:-.307,Ex:-.479,Ey:-.257,Ez:.002,Wr:-2.275,Wf:-.066,Wd:.228},claw:{...LEFT0,Wx:-.211,Wy:-.16,Wz:-.307,Ex:-.479,Ey:-.257,Ez:.002,Wr:-2.275,Wf:-.066,Wd:.228}};
const MIX={draw:0,holster:.14,insp:.24,slash:.13,idle:.34},COMBO=1.15;
// разница x0 со скоростью v0 уходит в ноль за T многочленом пятой степени: положение, скорость и ускорение непрерывны
function ease(x0,v0,T,t){if(x0*v0<0)T=Math.min(T,-5*x0/v0);if(t>=T||T<1e-4)return 0;const s=x0<0?-1:1,x=x0*s,v=v0*s,T2=T*T,a=Math.max(0,(-8*v*T-20*x)/T2),A=-(a*T2+6*v*T+12*x)/(2*T2*T2*T),B=(3*a*T2+16*v*T+30*x)/(2*T2*T2),C=-(3*a*T2+12*v*T+20*x)/(2*T2*T);return s*((((A*t+B)*t+C)*t+a/2)*t+v)*t+x0}
// ---------- предрасчёт пальцев
const slide=(a,n,c,lo,hi,f)=>{const q=new Float32Array(n);for(let i=0;i<n;i++)q[i]=a[i*NF+c];for(let i=0;i<n;i++){let v=q[i];for(let k=Math.max(0,i-lo);k<=Math.min(n-1,i+hi);k++)v=f(v,q[k]);a[i*NF+c]=v}},
  blur=(a,n,c,r)=>{for(let p=0;p<2;p++){const q=new Float32Array(n);for(let i=0;i<n;i++)q[i]=a[i*NF+c];for(let i=0;i<n;i++){let s=0;for(let k=-r;k<=r;k++)s+=q[Math.max(0,Math.min(n-1,i+k))];a[i*NF+c]=s/(2*r+1)}}};
const at0=(id,o)=>knifeAxes(id,handState(viewOf(id,'melee'),VM0,o));
// просвет над ладонью: насколько нож надо поднять, чтобы он не вошёл в неё
const NEST={};
function nest(id,F,G){if(!NEST[id]){F.pose(G.hand,new T.Matrix4().copy(selfMatrix(null,at0(id,null))));NEST[id]=palmRelief().nest([...F.points()])}return NEST[id]}
function sink(F,R){let m=0;for(const q of F.points())for(let i=0;i<q.length;i+=3){const y=-q[i+1];if(y<-.004)continue;const h=R.at(q[i],q[i+2]);if(h>0&&h-y>m)m=h-y}return m}
function digits(id,F,o,h,out,j){
  const c=wrap((x,y,z)=>F.at(x,y,z)),r=gripOf(id);if(h.i&&!o.oi)c.i=h.i;if(o.hk)c.i=c.i.map((v,k)=>v+(HOOK[k]-v)*Math.min(1,o.hk));let op=0;FN.forEach((f,q)=>{const u=o[OC[q]]||0;op+=u/4;for(let k=0;k<3;k++)out[j*NF+q*3+k]=Math.min(c[f][k],c[f][k]+(OPEN[f][k]-c[f][k])*u)});
  out[j*NF+13]=op*.05}
// Большой палец: просвет в каждый момент для 17 раскрытий, потом самый дешёвый путь по времени. Палец уходит из-под рукояти и возвращается именно тогда, когда дорога свободна, а не сквозь неё
const TU=17,thumbRow=(F,t,cl,j)=>{for(let v=0;v<TU;v++){let g=9;for(const[x,y,z,q]of thumbChain(thumbAt(t,v/8)))g=Math.min(g,F.at(x,y,z)-q);cl[j*TU+v]=g*1e3}};
function thumbPath(cl,n,want,base){
  const C=new Float32Array(n*TU),B=new Uint8Array(n*TU),lim=Math.max(1,-base+.3);
  for(let j=0;j<n;j++)for(let v=0;v<TU;v++){const p=Math.max(0,-cl[j*TU+v]-lim),d=v-want[j]*8;let b=0,m=1e9;if(!j)m=0;else for(let k=Math.max(0,v-3);k<=Math.min(TU-1,v+3);k++){const c=C[(j-1)*TU+k]+.08*(v-k)*(v-k);if(c<m){m=c;b=k}}C[j*TU+v]=m+p*p*.5+.02*d*d;B[j*TU+v]=b}
  const out=new Float32Array(n);let v=0;for(let k=1;k<TU;k++)if(C[(n-1)*TU+k]<C[(n-1)*TU+v])v=k;for(let j=n-1;j>=0;j--){out[j]=v/8;v=B[j*TU+v]}return out}
const FF=['index','middle','ring','pinky'],clearOf=(F,f,A)=>{let g=9;for(const[x,y,z,r]of fingerChain(f,A)){const d=F.at(x,y,z)-r;if(d<g)g=d}return g};
function* work(id,tr){
  const F=fieldFor(id),h=HOLD[id],G=gripOf(id),n=Math.ceil(tr.d*HZ)+1,f=new Float32Array(n*NF),tmp=new Float32Array(n*NF),O=[],K=[],R=new T.Matrix4(),set=(j,g)=>F.pose(G.hand,K[j],O[j].fa||0,O[j].fb||0,g);const N=nest(id,F,G),cl=new Float32Array(n*TU),rest=new Float32Array(TU);F.pose(G.hand,new T.Matrix4().copy(selfMatrix(null,at0(id,null))));thumbRow(F,G.pose.t,rest,0);let pa=0,pb=0;
  for(let j=0;j<n;j++){const o=sample(tr,Math.min(tr.d,j/HZ)),a=o.fa||0,b=o.fb||0;if(!j){pa=a;pb=b}o._g=Math.min(.003,(Math.abs(a-pa)+Math.abs(b-pb))*HZ*.0002);pa=a;pb=b;O.push(o);K.push(new T.Matrix4().copy(selfMatrix(o,at0(id,o))));set(j,0);tmp[j*NF]=o.up>.045?0:Math.min(.05,sink(F,N));if(j%8===7)yield}
  slide(tmp,n,0,4,5,Math.max);blur(tmp,n,0,3);const li=new Float32Array(n);
  for(let j=0;j<n;j++){li[j]=tmp[j*NF];O[j].li=(O[j].li||0)+li[j];K[j].copy(selfMatrix(O[j],at0(id,O[j])));set(j,O[j]._g);digits(id,F,O[j],h,f,j);thumbRow(F,G.pose.t,cl,j);if(j%8===7)yield}
  const th=thumbPath(cl,n,O.map(o=>Math.min(2,o.ot||0)),rest[0]);for(let j=0;j<n;j++)f[j*NF+12]=th[j];
  for(let c=0;c<NF;c++){if(c<12)slide(f,n,c,4,6,Math.min);blur(f,n,c,c===12?1:2)}
  // после сглаживания каждый палец проверяется ещё раз: где задевает — выпрямляется заранее
  for(let it=0;it<3;it++){let bad=0;tmp.fill(0);for(let j=0;j<n;j++){set(j,0);for(let q=0;q<4;q++){if(!q&&(h.i&&!O[j].oi||O[j].hk>.05)){tmp[j*NF]=0;continue} // палец в кольце
      const A=[0,1,2].map(k=>f[j*NF+q*3+k]);let u=0,c=clearOf(F,FF[q],A);if(c<-.0010){let bu=0,bc=c;for(u=.1;u<=1.001;u+=.1){c=clearOf(F,FF[q],A.map(v=>v*(1-u)));if(c>bc+.0001){bc=c;bu=u}if(c>-.0006)break}u=c>-.0006?u:bu;bad++}tmp[j*NF+q]=u}if(j%8===7)yield}
    if(!bad)break;for(let q=0;q<4;q++){slide(tmp,n,q,4,5,Math.max);blur(tmp,n,q,2);for(let j=0;j<n;j++)for(let k=0;k<3;k++)f[j*NF+q*3+k]*=1-tmp[j*NF+q]}}
  tr.li=li;tr.n=n;tr.f=f}
let cur=null; // дорожка, которую сейчас считают понемногу: если она понадобилась раньше, досчитывается остаток, а не всё заново
export function bake(id,tr){if(!tr.f){const g=cur?.tr===tr?cur.g:work(id,tr);for(const _ of g);if(cur?.tr===tr)cur=null}return tr}
// значения дорожки вместе с пальцами
export function sampleKnife(tr,t,out){const o=out?sampleTo(out,tr,t):sample(tr,t);if(!tr.f)return o;const x=Math.min(tr.n-1.001,Math.max(0,t*HZ)),i=x|0,k=x-i;for(let c=0;c<NF;c++){const a=tr.f[i*NF+c],b=tr.f[Math.min(tr.n-1,i+1)*NF+c];o[FC[c]]=a+(b-a)*k}o.li=(o.li||0)+tr.li[i]+(tr.li[Math.min(tr.n-1,i+1)]-tr.li[i])*k;return o}
const clips=p=>[p.idle,p.draw,...[p.inspect].flat(),...p.attack,p.heavy,p.holster],JOBS=[];let run=0;
// заранее просчитать все движения ножа понемногу, не больше 5 мс за раз, чтобы кадр не дёргался
export function preload(id){const p=PROFILES[id];if(!p||p.ready)return p;p.ready=true;for(const c of clips(p))JOBS.push([id,c]);if(!run){run=1;const f=()=>{const t=performance.now();while(performance.now()-t<5){if(!cur){let j;while((j=JOBS.shift())&&j[1].f);if(!j){run=0;return}cur={tr:j[1],g:work(...j)}}if(cur.g.next().done)cur=null}setTimeout(f,6)};setTimeout(f,0)}return p}
// ---------- контроллер
export class KnifeAnimationController extends Anim{
  constructor(){super();this.pf=null;this.id='';this.state='none';this.it=0;this.mt=0;this.md=0;this.seen=false;this.at=0;this.ai=0;this.idleFor=9;this.clk=0;
    this.out=blank();this.pos=new Float64Array(NC);this.vel=new Float64Array(NC);this.dx=new Float64Array(NC);this.dv=new Float64Array(NC);this.mix=0; // mix: 1 — разницу ещё предстоит снять, 2 — она гаснет
    this.sy=new Float64Array(6);this.sv=new Float64Array(6);this.sx=new Float64Array(6);this.lg=0;this.lv=0;this.ax=0;this.ay=0;this.bc=0;this.bs=0;this.ld=0}
  // что чувствует рука: поворот взгляда, шаг (косинус и синус фазы), приземление
  env(ax,ay,bc,bs,ld){this.ax=ax;this.ay=ay;this.bc=bc;this.bs=bs;this.ld=ld}
  // предмет в руке сменился: для ножа берётся его профиль, для остального — общие дорожки по виду
  equip(id){this.id=id;this.pf=PROFILES[id]?preload(id):null;loadKnife(id);this.seen=false;this.at=0;this.lg=this.lv=0;this.draw()}
  clip(name,i=0){const p=this.pf;if(p)return name==='draw'?p.draw:name==='insp'?[p.inspect].flat()[i%[p.inspect].flat().length]:name==='holster'?p.holster:i<0?p.heavy:p.attack[i%p.attack.length];const own=(name==='draw'?GDRAW:name==='insp'?GINSP:{})[this.id];if(own)return clip(own);const k=HOLD[this.id]?.k;return trackOf(name==='draw'?DRAW:name==='insp'?INSPECT:HOLSTER,this.id,k)}
  // нож переходит в осмотр прямо из доставания и удара, как только лёг в ладонь: стык сглажен
  get free(){if(!this.pf||!this.tr)return super.free;const k={draw:this.tr.free??.62,slash:.62,insp:.93}[this.name];return k!=null&&this.t>=this.tr.d*k}
  draw(){this.play(this.clip('draw'),'draw')}
  inspect(){this.play(this.clip('insp',this.ai++),'insp')} // варианты осмотра идут по кругу
  holster(){this.play(this.clip('holster'),'holster')}
  // серия: следующий взмах начинается там, где закончился прошлый; после паузы — снова с первого
  attack(heavy){if(this.idleFor>COMBO)this.at=0;this.idleFor=0;const i=heavy?-1:this.at++,c=this.clip('slash',i);this.play(c,'slash');return c.dir||0}
  play(tr,name){super.play(tr,name);this.state=name;if(this.pf){bake(this.id,tr);this.blend(name)}}
  stop(){if(!this.pf)return super.stop();if(this.tr){this.tr=null;this.rest()}}
  rest(){this.state='idle';this.it=0;this.blend('idle')}
  blend(name){this.md=this.seen?MIX[name]??.12:0;this.mt=0;this.mix=this.md?1:0}
  step(dt,snd){
    if(!this.pf)return super.step(dt,snd);const p=this.pf,o=this.out;this.idleFor+=dt;this.clk+=dt;for(let c=0;c<NC;c++)o[CHN[c]]=0;
    if(this.tr){this.t+=dt;while(this.si<this.tr.snd.length&&this.t>=this.tr.snd[this.si][0]){const e=this.tr.snd[this.si++];snd(e[1],this.id,e[2])}if(this.t>=this.tr.d){if(this.name==='holster')this.t=this.tr.d;else{this.tr=null;this.rest()}}}
    if(this.tr)sampleKnife(this.tr,this.t,o);else{const i=bake(this.id,p.idle),a=this.it;this.it=(this.it+dt)%i.d;for(const e of i.snd)if(e[0]>a&&e[0]<=a+dt)snd(e[1],this.id,e[2]);sampleKnife(i,this.it,o)}
    this.join(dt,o);this.swing(dt,o);this.guard(dt,o);return o}
  // стык движений: от новой дорожки отсчитывается разница со старой позой и её скоростью, дальше она гаснет
  join(dt,o){
    const{pos,vel,dx,dv}=this;if(this.mix===1){for(let c=0;c<NC;c++){let d=pos[c]-o[CHN[c]];if(TURN.has(CHN[c]))d-=Math.round(d/TAU)*TAU;dx[c]=d;dv[c]=STILL[c]?0:vel[c]}this.mix=2}
    if(this.mix===2){this.mt+=dt;for(let c=0;c<NC;c++)if(Math.abs(dx[c])>1e-5||Math.abs(dv[c])>1e-3)o[CHN[c]]+=ease(dx[c],dv[c],this.md,this.mt);o.fa=Math.max(0,Math.min(Math.PI,o.fa));o.fb=Math.max(0,Math.min(Math.PI,o.fb));if(this.mt>=this.md)this.mix=0}
    if(this.seen&&dt>1e-4)for(let c=0;c<NC;c++)vel[c]=(o[CHN[c]]-pos[c])/dt;else vel.fill(0);for(let c=0;c<NC;c++)pos[c]=o[CHN[c]]}
  // пружины идут мелким шагом, поэтому при 60 и 240 кадрах движение одинаковое
  swing(dt,o){
    const{sx,sy,sv}=this,m=this.pf.mass||1,soft=1/Math.sqrt(m);o.wf+=this.ax*1.25*m-this.ld*1.6*m+this.bs*.016*m;o.wd+=this.ay*1.1*m+this.bc*.014*m;o.fr+=this.ax*.5;
    if(!this.seen){for(let i=0;i<6;i++){sx[i]=sy[i]=o[BODY[i][0]];sv[i]=0}this.seen=true;return}
    const T=Math.min(dt,.06),n=Math.max(1,Math.ceil(T/SUB)),h=T/n;for(let i=0;i<6;i++){const b=BODY[i],w=i<3?b[1]:b[1]*soft,x1=o[b[0]],x0=sx[i],xv=T>1e-5?(x1-x0)/T:0,k=w*w,c=2*b[2]*w;let y=sy[i],v=sv[i];for(let s=1;s<=n;s++){v+=(k*(x0+(x1-x0)*s/n-y)+c*(b[3]*xv-v))*h;y+=v*h}sx[i]=x1;sy[i]=y;sv[i]=v;o[b[0]]=y}}
  // левая рука видна в покое и уходит вниз, пока нож показывают
  guard(dt,o){
    const tr=this.tr,n=this.name,g=GUARD[this.pf.guard]||GUARD.blade,to=!tr?1:n==='insp'?(this.t>tr.d-.62?1:0):n==='draw'?(this.t>tr.d*.36?1:0):n==='slash'?(this.t>tr.d-.34?1:0):0,w=to>this.lg?10:n==='slash'?26:12.5,x=this.lg-to,j=(this.lv+w*x)*dt,e=Math.exp(-w*dt);this.lg=to+(x+j)*e;this.lv=(this.lv-w*j)*e;
    const k=this.lg,t=this.clk;for(const c of LK)o[c]=LEFT0[c]+(g[c]-LEFT0[c])*k;o.Wq=0;o.Wy+=(.0016*Math.sin(t*1.6+.8)+this.bs*.006-this.ld*.30+this.ay*.25)*k;o.Wx+=(.0009*Math.sin(t*.9)+this.bc*.005-this.ax*.30)*k;o.Wf+=(.025*Math.sin(t*1.1+2)+this.ld*1.2)*k;o.Wd+=(.018*Math.sin(t*.8)-this.ax*.6)*k
    // на замахе и ударе левая рука уходит вниз и влево, чтобы не встретиться с ножом
    if(n==='slash'){o.Wx-=.16*(1-k);o.Wy-=.12*(1-k);o.Ex-=.12*(1-k);o.Ey-=.10*(1-k)}}
}
