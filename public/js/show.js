// Витрина: крупный предмет с вращением мышью, предмет в руках с анимациями, картинки карточек.
import * as T from 'three';import {ITEMS} from '/shared/items.js';import * as M from './models.js';import * as VM from './viewmodel.js';import * as PR from './profile.js';import * as A from './audio.js';import {gloveReady} from './hands.js';import {ProceduralKnifeAnimator} from './ProceduralKnifeAnimator.js';import {art} from './stickers.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a,b)=>Math.max(a,Math.min(b,x));
function lights(s,k=1){for(const[c,i,x,y,z]of[['#fff1de',3.2*k,-2.4,3.4,2.6],['#9fc0ff',1.5*k,3,1.2,-2.4],['#ff4a52',1.3*k,-3,.4,-2.2]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);s.add(l)}s.environmentIntensity=.85}
// ---------- руки от первого лица
export class Hands{
  constructor(){this.s=new T.Scene();lights(this.s);this.cam=new T.PerspectiveCamera(50,1,.01,10);this.anim=new ProceduralKnifeAnimator();this.t=0}
  set({team=0,skin=0,glove='field',id='blade',fin='std'}){
    const k=team+'-'+skin+'-'+glove+(M.isAgent(skin)&&!M.agentReady(skin)?(M.needAgent(skin),'?'):'');if(this.k!==k){if(this.arms)this.s.remove(this.arms.o);this.arms=new M.Arms(team,skin,glove);this.s.add(this.arms.o);this.k=k;this.id=null}
    if(this.id!==id||this.fin!==fin){this.id=id;this.fin=fin;this.h=M.HOLD[id];this.arms.hold(id,fin);this.anim.equip(id)}}
  play(n){n==='draw'?this.anim.draw():this.anim.inspect()}
  frame(dt,cv,snd,raw){this.t+=dt;const o=this.anim.step(dt,snd?A.fx:()=>{}),d={px:raw?0:-.05,py:(raw?0:.045)+Math.sin(this.t*1.5)*.0016,pz:0},vm=VM.get(this.h.k==='melee'?'knife':VM.classOf(this.id));this.cam.fov=vm.fov-(raw?0:10);VM.place(this.arms,this.id,this.h,M.viewOf(this.id,this.h.k),vm,o,d,{});M.studioDraw(this.s,this.cam,cv)}
}
let HV=null;const hands=()=>HV??=new Hands();
// ---------- предмет отдельно
class Solo{
  constructor(){this.s=new T.Scene();lights(this.s,1.1);this.cam=new T.PerspectiveCamera(24,1,.01,20);this.g=new T.Group();this.s.add(this.g)}
  set(id,fin='std'){const k=id+fin;if(this.k===k)return;this.k=k;this.g.clear();const w=M.weapon(id,fin),b=new T.Box3().setFromObject(w),c=b.getCenter(V());w.position.sub(c);this.g.add(w);const z=b.getSize(V());this.r=Math.max(z.z,z.y*1.6)/2}
  frame(cv,yaw,pit,zoom=1){const a=cv.width/cv.height;this.g.rotation.set(0,0,0);this.g.rotation.set(pit,yaw+Math.PI/2,0,'XYZ');this.cam.position.set(0,0,this.r/Math.tan(12*Math.PI/180)/Math.min(1.9,a)*1.12/zoom);this.cam.lookAt(0,0,0);M.studioDraw(this.s,this.cam,cv)}
}
let SO=null;const solo=()=>SO??=new Solo();
// ---------- витрина на странице: get() → {id, mode:'item'|'hands', fin, glove, skin}
export class Show{
  constructor(cv,get){
    this.cv=cv;this.get=get;this.yaw=-.35;this.pit=.16;this.zoom=1;this.vel=.25;let d=null;
    cv.onpointerdown=e=>{d=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!d)return;this.yaw+=(e.clientX-d[0])*.011;this.pit=cl(this.pit+(e.clientY-d[1])*.008,-1.3,1.3);this.vel=0;d=[e.clientX,e.clientY]};cv.onpointerup=cv.onpointercancel=()=>d=null;
    cv.onwheel=e=>{e.preventDefault();this.zoom=cl(this.zoom*(e.deltaY>0?.9:1.11),.7,2.4)};let last=performance.now();
    const f=t=>{if(!cv.isConnected)return;const dt=Math.min(.05,(t-last)/1000);last=t;this.draw(dt);requestAnimationFrame(f)};requestAnimationFrame(f)}
  draw(dt){const q=this.get();if(!q)return;const it=ITEMS[q.id];if(q.mode==='hands'||it?.type==='glove'){const h=hands();h.set({team:q.team||0,skin:q.skin||0,glove:it?.type==='glove'?q.id:q.glove||PR.glove(),id:it?.type==='glove'?q.with||PR.knife():q.id,fin:q.fin||'std'});h.frame(dt,this.cv,!q.raw,q.raw)}
    else{if(!this.vel);else this.yaw+=dt*this.vel;const s=solo();s.set(q.id,q.fin);s.frame(this.cv,this.yaw,this.pit,this.zoom)}}
  play(n){hands().play(n)}
}
// ---------- картинки карточек: рисуются по одной за кадр, чтобы меню не замирало
const IMG={},Qe=[];let busy=false;
function make(k){
  const[id,fin]=k.split('|'),cv=document.createElement('canvas');cv.width=420;cv.height=260;if(id.startsWith('stk:')){const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(art(id.slice(4)),85,5,250,250);return cv.toDataURL('image/webp',.92)}const it=ITEMS[id];
  if(it?.type==='glove'){const h=make.h??=new Hands();h.set({glove:id,id:'klyk'});h.anim.tr=null;const a=h.arms;a.r.w.visible=false;VM.place(a,'klyk',h.h,{p:[-.02,-.005,-.36],r:[-.4,.5,-.6]},{x:0,y:0,z:0,fov:50},{ro:.85},{},{F:1});h.cam.fov=42;h.cam.position.set(-.02,.03,0);h.cam.lookAt(.02,-.0,-.4);M.studioDraw(h.s,h.cam,cv)}
  else if(it?.type==='agent')M.portrait(id,cv,fin==='1'?1:0)
  else{const s=make.s??=new Solo();s.set(id,fin||'std');s.frame(cv,it?.type==='knife'?-.42:-.24,.2,it?.type==='knife'?1.04:1)}
  return cv.toDataURL('image/webp',.9);
}
async function pump(){const e=Qe.shift();if(!e){busy=false;return}const[ag]=e.k.split('|');if(M.isAgent(ag))await M.needAgent(ag);if(ITEMS[ag]?.type==='glove')await gloveReady(ag);try{IMG[e.k]=make(e.k)}catch(x){console.error('картинка',e.k,x)}for(const f of e.f)f(IMG[e.k]);requestAnimationFrame(pump)}
export function thumb(id,fin,f){const k=id+'|'+(fin??'');if(IMG[k])return f(IMG[k]);const q=Qe.find(e=>e.k===k);if(q)q.f.push(f);else Qe.push({k,f:[f]});if(!busy){busy=true;requestAnimationFrame(pump)}}
