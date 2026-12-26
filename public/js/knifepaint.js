// Раскраски ножей: рисунок считается по месту на клинке, поэтому подходит к любому ножу и не тянется. Рельеф шлифовки остаётся от заводского металла.
// Режущая кромка всегда голая сталь; цветные вставки рукояти (анодированный металл) перекрашиваются в тон клинка.
import {steel} from './viewmats.js';import * as T from 'three';import {NOISE} from './tex.js';import {KFIN} from '/shared/skins.js';import {KM,cutWin} from './knives.js';
const KEYS=Object.keys(KFIN),ACC=new Set(['KAmber','KRed']),MATS={};
const FRAG=NOISE+`
uniform float kP;uniform float kB;uniform highp mat3 normalMatrix;varying vec3 vOP;varying vec3 vVP;varying vec3 vNN;float pRo,pMe;vec3 pEm;
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 cellv(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec3 g=vec3(x,y,0.),o=h33(vec3(i.xy+g.xy,i.z));float d=length(g.xy+o.xy-f.xy);if(d<a){b=a;a=d;id=o.z;}else if(d<b)b=d;}return vec3(a,b-a,id);}
float fb(vec3 p){return vn(p)*.53+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.14+vn(p*8.7+1.)*.06;}
vec3 hue(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}
float ln(float d,float w){float f=fwidth(d)*.8;return 1.-smoothstep(w-f,w+f,d);}
vec3 knifeSurface(){
  vec3 p=vec3(vOP.xy,sign(vOP.z)*.02+.05);float L=clamp(length(vOP.xy)/.15,0.,1.),big=fb(p*vec3(38.,38.,38.)),mid=fb(p*130.),fine=vn(p*900.);vec3 c;pEm=vec3(0.);pRo=.34;pMe=1.;
  if(kP<1.5){c=mix(vec3(.018,.026,.045),vec3(.050,.085,.155),smoothstep(.30,.72,big));c=mix(c,vec3(.17,.15,.19),smoothstep(.62,.80,mid)*.35);pRo=.40;}
  else if(kP<2.5){float m=smoothstep(.40,.56,big*.7+mid*.35),d=smoothstep(.52,.70,big*.6+mid*.45);c=mix(vec3(.30,.30,.30),mix(vec3(.30,.10,.028),vec3(.12,.040,.018),d),m);c*=.8+.4*fine;pRo=mix(.50,.95,m);pMe=mix(1.,.15,m);}
  else if(kP<3.5){vec3 q=cellv(vec3(p.x*52.+p.y*46.,p.y*86.-p.x*18.,p.z*30.)+mid*.35);c=q.z<.26?vec3(.030,.036,.020):q.z<.52?vec3(.105,.125,.050):q.z<.78?vec3(.28,.235,.13):vec3(.085,.055,.030);c*=.86+.28*mid;pRo=.72;pMe=.06;}
  else if(kP<4.5){vec2 g=p.xy*420.,i=floor(g),f=fract(g);float tw=step(1.5,mod(i.x+i.y,4.)),sh=tw>.5?sin(f.x*3.1416):sin(f.y*3.1416),fw=clamp(length(fwidth(g))*.7-.3,0.,1.);c=vec3(.050,.053,.060)*mix(mix(.25,1.,tw)*(.4+1.1*sh),.62,fw);pRo=.20;pMe=.35;}
  else if(kP<5.5){float s=smoothstep(.80,.97,h31(floor(p*2600.)));c=mix(vec3(.30,.006,.018),vec3(.62,.020,.035),smoothstep(.25,.75,big));c+=vec3(.9,.25,.22)*s*.30;pRo=.20;}
  else if(kP<6.5){float b=fb(p*vec3(56.,70.,60.)),m=ln(.535-b,.0);vec3 q=cellv(p*vec3(230.,230.,40.));m=max(m,ln(q.x,.20)*step(.80,q.z)*smoothstep(.42,.50,b));c=mix(vec3(.80,.77,.69),vec3(.010,.011,.016),m);pRo=mix(.30,.20,m);pMe=.04;}
  else if(kP<7.5){vec3 q=cellv(p*vec3(105.,105.,40.)+big*2.2),r=cellv(p*vec3(260.,260.,40.)+q.z*7.);float a=smoothstep(.10,.0,q.y),b=smoothstep(.10,.0,r.y);c=mix(vec3(.16,.33,.50),vec3(.44,.63,.76),big);c=mix(c,vec3(.88,.95,1.),clamp(a*.85+b*.45,0.,1.));pRo=mix(.20,.55,a);pMe=.55;}
  else if(kP<8.5){float q=p.x*150.+sin(p.y*230.+fb(p*60.)*6.)*1.15+fb(p*vec3(34.,60.,30.))*7.,f=abs(fract(q*.5)-.5)*2.;float k=ln(f,.36+.22*(big-.5));c=mix(vec3(.78,.50,.13),vec3(.95,.72,.30),mid);c=mix(c,vec3(.030,.022,.016),k);pRo=mix(.24,.42,k);pMe=mix(1.,.5,k);}
  else if(kP<9.5){float q=fb(p*vec3(26.,50.,30.))*17.+p.y*110.,s=sin(q*3.),l=smoothstep(-.5,.5,s);c=mix(vec3(.050,.053,.060),vec3(.58,.60,.62),l);pRo=mix(.55,.26,l);}
  else if(kP<10.5){float t=fb(p*vec3(30.,42.,30.)+fb(p*70.)*.8);c=mix(vec3(.70,.47,.20),vec3(.46,.12,.30),smoothstep(.36,.45,t));c=mix(c,vec3(.050,.14,.52),smoothstep(.44,.52,t));c=mix(c,vec3(.12,.42,.62),smoothstep(.56,.66,t));c=mix(c,vec3(.68,.64,.52),smoothstep(.70,.78,t));pRo=.27;}
  else if(kP<11.5){vec3 q=cellv(p*vec3(95.,115.,40.)+big*1.4);float cr=smoothstep(.13,.02,q.y),h=smoothstep(.34,.62,big+L*.20);c=vec3(.028,.024,.024)*(.6+.9*q.z+.5*fine);c=mix(c,vec3(.5,.08,.01),cr*h);pEm=mix(vec3(1.5,.14,.01),vec3(1.9,.75,.12),smoothstep(.06,.0,q.y))*cr*h*1.2;pRo=.86;pMe=.1;}
  else if(kP<12.5){ // хохлома: золотые завитки, листья и ягоды по чёрному лаку
    c=vec3(.012,.010,.010);vec2 g=p.xy*vec2(62.,62.);g.y+=.32*sin(g.x*1.6);vec2 id=floor(g),f=fract(g)-.5;vec3 h=h33(vec3(id,3.));f*=vec2(h.x<.5?1.:-1.,h.y<.5?1.:-1.);float r=length(f),a=atan(f.y,f.x);vec3 au=mix(vec3(.72,.43,.10),vec3(.98,.70,.26),mid);
    float sp=abs(fract(a/6.2832+r*2.2)-.5);float cu=ln(abs(sp-.25)*r*2.4,.045+.05*(.5-r))*step(r,.47);c=mix(c,au,cu);
    for(int i=0;i<4;i++){float w=float(i)*1.571+h.z*6.;vec2 q=f-vec2(cos(w),sin(w))*.36,e=vec2(cos(w+.9),sin(w+.9));vec2 s=vec2(dot(q,e),dot(q,vec2(-e.y,e.x)));float d=length(s*vec2(1.,2.7+s.x*5.));c=mix(c,i==1?vec3(.60,.030,.020):au,ln(d,.12));}
    float be=length(f);c=mix(c,vec3(.72,.030,.022),ln(be,.125));c=mix(c,vec3(1.,.72,.42),ln(length(f-vec2(.035,.045)),.030));pRo=.16;pMe=c.r>c.b*3.&&c.g>.2?.9:.15;}
  else if(kP<13.5){float t=clamp(L*1.12-.06+(big-.5)*.10,0.,1.);c=mix(vec3(.98,.62,.10),vec3(.95,.12,.30),smoothstep(.10,.50,t));c=mix(c,vec3(.22,.055,.62),smoothstep(.48,.92,t));pRo=.20;}
  else if(kP<14.5){float q=fb(p*vec3(40.,56.,40.)+fb(p*vec3(52.,40.,40.)+5.)*2.1);c=mix(vec3(.045,.002,.006),vec3(.70,.012,.035),smoothstep(.36,.62,q));c=mix(c,vec3(1.,.20,.20),smoothstep(.64,.80,q)*.8);pRo=.14;pMe=.9;}
  else if(kP<15.5){float q=fb(p*vec3(38.,52.,40.)+fb(p*vec3(46.,40.,40.)+9.)*2.4);c=mix(vec3(.004,.050,.16),vec3(.010,.42,.50),smoothstep(.34,.56,q));c=mix(c,vec3(.55,.92,.86),smoothstep(.60,.72,q));c=mix(c,vec3(.86,.68,.30),smoothstep(.024,.006,abs(q-.585))*.9);pRo=.16;pMe=.85;}
  else{float w=fb(p*vec3(34.,16.,20.)+2.),v=dot(normalize(vVP),normalize(vNN)),y=p.x*46.+w*8.,k=pow(.5+.5*sin(y*1.7),2.)*(.35+.65*vn(p*vec3(190.,22.,20.)));c=mix(vec3(.010,.014,.050),vec3(.030,.020,.11),big);vec3 au=mix(vec3(.05,.95,.45),vec3(.50,.12,.95),smoothstep(.30,.75,w+(v-.7)*.5));c+=au*k*.62;vec3 s=cellv(p*vec3(420.,420.,40.));float st=ln(s.x,.13)*step(.80,s.z)*(1.-k);c+=st*.8;pEm=au*k*.10+vec3(.35)*st;pRo=.18;pMe=.8;}
  if(kB>1.5)c*=1.16; // спуск чуть светлее голомени
  return c;
}`;
function make(src,fin,bl){
  const m=src.clone(),u={kP:{value:KEYS.indexOf(fin)},kB:{value:bl}};m.vertexColors=false;m.map=null;m.color.set('#ffffff');m.roughness=m.metalness=1;if(m.normalScale)m.normalScale.multiplyScalar(.55);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vOP;varying vec3 vVP;varying vec3 vNN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vNN=normalMatrix*normal;').replace('#include <project_vertex>','#include <project_vertex>\nvVP=-mvPosition.xyz;');
    s.fragmentShader=FRAG+'\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=knifeSurface();').replace('#include <roughnessmap_fragment>',`float roughnessFactor=pRo;
#ifdef USE_ROUGHNESSMAP
roughnessFactor*=.75+.32*texture2D(roughnessMap,vRoughnessMapUv).g;
#endif`).replace('#include <metalnessmap_fragment>','float metalnessFactor=pMe;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=pEm;')};
  m.customProgramCacheKey=()=>'knife';return steel(m,1.25,.7)}
function accent(src,fin){const m=src.clone();m.color.set(KFIN[fin].acc);m.metalness=.9;return m}
export function knifePaint(o,fin){
  if(!fin||fin==='std'||!Object.hasOwn(KFIN,fin))return;o.traverse(q=>{const{m,bl,win}=q.userData;if(!m||!q.isMesh)return;if(bl)q.material=MATS[fin+m+bl+(win?'w':'')]??=win?cutWin(make(KM[m],fin,bl),win):make(KM[m],fin,bl);else if(ACC.has(m))q.material=MATS[fin+m]??=accent(KM[m],fin)})}
