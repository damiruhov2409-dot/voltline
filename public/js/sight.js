// Вкладка «Прицел» в настройках: большой живой предпросмотр, все параметры, наборы и код для обмена.
import * as XH from './crosshair.js';import {WEAPONS,spreadOf} from '/shared/weapons.js';import {Recoil} from './recoil.js';import {MAPS} from '/shared/maps.js';import * as A from './audio.js';
const TOG=[['on','Прицел'],['line','Линии'],['dot','Точка в центре'],['out','Обводка'],['rec','Следует за отдачей']],DYN=[[0,'Статичный','Не двигается при беге, в прыжке и при стрельбе'],[1,'Динамический','Линии расходятся на величину разброса: при беге, в прыжке и в очереди']];
const HINT={rec:'Прицел показывает, куда уходят пули в очереди'};
const BG=['dust','blacksite','frost'];let bg=0,zoom=1,act='stand';
export function sight(el,X,esc){
  const S=X.S,o=()=>S.xh,save=()=>X.save();
  const row=k=>{const[n,a,b,s]=XH.LIM[k];return`<label class="row"><span>${n}</span><input type="range" data-x="${k}" min="${a}" max="${b}" step="${s}"><output></output></label>`};
  el.innerHTML=`<div class="xh"><div class="xc">
  <div class="seg xd2">${DYN.map(([v,n,h])=>`<button data-q="${v}" title="${h}">${n}</button>`).join('')}</div><p class="mut xq"></p>
  <div class="xt">${TOG.map(([k,n])=>`<button data-t="${k}" role="switch" title="${HINT[k]||''}"><i></i>${n}</button>`).join('')}</div>
  ${['size','len','th','gap','ds','a'].map(row).join('')}
  <div class="row"><span>Цвет</span><div class="xl">${XH.COLORS.map(([c,n])=>`<button data-c="${c}" title="${n}" aria-label="${n}" style="--c:${c}"></button>`).join('')}<label class="xw" title="Свой цвет"><input type="color" aria-label="Свой цвет"></label><input class="xx" maxlength="7" spellcheck="false" aria-label="Цвет в формате HEX"></div></div>
  <div class="xps"></div>
  <form class="xs"><input maxlength="20" placeholder="Имя своего набора" aria-label="Имя своего набора"><button>Сохранить набор</button><button type="button" data-z>Сбросить</button></form>
  <form class="xs xk"><input spellcheck="false" autocomplete="off" aria-label="Код прицела"><button type="button" data-y>Скопировать код</button><button>Применить код</button></form><p class="mut xm" role="status">Код можно отправить другу: он вставит его сюда и получит такой же прицел.</p></div>
  <div class="xv"><div class="xb"><canvas></canvas><span>Удерживайте левую кнопку мыши, чтобы стрелять</span></div><div class="xo"><div class="seg" data-g="act">${[['stand','Стоя'],['run','Бег'],['fire','Очередь']].map(([k,n])=>`<button data-v="${k}">${n}</button>`).join('')}</div><div class="seg" data-g="zoom">${[[1,'Как в игре'],[3,'Крупно']].map(([k,n])=>`<button data-v="${k}">${n}</button>`).join('')}</div><div class="seg" data-g="bg">${BG.map((k,i)=>`<button data-v="${i}">${MAPS[k].name}</button>`).join('')}</div></div></div></div>`;
  const q=s=>el.querySelector(s),box=q('.xb'),cv=q('canvas'),w=WEAPONS.linza,rec=new Recoil();let down=false,sp=0,shots=0,next=0,last=0,cn=0;
  const msg=(t,bad)=>{const m=q('.xm');m.textContent=t;m.classList.toggle('bad',!!bad)};
  function fill(){
    const x=o();for(const b of el.querySelectorAll('[data-t]'))b.setAttribute('aria-checked',!!x[b.dataset.t]);for(const b of el.querySelectorAll('[data-q]'))b.setAttribute('aria-pressed',+b.dataset.q===x.dyn);q('.xq').textContent=DYN[x.dyn][2];for(const i of el.querySelectorAll('[data-x]')){i.value=x[i.dataset.x];i.nextElementSibling.textContent=i.dataset.x==='a'?Math.round(x.a*100)+'%':x[i.dataset.x]}
    for(const b of el.querySelectorAll('[data-c]'))b.setAttribute('aria-pressed',b.dataset.c===x.c);q('.xw input').value=x.c;q('.xw').style.setProperty('--c',x.c);const h=q('.xx');if(document.activeElement!==h)h.value=x.c.toUpperCase();const k=q('.xk input');if(document.activeElement!==k)k.value=XH.code(x);
    for(const g of el.querySelectorAll('[data-g]')){const v={act,zoom,bg}[g.dataset.g];for(const b of g.children)b.setAttribute('aria-pressed',b.dataset.v===String(v))}box.style.backgroundImage=`url(/assets/maps/${BG[bg]}.jpg)`;
    for(const b of el.querySelectorAll('[data-n]'))b.setAttribute('aria-pressed',XH.same(x,sets()[b.dataset.n]));
  }
  const sets=()=>{const r={};for(const n in XH.BUILTIN)r['0'+n]=XH.clean(XH.BUILTIN[n]);for(const n of Object.keys(S.xhp)){const v=XH.parse(S.xhp[n]);if(v)r['1'+n]=v}return r};
  function presets(){
    const l=sets(),p=q('.xps');p.innerHTML=Object.keys(l).map(n=>`<div><button data-n="${esc(n)}"><canvas width="112" height="112"></canvas><span>${esc(n.slice(1))}</span></button>${n[0]==='1'?`<button class="xd" data-d="${esc(n.slice(1))}" title="Удалить набор" aria-label="Удалить набор ${esc(n.slice(1))}">✕</button>`:''}</div>`).join('');
    p.querySelectorAll('canvas').forEach((c,i)=>{const v=Object.values(l)[i];c.style.opacity=v.a;XH.draw(c.getContext('2d'),112,112,v,0,2)});
  }
  const put=v=>{S.xh=XH.clean({...o(),...v});save();fill()};
  el.oninput=e=>{const t=e.target;if(t.dataset.x)put({[t.dataset.x]:+t.value});else if(t.type==='color')put({c:t.value});else if(t.classList.contains('xx')){const c=XH.hex(t.value);t.classList.toggle('bad',!c);if(c)put({c})}};
  el.onchange=e=>{if(e.target.classList.contains('xx')){e.target.classList.remove('bad');e.target.value=o().c.toUpperCase()}};
  el.onclick=async e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.t)put({[d.t]:o()[d.t]?0:1});else if(d.q)put({dyn:+d.q,...(d.q==='0'?{rec:0}:{})});else if(d.c)put({c:d.c});else if(d.v){const g=b.parentNode.dataset.g;if(g==='act')act=d.v;else if(g==='zoom')zoom=+d.v;else bg=+d.v;fill()}
    else if(d.n){S.xh={...sets()[d.n],on:1};save();fill();msg(`Включён набор «${d.n.slice(1)}»`)}else if(d.d!=null){delete S.xhp[d.d];save();presets();fill();msg(`Набор «${d.d}» удалён`)}
    else if('z'in d){S.xh=XH.clean();save();fill();msg('Прицел сброшен')}
    else if('y'in d){const i=q('.xk input');i.value=XH.code(o());let ok=false;try{await navigator.clipboard.writeText(i.value);ok=true}catch{i.select();try{ok=document.execCommand('copy')}catch{}}msg(ok?'Код прицела скопирован':'Не удалось скопировать. Выделите код и нажмите Ctrl+C',!ok)}
    else return;A.play('ui');
  };
  el.onsubmit=e=>{
    e.preventDefault();e.stopPropagation();const i=e.target.querySelector('input'),v=i.value.trim();
    if(e.target.classList.contains('xk')){const r=XH.parse(v);if(!r){msg('Код не подошёл. Он выглядит так: '+XH.code(XH.DEF),true);A.play('deny');return}S.xh=r;save();i.blur();fill();msg('Прицел из кода включён');A.play('equip');return}
    if(!/^[\p{L}\p{N} _-]{1,20}$/u.test(v)||['__proto__','constructor'].includes(v)){msg('Имя набора: буквы и цифры, до 20',true);A.play('deny');return}
    if(!Object.hasOwn(S.xhp,v)&&Object.keys(S.xhp).length>=12){msg('Своих наборов уже 12. Удалите лишний',true);A.play('deny');return}
    S.xhp[v]=XH.code(o());save();i.value='';presets();fill();msg(`Набор «${v}» сохранён`);A.play('equip');
  };
  box.onpointerdown=e=>{if(e.button===0){down=true;box.setPointerCapture(e.pointerId)}};box.onpointerup=box.onpointercancel=()=>down=false;
  const step=t=>{
    if(!el.isConnected||!cv.isConnected)return;requestAnimationFrame(step);if(document.hidden||!box.offsetWidth||(t-last)<8)return;const dt=Math.min(.05,(t-(last||t))/1000);last=t;const s=t/1000;
    // разброс и отдача те же, что у винтовки «Линза» в бою
    sp+=((act==='run'?5:0)-sp)*Math.min(1,dt*10);const fire=down||act==='fire'&&s%2.6<1.7;if(fire&&s>=next){next=s+60/w.rpm;rec.fire('linza',w);shots=Math.min(shots+1,w.mag);cn=s}else if(!fire||s-cn>.12)shots=Math.max(0,shots-dt*w.recoil.recover);rec.step(dt);if(rec.n>=w.mag-1&&act==='fire'&&!down)next=s+.4;
    const k=(devicePixelRatio||1)*zoom,W=2*Math.round(box.clientWidth*(devicePixelRatio||1)/2),H=2*Math.round(box.clientHeight*(devicePixelRatio||1)/2);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    const x=o(),f=rec.off,P=v=>XH.px(v,S.fov,innerHeight);cv.style.opacity=x.on?x.a:.12;cv.style.transform=x.rec?`translate(${P(f[1])*zoom}px,${-P(f[0])*zoom}px)`:'';XH.draw(cv.getContext('2d'),W,H,x,Math.min(80,P(spreadOf(w,{speed:sp,shots}))),k);
  };
  presets();fill();requestAnimationFrame(step);
}
