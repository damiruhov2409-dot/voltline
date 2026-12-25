// Прицел: настройки, наборы, код для обмена и рисование. Одна и та же функция рисует прицел в бою и в предпросмотре.
export const DEF={on:1,dot:1,line:1,size:1,len:6,th:2,gap:3,ds:2,a:1,c:'#8dffb0',out:1,dyn:1,rec:0};
// ползунки: название, от, до, шаг
export const LIM={size:['Размер',.5,3,.1],len:['Длина линий',1,30,1],th:['Толщина',1,10,1],gap:['Зазор',0,20,1],ds:['Размер точки',1,10,1],a:['Непрозрачность',.1,1,.05]};
export const COLORS=[['#8dffb0','Зелёный'],['#ffffff','Белый'],['#ff5a5f','Красный'],['#5fe0ff','Голубой'],['#ffe14d','Жёлтый'],['#ff7bf2','Розовый']];
const HEX=/^#[0-9a-f]{6}$/,num=(v,[,a,b,s],d)=>Number.isFinite(+v)&&v!==''&&v!=null?+Math.max(a,Math.min(b,Math.round(+v/s)*s)).toFixed(2):d;
export const hex=s=>{let t=String(s||'').trim().toLowerCase().replace(/^#?/,'#');if(/^#[0-9a-f]{3}$/.test(t))t='#'+[...t.slice(1)].map(c=>c+c).join('');return HEX.test(t)?t:null};
export function clean(o){const r={...DEF};if(!o||typeof o!=='object')return r;for(const k in LIM)r[k]=num(o[k],LIM[k],DEF[k]);for(const k of['on','dot','line','out','dyn','rec'])if(o[k]!=null)r[k]=+o[k]?1:0;r.c=hex(o.c)||DEF.c;return r}
// VLX1-флаги-цвет-размер-длина-толщина-зазор-точка-непрозрачность
const FL=['on','dot','line','out','dyn','rec'];
export const code=o=>{o=clean(o);return['VLX1',FL.map(k=>o[k]).join(''),o.c.slice(1),Math.round(o.size*10),o.len,o.th,o.gap,o.ds,Math.round(o.a*100)].join('-')};
export function parse(s){
  const m=/^VLX1-([01]{6})-([0-9a-f]{6})-(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,3})$/i.exec(String(s||'').trim());if(!m)return null;
  const o={c:'#'+m[2].toLowerCase(),size:m[3]/10,len:+m[4],th:+m[5],gap:+m[6],ds:+m[7],a:m[8]/100};FL.forEach((k,i)=>o[k]=+m[1][i]);for(const k in LIM)if(o[k]<LIM[k][1]||o[k]>LIM[k][2])return null;return clean(o);
}
export const BUILTIN={'Обычный':{},'Статичный':{dot:0,dyn:0},'Точка':{line:0,ds:4,dyn:0},'Тонкий':{dot:0,len:9,th:1,gap:4,dyn:0,c:'#ffffff'},'Короткий':{dot:0,len:3,th:2,gap:2,dyn:0,c:'#5fe0ff'},'Крупный':{len:12,th:3,gap:6,ds:3,c:'#ffe14d'},'По разбросу':{dot:0,len:8,th:2,gap:0,dyn:1}};
export const same=(a,b)=>code({...a,on:1})===code({...b,on:1});

// extra — на сколько пикселей экрана разошлись линии из-за разброса, k — плотность пикселей
export function draw(g,W,H,o,extra=0,k=1){
  g.clearRect(0,0,W,H);const s=o.size*k,x=Math.round(W/2),y=Math.round(H/2),t=Math.max(1,Math.round(o.th*s)),L=Math.max(1,Math.round(o.len*s)),q=Math.round(o.gap*s+(o.dyn?extra*k:0)),h=t>>1,u=t-h,d=Math.max(1,Math.round(o.ds*s)),e=d>>1,b=Math.max(1,Math.round(k)),r=[];
  if(o.line)r.push([x-q-h-L,y-h,L,t],[x+q+u,y-h,L,t],[x-h,y-q-h-L,t,L],[x-h,y+q+u,t,L]);if(o.dot)r.push([x-e,y-e,d,d]);
  if(o.out){g.fillStyle='rgba(0,0,0,.85)';for(const[a,c,w,z]of r)g.fillRect(a-b,c-b,w+2*b,z+2*b)}g.fillStyle=o.c;for(const a of r)g.fillRect(...a);
}
// прицел в бою: холст перерисовывается, только когда что-то изменилось
export function hud(c,o,vis,extra=0,ox=0,oy=0){
  vis=vis&&!!o.on;if(c.hidden===vis)c.hidden=!vis;if(!vis)return;const k=devicePixelRatio||1,n=2*Math.ceil((o.gap+o.len+o.th)*o.size+96),key=code(o)+'|'+k+'|'+(o.dyn?Math.round(extra*k*2)/2:0),tr=o.rec?`translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px)`:'';
  if(c.tr!==tr)c.style.transform=c.tr=tr;if(c.key===key)return;c.key=key;const p=2*Math.round(n*k/2);if(c.width!==p){c.width=c.height=p;const z=p/k;c.style.cssText=`width:${z}px;height:${z}px;margin:${-z/2}px;opacity:${o.a};transform:${tr}`}else c.style.opacity=o.a;draw(c.getContext('2d'),p,p,o,extra,k);
}
// угол от центра экрана в пиксели
export const px=(deg,fov,h)=>Math.tan(deg*Math.PI/180)*h/2/Math.tan(fov*Math.PI/360);
