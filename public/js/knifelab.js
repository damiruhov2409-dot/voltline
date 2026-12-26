// Стенд проверки анимаций ножей. Открывается командой knifelab в консоли игры или страницей /knifelab.html.
// Крутит тот же ProceduralKnifeAnimator, что и игра: выбор ножа, осмотр и повтор по кругу, остановка, покадровый просмотр, исходный хват, оси вращения, замедление, запись видео.
import * as T from 'three';import {KNIVES,GLOVES} from '/shared/items.js';import * as M from './models.js';import * as VM from './viewmodel.js';import * as PR from './profile.js';import * as A from './audio.js';import {gloveReady} from './hands.js';import {ProceduralKnifeAnimator,sample,write,pose,frame,gripPose} from './ProceduralKnifeAnimator.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),NAME={none:'—',draw:'Достаёт',idle:'Покой',insp:'Осмотр',slash:'Удар',holster:'Убирает'},ACT=[['insp','Осмотр'],['draw','Достать'],['slash','Взмах'],['stab','Тяжёлый удар'],['holster','Убрать']],SP=[1,.5,.25,.1],EYE=[['eye','Из глаз'],['left','Слева'],['top','Сверху']];
let cur=null;
class Lab{
  constructor(host){
    this.anim=new ProceduralKnifeAnimator();this.id=PR.knife();this.glove=PR.glove();this.speed=1;this.loop=false;this.pause=false;this.dbg=false;this.eye='eye';this.count=0;this.near=9;this.nearNow=0;this.s0=pose();this.o0=frame();this.idle=pose();
    const el=this.el=document.createElement('section');el.id='klab';el.setAttribute('aria-label','Проверка анимаций ножей');
    el.innerHTML=`<canvas></canvas><aside class="glass"><h2>Ножи</h2><div class="kn" role="radiogroup" aria-label="Нож">${Object.entries(KNIVES).map(([k,v])=>`<button data-k="${k}" role="radio">${v.name}</button>`).join('')}</div><label>Перчатки<select>${Object.entries(GLOVES).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select></label></aside>
    <output class="glass" aria-live="off"></output><button class="x" aria-label="Закрыть">✕</button>
    <footer class="glass"><div>${ACT.map(([k,n],i)=>`<button data-a="${k}"${i?'':' class="go"'}>${n}</button>`).join('')}<button data-t="loop" aria-pressed="false">Повторять</button><button data-t="stop">Остановить</button><button data-t="grip">Исходный хват</button></div>
    <div><button data-t="pause" aria-pressed="false">Пауза</button><input type="range" min="0" max="1" step=".001" value="0" aria-label="Момент движения"><span class="sp" role="radiogroup" aria-label="Скорость">${SP.map(v=>`<button data-s="${v}" role="radio">${v===1?'1×':v+'×'}</button>`).join('')}</span></div>
    <div><span class="sp" role="radiogroup" aria-label="Откуда смотреть">${EYE.map(([k,n])=>`<button data-e="${k}" role="radio">${n}</button>`).join('')}</span><button data-t="dbg" aria-pressed="false">Оси вращения</button><button data-t="rec" aria-pressed="false">Записать видео</button></div></footer>`;
    host.append(el);const q=s=>el.querySelector(s);this.cv=q('canvas');this.info=q('output');this.bar=q('input');q('select').value=this.glove;q('select').onchange=e=>{this.glove=e.target.value;this.build()};q('.x').onclick=()=>this.close();
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.k)this.set(d.k);else if(d.a)this.act(d.a);else if(d.s)this.speed=+d.s;else if(d.e)this.eye=d.e;else if(d.t)this[d.t+'T']();this.marks()};
    this.bar.oninput=()=>{this.pause=true;const c=this.anim.tr||this.anim.clip('insp',this.vi||0);this.held=c;this.at=this.bar.value*c.d;this.marks()};
    this.key=e=>{if(e.target.matches?.('select'))return;const k={Escape:()=>this.close(),Space:()=>this.pauseT(),KeyF:()=>this.act('insp'),KeyL:()=>this.loopT(),KeyB:()=>this.dbgT()}[e.code];e.stopImmediatePropagation();if(k&&!e.repeat){e.preventDefault();k();this.marks()}};addEventListener('keydown',this.key,true);
    this.size=()=>{const k=Math.min(1.5,devicePixelRatio||1);this.cv.width=Math.min(2560,el.clientWidth*k|0)||1280;this.cv.height=Math.min(1440,el.clientHeight*k|0)||720};this.size();addEventListener('resize',this.size);
    this.s=new T.Scene();this.s.background=new T.Color('#a39a78');this.s.environmentIntensity=.6;const l=new T.DirectionalLight('#fff1de',3.2);l.position.set(-.9,1.5,.7);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-.6,right:.6,top:.6,bottom:-.6,near:.1,far:4});l.shadow.bias=-.0005;l.shadow.normalBias=.0014;this.s.add(l);this.cam=new T.PerspectiveCamera(58,16/9,.01,20);
    // метки осей видны сквозь руку
    const g=new T.SphereGeometry(.0042,14,10);this.dots=[['запястье','#7fc1cc'],['центр кулака','#7fcf9a'],['ось клинка','#ee5a60'],['ось рукояти','#dfa54c'],['центр оборота','#d58cff']].map(([n,c])=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));m.renderOrder=9;m.name=n;m.visible=false;this.s.add(m);return m});this.axes=new T.AxesHelper(.05);this.axes.material.depthTest=false;this.axes.renderOrder=9;this.axes.visible=false;this.s.add(this.axes);
    this.build();this.last=performance.now();const f=t=>{if(!this.el.isConnected)return;const dt=Math.min(.05,(t-this.last)/1000);this.last=t;this.tick(dt);this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)}
  build(){gloveReady(this.glove);if(this.arms)this.s.remove(this.arms.o);this.arms=new M.Arms(0,0,this.glove);this.s.add(this.arms.o);this.set(this.id)}
  set(id){this.id=id;this.h=M.HOLD[id];this.arms.hold(id,'std');this.anim.equip(id);this.pause=this.grip=false;this.count=0;this.near=9;this.held=null;this.marks()}
  act(k){const a=this.anim;this.pause=this.grip=false;this.held=null;this.near=9;if(k==='insp'){this.vi=a.ai;a.inspect();this.count++}else if(k==='draw')a.draw();else if(k==='holster')a.holster();else a.attack(k==='stab');this.name=k}
  loopT(){this.loop=!this.loop;if(this.loop&&!this.anim.tr)this.act('insp')}
  stopT(){this.loop=this.pause=this.grip=false;this.held=null;this.anim.stop()}
  gripT(){this.loop=this.pause=false;this.held=null;this.grip=!this.grip;if(this.grip)this.anim.stop()}
  pauseT(){this.pause=!this.pause;if(this.pause){this.held=this.anim.tr||this.anim.clip('insp',this.vi||0);this.at=this.anim.tr?this.anim.t:0}else if(this.held&&this.held===this.anim.tr)this.anim.t=this.at}
  dbgT(){this.dbg=!this.dbg}
  recT(){
    if(this.rec)return this.rec.stop();const ty=['video/mp4;codecs=avc1.42E028','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t)),r=this.rec=new MediaRecorder(this.cv.captureStream(60),{mimeType:ty,videoBitsPerSecond:14e6}),l=[];r.ondataavailable=e=>l.push(e.data);
    r.onstop=()=>{this.rec=null;const u=URL.createObjectURL(new Blob(l,{type:ty})),a=document.createElement('a');a.href=u;a.download=`voltline-${this.id}.${ty.includes('mp4')?'mp4':'webm'}`;a.click();setTimeout(()=>URL.revokeObjectURL(u),2e4);if(this.el.isConnected)this.marks()};r.start()}
  marks(){const d=this.el,on=(s,f)=>d.querySelectorAll(s).forEach(b=>b.setAttribute('aria-checked',f(b)));on('[data-k]',b=>b.dataset.k===this.id);on('[data-s]',b=>+b.dataset.s===this.speed);on('[data-e]',b=>b.dataset.e===this.eye);const p=(n,v)=>d.querySelector(`[data-t=${n}]`).setAttribute('aria-pressed',!!v);p('loop',this.loop);p('pause',this.pause);p('dbg',this.dbg);p('rec',this.rec);d.querySelector('[data-t=grip]').setAttribute('aria-pressed',!!this.grip)}
  tick(dt){
    const a=this.anim;let o;
    if(this.grip)o=write(gripPose(this.id,this.s0),this.o0);
    else if(this.pause)o=write(sample(this.held,this.at,this.s0),this.o0);
    else{o=a.step(dt*this.speed,A.fx);if(this.loop&&!a.tr&&a.it>.35)this.act('insp')}
    const c=this.pause?this.held:a.tr,t=this.pause?this.at:a.t;if(c&&document.activeElement!==this.bar||this.pause)this.bar.value=c?t/c.d:0;
    VM.place(this.arms,this.id,this.h,M.viewOf(this.id,'melee'),{x:0,y:0,z:0},o,{},{});this.measure();
    const C=this.cam,e=this.eye;if(e==='eye'){C.position.set(0,0,0);C.rotation.set(0,0,0);C.fov=58}else{const p=this.fist;C.fov=40;C.position.copy(p).add(e==='left'?V(-.62,.05,.12):V(.02,.62,.10));C.lookAt(p.x,p.y,p.z)}
    M.studioDraw(this.s,C,this.cv);if(this.dbg)this.labels();this.text(c,t)}
  // ближайшая к глазам точка ножа и положения осей
  measure(){
    const g=this.arms.r.gun,F=M.fieldFor(this.id).P,u=this.arms.r.w.userData,v=this.v??=V(),ob={root:this.arms.r.w.getObjectByName('gun')||g,bl:u.bl||this.arms.r.w.getObjectByName('bl'),hb:u.hb||this.arms.r.w.getObjectByName('hb')};this.arms.o.updateMatrixWorld(true);let m=9;for(const n in F){const p=F[n].pts,W=ob[n].matrixWorld;for(let i=0;i<p.length;i+=9){v.set(p[i],p[i+1],p[i+2]).applyMatrix4(W);const d=v.length();if(d<m)m=d}}this.nearNow=m;if(m<this.near)this.near=m;
    const D=this.dots,h=this.h;this.arms.r.b.hand_r.getWorldPosition(D[0].position);const G=M.gripOf(this.id);D[1].position.copy(D[0].position).add(v.copy(G.F).multiplyScalar(.088).addScaledVector(G.P,.022).transformDirection(g.matrixWorld).multiplyScalar(Math.hypot(.088,.022)));this.fist=D[1].position;
    if(ob.bl)ob.bl.getWorldPosition(D[2].position);if(ob.hb)ob.hb.getWorldPosition(D[3].position);if(h.c)D[4].position.set(h.c[1]*-1,h.c[0],0).applyMatrix4(ob.root.matrixWorld);D.forEach((d,i)=>d.visible=this.dbg&&(i<2||(i===2?!!ob.bl:i===3?!!ob.hb:!!h.c)));this.axes.visible=this.dbg;ob.root.matrixWorld.decompose(this.axes.position,this.axes.quaternion,v)}
  labels(){const g=this.cv.getContext('2d'),W=this.cv.width,H=this.cv.height,k=H/900;g.font=`700 ${17*k}px "Sofia Sans Condensed",sans-serif`;g.textBaseline='middle';this.dots.forEach((d,i)=>{if(!d.visible)return;const p=this.v.copy(d.position).project(this.cam),x=(p.x+1)/2*W,y=(1-p.y)/2*H,l=x+(i%2?-1:1)*70*k,q=y-(40+i*16)*k,w=g.measureText(d.name).width;g.strokeStyle='#fffc';g.lineWidth=1.4*k;g.beginPath();g.moveTo(x,y);g.lineTo(l,q);g.stroke();g.fillStyle='#0b0c0ed0';g.fillRect(l-w/2-6*k,q-12*k,w+12*k,24*k);g.fillStyle='#'+d.material.color.getHexString();g.fillText(d.name,l-w/2,q)})}
  text(c,t){
    const a=this.anim,p=a.pf;let drift='—';if(!this.pause&&!this.grip&&!a.tr&&a.it>.9){sample(p.idle,a.it,this.idle);drift=(a.cur.p.distanceTo(this.idle.p)*1e3).toFixed(1)+' мм, '+(a.cur.q.angleTo(this.idle.q)*57.3).toFixed(1)+'°'}
    const s=`${this.grip?'Исходный хват':this.pause?'Пауза':NAME[a.state]}${c?` · ${t.toFixed(2)} из ${c.d.toFixed(2)} с`:''}|Осмотров подряд: ${this.count}|Нож до глаз: ${(this.nearNow*100).toFixed(1)} см, ближе всего ${(this.near*100).toFixed(1)} см|Отклонение от хвата: ${drift}`;if(s!==this.st){this.st=s;this.info.innerHTML=s.split('|').map((x,i)=>i?`<span>${x}</span>`:`<b>${x}</b>`).join('')}}
  close(){this.rec?.stop();cancelAnimationFrame(this.raf);removeEventListener('keydown',this.key,true);removeEventListener('resize',this.size);this.el.remove();this.s.remove(this.arms.o);this.dots.forEach(d=>d.material.dispose());this.dots[0].geometry.dispose();this.axes.dispose();this.s.traverse(o=>o.shadow?.map?.dispose());if(cur===this)cur=null;this.onclose?.()}
}
export function open(host=document.body,onclose){if(cur)return cur;cur=new Lab(host);cur.onclose=onclose;return cur}
