// Оружие: Quaternius и Kenney (CC0). Анимации и скелет: Quaternius (CC0). Форма, снаряжение, заряд и гранаты — свои.
import * as T from 'three';import {GLTFLoader} from '/addons/loaders/GLTFLoader.js';import {clone as cloneRig} from '/addons/utils/SkeletonUtils.js';
import {mergeGeometries,toCreasedNormals} from '/addons/utils/BufferGeometryUtils.js';import {RoundedBoxGeometry} from '/addons/geometries/RoundedBoxGeometry.js';import {RoomEnvironment} from '/addons/environments/RoomEnvironment.js';
import {pbr,tex} from './tex.js';import {KNIVES,gloveFor} from '/shared/items.js';import {KNIFE,KM,knifeMats,flip} from './knives.js';import {STYLE,loadHands,handParts,sleeveGeo,fingers} from './hands.js';import * as AG from './agents.js';export {need as needAgent,ready as agentReady,isAgent} from './agents.js';import {grips,relax,mixPose,FREE,freeQuat} from './grips.js';export {flip};export {viewOf} from './grips.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),lerp=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
let RAW,GLTF;const MAT={};
// g — рукоять, l — левая рука, m — дуло, e — окно выброса гильз; [вперёд, вверх] в метрах
export const HOLD={
  // ножи: g — середина рукояти, h — [вперёд, полувысота, полуширина] рукояти, rev — обратный хват
  blade:{g:[-.055,-.002],k:'melee',m:[.23,0],h:[-.055,.0135,.0105]},klyk:{g:[-.055,0],k:'melee',m:[.12,0],h:[-.055,.014,.01]},zhalo:{g:[-.052,0],k:'melee',m:[.14,0],h:[-.052,.0125,.012]},
  kochevnik:{g:[-.055,.001],k:'melee',m:[.17,0],h:[-.055,.0145,.0115]},serp:{g:[-.078,.002],k:'melee',m:[.06,-.05],h:[-.078,.0145,.0095],rev:1,diag:.05,cz:.010,P:[1,.12,0]},mahaon:{g:[-.062,-.001],k:'melee',m:[.11,0],h:[-.062,.0135,.0085]},
  chizh:{g:[-.012,-.008],k:'pistol',m:[.163,.062],e:[.05,.07]},strizh:{g:[-.012,-.004],k:'pistol',m:[.166,.065],e:[.05,.072]},faza:{g:[-.012,-.004],k:'pistol',m:[.237,.065],e:[.05,.072]},kulak:{sh:[.05,.05],g:[0,-.006],k:'pistol',m:[.242,.072]},
  osa:{g:[-.018,-.012],l:[.215,.072],k:'long',m:[.341,.093],e:[.1,.11]},shmel:{g:[-.022,-.015],l:[.226,.004],v:1,k:'long',m:[.318,.07],e:[.1,.09]},strekot:{g:[-.018,-.012],l:[.28,.048],k:'long',m:[.47,.083],e:[.12,.1]},
  molot:{sh:[.13,-.012],g:[.012,-.002],l:[.345,-.018],k:'long',m:[.711,.035],e:[.13,.02]},duplet:{sh:[.08,.045],b:[.10,.05],g:[-.018,-.012],l:[.31,.02],k:'long',m:[.493,.06]},
  granit:{g:[.008,.004],l:[.325,.06],k:'long',m:[.622,.094],e:[.12,.11]},linza:{g:[-.008,0],l:[.27,.082],k:'long',m:[.581,.116],e:[.1,.1]},klin:{g:[0,-.004],l:[.306,.05],v:1,k:'long',m:[.408,.122],e:[-.1,.13]},
  lis:{sh:[.07,.045],b:[.03,.045],g:[-.03,-.012],l:[.31,-.006],k:'long',m:[.768,.04],e:[.05,.05]},igla:{sh:[.10,.062],b:[.05,.06],g:[-.018,-.012],l:[.33,.025],k:'long',m:[.839,.064],e:[.08,.07]},val:{sh:[.02,-.02],b:[.02,.06],g:[-.13,-.1],l:[.24,-.05],k:'long',m:[.43,.03],e:[-.05,.05]},
  he:{g:[0,0],k:'nade',m:[0,0]},flash:{g:[0,0],k:'nade',m:[0,0]},smoke:{g:[0,0],k:'nade',m:[0,0]},fire:{g:[0,0],k:'nade',m:[0,0],r:.0325,u:.028},bomb:{g:[0,.02],k:'bomb',m:[0,0]},
};
function mats(){
  knifeMats();
  const g=(c,mt=.85,r=1)=>pbr('gun',c,{metalness:mt,roughness:r}),w=c=>pbr('stockwood',c,{metalness:0,roughness:.9}),f=(c,r=1)=>pbr('fabric',c,{metalness:0,roughness:r}),s=(c,r=.5,m=0,e={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...e});
  Object.assign(MAT,{Black:g('#33353a',.35,1.1),Black2:g('#27292d',.35,1.1),DarkMetal:g('#54585e'),Metal:g('#83878d'),LightMetal:g('#b9bcc0',.95,.85),LightMetal2:g('#d4d6d8',.95,.7),Grey:g('#6d7177'),Main:g('#41464c',.4,1.1),MainDark:g('#2f3338',.35,1.15),MainLight:g('#596068',.6),Wood:w('#8c5c3b'),DarkWood:w('#67432c'),Green:g('#6c7655',.05,1.35),Glass:s('#1b2c3d',.05,.9),
    K_purple:g('#565f4a',.2,1.25),K_metal:g('#80858b'),K_dark:g('#2c2e32',.3,1.2),K_darkMetal:g('#4a4e54'),K__defaultMat:g('#a7abb0'),
    nylonT:f('#6a5740'),nylonD:f('#30373d'),scarf:f('#8a7650'),strap:f('#26282a'),plastic:s('#1d1f22',.55),helmD:pbr('fabric','#4d5a64',{metalness:0,roughness:.8}),beanie:f('#33302c'),lens:s('#2b1a08',.05,.75),visor:s('#0d1b22',.04,.85),rubber:s('#17181a',.85),amber:s('#d9822b',.6),teal:s('#2f9c95',.6),steel:g('#8d9196'),
    canG:pbr('gun','#4f5945',{metalness:.35,roughness:1.05}),bottle:s('#5f8a6c',.08,0,{transparent:true,opacity:.26,depthWrite:false,envMapIntensity:.7}),fuel:s('#8a3d08',.25,0,{envMapIntensity:.5}),fireTape:s('#a81c28',.7,0,{side:T.DoubleSide}),rag:f('#b9ab8a'),flame:new T.MeshBasicMaterial({map:flameTex(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}),
    olive:pbr('gun','#59613f',{metalness:.1,roughness:1.2}),grey:pbr('gun','#8c9094',{metalness:.5}),violet:s('#7a4f8f',.6),yellow:s('#d8a531',.6),copper:pbr('gun','#c9793d',{metalness:1,roughness:.7}),cell:s('#ffb14a',.3,0,{emissive:'#ff8a1f',emissiveIntensity:1.4}),case:pbr('gun','#3c4136',{metalness:.15,roughness:1.25}),key:s('#c9c6b8',.6)});
}
function boxUV(g,s=.22){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);u[i*2]=(a>b&&a>c?z:x)/s;u[i*2+1]=(b>a&&b>c?z:y)/s}g.setAttribute('uv',new T.BufferAttribute(u,2));return g}
const cache={};
function buildGun(id){
  const r=RAW[id],o=new T.Group();
  for(const p in r.parts){const part=new T.Group();part.name=p;for(const m in r.parts[p]){const b=Uint8Array.from(atob(r.parts[p][m]),c=>c.charCodeAt(0)),a=Float32Array.from(new Int16Array(b.buffer),v=>v*r.s);let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g=boxUV(toCreasedNormals(g,.62));const q=new T.Mesh(g,MAT[m]||MAT.Black);q.userData.m=m;q.castShadow=true;part.add(q)}o.add(part)}
  if(HOLD[id].k==='pistol'&&id!=='kulak'){const m=new T.Group();m.name='mag';const b=new T.Mesh(new RoundedBoxGeometry(.03,.085,.019,2,.003),MAT.DarkMetal);b.rotation.z=-.27;b.position.set(-.018,-.018,0);m.add(b);const c=new T.Mesh(new RoundedBoxGeometry(.036,.008,.024,2,.002),MAT.Black);c.rotation.z=-.27;c.position.set(-.031,-.056,0);m.add(c);o.add(m)}
  return o;
}
let canL=null;function canLabel(){if(canL)return canL;const c=document.createElement('canvas');c.width=1024;c.height=292;const g=c.getContext('2d');g.fillStyle='#55604a';g.fillRect(0,0,1024,292);g.fillStyle='#d9d3bd';g.fillRect(0,20,1024,64);g.fillStyle='#2a2f26';for(let x=-40;x<1100;x+=52){g.beginPath();g.moveTo(x,84);g.lineTo(x+26,84);g.lineTo(x+54,20);g.lineTo(x+28,20);g.fill()}g.fillStyle='#d9d3bd';g.textBaseline='middle';for(const x of[36,548]){g.font='900 108px "Sofia Sans Condensed",sans-serif';g.fillText('ТУМАН',x,166);g.font='700 37px "Sofia Sans Condensed",sans-serif';g.fillText('ДЫМ СЕРЫЙ 15 С',x+4,240);g.lineWidth=7;g.strokeStyle='#d9d3bd';g.beginPath();g.arc(x+400,190,46,0,7);g.stroke();for(const[a,b,r]of[[-14,6,17],[10,10,20],[-2,-12,18]]){g.beginPath();g.arc(x+400+a,190+b,r,0,7);g.fill()}}
  g.globalCompositeOperation='multiply';for(let i=0;i<240;i++){g.fillStyle=`rgba(60,55,45,${Math.random()*.2})`;g.fillRect(Math.random()*1024,Math.random()*292,Math.random()*46,1+Math.random()*2)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return canL=new T.MeshStandardMaterial({map:t,roughness:.62,metalness:.15})}
const flameTex=()=>{const c=document.createElement('canvas');c.width=64;c.height=112;const g=c.getContext('2d');for(const[w,h,a]of[[24,100,'rgba(255,90,14,.55)'],[17,78,'rgba(255,150,40,.75)'],[10,52,'rgba(255,226,150,.95)']]){const r=g.createRadialGradient(32,96-h*.28,1,32,96-h*.34,h*.6);r.addColorStop(0,a);r.addColorStop(1,'rgba(255,70,0,0)');g.fillStyle=r;g.beginPath();g.moveTo(32,104-h);g.bezierCurveTo(32+w*.7,104-h*.55,32+w,106,32,108);g.bezierCurveTo(32-w,106,32-w*.8,104-h*.5,32,104-h);g.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
const lathe=(pts,seg=24)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg),me=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,MAT[m]);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;return o};
const PROP={
  he(o){o.add(me(lathe([[0,-.036],[.018,-.036],[.03,-.024],[.034,0],[.03,.022],[.017,.034],[.012,.038],[0,.038]]),'olive'));for(let i=0;i<4;i++)o.add(me(new T.TorusGeometry([.030,.0345,.0345,.029][i],.0016,6,28),'olive',0,-.022+i*.014,0,Math.PI/2));o.add(me(new T.TorusGeometry(.0205,.003,8,24),'yellow',0,.0305,0,Math.PI/2));fuse(o,.038)},
  flash(o){o.add(me(lathe([[0,-.05],[.022,-.05],[.024,-.046],[.024,.036],[.02,.042],[0,.042]]),'grey'));for(let j=0;j<3;j++)for(let i=0;i<8;i++){const a=i/8*6.283;o.add(me(new T.CylinderGeometry(.0042,.0042,.004,10),'rubber',Math.cos(a)*.0235,-.026+j*.022,Math.sin(a)*.0235,0,-a,Math.PI/2))}for(const y of[-.047,.036])o.add(me(new T.CylinderGeometry(.0262,.0262,.007,6),'DarkMetal',0,y));fuse(o,.042)},
  // «Туман»: точёный корпус с завальцованными краями, трафаретная этикетка, отверстия выхода дыма
  smoke(o){
    o.add(me(lathe([[0,-.058],[.0235,-.058],[.0265,-.0565],[.0285,-.053],[.0285,-.050],[.0272,-.0485],[.0272,-.0465],[.0278,-.0455],[.0278,.0355],[.0272,.0365],[.0272,.0385],[.0285,.040],[.0285,.0435],[.0262,.0470],[.0215,.0495],[.0140,.0505],[0,.0505]],40),'canG'));
    const lb=new T.Mesh(new T.CylinderGeometry(.02805,.02805,.050,40,1,true),canLabel());lb.position.y=-.004;lb.castShadow=true;o.add(lb);for(const y of[-.0315,.0235])o.add(me(new T.TorusGeometry(.0279,.0007,6,36),'steel',0,y,0,Math.PI/2));
    for(let i=0;i<6;i++){const a=i/6*6.283;o.add(me(new T.CylinderGeometry(.0032,.0032,.0022,12),'rubber',Math.cos(a)*.0205,.0492,Math.sin(a)*.0205,Math.sin(a)*.35,0,-Math.cos(a)*.35));o.add(me(new T.TorusGeometry(.0034,.0006,6,14),'steel',Math.cos(a)*.0207,.0499,Math.sin(a)*.0207,Math.PI/2+Math.sin(a)*.35,-Math.cos(a)*.35,0))}
    for(let i=0;i<4;i++)o.add(me(new T.CylinderGeometry(.0042,.0042,.002,12),'rubber',Math.cos(i*1.571+.5)*.013,-.0585,Math.sin(i*1.571+.5)*.013));fuse(o,.0495)},
  // «Жар»: гранёная бутылка с горючим в проволочной оплётке, пропитанный фитиль
  fire(o){
    o.add(me(lathe([[0,-.062],[.024,-.062],[.0295,-.0595],[.0315,-.054],[.0315,.018],[.0300,.030],[.0235,.043],[.0150,.052],[.0122,.060],[.0118,.080],[.0140,.081],[.0140,.087],[.0118,.088]],32),'bottle'));o.add(me(lathe([[0,-.0585],[.0225,-.0585],[.0275,-.0565],[.0292,-.052],[.0292,.006],[0,.006]],28),'fuel'));
    for(const y of[-.046,-.018,.010])o.add(me(new T.TorusGeometry(.0322,.0011,6,32),'steel',0,y,0,Math.PI/2));for(let i=0;i<6;i++){const a=i/6*6.283;o.add(me(new T.CylinderGeometry(.0009,.0009,.058,6),'steel',Math.cos(a)*.0325,-.018,Math.sin(a)*.0325))}
    o.add(me(new T.CylinderGeometry(.0322,.0322,.019,32,1,true),'fireTape',0,-.032));o.add(me(new T.TorusGeometry(.0125,.0022,8,20),'strap',0,.066,0,Math.PI/2));o.add(me(new T.TorusGeometry(.0126,.0022,8,20),'strap',0,.070,0,Math.PI/2+.1));
    const c=new T.CatmullRomCurve3([V(0,.050,0),V(.001,.085,.001),V(.003,.100,.002),V(.010,.110,.004),V(.017,.106,.006),V(.021,.094,.007)]);o.add(me(new T.TubeGeometry(c,18,.0062,8),'rag'));o.add(me(boxUV(new RoundedBoxGeometry(.016,.030,.004,2,.0015),.1),'rag',.021,.086,.008,.1,.2,-.12));
    const f=new T.Group();f.name='flame';f.visible=false;for(let i=0;i<3;i++){const q=new T.Mesh(new T.PlaneGeometry(.05,.085),MAT.flame);q.position.set(.016,.134,.006);q.rotation.y=i*1.047;f.add(q)}o.add(f)},
  // «Перегрузчик»: кейс с шестью ячейками, катушкой, экраном и клавиатурой
  bomb(o){
    const R=(w,h,d,m,x,y,z,r=.006)=>{const q=me(new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);o.add(q);return q};
    R(.36,.085,.24,'case',0,.0425,0,.014);R(.33,.012,.21,'plastic',0,.088,0);for(const s of[-1,1]){R(.018,.092,.05,'DarkMetal',s*.176,.044,.07);R(.018,.092,.05,'DarkMetal',s*.176,.044,-.07)}
    for(let i=0;i<6;i++){const x=-.145+(i%3)*.05,z=i<3?-.055:.045;o.add(me(new T.CylinderGeometry(.018,.018,.088,20),'cell',x,.108,z,Math.PI/2));for(const e of[-1,1])o.add(me(new T.CylinderGeometry(.0195,.0195,.01,20),'steel',x,.108,z+e*.043,Math.PI/2))}
    for(let i=0;i<9;i++)o.add(me(new T.TorusGeometry(.02,.0034,8,20),'copper',.004,.112,-.075+i*.0075));o.add(me(new T.CylinderGeometry(.013,.013,.084,16),'steel',.004,.112,-.045,Math.PI/2));
    R(.125,.022,.155,'plastic',.095,.1,0);const c=document.createElement('canvas');c.width=256;c.height=96;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const sc=new T.Mesh(new T.PlaneGeometry(.104,.04),new T.MeshBasicMaterial({map:t,toneMapped:false}));sc.rotation.set(-Math.PI/2,0,0);sc.position.set(.095,.1116,-.046);sc.name='screen';o.add(sc);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++)R(.024,.008,.017,j===3&&i===2?'amber':'key',.062+i*.033,.114,-.008+j*.0225,.002);
    const led=new T.Mesh(new T.SphereGeometry(.007,12,8),new T.MeshStandardMaterial({color:'#300',emissive:'#ff2a12',emissiveIntensity:0}));led.name='led';led.position.set(.155,.115,-.075);o.add(led);
    for(const[a,b,m]of[[[-.145,.13,-.1],[.045,.11,-.07],'amber'],[[-.095,.13,-.1],[.05,.11,-.06],'teal'],[[-.145,.13,.09],[.045,.11,.06],'yellow'],[[-.045,.13,.09],[.05,.11,.05],'rubber']]){const p=new T.CatmullRomCurve3([V(...a),V(lerp(a[0],b[0],.35),.158,a[2]*.8),V(lerp(a[0],b[0],.7),.148,b[2]*1.3),V(...b)]);o.add(me(new T.TubeGeometry(p,20,.003,7),m))}
    const h=new T.CatmullRomCurve3([V(-.07,.05,.12),V(-.065,.055,.16),V(.065,.055,.16),V(.07,.05,.12)]);o.add(me(new T.TubeGeometry(h,24,.008,10),'rubber'));
    o.rotation.y=-Math.PI/2;
  },
};
function fuse(o,y){o.add(me(new T.CylinderGeometry(.009,.011,.014,14),'DarkMetal',0,y+.007));o.add(me(new RoundedBoxGeometry(.03,.007,.013,2,.002),'steel',.006,y+.016));const s=me(new RoundedBoxGeometry(.004,.06,.012,2,.0015),'steel',.029,y-.012,0,0,0,.16);o.add(s);o.add(me(new T.TorusGeometry(.011,.0013,6,20),'steel',-.012,y+.008,.012))}
export function screen(o,txt,on){const s=o.getObjectByName('screen'),l=o.getObjectByName('led');if(!s)return;if(s.userData.t!==txt){s.userData.t=txt;const c=s.material.map.image,g=c.getContext('2d');g.fillStyle='#0b1408';g.fillRect(0,0,256,96);g.fillStyle='#b9ff6a';g.font='800 74px "Sofia Sans Condensed",monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,128,52);s.material.map.needsUpdate=true}l.material.emissiveIntensity=on?7:0}
// раскраски: цвет и свойства по роли детали
const ROLE={body:['Black','Main','MainDark','K_purple','Green','KG10','KCord','KDark'],alt:['Black2','MainLight','Grey','K_dark','KTeal'],wood:['Wood','DarkWood','KWood'],metal:['DarkMetal','Metal','K_metal','K_darkMetal','KFrame','KBrass'],light:['LightMetal','LightMetal2','K__defaultMat','KSteel','KDamask']};
const PAINT={ember:{body:['gun','#1b1b1e',.3,1.1],alt:['gun','#8f1822',.45,.8],wood:['gun','#7d1620',.4,.85],metal:['gun','#2d2e32',.9,.9],light:['gun','#55585e',.95,.8]},
  dune:{body:['gun','#a98b5f',.05,1.3],alt:['gun','#7a6242',.05,1.3],wood:['gun','#8f7450',.05,1.25],metal:['gun','#6b5238',.9,.95],light:['gun','#b08a52',.95,.75]},
  taiga:{body:['gun','#3b4732',.05,1.3],alt:['gun','#2a3326',.05,1.3],wood:['stockwood','#c99a63',0,.8],metal:['gun','#3e423f',.85,1],light:['gun','#8b918c',.95,.8]},
  rime:{body:['gun','#d5dce2',.05,.75],alt:['gun','#8fa9bb',.2,.8],wood:['gun','#c3ced6',.05,.75],metal:['gun','#8b99a5',.95,.7],light:['gun','#dfe8ee',.95,.6]},
  brass:{body:['gun','#a87b36',1,.7],alt:['gun','#6e4d22',1,.85],wood:['stockwood','#5b2f1c',0,.6],metal:['gun','#c39345',1,.6],light:['gun','#e2bd72',1,.5]}};
const PM={};function paint(o,f){const P=PAINT[f];if(!P)return;o.traverse(q=>{const m=q.userData.m;if(!m)return;for(const r in ROLE)if(ROLE[r].includes(m)){const[t,c,mt,ro]=P[r];q.material=PM[f+r]??=pbr(t,c,{metalness:mt,roughness:ro})}})}
// нижняя часть магазина: по ней подбирается хват левой руки [вперёд], lo — низ
const MB={};function magBox(o,mg){o.updateMatrixWorld(true);const p=V();let lo=9;const pts=[];mg.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);lo=Math.min(lo,p.y);pts.push([p.x,p.y,-p.z])}});const q=pts.filter(v=>v[1]<lo+.1),f=q.map(v=>v[2]),x=q.map(v=>v[0]),a=Math.min(...f),b=Math.max(...f);return{lo,c:[(a+b)/2],s:[Math.max(...x.map(Math.abs)),(b-a)/2]}}
export function weapon(id,fin){
  if(!cache[id]){const o=new T.Group(),g=RAW[id]?buildGun(id):new T.Group();if(!RAW[id])(KNIFE[id]||PROP[id]||PROP.he)(g);if(RAW[id]||KNIFE[id])g.rotation.y=Math.PI/2;g.name='gun';o.add(g);cache[id]=o;const mg=g.getObjectByName('mag');if(mg)MB[id]=magBox(o,mg)}
  const c=cache[id].clone();paint(c,fin);c.userData={h:HOLD[id],id};if(id==='bomb'){const s=c.getObjectByName('screen');const cv=document.createElement('canvas');cv.width=256;cv.height=96;s.material=s.material.clone();s.material.map=new T.CanvasTexture(cv);s.material.map.colorSpace=T.SRGBColorSpace;const l=c.getObjectByName('led');l.material=l.material.clone();screen(c,'----',false)}
  c.traverse(m=>{if(['mag','slide','bolt','pump','cyl','hammer','bl','hb','flame'].includes(m.name))c.userData[m.name]=m});return c;
}
// ---------- бойцы
const LOWER=/^(root|pelvis|thigh|calf|foot|ball)/,ARM=/^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/;let CL={},REF={},BONES,REST={},RESTQ={};
function loft(sec,seg=28,pw=2.6){ // сечения-суперэллипсы [y,rx,rz,cz]
  const p=[],u=[],ix=[];for(const[y,rx,rz,cz=0]of sec)for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a),k=Math.pow(Math.pow(Math.abs(c),pw)+Math.pow(Math.abs(s),pw),-1/pw);p.push(c*k*rx,y,cz+s*k*rz);u.push(i/seg*(rx+rz)*3.2/.2,y/.2)}
  for(let j=0;j+1<sec.length;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;ix.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal;for(let j=0;j<sec.length;j++){const a=j*(seg+1),b=a+seg;const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;for(const i of[a,b])n.setXYZ(i,x/l,y/l,z/l)}return g;
}
// снаряжение в позе привязки скелета (лицом к +Z), каждая деталь жёстко привязана к кости
function gear(team,variant){
  const L={},B=n=>REST[n],add=(bone,m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{g=g.index?g.toNonIndexed():g.clone();const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();g.applyMatrix4(o.matrix);const n=g.attributes.position.count,bi=BONES.indexOf(bone),si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){si[i*4]=bi;sw[i*4]=1}for(const k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));(L[m]??=[]).push(g)};
  const rb=(w,h,d,r=.012)=>{const g=new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.1,h/2.1,d/2.1));return boxUV(g,.2)},cy=(a,b,h,s=18)=>new T.CylinderGeometry(a,b,h,s);
  const ny=team?'nylonD':'nylonT',c3=B('spine_03'),hd=B('Head'),pv=B('pelvis'),nk=B('neck_01');const yS=c3.y,cz=c3.z+.035;
  const fill=(bone,c,g,x,y,z)=>{const k=new T.Color(PALET[team][variant][c]).multiplyScalar(.86);add(bone,'cloth'+c,g,x,y,z)},el=(a,b,c)=>new T.SphereGeometry(1,20,14).scale(a,b,c);
  fill('pelvis',1,el(.162,.115,.118),0,pv.y+.015,pv.z+.045);fill('spine_01',0,loft([[pv.y+.04,.15,.105,pv.z+.05],[pv.y+.2,.145,.103,pv.z+.05],[pv.y+.32,.15,.105,pv.z+.045]]),0,0,0);
  for(const s of['l','r']){const h=B('thigh_'+s),k=B('calf_'+s),u=B('upperarm_'+s),e=B('lowerarm_'+s),w=B('hand_'+s),q=s==='l'?1:-1;fill('thigh_'+s,1,el(.092,.12,.1),h.x,h.y-.03,h.z);fill('calf_'+s,1,el(.062,.085,.068),k.x,k.y,k.z);fill('thigh_'+s,1,el(.064,.1,.07),k.x,k.y+.05,k.z);fill('upperarm_'+s,0,el(.085,.066,.066),u.x+q*.01,u.y,u.z);fill('clavicle_'+s,0,el(.09,.075,.08),u.x-q*.04,u.y-.005,u.z);fill('lowerarm_'+s,0,el(.07,.045,.047),e.x,e.y,e.z);fill('upperarm_'+s,0,el(.075,.046,.048),e.x-q*.03,e.y,e.z);fill('lowerarm_'+s,0,el(.05,.034,.036),w.x-q*.04,w.y,w.z)}
  // ремень и подсумки
  add('pelvis','strap',loft([[pv.y+.055,.165,.118,pv.z+.045],[pv.y+.105,.163,.116,pv.z+.045]]));add('pelvis','steel',rb(.05,.036,.014,.004),0,pv.y+.08,pv.z+.165);
  for(const[x,z,w]of[[-.17,.02,.06],[.17,.03,.07],[.1,-.085,.1]])add('pelvis',ny,rb(z<0?w:.05,.11,z<0?.05:w,.012),x,pv.y+.05,pv.z+.045+z);
  // кобура
  const th=B('thigh_r');add('thigh_r','plastic',rb(.035,.15,.07,.012),th.x-.095,th.y-.12,th.z+.02,0,0,-.05);add('thigh_r','strap',loft([[th.y-.17,.088,.094,th.z+.005],[th.y-.14,.09,.096,th.z+.005]]),th.x,0,0);
  // наколенники, ботинки
  for(const s of['l','r']){const k=B('calf_'+s),f=B('foot_'+s);add('calf_'+s,team?'plastic':ny,rb(.105,.14,.045,.02),k.x,k.y-.015,k.z+.062,-.08);add('calf_'+s,'strap',loft([[k.y-.075,.062,.066,k.z],[k.y-.055,.063,.067,k.z]]),k.x);
    add('calf_'+s,'rubber',loft([[f.y+.0,.052,.06,f.z+.008],[f.y+.07,.056,.062,f.z+.004],[f.y+.15,.06,.064,f.z],[f.y+.165,.055,.058,f.z]]),f.x);add('foot_'+s,'rubber',rb(.1,.095,.17,.04),f.x,.066,f.z+.045);add('ball_'+s,'rubber',rb(.103,.07,.13,.03),f.x+(s==='l'?.004:-.004),.05,f.z+.16);add('foot_'+s,'plastic',rb(.1,.034,.16,.012),f.x,.02,f.z+.035);add('ball_'+s,'plastic',rb(.1,.03,.1,.012),f.x,.02,f.z+.165)}
  // манжеты и нашивки
  for(const s of['l','r']){const h=B('hand_'+s),u=B('upperarm_'+s),e=B('lowerarm_'+s),g=s==='l'?1:-1;add('lowerarm_'+s,'strap',cy(.036,.038,.03),h.x-g*.028,h.y,h.z,0,0,Math.PI/2);add('lowerarm_'+s,team?'plastic':ny,rb(.1,.05,.075,.02),e.x+g*.02,e.y,e.z-.035);add('upperarm_'+s,team?'teal':'amber',rb(.055,.012,.05,.004),lerp(u.x,e.x,.45),u.y+.057,u.z)}
  if(team){ // «Заслон»: бронежилет с плитами, шлем, гарнитура
    add('spine_03',ny,loft([[yS-.235,.186,.136,cz],[yS-.2,.196,.147,cz],[yS-.05,.205,.156,cz],[yS+.05,.19,.152,cz-.005],[yS+.12,.15,.138,cz-.01],[yS+.15,.118,.118,cz-.015]]));
    add('spine_03',ny,rb(.27,.32,.045,.02),0,yS-.04,cz+.155);add('spine_03',ny,rb(.28,.34,.05,.02),0,yS-.03,cz-.155);for(const s of[-1,1])add('spine_03',ny,rb(.062,.026,.21,.01),s*.105,yS+.152,cz-.01);
    for(let i=0;i<3;i++){add('spine_03','nylonD',rb(.078,.125,.04,.01),-.088+i*.088,yS-.125,cz+.194);add('spine_03','strap',rb(.026,.05,.044,.005),-.088+i*.088,yS-.075,cz+.196);add('spine_03','DarkMetal',rb(.05,.03,.022,.004),-.088+i*.088,yS-.05,cz+.19)}
    for(let i=0;i<4;i++)add('spine_03','strap',rb(.25,.014,.006,.002),0,yS-.02+i*.032,cz+.179);add('spine_03','teal',rb(.085,.034,.008,.003),-.06,yS+.075,cz+.181);
    add('spine_03','plastic',rb(.045,.11,.034,.008),.132,yS+.02,cz+.168);add('spine_03','rubber',cy(.004,.005,.2,8),.146,yS+.16,cz+.15);
    add('spine_03',ny,rb(.2,.24,.06,.025),0,yS-.02,cz-.2);
    const hy=hd.y+.118,hz=hd.z+.024;
    if(variant<2){const g=new T.SphereGeometry(1,36,20,0,Math.PI*2,0,1.62);g.scale(.122,.128,.142);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),z=p.getZ(i);if(y<.03&&Math.abs(x)>.075&&z<.075)p.setY(i,Math.max(y,.028));if(z>.07&&y<.045)p.setY(i,.045)}g.computeVertexNormals();add('Head','helmD',boxUV(g.toNonIndexed(),.2),0,hy-.005,hz);
      for(const s of[-1,1]){add('Head','plastic',rb(.012,.022,.13,.004),s*.121,hy+.035,hz-.01);add('Head','plastic',rb(.04,.075,.062,.018),s*.108,hy-.025,hz-.005);add('Head','strap',rb(.006,.1,.014,.002),s*.088,hy-.09,hz+.03,.35)}add('Head','plastic',rb(.042,.044,.02,.005),0,hy+.075,hz+.128,-.42);add('Head','strap',rb(.2,.016,.01,.003),0,hy+.05,hz-.138);add('Head','teal',rb(.05,.03,.006,.002),0,hy+.078,hz-.124,.5)}
    else{const g=new T.SphereGeometry(1,32,16,0,Math.PI*2,0,1.5);g.scale(.112,.118,.13);add('Head','nylonD',boxUV(g.toNonIndexed(),.2),0,hy,hz);const br=rb(.14,.01,.075,.004);add('Head','nylonD',br,0,hy+.034,hz+.15,.2);for(const s of[-1,1])add('Head','plastic',rb(.04,.08,.066,.018),s*.106,hy-.022,hz-.005);add('Head','plastic',rb(.02,.02,.24,.006),0,hy+.116,hz-.02)}
    add('Head','visor',loft([[hy-.022,.092,.112,0],[hy+.032,.096,.117,0]],30,2.2).applyMatrix4(new T.Matrix4()),0,0,hz-.002);add('Head','plastic',rb(.205,.012,.05,.005),0,hy+.036,hz+.085);
  }else{ // «Разряд»: разгрузка, шарф, респиратор, очки, рюкзак с катушкой
    for(const s of[-1,1]){add('spine_03','strap',rb(.045,.34,.016,.006),s*.105,yS+.0,cz+.118,-.06);add('spine_03','strap',rb(.045,.3,.016,.006),s*.105,yS+.02,cz-.122,.05);add('spine_03','strap',rb(.045,.016,.22,.006),s*.105,yS+.158,cz-.01)}
    add('spine_03',ny,loft([[yS-.235,.172,.12,cz],[yS-.13,.18,.129,cz],[yS-.115,.176,.125,cz]]));for(let i=0;i<4;i++){add('spine_03',ny,rb(.07,.135,.042,.012),-.114+i*.076,yS-.17,cz+.14-Math.abs(i-1.5)*.012,0,(i-1.5)*.22);add('spine_03','amber',rb(.018,.03,.004,.001),-.114+i*.076,yS-.13,cz+.163-Math.abs(i-1.5)*.012,0,(i-1.5)*.22)}
    add('spine_03','scarf',loft([[nk.y-.075,.135,.12,nk.z+.012],[nk.y-.04,.128,.118,nk.z+.018],[nk.y+.0,.1,.1,nk.z+.02],[nk.y+.035,.088,.092,nk.z+.02],[nk.y+.045,.074,.076,nk.z+.02]],28,2.1));add('spine_03','scarf',rb(.14,.11,.03,.014),.03,nk.y-.11,cz+.125,-.18,0,.35);
    add('spine_03',ny,rb(.3,.38,.13,.045),0,yS-.03,cz-.19);add('spine_03',ny,rb(.23,.17,.06,.025),0,yS-.1,cz-.275);add('spine_03','strap',rb(.31,.024,.14,.008),0,yS+.06,cz-.192);for(let i=0;i<5;i++)add('spine_03','copper',new T.TorusGeometry(.036,.006,8,22),0,yS+.05+i*.013,cz-.285,Math.PI/2);add('spine_03','DarkMetal',cy(.026,.026,.09),0,yS+.076,cz-.285);add('spine_03','rubber',cy(.0035,.0045,.34,8),-.12,yS+.29,cz-.2,.06);
    const hy=hd.y+.118,hz=hd.z+.024;
    if(variant===0){const g=new T.SphereGeometry(1,32,18,0,Math.PI*2,0,1.72);g.scale(.112,.13,.126);add('Head','beanie',boxUV(g.toNonIndexed(),.12),0,hy+.005,hz);add('Head','beanie',loft([[hy+.012,.114,.128,hz],[hy+.05,.117,.131,hz],[hy+.054,.111,.125,hz]],30,2.1))}
    else{const g=new T.SphereGeometry(1,32,20,0,Math.PI*2,0,2.15);g.scale(.132,.15,.15);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(z>.06&&y<.07){p.setZ(i,.06);p.setX(i,x*1.05)}if(z<-.08&&y>.02)p.setZ(i,z-.03)}g.computeVertexNormals();const h=boxUV(g.toNonIndexed(),.2);add('Head',variant===1?'nylonT':'scarf',h,0,hy+.004,hz)}
    add('Head','lens',loft([[hy-.02,.082,.112,0],[hy+.03,.086,.116,0]],30,2.3),0,0,hz-.002);add('Head','strap',loft([[hy-.004,.106,.118,hz-.004],[hy+.02,.107,.119,hz-.004]],30,2.1));add('Head','plastic',rb(.19,.012,.03,.005),0,hy+.033,hz+.098);add('Head','plastic',rb(.19,.01,.03,.004),0,hy-.022,hz+.095);
    add('Head','rubber',rb(.105,.085,.075,.03),0,hy-.07,hz+.075);for(const s of[-1,1]){add('Head','plastic',cy(.027,.03,.034,22),s*.062,hy-.082,hz+.088,Math.PI/2,0,-s*.5);add('Head','amber',cy(.02,.02,.036,22),s*.064,hy-.082,hz+.09,Math.PI/2,0,-s*.5)}
  }
  const out={};for(const m in L)out[m]=mergeGeometries(L[m]);return out;
}
const PALET=[[['#8a7352','#544c41'],['#6d7050','#5f5140'],['#8f5a40','#4a453e']],[['#5f7180','#424d57'],['#52656d','#4c5862'],['#6f7f8b','#3e4852']]];
function dress(geo,joints,team,variant,arms){
  const g=geo.clone(),p=g.attributes.position,n=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,c=new Float32Array(p.count*3),dom=[],A=new T.Color(PALET[team][variant][0]),Bc=new T.Color(PALET[team][variant][1]),K={glove:new T.Color('#2b2c2e'),boot:new T.Color('#1b1b1c'),bal:new T.Color(team?'#23282c':'#2f2a25')};
  {const mp=new Map(),kk=i=>`${Math.round(p.getX(i)*2e3)},${Math.round(p.getY(i)*2e3)},${Math.round(p.getZ(i)*2e3)}`;for(let i=0;i<p.count;i++){const k=kk(i),a=mp.get(k)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);mp.set(k,a)}for(let i=0;i<p.count;i++){const a=mp.get(kk(i)),l=Math.hypot(...a)||1;n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}}
  for(let i=0;i<p.count;i++){let b=0,w=-1;for(let k=0;k<4;k++){const q=sw.getComponent(i,k);if(q>w){w=q;b=si.getComponent(i,k)}}const nm=joints[b];dom.push(nm);const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let col,puff=0;
    if(/^(hand|index|middle|ring|pinky|thumb)/.test(nm)){col=K.glove;puff=.0025}else if(/^(foot|ball)/.test(nm))col=K.boot;else if(/^(Head|neck)/.test(nm))col=K.bal;else if(/^(thigh|calf|pelvis|root)/.test(nm)){col=Bc;puff=.011}else{col=A;puff=/upperarm|clavicle/.test(nm)?.006:.011}
    if(puff>.01){const f=Math.sin(x*61+y*37)*Math.sin(y*53-z*41)+.6*Math.sin(x*113-y*97+z*71);puff+=f*.0042;const e=/calf/.test(nm)?Math.max(0,1-Math.abs(y-.22)/.12)*.008:0;puff+=e}
    if(nm==='Head'){const h=REST.Head,k=.84;p.setXYZ(i,h.x+(x-h.x)*k,h.y+.075+(y-h.y-.075)*k,h.z+.02+(z-h.z-.02)*k)}else p.setXYZ(i,x+n.getX(i)*puff,y+n.getY(i)*puff,z+n.getZ(i)*puff);const s=.88+.12*Math.sin(x*23+y*17+z*29);c[i*3]=col.r*s;c[i*3+1]=col.g*s;c[i*3+2]=col.b*s}
  g.setAttribute('color',new T.BufferAttribute(c,3));if(arms){const ix=g.index.array,o=[];for(let i=0;i<ix.length;i+=3)if([0,1,2].every(k=>ARM.test(dom[ix[i+k]])))o.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(o)}g.computeVertexNormals();boxUV(g,.24);return g;
}
const kits={};let clothM;
function kit(team,variant,arms){const k=team+'-'+variant+(arms?'a':'');if(kits[k])return kits[k];const ms=[];GLTF.scene.traverse(o=>{if(o.isSkinnedMesh)ms.push(o)});clothM??=pbr('fabric','#ffffff',{metalness:0,roughness:1,vertexColors:true});const ge=gear(team,variant);
  if(arms){for(const m in ge){const g=ge[m],si=g.attributes.skinIndex,keep=[];for(let i=0;i<si.count;i++)if(ARM.test(BONES[si.getX(i)]))keep.push(i);if(!keep.length){delete ge[m];continue}const o=new T.BufferGeometry();for(const a in g.attributes){const s=g.attributes[a],z=s.itemSize,arr=new s.array.constructor(keep.length*z);keep.forEach((v,i)=>{for(let q=0;q<z;q++)arr[i*z+q]=s.array[v*z+q]});o.setAttribute(a,new T.BufferAttribute(arr,z))}ge[m]=o}}
  return kits[k]={body:ms.map(o=>dress(o.geometry,o.skeleton.bones.map(b=>b.name),team,variant,arms)),gear:ge}}
const wp=(o,v)=>v.setFromMatrixPosition(o.matrixWorld),_q=Q(),_p=V(),_s=V();const wq=(o,q)=>{o.matrixWorld.decompose(_p,q,_s);return q};
function setWQ(b,q){wq(b.parent,_q).invert();b.quaternion.copy(_q.multiply(q));b.updateMatrixWorld(true)}
const a1=V(),b1=V(),c1=V(),d1=V(),e1=V(),f1=V(),q1=Q(),q2=Q();
function ik(u,l,h,target,quat,pole,far){
  if(far){u.position.copy(u.userData.p0??=u.position.clone());u.updateMatrixWorld(true)}
  wp(u,a1);wp(l,b1);wp(h,c1);const la=a1.distanceTo(b1),lb=b1.distanceTo(c1);d1.copy(target).sub(a1);if(far&&d1.length()>la+lb-.02){a1.addScaledVector(d1.clone().normalize(),d1.length()-la-lb+.02);u.position.copy(u.parent.worldToLocal(a1.clone()));u.updateMatrixWorld(true);d1.copy(target).sub(a1);wp(l,b1);wp(h,c1)}const d=Math.min(Math.max(d1.length(),Math.abs(la-lb)+.01),la+lb-.003);d1.normalize();
  const ca=Math.max(-1,Math.min(1,(la*la+d*d-lb*lb)/(2*la*d))),sa=Math.sqrt(1-ca*ca);e1.copy(pole).addScaledVector(d1,-pole.dot(d1)).normalize();e1.multiplyScalar(la*sa).addScaledVector(d1,la*ca);
  q1.setFromUnitVectors(f1.copy(b1).sub(a1).normalize(),e1.clone().normalize());setWQ(u,q1.multiply(wq(u,q2)));const T2=a1.clone().addScaledVector(d1,d);wp(l,b1);wp(h,c1);q1.setFromUnitVectors(f1.copy(c1).sub(b1).normalize(),T2.sub(b1).normalize());setWQ(l,q1.multiply(wq(l,q2)));if(quat)setWQ(h,quat);
}
const SLV={},LH={};
// кисти агента издалека: лёгкая сетка скелета, цвет по надетым перчаткам
function lowHands(){if(LH.g)return LH.g;const ms=[];GLTF.scene.traverse(o=>{if(o.isSkinnedMesh)ms.push(o)});const L=ms.map(o=>{const g=dress(o.geometry,o.skeleton.bones.map(b=>b.name),1,0,false),ix=g.index.array,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,hand=i=>{let b=0,w=-1;for(let k=0;k<4;k++){const q=sw.getComponent(i,k);if(q>w){w=q;b=si.getComponent(i,k)}}return/^(hand|index|middle|ring|pinky|thumb)/.test(BONES[b])},out=[];for(let i=0;i<ix.length;i+=3)if(hand(ix[i])||hand(ix[i+1])||hand(ix[i+2]))out.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(out);g.deleteAttribute('color');return g}).filter(g=>g.index.count);return LH.g=L.length>1?mergeGeometries(L):L[0]}
const handM=k=>LH['m'+k]??=pbr('fabric',new T.Color(STYLE[k].base).multiplyScalar(1.15),{metalness:0,roughness:.9});
class Rig{
  // variant — номер стандартной формы или имя агента (модель агента должна быть загружена)
  constructor(team,variant,arms,glove='field',fine){
    const ag=AG.isAgent(variant)&&AG.ready(variant)?variant:null;if(!ag)variant=AG.isAgent(variant)?0:variant%3||0;this.agent=ag;
    this.team=team;this.o=new T.Group();this.m=cloneRig(GLTF.scene);this.m.rotation.y=Math.PI;this.m.scale.setScalar(.985);this.o.add(this.m);this.b={};this.m.traverse(x=>{if(x.isBone)this.b[x.name]=x});
    const sk=[];this.m.traverse(x=>{if(x.isSkinnedMesh)sk.push(x)});const add=(g,m,sh)=>{const q=new T.SkinnedMesh(g,m);q.frustumCulled=false;q.receiveShadow=true;q.castShadow=!!sh;sk[0].parent.add(q);q.bind(sk[0].skeleton,sk[0].bindMatrix);return q};this.gun=new T.Group();this.o.add(this.gun);this.id=null;this.w=null;
    if(arms){this.fp=true;sk.forEach(q=>q.visible=false);const cl=ag?null:SLV[team+'-'+variant]??=pbr('fabric',new T.Color(PALET[team][variant][0]).multiplyScalar(1.05),{metalness:0,vertexColors:true,side:T.DoubleSide});for(const d of[-1,1]){for(const[g,m]of handParts(d,BONES,glove))add(g,m);if(cl)add(sleeveGeo(d,BONES),cl)}if(ag)for(const q of AG.parts(ag,team).near)if(q.fg)add(q.fg,q.m);return}
    if(ag){sk.forEach(q=>q.visible=false);const k=AG.parts(ag,team);this.near=k.near.map(q=>add(q.g,q.m));this.cast=add(k.far,AG.castMat(),true);this.cast.receiveShadow=true;
      if(fine)for(const d of[-1,1])for(const[g,m]of handParts(d,BONES,glove))add(g,m,true);else add(lowHands(),handM(glove),true);return}
    const k=kit(team,variant,arms);sk.forEach((s,i)=>{s.geometry=k.body[i];s.material=clothM;s.castShadow=!arms;s.receiveShadow=true;s.frustumCulled=false});
    for(const m in k.gear)add(k.gear[m],/^cloth/.test(m)?(MAT[m+team+variant]??=pbr('fabric',new T.Color(PALET[team][variant][+m[5]]).multiplyScalar(.92),{metalness:0})):MAT[m],!arms);
  }
  // вдали вместо подробных деталей рисуется одна упрощённая сетка
  lod(far){if(!this.cast||this.far===far)return;this.far=far;for(const m of this.near)m.visible=!far;this.cast.material=far?AG.farMat():AG.castMat()}
  arm(id,fin){if(this.id===id&&this.fin===fin)return;this.gun.clear();this.id=id;this.fin=fin;this.w=weapon(id,fin);this.gun.add(this.w)}
  // кисти по точкам хвата. o.L={a,b,k,d}: левая рука между опорами a и b (l цевьё, mg магазин, sl затвор, sh окно зарядки, free),
  // d — сдвиг [вперёд, вверх, вбок] в осях оружия; o.B, o.F — доли «на затворе» и «свободна»; lo/ro — раскрытые пальцы
  grab(o={}){
    const h=HOLD[this.id]||HOLD.chizh,G=this.gun;G.updateMatrixWorld(true);const gq=wq(G,Q()),b=this.b,right=V(1,0,0).applyQuaternion(gq),g=grips(this.id,h,MB[this.id]),down=V(0,-1,0);
    if(g.r){const p=g.r.w.clone();if(o.lift)p.add(o.lift);ik(b.upperarm_r,b.lowerarm_r,b.hand_r,p.applyMatrix4(G.matrixWorld),gq.clone().multiply(g.r.q),right.clone().multiplyScalar(.55).add(down),this.fp);fingers(b,-1,relax(g.r.pose,o.ro||0,h.rev?'i':null))}
    const oq=wq(this.o,Q()),at=(k,d)=>{const s=g[k];if(k==='free'||!s)return{p:(o.left||V(-.23,-.40,-.24)).clone(),q:oq.clone().multiply(freeQuat()),f:FREE};const p=s.w.clone();if(d){p.z-=d[0];p.y+=d[1];p.x+=d[2]||0}return{p:p.applyMatrix4(G.matrixWorld),q:gq.clone().multiply(s.q),f:s.pose}},mixT=(a,b,k)=>k<=0?a:k>=1?b:{p:a.p.lerp(b.p,k),q:a.q.slerp(b.q,k),f:mixPose(a.f,b.f,k)};
    let t;const L=o.L;if(L)t=mixT(at(L.a,L.d),at(L.b,L.d),L.k);else t=at(g.l?'l':'free',o.off);if(o.B)t=mixT(t,at('sl',o.bd),o.B);if(o.F)t=mixT(t,at('free'),o.F);
    ik(b.upperarm_l,b.lowerarm_l,b.hand_l,t.p,t.q,right.clone().multiplyScalar(-.5).add(down),this.fp);fingers(b,1,relax(t.f,o.lo||0));
  }
}
const FLIP=Q().setFromAxisAngle(V(0,1,0),Math.PI);
// перезарядка: рука берёт магазин, уносит его вниз, приносит новый, досылает затвор. k — доля времени
export const SHELLS=['molot','duplet','lis','igla','kulak'];
export function reloadPose(w,k){
  const h=w.userData.h,u=w.userData,mag=u.mag,shell=SHELLS.includes(u.id),bump=(c,s)=>Math.exp(-Math.pow((k-c)/s,2));let L,dip=sm(0,.12,k)*(1-sm(.86,1,k)),jolt=0,tilt=0,rack=0;
  if(mag){
    const pist=h.k==='pistol',out=sm(.16,.33,k),inn=sm(.44,.60,k),m=out-inn,y=-.36*m,fw=(pist?-.05:.10)*m;mag.position.set(fw,y,0);mag.rotation.z=(pist?-.1:-.5)*m;mag.visible=!(k>.37&&k<.41);
    jolt=bump(.17,.02)*.7+bump(.615,.022);tilt=sm(.05,.16,k)*(1-sm(.62,.74,k));rack=pist?sm(.02,.06,k)*(1-sm(.80,.825,k)):sm(.76,.81,k)*(1-sm(.825,.85,k));if(pist)jolt+=bump(.82,.018)*.6;if(u.slide)u.slide.position.x=-.034*rack;
    if(k<.64)L={a:'l',b:'mg',k:sm(.03,.15,k),d:[fw*sm(.14,.17,k),y+.018*bump(.615,.02),0]};else if(pist)L={a:'mg',b:'l',k:sm(.64,.78,k),d:null};else if(k<.86)L={a:'mg',b:'sl',k:sm(.64,.74,k),d:[-.045*rack,0,0]};else L={a:'sl',b:'l',k:sm(.86,.97,k),d:null};
  }else if(shell){
    const n=u.id==='duplet'?2:3,c=Math.min(n-.001,Math.max(0,(k-.12)/.72*n)),f=c%1,run=k>.12&&k<.84,open=sm(.02,.1,k)*(1-sm(.87,.95,k)),dn=run?Math.sin(f*Math.PI):0;tilt=open;
    if(k<.84)L={a:'l',b:'sh',k:sm(.02,.12,k),d:[-.05*dn,-.17*dn,-.05*dn]};else L={a:'sh',b:'l',k:sm(.84,.95,k),d:null};jolt=run?Math.pow(Math.max(0,Math.cos(f*6.283)),14)*.6:0;if(u.cyl)u.cyl.rotation.x=c*2.1;if(u.bolt)u.bolt.position.x=-.07*open;u.shell=run&&f>.45?1:0;
  }else{const t=sm(.05,.2,k)*(1-sm(.75,.9,k));L={a:'l',b:'sh',k:t,d:[-.02*t,-.14*t-.1*Math.sin(k*12)*t,0]};jolt=bump(.6,.03);tilt=t*.5}
  return{L,dip,jolt,tilt};
}
export function shotParts(w,since){ // затвор, цевьё, барабан после выстрела
  const u=w.userData,b=sm(0,.018,since)*(1-sm(.03,.085,since));if(u.slide)u.slide.position.x=-.032*b;if(u.hammer)u.hammer.rotation.z=.5*b;if(u.cyl&&since<.2)u.cyl.rotation.x=(u.cr||0)+sm(.03,.15,since)*1.047;
  let o=0;if(u.pump){o=sm(.18,.32,since)*(1-sm(.38,.54,since));u.pump.position.x=-.085*o}if(u.bolt){const q=sm(.25,.5,since)*(1-sm(.75,1.0,since));u.bolt.position.x=-.08*q;u.bolt.rotation.x=-1*sm(.2,.3,since)*(1-sm(1,1.12,since))}return o;
}
export class Soldier{
  constructor(team,variant=0,glove='field',fine=false){
    const r=this.r=new Rig(team,variant,false,glove,fine);this.o=r.o;this.o.userData.team=team;const m=this.mx=new T.AnimationMixer(r.m);this.a={};for(const n in CL){const a=this.a[n]=m.clipAction(CL[n]);a.play();a.setEffectiveWeight(0)}this.a.aim.setEffectiveWeight(1);
    this.a.death.setLoop(T.LoopOnce);this.a.death.clampWhenFinished=true;this.a.death.stop();for(const n of['hitHead','hitChest']){this.a[n].setLoop(T.LoopOnce);this.a[n].stop()}this.w={idle:1};this.cr=0;this.yaw=0;this.head=V();this.shot=9;this.rel=-1;this.ins=-1;this.dead=false;
  }
  inspect(){this.ins=0}
  hit(head){if(this.dead)return;this.flinch=1;this.fh=head}
  die(){if(this.dead)return;this.dead=true;this.r.gun.visible=false;for(const n in this.a)if(n!=='death')this.a[n].setEffectiveWeight(0);const d=this.a.death;d.reset();d.setEffectiveWeight(1);d.timeScale=1.5;d.play()}
  revive(){if(!this.dead)return;this.dead=false;this.r.gun.visible=true;this.a.death.stop();this.a.aim.setEffectiveWeight(1)}
  update(dt,s){
    const r=this.r,b=r.b,A=this.a;this.o.position.set(s.x,s.y,s.z);if(this.dead){this.mx.update(dt);r.m.position.y=lerp(r.m.position.y,-.02,Math.min(1,dt*6));return}
    this.o.rotation.set(0,s.yaw,0);const c=Math.cos(s.yaw),n=Math.sin(s.yaw),fw=-(s.vx*n+s.vz*c),sd=s.vx*c-s.vz*n,sp=Math.hypot(fw,sd);let th=sp>.3?Math.atan2(-sd,fw):0,dir=1;if(Math.abs(th)>1.85){th-=Math.sign(th)*Math.PI;dir=-1}this.yaw+=(Math.max(-1.25,Math.min(1.25,th))-this.yaw)*Math.min(1,dt*10);
    const W={idle:0,walk:0,jog:0,cidle:0,cfwd:0,jump:0,kneel:0};if(s.act)W.kneel=1;else if(!s.ground)W.jump=1;else if(s.crouch){W.cfwd=sm(.2,1.2,sp);W.cidle=1-W.cfwd}else{W.jog=sm(1.9,4.2,sp);W.walk=sm(.2,1.1,sp)*(1-W.jog);W.idle=1-W.walk-W.jog}
    for(const k in W){this.w[k]=(this.w[k]||0)+(W[k]-(this.w[k]||0))*Math.min(1,dt*11);A[k].setEffectiveWeight(this.w[k])}A.walk.timeScale=dir*Math.max(.5,sp/1.45);A.jog.timeScale=dir*Math.max(.6,sp/4.6);A.cfwd.timeScale=dir*Math.max(.5,sp/.95);
    const hw=s.w==='blade'&&s.knife?s.knife:s.w;if(hw!==r.id)r.arm(hw);r.m.position.set(0,0,0);r.m.rotation.y=Math.PI+this.yaw;this.mx.update(dt);this.o.updateMatrixWorld(true);
    const oq=wq(this.o,Q()).multiply(FLIP),fl=wp(b.foot_l,V()),fr=wp(b.foot_r,V()),ql=wq(b.foot_l,Q()),qr=wq(b.foot_r,Q());this.cr+=((s.crouch||s.act?1:0)-this.cr)*Math.min(1,dt*11);
    this.flinch=(this.flinch||0)*Math.exp(-dt*9);const calm=(s.rest||0)*(1-this.cr*.5)*(s.reload?0:1),look=s.rest?(s.look||0):0,pit=s.act?-.5:s.pitch*(1-calm)+look*calm,lean=.06+this.cr*.16+sm(2,5,sp)*.1*dir;setWQ(b.spine_01,oq.clone().multiply(Q().setFromAxisAngle(V(0,1,0),(s.turn||0)*.35)).multiply(Q().setFromAxisAngle(V(1,0,0),-pit*.42+lean-this.flinch*(this.fh?.1:.28))).multiply(REF.spine));setWQ(b.neck_01,oq.clone().multiply(Q().setFromAxisAngle(V(0,1,0),s.turn||0)).multiply(Q().setFromAxisAngle(V(1,0,0),-pit*.8-this.flinch*(this.fh?.6:.1))).multiply(REF.neck));
    // голова совпадает с зоной попадания сервера: корпус подтягивается, ступни остаются на месте
    const hd=wp(b.Head,V()),want=s.y+lerp(1.5,1.035,this.cr),dy=want-hd.y,ox=s.x-hd.x-Math.sin(s.yaw)*.02,oz=s.z-hd.z-Math.cos(s.yaw)*.02,k=s.ground?1:.4;r.m.position.y+=dy*k;const lp=this.o.worldToLocal(V(s.x+ox,s.y,s.z+oz));r.m.position.x+=lp.x*.8;r.m.position.z+=lp.z*.8;this.o.updateMatrixWorld(true);
    if(s.ground){const fdir=V(0,0,1).applyQuaternion(oq).applyAxisAngle(V(0,1,0),this.yaw).add(V(0,.15,0)),sx=ox*.35,sz=oz*.35;fl.x+=sx;fr.x+=sx;fl.z+=sz;fr.z+=sz;ik(b.thigh_l,b.calf_l,b.foot_l,fl,ql,fdir);ik(b.thigh_r,b.calf_r,b.foot_r,fr,qr,fdir)}
    // оружие у плеча
    const h=HOLD[hw]||HOLD.chizh,P=wp(b.spine_03,V()),pq=Q().setFromAxisAngle(V(0,1,0),s.yaw).multiply(Q().setFromAxisAngle(V(1,0,0),s.act?-.9:s.pitch));this.shot+=dt;const kick=Math.exp(-this.shot*16)*.05,O=h.k==='long'?V(.105,.13,-.235+kick):h.k==='pistol'?V(.05,.17,-.43+kick):h.k==='bomb'?V(0,-.12,-.3):V(.17,.08,-.36);
    // спокойная стойка: оружие опущено наискось перед грудью
    if(calm>0){O.lerp(h.k==='long'?V(.10,-.085,-.245):h.k==='pistol'?V(.075,-.19,-.30):V(.21,-.10,-.26),calm);pq.setFromAxisAngle(V(0,1,0),s.yaw+calm*(h.k==='long'?.62:.35)).multiply(Q().setFromAxisAngle(V(1,0,0),s.pitch*(1-calm)-calm*(h.k==='long'?.62:.75))).multiply(Q().setFromAxisAngle(V(0,0,1),calm*.12))}
    // осмотр: оружие ближе к лицу, поворот одной стороной и другой
    let it=0;if(this.ins>=0){this.ins+=dt;const t=this.ins,e=sm(0,.45,t)*(1-sm(2.9,3.4,t)),a=sm(.15,.7,t)*(1-sm(1.35,1.9,t)),c=sm(1.45,2.0,t)*(1-sm(2.75,3.3,t));it=e;O.lerp(V(.085,.035,-.30),e*.75);pq.multiply(Q().setFromEuler(new T.Euler(.30*e+.10*c,.42*a-.30*c,-.85*a+.70*c)));if(t>3.4||s.reload)this.ins=-1}
    const gp=P.clone().add(O.applyQuaternion(pq));let op={};if(this.rel>=0&&s.reload){this.rel+=dt/2.4;const q=reloadPose(r.w,Math.min(1,this.rel));op.L=q.L;pq.multiply(Q().setFromEuler(new T.Euler(.25*q.dip,0,-.35*q.dip)))}else{if(this.rel>=0){reloadPose(r.w,1);if(r.w.userData.mag)r.w.userData.mag.visible=true}this.rel=s.reload?0:-1;const o=shotParts(r.w,this.shot);op.off=[-.085*o,0,0]}
    if(it>.02&&h.k!=='long'&&h.k!=='nade'&&h.k!=='melee'&&!op.L)op.left=null;if(h.k==='nade'||h.k==='melee')op.left=P.clone().add(V(-.16,.02,-.3).applyQuaternion(Q().setFromAxisAngle(V(0,1,0),s.yaw)));
    const iq=wq(this.o,Q()).invert();r.gun.quaternion.copy(iq.multiply(pq));r.gun.position.copy(this.o.worldToLocal(gp));const g=V(0,h.g[1],-h.g[0]).applyQuaternion(r.gun.quaternion);r.gun.position.sub(g);r.grab(op);wp(b.Head,this.head);
  }
  muzzle(v){const h=HOLD[this.r.id]||HOLD.chizh;return v.set(0,h.m[1],-h.m[0]).applyMatrix4(this.r.gun.matrixWorld)}
}
// ---------- портрет агента для карточек
let PT=null;
export function portrait(id,cv,team=0,w='granit',glove){
  if(!AG.ready(id))return false;studio();if(!PT){const s=new T.Scene();for(const[c,i,x,y,z]of[['#ffe6cc',3.4,-2.2,3.0,-3.0],['#ff3a46',4.2,2.6,2.2,2.4],['#7fa6ff',2.4,-3,1.8,2.2]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);s.add(l)}s.environmentIntensity=.45;PT={s,c:new T.PerspectiveCamera(17,1,.05,20)}}
  const o=new Soldier(team,id,gloveFor(id,glove));for(let i=0;i<36;i++)o.update(1/30,{x:0,y:0,z:0,yaw:.42,pitch:0,vx:0,vz:0,ground:true,w,act:0,rest:1,look:-.02,turn:-.30});PT.s.add(o.o);const h=o.head;PT.c.position.set(h.x+.02,h.y+.10,-2.75);PT.c.lookAt(h.x+.035,h.y-.045,h.z);studioDraw(PT.s,PT.c,cv);PT.s.remove(o.o);return true}
export class Arms{ // вид от первого лица: те же руки, что у бойца
  constructor(team,variant=0,glove='field'){const r=this.r=new Rig(team,variant,true,gloveFor(variant,glove));this.o=r.o;r.m.position.set(0,-1.62,.1);this.mx=new T.AnimationMixer(r.m);const a=this.mx.clipAction(CL.aim);a.play();this.mx.update(0);this.o.updateMatrixWorld(true);setWQ(r.b.spine_01,FLIP.clone().multiply(REF.spine))}
  hold(id,fin){this.r.arm(id,fin);this.r.w.traverse(m=>{m.castShadow=false})}
  pose(p,e,op){const g=this.r.gun,h=HOLD[this.r.id];g.rotation.copy(e);g.position.copy(p).sub(V(0,h.g[1],-h.g[0]).applyQuaternion(g.quaternion));this.o.updateMatrixWorld(true);this.r.grab(op)}
}
export async function loadModels(){
  mats();[RAW,GLTF]=await Promise.all([fetch('/assets/guns.json').then(r=>r.json()),new GLTFLoader().loadAsync('/assets/soldier.glb')]);
  const S=GLTF.scene;S.updateMatrixWorld(true);S.traverse(o=>{if(o.isSkinnedMesh)BONES=o.skeleton.bones.map(b=>b.name);if(o.isBone){REST[o.name]=o.getWorldPosition(V());RESTQ[o.name]=wq(o,Q())}});await loadHands(RESTQ,REST);
  const by=n=>GLTF.animations.find(a=>a.name===n),low=(k,n)=>{const c=by(n).clone();c.tracks=c.tracks.filter(t=>LOWER.test(t.name));CL[k]=c},up=(k,n)=>{const c=by(n).clone();c.tracks=c.tracks.filter(t=>!LOWER.test(t.name));CL[k]=c};
  for(const[k,n]of[['idle','Idle_Loop'],['walk','Walk_Loop'],['jog','Jog_Fwd_Loop'],['cidle','Crouch_Idle_Loop'],['cfwd','Crouch_Fwd_Loop'],['jump','Jump_Loop'],['kneel','Fixing_Kneeling']])low(k,n);up('aim','Pistol_Aim_Neutral');up('hitHead','Hit_Head');up('hitChest','Hit_Chest');CL.death=by('Death01');
  const t=cloneRig(S),m=new T.AnimationMixer(t),a=m.clipAction(by('Pistol_Aim_Neutral'));a.play();m.update(0);t.updateMatrixWorld(true);const B=n=>t.getObjectByName(n),q=n=>wq(B(n),Q());REF={rq:q('hand_r'),lq:q('hand_l'),spine:q('spine_01'),neck:q('neck_01'),ro:V(.036,.022,.082),lo:V(-.03,.075,.105)};
}
let ir=null,is=null,ic=null;
function studio(){if(ir)return;ir=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});ir.toneMapping=T.ACESFilmicToneMapping;ir.toneMappingExposure=1.25;is=new T.Scene();is.environment=new T.PMREMGenerator(ir).fromScene(new RoomEnvironment(),.04).texture;const d=new T.DirectionalLight('#fff2dd',3);d.position.set(3,4,2);const e=new T.DirectionalLight('#9cc4ff',1.6);e.position.set(2,1,-4);is.add(d,e);ic=new T.OrthographicCamera(-1,1,1,-1,.01,10)}
function shoot(o,w,h,yaw=0,pit=0){const b=new T.Box3().setFromObject(o),c=b.getCenter(V()),z=b.getSize(V()),k=Math.max(z.y/2,Math.max(z.z,z.x*.6)/2*h/w)*1.1;ic.top=k;ic.bottom=-k;ic.right=k*w/h;ic.left=-ic.right;ic.updateProjectionMatrix();ic.position.set(c.x+3*Math.cos(yaw)*Math.cos(pit),c.y+3*Math.sin(pit),c.z+3*Math.sin(yaw)*Math.cos(pit));ic.lookAt(c);ir.render(is,ic)}
export function icons(ids){studio();ir.setSize(300,120);const out={};for(const id of ids){const w=weapon(id);if(id==='bomb')w.rotation.x=0;is.add(w);shoot(w,300,120,id==='bomb'?.5:0,id==='bomb'?.6:0);out[id]=ir.domElement.toDataURL();is.remove(w)}return out}
// общий рендер витрины: сцена рисуется в переданный холст
export function studioDraw(scene,camera,cv){studio();scene.environment??=is.environment;ir.setSize(cv.width,cv.height,false);camera.aspect=cv.width/cv.height;camera.updateProjectionMatrix();ir.render(scene,camera);const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);g.drawImage(ir.domElement,0,0)}
let pv=null,pid=null;export function preview(id,cv,t,fin='std'){studio();if(pid!==id+fin){if(pv)is.remove(pv);pv=weapon(id,fin);pid=id+fin}is.add(pv);ir.setSize(cv.width,cv.height,false);shoot(pv,cv.width,cv.height,Math.sin(t*.7)*.55,.12);const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);g.drawImage(ir.domElement,0,0);is.remove(pv)}
