// VetoManager: капитаны по очереди убирают карты, последняя играет. Команда A (средний Elo ниже) банит первой, сторону выбирает капитан B.
const pick=a=>a[Math.random()*a.length|0];
export class VetoManager{
  constructor(maps,captains,cfg,now){this.left=[...maps];this.cap=captains;this.c=cfg;this.log=[];this.turn=0;this.phase='ban';this.map=null;this.side=null;this.until=now+cfg.ban;this.step(now)}
  step(now){if(this.phase==='ban'&&this.left.length===1){this.map=this.left[0];this.phase='side';this.turn=1;this.until=now+this.c.side}}
  ban(id,map,now,auto=false){if(this.phase!=='ban'||!auto&&id!==this.cap[this.turn]||!this.left.includes(map))return false;
    this.left.splice(this.left.indexOf(map),1);this.log.push({map,squad:this.turn,auto});this.turn=1-this.turn;this.until=now+this.c.ban;this.step(now);return true}
  // side — сторона команды B: 0 нападает, 1 защищает
  choose(id,side,now,auto=false){if(this.phase!=='side'||!auto&&id!==this.cap[1]||side!==0&&side!==1)return false;this.side=side;this.phase='done';return true}
  tick(now){if(now<this.until||this.phase==='done')return false;return this.phase==='ban'?this.ban(null,pick(this.left),now,true):this.choose(null,Math.random()*2|0,now,true)}
}
