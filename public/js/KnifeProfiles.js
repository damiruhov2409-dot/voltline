// Вес ножей: у класса свои пружины, законы движения и сила толчка, у ножа — масса. Сами движения описаны в knifeanim.js.
// Кубическая кривая Безье, как cubic-bezier в CSS: по доле времени находит долю пути
export const bezier=(x1,y1,x2,y2)=>{const f=(a,b,s)=>((1-3*b+3*a)*s+3*b-6*a)*s*s+3*a*s,d=(a,b,s)=>(3*(1-3*b+3*a)*s+2*(3*b-6*a))*s+3*a;
  return u=>{if(u<=0)return 0;if(u>=1)return 1;let s=u;for(let i=0;i<6;i++){const k=d(x1,x2,s);if(Math.abs(k)<1e-5)break;s-=(f(x1,x2,s)-u)/k;s=s<0?0:s>1?1:s}return f(y1,y2,s)}};
export const easeOutBack=(b=1.7)=>u=>{u=(u<0?0:u>1?1:u)-1;return 1+(b+1)*u*u*u+b*u*u}; // проскакивает цель и возвращается
/* arm, wrist — рука и кисть: [частота, затухание, доля скорости цели]
   sway, tilt, land, settle — поворот взгляда, стрейф, приземление, доводка: [частота, затухание, сила]
   antic — замах перед ударом: [с, сила]; snap — бросок: [с, закон]; draw — доставание: [с, сила, закон]
   left — левая рука: [частота, затухание]; hit — сила толчка камеры и руки */
export const KNIFE_CLASS={
  // трюковые: мгновенный бросок, чёткая дуга, резкая остановка
  trick:{arm:[45,.94,.90],wrist:[31,.70,.80],sway:[17,.74,.80],tilt:[13,.82,.8],land:[17,.64,.85],settle:[25,.80,.8],antic:[.020,.45],snap:[.070,bezier(.16,.84,.24,1)],draw:[.26,.8,bezier(.18,.88,.22,1)],left:[14,.74],hit:.8},
  // обычные клинки и складные
  mid:{arm:[38,.95,.86],wrist:[24,.56,.70],sway:[13,.66,1],tilt:[10,.74,1],land:[14,.56,1],settle:[18,.66,1],antic:[.036,.8],snap:[.090,easeOutBack(1.1)],draw:[.32,1,easeOutBack(.9)],left:[12,.70],hit:1},
  // тяжёлые: видимый замах, больше инерции, долгая доводка
  heavy:{arm:[32,.92,.80],wrist:[21,.50,.62],sway:[10,.58,1.3],tilt:[8,.66,1.25],land:[11,.50,1.3],settle:[12.5,.52,1.4],antic:[.062,1.35],snap:[.125,easeOutBack(1.7)],draw:[.42,1.4,easeOutBack(1.6)],left:[9.5,.66],hit:1.45},
  // огнестрельное и гранаты: только взгляд, шаг и приземление; ударов и доставания здесь нет, отдача — в recoil.js
  gun:{sway:[14,.84,1],tilt:[11,.86,.7],land:[14,.62,1],settle:[18,.8,1],hit:0}};
const K=(cls,mass)=>({cls,mass,...KNIFE_CLASS[cls]});
export const KNIFE_PROFILES={
  mahaon:K('trick',.80),kerambit:K('trick',.85),serp:K('trick',1.1),
  tesak:K('heavy',1.35),kochevnik:K('heavy',1.40),
  blade:K('mid',1),klyk:K('mid',1),zhalo:K('mid',.75),ostov:K('mid',.80),sharnir:K('mid',.85)};
export const profileOf=id=>KNIFE_PROFILES[id]||KNIFE_CLASS.gun;
