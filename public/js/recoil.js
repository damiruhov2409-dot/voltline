// Отдача из четырёх независимых частей:
//   оружие — куда уходит следующая пуля (рисунок очереди из shared/weapons.js);
//   камера — плавно идёт за рисунком и коротко вздрагивает от каждого выстрела;
//   руки — толчок ствола в кистях и более медленный толчок плеча, вместе с моделью;
//   возврат — после паузы всё само приходит назад, но не отнимает у игрока то, что он уже вытянул мышью.
// Случайных рывков нет: сторона толчка берётся из рисунка очереди, поэтому одинаковая стрельба выглядит и ощущается одинаково.
import {recoilAt,recoilN} from '/shared/weapons.js';

// Пружина считается точной формулой, поэтому ведёт себя одинаково и при 60, и при 240 кадрах.
class Spring{
  constructor(){this.x=0;this.v=0}
  // толчок, после которого пружина дойдёт ровно до peak
  kick(peak,w,z=1){this.v+=peak*w*(z>=.999?Math.E:Math.exp(z*Math.acos(z)/Math.sqrt(1-z*z)))}
  step(dt,w,z=1,to=0){
    const y=this.x-to,e=Math.exp(-z*w*dt);
    if(z>=.999){const c=this.v+w*y;this.x=to+(y+c*dt)*e;this.v=(this.v-w*c*dt)*e;return}
    const d=w*Math.sqrt(1-z*z),B=(this.v+z*w*y)/d,c=Math.cos(d*dt),s=Math.sin(d*dt);
    this.x=to+e*(y*c+B*s);this.v=e*(-z*w*(y*c+B*s)+d*(-y*s+B*c));
  }
}

/* Характер каждого ствола.
   cam  — доля рисунка, которую показывает камера; вздрагивание вверх, вбок и наклон (градусы); скорость пружины
   gun  — толчок ствола в кистях: назад (м), вверх, вбок, наклон (градусы); скорость и вязкость пружины
   body — плечо: назад и вниз (м), скорость
   back — пауза до возврата (с, 0 — чуть больше темпа стрельбы) и скорость возврата */
export const FEEL={
  chizh:  {cam:[.80,.38,.06,.25,34],gun:[.022,4.2,.6,1.2,24,.72],body:[.006,.003,11],back:[.13,10]},
  strizh: {cam:[.78,.34,.08,.30,36],gun:[.020,3.6,.8,1.4,27,.70],body:[.005,.003,12],back:[.12,11]},
  faza:   {cam:[.66,.26,.10,.35,38],gun:[.015,2.6,1.1,1.8,32,.66],body:[.008,.004,10],back:[0,9]},
  kulak:  {cam:[.85,1.1,.15,.60,22],gun:[.046,9.5,1.0,2.4,13,.74],body:[.020,.010,7.5],back:[.17,6]},
  osa:    {cam:[.64,.18,.08,.30,40],gun:[.012,1.3,.5,1.2,36,.62],body:[.010,.003,11],back:[0,9.5]},
  shmel:  {cam:[.66,.28,.06,.25,32],gun:[.019,1.7,.4,.9,27,.68],body:[.012,.004,9.5],back:[0,8]},
  strekot:{cam:[.62,.20,.10,.35,36],gun:[.013,1.4,.6,1.3,31,.60],body:[.011,.003,10],back:[0,8.5]},
  duplet: {cam:[.90,2.0,.25,1.0,18],gun:[.075,8.0,.8,2.6,11,.78],body:[.035,.014,6.5],back:[.18,5]},
  molot:  {cam:[.90,1.6,.20,.80,19],gun:[.062,6.5,.6,1.8,12,.80],body:[.030,.012,7],back:[.16,5.5]},
  linza:  {cam:[.62,.24,.05,.20,36],gun:[.018,1.5,.35,.8,30,.66],body:[.012,.003,10],back:[0,8]},
  granit: {cam:[.64,.42,.10,.45,29],gun:[.030,2.4,.6,1.5,23,.70],body:[.018,.005,8.5],back:[0,6.5]},
  klin:   {cam:[.64,.28,.06,.30,33],gun:[.021,1.8,.5,1.0,27,.70],body:[.014,.004,9.5],back:[0,7.5]},
  lis:    {cam:[1,1.2,.10,.40,20],gun:[.050,4.5,.3,1.0,13,.82],body:[.026,.008,7],back:[.16,5]},
  igla:   {cam:[1,2.2,.20,.70,15],gun:[.085,6.5,.4,1.6,9.5,.86],body:[.045,.014,5.5],back:[.20,4.2]},
  val:    {cam:[.58,.30,.14,.60,26],gun:[.024,1.3,.7,1.6,20,.60],body:[.022,.005,7],back:[0,5.5]},
};
const SP=['cu','cs','pu','ps','pr','gz','gx','gy','gr','bz','by'],cl=(v,a,b)=>Math.max(a,Math.min(b,v)),R=Math.PI/180;

export class Recoil{
  constructor(){this.clear()}
  clear(){this.a=[0,0];this.pull=[0,0];this.n=0;this.seq=0;this.since=9;this.w=null;this.f=null;this.cut=[14,.62];for(const k of SP)this[k]=new Spring()}
  // углы камеры в градусах: вверх, вправо, наклон
  get up(){return this.cu.x+this.pu.x}get side(){return this.cs.x+this.ps.x}get roll(){return this.pr.x}
  // насколько пули уходят от центра экрана, градусы: вверх и вправо
  get off(){return[this.a[0]-this.up,this.a[1]-this.side]}
  // Выстрел: возвращает увод этой пули и готовит увод следующей. soft — присед и опора смягчают толчок, но не меняют рисунок.
  fire(id,w,soft=1){
    const f=FEEL[id],aim=[...this.a];if(!f||!w.recoil)return aim;if(this.w!==w){this.w=w;this.f=f;this.n=recoilN(w,this.a[0])}
    const p0=recoilAt(w,this.n),p1=recoilAt(w,this.n+1);this.n++;for(const i of[0,1])this.a[i]=p1[i]+(this.a[i]-p0[i])*.7;
    // одиночный выстрел бьёт резче, в долгой очереди стрелок уже упёрся: отдельные толчки слабее, но ствол заметнее гуляет
    const hold=w.auto?cl((this.n-1)/6,0,1):0,one=soft*(1-.45*hold),walk=1+.6*hold,dir=cl((p1[1]-p0[1])*2.2+.45*Math.sin(++this.seq*2.4),-1,1),[,u,s,r,cw]=f.cam,[bk,gu,gs,gr,gw,gz]=f.gun;
    this.pu.kick(u*one,cw,.8);this.ps.kick(s*one*dir,cw,.8);this.pr.kick(r*one*-dir,cw*.7,.7);
    this.gz.kick(bk*soft*(1-.2*hold),gw,gz);this.gx.kick(gu*R*one,gw,gz);this.gy.kick(gs*R*walk*-dir,gw,gz);this.gr.kick(gr*R*walk*-dir,gw,gz);
    this.bz.kick(f.body[0]*soft*(1-.5*hold),f.body[2],1);this.by.kick(-f.body[1]*soft,f.body[2],1);this.since=0;return aim;
  }
  // взмах ножом чуть ведёт кадр, прицел стоит на месте
  slash(s,heavy){this.pr.kick(.26*s,14,.62);this.gr.kick(.022*s,14,.62);this.gy.kick(.004*s,14,.65);if(heavy){this.pu.kick(-.2,14.5,.7);this.gx.kick(-.036,14.5,.7)}}
  // игрок ведёт мышь против отдачи: запоминаем, сколько он уже вернул сам (градусы вверх и вправо)
  mouse(up,side){const c=[this.cu.x,this.cs.x],d=[up,side];for(const i of[0,1])this.pull[i]=cl(this.pull[i]-d[i],Math.min(0,c[i]),Math.max(0,c[i]))}
  // Шаг кадра. Возвращает поправку взгляда в градусах: на неё камера не опускается, потому что игрок уже опустил её мышью.
  step(dt){
    const f=this.f,w=this.w,fix=[0,0];this.since+=dt;
    if(f){
      const wait=f.back[0]||75/w.rpm+.01,t=this.since-wait,rest=t>0,ease=cl(t/.09,0,1),c0=[this.cu.x,this.cs.x];
      if(rest){const k=Math.exp(-dt*f.back[1]*ease),m=Math.hypot(...this.a),q=m>1e-4?Math.max(0,m*k-dt*1.2*ease)/m:0;this.a[0]*=q;this.a[1]*=q;this.n=recoilN(w,this.a[0])}
      const cw=rest?f.cam[4]*.6:f.cam[4];this.cu.step(dt,cw,1,this.a[0]*f.cam[0]);this.cs.step(dt,cw,1,this.a[1]*f.cam[0]);
      const c1=[this.cu.x,this.cs.x];for(const i of[0,1]){if(rest){const d=c0[i]-c1[i],p=this.pull[i];fix[i]=p>0?cl(d,0,p):cl(d,p,0);this.pull[i]-=fix[i]}this.pull[i]=cl(this.pull[i],Math.min(0,c1[i]),Math.max(0,c1[i]))}
    }
    const cw=f?f.cam[4]:20,[gw,gz]=f?[f.gun[4],f.gun[5]]:this.cut,bw=f?f.body[2]:9;
    this.pu.step(dt,cw,.8);this.ps.step(dt,cw,.8);this.pr.step(dt,cw*.7,.7);for(const k of['gz','gx','gy','gr'])this[k].step(dt,gw,gz);this.bz.step(dt,bw);this.by.step(dt,bw);
    return fix;
  }
  // добавка к положению рук и оружия; ствол дополнительно смотрит туда, куда на самом деле уходят пули
  view(d){const o=this.off;d.pz+=this.gz.x+this.bz.x;d.py+=this.by.x;d.rx+=this.gx.x+cl(o[0],-3,6)*R*.5;d.ry+=this.gy.x-cl(o[1],-3,3)*R*.5;d.rz+=this.gr.x}
}
