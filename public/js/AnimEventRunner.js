// Таймлайн событий анимации. Следит за временем клипа и стреляет каждым событием ровно один раз, даже если кадр завис и перепрыгнул несколько событий.
// Источник времени любой: своя дорожка (seek) или action.time из AnimationMixer (bind + update).
// Событие — [время, имя, сила]. Обработчик получает имя, силу и опоздание в секундах.
const NONE=[];
// что значит событие для руки и камеры; звук играет под своим именем
export const KIND={draw:'draw',whoosh:'flick',spin:'flick',roll:'flick',tick:'flick',edge:'cloth',cloth:'cloth',holster:'cloth',catch:'catch',lock:'catch',shut:'catch',grip:'grip',inspect_start:'inspect_start',inspect_loop:'inspect_loop',slash:'slash',stab:'stab',hit:'hit'};
export class AnimEventRunner{
  constructor(emit){this.emit=emit;this.l=NONE;this.d=0;this.t=0;this.i=0;this.loop=false;this.action=null}
  start(events,duration,loop=false){this.l=events||NONE;this.d=duration;this.loop=loop;this.t=0;this.i=0;this.action=null}
  bind(action,events){const c=action.getClip();this.start(events,c.duration,action.loop!==2200);this.action=action;return this} // 2200 — THREE.LoopOnce
  update(){if(this.action)this.seek(this.action.time)}
  stop(){this.l=NONE;this.i=0;this.action=null}
  // всё, что лежит между прошлым временем и t. У кругового клипа время, ушедшее назад, значит новый круг
  seek(t){
    if(this.loop&&t<this.t-1e-6){this.fire(this.d+1,this.d+t);this.i=0}
    this.fire(t,t);this.t=t}
  fire(to,now){const l=this.l;while(this.l===l&&this.i<l.length&&l[this.i][0]<=to){const e=l[this.i++];this.emit(e[1],e[2]??1,Math.max(0,now-e[0]))}}
}
