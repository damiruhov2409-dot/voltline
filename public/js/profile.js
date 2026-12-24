// Профиль игрока хранится в браузере: уровень, кредиты, статистика, раскраски, внешний вид, набор закупки.
import {ITEMS} from '/shared/items.js';
export const FINISH={
  std:{r:0,name:'Заводская',price:0,desc:'Металл, полимер и дерево как с завода'},
  ember:{r:1,name:'Тлеющий уголь',price:300,desc:'Чёрный корпус, тёмно-красные накладки'},
  dune:{r:1,name:'Дюна',price:300,desc:'Песочный полимер и бронза'},
  taiga:{r:2,name:'Тайга',price:450,desc:'Тёмная зелень и светлое дерево'},
  rime:{r:3,name:'Изморозь',price:600,desc:'Белая керамика и холодная сталь'},
  brass:{r:4,name:'Старая латунь',price:900,desc:'Латунь, потёртая до блеска'},
};
export const LOOKS=[['Сапёр','Следопыт','Кочегар'],['Щит','Штурман','Техник']];
const base=()=>({name:'',xp:0,v:2,cr:1000,look:[0,0],own:['std'],fin:{},items:['blade','field'],eq:{knife:'blade',glove:'field'},got:{},fav:null,kit:['granit','armor','helmet','smoke'],st:{m:0,w:0,k:0,d:0,a:0,hs:0,sh:0,hit:0,plant:0},notes:[{t:'Добро пожаловать. За убийства и победы в матчах начисляются опыт и кредиты. На кредиты берут ножи, перчатки и раскраски.',at:Date.now(),n:1}],last:[]});
export let me=base();
try{const s=JSON.parse(localStorage.voltProfile||'null');if(s){me={...me,...s,st:{...me.st,...s.st},eq:{...me.eq,...s.eq}};if(!s.v){me.v=2;me.cr+=1000;me.notes.unshift({t:'Открылся магазин ножей и перчаток. Начислено 1000 кредитов.',at:Date.now(),n:1})}}else me.name=localStorage.voltName||''}catch{}
const subs=new Set();export const onChange=f=>subs.add(f);
export function save(){try{localStorage.voltProfile=JSON.stringify(me)}catch{}subs.forEach(f=>f())}
export const need=l=>500+150*(l-1);
export function level(xp=me.xp){let l=1;while(xp>=need(l)){xp-=need(l);l++}return{l,xp,need:need(l)}}
export function note(t){me.notes.unshift({t,at:Date.now(),n:1});me.notes.length=Math.min(20,me.notes.length)}
let run={xp:0,cr:0};export const session=()=>run;export const startSession=()=>run={xp:0,cr:0,k:0,d:0,hs:0};
export function earn(xp,cr){const a=level().l;me.xp+=xp;me.cr+=cr;run.xp+=xp;run.cr+=cr;const b=level().l;if(b>a){me.cr+=100*(b-a);note(`Уровень ${b}. Начислено ${100*(b-a)} кредитов.`)}save();return b>a?b:0}
export const stat=(k,n=1)=>{me.st[k]=(me.st[k]||0)+n};
export function buyFinish(id){const f=FINISH[id];if(!f||me.own.includes(id)||me.cr<f.price)return false;me.cr-=f.price;me.own.push(id);note(`Раскраска «${f.name}» теперь в инвентаре.`);save();return true}
export const finish=id=>me.own.includes(me.fin[id])?me.fin[id]:'std';

// ---------- предметы: купленное хранится в items, надетое в eq (нож, перчатки) и look (агент или форма за каждую команду)
export const has=id=>me.items.includes(id);
// примерка в тире до покупки: действует до выхода в меню и не сохраняется
let trial={};export const tryOn=id=>{const t=id&&ITEMS[id]?.type;trial=t?{[t]:id}:{}};export const trialKnife=()=>!!trial.knife;
export const knife=()=>trial.knife||(has(me.eq.knife)&&ITEMS[me.eq.knife]?.type==='knife'?me.eq.knife:'blade');
export const glove=()=>{if(trial.glove)return trial.glove;const g=me.eq.glove;return has(g)&&ITEMS[g]?.type==='glove'?g:'field'};
// вид бойца за команду t: номер стандартной формы или имя агента
export const skin=t=>{if(trial.agent)return trial.agent;const v=me.look[t];return typeof v==='string'?(has(v)&&ITEMS[v]?.type==='agent'?v:0):Math.max(0,Math.min(2,v|0))};
export const look=()=>[skin(0),skin(1),knife(),glove()];
export const worn=id=>{const t=ITEMS[id]?.type;return t==='knife'?id===me.eq.knife:t==='glove'?id===me.eq.glove:t==='agent'&&(me.look[0]===id||me.look[1]===id)};
export function buyItem(id){
  const it=Object.hasOwn(ITEMS,id)&&ITEMS[id];if(!it)return{ok:false,why:'Такого предмета нет'};if(has(id))return{ok:false,why:'Предмет уже есть'};
  if(me.cr<it.price)return{ok:false,why:`Не хватает ${it.price-me.cr}`};me.cr-=it.price;me.items.push(id);me.got[id]=Date.now();note(`«${it.name}» теперь в инвентаре.`);save();return{ok:true};
}
// team: 0, 1 или null — обе стороны; для агентов
export function equip(id,team=null){const it=ITEMS[id];if(!it||!has(id))return false;if(it.type==='agent'){for(const t of[0,1])if(team==null||team===t)me.look[t]=id}else me.eq[it.type]=id;save();return true}
export function unequip(id,team=null){const it=ITEMS[id];if(!it)return false;if(it.type==='agent'){for(const t of[0,1])if((team==null||team===t)&&me.look[t]===id)me.look[t]=0}else if(me.eq[it.type]===id)me.eq[it.type]=it.type==='knife'?'blade':'field';save();return true}
export function favour(id){me.fav=me.fav===id?null:id;save();return me.fav}
