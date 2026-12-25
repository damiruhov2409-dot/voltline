// Звуки механики оружия, шагов, попаданий и меню. Всё синтезируется: у каждого ствола своя сталь, вес, магазин, затвор и гильза.
// hz — высота звона деталей, pol — доля полимера (глуше), w — вес, mag — магазин: p полимер, s сталь, b короб; act — как звучит затвор; cas — размер гильзы, hull — пластиковая гильза
export const MECH={
  chizh:{hz:1.18,pol:.6,w:.6,mag:'s',cas:.8},strizh:{hz:1.05,pol:.15,w:.75,mag:'s',cas:.85},faza:{hz:1.26,pol:.7,w:.65,mag:'p',cas:.8},kulak:{hz:.86,pol:0,w:.95,mag:'s',cas:1.25},
  osa:{hz:1.12,pol:.5,w:.9,mag:'s',cas:.85},shmel:{hz:.88,pol:0,w:1.05,mag:'s',cas:.95},strekot:{hz:1.0,pol:.75,w:.95,mag:'p',cas:.9},
  duplet:{hz:.78,pol:0,w:1.15,mag:'s',cas:1.3,hull:1},molot:{hz:.74,pol:.1,w:1.2,mag:'s',cas:1.3,hull:1},
  granit:{hz:.80,pol:0,w:1.2,mag:'s',cas:1.1},linza:{hz:1.08,pol:.35,w:1.1,mag:'p',cas:1.05},klin:{hz:.96,pol:.85,w:1.15,mag:'p',cas:1.05},
  lis:{hz:.98,pol:.45,w:1.15,mag:'s',cas:1.25},igla:{hz:.66,pol:.05,w:1.5,mag:'b',cas:1.5},val:{hz:.62,pol:.1,w:1.7,mag:'b',cas:1.15},
};
const TW=6.28318,R=(a,b)=>a+Math.random()*(b-a),G=(t,c,s)=>Math.exp(-(((t-c)/s)**2)),at=(f,d)=>t=>t<d?0:f(t-d),mix=(...l)=>t=>{let s=0;for(const f of l)s+=f(t);return Math.tanh(s)};
function kit({bp,lp,hp,rnd,SR}){
  // удар двух деталей: щелчок и набор затухающих тонов; body — глухой отклик корпуса
  const hit=(F,dec,a=1,body=500,ba=1)=>{const f=F.map((v,i)=>[v*R(.975,1.025),R(0,TW),R(.65,1)*(1-.16*i),dec/(1+i*.6)]),h=hp(2400),b=bp(body*R(.94,1.06),1.8);return t=>{const n=rnd();let s=h(n)*Math.exp(-t/.0014)*.8+b(n*Math.exp(-t/.007))*3*ba;for(const[w,p,g,d]of f)s+=Math.sin(TW*w*t+p)*g*Math.exp(-t/d)*.32*Math.min(1,t/.0005);return s*a}};
  const thud=(f,d,a=1)=>{const l=lp(f*3);let p=0;return t=>{p+=TW*f*(1+.8*Math.exp(-t/.008))/SR;return(Math.sin(p)*Math.exp(-t/d)*.9+l(rnd())*Math.exp(-t/(d*.6))*2.2)*a}};
  const rub=(c,s,f,q,gr,a=1)=>{const b=bp(f*R(.95,1.05),q);let g=1,v=1;return t=>{if(Math.random()<gr/SR)v=R(.2,1);g+=(v-g)*.012;return b(rnd())*G(t,c,s)*g*a}};
  const cloth=(c,s,a=1,f=2300)=>{const l=lp(f*R(.85,1.15)),h=hp(380);let g=1,v=1;return t=>{if(Math.random()<75/SR)v=R(.25,1);g+=(v-g)*.004;return h(l(rnd()))*G(t,c,s)*g*a*2.4}};
  const palm=(a=1)=>{const l=lp(760),b=bp(1400,1.1);return t=>(l(rnd())*Math.exp(-t/.017)*3.2+b(rnd())*Math.exp(-t/.010)*1.4)*a};
  // пружина: быстрая дрожь с падающей частотой
  const coil=(f,d,a=1)=>{let p=0;return t=>{p+=TW*f*(1+.35*Math.sin(TW*62*t)+.4*Math.exp(-t/.03))/SR;return Math.sin(p)*Math.exp(-t/d)*.16*a}};
  return{hit,thud,rub,cloth,palm,coil,rnd,bp,lp,hp}}
export function gunSounds(id,S){
  const p=MECH[id],{hit,thud,rub,cloth,palm,coil,rnd,lp}=kit(S),z=p.hz,k=1-p.pol*.55,big=Math.sqrt(p.w),F=(...a)=>a.map(v=>v*z);
  const steel=(a=1,d=.05)=>hit(F(1180,2240,3710,5600),d*k*big,a,430*z/big,1),small=(a=1,d=.02)=>hit(F(2500,4150,6300),d,a,950*z,.8),poly=(a=1)=>hit(F(640,1130,1890),.014*big,a,360*z/big,1.6),mag=p.mag==='p'?poly:p.mag==='b'?(a=1)=>hit(F(410,820,1500,2600),.045,a,210,1.8):(a=1)=>hit(F(930,1740,3050,4700),.032,a,520*z,1.2);
  const brass=(a=1,d=.07,q=1)=>hit([3300,5200,7900,10300].map(v=>v*q/p.cas),d*p.cas,a,1900/p.cas,.3),hull=(a=1)=>hit([760,1420,2350],.016,a,620,1.8);
  const fall=(n,t0,gap,f)=>{const o=[];let t=t0,a=1;for(let i=0;i<n;i++){o.push(at(f(a),t));t+=gap*R(.75,1.2)*Math.pow(.66,i);a*=R(.45,.65)}return o},ratchet=(n,t0,dt,a)=>Array.from({length:n},(_,i)=>at(small(a*R(.6,1),.008),t0+i*dt*R(.9,1.1)));
  const rf=p.mag==='p'?1300:2500;
  return{
    cloth:[.34,()=>mix(cloth(.10,.05,1),cloth(.21,.04,.5,1500)),.26],grab:[.20,()=>mix(palm(.8),at(p.pol>.5?poly(.3):steel(.16,.02),.006)),.34],
    draw:[.52,()=>mix(cloth(.09,.05,1.1),at(palm(.9),.17),at(steel(.22*big,.04),.185),at(poly(.35),.20),at(small(.16),.29)),.46],
    pouch:[.36,()=>mix(cloth(.09,.045,1.3),at(mag(.34),.17),cloth(.23,.04,.7,1700)),.36],
    magrel:[.16,()=>mix(small(.75,.012),at(coil(1900*z,.03),.004),at(small(.35,.01),.022)),.42],
    magout:[.30,()=>mix(rub(.075,.040,rf*z,1.6,900,1.5),at(mag(.5),.012),at(mag(.42),.135)),.56],
    magin:[.34,()=>mix(rub(.055,.028,rf*1.15*z,1.7,900,1.4),at(mag(.95),.095),at(thud(150/big,.03,.55),.095),at(small(.8,.018),.112)),.74],
    magtap:[.20,()=>mix(palm(1),at(mag(.45),.003),thud(170/big,.028,.5)),.56],maghook:[.22,()=>mix(steel(.45,.02),at(rub(.02,.015,2100*z,2,800,1.2),.01),at(mag(.4),.05)),.46],
    rackb:[.34,()=>mix(rub(.060,.035,2700*z,1.7,1300,1.7),at(coil(620*z,.07),.02),at(steel(.95,.05),.105),at(thud(130/big,.025,.35),.105)),.72],
    rackf:[.34,()=>mix(rub(.030,.018,3000*z,1.8,1500,1.3),at(steel(1.1,.06),.052),at(thud(120/big,.035,.6),.053),at(small(.6,.02),.064),at(coil(900*z,.05),.055)),.84],
    slide:[.30,()=>mix(small(.6,.012),at(steel(1.15,.05),.030),at(thud(165/big,.028,.5),.031),at(small(.5,.02),.041)),.82],
    catchp:[.20,()=>mix(palm(.5),at(small(.85,.014),.012),at(poly(.4),.014)),.5],
    boltup:[.20,()=>mix(steel(.5,.02),at(small(.4),.01),rub(.05,.03,2300*z,2,900,.9)),.52],boltback:[.36,()=>mix(rub(.085,.050,2100*z,1.6,1700,1.8),at(steel(.9,.055),.150),at(thud(140/big,.03,.45),.150)),.68],
    boltfwd:[.36,()=>mix(rub(.080,.048,2500*z,1.6,1600,1.6),at(brass(.22,.02),.05),at(steel(.7,.04),.140)),.62],boltdn:[.26,()=>mix(steel(1,.045),thud(115/big,.035,.8),at(small(.6,.016),.018)),.76],
    shellin:[.28,()=>mix(at(p.hull?hull(.8):brass(.4,.03),.018),rub(.055,.022,1500,1.6,700,1),at(coil(760*z,.05),.05),at(small(.75,.016),.085),at(thud(210,.02,.4),.085)),.60],
    roundin:[.20,()=>mix(at(brass(.45,.03),.01),at(steel(.35,.02),.045)),.46],roundsin:[.42,()=>mix(...ratchet(6,.03,.022,.35),at(brass(.4,.03),.05),at(brass(.4,.03),.09),at(steel(.7,.03),.21)),.56],
    pumpb:[.32,()=>mix(rub(.055,.032,1500*z,1.3,900,2),at(steel(1,.045),.095),at(thud(120,.035,.7),.096)),.86],pumpf:[.32,()=>mix(rub(.045,.028,1750*z,1.3,900,1.8),at(steel(1.15,.05),.080),at(thud(105,.04,.85),.081),at(small(.6),.092)),.92],
    cylopen:[.24,()=>mix(small(.7,.014),at(steel(.6,.06),.035),at(rub(.02,.012,3100,2,900,.7),.01)),.56],cylclose:[.24,()=>mix(at(steel(1,.05),.020),at(small(.7,.018),.030),thud(150,.02,.4)),.72],cylspin:[.56,()=>{const o=[];let t=.01,d=.018;while(t<.5){o.push(at(small(R(.25,.4),.007),t));t+=d;d*=1.13}return mix(...o)},.44],
    clickw:[.10,()=>mix(small(.7,.010),at(poly(.3),.004)),.36],
    eject:[.62,()=>mix(steel(.35,.02),...Array.from({length:5},()=>at(p.hull?hull(R(.3,.6)):brass(R(.3,.6),.05,R(.94,1.06)),R(.10,.40)))),.52],
    brassfall:[.80,()=>mix(...Array.from({length:4},()=>fall(4,R(.02,.22),.15,a=>p.hull?hull(a*.7):brass(a*.55,.06,R(.95,1.05)))).flat()),.44],
    shell:[.62,()=>mix(...fall(5,.004,.15,a=>p.hull?hull(a):brass(a,.075,R(.97,1.03)))),p.hull?.34:.30],
    brkopen:[.36,()=>mix(small(.8,.014),rub(.08,.045,1300,2.4,420,1.2),at(steel(.8,.06),.135),at(thud(110,.04,.7),.136)),.74],brkclose:[.32,()=>mix(rub(.04,.022,1500,2.2,420,.8),at(steel(1.2,.07),.070),at(thud(95,.05,1),.071),at(small(.6),.082)),.9],
    coveru:[.40,()=>mix(small(.7,.014),at(coil(520,.09),.02),rub(.09,.05,1700,1.6,520,1),at(hit(F(720,1390,2300,3800),.10,.7,300,1),.17)),.60],coverd:[.36,()=>mix(at(hit(F(700,1330,2250,3700),.09,1.1,260,1.5),.060),at(thud(100,.045,.9),.061),at(small(.8),.078)),.84],
    boxout:[.44,()=>mix(small(.5),cloth(.12,.06,1.2,1500),at(mag(.6),.05),at(thud(120,.03,.5),.18)),.60],boxin:[.44,()=>mix(cloth(.07,.04,1,1500),at(mag(1),.125),at(thud(95,.045,.9),.126),at(steel(.5,.03),.142)),.80],
    beltin:[.70,()=>mix(...Array.from({length:11},(_,i)=>at(brass(R(.18,.34),.018,R(.8,1)),.03+i*.045*R(.85,1.15))),rub(.26,.17,2300,1.4,600,.7),at(steel(.6,.03),.56)),.58],
    dry:[.12,()=>mix(small(.9,.012),at(steel(.35,.014),.002)),.46]}}
// ---------- шаги, приземление и попадания по материалам
export const GROUND={paving:'stone',cobble:'stone',asphalt:'asph',moss:'grass',sand:'sand',snow:'snow',packed:'snow'};
export function groundSounds(m,S){
  const{hit,thud,rub,cloth,rnd,lp,hp,bp}=kit(S),hard={stone:[190,2600,.30],asph:[165,1800,.16],wood:[120,900,.10],metal:[150,2400,.12]}[m];
  // пятка и носок: два касания, у мягкого грунта — зернистый хруст
  const crunch=(c,s,f,gr,a)=>{const b=bp(f,.8);let e=0;return t=>{if(Math.random()<gr/SR_)e=R(.4,1);e*=.9975;return b(rnd())*e*G(t,c,s)*a}},SR_=S.SR;
  const foot=(v=1)=>{const d=R(.055,.075);if(hard){const[f,h,gr]=hard,tap=a=>{const l=lp(h*R(.85,1.15)),q=hp(420);return t=>q(l(rnd()))*Math.exp(-t/.010)*2.6*a};return[thud(f*R(.9,1.1),.020,.7*v),tap(v),at(tap(.55*v),d),at(thud(f*1.2,.014,.3*v),d),crunch(d+.01,.03,3200,gr*2600,.9),...(m==='metal'?[hit([310,740,1290,2140].map(q=>q*R(.96,1.04)),.11,.55*v,280,1)]:m==='wood'?[hit([210,430,890],.030,.6*v,240,1.6)]:[])]}
    const c={sand:[1900,2400,1.5],grass:[1200,1500,1.3],snow:[1500,5200,2.2]}[m];return[thud(m==='snow'?80:95,.030,.55*v),crunch(.035,.030,c[0],c[1],c[2]*v),crunch(d+.045,.028,c[0]*1.15,c[1],c[2]*.8*v),...(m==='grass'?[cloth(.05,.04,.6)]:[])]};
  const land=()=>[thud(70,.06,1.2),...foot(1.3),at(mix(...foot(.8)),.05),cloth(.08,.05,.6)];
  return{step:[.24,()=>mix(...foot()),.55,5],land:[.40,()=>mix(...land()),.8,2]}}
export function hitSounds(m,S){
  const{hit,thud,rnd,lp,hp,bp}=kit(S),deb=(f,n,d)=>Array.from({length:n},()=>at(hit([R(.8,1.2)*f,R(1.6,2.3)*f],.006,R(.08,.22),f*.6,.5),R(.03,d)));
  if(m==='metal')return[.50,()=>mix(hit([R(900,1300),R(1900,2600),R(3300,4300),R(5200,6400)],.13,1.1,420,1),thud(210,.02,.5)),.72,4];
  if(m==='wood')return[.26,()=>mix(hit([R(300,380),R(640,820),R(1300,1700)],.022,1,480,2),thud(150,.026,.7),...deb(1500,4,.14)),.7,4];
  if(m==='snow')return[.22,()=>{const l=lp(1500);return mix(thud(90,.03,.9),t=>l(rnd())*Math.exp(-t/.035)*2)},.6,3];
  if(m==='zing')return[.55,()=>{const f0=R(3200,4600),f1=f0*R(.35,.6),d=R(.25,.4),b=bp(3000,3);let p=0;return t=>{p+=TW*(f1+(f0-f1)*Math.exp(-t/d*2.2))*(1+.012*Math.sin(TW*R(38,40)*t))/S.SR;return Math.tanh((Math.sin(p)*.5+Math.sin(p*1.51)*.16)*Math.exp(-t/(d*.5))*Math.min(1,t/.004)+b(rnd())*Math.exp(-t/.01))}},.42,4];
  return[.34,()=>{const l=lp(2900),h=hp(900);return mix(thud(180,.018,.8),t=>h(l(rnd()))*Math.exp(-t/.013)*3.2,...deb(2300,7,.24))},.72,4]}
// ---------- меню: короткие собственные сигналы, ни один не взят из боя
export function uiSounds(S){
  const{hit,cloth,rnd,bp}=kit(S),note=(f,d,a,t0=0,f2=f)=>{let p=0;return at(t=>{p+=TW*(f2+(f-f2)*Math.exp(-t/.03))/S.SR;return(Math.sin(p)+.28*Math.sin(p*2)*Math.exp(-t/(d*.4))+.1*Math.sin(p*3.01)*Math.exp(-t/(d*.25)))*Math.exp(-t/d)*Math.min(1,t/.003)*a},t0)},tick=(f,a)=>hit([f,f*1.7],.005,a,f*.5,.6),air=(c,s,f,a)=>{const b=bp(f,.9);return t=>b(rnd())*G(t,c,s)*a};
  return{ui:[.14,()=>mix(tick(1900,.7),note(620,.030,.32)),.32],hover:[.07,()=>mix(tick(3100,.22),note(1040,.012,.2)),.12],back:[.16,()=>mix(tick(1300,.7),note(430,.036,.34,0,330)),.32],deny:[.26,()=>mix(tick(900,.5),note(210,.05,.6),note(196,.06,.6,.085)),.36],
    equip:[.36,()=>mix(cloth(.05,.03,.8),at(tick(1500,.9),.075),note(523,.09,.30,.08),note(784,.12,.26,.125)),.38],buy:[.40,()=>mix(tick(2100,.7),note(587,.08,.34,.01),note(880,.15,.34,.075),at(tick(2600,.3),.075)),.38],sell:[.36,()=>mix(tick(1600,.7),note(880,.07,.3,.01),note(587,.13,.34,.075)),.36],
    slider:[.05,()=>mix(tick(2700,.4)),.12],page:[.28,()=>mix(air(.08,.045,1500,1.1),air(.10,.035,3300,.5),at(tick(1700,.35),.12)),.26],mark:[.10,()=>mix(tick(3400,.8),note(1560,.022,.35)),.32],kill:[.42,()=>mix(tick(2500,.8),note(659,.07,.42),note(988,.17,.42,.062)),.42],grab:[.18,()=>mix(cloth(.03,.025,1),at(tick(1100,.6),.02)),.36]}}
