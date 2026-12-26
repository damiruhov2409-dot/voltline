// Своя консоль игры: реестр команд, подсказки, дополнение по Tab, история. Открывается клавишей ` (Ё).
import * as VM from './viewmodel.js';
const R=new Map(),$=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let hist=[],hi=0,pick=-1,sug=[],hooks={};try{hist=JSON.parse(localStorage.voltCon||'[]').slice(-40)}catch{}
export function cmd(name,o){R.set(name,{name,args:'',complete:()=>[],value:()=>'',...o})}
export const names=()=>[...R.keys()];
export function print(t,c=''){const d=document.createElement('div');d.className=c;d.textContent=t;$('conlog').append(d);while($('conlog').children.length>160)$('conlog').firstChild.remove();$('conlog').scrollTop=1e9}
export function exec(line){
  const [n,...a]=line.trim().split(/\s+/);if(!n)return;print('> '+line.trim(),'in');if(hist.at(-1)!==line.trim())hist.push(line.trim());hist=hist.slice(-40);localStorage.voltCon=JSON.stringify(hist);hi=hist.length;
  const c=R.get(n.toLowerCase());if(!c){const near=names().filter(k=>k.includes(n.toLowerCase())).slice(0,3);print(`Нет команды «${n}».`+(near.length?' Похожие: '+near.join(', '):' Список команд: help'),'bad');return}
  const r=c.run(a);if(r)for(const[t,k]of Array.isArray(r[0])?r:[r])print(t,k);
}
// ---------- команды viewmodel
const CL=Object.keys(VM.CLASS),show=o=>`fov ${o.fov}, x ${o.x}, y ${o.y}, z ${o.z}`,num=v=>+(+v).toFixed(2);
for(const[k,n]of[['fov','viewmodel_fov'],['x','viewmodel_offset_x'],['y','viewmodel_offset_y'],['z','viewmodel_offset_z']]){
  const r=VM.RANGE[k],tail={fov:'больше — оружие дальше и мельче',x:'плюс — вправо',y:'плюс — дальше от камеры',z:'плюс — выше'}[k];
  cmd(n,{args:`<${r.min}…${r.max}> [вид]`,desc:`${r.name}, ${r.unit}: ${tail}`,value:()=>VM.get(hooks.cls?.())[k]+' '+r.unit,complete:a=>a.length>1?CL:[],
    run(a){
      const c=a[1]?.toLowerCase();if(c&&!VM.CLASS[c])return[`Нет вида «${c}». Есть: ${CL.join(', ')}`,'bad'];
      if(!a.length){const l=VM.layers(),o=[[`${n} = ${l.all[k]} ${r.unit} (от ${r.min} до ${r.max}, обычно ${r.def})`,'ok']];for(const q in l.cls)o.push([`  ${q}: ${l.cls[q][k]} ${r.unit}`,'']);return o}
      const v=Number(String(a[0]).replace(',','.'));if(!Number.isFinite(v))return[`«${a[0]}» не число. Пример: ${n} ${r.def}`,'bad'];if(v<r.min||v>r.max)return[`${v} вне пределов: от ${r.min} до ${r.max}. Значение не изменено.`,'bad'];
      VM.set(k,num(v),c);hooks.changed?.();const h=hooks.cls?.(),o=[[`${n} = ${num(v)} ${r.unit}${c?` для «${VM.CLASS[c]}»`:''}`,'ok']];if(!c&&h&&VM.own(h))o.push([`У оружия в руках (${VM.CLASS[h]}) свой слой: ${show(VM.get(h))}. Чтобы менять его: ${n} ${num(v)} ${h}. Чтобы убрать: viewmodel_reset ${h}`,'']);return o;
    }});
}
cmd('viewmodel_preset',{args:'<имя> [вид] | save <имя> | delete <имя> | list',desc:'Наборы настроек: включить, сохранить свой, удалить',value:()=>VM.current()||'свои значения',complete:a=>a.length<2?[...VM.presets(),'save','delete','list']:a[0]==='delete'?Object.keys(VM.layers().presets):a[0]==='save'?[]:CL,
  run(a){
    const[x,y]=a;if(!x||x==='list'){const l=VM.layers();return[[`Сейчас: ${VM.current()||'свои значения'}`,'ok'],...Object.entries(VM.BUILTIN).map(([n,o])=>[`  ${n}: ${show(o)}`,'']),...Object.entries(l.presets).map(([n,o])=>[`  ${n} (ваш): ${show(o.all)}${Object.keys(o.cls).length?', отдельно '+Object.keys(o.cls).join(', '):''}`,''])]}
    if(x==='save'){if(!y)return['Укажите имя: viewmodel_preset save мой','bad'];const r=VM.savePreset(y);hooks.changed?.();return r?[`Набор «${y}» сохранён`,'ok']:r===null?['Уже 12 своих наборов. Удалите лишний: viewmodel_preset delete <имя>','bad']:[`Имя «${y}» не подходит: до 20 букв и цифр, не из встроенных`,'bad']}
    if(x==='delete'){const r=y&&VM.deletePreset(y);hooks.changed?.();return r?[`Набор «${y}» удалён`,'ok']:[`Своего набора «${y||''}» нет`,'bad']}
    const c=y?.toLowerCase();if(c&&!VM.CLASS[c])return[`Нет вида «${c}». Есть: ${CL.join(', ')}`,'bad'];if(!VM.usePreset(x,c))return[`Нет набора «${x}». Есть: ${VM.presets().join(', ')}`,'bad'];hooks.changed?.();return[`Включён набор «${x}»${c?` для «${VM.CLASS[c]}»`:''}`,'ok'];
  }});
cmd('viewmodel_reset',{args:'[вид]',desc:'Вернуть обычное положение: всё или один вид',complete:()=>CL,run(a){const c=a[0]?.toLowerCase();if(c&&!VM.CLASS[c])return[`Нет вида «${c}». Есть: ${CL.join(', ')}`,'bad'];if(c&&!VM.own(c))return[`У «${VM.CLASS[c]}» нет своего слоя`,''];VM.reset(c);hooks.changed?.();return[c?`Слой «${VM.CLASS[c]}» убран`:'Положение рук и оружия сброшено, свои наборы сохранены','ok']}});
cmd('help',{args:'[команда]',desc:'Список команд',complete:names,run(a){const c=a[0]&&R.get(a[0].toLowerCase());if(a[0]&&!c)return[`Нет команды «${a[0]}»`,'bad'];return(c?[c]:[...R.values()]).map(q=>[`${q.name} ${q.args} — ${q.desc}${q.value()?`. Сейчас: ${q.value()}`:''}`,''])}});
cmd('knifelab',{desc:'Проверка анимаций ножей: осмотр, повтор, замедление, оси, запись',run(){toggle(false);document.exitPointerLock?.();import('./knifelab.js').then(m=>m.open())}});
cmd('clear',{desc:'Очистить вывод',run(){$('conlog').textContent=''}});
// ---------- окно
function hints(){
  const v=$('conin').value,parts=v.replace(/^\s+/,'').split(/\s+/),n=parts[0].toLowerCase();pick=-1;
  if(parts.length<2)sug=names().filter(k=>n&&k.includes(n)).sort((a,b)=>b.startsWith(n)-a.startsWith(n)).map(k=>({t:k,full:k+' ',x:R.get(k)}));
  else{const c=R.get(n),a=parts.slice(1),last=a.at(-1).toLowerCase();sug=c?c.complete(a).filter(k=>k.toLowerCase().startsWith(last)&&k!==last).map(k=>({t:k,full:[parts[0],...a.slice(0,-1),k].join(' ')+' '})):[];if(c)sug.unshift({info:1,x:c})}
  $('conhint').innerHTML=sug.slice(0,9).map((s,i)=>s.x?`<li data-i="${i}" class="${s.info?'info':''}"><b>${s.x.name}</b> <i>${esc(s.x.args)}</i><span>${esc(s.x.desc)}</span>${s.x.value()?`<em>${esc(s.x.value())}</em>`:''}</li>`:`<li data-i="${i}"><b>${esc(s.t)}</b>${VM.CLASS[s.t]?`<span>${VM.CLASS[s.t]}</span>`:''}</li>`).join('');
}
const mark=()=>[...$('conhint').children].forEach((e,i)=>e.classList.toggle('on',i===pick)),take=i=>{const s=sug[i];if(!s?.full)return false;$('conin').value=s.full;hints();return true};
export const isOpen=()=>!$('con').hidden;
export function toggle(v=!isOpen()){if(v===isOpen())return;$('con').hidden=!v;hooks.toggle?.(v);if(v){if(!$('conlog').children.length)print('Консоль VOLTLINE. help — список команд, Tab — дополнить, стрелки — история.');$('conin').value='';hints();$('con').animate([{transform:'translateY(-16px)',opacity:0},{transform:'none',opacity:1}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'});setTimeout(()=>$('conin').focus())}else $('conin').blur()}
export function init(h){
  hooks=h;const i=$('conin');i.oninput=hints;$('conhint').onmousedown=e=>{const l=e.target.closest('li');if(l){e.preventDefault();take(+l.dataset.i);i.focus()}};$('conx').onclick=()=>toggle(false);
  i.onkeydown=e=>{e.stopPropagation();const real=sug.map((s,k)=>s.full?k:-1).filter(k=>k>=0&&k<9);
    if(e.code==='Backquote'||e.code==='Escape'){e.preventDefault();toggle(false)}
    else if(e.key==='Tab'){e.preventDefault();take(pick>=0?pick:real[0])}
    else if(e.key==='Enter'){e.preventDefault();if(pick>=0){take(pick);return}const v=i.value;i.value='';exec(v);hints()}
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const d=e.key==='ArrowUp'?-1:1;if(i.value.trim()&&real.length&&hi===hist.length){const p=real.indexOf(pick);pick=real[(p+d+real.length+(p<0&&d<0?1:0))%real.length];mark()}else{hi=Math.max(0,Math.min(hist.length,hi+d));i.value=hist[hi]||'';hints();if(i.value)sug=[]}}
    else if(e.key.length===1)hi=hist.length};
  addEventListener('keydown',e=>{if(e.code==='Backquote'&&!e.repeat&&!(e.target.matches?.('input')&&e.target!==i)){e.preventDefault();e.stopImmediatePropagation();toggle()}},true);
}
