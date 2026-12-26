// QueueService: кто ищет матч. Коридор Elo растёт с ожиданием; вернувшиеся из сорванного подтверждения стоят первыми.
export class QueueService{
  constructor(cfg){this.c=cfg;this.l=new Map()} // id → {id,elo,size,at,pr,ip}
  add(e){this.l.set(e.id,{pr:0,...e})}
  remove(id){return this.l.delete(id)}
  get(id){return this.l.get(id)}
  count(size){let n=0;for(const e of this.l.values())if(e.size===size)n++;return n}
  range(e,now){const q=this.c.queue;return Math.min(q.max,q.base+q.step*Math.floor(Math.max(0,now-e.at)/q.every))}
  // собранные группы; их участники из очереди уходят
  take(now){
    const out=[];for(const size of this.c.sizes){
      let l=[...this.l.values()].filter(e=>e.size===size).sort((a,b)=>b.pr-a.pr||a.at-b.at);const need=size*2;
      for(const a of l){if(!this.l.has(a.id))continue;const g=[a];
        for(const b of l){if(g.length===need)break;if(b===a||!this.l.has(b.id))continue;const r=Math.min(this.range(a,now),this.range(b,now));
          if(Math.abs(a.elo-b.elo)<=r&&(this.c.sameIp||!b.ip||!g.some(x=>x.ip===b.ip)))g.push(b)}
        if(g.length===need){for(const e of g)this.l.delete(e.id);out.push({size,players:g})}}}
    return out}
}
