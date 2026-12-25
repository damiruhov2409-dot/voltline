// Тренировка отдачи: точность, урон и дальность попаданий, рисунок последней очереди, смена мишеней и оружия.
import {WEAPONS,recoilAt} from '/shared/weapons.js';
const RAD=Math.PI/180,$=i=>document.getElementById(i),pct=(a,b)=>b?Math.round(a/b*100)+'%':'–';
export const GUNS=Object.keys(WEAPONS).filter(k=>WEAPONS[k].recoil),TARGETS={mix:'разные',still:'стоят',move:'движутся'};
const PART={head:'голова',body:'корпус',legs:'ноги'};
export class Range{
  constructor(){this.k='mix';this.el=$('range');this.on=false}
  start(){
    this.on=true;this.el.hidden=false;this.el.innerHTML=`<h3>Тренировка</h3><dl><dt>Выстрелы</dt><dd data-i="sh"></dd><dt>Попадания</dt><dd data-i="hit"></dd><dt>Точность</dt><dd data-i="acc" class="big"></dd><dt>В голову</dt><dd data-i="hs"></dd><dt>Мишени поражены</dt><dd data-i="k"></dd></dl><p data-i="last"></p><canvas width="440" height="330"></canvas><p data-i="grp"></p><ul><li><kbd>T</kbd>Мишени: <b data-i="tg"></b></li><li><kbd>[</kbd><kbd>]</kbd><b data-i="gun"></b></li><li><kbd>B</kbd>Всё оружие</li><li><kbd>X</kbd>Сбросить счёт</li></ul>`;
    this.i={};for(const e of this.el.querySelectorAll('[data-i]'))this.i[e.dataset.i]=e;this.cv=this.el.querySelector('canvas');this.reset();
  }
  stop(){this.on=false;this.el.hidden=true;for(const e of document.querySelectorAll('.dmg'))e.remove()}
  reset(){this.sh=this.hit=this.hs=this.kills=0;this.best=null;this.wait=[];this.b=null;this.first=new Map();this.set('last','Стреляйте по мишеням');this.show();this.draw()}
  set(k,t){if(this.i[k].textContent!==t)this.i[k].textContent=t}
  gun(id){if(!this.on)return;this.set('gun',WEAPONS[id]?.name||'');if(id!==this.id&&this.b?.id!==id&&WEAPONS[id]?.recoil){this.id=id;this.b=null;this.draw()}this.id=id}
  show(){this.set('sh',''+this.sh);this.set('hit',''+this.hit);this.set('acc',pct(this.hit,this.sh));this.set('hs',pct(this.hs,this.hit));this.set('k',''+this.kills);this.set('tg',TARGETS[this.k])}
  // dirs — настоящие направления пуль, yaw и pitch — куда смотрел игрок в момент выстрела
  shot(id,w,dirs,yaw,pitch,t){
    if(!this.on)return;this.sh++;if(!this.b||this.b.id!==id||t-this.b.t>Math.max(.4,120/w.rpm))this.b={id,w,yaw,pitch,p:[],n:0};const b=this.b;b.t=t;b.n++;
    for(const d of dirs){let s=Math.atan2(-d[0],-d[2])-b.yaw;s=Math.atan2(Math.sin(s),Math.cos(s));b.p.push([Math.asin(d[1])/RAD-b.pitch/RAD,-s/RAD*Math.cos(b.pitch),0,b.n])}
    this.wait=this.wait.filter(x=>t-x.t<.8);this.wait.push({t,b,n:b.n});this.show();this.draw();
  }
  // ответ сервера на выстрел: какие пули попали
  res(ends){
    if(!this.on)return;const x=this.wait.shift(),h=ends.filter(e=>e[3]>=2);if(!h.length)return;this.hit++;if(h.some(e=>e[3]===3))this.hs++;
    if(x){const l=x.b.p.filter(p=>p[3]===x.n);ends.forEach((e,i)=>{if(l[i]&&e[3]>=2)l[i][2]=e[3]})}this.show();this.draw();
  }
  damage(m,eye,t,scr){
    if(!this.on)return;const d=Math.hypot(m.x-eye[0],m.y-eye[1],m.z-eye[2]),q=m.q;if(!this.first.has(q))this.first.set(q,t);let s=`Урон ${m.v}, ${m.head?PART.head:PART.body}, ${d.toFixed(0)} м`;
    if(m.kill){this.kills++;const f=t-this.first.get(q);this.first.delete(q);s=`Мишень поражена за ${f.toFixed(2).replace('.',',')} с, ${d.toFixed(0)} м`}this.set('last',s);this.show();
    if(!scr)return;const e=document.createElement('div');e.className='dmg'+(m.head?' h':'');e.textContent=m.v;e.style.left=scr[0]+'px';e.style.top=scr[1]+'px';$('hud').append(e);const dx=(Math.random()-.5)*50;e.animate([{opacity:0,transform:'translate(-50%,0) scale(.7)'},{opacity:1,transform:`translate(calc(-50% + ${dx*.3}px),-18px) scale(1.15)`,offset:.15},{opacity:1,transform:`translate(calc(-50% + ${dx*.7}px),-42px)`,offset:.65},{opacity:0,transform:`translate(calc(-50% + ${dx}px),-62px)`}],{duration:900,easing:'ease-out'}).onfinish=()=>e.remove();
  }
  // последняя очередь: точки — настоящие пули относительно первой точки прицеливания, тонкая линия — куда ушло бы без контроля
  draw(){
    const g=this.cv.getContext('2d'),W=440,H=330,b=this.b,w=b?.w||WEAPONS[this.id];g.clearRect(0,0,W,H);const n=b?.n||0,P=[];if(w?.recoil)for(let i=0;i<Math.max(n,Math.min(w.mag,30));i+=.5)P.push(recoilAt(w,i));
    let up=3,dn=1.5,sd=2.5;for(const p of[...P,...(b?.p||[])]){up=Math.max(up,p[0]);dn=Math.max(dn,-p[0]);sd=Math.max(sd,Math.abs(p[1]))}const k=Math.min((H-40)/(up+dn),(W-40)/2/sd),X=s=>W/2+s*k,Y=u=>H-20-(u+dn)*k;
    g.strokeStyle='#ffffff1c';g.lineWidth=1.5;for(let r=2;r<16;r+=2){g.beginPath();g.arc(X(0),Y(0),r*k,0,7);g.stroke()}g.strokeStyle='#ffffff55';g.beginPath();g.moveTo(X(0)-14,Y(0));g.lineTo(X(0)+14,Y(0));g.moveTo(X(0),Y(0)-14);g.lineTo(X(0),Y(0)+14);g.stroke();
    if(P.length){g.strokeStyle='#ffffff4a';g.lineWidth=3;g.setLineDash([3,7]);g.lineCap='round';g.beginPath();P.forEach((p,i)=>g[i?'lineTo':'moveTo'](X(p[1]),Y(p[0])));g.stroke();g.setLineDash([])}
    if(b){for(const p of b.p){g.fillStyle=p[2]===3?'#ffd166':p[2]?'#ff6a6f':'#e8e6e1';g.beginPath();g.arc(X(p[1]),Y(p[0]),p[2]?7:5.5,0,7);g.fill()}
      if(b.n>3&&!w.pellets){let a=0,c=0;b.p.forEach((p,i)=>{a+=Math.hypot(p[0],p[1]);const r=recoilAt(w,i);c+=Math.hypot(...r)});a/=b.p.length;c/=b.p.length;this.set('grp',`Очередь ${b.n}: отклонение ${a.toFixed(1).replace('.',',')}°, отдача удержана на ${Math.max(0,Math.min(100,Math.round((1-a/c)*100)))}%`);return}}
    this.set('grp',b?.n?`Выстрелов подряд: ${b.n}`:'Пунктир: куда уводит без контроля');
  }
}
