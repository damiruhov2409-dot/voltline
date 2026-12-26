// Экран PLAY: вкладки режимов, карты, подбор матча, свои комнаты и игра по сети.
import {MAPS} from '/shared/maps.js';import * as PR from './profile.js';import * as A from './audio.js';import * as RK from './ranked.js';
const $=i=>document.getElementById(i),TEAM=['Разряд','Заслон'],esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const I=p=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${p}</svg>`;
// maps: список карт режима; нет списка — подходят все
export const MODES={
  competitive:{name:'COMPETITIVE',fmt:'5 VS 5',size:5,note:'до 7 побед, смена сторон после шестого раунда',desc:'Две команды по пять бойцов. Нападение несёт перегрузчик к узлу A или B, защита держит узлы.',icon:I('<path d="M5 11l12 13L5 37M43 11 31 24l12 13"/><path d="m24 17 6 7-6 7-6-7z" fill="currentColor"/>')},
  wingman:{name:'WINGMAN',fmt:'2 VS 2',size:2,note:'до 7 побед, смена сторон после шестого раунда',desc:'Короткие стычки двое на двое. Правила те же, но прикрыть может только напарник.',icon:I('<path d="M12 7h10v8l-3 3h-4l-3-3zM4 41V30l6-6h14l6 6v11"/><path d="M30 7h6v8l-3 3h-1M36 24h2l6 6v11"/><path d="m17 29 4 4.500-4 4.500-4-4.500z" fill="currentColor" stroke="none"/>')},
  ranked:{name:'RANKED',fmt:'ELO · 1–10',size:5,rank:true,note:'',desc:'Рейтинговые матчи без ботов. Соперников подбирает Elo, карты по очереди убирают капитаны.',icon:I('<path d="M24 5l17 7v13c0 9-7 15-17 18C14 40 7 34 7 25V12z"/><path d="m15 28 9-8 9 8-9-3.500z" fill="currentColor"/><path d="m15 20 9-8 9 8"/>')},
  training:{name:'TRAINING',fmt:'SOLO',size:5,range:true,note:'без счёта, любое оружие бесплатно',desc:'Вы один на карте. Мишени стоят и движутся, видно каждое попадание и точность очереди.',icon:I('<circle cx="24" cy="19" r="14"/><circle cx="24" cy="19" r="6.500"/><circle cx="24" cy="19" r="1.500" fill="currentColor"/><path d="M24 34v8M14 43h20"/>')},
};
const KEYS=Object.keys(MODES),CHK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.200" aria-hidden="true"><path d="m4.500 12.500 5 5L19.500 7"/></svg>';
let X,U,el=null,first=0,find=null,tick=0,lastErr='',shared=null,st={rooms:[],ok:false};
export const setup=(ctx,ui)=>{X=ctx;U=ui};
export const mode=()=>MODES[PR.me.mode]?PR.me.mode:'competitive';
export const mapsOf=k=>(MODES[k].maps||Object.keys(MAPS)).filter(i=>MAPS[i]);
export const pickMap=()=>{const l=mapsOf(mode());return l.includes(PR.me.map)?PR.me.map:l[0]};
const opt=()=>PR.me.opt??={size:5,diff:'normal',side:'',open:1},side=()=>opt().side===''?null:+opt().side;
// ---------- действия
export function start(){
  if(find)return cancel();if(MODES[mode()].rank)return;const k=mode(),M=MODES[k],o=opt();err('');A.play('equip');
  if(M.range)return X.send({t:'create',...X.who(),map:pickMap(),mode:'range',size:5,diff:o.diff,open:false,team:null});
  find={at:performance.now(),mode:k,map:pickMap(),n:1,need:M.size*2,left:null,msg:{t:'find',...X.who(),size:M.size,map:pickMap(),diff:o.diff,team:side()}};if(!st.ok)find.lost=true;else X.send(find.msg);
  clearInterval(tick);tick=setInterval(paint,250);dock();
}
export function cancel(quiet){if(!find)return;find=null;clearInterval(tick);X.send({t:'cancel'});if(!quiet)A.play('back');dock()}
export const searching=()=>!!find;
// ответ сервера о поиске; null — поиск кончился
export function finding(m){if(!find)return;if(!m){find=null;clearInterval(tick);dock();return}Object.assign(find,{n:m.n,need:m.need,left:m.left});paint()}
const own=()=>{cancel(true);const o=opt();X.send({t:'create',...X.who(),map:pickMap(),mode:'match',size:o.size,diff:o.diff,open:!!o.open,team:side()})};
// ---------- рисование
const swap=(n,h)=>{if(!n||n.dataset.h===h)return;const was=n.dataset.h!=null;n.dataset.h=h;n.innerHTML=h;if(was)n.animate([{opacity:0,transform:'translateY(.6rem)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'})};
const clock=s=>`${s/60|0}:${String((s|0)%60).padStart(2,'0')}`;
function paint(){
  const n=document.querySelector('#nav [data-p=play]');if(n)n.classList.toggle('srch',!!find);if(!el?.isConnected||!find)return;const s=(performance.now()-find.at)/1000,t=$('fnd');if(!t)return;
  t.querySelector('b').textContent=clock(s);t.querySelector('span').textContent=find.lost?'Жду связь с сервером':`Ищем игроков: ${find.n} из ${find.need}`;t.querySelector('small').textContent=find.lost||find.left==null?'':find.left>0?`Через ${find.left} с свободные места займут боты`:'Матч найден';
}
function dock(){
  if(!el?.isConnected){paint();return}const k=mode(),M=MODES[k],m=MAPS[pickMap()],i=KEYS.indexOf(k),on=!!find;el.classList.toggle('rk',!!M.rank);{const z=$('rkp');z.hidden=!M.rank;if(M.rank){RK.show(z);$('rmz').hidden=true}}
  el.style.setProperty('--m',i);el.classList.toggle('finding',on);for(const b of el.querySelectorAll('[data-mode]')){const s=b.dataset.mode===k;b.setAttribute('aria-selected',s);b.tabIndex=s?0:-1;b.disabled=on&&!s}
  for(const b of el.querySelectorAll('[data-m]')){b.setAttribute('aria-selected',b.dataset.m===m.id);b.hidden=!mapsOf(k).includes(b.dataset.m);b.disabled=on&&b.dataset.m!==m.id}
  swap($('mdesc'),M.desc);swap($('dmode'),`${M.icon}<div><small>Режим</small><b>${M.name}</b></div>`);swap($('dfmt'),`<small>Формат</small><b>${M.fmt}</b><span>${M.note}</span>`);swap($('dmap'),`<img src="/assets/maps/${m.id}.jpg" alt=""><div><small>Карта</small><b>${esc(m.name)}</b></div>`);
  const g=$('start');g.classList.toggle('stop',on);swap(g.firstElementChild,on?'<b>ОТМЕНА</b><small>остановить поиск</small>':`<b>START</b><small>${M.range?'начать тренировку':'найти матч'}</small>`);$('fnd').hidden=!on;$('dfmt').hidden=on;paint();slide();
}
// сколько карт видно сразу, решает стиль (--n): три на широком экране
const view=()=>+getComputedStyle(el).getPropertyValue('--n')||3;
function slide(to){
  const l=mapsOf(mode()),n=view(),mx=Math.max(0,l.length-n);if(to!=null)first=to;first=Math.max(0,Math.min(mx,first));el.style.setProperty('--f',first);
  $('cnt').innerHTML=`<b>${first+1}${n>1?'–'+Math.min(l.length,first+n):''}</b> из ${l.length}`;for(const b of el.querySelectorAll('[data-pg]')){b.disabled=+b.dataset.pg<0?first===0:first===mx}el.querySelector('.pgr').hidden=l.length<=n;
  l.forEach((id,i)=>{const c=el.querySelector(`[data-m="${id}"]`);c.classList.toggle('off',i<first||i>=first+n);c.tabIndex=i<first||i>=first+n?-1:0});
}
const see=()=>{const i=mapsOf(mode()).indexOf(pickMap()),n=view();if(i<first||i>=first+n)first=Math.floor(i/n)*n};
function choose(k){if(k===mode()||find||!MODES[k])return;const was=pickMap();PR.me.mode=k;if(!mapsOf(k).includes(was))PR.me.map=mapsOf(k)[0];PR.save();A.play('ui');see();dock()}
export function play(root){
  el=root;const sg=(k,l,v)=>`<fieldset><legend>${l}</legend><div class="seg">${v.map(([a,b])=>`<button data-o="${k}" data-v="${a}" aria-pressed="${String(opt()[k])===String(a)}">${b}</button>`).join('')}</div></fieldset>`;
  el.innerHTML=`<div class="mds" role="tablist" aria-label="Режим">${KEYS.map(k=>`<button role="tab" data-mode="${k}">${MODES[k].icon}<span><b>${MODES[k].name}</b><small>${MODES[k].fmt}</small></span></button>`).join('')}<i class="ul" aria-hidden="true"><i></i><svg viewBox="0 0 46 22" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linejoin="bevel"><path d="M0 18h9l8-16 9 18 6-10h14"/></svg><i></i></i></div>
  <div class="sbr"><p id="mdesc"></p><div class="pgr"><button data-pg="-1" aria-label="Предыдущие карты">‹</button><span id="cnt"></span><button data-pg="1" aria-label="Следующие карты">›</button></div><button data-a="rooms" aria-expanded="false">Комнаты и друзья<em id="rn" hidden></em></button><button class="x" data-close aria-label="Закрыть">✕</button></div>
  <div class="mp" role="listbox" aria-label="Карта"><div class="trk">${Object.values(MAPS).map(m=>`<button class="mc" role="option" data-m="${m.id}"><img src="/assets/maps/${m.id}.jpg" alt=""><canvas data-pl="${m.id}" width="300" height="240" aria-hidden="true"></canvas><i class="tk">${CHK}</i><span><b>${esc(m.name)}</b><small>${esc(m.desc)}</small></span></button>`).join('')}</div></div>
  <div id="rkp" class="rkp" hidden></div>
  <aside id="rmz" class="rmz" aria-label="Комнаты и друзья" hidden><header><h3>Комнаты и друзья</h3><button class="x" data-a="rooms" aria-label="Свернуть">✕</button></header>
   <section><h4>Для любого матча</h4>${sg('side','Сторона',[['','Любая'],[0,TEAM[0]],[1,TEAM[1]]])}</section>
   <section><h4>Своя комната на выбранной карте</h4>${sg('size','Размер',[[5,'5×5'],[3,'3×3'],[2,'2×2'],[1,'1×1']])}${sg('open','Доступ',[[1,'Открытый'],['','По коду']])}<button class="wd" data-a="own">Создать комнату</button></section>
   <section><h4>Открытые матчи</h4><div id="rooms"></div><button class="wd" data-a="quick">Войти в любой открытый</button><form id="jf"><input id="code" maxlength="4" placeholder="Код" aria-label="Код комнаты" autocomplete="off"><button>Войти по коду</button></form></section>${window.volt?'<section id="lan"></section>':''}</aside>
  <p id="err" role="status">${lastErr}</p>
  <div class="dock"><div id="dmode" class="dm"></div><div id="dfmt" class="df"></div><div id="fnd" class="df fnd" role="status" hidden><b></b><span></span><small></small></div><div class="dbt">${sg('diff','Боты',[['easy','Лёгкие'],['normal','Обычные'],['hard','Сильные'],['pro','Про']])}</div><div id="dmap" class="dp"></div><button id="start" class="st"><span></span></button></div>`;
  for(const c of el.querySelectorAll('[data-pl]')){const g=c.getContext('2d'),r=X.radar(MAPS[c.dataset.pl]),k=Math.min(c.width/r.width,c.height/r.height);g.drawImage(r,(c.width-r.width*k)/2,(c.height-r.height*k)/2,r.width*k,r.height*k)}
  first=0;see();dock();rooms();lan();
  el.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.mode)choose(d.mode);else if(d.m){if(d.m===pickMap()||find)return;PR.me.map=d.m;PR.save();A.play('ui');b.animate([{transform:'scale(.985)'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'});dock()}
    else if(d.pg){A.play('hover');slide(first+ +d.pg*view())}else if(d.o){opt()[d.o]=d.v;PR.save();A.play('ui');for(const q of el.querySelectorAll(`[data-o="${d.o}"]`))q.setAttribute('aria-pressed',q===b)}
    else if(d.a==='rooms'){const z=$('rmz'),o=z.hidden;A.play(o?'ui':'back');el.querySelector('.sbr [data-a=rooms]').setAttribute('aria-expanded',o);if(o){z.hidden=false;z.animate([{opacity:0,transform:'translateX(3rem)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'})}else z.hidden=true}
    else if(d.a==='own')own();else if(d.a==='quick'){cancel(true);X.send({t:'quick',...X.who()})}else if(d.c){cancel(true);X.send({t:'join',...X.who(),code:d.c})}else if(b.id==='start')start();
  };
  el.onpointerover=e=>{const b=e.target.closest('[data-mode],.mc,.st');if(b&&b!==play.h&&!b.disabled)A.play('hover');play.h=b};
  el.querySelector('.mds').onkeydown=e=>{const s={ArrowRight:1,ArrowLeft:-1}[e.code];if(!s)return;e.preventDefault();choose(KEYS[(KEYS.indexOf(mode())+s+KEYS.length)%KEYS.length]);el.querySelector(`[data-mode=${mode()}]`).focus()};
  let wh=0;el.querySelector('.mp').addEventListener('wheel',e=>{const t=performance.now();if(t-wh<260||Math.abs(e.deltaY)+Math.abs(e.deltaX)<8)return;wh=t;slide(first+((e.deltaY||e.deltaX)>0?1:-1))},{passive:true});
  $('jf').onsubmit=e=>{e.preventDefault();cancel(true);X.send({t:'join',...X.who(),code:$('code').value})};
}
addEventListener('resize',()=>{if(el?.isConnected&&!el.hidden&&el.classList.contains('pg-play'))slide()});
// ---------- состояние сервера
export function status(s,here){
  st=s;if(find){if(!st.ok)find.lost=true;else if(find.lost){find.lost=false;X.send(find.msg)}paint()}if(here){rooms();lan()}
}
export const err=t=>{lastErr=t;if($('err'))$('err').textContent=t};
function rooms(){const r=$('rooms');if(!r)return;const n=$('rn');n.hidden=!st.rooms.length;n.textContent=st.rooms.length;const h=st.rooms.length?st.rooms.map(r=>`<button data-c="${r.code}"><b>${esc(MAPS[r.map]?.name||r.map)}</b><span>${r.max/2}×${r.max/2}</span><span>${r.score.join(' : ')}</span><span>${r.n} из ${r.max}</span></button>`).join(''):'<p class="mut">Пока пусто. Нажмите START: если никого нет, матч начнётся с ботами, и к вам смогут зайти.</p>';if(r.dataset.h!==h){r.dataset.h=h;r.innerHTML=h}}
// программа: открыть свою игру для друзей или зайти к другу по адресу
function lan(){
  const q=$('lan');if(!q)return;const h=st.host?`<h4>Вы на сервере ${esc(st.host.replace(/^.*:\/\//,''))}</h4><button class="wd" data-l="home">Вернуться на свой</button>`:`<h4>Игра с другом по сети</h4>${shared?.length?`<p>Адрес для друга: ${shared.map(a=>`<b class="ad">${esc(a)}</b>`).join(' или ')}</p><p class="mut">Друг вводит его здесь же или открывает в браузере. Если Windows спросит о доступе к сети, разрешите частные сети. Игра открыта, пока программа запущена.</p>`:`<button class="wd" data-l="share">Открыть игру для друзей</button>${shared?'<p class="bad">Не вышло открыть: нет сети или заняты порты 3000–3009.</p>':''}`}<form id="af"><input id="addr" maxlength="80" placeholder="Адрес друга, например 192.168.1.5:3000" aria-label="Адрес друга" autocomplete="off" spellcheck="false"><button>Подключиться</button></form>`;
  if(q.dataset.h===h)return;q.dataset.h=h;q.innerHTML=h;q.onclick=async e=>{const l=e.target.closest('[data-l]')?.dataset.l;if(l==='home')X.server('');if(l==='share'){shared=await window.volt.share();A.play(shared.length?'equip':'deny');lan()}};
  if($('af'))$('af').onsubmit=e=>{e.preventDefault();e.stopPropagation();if($('addr').value.trim()){cancel(true);X.server($('addr').value)}};
}
