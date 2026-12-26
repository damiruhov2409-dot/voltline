// Контроллер вида от первого лица. Слои вложены друг в друга, каждый отвечает за своё:
//   камера рук → root (дыхание, шаг, взгляд, стрейф, приземление) → pivot (замах, бросок, доводка веса — вокруг рукояти) → руки с процедурной анимацией.
// Рисуется отдельной сценой после очистки глубины (post.js), поэтому нож не входит в стены.
// Пружины считаются точной формулой (recoil.js): 30 или 240 кадров — движение одно. В кадре не создаётся ни одного объекта.
import * as T from 'three';import {Spring} from './recoil.js';import {profileOf} from './KnifeProfiles.js';import {KIND} from './AnimEventRunner.js';
const R=Math.PI/180,AX=['x','y','z','rx','ry','rz'],soft=(x,l)=>l*Math.tanh(x/l),LOOK=.32/11;
// толчки от событий. hand — [вниз/вверх м, назад м, тангаж рад, крен рад], cam — [тангаж°, крен°]
const PUSH={
  draw:{hand:[-.003,0,-.018,.010],cam:[-.10,.07]},flick:{hand:[0,0,.004,.012],cam:[0,.05]},catch:{hand:[-.0032,0,-.016,0],cam:[-.09,.03]},grip:{hand:[-.0016,0,-.008,0],cam:[-.04,0]},
  inspect_start:{hand:[-.0022,0,.010,.006],cam:[.05,.03]},inspect_loop:{hand:[-.0015,0,.006,-.006],cam:[.03,-.03]},
  slash:{hand:[0,0,0,0],cam:[0,.26]},stab:{hand:[0,0,0,0],cam:[-.20,0]},hit:{hand:[0,.014,.026,.012],cam:[.30,.12]}};
export class ViewmodelController{
  constructor(scene){
    this.root=new T.Group();this.pivot=new T.Group();this.mount=new T.Group();this.root.name='viewmodelRoot';this.pivot.name='weaponPivot';this.root.add(this.pivot);this.pivot.add(this.mount);scene.add(this.root);this.root.rotation.order=this.pivot.rotation.order='YXZ';
    this.p=profileOf('');this.id='';this.turn=1;this.grip=new T.Vector3(.12,-.17,-.32);
    const s=()=>new Spring();this.lookX=s();this.lookY=s();this.side=s();this.fwd=s();this.air=s();this.dip=s();this.low=s();this.amp=s();this.camP=s();this.camR=s();this.s={};for(const a of AX)this.s[a]=s();
    this.act={t:-1,name:'',v:new Float64Array(6),last:new Float64Array(6)};this.sum=new Float64Array(6);this.steps=0;this.last=0;this.clk=0;this.sgn=1;this.calm=false;
    this.sx=this.sy=this.bc=this.bs=this.ld=0} // то же самое чувствует кисть ножа (ProceduralKnifeAnimator.env)
  // чьи руки видны
  hold(o){if(this.mount.children[0]===o)return;this.mount.clear();if(o)this.mount.add(o)}
  equip(id,view,knife){this.id=id;this.p=profileOf(id);this.turn=knife?.6:1;const g=view.w||view.p;this.grip.set(g[0],g[1],g[2]);if(!knife)this.act.t=-1}
  clear(){for(const n of['lookX','lookY','side','fwd','air','dip','camP','camR'])this[n].x=this[n].v=0;for(const a of AX)this.s[a].x=this.s[a].v=0;this.act.t=-1}
  // ---------- что случилось
  look(dx,dy){const[w,,g]=this.p.sway,k=w*w*LOOK*g;this.lookX.v+=dx*k;this.lookY.v+=dy*k}
  land(v){const[w,z,g]=this.p.land;this.dip.kick(Math.min(.042,v*.0046)*g,w,z)}
  event(name,gain=1,late=0){
    const e=PUSH[KIND[name]||name],p=this.p;if(!e||!p.hit)return;const k=gain*p.hit*Math.max(0,1-late/.2),[w,z,g]=p.settle,s=this.s,h=e.hand;if(k<=0)return;if(KIND[name]==='flick')this.sgn=-this.sgn;const q=k*g;
    s.y.kick(h[0]*q,w,z);s.z.kick(h[1]*q,w,z);s.rx.kick(h[2]*q,w,z);s.rz.kick(h[3]*q*this.sgn,w,z);this.camP.kick(e.cam[0]*k,16,.55);this.camR.kick(e.cam[1]*k*this.sgn,14,.62)}
  // удар: dir — куда идёт клинок (0 — укол). Замах в обратную сторону, бросок, дальше доводит пружина
  attack(dir,heavy){this.sgn=dir||1;this.begin(heavy?'stab':'slash');const v=this.act.v;if(heavy){v[1]=-.004;v[2]=-.030;v[3]=-.045}else{v[0]=.010*dir;v[2]=-.006;v[4]=-.028*dir;v[5]=.050*dir}this.event(heavy?'stab':'slash')}
  draw(){this.begin('draw');const k=this.p.draw?.[1]||0,v=this.act.v;v[1]=-.030*k;v[2]=.014*k;v[3]=-.15*k;v[5]=.09*k}
  begin(name){const a=this.act;if(a.t>=0)this.release();a.t=0;a.name=name;a.v.fill(0);a.last.fill(0)}
  release(){const a=this.act;for(let i=0;i<6;i++)this.s[AX[i]].x+=a.last[i];a.t=-1;a.last.fill(0)} // что осталось от броска, забирает пружина
  // доля броска: −замах … 1 — конец; у доставания — сколько ещё осталось пройти
  phase(t){const p=this.p;if(this.act.name==='draw')return 1-p.draw[2](Math.min(1,t/p.draw[0]));const[a,k]=p.antic,[d,f]=p.snap;if(t<a){const u=t/a;return-k*u*(2-u)}return-k+(1+k)*f(Math.min(1,(t-a)/d))}
  get span(){const p=this.p;return this.act.name==='draw'?p.draw[0]:p.antic[0]+p.snap[0]}
  settle(dt){const[w,z]=this.p.settle;for(let i=0;i<6;i++)this.s[AX[i]].step(dt,w,z)}
  // ---------- кадр. m — {step: путь внутри шага 0…2.2 м, speed, side, fwd, vy, ground, crouch, bob}
  update(dt,m){
    dt=Math.min(dt,.05);const p=this.p,s=this.s,a=this.act,o=this.sum;this.clk+=dt;this.calm=!m.bob;
    let[w,z]=p.sway;this.lookX.step(dt,w,z);this.lookY.step(dt,w,z);const sx=this.sx=soft(this.lookX.x,.09),sy=this.sy=soft(this.lookY.x,.07);
    let g;[w,z,g]=p.tilt;this.side.step(dt,w,z,m.ground?m.side*.2:m.side*.12);this.fwd.step(dt,w,z,m.fwd*.2);this.air.step(dt,11,.7,m.ground?0:Math.max(-1,Math.min(1,m.vy*.16)));this.low.step(dt,13,.85,m.crouch?1:0);
    [w,z]=p.land;this.dip.step(dt,w,z);const ld=this.ld=this.dip.x;
    // шаг: фаза не рвётся на границе шагов, размах сам гаснет в покое
    if(m.step<this.last-.5)this.steps++;this.last=m.step;this.amp.step(dt,10,1,m.ground?m.bob*Math.min(1,m.speed/5):0);const b=Math.max(0,this.amp.x),ph=(this.steps+m.step/2.2)*Math.PI,c=Math.cos(ph),n=Math.sin(ph);this.bc=Math.cos(ph-.5)*b;this.bs=Math.sin(ph*2-.4)*b;
    const still=1-.6*b,t=this.clk;
    this.root.position.set(c*.008*b-sx*.35-this.side.x*.005*g+Math.sin(t*.75)*.0006*still,-n*n*.011*b+Math.sin(t*1.5)*.0016*still+sy*.3-ld-this.low.x*.012-this.air.x*.010*g,this.fwd.x*.004*g);
    this.root.rotation.set(-ld*.6+Math.sin(t*1.5+.6)*.0012*still,0,-this.side.x*.020*g);
    // замах, бросок, доводка
    // бросок обычно кончается посреди кадра: пружина подхватывает его ровно в этот миг, поэтому частота кадров не меняет движение
    o.fill(0);if(a.t>=0){const D=this.span,cut=a.t+dt>=D?Math.max(0,D-a.t):-1,k=this.phase(cut<0?a.t+dt:D);for(let i=0;i<6;i++)a.last[i]=a.v[i]*k;if(cut<0){a.t+=dt;this.settle(dt);for(let i=0;i<6;i++)o[i]=a.last[i]}else{this.settle(cut);this.release();this.settle(dt-cut)}}else this.settle(dt);
    for(let i=0;i<6;i++)o[i]+=s[AX[i]].x;const k=this.turn,q=this.grip;
    this.pivot.position.set(q.x+o[0],q.y+o[1],q.z+o[2]);this.mount.position.set(-q.x,-q.y,-q.z);this.pivot.rotation.set(sy*.7*k+o[3],sx*.8*k+o[4],(-sx*.9+c*.012*b)*k+o[5]);
    this.camP.step(dt,16,.55);this.camR.step(dt,14,.62);this.root.updateMatrixWorld(true)}
  // добавка к камере, рад. При выключенном покачивании камера не вздрагивает
  get pitch(){return this.calm?0:this.camP.x*R}
  get roll(){return this.calm?0:this.camR.x*R}
}
