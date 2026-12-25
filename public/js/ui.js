// Главное меню, закупка, настройки. Игровая логика живёт в main.js, сюда приходит через init(ctx).
import {MAPS} from '/shared/maps.js';import {WEAPONS,GEAR,SHELF,NADES,recoilAt} from '/shared/weapons.js';import {NEWS,UPDATES,VERSION} from '/shared/news.js';
import * as PR from './profile.js';import * as A from './audio.js';import {preview} from './models.js';import * as SH from './shop.js';import * as VM from './viewmodel.js';import {thumb} from './show.js';import {ITEMS} from '/shared/items.js';
export const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),fmt=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u202f');
export const TEAM=['Разряд','Заслон'];let X;
const I=p=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" aria-hidden="true">${p}</svg>`;
export const ICO={
  play:I('<path d="M5 9V5h4M23 5h4v4M27 23v4h-4M9 27H5v-4"/><path d="M12.5 10.5 21.5 16l-9 5.5z" fill="currentColor"/>'),
  inventory:I('<path d="M4 11h24v15H4zM4 11l4-6h16l4 6M4 17h9M19 17h9"/><path d="M13 14.5h6v5h-6z" fill="currentColor"/>'),
  equipment:I('<path d="M11 4v4c0 2.5-2 4-5 4v15h20V12c-3 0-5-1.500-5-4V4"/><path d="M11 4c1 3 9 3 10 0M6 20h20"/><path d="M10 20v4h4v-4M18 20v4h4v-4" fill="currentColor"/>'),
  shop:I('<path d="M4 9h24l-2 18H6zM11 13V8a5 5 0 0 1 10 0v5"/><path d="m16 15.500 4 3.500-4 4.500-4-4.500z" fill="currentColor"/>'),
  agents:I('<path d="M16 4c4 0 6.500 2.500 6.500 6.500S19.500 18 16 18s-6.500-3.500-6.500-7.500S12 4 16 4zM4 28c1-6 5-8 12-8s11 2 12 8z"/><path d="M10.500 9.500h11v3l-3.500 1h-4l-3.500-1z" fill="currentColor"/>'),
  lock:I('<path d="M8 14h16v13H8zM11 14v-4a5 5 0 0 1 10 0v4"/><path d="M14.500 18.500h3v4h-3z" fill="currentColor"/>'),
  profile:I('<path d="M6 18v-3C6 9 10 5 16 5s10 4 10 10v3l-3 2v4l-4 3h-6l-4-3v-4z"/><path d="M9 15h14v3.500H9z" fill="currentColor"/>'),
  settings:I('<path d="M4 9h13M25 9h3M4 23h3M15 23h13M4 16h6M18 16h10"/><path d="M18.500 6.500h5v5h-5zM8.500 20.500h5v5h-5zM11.500 13.500h5v5h-5z" fill="currentColor"/>'),
  exit:I('<path d="M18 5H6v22h12M12 16h15"/><path d="m22 10.500 6 5.500-6 5.500z" fill="currentColor"/>'),
  bell:I('<path d="M8 22V14a8 8 0 0 1 16 0v8l2 2H6zM13.500 27h5"/>'),chip:I('<path d="M16 4 27 16 16 28 5 16z"/><path d="M16 10.500 21 16l-5 5.500L11 16z" fill="currentColor"/>'),
  armor:I('<path d="M10 4v4c0 2-1.500 3-4 3v13l10 4 10-4V11c-2.500 0-4-1-4-3V4M10 4c1.500 3 10.500 3 12 0M10 15h12M10 19h12"/>'),helmet:I('<path d="M5 19c0-9 4-13 11-13s11 4 11 13v2H5zM5 21v3h5l2-3M27 21v3h-5l-2-3M11 13h10"/>'),kit:I('<path d="M5 8h22v17H5zM9 12h8v5H9zM21 12h2M21 16h2M9 21h14M12 8V4M20 8V4"/>'),
  head:'<svg class="hsi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4.200" fill="currentColor" stroke="none"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/></svg>',
  logo:'<svg class="mk" viewBox="0 0 40 40" aria-hidden="true"><path d="M3 24h9l5-17 7 26 5-15h8" fill="none" stroke="currentColor" stroke-width="4.200" stroke-linejoin="bevel"/></svg>',
};
const NAV=[['play','PLAY','Матчи, комнаты, тир'],['inventory','INVENTORY','Всё, что у вас есть'],['shop','SHOP','Ножи, перчатки, агенты, раскраски'],['agents','AGENTS','Восемь оперативников'],['equipment','EQUIPMENT','Форма и набор закупки'],['profile','PROFILE','Уровень и статистика'],['settings','SETTINGS','Мышь, руки, графика, звук'],['exit','EXIT','Закрыть игру']];
let page=null,sel={gun:'granit',team:0},st={rooms:[],on:0,ping:0,ok:false};
const lv=()=>PR.level();
export const pickMap=()=>PR.me.map&&MAPS[PR.me.map]?PR.me.map:Object.keys(MAPS)[0];
function top(){
  const l=lv(),n=PR.me.notes.filter(x=>x.n).length;$('who').innerHTML=`<span class="pn">${esc(PR.me.name||'Без позывного')}</span><span class="lv">${l.l}</span><i class="xp"><b style="width:${l.xp/l.need*100}%"></b></i>`;$('who').title=`Уровень ${l.l}: ${l.xp} из ${l.need} опыта`;
  $('bal').innerHTML=ICO.chip+`<span>${fmt(PR.me.cr)}</span>`;$('bell').innerHTML=ICO.bell+(n?`<em>${n}</em>`:'');
}
function foot(){
  const a=NEWS[0],u=UPDATES[0];$('fnews').innerHTML=`<h4>Новости</h4><b>${a.t}</b><p>${a.x}</p>`;$('fupd').innerHTML=`<h4>Обновление ${u.v}</h4><ul>${u.l.slice(0,3).map(x=>`<li>${x}</li>`).join('')}</ul>`;$('ver').textContent='Версия '+VERSION;status();
}
export function status(o){if(o)Object.assign(st,o);const q=$('fsrv');if(!q)return;q.innerHTML=`<h4>Сервер</h4><b class="${st.ok?'ok':'bad'}">${st.ok?'Работает':'Нет связи'}</b><p>${st.ok?`Отклик ${st.ping} мс · игроков ${st.on} · матчей ${st.rooms.length}`:'Подключаюсь снова…'}</p>`;if(page==='play'){rooms();lan()}}
export function open(p){
  page=p===page?null:p;A.play('ui');for(const b of $('nav').children)b.setAttribute('aria-current',b.dataset.p===page?'page':'false');
  const el=$('page');document.body.classList.toggle('paged',!!page);X.stage?.();document.body.classList.toggle('wide',page==='inventory'||page==='shop');$('home').hidden=!!page;if(!page){el.hidden=true;home();return}el.hidden=false;el.className='glass pg-'+page;el.innerHTML='';({play,inventory:SH.inventory,shop:SH.shop,agents:SH.agents,equipment,profile,settings:p=>settings(p,true),exit,news,notes})[page](el);el.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});el.scrollTop=0;
}
export const head=(t,x='')=>`<header><h2>${t}</h2>${x}<button class="x" data-close aria-label="Закрыть">✕</button></header>`;
// ---------- PLAY
function play(el){
  const o=PR.me.opt??={size:5,diff:'normal',side:'',open:1},sg=(k,l,v)=>`<fieldset><legend>${l}</legend><div class="seg">${v.map(([a,b])=>`<button data-o="${k}" data-v="${a}" aria-pressed="${String(o[k])===String(a)}">${b}</button>`).join('')}</div></fieldset>`;
  el.innerHTML=head('Матч')+`<div class="maps" role="listbox" aria-label="Карта">${Object.values(MAPS).map(m=>`<button data-m="${m.id}" role="option" aria-selected="${m.id===pickMap()}"><img src="/assets/maps/${m.id}.jpg" alt="" onerror="this.style.visibility='hidden'"><b>${m.name}</b></button>`).join('')}</div><div class="mapd"><canvas id="radar" width="640" height="512"></canvas><div><h3 id="mn"></h3><p id="md"></p>
  ${sg('size','Размер',[[5,'5×5'],[3,'3×3'],[2,'2×2'],[1,'1×1']])}${sg('diff','Боты',[['easy','Лёгкие'],['normal','Обычные'],['hard','Сильные']])}${sg('side','Сторона',[['','Любая'],[0,TEAM[0]],[1,TEAM[1]]])}${sg('open','Доступ',[[1,'Открытый'],['','По коду']])}</div></div>
  <div class="acts"><button class="go" data-a="create">Начать матч</button><button data-a="quick">Быстрая игра</button><button data-a="range">Тир</button></div>
  <div class="join"><h3>Комнаты</h3><form id="jf"><input id="code" maxlength="4" placeholder="Код" aria-label="Код комнаты" autocomplete="off"><button>Войти по коду</button></form></div><div id="rooms"></div><p id="err" role="status">${lastErr}</p>${window.volt?'<div id="lan"></div>':''}`;lan();
  const show=()=>{const m=MAPS[pickMap()],c=$('radar'),g=c.getContext('2d'),r=X.radar(m),k=Math.min(c.width/r.width,c.height/r.height);g.clearRect(0,0,c.width,c.height);g.drawImage(r,(c.width-r.width*k)/2,(c.height-r.height*k)/2,r.width*k,r.height*k);$('mn').textContent=m.name;$('md').textContent=m.desc;for(const b of el.querySelectorAll('[data-m]'))b.setAttribute('aria-selected',b.dataset.m===m.id)};show();rooms();
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.m){PR.me.map=b.dataset.m;PR.save();A.play('ui');show()}if(b.dataset.o){o[b.dataset.o]=b.dataset.v;PR.save();A.play('ui');for(const q of el.querySelectorAll(`[data-o="${b.dataset.o}"]`))q.setAttribute('aria-pressed',q===b)}
    if(b.dataset.a==='quick')X.send({t:'quick',...X.who()});else if(b.dataset.a)X.send({t:'create',...X.who(),map:pickMap(),mode:b.dataset.a==='range'?'range':'match',size:o.size,diff:o.diff,open:!!o.open,team:o.side===''?null:+o.side});if(b.dataset.c)X.send({t:'join',...X.who(),code:b.dataset.c})};
  $('jf').onsubmit=e=>{e.preventDefault();X.send({t:'join',...X.who(),code:$('code').value})};
}
// программа: открыть свою игру для друзей или зайти к другу по адресу
let shared=null;
function lan(){
  const q=$('lan');if(!q)return;const h=st.host?`<h3>Вы на сервере ${esc(st.host.replace(/^.*:\/\//,''))}</h3><div class="acts"><button data-l="home">Вернуться на свой</button></div>`:`<h3>Игра с другом по сети</h3>${shared?.length?`<p>Адрес для друга: ${shared.map(a=>`<b class="ad">${esc(a)}</b>`).join(' или ')}</p><p class="mut">Друг вводит его здесь же или открывает в браузере. Если Windows спросит о доступе к сети, разрешите частные сети. Игра открыта, пока программа запущена.</p>`:`<div class="acts"><button data-l="share">Открыть игру для друзей</button></div>${shared?'<p class="bad">Не вышло открыть: нет сети или заняты порты 3000–3009.</p>':''}`}<form id="af"><input id="addr" maxlength="80" placeholder="Адрес друга, например 192.168.1.5:3000" aria-label="Адрес друга" autocomplete="off" spellcheck="false"><button>Подключиться</button></form>`;
  if(q.dataset.h===h)return;q.dataset.h=h;q.innerHTML=h;q.onclick=async e=>{const l=e.target.closest('[data-l]')?.dataset.l;if(l==='home')X.server('');if(l==='share'){shared=await window.volt.share();A.play(shared.length?'equip':'dry');lan()}};
  if($('af'))$('af').onsubmit=e=>{e.preventDefault();e.stopPropagation();if($('addr').value.trim())X.server($('addr').value)};
}
let lastErr='';export const err=t=>{lastErr=t;if($('err'))$('err').textContent=t};
function rooms(){const r=$('rooms');if(!r)return;const h=st.rooms.length?st.rooms.map(r=>`<button data-c="${r.code}"><b>${MAPS[r.map]?.name||r.map}</b><span>${r.code}</span><span>${r.score.join(' : ')}</span><span>${r.n} из ${r.max}</span></button>`).join(''):'<p class="mut">Открытых матчей пока нет. Начните свой: свободные места займут боты.</p>';if(r.dataset.h!==h){r.dataset.h=h;r.innerHTML=h}}
// ---------- карточка на главном экране: быстрый старт и то, что надето
function home(){
  const h=$('home'),m=MAPS[pickMap()],sk=PR.skin(0),eq=[['knife',PR.knife()],['glove',PR.glove()],['agent',typeof sk==='string'?sk:PR.me.fav]].filter(q=>q[1]);
  h.innerHTML=`<div class="hq"><img src="/assets/maps/${m.id}.jpg" alt="" onerror="this.remove()"><small>Карта</small><h2>${m.name}</h2><div class="acts"><button class="go" data-a="create">Начать матч</button><button data-a="quick">Быстрая игра</button><button data-a="range">Тир</button></div></div><div class="heq">${eq.map(([t,id])=>`<button data-go="${t}" style="--rc:var(--rc${ITEMS[id].r})"><img alt="" data-th="${id}"><span>${ITEMS[id].name}<small>${{knife:'Нож',glove:'Перчатки',agent:'Агент'}[t]}</small></span></button>`).join('')}</div>`;
  for(const i of h.querySelectorAll('[data-th]'))thumb(i.dataset.th,'',u=>{if(u){i.src=u;i.classList.add('in')}});
  h.onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,o=PR.me.opt??={size:5,diff:'normal',side:'',open:1};if(a==='quick')X.send({t:'quick',...X.who()});else if(a)X.send({t:'create',...X.who(),map:pickMap(),mode:a==='range'?'range':'match',size:o.size,diff:o.diff,open:!!o.open,team:o.side===''?null:+o.side});else if(b.dataset.go)open(b.dataset.go==='agent'?'agents':'inventory')};
}
// ---------- EQUIPMENT
const kitOrder=()=>[...SHELF.slice(1,4).flatMap(s=>s.ids),'armor','helmet','kit',...SHELF[0].ids,'smoke','flash','he','fire'];
export function kitAdd(id){const w=WEAPONS[id];if(w)PR.me.kit=PR.me.kit.filter(i=>!WEAPONS[i]||WEAPONS[i].slot!==w.slot);if(!PR.me.kit.includes(id))PR.me.kit.push(id);const o=kitOrder();PR.me.kit.sort((a,b)=>o.indexOf(a)-o.indexOf(b));PR.save()}
export function kitDrop(id){PR.me.kit=PR.me.kit.filter(i=>i!==id);PR.save()}
function equipment(el){
  const FORM=[['Разгрузка, шапка, очки','Капюшон и рюкзак','Рыжая куртка, капюшон'],['Шлем с креплением','Шлем, серая форма','Кепка и гарнитура']];
  const draw=()=>{const k=PR.me.kit,sum=k.reduce((a,i)=>a+(WEAPONS[i]||GEAR[i]).price,0),ag=PR.me.items.filter(i=>ITEMS[i]?.type==='agent');el.innerHTML=head('Снаряжение')+`<h3>Кто выходит в матч</h3><div class="seg big">${TEAM.map((t,i)=>`<button data-t="${i}" aria-pressed="${sel.team===i}">${t}</button>`).join('')}</div><div class="ops">${PR.LOOKS[sel.team].map((n,i)=>`<button data-l="${i}" aria-pressed="${PR.me.look[sel.team]===i}" class="t${sel.team}"><b>${n}</b><small>${FORM[sel.team][i]}</small></button>`).join('')}${ag.map(i=>`<button data-l="${i}" aria-pressed="${PR.me.look[sel.team]===i}" class="t${sel.team}"><b>${ITEMS[i].name}</b><small>${ITEMS[i].role}</small></button>`).join('')}</div><p class="mut">${ag.length?'Этот вид увидят остальные игроки, руки и рукава от первого лица будут такими же.':'Агентов пока нет. Их берут в магазине.'} <button class="lnk" data-go="agents">Все агенты</button></p>
    <h3>Набор закупки</h3><p class="mut">Откройте закупку (B) и нажмите F: игра купит всё по порядку, пока хватает денег. Набор стоит $ ${fmt(sum)}.</p><div class="kits">${[['Оружие',SHELF.slice(1,4).flatMap(s=>s.ids)],['Пистолет',SHELF[0].ids.slice(1)],['Защита и гранаты',SHELF[4].ids]].map(([n,l])=>`<h4>${n}</h4><div>${l.map(i=>`<button data-k="${i}" aria-pressed="${k.includes(i)}">${X.icon(i)?`<img src="${X.icon(i)}" alt="">`:ICO[i]||''}<span>${(WEAPONS[i]||GEAR[i]).name}</span></button>`).join('')}</div>`).join('')}</div>`};draw();X.stage?.(sel.team);
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.go){open(d.go);return}if(d.t)sel.team=+d.t;else if(d.l){PR.me.look[sel.team]=ITEMS[d.l]?d.l:+d.l;PR.save()}else if(d.k){PR.me.kit.includes(d.k)?kitDrop(d.k):kitAdd(d.k)}else return;A.play('ui');const y=el.scrollTop;draw();el.scrollTop=y;X.stage?.(sel.team)};
}
// ---------- PROFILE
function profile(el){
  const l=lv(),s=PR.me.st,kd=s.d?(s.k/s.d).toFixed(2):s.k.toFixed(2),pc=(a,b)=>b?Math.round(a/b*100)+'%':'—';
  el.innerHTML=head('Профиль')+`<form id="nf"><label>Позывной<input id="name" maxlength="16" value="${esc(PR.me.name)}" placeholder="Игрок"></label><button>Сохранить</button></form><div class="plv"><strong>${l.l}</strong><div><b>Уровень ${l.l}</b><i class="xp"><b style="width:${l.xp/l.need*100}%"></b></i><small>${l.xp} из ${l.need} опыта до следующего уровня</small></div></div>
  <dl class="stats">${[['Матчи',s.m],['Победы',pc(s.w,s.m)],['Убийства',s.k],['Смерти',s.d],['Убийств на смерть',kd],['В голову',pc(s.hs,s.k)],['Точность',pc(s.hit,s.sh)],['Помощь',s.a],['Закладки',s.plant]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><h3>Последние матчи</h3>${PR.me.last.length?`<table><tr><th>Карта</th><th>Счёт</th><th>Убил</th><th>Погиб</th><th>Итог</th></tr>${PR.me.last.map(m=>`<tr><td>${esc(MAPS[m.map]?.name||m.map)}</td><td>${m.score}</td><td>${m.k}</td><td>${m.d}</td><td class="${m.w?'ok':'bad'}">${m.w?'Победа':'Поражение'}</td></tr>`).join('')}</table>`:'<p class="mut">Здесь появятся сыгранные до конца матчи.</p>'}`;
  $('nf').onsubmit=e=>{e.preventDefault();PR.me.name=$('name').value.trim();PR.save();A.play('buy');$('nf').lastElementChild.textContent='Сохранено'};el.onclick=null;
}
function notes(el){el.innerHTML=head('Уведомления')+PR.me.notes.map(n=>`<article class="${n.n?'new':''}"><p>${esc(n.t)}</p><time>${new Date(n.at).toLocaleString('ru',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</time></article>`).join('');PR.me.notes.forEach(n=>n.n=0);PR.save();el.onclick=null}
function news(el){el.innerHTML=head('Новости и обновления')+NEWS.map(n=>`<article><h3>${n.t}</h3><time>${n.d}</time><p>${n.x}</p></article>`).join('')+UPDATES.map(u=>`<article><h3>Версия ${u.v}</h3><time>${u.d}</time><ul>${u.l.map(x=>`<li>${x}</li>`).join('')}</ul></article>`).join('');el.onclick=null}
function exit(el){el.innerHTML=head('Выйти из игры?')+'<p>Профиль и настройки сохранены '+(window.volt?'на этом компьютере':'в этом браузере')+'.</p><div class="acts"><button class="go" data-q>Выйти</button><button data-close>Остаться</button></div>';el.onclick=e=>{if(!e.target.closest('[data-q]'))return;window.close();setTimeout(()=>{el.innerHTML=head('Можно закрыть вкладку')+'<p>Браузер не разрешает игре закрыть вкладку самой. Нажмите Ctrl+W.</p>'},250)}}
// ---------- SETTINGS (в меню и на паузе)
const SET=[['Управление',[['sens','Чувствительность мыши',.1,4,.05],['zoom','Чувствительность в прицеле',.2,2,.05]]],['Изображение',[['q','Качество',[['0','Низкое'],['1','Среднее'],['2','Высокое']]],['fov','Угол обзора',65,105,1],['bob','Качание при ходьбе',0,1,.1]]],['Прицел',[['cross','Длина',2,14,1],['gap','Зазор',0,10,1],['cc','Цвет',[['#8dffb0','Зелёный'],['#ffffff','Белый'],['#ff5a5f','Красный'],['#5fe0ff','Голубой']]]]],['Звук',[['vol','Громкость',0,1,.05]]]];
if(window.volt)SET[1][1].push(['full','Экран (F11)',[['1','Полный'],['0','В окне']]]);
const VMN={fov:'Угол обзора рук',x:'Влево и вправо',y:'Ближе и дальше',z:'Ниже и выше'};let vmc='';
function vmBox(){
  const v=vmc?VM.get(vmc):VM.layers().all,pr=VM.presets(),cur=VM.current();return`<section class="vm"><h3>Руки и оружие</h3><div class="vmg"><div><div class="row"><span>Для чего</span><div class="sel"><select data-vc><option value="">Всё оружие</option>${Object.entries(VM.CLASS).map(([k,n])=>`<option value="${k}" ${k===vmc?'selected':''}>${n[0].toUpperCase()+n.slice(1)}${VM.own(k)?' (своё)':''}</option>`).join('')}</select></div></div>
  ${Object.entries(VM.RANGE).map(([k,r])=>`<label class="row"><span>${VMN[k]}</span><input type="range" data-vm="${k}" min="${r.min}" max="${r.max}" step="${r.step}" value="${v[k]}"><output>${v[k]}</output></label>`).join('')}
  <div class="row"><span>Набор</span><div class="seg wrap">${pr.map(n=>`<button data-vp="${n}" aria-pressed="${n===cur}">${esc(n)}${VM.BUILTIN[n]?'':`<i data-vd="${n}" title="Удалить">✕</i>`}</button>`).join('')}</div></div><div class="row"><span></span><form class="vs"><input maxlength="20" placeholder="Имя набора" aria-label="Имя набора"><button>Сохранить</button><button type="button" data-vr>Сбросить${vmc?' этот вид':''}</button></form></div><p class="mut">То же самое в консоли (клавиша Ё): viewmodel_fov, viewmodel_offset_x, viewmodel_offset_y, viewmodel_offset_z, viewmodel_preset, viewmodel_reset.</p></div><canvas class="vmc" width="640" height="440"></canvas></div></section>`}
let vmEl=null;export const vmChanged=()=>{if(vmEl?.isConnected)vmFill()};
const VMG={rifle:'granit',smg:'osa',shotgun:'molot',sniper:'igla',heavy:'val',pistol:'chizh',knife:'',nade:'smoke'};
function vmFill(){const y=vmEl.closest('#page,.glass')?.scrollTop;vmEl.innerHTML=vmBox();vmEl.querySelector('.vmc').hidden=!SH.vmShow(vmEl.querySelector('.vmc'),()=>{const id=vmc?VMG[vmc]||PR.knife():'granit';return{id,mode:'hands',fin:PR.finish(id),glove:PR.glove(),skin:PR.skin(0),raw:1}});if(y!=null)vmEl.closest('#page,.glass').scrollTop=y}
const KEYS='WASD движение|Shift тихий шаг|Ctrl присесть|Пробел прыжок|ЛКМ огонь|ПКМ прицел|R перезарядка|F осмотреть оружие|B закупка|B+F купить набор|E установить, отключить, взять|1–5 оружие|Q прошлое оружие|G выбросить|Tab таблица|Enter чат|Ё консоль';
export function settings(el,full){
  const S=X.S;el.innerHTML=(full?head('Настройки'):'')+SET.map(([h,l])=>`<section><h3>${h}</h3>${l.map(([k,n,a,b,s])=>Array.isArray(a)?`<div class="row"><span>${n}</span><div class="seg">${a.map(([v,t])=>`<button data-s="${k}" data-v="${v}" aria-pressed="${String(S[k])===v}">${k==='cc'?`<i style="background:${v}"></i>`:''}${t}</button>`).join('')}</div></div>`:`<label class="row"><span>${n}</span><input type="range" data-s="${k}" min="${a}" max="${b}" step="${s}" value="${S[k]}"><output>${S[k]}</output></label>`).join('')}</section>`).join('')+(full?`<section><h3>Клавиши</h3><ul class="keys">${KEYS.split('|').map(k=>{const[a,...b]=k.split(' ');return`<li><kbd>${a}</kbd>${b.join(' ')}</li>`}).join('')}</ul></section>`:'');const vb=document.createElement('div');vb.className='vmw';el.insertBefore(vb,el.querySelectorAll('section')[1]);vmEl=vb;vmFill();
  vb.onsubmit=e=>{e.preventDefault();e.stopPropagation();const n=vb.querySelector('.vs input').value.trim(),r=VM.savePreset(n);if(r)vmFill();else{vb.querySelector('.vs input').value='';vb.querySelector('.vs input').placeholder=r===null?'Не больше 12 наборов':'Буквы и цифры, до 20'}A.play(r?'equip':'dry')};
  vb.onchange=e=>{if('vc'in e.target.dataset){vmc=e.target.value;vmFill()}};
  el.oninput=e=>{const d=e.target.dataset;if(d.vm){VM.set(d.vm,+e.target.value,vmc||undefined);e.target.nextElementSibling.textContent=e.target.value;return}if(!d.s)return;S[d.s]=+e.target.value;e.target.nextElementSibling.textContent=e.target.value;X.apply()};
  el.onclick=e=>{const x=e.target.closest('[data-vd]'),v=e.target.closest('[data-vp],[data-vr]');if(x){VM.deletePreset(x.dataset.vd);A.play('back');vmFill();return}if(v){if(v.dataset.vp)VM.usePreset(v.dataset.vp,vmc||undefined);else VM.reset(vmc||undefined);A.play('ui');vmFill();return}const b=e.target.closest('button[data-s]');if(!b)return;S[b.dataset.s]=b.dataset.s==='q'?+b.dataset.v:b.dataset.v;for(const q of el.querySelectorAll(`button[data-s="${b.dataset.s}"]`))q.setAttribute('aria-pressed',q===b);A.play('ui');X.apply()};
}
export function init(ctx){
  X=ctx;SH.setup(ctx,{esc,fmt,head,open,ICO,pickMap,kitAdd,kitDrop});$('nav').innerHTML=NAV.map(([p,n,d])=>`<button data-p="${p}" title="${d}">${ICO[p]}<span>${n}</span></button>`).join('');$('logo').innerHTML=ICO.logo+'<span>VOLT<b>LINE</b></span>';
  $('nav').onclick=e=>{const b=e.target.closest('button');if(b)open(b.dataset.p)};$('nav').onpointerover=e=>{const b=e.target.closest('button');if(b&&b!==init.h)A.play('hover');init.h=b};
  $('bell').onclick=()=>open('notes');$('who').onclick=()=>open('profile');$('bal').onclick=()=>open('shop');$('logo').onclick=()=>{if(page)open(page)};$('fnews').onclick=$('fupd').onclick=()=>open('news');$('page').addEventListener('click',e=>{if(e.target.closest('[data-close]')){A.play('back');open(page)}});
  addEventListener('keydown',e=>{if(e.code==='Escape'&&page&&!$('menu').hidden)open(page)});PR.onChange(top);top();foot();home();buyInit();
}
export const closePage=()=>{if(page)open(page)},refreshHome=home,pageName=()=>page;
// ---------- закупка: дорожки по видам, цифра выбирает дорожку, вторая — предмет
let lane=-1,cur='granit',B=null;
const has=id=>{const m=X.me();return id===m.primary||id===m.secondary||(id==='armor'?m.armor>=100:id==='helmet'||id==='kit'?m[id]:GEAR[id]&&m[id]>=(GEAR[id].max||1))};
const items=()=>SHELF.map(s=>({...s,ids:s.ids.filter(i=>GEAR[i]?.team==null||GEAR[i].team===X.me().team)}));
function buyInit(){
  B=$('buy');B.innerHTML=`<div class="bl"><header><h2>Закупка</h2><b id="bcash"></b><span id="btime"></span></header><div id="lanes"></div><footer><span><kbd>1</kbd>–<kbd>5</kbd> раздел, затем номер предмета</span><span><kbd>F</kbd> мой набор</span><span><kbd>ПКМ</kbd> вернуть</span><span><kbd>B</kbd> закрыть</span></footer></div><aside><canvas id="bpv" width="760" height="330"></canvas><div id="binf"></div></aside>`;
  $('lanes').onclick=e=>{const b=e.target.closest('[data-b]');if(b){cur=b.dataset.b;X.send({t:'buy',id:cur});info()}};$('lanes').oncontextmenu=e=>{const b=e.target.closest('[data-b]');e.preventDefault();if(b&&X.me().bought?.includes(b.dataset.b))X.send({t:'sell',id:b.dataset.b})};
  $('lanes').onpointerover=e=>{const b=e.target.closest('[data-b]');if(b&&b.dataset.b!==cur){cur=b.dataset.b;info();A.play('hover')}};
  $('binf').onclick=e=>{const b=e.target.closest('button');if(b)X.send({t:b.dataset.x,id:cur})};
}
export function buyOpen(){lane=-1;if(X.me().primary&&WEAPONS[X.me().primary])cur=X.me().primary;buyDraw();const f=t=>{if(B.hidden)return;if(WEAPONS[cur]||NADES.includes(cur)){$('bpv').style.display='';preview(cur,$('bpv'),t/1000,PR.finish(cur))}else $('bpv').style.display='none';requestAnimationFrame(f)};requestAnimationFrame(f)}
export function buyDraw(){
  const m=X.me();$('bcash').textContent='$ '+fmt(m.money||0);
  $('lanes').innerHTML=items().map((s,i)=>`<section class="${lane===i?'on':''}"><h3><kbd>${i+1}</kbd>${s.name}</h3><div>${s.ids.map((id,j)=>{const w=WEAPONS[id]||GEAR[id],o=has(id),b=m.bought?.includes(id);return`<button data-b="${id}" class="${o?'own':w.price>m.money?'no':''}" ${id===cur?'aria-current="true"':''}><kbd>${j+1}</kbd>${X.icon(id)?`<img src="${X.icon(id)}" alt="">`:`<i class="gi">${ICO[id]}</i>`}<span>${w.name}</span><em>${o?(b?'Куплено':'Есть'):w.price?'$ '+fmt(w.price):'Бесплатно'}</em></button>`}).join('')}</div></section>`).join('');info();
}
function info(){
  for(const b of $('lanes').querySelectorAll('[data-b]'))b.toggleAttribute('aria-current',b.dataset.b===cur);const w=WEAPONS[cur],g=GEAR[cur],m=X.me(),it=w||g,bar=(n,v,t)=>`<div class="sb"><span>${n}</span><i><b style="width:${Math.max(4,Math.min(100,v*100))}%"></b></i><em>${t}</em></div>`;
  let h=`<h3>${it.name}</h3>`;if(w){const pt=[];if(w.recoil)for(let i=0;i<Math.min(w.mag,18);i++){const r=recoilAt(w,i);pt.push([48+r[1]*6.2,92-r[0]*6])}
    h+=`<div class="bs"><div>${bar('Урон',w.dmg*(w.pellets||1)/120,w.pellets?`${w.dmg}×${w.pellets}`:w.dmg)}${bar('Темп',w.rpm/950,w.rpm)}${bar('Точность',1-w.spread/4.5,w.spread<=.25?'высокая':w.spread<=.6?'средняя':'низкая')}${bar('Сквозь броню',w.armor,Math.round(w.armor*100)+'%')}${bar('Скорость',(w.speed-4)/1.9,w.speed.toFixed(1)+' м/с')}</div><figure><svg viewBox="0 0 96 100">${pt.length>1&&w.mag>2?`<polyline points="${pt.map(p=>p.map(v=>v.toFixed(1)).join()).join(' ')}"/>`:''}${pt.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i?1.7:2.6}"/>`).join('')}</svg><figcaption>Отдача</figcaption></figure></div><p>Магазин ${w.mag}, запас ${w.res}. За убийство $ ${w.reward}.</p>`}else h+=`${['armor','helmet','kit'].includes(cur)?`<i class="gi big">${ICO[cur]}</i>`:''}<p>${g.desc}.</p>`;
  const o=has(cur),b=m.bought?.includes(cur);h+=o&&!b?'<button disabled>Уже есть</button>':b&&o?'<button data-x="sell">Вернуть деньги</button>':`<button class="go" data-x="buy" ${it.price>m.money?'disabled':''}>${it.price>m.money?`Не хватает $ ${fmt(it.price-m.money)}`:`Купить за $ ${fmt(it.price)}`}</button>`;$('binf').innerHTML=h;
}
export const buyTime=t=>{const e=$('btime');if(e&&e.textContent!==t)e.textContent=t};
export function buyKey(c){ // true — клавиша обработана
  if(c==='KeyF'){kit();return true}const d=/^Digit([1-9])$/.exec(c);if(!d)return false;const n=+d[1]-1,l=items();if(lane<0){if(l[n]){lane=n;A.play('ui');buyDraw()}}else{const id=l[lane].ids[n];lane=-1;if(id){cur=id;X.send({t:'buy',id})}buyDraw()}return true;
}
export function buyBack(){if(lane<0)return false;lane=-1;buyDraw();return true}
export function kit(){for(const id of PR.me.kit)if(!has(id)&&!(GEAR[id]?.team!=null&&GEAR[id].team!==X.me().team))X.send({t:'buy',id})}
