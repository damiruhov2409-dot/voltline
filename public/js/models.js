// Бойцы, руки, оружие и предметы в руках. Скелет и движения ног: Quaternius (CC0), модели свои (tools/blender).
import * as T from 'three';import {GLTFLoader} from '/addons/loaders/GLTFLoader.js';import {clone as cloneRig} from '/addons/utils/SkeletonUtils.js';
import {mergeGeometries,toCreasedNormals} from '/addons/utils/BufferGeometryUtils.js';import {RoundedBoxGeometry} from '/addons/geometries/RoundedBoxGeometry.js';import {RoomEnvironment} from '/addons/environments/RoomEnvironment.js';
import {pbr,tex} from './tex.js';import {KNIVES,gloveFor} from '/shared/items.js';import {KNIFE,KM,knifeMats,pack} from './knives.js';import {STYLE,loadHands,addHands,addArms,fingers,solveArm,wristHelpers,handFrom,restOf,KLIM} from './hands.js';import * as AG from './agents.js';export {need as needAgent,ready as agentReady,isAgent} from './agents.js';import {elbow,grips,relax,mixPose,FREE,freeQuat,useField,leftPose,anchor} from './grips.js';import {Field} from './knifefield.js';import {gun as gunMesh,hasGun,gunMat,loadGuns} from './gunmesh.js';import {applyParts,reloadClip,cycleClip} from './gunanim.js';import {sample} from './viewmodel.js';export {viewOf} from './grips.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),lerp=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
let GLTF;const MAT={};
// g — рукоять, l — левая рука, m — дуло, e — окно выброса гильз; [вперёд, вверх] в метрах
export const HOLD={
  // ножи: g — середина рукояти, h — [вперёд, полувысота, полуширина] рукояти, rev — обратный хват
  blade:{g:[-.057,0],k:'melee',m:[.155,0],h:[-.066,.0135,.0108],diag:.32},tesak:{g:[-.060,0],k:'melee',m:[.17,0],h:[-.070,.0150,.0142],diag:.25},ostov:{g:[-.052,0],k:'melee',m:[.10,0],h:[-.052,.0122,.0068],hole:[-.0225,-.0010],c:[-.0010,.0225],diag:.26,i:[1.5,.55,.55]},sharnir:{g:[-.054,.001],k:'melee',m:[.10,0],h:[-.054,.0125,.0088],tt:[-.018,.0060,-.0125],piv:[0,-.001]},klyk:{g:[-.055,0],k:'melee',m:[.12,0],h:[-.063,.014,.01],diag:.34},zhalo:{g:[-.052,0],k:'melee',m:[.14,0],h:[-.064,.0125,.012],diag:.30},
  kochevnik:{g:[-.055,.001],k:'melee',m:[.17,0],h:[-.055,.0145,.0115]},serp:{g:[-.078,.002],k:'melee',m:[.06,-.05],h:[-.078,.0141,.0096],rev:1,hole:[-.1195,-.0147],c:[-.0147,.1195],diag:.50,P:[1,.12,0],i:[1.5,.70,.60],th:[.099,-.0645,.024]},kerambit:{g:[-.078,.002],k:'melee',m:[.06,-.05],h:[-.078,.0158,.0098],rev:1,hole:[-.1185,-.0105],c:[-.0105,.1185],diag:.50,P:[1,.12,0],i:[1.5,.70,.60],th:[.099,-.0632,.024]},mahaon:{g:[-.076,.0035],k:'melee',m:[.11,0],h:[-.080,.0120,.0085],cx:.086,diag:.34,rc:-.0045,piv:[.003,-.008],v:[.014,.015]},
  chizh:{g:[-.012,-.008],k:'pistol',m:[.161,.062],e:[.05,.07]},strizh:{g:[-.012,-.004],k:'pistol',m:[.166,.065],e:[.05,.072]},faza:{g:[-.012,-.004],k:'pistol',m:[.237,.065],e:[.05,.072]},kulak:{g:[-.010,-.004],k:'pistol',m:[.243,.0677]},
  osa:{g:[-.018,-.012],l:[.215,.072],k:'long',m:[.341,.093],e:[.1,.11]},shmel:{g:[-.022,-.015],l:[.226,.004],v:1,k:'long',m:[.318,.07],e:[.1,.09]},strekot:{g:[-.018,-.012],l:[.28,.048],k:'long',m:[.47,.083],e:[.12,.1]},
  molot:{sh:[.108,-.020],g:[.012,-.002],l:[.345,-.018],k:'long',m:[.711,.035],e:[.13,.02]},duplet:{g:[-.018,-.012],l:[.31,.02],k:'long',m:[.493,.06]},
  granit:{g:[.008,.004],l:[.325,.06],k:'long',m:[.622,.094],e:[.12,.11]},linza:{g:[-.008,0],l:[.27,.082],k:'long',m:[.581,.116],e:[.1,.1]},klin:{g:[0,-.004],l:[.306,.05],v:1,k:'long',m:[.408,.122],e:[-.1,.13]},
  lis:{g:[-.03,-.012],l:[.31,-.006],k:'long',m:[.768,.045],e:[.05,.05]},igla:{g:[-.018,-.012],l:[.33,.025],k:'long',m:[.839,.064],e:[.08,.07]},val:{g:[-.108,-.012],l:[.235,0],k:'long',m:[.45,.045],e:[0,.034]},
  he:{g:[0,0],k:'nade',m:[0,0]},flash:{g:[0,0],k:'nade',m:[0,0]},smoke:{g:[0,0],k:'nade',m:[0,0]},fire:{g:[0,0],k:'nade',m:[0,0],r:.0325,u:.028},bomb:{g:[0,.02],k:'bomb',m:[0,0]},
};
function mats(){
  knifeMats();
  const g=(c,mt=.85,r=1)=>pbr('gun',c,{metalness:mt,roughness:r}),w=c=>pbr('stockwood',c,{metalness:0,roughness:.9}),f=(c,r=1)=>pbr('fabric',c,{metalness:0,roughness:r}),s=(c,r=.5,m=0,e={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...e});
  Object.assign(MAT,{Black:g('#33353a',.35,1.1),Black2:g('#27292d',.35,1.1),DarkMetal:g('#54585e'),Metal:g('#83878d'),LightMetal:g('#b9bcc0',.95,.85),LightMetal2:g('#d4d6d8',.95,.7),Grey:g('#6d7177'),Main:g('#41464c',.4,1.1),MainDark:g('#2f3338',.35,1.15),MainLight:g('#596068',.6),Wood:w('#8c5c3b'),DarkWood:w('#67432c'),Green:g('#6c7655',.05,1.35),Glass:s('#1b2c3d',.05,.9),
    K_purple:g('#565f4a',.2,1.25),K_metal:g('#80858b'),K_dark:g('#2c2e32',.3,1.2),K_darkMetal:g('#4a4e54'),K__defaultMat:g('#a7abb0'),
    strap:f('#26282a'),plastic:s('#1d1f22',.55),rubber:s('#17181a',.85),amber:s('#d9822b',.6),teal:s('#2f9c95',.6),steel:g('#8d9196'),
    canG:pbr('gun','#4f5945',{metalness:.35,roughness:1.05}),bottle:s('#5f8a6c',.08,0,{transparent:true,opacity:.26,depthWrite:false,envMapIntensity:.7}),fuel:s('#8a3d08',.25,0,{envMapIntensity:.5}),fireTape:s('#a81c28',.7,0,{side:T.DoubleSide}),rag:f('#b9ab8a'),flame:new T.MeshBasicMaterial({map:flameTex(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}),
    olive:pbr('gun','#59613f',{metalness:.1,roughness:1.2}),grey:pbr('gun','#8c9094',{metalness:.5}),violet:s('#7a4f8f',.6),yellow:s('#d8a531',.6),copper:pbr('gun','#c9793d',{metalness:1,roughness:.7}),cell:s('#ffb14a',.3,0,{emissive:'#ff8a1f',emissiveIntensity:1.4}),case:pbr('gun','#3c4136',{metalness:.15,roughness:1.25}),key:s('#c9c6b8',.6)});
}
function boxUV(g,s=.22){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);u[i*2]=(a>b&&a>c?z:x)/s;u[i*2+1]=(b>a&&b>c?z:y)/s}g.setAttribute('uv',new T.BufferAttribute(u,2));return g}
const cache={};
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
const PARTS=['mag','slide','bolt','pump','cyl','rnd','ldr','hammer','brl','shell','spent','cover','belt','bl','hb','flame'];
// far — модель для чужих рук и предметов на земле
export function weapon(id,fin,far){
  const gn=hasGun(id),key=id+(gn&&far?'~':'');if(!cache[key]){const o=new T.Group(),g=gn?gunMesh(id,'std',far):new T.Group();if(!gn)(KNIFE[id]||PROP[id]||PROP.he)(g);if(KNIFE[id])pack(g);if(gn||KNIFE[id])g.rotation.y=Math.PI/2;g.name='gun';o.add(g);cache[key]=o;const mg=g.getObjectByName('mag');if(mg&&!MB[id])MB[id]=magBox(o,mg)}
  const c=cache[key].clone();if(gn){const m=gunMat(id,fin);c.traverse(q=>{if(q.isMesh)q.material=m})}else paint(c,fin);c.userData={h:HOLD[id],id};if(id==='bomb'){const s=c.getObjectByName('screen');const cv=document.createElement('canvas');cv.width=256;cv.height=96;s.material=s.material.clone();s.material.map=new T.CanvasTexture(cv);s.material.map.colorSpace=T.SRGBColorSpace;const l=c.getObjectByName('led');l.material=l.material.clone();screen(c,'----',false)}
  c.traverse(m=>{if(PARTS.includes(m.name)){c.userData[m.name]=m;m.userData={...m.userData,o:m.position.clone()}}});applyParts(c.userData);return c;
}
// ---------- бойцы
const LOWER=/^(root|pelvis|thigh|calf|foot|ball)/;let CL={},REF={},BONES,REST={},RESTQ={},RESTM={};
// кисти издалека берутся из лёгкой сетки скелета: слегка раздуты, чтобы читались как перчатки
function handGeo(geo,joints){const g=geo.clone(),p=g.attributes.position,n=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,ix=g.index.array,out=[],hand=i=>{let b=0,w=-1;for(let k=0;k<4;k++){const q=sw.getComponent(i,k);if(q>w){w=q;b=si.getComponent(i,k)}}return/^(hand|index|middle|ring|pinky|thumb)/.test(joints[b])};
  for(let i=0;i<ix.length;i+=3)if(hand(ix[i])||hand(ix[i+1])||hand(ix[i+2]))out.push(ix[i],ix[i+1],ix[i+2]);for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*.0035,p.getY(i)+n.getY(i)*.0035,p.getZ(i)+n.getZ(i)*.0035);g.setIndex(out);g.computeVertexNormals();boxUV(g,.2);return g}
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
function lowHands(){if(LH.g)return LH.g;const ms=[];GLTF.scene.traverse(o=>{if(o.isSkinnedMesh)ms.push(o)});const L=ms.map(o=>handGeo(o.geometry,o.skeleton.bones.map(b=>b.name))).filter(g=>g.index.count);return LH.g=L.length>1?mergeGeometries(L):L[0]}
const handM=k=>LH['m'+k]??=pbr('fabric',new T.Color(STYLE[k].base).multiplyScalar(1.15),{metalness:0,roughness:.9});
// локти и плечи от первого лица, в осях камеры
const EL={melee:{r:V(.27,-.42,-.03),l:V(-.25,-.44,-.12)},pistol:{r:V(.22,-.26,-.04),l:V(-.19,-.30,-.08)},long:{r:V(.27,-.31,-.01),l:V(-.16,-.40,-.30)}},SHO={r:V(.21,-.27,.20),l:V(-.21,-.27,.16)};
// у стволов, где предплечье мешало бы прикладу или магазину, локоть отведён (gripfit.js)
export function elbowOf(id,side){const k=side>0?'l':'r',e=elbow(id,k);return e?V(...e):(EL[HOLD[id]?.k]||EL.melee)[k]}
class Rig{
  // variant — номер стандартной формы или имя агента (модель агента должна быть загружена)
  constructor(team,variant,arms,glove='field',fine){
    let ag=AG.isAgent(variant)&&AG.ready(variant)?variant:null,st;if(!ag){st=AG.isAgent(variant)?0:variant%3||0;ag=AG.STOCK[team][st]}this.agent=ag;
    this.team=team;this.farGun=!arms&&!fine;this.o=new T.Group();this.m=cloneRig(GLTF.scene);this.m.rotation.y=Math.PI;this.m.scale.setScalar(.985);this.o.add(this.m);this.b={};this.m.traverse(x=>{if(x.isBone)this.b[x.name]=x});
    const sk=[];this.m.traverse(x=>{if(x.isSkinnedMesh)sk.push(x)});const add=(g,m,sh)=>{const q=new T.SkinnedMesh(g,m);q.frustumCulled=false;q.receiveShadow=true;q.castShadow=!!sh;sk[0].parent.add(q);q.bind(sk[0].skeleton,sk[0].bindMatrix);return q};this.gun=new T.Group();this.o.add(this.gun);this.id=null;this.w=null;
    if(arms){this.fp=true;sk.forEach(q=>q.visible=false);const root=sk[0].parent,bm=sk[0].bindMatrix,pal=AG.palette(ag,team,st);this.hands=addHands(this.b,root,bm,glove,true,true);addArms(this.b,root,bm,{skin:pal.skin,c:pal.cloth},true);return}
    sk.forEach(q=>q.visible=false);const k=AG.parts(ag,team,st);this.mat=k.m;this.near=[add(k.near,k.m)];this.mid=add(k.mid,k.m);this.mid.visible=false;this.cast=add(k.far,AG.castMat(),true);this.cast.receiveShadow=true;
      if(fine)this.hands=addHands(this.b,sk[0].parent,sk[0].bindMatrix,glove,true);else add(lowHands(),handM(glove),true);
  }
  // подробность по расстоянию: 0 — вблизи, 1 — средняя, 2 — вдали рисуется та же упрощённая сетка, что даёт тень
  lod(l){if(!this.cast||this.far===l)return;this.far=l;this.near[0].visible=l===0;this.mid.visible=l===1;this.cast.material=l===2?this.mat:AG.castMat()}
  arm(id,fin){if(this.id===id&&this.fin===fin)return;this.gun.clear();this.id=id;this.fin=fin;this.w=weapon(id,fin,this.farGun);this.gun.add(this.w)}
  // от первого лица предплечье подстраивается под кисть (плечо за кадром), у бойца целиком — обычная цепочка из двух костей
  arm3(side,p,q,pole,E,L){const b=this.b,S=side>0?'_l':'_r';if(this.fp)solveArm(b,side,p,q,E||elbowOf(this.id,side),side>0?SHO.l:SHO.r,L);else{ik(b['upperarm'+S],b['lowerarm'+S],b['hand'+S],p,q,pole);wristHelpers(b,side)}}
  // кисти по точкам хвата. o.L={a,b,k,d}: левая рука между опорами a и b (l цевьё, mg магазин, sl затвор, sh окно зарядки, free),
  // d — сдвиг [вперёд, вверх, вбок] в осях оружия; o.B, o.F — доли «на затворе» и «свободна»; lo/ro — раскрытые пальцы
  grab(o={}){
    const h=HOLD[this.id]||HOLD.chizh,G=this.gun;G.updateMatrixWorld(true);const gq=wq(G,Q()),b=this.b,right=V(1,0,0).applyQuaternion(gq),g=grips(this.id,h,MB[this.id]),down=V(0,-1,0);
    const U=this.w?.userData||{},at=(k,d)=>{const s=g[k];if(k==='free'||!s)return{p:(o.left||V(-.23,-.40,-.24)).clone(),q:oq.clone().multiply(freeQuat()),f:FREE};const p=s.w.clone();if(d){p.z-=d[0];p.y+=d[1];p.x+=d[2]||0}const t={p:p.applyMatrix4(G.matrixWorld),q:gq.clone().multiply(s.q),f:s.pose},n=FOLLOW[k];for(const m of n||[])if(U[m]?.userData.o){follow(U[m],t,m==='bolt'?.45:m==='cover'?.3:m==='brl'&&k==='l'?.6:m==='shell'&&this.id==='duplet'?.2:m==='cyl'||m==='rnd'?0:1);break}return t},mixT=(a,b,k)=>k<=0?a:k>=1?b:{p:a.p.lerp(b.p,k),q:a.q.slerp(b.q,k),f:mixPose(a.f,b.f,k)},oq=wq(this.o,Q());
    // правая рука: рукоять или шарик затвора
    if(g.r){let t;const R=o.R;if(R&&g.bt){t=mixT(at(R.a,R.d),at(R.b,R.d),R.k);if(R.w<1)t=mixT(at('r'),t,R.w)}else{t=at('r');if(o.lift){t.p=g.r.w.clone().add(o.lift).applyMatrix4(G.matrixWorld)}}
      this.arm3(-1,t.p,t.q,right.clone().multiplyScalar(.55).add(down),o.er,o.lim);fingers(b,-1,o.pose||relax(t.f,o.ro||0,h.rev?'i':null,o.fo))}
    if(o.LH){const l=o.LH;this.arm3(1,l.p,l.q,right.clone().multiplyScalar(-.5).add(down),l.E,o.lim);fingers(b,1,l.f);return}
    let t;const L=o.L,base=g.l?'l':'free';if(L){t=mixT(at(L.a,L.d),at(L.b,L.d),L.k);if(L.w<1)t=mixT(at(base),t,L.w)}else t=at(base);if(o.B)t=mixT(t,at('sl'),o.B);if(o.F)t=mixT(t,at('free'),o.F);
    this.arm3(1,t.p,t.q,right.clone().multiplyScalar(-.5).add(down),o.el);fingers(b,1,relax(t.f,o.lo||0));
  }
}
// за какой подвижной деталью идёт рука на каждой опоре
const FOLLOW={l:['pump','brl'],mg:['mag'],sl:['slide'],sh:['shell'],bt:['bolt'],ld:['rnd'],cy:['cyl'],er:['cyl'],cv:['cover']},fA=new T.Matrix4(),fB=new T.Matrix4(),fq=Q(),fI=Q();
function follow(g,t,kr){g.updateWorldMatrix(true,false);const o=g.userData.o;fA.makeTranslation(o.x,o.y,o.z).premultiply(g.parent.matrixWorld);fB.copy(g.matrixWorld).multiply(fA.clone().invert());if(kr===1){t.p.applyMatrix4(fB);t.q.premultiply(fq.setFromRotationMatrix(fB));return}const c=V(o.x,o.y,o.z).applyMatrix4(g.parent.matrixWorld),n=wp(g,V());if(kr){t.p.applyMatrix4(fB);t.q.premultiply(fI.identity().slerp(fq.setFromRotationMatrix(fB),kr))}else t.p.add(n.sub(c))}
const FLIP=Q().setFromAxisAngle(V(0,1,0),Math.PI);
// перезарядка в момент t секунд от начала (длительность клипа равна длительности из правил); empty — патронник пуст
export const reloadAt=(id,t,empty)=>{const c=reloadClip(id,empty);return c?sample(c,Math.min(c.d,t)):null};
export {reloadClip,cycleClip};export {clip,GDRAW,GINSP} from './gunanim.js';
// после выстрела: откат кожуха, курок, барабан; у помпового и продольных затворов — своя дорожка. empty — затвор остаётся сзади
const LOCK=new Set(['chizh','strizh','faza']);
export function shotState(w,since,empty){
  const u=w.userData,c=cycleClip(u.id);if(c)return since<c.d?sample(c,since):null;
  const b=sm(0,.018,since)*(1-sm(.03,.085,since)),o={rk:empty&&LOCK.has(u.id)&&since<9e8?Math.max(b,sm(0,.02,since)):b};if(u.hammer)o.hm=b;if(u.cyl){o.cs=-1.047*(1-sm(.03,.15,since));o.hm=u.id==='kulak'?1-sm(0,.02,since)+0:b}return o;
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
    const hw=s.w==='blade'&&s.knife?s.knife:s.w;if(hw!==r.id||s.paint!==r.fin)r.arm(hw,s.paint);r.m.position.set(0,0,0);r.m.rotation.y=Math.PI+this.yaw;this.mx.update(dt);this.o.updateMatrixWorld(true);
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
    const gp=P.clone().add(O.applyQuaternion(pq));let op={};if(!s.reload)this.rel=-1;else if(this.rel<0)this.rel=0;{let q=null;if(this.rel>=0){this.rel+=dt;q=reloadAt(r.id,this.rel,true)}else if(r.w.userData.h)q=shotState(r.w,this.shot);if(q){applyParts(r.w.userData,q);op.L=q.L;op.R=q.R;gp.add(V((q.px||0)*.7,(q.py||0)*.45,(q.pz||0)*.6).applyQuaternion(pq));pq.multiply(Q().setFromEuler(new T.Euler((q.rx||0)*.7,(q.ry||0)*.7,(q.rz||0)*.7,'YXZ')))}else applyParts(r.w.userData)}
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
const FLD={};export const fieldFor=id=>FLD[id]??=new Field(weapon(id,'std'));useField(id=>KNIFE[id]?fieldFor(id):null);
export const gripOf=id=>grips(id,HOLD[id],null).r;
const P00=[0,0],CX={},kN=V(),kI=Q(),kA={},kW=V(),kE=V(),kX=V(),kU=V(),gQ=Q(),tP=V(),tQ=Q(),lP=V(),lQ=Q(),lE=V(),lR={p:lP,q:lQ,f:null,E:lE};
export function knifeAxes(id,s,out={}){const h=HOLD[id],r=gripOf(id);kN.copy(s.w).sub(s.e).normalize();out.g=h.g;out.rc=h.rc;out.piv=h.piv||P00;out.c=h.c||(CX[id]??=[h.g[1],-h.g[0]-.02]);out.v=h.v;out.F=r.F;out.P=r.P;out.q=handFrom(-1,kN,s.fr,s.wf,s.wd,out.q).multiply(kI.copy(r.q).invert());return out}
export class Arms{ // вид от первого лица: те же руки, что у бойца
  constructor(team,variant=0,glove='field'){const r=this.r=new Rig(team,variant,true,gloveFor(variant,glove));this.o=r.o;r.m.position.set(0,-1.62,.1);this.mx=new T.AnimationMixer(r.m);const a=this.mx.clipAction(CL.aim);a.play();this.mx.update(0);this.o.updateMatrixWorld(true);setWQ(r.b.spine_01,FLIP.clone().multiply(REF.spine))}
  hold(id,fin){this.r.arm(id,fin)}
  // оси кисти и точки вращения ножа для selfMatrix; s — handState
  knife(s){return knifeAxes(this.r.id,s,kA)}
  // нож и всё, что ведёт рука: кисть ставится от предплечья, предмет сидит в кисти. s: w — запястье, e — локоть, fr — разворот, wf/wd — сгиб и отклонение, q — общий поворот (качание)
  poseHand(s,op){
    const g=this.r.gun,id=this.r.id,r=grips(id,HOLD[id],null).r,N=kN.copy(s.w).sub(s.e).normalize();if(s.q)N.applyQuaternion(s.q);const q=handFrom(-1,N,s.fr,s.wf,s.wd,gQ);
    g.quaternion.copy(q).multiply(kI.copy(r.q).invert());g.position.copy(s.w).sub(kW.copy(r.w).applyQuaternion(g.quaternion));this.o.updateMatrixWorld(true);op.er=kE.copy(s.w).addScaledVector(N,-.4);op.lim=KLIM;if(!op.lh)return this.r.grab(op);const R=this.r,L=this.leftHand(op.lh,s.q);
    // обе руки заданы прямо: общий подбор опор не нужен
    R.arm3(-1,tP.copy(r.w).applyMatrix4(g.matrixWorld),wq(g,tQ).multiply(r.q),null,op.er,KLIM);fingers(R.b,-1,op.pose||relax(r.pose,op.ro||0,HOLD[id].rev?'i':null,op.fo));R.arm3(1,L.p,L.q,null,L.E,KLIM);fingers(R.b,1,L.f)}
  // левая рука у ножа: см. LEFT0 в viewmodel.js
  leftHand(o,sw){
    const f=leftPose(o),E=kX.set(o.Ex,o.Ey,o.Ez),p=kU.set(o.Wx,o.Wy,o.Wz),k=o.Wk,q=lQ,N=kN;let c=null;if(sw){E.applyQuaternion(sw);p.applyQuaternion(sw)}
    if(k>0){const u=this.r.w.userData,g=[this.r.w.getObjectByName('gun')||this.r.w,u.bl||this.r.w.getObjectByName('bl'),this.r.w.getObjectByName('hb')][o.Wq|0];if(g)c=g.localToWorld(V(o.Kx,o.Ky,o.Kz))}
    const a=c&&anchor(f,Math.min(1,o.G0||0)),w=lP.copy(p);for(let i=0;i<(c?3:1);i++){N.copy(w).sub(E).normalize();handFrom(1,N,o.Wr,o.Wf,o.Wd,q);if(!c)break;const d=q.clone().multiply(Q().copy(restOf().q.hand_l).invert()),t=V(a[0],a[1],a[2]).applyQuaternion(d);w.copy(p).lerp(c.clone().sub(t),k)}
    lR.f=f;lE.copy(w).addScaledVector(N,-.4);return lR}
  pose(p,e,op){const g=this.r.gun,h=HOLD[this.r.id];g.rotation.copy(e);g.position.copy(p).sub(V(0,h.g[1],-h.g[0]).applyQuaternion(g.quaternion));this.o.updateMatrixWorld(true);this.r.grab(op)}
}
export async function loadModels(){
  mats();[,GLTF]=await Promise.all([loadGuns(),new GLTFLoader().loadAsync('/assets/soldier.glb'),AG.needStock()]);
  const S=GLTF.scene;S.updateMatrixWorld(true);S.traverse(o=>{if(o.isSkinnedMesh)BONES=o.skeleton.bones.map(b=>b.name);if(o.isBone){REST[o.name]=o.getWorldPosition(V());RESTQ[o.name]=wq(o,Q());RESTM[o.name]=o.matrixWorld.clone()}});await loadHands(RESTQ,REST,RESTM);
  for(const a of GLTF.animations)a.tracks=a.tracks.filter(t=>!/^(index|middle|ring|pinky|thumb).*\.position$/.test(t.name));const by=n=>GLTF.animations.find(a=>a.name===n),low=(k,n)=>{const c=by(n).clone();c.tracks=c.tracks.filter(t=>LOWER.test(t.name));CL[k]=c},up=(k,n)=>{const c=by(n).clone();c.tracks=c.tracks.filter(t=>!LOWER.test(t.name));CL[k]=c};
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
