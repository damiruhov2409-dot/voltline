// Звуковые профили ножей. Всё синтезируется: у каждого ножа своя сталь (частоты и длительность звона), рукоять (глухой отклик) и ножны.
// ring — частоты клинка, Гц; dec — сколько звенит, с; body — отклик рукояти, Гц; soft — мягкость рукояти 0…1; sheath — ножны; w — вес: чем тяжелее, тем ниже свист; parts — сколько подвижных частей брякает
export const SOUND={
  mahaon:{ring:[2150,3480,5230,7900],dec:.075,body:980,soft:.15,sheath:'pocket',w:.9,parts:2},
  blade:{ring:[1480,2690,4310,6500],dec:.10,body:520,soft:.75,sheath:'steel',w:1.15},
  klyk:{ring:[1720,3050,4720,6900],dec:.05,body:430,soft:.95,sheath:'kydex',w:1},
  zhalo:{ring:[2480,4120,6350,9100],dec:.16,body:1250,soft:.2,sheath:'leather',w:.8},
  kochevnik:{ring:[1050,1910,3240,5200],dec:.15,body:360,soft:.55,sheath:'leather',w:1.45},
  serp:{ring:[2700,4460,6700,9600],dec:.09,body:820,soft:.5,sheath:'kydex',w:.8,parts:1},
  kerambit:{ring:[2440,4050,6180,8800],dec:.11,body:640,soft:.7,sheath:'kydex',w:.85,parts:1},
  tesak:{ring:[980,1760,2980,4700],dec:.13,body:410,soft:.7,sheath:'steel',w:1.5},
  ostov:{ring:[2950,4870,7300,10200],dec:.22,body:1900,soft:0,sheath:'kydex',w:.7},
  sharnir:{ring:[2320,3890,5900,8600],dec:.07,body:1100,soft:.35,sheath:'pocket',w:.85,parts:1},
};
// S — инструменты синтеза из audio.js: {bp,lp,hp,rnd,SR}
export function knifeSounds(p,{bp,lp,hp,rnd,SR}){
  const G=(t,c,s)=>Math.exp(-(((t-c)/s)**2)),R=(a,b)=>a+Math.random()*(b-a),TW=6.28318;
  // удар по стали: щелчок шума и набор затухающих тонов
  const hit=(k=1,dec=1,amp=1,body=1)=>{const f=p.ring.map((f,i)=>[f*k*R(.985,1.015),R(0,TW),(1-.18*i)*R(.7,1),p.dec*dec/(1+i*.55)]),h=hp(2600),b=bp(p.body*R(.94,1.06),2.2),l=lp(1500);return t=>{if(t<0)return 0;const n=rnd(),e=Math.exp(-t/.0016);let s=h(n)*e*.9+(b(n*Math.exp(-t/.006))*3.2+l(n)*Math.exp(-t/.004)*.5)*body;for(const[w,a,g,d]of f)s+=Math.sin(TW*w*t+a)*g*Math.exp(-t/d)*.34*Math.min(1,t/.0006);return s*amp}};
  // воздух: частота поднимается к середине взмаха
  const air=(c,s,f0,f1,q=.9)=>{let y1=0,y2=0,x1=0,x2=0;const k=1/p.w,L=lp(4600);return t=>{const e=G(t,c,s),f=(f0+(f1-f0)*e)*k,w=TW*f/SR,al=Math.sin(w)/(2*q),a0=1+al,x=rnd(),y=(al*x-al*x2+2*Math.cos(w)*y1-(1-al)*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;return L(y)*e}};
  // трение: шероховатый шум с зерном
  const rub=(c,s,f,q,gr)=>{const b=bp(f,q);let g=1,v=1;return t=>{if(Math.random()<gr/SR)v=R(.25,1);g+=(v-g)*.012;return b(rnd())*G(t,c,s)*g}};
  // шлепок перчатки о рукоять
  const palm=(a=1)=>{const l=lp(780),b=bp(1450,1.1),h=hp(3000);return t=>t<0?0:(l(rnd())*Math.exp(-t/.016)*3.4+b(rnd())*Math.exp(-t/.010)*1.5+h(rnd())*Math.exp(-t/.004)*.12)*a};
  const mix=(...l)=>t=>{let s=0;for(const f of l)s+=f(t);return Math.tanh(s)},at=(f,d)=>t=>f(t-d),cloth=(c,s,a)=>{const l=lp(2400),h=hp(420);let g=1,v=1;return t=>{if(Math.random()<70/SR)v=R(.3,1);g+=(v-g)*.004;return h(l(rnd()))*G(t,c,s)*g*a}};
  const loose=p.parts||0,rattle=(d,n,a)=>Array.from({length:n},(_,i)=>at(hit(R(1.02,1.3),.4,a*R(.5,1)/(1+i*.6),.6),d+i*R(.011,.021)));
  const SH={kydex:()=>[at(hit(.62,.2,.55,2.2),.012),rub(.085,.045,2900,1.1,900),rub(.10,.05,5200,2,1400)],leather:()=>[cloth(.05,.04,2.2),rub(.10,.055,1500,.9,420),rub(.13,.045,4300,2.2,700)],steel:()=>[at(hit(.8,.5,.3,1),.01),rub(.11,.060,3600,2.4,1700),rub(.12,.055,6400,3,2100)],pocket:()=>[cloth(.06,.045,2.6),cloth(.13,.05,1.6)]};
  const o={
    draw:[.55,()=>mix(...SH[p.sheath](),...(p.sheath==='pocket'?[at(hit(1.1,.4,.18),.16)]:[at(hit(1,1.5,.30,.1),.15)])),.62],
    holster:[.42,()=>mix(...(p.sheath==='pocket'?[cloth(.07,.05,2.8),at(palm(.7),.12)]:p.sheath==='leather'?[rub(.06,.045,3400,1.8,600),cloth(.11,.04,1.8),at(palm(.8),.15)]:p.sheath==='steel'?[rub(.06,.045,4600,2.4,1900),at(hit(.7,.45,.75,1.6),.14)]:[rub(.06,.04,3300,1.4,1000),at(hit(.55,.18,.95,2.6),.13)])),.6],
    whoosh:[.30,()=>mix(air(.13,.055,420,1500),air(.14,.04,1500,3600,1.6)),.42],
    whirl:[.62,()=>{const a=air(.14,.09,500,1250),b=air(.40,.10,480,1150),r=rub(.27,.17,2100,1.2,260);return mix(a,b,t=>r(t)*.5*(1+.6*Math.sin(TW*3.6*t)))},.42],
    spin:[.30,()=>{const a=air(.11,.05,700,2200),r=rub(.11,.06,3900,2.5,800);return mix(a,t=>r(t)*.5,at(hit(1.2,.5,.10,.3),.05))},.42],
    flutter:[.30,()=>mix(air(.05,.028,900,2600,1.2),air(.16,.030,800,2300,1.2),at(hit(1.25,.35,.16,.5),.02),at(hit(1.12,.35,.20,.5),.125)),.46],
    clack:[.34,()=>mix(hit(1,.8,.9,1.2),at(hit(1.13,.7,.6,1),R(.008,.013)),...rattle(.026,loose,.22)),.6],
    shut:[.34,()=>mix(hit(.82,.5,.95,2),at(hit(.93,.45,.8,1.8),R(.006,.010)),at(palm(.5),.012),...rattle(.024,loose,.16)),.64],
    lock:[.26,()=>mix(hit(.9,.45,.7,1.8),at(hit(1.35,.3,.75,.8),R(.017,.022))),.6],
    catch:[.32,()=>mix(palm(1),at(hit(1,.35,.28,1),.004),...rattle(.014,1+loose*2,.20)),.56],
    grip:[.22,()=>mix(palm(.6),cloth(.03,.03,1.2)),.34],
    tick:[.14,()=>mix(hit(1.3,.35,.55,.7)),.30],
    roll:[.40,()=>mix(...Array.from({length:6},(_,i)=>at(hit(R(1,1.4),.2,R(.12,.24),.9),.03+i*.045+R(-.008,.008))),rub(.17,.11,p.soft>.5?900:1900,1,300)),.34],
    tap:[.95,()=>mix(hit(1,3.2,.8,.25)),.36],
    edge:[.60,()=>mix(rub(.27,.16,5600,3,2600),rub(.27,.17,3100,2,1500),at(hit(1,2.4,.16,0),.40)),.34],
    swing:[.34,()=>mix(air(.12,.045,360,1350),air(.125,.035,1300,3400,1.5),at(cloth(.05,.04,.5),.02)),.62],
    heavy:[.46,()=>mix(air(.17,.065,240,1050,.8),air(.18,.045,900,2700,1.4),at(cloth(.06,.05,.8),.02)),.72],
    hit:[.40,()=>mix(hit(1,1.3,.9,1),rub(.02,.02,4200,1.5,2000)),.62],
    flesh:[.24,()=>{const l=lp(620),b=bp(1500,1.2);return mix(t=>l(rnd())*Math.exp(-t/.024)*3.6,t=>b(rnd())*Math.exp(-t/.010)*1.2,cloth(.03,.03,1.1))},.7],
  };
  return o}
