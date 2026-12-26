// RANKED: клиентская часть рейтингового режима. Ничего не считает сама — рисует то, что прислал сервер, и отправляет нажатия.
import {MAPS} from '/shared/maps.js';import * as A from './audio.js';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),$=i=>document.getElementById(i),SIDE=['Нападение','Защита'],SQ=['Команда A','Команда B'],now=()=>performance.now();
const clock=s=>`${Math.max(0,s)/60|0}:${String(Math.max(0,s)%60|0).padStart(2,'0')}`,sg=n=>(n>0?'+':n<0?'−':'')+Math.abs(n);
let X,me=null,v={st:'off',sizes:[2,3,5]},at=0,size=5,panel=null,post=null,err='',was='',tm=0,hid='';
// ключ от записи на сервере: у каждого сервера свой. ?acc=2 — второй профиль в соседней вкладке для проверки
const acc=new URLSearchParams(location.search).get('acc')||'',key=()=>'voltRank:'+X.host()+(acc?'#'+acc:'');
export function init(ctx){X=ctx;try{size=+localStorage.voltRankSize||5}catch{}const d=document.createElement('section');d.id='rkm';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');document.body.append(d);d.onclick=click;clearInterval(tm);tm=setInterval(tick,100)}
const send=(a,o)=>X.send({t:'rk',a,...o});
export function hello(){let token='';try{token=localStorage[key()]||''}catch{}send('hi',{token,...X.who()})}
export function lost(){v={st:'off',sizes:v.sizes};draw()}
export const busy=()=>['queue','ready','veto','match'].includes(v.st);
export function on(m){
  if(m.token)try{localStorage[key()]=m.token}catch{}if(m.me){me=m.me;me.at=now()}if(m.post){post=m.post;A.play(post.delta>0?'level':'lose')}
  err=m.err||(m.st===was?err:'');const p=was;was=m.st||was;if(m.st){v={...m};at=now()}if(!m.st)err=m.err||err;
  if(v.st==='ready'&&p!=='ready'){A.play('level');if(document.hidden){const t=document.title;document.title='Матч найден';addEventListener('focus',()=>document.title=t,{once:true})}}else if(v.st==='veto'&&p!=='veto')A.play('go');
  if(v.st!=='match'||v.in)hid='';if(!v.sizes?.includes(size))size=v.sizes?.at(-1)||5;draw()}
const left=ms=>Math.max(0,(ms||0)-(now()-at)),badge=(l,c='')=>`<i class="rl ${c}" data-l="${l}">${l}</i>`;
function bar(){const span=me.hi==null?1:(me.elo-me.lo)/(me.hi-me.lo);return`<i class="rbar"><u style="transform:scaleX(${Math.max(.02,Math.min(1,span))})"></u></i><small>${me.hi==null?'Высший уровень':`До уровня ${me.level+1} осталось ${me.hi-me.elo} Elo`}</small>`}
// ---------- вкладка RANKED на экране PLAY
export function show(el){panel=el;if(el){el.onclick=click;draw()}}
function draw(){
  if(panel?.isConnected&&!panel.hidden){
    const q=v.st==='queue',ban=me?Math.max(0,me.ban-(now()-me.at)):0,n=me?me.wins+me.losses:0,on=v.st!=='off'&&v.st!=='moved'&&me;
    const h=!on?`<p class="mut">${v.st==='moved'?'Этот профиль открыт в другом окне. <button data-r="hi">Играть здесь</button>':'Жду связь с сервером…'}</p>`:`<div class="rme"><div class="rtop">${badge(me.level,'big')}<div><small>${esc(me.name)}</small><b>${me.elo} <em>Elo</em></b>${bar()}</div></div>
    <dl>${[['Матчи',n],['Победы',n?Math.round(me.wins/n*100)+'%':'—'],['K/D',me.deaths?(me.kills/me.deaths).toFixed(2):me.kills],['В голову',me.kills?Math.round(me.hs/me.kills*100)+'%':'—']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
    <div class="rfind"><h3>${q?'Идёт поиск':'Рейтинговый матч'}</h3><p>${q?`Подбираем соперников с Elo ±${v.range}. Чем дольше поиск, тем шире разброс.`:'Только живые игроки. До 13 побед, при 12 : 12 овертайм. Карту выбирают капитаны.'}</p>
     <div class="seg" role="group" aria-label="Формат">${v.sizes.map(s=>`<button data-r="size" data-v="${s}" aria-pressed="${s===size}" ${q?'disabled':''}>${s}×${s}</button>`).join('')}</div>
     ${q?`<div class="rq"><b data-c="sec"></b><span>В очереди ${v.n} из ${v.need}</span></div>`:''}
     <button class="rgo${q?' stop':''}" data-r="${q?'cancel':'queue'}" ${ban?'disabled':''}>${ban?'Поиск закрыт ещё <span data-c="ban"></span>':q?'ОТМЕНА':'НАЙТИ МАТЧ'}</button><p class="bad" role="status">${esc(err)}</p><p class="mut">Выйдя из матча, вы можете вернуться за 3 минуты. Потом — поражение, минус 15 Elo и запрет на поиск.</p></div>
    <div class="rlast"><h3>Последние матчи</h3>${me.recent.length?me.recent.map(m=>`<div class="${m.win?'w':'l'}"><b>${esc(MAPS[m.map]?.name||m.map)}</b><span>${m.score.join(' : ')}</span><span>${m.k} / ${m.d}</span><em>${sg(m.delta)}</em></div>`).join(''):'<p class="mut">Здесь появятся сыгранные матчи.</p>'}</div>`;
    if(panel.dataset.h!==h){panel.dataset.h=h;panel.innerHTML=h}}
  modal();tick()}
// ---------- окна поверх меню: матч найден, баны карт, возврат, итог
const team=s=>`<div class="rsq ${s===v.squad?'my':''}"><h3>${SQ[s]}<small>средний Elo ${v.avg[s]}</small></h3>${v.squads[s].map((p,i)=>`<div class="${p.you?'you':''}">${badge(p.level)}<b>${esc(p.name)}</b>${i?'':'<small>капитан</small>'}<span>${p.elo}</span></div>`).join('')}</div>`;
function modal(){
  const d=$('rkm');if(!d)return;let h='';const inGame=X.playing();
  if(v.st==='ready')h=`<div class="rbox"><h2>Матч найден</h2><p>${v.size}×${v.size}</p><div class="rdots">${Array.from({length:v.need},(_,i)=>`<i class="${i<v.n?'on':''}"></i>`).join('')}</div><p>${v.ok?'Ждём остальных':'Подтвердите участие'}: ${v.n} из ${v.need}</p><i class="rbar t"><u data-c="bar"></u></i><div class="acts"><button class="rgo" data-r="ready" ${v.ok?'disabled':''}>${v.ok?'ПРИНЯТО':'ПРИНЯТЬ'} <span data-c="left"></span></button>${v.ok?'':'<button data-r="decline">Отказаться</button>'}</div></div>`;
  else if(v.st==='veto'){const b=v.v,ban=b.phase==='ban',who=b.mine?ban?'Ваш ход: уберите карту':'Выберите сторону для своей команды':ban?`Карту убирает капитан: ${esc(SQ[b.turn])}`:`Сторону выбирает капитан: ${esc(SQ[b.turn])}`;
    h=`<div class="rveto"><header><h2>${who}</h2><b data-c="left"></b><i class="rbar t"><u data-c="bar"></u></i></header>${team(0)}<div class="rmaps">${Object.values(MAPS).map(m=>{const l=b.log.find(q=>q.map===m.id);return`<button data-r="ban" data-v="${m.id}" class="${l?'out':b.map===m.id?'pick':''}" ${l||!ban||!b.mine?'disabled':''}><img src="/assets/maps/${m.id}.jpg" alt=""><b>${esc(m.name)}</b><small>${l?`${SQ[l.squad]}${l.auto?', время вышло':''}`:b.map===m.id?'Играем здесь':''}</small></button>`}).join('')}${ban?'':`<div class="acts">${SIDE.map((s,i)=>`<button class="rgo" data-r="side" data-v="${i}" ${b.mine?'':'disabled'}>${s}</button>`).join('')}</div>`}</div>${team(1)}</div>`}
  else if(v.st==='match'&&!v.in&&!inGame&&hid!=='match')h=`<div class="rbox"><h2>Ваш матч идёт</h2><p>Счёт ${(v.squad?[v.score[1],v.score[0]]:v.score).join(' : ')}. Место держится ещё <b data-c="back"></b></p><div class="acts"><button class="rgo" data-r="back">ВЕРНУТЬСЯ</button></div></div>`;
  else if(post&&!inGame)h=post.left?`<div class="rbox l"><h2>Вы покинули матч</h2><p>Засчитано поражение, поиск временно закрыт.</p><div class="rd">${sg(post.delta)}<small>${post.elo} Elo</small></div><div class="acts"><button class="rgo" data-r="close">ПОНЯТНО</button></div></div>`
    :`<div class="rbox wide ${post.win?'w':'l'}"><h2>${post.winner==null?'Матч отменён':post.win?'Победа':'Поражение'}</h2><p>${esc(MAPS[post.map]?.name||'')}, ${(post.squad?[post.score[1],post.score[0]]:post.score).join(' : ')}</p><div class="rd">${sg(post.delta)}<small>${post.elo} Elo</small></div>${post.scale<1&&post.winner!=null?`<p class="mut">${post.scale?'Половина очков':'Без очков'}: ${post.early?'настоящих раундов было меньше трёх':'этим составом сегодня уже играли'}.</p>`:''}<table><tr><th>Игрок</th><th>Убил</th><th>Помог</th><th>Погиб</th><th>Elo</th></tr>${[post.squad,1-post.squad].map(s=>post.players.filter(p=>p.squad===s).sort((a,b)=>b.k-a.k).map(p=>`<tr class="${p.you?'me':''} s${s===post.squad?0:1}"><td>${esc(p.name)}${p.left?' <span class="mut">вышел</span>':''}</td><td>${p.k}</td><td>${p.a}</td><td>${p.d}</td><td>${sg(p.delta)}</td></tr>`).join('')).join('')}</table><div class="acts"><button class="rgo" data-r="close">ПРОДОЛЖИТЬ</button></div></div>`;
  if(d.dataset.h!==h){const o=!d.dataset.h;d.dataset.h=h;d.innerHTML=h;d.hidden=!h;if(h&&o){d.animate([{opacity:0},{opacity:1}],200);d.querySelector('.rgo:not(:disabled)')?.focus({preventScroll:true})}}}
function tick(){
  const set=(k,t)=>{for(const r of[panel,$('rkm')])for(const e of r?.querySelectorAll?.(`[data-c=${k}]`)||[])if(e.textContent!==t)e.textContent=t},b=$('rkm')?.querySelector('[data-c=bar]');
  if(v.st==='queue')set('sec',clock(v.sec+(now()-at)/1000));if(v.st==='ready'||v.st==='veto'){const l=left(v.st==='ready'?v.left:v.v.ms),t=v.st==='ready'?v.total:v.v.total;set('left',String(Math.ceil(l/1000)));if(b)b.style.transform=`scaleX(${l/t})`}
  if(v.st==='match'&&!v.in)set('back',clock(left(v.back)/1000));if(me?.ban){const l=me.ban-(now()-me.at);if(l>0)set('ban',l>3600e3?`${Math.ceil(l/3600e3)} ч`:clock(l/1000));else{me.ban=0;draw()}}
  document.querySelector('#nav [data-p=play]')?.classList.toggle('rsrch',v.st==='queue')}
function click(e){
  const b=e.target.closest('[data-r]');if(!b||b.disabled)return;const{r,v:x}=b.dataset;A.play(r==='cancel'||r==='decline'?'back':'equip');
  if(r==='size'){size=+x;try{localStorage.voltRankSize=size}catch{}draw()}else if(r==='queue'){post=null;send('queue',{size,look:X.who().look})}else if(r==='hi')hello();else if(r==='ban')send('ban',{map:x});else if(r==='side')send('side',{side:+x});else if(r==='close'){post=null;draw()}else send(r)}
export const refresh=()=>draw();
