// Все звуки синтезируются: каждый выстрел собран из удара, треска, хлопка газов, механики и эха.
let ac,out,rev,vol=.6;const BUF={},SR=44100;
const rnd=()=>Math.random()*2-1;
// простые фильтры для офлайн-синтеза
const lp=f=>{let y=0;const a=1-Math.exp(-6.2832*f/SR);return x=>y+=a*(x-y)},hp=f=>{const l=lp(f);return x=>x-l(x)};
const bp=(f,q)=>{const w=6.2832*f/SR,al=Math.sin(w)/(2*q),a0=1+al,b0=al/a0,a1=-2*Math.cos(w)/a0,a2=(1-al)/a0;let x1=0,x2=0,y1=0,y2=0;return x=>{const y=b0*x-b0*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y}};
function bake(name,dur,make,gain=1){const n=dur*SR|0,b=ac.createBuffer(1,n,SR),d=b.getChannelData(0),f=make();let mx=0;for(let i=0;i<n;i++){d[i]=f(i/SR);mx=Math.max(mx,Math.abs(d[i]))}const fade=Math.min(n,.02*SR);for(let i=0;i<n;i++)d[i]*=gain/(mx||1)*Math.min(1,(n-i)/fade);(BUF[name]??=[]).push(b)}
// p: body — частота удара, crack — яркость, dec — длина хлопка, tail — эхо улицы, mech — лязг затвора, sat — насыщение
const GUN={
  chizh:{body:165,crack:5200,dec:.055,tail:.22,mech:.35,sat:2.2,lo:.9},strizh:{body:180,crack:6000,dec:.048,tail:.2,mech:.4,sat:2.1,lo:.8},faza:{body:205,crack:6400,dec:.04,tail:.16,mech:.45,sat:2.2,lo:.7},kulak:{body:92,crack:4200,dec:.1,tail:.5,mech:.15,sat:3.6,lo:1.5},
  osa:{body:190,crack:5600,dec:.038,tail:.15,mech:.55,sat:2.2,lo:.7},shmel:{body:142,crack:4300,dec:.055,tail:.2,mech:.45,sat:2.4,lo:1},strekot:{body:168,crack:5000,dec:.045,tail:.17,mech:.5,sat:2.3,lo:.8},
  duplet:{body:62,crack:3000,dec:.16,tail:.62,mech:.1,sat:4,lo:1.9},molot:{body:70,crack:3300,dec:.14,tail:.58,mech:.12,sat:3.7,lo:1.8},
  klin:{body:135,crack:5400,dec:.06,tail:.3,mech:.4,sat:2.9,lo:1.05},linza:{body:128,crack:6200,dec:.062,tail:.34,mech:.42,sat:3,lo:1.05},granit:{body:98,crack:4400,dec:.082,tail:.42,mech:.4,sat:3.6,lo:1.45},
  lis:{body:96,crack:5800,dec:.1,tail:.66,mech:.1,sat:3.3,lo:1.4},igla:{body:56,crack:4600,dec:.17,tail:.95,mech:.1,sat:4.6,lo:2},val:{body:106,crack:4100,dec:.07,tail:.33,mech:.6,sat:3.4,lo:1.35},
};
function bakeGun(id,g){
  for(let v=0;v<3;v++){const k=1+(v-1)*.035;
    bake(id,.12+g.dec*3+g.tail,()=>{const h=hp(700),l1=lp(g.crack*k),l2=lp(950),l3=lp(240),lt=lp(1300),ht=hp(90),m1=bp(2350*k,9),m2=bp(3700*k,12),m3=bp(1240*k,7);let ph=0;const d=[.031,.047,.071,.102].map((t,i)=>[t*(.9+Math.random()*.3),.5/(i+1)]);
      return t=>{const n=rnd();let s=Math.exp(-t/.0011)*rnd()*1.5;s+=h(l1(n))*Math.exp(-t/(g.dec*.34))*1.7;s+=l2(n)*Math.exp(-t/g.dec)*2.4;const f=g.body*k*(1+3.2*Math.exp(-t/.007));ph+=6.2832*f/SR;s+=Math.sin(ph)*Math.exp(-t/(g.dec*1.15))*g.lo;s+=l3(n)*Math.exp(-t/(g.dec*1.9))*3.2*g.lo;
        let e=0;for(const[q,a]of d)if(t>q)e+=a*Math.exp(-(t-q)/(g.tail*.33));s+=ht(lt(rnd()))*e*.75;
        const x=t-.042;if(x>0){const c=rnd()*Math.exp(-x/.004)+(x>.035?rnd()*Math.exp(-(x-.035)/.005)*.8:0);s+=(m1(c)*1.5+m2(c)+m3(c))*g.mech*2.2}return Math.tanh(s*g.sat*.62)}},1);
    // издалека: без треска, с глухим раскатом
    bake(id+'~',.5+g.tail*1.7,()=>{const a=lp(720),b=lp(190),c=lp(520);let ph=0;return t=>{const n=rnd();ph+=6.2832*g.body*.8*(1+1.4*Math.exp(-t/.012))/SR;return Math.tanh((a(n)*Math.exp(-t/(g.dec*1.4))*2.6+b(n)*Math.exp(-t/(g.dec*3))*4*g.lo+Math.sin(ph)*Math.exp(-t/(g.dec*1.6))*g.lo+c(rnd())*(t>.05?Math.exp(-(t-.05)/(g.tail*.7)):t/.05)*.9)*1.5)}},1);
  }
}
const metal=(fs,dec)=>()=>{const b=fs.map(([f,q,a])=>[bp(f*(.97+Math.random()*.06),q),a]);return t=>{const n=rnd()*Math.exp(-t/.0025);let s=n*.35;for(const[f,a]of b)s+=f(n)*a*6*Math.exp(-t/dec);return Math.tanh(s*1.6)}};
function bakeAll(){
  for(const id in GUN)bakeGun(id,GUN[id]);
  for(let i=0;i<4;i++){for(const[n,f,g,d]of[['step',420,.9,.05],['stepw',260,1,.06],['steps',900,.5,.08]])bake(n,.16,()=>{const l=lp(f*(.85+Math.random()*.3)),b=lp(110),h=hp(300);return t=>{const e=Math.exp(-t/d)*(1-Math.exp(-t/.003)),s=t>.045?Math.exp(-(t-.045)/.03)*.5:0;return l(rnd())*(e+s)*g*2+b(rnd())*Math.exp(-t/.03)*5+(n==='steps'?h(rnd())*e*.16:0)}},.8);
    bake('ricochet',.16,()=>{const a=lp(3000),b=bp(1500+Math.random()*1500,6);return t=>{const n=rnd();return a(n)*Math.exp(-t/.014)+b(n)*Math.exp(-t/.05)*.8}},.7);bake('flesh',.14,()=>{const a=lp(520),b=hp(1800);return t=>a(rnd())*Math.exp(-t/.026)*3+b(rnd())*Math.exp(-t/.006)*.4},.9);
    bake('shell',.22,metal([[4200+i*260,40,1],[6900+i*310,50,.7],[9300,60,.4]],.05),.35)}
  bake('magout',.2,()=>{const a=metal([[950,8,1],[2100,14,.8],[3600,18,.5]],.03)(),l=lp(900);return t=>a(t)+l(rnd())*Math.exp(-Math.pow((t-.07)/.04,2))*.5},.8);bake('magin',.24,()=>{const a=metal([[620,6,1.2],[1500,10,1],[2900,14,.7]],.035)(),b=metal([[1900,16,1],[3300,18,.8]],.02)();return t=>a(t)*(t<.09?.45:.2)+(t>.08?b(t-.08)*1.3:0)},.95);
  bake('bolt',.32,()=>{const a=metal([[1300,10,1],[2600,16,1],[4100,22,.6]],.03)(),b=metal([[900,8,1.2],[2200,14,1.1],[3900,20,.7]],.04)(),n=bp(3200,2);return t=>a(t)*.8+n(rnd())*(t>.03&&t<.14?.35:0)+(t>.15?b(t-.15)*1.2:0)},.9);
  bake('draw',.24,()=>{const n=bp(1700,1.2),a=metal([[2100,14,1],[3700,20,.6]],.025)();return t=>n(rnd())*Math.exp(-Math.pow((t-.07)/.05,2))*.7+(t>.12?a(t-.12)*.6:0)},.55);bake('click',.05,metal([[2600,14,1],[4300,20,.6]],.008),.4);bake('dry',.08,metal([[1700,12,1],[3100,18,.9]],.014),.6);
  // попадание в голову: звон по шлему и глухой удар
  bake('head',.5,()=>{let a=0,b=0,c=0;const l=lp(700),h=hp(2500);return t=>{a+=6.2832*1870/SR;b+=6.2832*2795/SR;c+=6.2832*4410/SR;return Math.tanh((Math.sin(a)*Math.exp(-t/.085)+Math.sin(b)*Math.exp(-t/.06)*.7+Math.sin(c)*Math.exp(-t/.03)*.5+h(rnd())*Math.exp(-t/.004)*1.4+l(rnd())*Math.exp(-t/.02)*2.4)*1.3)}},.95);
  bake('headb',.3,()=>{const l=lp(480),h=bp(1500,3);let p=0;return t=>{p+=6.2832*(150-90*Math.min(1,t/.08))/SR;return Math.tanh((l(rnd())*Math.exp(-t/.03)*4+h(rnd())*Math.exp(-t/.012)*2+Math.sin(p)*Math.exp(-t/.06))*1.6)}},1);
  bake('knife',.24,()=>{const b=bp(2400,1.4);return t=>b(rnd())*Math.exp(-Math.pow((t-.08)/.045,2))*2.2},.5);
  // руки и ножи: шорох ткани, клинок из ножен, хват ладонью, щелчок складного ножа, свист оборота, чека
  bake('cloth',.3,()=>{const b=bp(900,.7),h=hp(2200);return t=>(b(rnd())*1.6+h(rnd())*.3)*Math.exp(-Math.pow((t-.11)/.06,2))},.3);bake('unsheathe',.42,()=>{const b=bp(4200,2.2),m=metal([[3100,30,1],[5200,40,.8],[7400,50,.5]],.12)();return t=>b(rnd())*Math.min(1,t/.02)*Math.exp(-t/.07)*1.4+(t>.07?m(t-.07)*.5:0)},.5);
  bake('catch',.14,()=>{const l=lp(700),h=hp(1800);return t=>l(rnd())*Math.exp(-t/.018)*3+h(rnd())*Math.exp(-t/.006)*.7},.6);for(let i=0;i<3;i++)bake('flick',.12,metal([[2300+i*180,18,1],[4100+i*220,24,.9],[6300,30,.5]],.018),.45);bake('spin',.26,()=>{const b=bp(1500,1.6);return t=>b(rnd())*(Math.exp(-Math.pow((t-.05)/.025,2))+.7*Math.exp(-Math.pow((t-.16)/.03,2)))*2},.3);bake('pin',.2,()=>{const m=metal([[3600,26,1],[5600,34,.8]],.03)(),c=metal([[2500,16,1]],.012)();return t=>c(t)+(t>.06?m(t-.06)*.9:0)},.5);
  bake('he',2.4,()=>{const a=lp(2600),b=lp(420),c=lp(120),e=lp(900);let p=0;return t=>{const n=rnd();p+=6.2832*(34+70*Math.exp(-t/.05))/SR;return Math.tanh((a(n)*Math.exp(-t/.05)*2.2+b(n)*Math.exp(-t/.22)*3.4+c(n)*Math.exp(-t/.5)*7+Math.sin(p)*Math.exp(-t/.28)*1.8+e(rnd())*(t>.12?Math.exp(-(t-.12)/.55):0)*.7)*1.7)}},1);
  bake('bomb',4.6,()=>{const a=lp(2200),b=lp(300),c=lp(80),e=lp(600);let p=0;return t=>{const n=rnd();p+=6.2832*(22+60*Math.exp(-t/.12))/SR;return Math.tanh((a(n)*Math.exp(-t/.09)*2.4+b(n)*Math.exp(-t/.6)*4+c(n)*Math.exp(-t/1.3)*10+Math.sin(p)*Math.exp(-t/.7)*2+e(rnd())*Math.exp(-t/1.4)*1.1)*1.8)}},1);
  bake('flash',1.4,()=>{const h=hp(1400),l=lp(500);let p=0;return t=>{p+=6.2832*3650/SR;return Math.tanh((h(rnd())*Math.exp(-t/.03)*3+l(rnd())*Math.exp(-t/.07)*3)*1.6)+Math.sin(p)*.12*Math.exp(-t/.5)}},1);bake('smoke',1.9,()=>{const b=bp(2300,.8),l=lp(700);return t=>b(rnd())*Math.min(1,t/.05)*Math.exp(-t/.6)+l(rnd())*Math.exp(-t/.03)*2},.6);
  // «Жар»: стекло, вспышка, ровное горение, шипение
  bake('fire',1.6,()=>{const g=metal([[3900,30,1],[5700,38,.9],[8100,46,.6]],.05)(),g2=metal([[4600,30,1],[7000,40,.7]],.04)(),l=lp(380),b=bp(900,.7);return t=>g(t)*1.1+(t>.06?g2(t-.06)*.8:0)+(l(rnd())*4.5+b(rnd())*.8)*Math.min(1,t/.09)*Math.exp(-t/.34)},.9);
  bake('burn',2,()=>{const l=lp(260),b=bp(1100,.6),h=hp(2600);let c=0;return t=>{if(Math.random()<.0009)c=1;c*=.985;const e=Math.min(1,t/.04,(2-t)/.04);return(l(rnd())*3.4*(.8+.2*Math.sin(t*9.42))+b(rnd())*.35+h(rnd())*c*.9)*e}},.75);
  bake('douse',1.3,()=>{const b=bp(4200,.7),h=hp(3000);return t=>(b(rnd())+h(rnd())*.4)*Math.min(1,t/.05)*Math.exp(-t/.38)},.6);bake('sear',.2,()=>{const b=bp(2600,.8),l=lp(300);return t=>b(rnd())*Math.exp(-t/.05)+l(rnd())*Math.exp(-t/.03)*2},.45);
}
export function init(){
  if(ac){ac.resume();return}ac=new AudioContext({sampleRate:SR});const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.attack.value=.002;c.release.value=.16;out=ac.createGain();out.gain.value=vol*1.25;c.connect(out).connect(ac.destination);init.bus=c;
  const n=SR*1.5|0,ir=ac.createBuffer(2,n,SR);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch),l=lp(2600),l2=lp(900);for(let i=0;i<n;i++){const t=i/SR;d[i]=(l(rnd())*Math.exp(-t/.16)+l2(rnd())*Math.exp(-t/.42)*.9)*(t<.012?0:1)*.9}for(const t of[.021,.034,.053,.08,.116]){const k=(t+(ch?.004:0))*SR|0;for(let j=0;j<60;j++)d[k+j]+=rnd()*.5*Math.exp(-j/18)}}rev=ac.createConvolver();rev.buffer=ir;const g=ac.createGain();g.gain.value=.5;rev.connect(g).connect(c);
  bakeAll();
}
export const setVol=v=>{vol=v;if(out)out.gain.value=v*1.25};
let L=[0,0,0];
export function listen(x,y,z,yaw){L=[x,y,z];if(!ac)return;const l=ac.listener,f=[-Math.sin(yaw),0,-Math.cos(yaw)];if(l.positionX){l.positionX.value=x;l.positionY.value=y;l.positionZ.value=z;l.forwardX.value=f[0];l.forwardY.value=0;l.forwardZ.value=f[2]}else{l.setPosition(x,y,z);l.setOrientation(...f,0,1,0)}}
function run(name,{pos,g=1,wet=0,rate=1,at=0,ref=5}={}){
  const l=BUF[name];if(!ac||!l)return;const s=ac.createBufferSource(),e=ac.createGain();s.buffer=l[Math.random()*l.length|0];s.playbackRate.value=rate*(.98+Math.random()*.04);e.gain.value=g;s.connect(e);let o=e;if(pos){const p=ac.createPanner();p.panningModel='HRTF';p.refDistance=ref;p.rolloffFactor=1.15;p.positionX.value=pos[0];p.positionY.value=pos[1];p.positionZ.value=pos[2];e.connect(p);o=p}o.connect(init.bus);if(wet){const w=ac.createGain();w.gain.value=wet;o.connect(w).connect(rev)}s.start(ac.currentTime+at);
}
// звучащие подолгу источники: огонь
const LP={};export function loop(k,name,pos,sec){stop(k);if(!ac||!BUF[name])return;const s=ac.createBufferSource(),e=ac.createGain(),p=ac.createPanner(),n=ac.currentTime;s.buffer=BUF[name][0];s.loop=true;p.panningModel='HRTF';p.refDistance=5;p.rolloffFactor=1.3;p.positionX.value=pos[0];p.positionY.value=pos[1];p.positionZ.value=pos[2];e.gain.setValueAtTime(.0001,n);e.gain.linearRampToValueAtTime(.95,n+.35);e.gain.setValueAtTime(.95,n+Math.max(.4,sec-.8));e.gain.linearRampToValueAtTime(.0001,n+sec+.2);s.connect(e).connect(p).connect(init.bus);s.start(n);s.stop(n+sec+.3);LP[k]=s;s.onended=()=>{if(LP[k]===s)delete LP[k]}}
export function stop(k){for(const i of k?[k]:Object.keys(LP))if(LP[i]){try{LP[i].stop()}catch{}delete LP[i]}}
export function shot(id,pos){
  if(!ac)return;if(id==='blade')return run('knife',{pos});if(!pos)return run(id,{g:.95,wet:.32});
  const d=Math.hypot(pos[0]-L[0],pos[1]-L[1],pos[2]-L[2]),k=Math.min(1,Math.max(0,(d-10)/28));if(k<1)run(id,{pos,g:1.15*(1-k),wet:.35,ref:7});if(k>0)run(id+'~',{pos,g:1.7*k,wet:.55,ref:10,at:d/340});
}
function tone(t,f,f2,g,type='sine',at=0){const o=ac.createOscillator(),e=ac.createGain(),n=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),n+t);e.gain.setValueAtTime(.0001,n);e.gain.exponentialRampToValueAtTime(g,n+.006);e.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(e).connect(init.bus);o.start(n);o.stop(n+t)}
const X={equip(){run('catch',{g:.6});run('unsheathe',{g:.35,at:.04});tone(.14,440,660,.06,'triangle',.05)},grab(){run('catch',{g:.4})},hover(){tone(.05,900,1100,.03,'triangle')},ui(){run('click',{g:.6});tone(.08,320,240,.07,'triangle')},back(){run('click',{g:.5});tone(.09,240,180,.06,'triangle')},buy(){run('magin',{g:.5});tone(.12,520,780,.08,'triangle',.05)},sell(){run('magout',{g:.5});tone(.12,620,400,.08,'triangle',.05)},
  hit(){run('flesh',{g:.55})},kill(){tone(.09,540,540,.12,'triangle');tone(.2,810,810,.14,'triangle',.07)},ouch(){run('flesh',{g:.9});tone(.12,160,70,.25,'sawtooth')},go(){tone(.5,196,196,.12,'sawtooth');tone(.6,294,294,.12,'sawtooth',.12)},
  win(){[196,294,392,588].forEach((f,i)=>{tone(.9,f,f,.11,'sawtooth',i*.14);tone(.9,f*2,f*2,.05,'triangle',i*.14)})},lose(){[294,247,196,147].forEach((f,i)=>tone(.8,f,f,.12,'sawtooth',i*.18))},plant(){[330,330,494,494].forEach((f,i)=>tone(.16,f,f,.16,'square',i*.13))},level(){[392,494,588,784].forEach((f,i)=>tone(.5,f,f,.1,'triangle',i*.09))}};
export const play=(k,pos)=>{if(!ac)return;if(k==='rel'){run('magout',{pos,g:.7});run('magin',{pos,g:.8,at:1.1});run('bolt',{pos,g:.8,at:1.6});return}if(k==='beep'){const o=ac.createOscillator(),e=ac.createGain(),p=ac.createPanner(),n=ac.currentTime;p.refDistance=6;if(pos){p.positionX.value=pos[0];p.positionY.value=pos[1];p.positionZ.value=pos[2]}o.type='square';o.frequency.value=1960;e.gain.setValueAtTime(.16,n);e.gain.setValueAtTime(.0001,n+.07);o.connect(e).connect(p).connect(init.bus);o.start(n);o.stop(n+.08);return}
  if(X[k])return X[k]();if(k==='land')return run('stepw',{pos,g:1.1,rate:.75});const big=['he','bomb','flash','fire'].includes(k);run(k,{pos,g:big?1.6:k==='head'||k==='headb'?1:.75,wet:big?.6:0,ref:big?14:5})};
