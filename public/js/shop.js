// Инвентарь, магазин, раздел агентов. Деньги и предметы хранит profile.js, каталог — shared/items.js.
import {ITEMS,KNIVES,GLOVES,AGENTS,RARITY} from '/shared/items.js';import {WEAPONS,SHELF} from '/shared/weapons.js';
import * as PR from './profile.js';import * as A from './audio.js';import {Show,thumb} from './show.js';
let X,U;export const setup=(ctx,ui)=>{X=ctx;U=ui};
const TEAM=['Разряд','Заслон'],esc=s=>U.esc(s),fmt=n=>U.fmt(n);
// ---------- единый список: оружие, ножи, перчатки, агенты, раскраски
const gunCat=id=>({pistol:'pistol',rifle:'rifle',sniper:'sniper'}[WEAPONS[id].cat]||'other');
export const CATS=[['all','Всё'],['knife','Ножи'],['pistol','Пистолеты'],['rifle','Винтовки'],['sniper','Снайперские'],['glove','Перчатки'],['agent','Агенты'],['other','Другое']];
const guns=SHELF.slice(0,4).flatMap(s=>s.ids);
const gun=id=>{const w=WEAPONS[id],f=PR.FINISH[PR.finish(id)];return{id,type:'gun',cat:gunCat(id),name:w.name,sub:f.price?f.name:'',r:f.r,cost:w.price,money:'$ ',desc:`${{pistol:'Пистолет',smg:'Пистолет-пулемёт',shotgun:'Дробовик',rifle:'Винтовка',sniper:'Снайперская винтовка',heavy:'Пулемёт'}[w.cat]}. Урон ${w.dmg}${w.pellets?'×'+w.pellets:''}, темп ${w.rpm}, магазин ${w.mag}.`,fin:PR.finish(id),on:PR.me.kit.includes(id)}};
const item=id=>{const i=ITEMS[id];return{...i,cat:i.type,cost:i.price,money:'',on:PR.worn(id),at:PR.me.got[id]||0,sub:i.role||''}};
const fini=id=>{const f=PR.FINISH[id];return{id,type:'finish',cat:'other',name:f.name,sub:'Раскраска',r:f.r,cost:f.price,money:'',desc:f.desc+'. Подходит к любому оружию.',on:Object.values(PR.me.fin).includes(id),fin:id}};
const owned=()=>[...PR.me.items.filter(i=>ITEMS[i]).map(item),...guns.map(gun),...PR.me.own.filter(i=>PR.FINISH[i]?.price).map(fini)];
export const pips=r=>`<span class="rar" style="--rc:${RARITY[r].c}" title="Редкость: ${RARITY[r].name}">${'<i></i>'.repeat(r+1)}<em>${RARITY[r].name}</em></span>`;
const card=(q,o)=>`<button class="card" data-i="${q.type}:${q.id}" style="--rc:${RARITY[q.r].c}" aria-pressed="${o.sel}"><img alt="" data-th="${q.type==='finish'?'granit':q.id}" data-fin="${q.fin||''}"><span class="cn">${esc(q.name)}</span><small>${q.sub?esc(q.sub):RARITY[q.r].name}</small>${'<i class="pip"></i>'.repeat(1)}${o.tag?`<b class="tag ${o.tc||''}">${o.tag}</b>`:''}${o.price!=null?`<em class="pr ${o.poor?'no':''}">${U.ICO.chip}${fmt(o.price)}</em>`:''}</button>`;
function fill(el){for(const i of el.querySelectorAll('img[data-th]')){const k=i.dataset;if(k.done)continue;k.done=1;thumb(k.th,k.fin||'',u=>{if(u&&i.isConnected){i.src=u;i.classList.add('in')}})}}
const say=(el,t,c='')=>{const m=el.querySelector('.msg');if(m){m.textContent=t;m.className='msg '+c}};
// ---------- INVENTORY
let inv={cat:'all',rar:-1,sort:'new',sel:null};
export function inventory(el){
  let show,mode='item',fin=null;
  const cur=()=>{const[t,id]=(inv.sel||'').split(':');return t==='gun'?gun(id):t==='finish'?(PR.me.own.includes(id)?fini(id):null):t&&PR.has(id)?item(id):null};
  const list=()=>owned().filter(q=>(inv.cat==='all'||q.cat===inv.cat)&&(inv.rar<0||q.r===inv.rar)).sort({new:(a,b)=>(b.at||0)-(a.at||0)||b.r-a.r,rar:(a,b)=>b.r-a.r||b.cost-a.cost,cost:(a,b)=>b.cost-a.cost,name:(a,b)=>a.name.localeCompare(b.name,'ru')}[inv.sort]);
  el.innerHTML=U.head('Инвентарь')+`<div class="shelfbar"><div class="tabs" role="tablist">${CATS.map(([k,n])=>`<button role="tab" data-c="${k}">${n}<i></i></button>`).join('')}</div><div class="filt"><div class="rf" role="group" aria-label="Редкость">${RARITY.map((r,i)=>`<button data-r="${i}" style="--rc:${r.c}" title="${r.name}" aria-label="${r.name}"></button>`).join('')}</div><label>Сначала<select data-sort><option value="new">новые</option><option value="rar">редкие</option><option value="cost">дорогие</option><option value="name">по названию</option></select></label></div></div><div class="vit"><div class="cards"></div><aside class="det"><canvas width="1000" height="560"></canvas><div class="dt"></div></aside></div>`;
  const G=el.querySelector('.cards'),D=el.querySelector('.dt');el.querySelector('select').value=inv.sort;
  const cards=an=>{const l=list(),all=owned();if(!l.some(q=>q.type+':'+q.id===inv.sel))inv.sel=l[0]?l[0].type+':'+l[0].id:null;
    for(const b of el.querySelectorAll('[data-c]')){b.setAttribute('aria-selected',b.dataset.c===inv.cat);b.lastElementChild.textContent=b.dataset.c==='all'?all.length:all.filter(q=>q.cat===b.dataset.c).length}for(const b of el.querySelectorAll('[data-r]'))b.setAttribute('aria-pressed',+b.dataset.r===inv.rar);
    G.innerHTML=l.map(q=>card(q,{sel:q.type+':'+q.id===inv.sel,tag:q.on?(q.type==='gun'?'В наборе':q.type==='finish'?'Нанесена':'Надето'):q.id===PR.me.fav?'Любимый':''})).join('')||`<p class="empty">${inv.cat==='agent'||inv.cat==='knife'?'Здесь пока пусто. <button data-shop="'+inv.cat+'">Открыть магазин</button>':'По этому отбору ничего нет.'}</p>`;fill(G);if(an)[...G.children].slice(0,24).forEach((c,i)=>c.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:260,delay:i*16,fill:'backwards',easing:'cubic-bezier(.2,.8,.2,1)'}))};
  const det=()=>{const q=cur();el.querySelector('.det').style.visibility=q?'':'hidden';if(!q)return;const T=ITEMS[q.id]?.type,base=q.id==='blade'||q.id==='field';if(q.type==='gun')fin??=q.fin;
    const acts=q.type==='gun'?`<div class="fins">${Object.entries(PR.FINISH).filter(([k])=>PR.me.own.includes(k)).map(([k,f])=>`<button data-f="${k}" class="f-${k}" aria-pressed="${k===fin}"><i></i><span>${f.name}</span></button>`).join('')}</div>`+`<div class="acts">${fin!==q.fin?'<button class="go" data-a="paint">EQUIP: нанести раскраску</button>':q.on?'<button data-a="unkit">Убрать из набора закупки</button>':'<button class="go" data-a="kit">EQUIP: в набор закупки</button>'}<button data-a="hands">${mode==='hands'?'Отдельно':'В руках'}</button>${mode==='hands'?'<button data-a="insp">Осмотреть</button>':''}</div>`
      :q.type==='finish'?'<p class="mut">Выберите оружие в инвентаре, чтобы нанести раскраску.</p>'
      :T==='agent'?`<div class="acts">${TEAM.map((t,i)=>PR.me.look[i]===q.id?`<button data-a="off${i}">Снять: ${t}</button>`:`<button class="go" data-a="on${i}">EQUIP: ${t}</button>`).join('')}</div><div class="acts"><button data-a="fav">${PR.me.fav===q.id?'★ Любимый':'☆ Сделать любимым'}</button><button data-a="agents">Рассмотреть в AGENTS</button></div>`
      :`<div class="acts">${q.on?`<button disabled class="eqd">Надето</button>${base?'':'<button data-a="off">Снять</button>'}`:'<button class="go" data-a="on">EQUIP</button>'}${T==='knife'?`<button data-a="hands">${mode==='hands'?'Отдельно':'В руках'}</button>`:''}${T==='glove'||mode==='hands'?'<button data-a="insp">Осмотреть</button><button data-a="draw">Достать</button>':''}</div>`;
    D.innerHTML=`${pips(q.r)}<h3>${esc(q.name)}</h3>${q.sub?`<b class="mut">${esc(q.sub)}</b>`:''}<p>${esc(q.desc)}</p><dl class="kv"><div><dt>${q.type==='gun'?'Цена в закупке':'Стоимость'}</dt><dd>${q.cost?(q.money||'')+fmt(q.cost):'Бесплатно'}</dd></div>${q.at?`<div><dt>Получен</dt><dd>${new Date(q.at).toLocaleDateString('ru',{day:'numeric',month:'long'})}</dd></div>`:''}</dl>${acts}<p class="msg" role="status"></p>`;
    el.querySelector('.det').style.setProperty('--rc',RARITY[q.r].c)};
  const av=el.querySelector('canvas');show=new Show(av,()=>{const q=cur();if(!q)return null;if(q.type==='agent')return null;return{id:q.type==='finish'?'granit':q.id,mode:q.type==='finish'?'item':mode,fin:q.type==='gun'?fin??q.fin:q.fin}});
  const agentImg=()=>{const q=cur();if(q?.type!=='agent')return;thumb(q.id,'',u=>{const i=new Image();i.onload=()=>{const g=av.getContext('2d');g.clearRect(0,0,av.width,av.height);const k=Math.min(av.width/i.width,av.height/i.height);g.drawImage(i,(av.width-i.width*k)/2,(av.height-i.height*k)/2,i.width*k,i.height*k)};i.src=u})};
  const all=an=>{cards(an);det();agentImg()};all(true);
  el.querySelector('select').onchange=e=>{inv.sort=e.target.value;A.play('ui');all(true)};
  el.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
    if(d.c){inv.cat=d.c;all(true)}else if(d.r){inv.rar=inv.rar===+d.r?-1:+d.r;all(true)}else if(d.i){if(inv.sel!==d.i){inv.sel=d.i;fin=null;for(const c of G.children)c.setAttribute('aria-pressed',c.dataset.i===d.i);det();agentImg();D.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],200)}}
    else if(d.f){fin=d.f;det()}else if(d.shop){shopTab=d.shop==='agent'?'agent':'knife';U.open('shop');return}
    else if(d.a){const q=cur(),a=d.a;if(a==='hands'){mode=mode==='hands'?'item':'hands';det()}else if(a==='insp'||a==='draw'){show.play(a);return}else if(a==='agents'){agentSel=q.id;U.open('agents');return}
      else{if(a==='on')PR.equip(q.id);if(a==='off')PR.unequip(q.id);if(a==='on0'||a==='on1')PR.equip(q.id,+a[2]);if(a==='off0'||a==='off1')PR.unequip(q.id,+a[3]);if(a==='fav')PR.favour(q.id);if(a==='kit')U.kitAdd(q.id);if(a==='unkit')U.kitDrop(q.id);if(a==='paint'){PR.me.fin[q.id]=fin;PR.save()}
        A.play(/^off|unkit/.test(a)?'back':'equip');cards();det();X.stage?.();if(/^on|kit|paint/.test(a)&&!/^un/.test(a)){const c=G.querySelector('[aria-pressed=true]');c?.animate([{boxShadow:'inset 0 0 0 2px #fff'},{boxShadow:'inset 0 0 0 0 #fff0'}],520)}return}}
    else return;A.play('ui')};
}
// ---------- SHOP
let shopTab='knife',shopSel={};
export const openShop=t=>{shopTab=t};
const SHOP={knife:['Ножи',()=>Object.keys(KNIVES).map(item)],glove:['Перчатки',()=>Object.keys(GLOVES).map(item)],agent:['Агенты',()=>Object.keys(AGENTS).map(item)],finish:['Раскраски',()=>Object.keys(PR.FINISH).filter(k=>PR.FINISH[k].price).map(fini)]};
const mine=q=>q.type==='finish'?PR.me.own.includes(q.id):PR.has(q.id);
export function shop(el){
  let show,mode='item',ask=0,gunId='granit';
  el.innerHTML=U.head('Магазин',`<div class="wal">${U.ICO.chip}<b></b></div>`)+`<div class="shelfbar"><div class="tabs" role="tablist">${Object.entries(SHOP).map(([k,[n]])=>`<button role="tab" data-c="${k}">${n}</button>`).join('')}</div><p class="mut">Кредиты начисляются за убийства, победы и новые уровни</p></div><div class="vit"><div class="cards big"></div><aside class="det"><canvas width="1000" height="560"></canvas><div class="dt"></div></aside></div>`;
  const G=el.querySelector('.cards'),D=el.querySelector('.dt'),cv=el.querySelector('canvas'),list=()=>SHOP[shopTab][1]().sort((a,b)=>a.cost-b.cost),cur=()=>list().find(q=>q.id===shopSel[shopTab])||list().find(q=>!mine(q))||list()[0];
  const cards=an=>{const s=cur();el.querySelector('.wal b').textContent=fmt(PR.me.cr);for(const b of el.querySelectorAll('[data-c]'))b.setAttribute('aria-selected',b.dataset.c===shopTab);
    G.innerHTML=list().map(q=>card(q,{sel:q.id===s.id,tag:mine(q)?(q.on?'Надето':'Куплено'):'',tc:'own',price:mine(q)?null:q.cost,poor:q.cost>PR.me.cr})).join('');fill(G);if(an)[...G.children].forEach((c,i)=>c.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:280,delay:i*28,fill:'backwards',easing:'cubic-bezier(.2,.8,.2,1)'}))};
  const det=()=>{const q=cur(),m=mine(q),poor=q.cost>PR.me.cr,T=q.type;
    D.innerHTML=`${pips(q.r)}<h3>${esc(q.name)}</h3>${q.sub?`<b class="mut">${esc(q.sub)}</b>`:''}<p>${esc(q.desc)}</p>${T==='agent'?`<div class="acts"><button data-a="agents">Рассмотреть со всех сторон</button></div>`:`<div class="acts">${T==='glove'?'':`<button data-a="hands">${mode==='hands'?'Отдельно':'В руках'}</button>`}${T==='glove'||mode==='hands'?'<button data-a="draw">Достать</button><button data-a="insp">Осмотреть</button>':''}${T==='finish'?'':'<button data-a="try">Проверить в тире</button>'}</div>`}
      ${m?`<div class="acts buyrow"><button disabled class="eqd">Уже в инвентаре</button>${q.on||T==='finish'?'':'<button class="go" data-a="on">EQUIP</button>'}</div>`:`<dl class="kv"><div><dt>Цена</dt><dd>${fmt(q.cost)}</dd></div><div><dt>${poor?'Не хватает':'Останется'}</dt><dd class="${poor?'bad':''}">${fmt(Math.abs(PR.me.cr-q.cost))}</dd></div></dl><button class="go buyb" data-a="buy" ${poor?'disabled':''}>${ask?'Подтвердить покупку':`PURCHASE за ${fmt(q.cost)}`}</button>`}<p class="msg" role="status"></p>`;el.querySelector('.det').style.setProperty('--rc',RARITY[q.r].c)};
  show=new Show(cv,()=>{const q=cur();if(q.type==='agent')return null;return{id:q.type==='finish'?gunId:q.id,mode,fin:q.type==='finish'?q.id:'std'}});
  const agentImg=()=>{const q=cur();if(q.type!=='agent')return;thumb(q.id,'',u=>{if(!u)return;const i=new Image();i.onload=()=>{if(cur().id!==q.id)return;const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);const k=Math.min(cv.width/i.width,cv.height/i.height);g.drawImage(i,(cv.width-i.width*k)/2,(cv.height-i.height*k)/2,i.width*k,i.height*k)};i.src=u})};
  const all=an=>{ask=0;cards(an);det();agentImg()};all(true);
  el.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
    if(d.c){shopTab=d.c;mode='item';all(true)}else if(d.i){shopSel[shopTab]=d.i.split(':')[1];ask=0;const s=cur().id;for(const c of G.children)c.setAttribute('aria-pressed',c.dataset.i.endsWith(':'+s));det();agentImg();D.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],200)}
    else if(d.a){const q=cur(),a=d.a;if(a==='hands'){mode=mode==='hands'?'item':'hands';det()}else if(a==='insp'||a==='draw'){show.play(a);return}else if(a==='agents'){agentSel=q.id;U.open('agents');return}
      else if(a==='try'){PR.tryOn(q.id);X.send({t:'create',...X.who(),map:U.pickMap(),mode:'range',size:5,diff:'normal',open:false,team:null});return}
      else if(a==='on'){PR.equip(q.id);A.play('equip');cards();det();X.stage?.();say(el,'Надето. В матче будет этот предмет.','ok');return}
      else if(a==='buy'){if(!ask){ask=1;det();clearTimeout(shop.h);shop.h=setTimeout(()=>{if(ask&&el.isConnected){ask=0;det()}},4000)}
        else{ask=0;const r=q.type==='finish'?{ok:PR.buyFinish(q.id),why:'Не удалось купить'}:PR.buyItem(q.id);cards();det();if(r.ok){A.play('level');say(el,`«${q.name}» в инвентаре. Осталось ${fmt(PR.me.cr)}.`,'ok');G.querySelector('[aria-pressed=true]')?.animate([{transform:'scale(1.06)'},{transform:'none'}],{duration:360,easing:'cubic-bezier(.2,.8,.2,1)'})}else{A.play('dry');say(el,r.why,'bad')}return}}}
    else return;A.play('ui')};
}
export function vmShow(cv,get){if(cv.closest('#pause'))return false;new Show(cv,get);return true}
// ---------- AGENTS: большая модель стоит в сцене меню, её вращают мышью
export let agentSel=null,agentTeam=0;
const POSE=[['idle','Стойка'],['walk','Шаг'],['run','Бег'],['crouch','Присед'],['fire','Стрельба'],['reload','Перезарядка'],['inspect','Осмотр'],['die','Падение']];
export function agents(el){
  agentSel??=PR.me.fav||Object.keys(AGENTS).find(PR.has)||'ghost';let ask=0,pose='idle';const ids=Object.keys(AGENTS);
  el.innerHTML=U.head('Агенты',`<div class="wal">${U.ICO.chip}<b></b></div>`)+'<div class="ags"></div><div class="agd"></div>';const L=el.querySelector('.ags'),D=el.querySelector('.agd');
  const draw=()=>{const q=item(agentSel),m=PR.has(q.id),poor=q.cost>PR.me.cr;el.querySelector('.wal b').textContent=fmt(PR.me.cr);X.stage?.({skin:q.id,team:agentTeam,pose});
    L.innerHTML=ids.map(id=>{const a=item(id),h=PR.has(id);return`<button data-id="${id}" class="ag ${h?'':'lock'}" style="--rc:${RARITY[a.r].c}" aria-pressed="${id===agentSel}"><img alt="" data-th="${id}" data-fin=""><span>${a.name}</span>${h?(a.on?'<b class="tag">Надет</b>':''):`<em>${U.ICO.lock}${fmt(a.cost)}</em>`}${PR.me.fav===id?'<i class="star">★</i>':''}</button>`}).join('');fill(L);
    D.innerHTML=`<header><div>${pips(q.r)}<h3>${q.name}</h3><b class="role">${esc(q.role)}</b></div>
      ${m?`<div class="own"><button data-a="fav" aria-pressed="${PR.me.fav===q.id}">${PR.me.fav===q.id?'★ Любимый':'☆ Любимый'}</button></div>`:`<dl class="kv"><div><dt>Цена</dt><dd>${fmt(q.cost)}</dd></div><div><dt>${poor?'Не хватает':'Останется'}</dt><dd class="${poor?'bad':''}">${fmt(Math.abs(PR.me.cr-q.cost))}</dd></div></dl>`}</header><p>${esc(q.desc)}</p>
      <div class="acts">${m?TEAM.map((t,i)=>PR.me.look[i]===q.id?`<button data-a="off${i}">Снять: ${t}</button>`:`<button class="go" data-a="on${i}">EQUIP: ${t}</button>`).join(''):`<button class="go" data-a="buy" ${poor?'disabled':''}>${ask?'Подтвердить покупку':`PURCHASE за ${fmt(q.cost)}`}</button><button data-a="try">Проверить в тире</button>`}</div><p class="msg" role="status"></p>
      <div class="twin"><fieldset><legend>Вариант команды</legend><div class="seg">${TEAM.map((t,i)=>`<button data-t="${i}" aria-pressed="${agentTeam===i}">${t}</button>`).join('')}</div></fieldset><fieldset><legend>Движение</legend><div class="seg poses">${POSE.map(([k,n])=>`<button data-p="${k}" aria-pressed="${pose===k}">${n}</button>`).join('')}</div></fieldset></div><p class="mut">Модель справа вращается мышью, колесо меняет масштаб.</p>`;el.style.setProperty('--rc',RARITY[q.r].c)};draw();
  el.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;let msg='';if(d.id){agentSel=d.id;ask=0;pose='idle'}else if(d.t)agentTeam=+d.t;else if(d.p)pose=d.p;
    else if(d.a){const a=d.a,q=item(agentSel);if(a==='on0'||a==='on1'){PR.equip(q.id,+a[2]);A.play('equip');msg=`Надет за «${TEAM[+a[2]]}».`}else if(a==='off0'||a==='off1'){PR.unequip(q.id,+a[3]);A.play('back');msg='Снят, будет стандартная форма.'}else if(a==='fav'){PR.favour(q.id);A.play('equip')}
      else if(a==='try'){PR.tryOn(q.id);X.send({t:'create',...X.who(),map:U.pickMap(),mode:'range',size:5,diff:'normal',open:false,team:agentTeam});return}
      else if(a==='buy'){if(!ask){ask=1;A.play('ui');clearTimeout(agents.h);agents.h=setTimeout(()=>{if(ask&&el.isConnected){ask=0;draw()}},4000)}else{ask=0;const r=PR.buyItem(q.id);A.play(r.ok?'level':'dry');msg=r.ok?`${q.name} в инвентаре.`:r.why}}draw();if(msg)say(el,msg,'ok');return}
    else return;A.play('ui');draw()};
}
