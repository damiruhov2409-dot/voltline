// Огнестрельное оружие: модели из tools/blender/guns.py и один общий материал. Роль детали (сталь, полимер, насечка, орех, резина…) хранится в вершинах,
// фактура проецируется по осям, маска модели даёт затенение, потёртые кромки и грязь в щелях. Раскраска меняет только числа материала.
import * as T from 'three';import {inject} from './light.js';import {loadBin} from './bin.js';import {NOISE} from './tex.js';import {atlas,GRID} from './stickers.js';import {parseLook,SK,STICKER} from '/shared/skins.js';import {SLOT} from '/shared/slots.js';
export const GUNS=['chizh','strizh','faza','kulak','osa','shmel','strekot','molot','duplet','granit','linza','klin','lis','igla','val'];
const ROLES=['body','alt','wood','metal','light','rubber','grip','mark','glass','brass','red'],LAYER=['gsteel','gpoly','ggrip','gwalnut','grub'],[ST,PO,GR,WA,RU]=[0,1,2,3,4];
const H={},MASK={},MATS={},U={};
// роль: [фактура, цвет, металличность, шероховатость, цвет стёртой кромки, сила износа]
const STEEL='#a9abad',BASE={body:[PO,'#2b2d30',0,1,'#5a5d61',.55],alt:[PO,'#35383c',0,1,'#64686c',.5],wood:[WA,'#c6b7a8',0,1,'#d9a878',.5],metal:[ST,'#4a4d52',1,.92,STEEL,.9],light:[ST,'#a4a6a9',1,.72,'#d6d7d8',.7],rubber:[RU,'#1d1e20',0,1,'#34363a',.3],grip:[GR,'#232528',0,1,'#4b4e52',.45],mark:[PO,'#d2cfc4',0,.85,'#d2cfc4',0],glass:[ST,'#2a2a6b',.85,.10,'#2a2a6b',0],brass:[ST,'#c99a4e',1,.62,'#ecc983',.6],red:[PO,'#b4232c',0,.85,'#e07a70',.5]};
const blued=(c='#30343b',r=.8)=>[ST,c,1,r,STEEL,1],alu=(c,r=.95)=>[ST,c,.55,r,'#b9bbbd',.8],poly=(c,e='#66696d')=>[PO,c,0,1,e,.5];
// характер каждого образца с завода
const TONE={chizh:{light:[ST,'#6d7177',1,.86,'#cfd1d3',.9]},strizh:{body:blued('#3a4049',.62),wood:[WA,'#d0bda8',0,.9,'#d9a878',.5]},faza:{body:poly('#3a3d42'),alt:poly('#23262a'),metal:[ST,'#565a61',1,.8,'#d0d2d4',.9]},kulak:{metal:[ST,'#8d9095',1,.52,'#dcddde',.6],light:[ST,'#c3c5c7',1,.45,'#ececec',.5],wood:[WA,'#a58a76',0,.8,'#d9a878',.5]},
  osa:{body:alu('#33363a'),alt:poly('#2a2c2f')},shmel:{body:blued('#3d4147',1.0),metal:[ST,'#53575c',1,1,STEEL,1]},strekot:{body:poly('#3b4046'),alt:poly('#24272b')},molot:{metal:blued('#363a42',.72),wood:[WA,'#c4a68c',0,.95,'#d9a878',.6]},duplet:{metal:blued('#3c3f45',.66),light:[ST,'#b9b4aa',1,.62,'#e4e0d8',.6],wood:[WA,'#9c8068',0,.75,'#d9a878',.5]},
  granit:{body:blued('#3a3e43',.98),metal:blued('#33373c',.9),wood:[WA,'#cfae90',0,1,'#d9a878',.7]},linza:{body:alu('#3b4045'),alt:alu('#2a2d31')},klin:{body:poly('#4b5148','#7a8074'),alt:poly('#2a2d2b')},lis:{alt:poly('#5b604d','#8b907a'),metal:blued('#363a40',.85)},igla:{body:alu('#6d6650',1),alt:poly('#2a2b2b'),metal:blued('#33363b',.95)},val:{body:blued('#3a3e43',1),alt:poly('#474c3f','#747a69')}};
// раскраски; pt — рисунок поверх корпуса и накладок. coat — крашеный корпус целиком: рисунок, цвет, цвет накладок, шероховатость, кромка, надписи
function coat(pt,c,a,r,e,m){return{pt,body:[PO,c,0,r,e,.6],alt:[PO,a,0,r,e,.6],wood:[PO,a,0,r,e,.6],metal:blued('#363a40',.85),light:[ST,'#a4a8ad',1,.62,'#dfe2e5',.7],grip:[GR,'#1f2124',0,1,'#4b4e52',.5],mark:[PO,m,0,.8,m,0]}}
const FIN={
  ember:{pt:1,body:[PO,'#202023',.1,.9,'#6b3a34',.6],alt:[PO,'#37181a',.15,.85,'#a8584b',.6],wood:[PO,'#4a1518',.1,.8,'#a8584b',.6],metal:blued('#2b2c31',.85),light:[ST,'#5c5f65',1,.75,'#b9babc',.8],grip:[GR,'#1a1a1c',0,1,'#4b3a38',.5],mark:[PO,'#f0672f',0,.8,'#f0672f',0]},
  dune:{pt:2,body:[PO,'#b0926a',0,1,'#d9c49c',.6],alt:[PO,'#8b7150',0,1,'#c2a67c',.6],wood:[PO,'#9c8058',0,1,'#cdb288',.6],metal:[ST,'#6f553a',1,.95,'#c39a62',1],light:[ST,'#b48d56',1,.75,'#e6c48c',.7],grip:[GR,'#5e4d38',0,1,'#94805f',.5],mark:[PO,'#2c241a',0,.9,'#2c241a',0]},
  taiga:{pt:3,body:[PO,'#46523a',0,1,'#7d8a6c',.6],alt:[PO,'#2f3a2a',0,1,'#69755b',.6],wood:[WA,'#ffe0b4',0,.8,'#e8c79a',.6],metal:blued('#3a3f3c',.95),light:[ST,'#8d938e',1,.8,'#cfd2cf',.7],grip:[GR,'#252b21',0,1,'#525b49',.5],mark:[PO,'#d8cf9f',0,.9,'#d8cf9f',0]},
  rime:{pt:4,body:[PO,'#d3dbe1',0,.62,'#ffffff',.5],alt:[PO,'#8ea6b7',.1,.7,'#d9e6ee',.6],wood:[PO,'#bccad3',0,.62,'#ffffff',.5],metal:[ST,'#8794a0',1,.7,'#e4ebf0',.8],light:[ST,'#d9e2e8',1,.5,'#ffffff',.5],grip:[GR,'#5a6a77',0,1,'#a8bac6',.5],mark:[PO,'#24435c',0,.8,'#24435c',0]},
  brass:{pt:5,body:[ST,'#a87a3a',1,.66,'#f3d391',1],alt:[ST,'#6d4d26',1,.8,'#cfa25c',1],wood:[WA,'#8a4d31',0,.7,'#c98a5a',.6],metal:[ST,'#bd8d42',1,.62,'#f7dca0',1],light:[ST,'#e3bf77',1,.5,'#fff0c8',.8],grip:[WA,'#7d452c',0,.85,'#c98a5a',.6],mark:[PO,'#33220f',0,.9,'#33220f',0]},
  arc:coat(6,'#101b30','#0b1220',.55,'#3f7fae','#8fe2ff'),weave:coat(7,'#2a2d31','#1c1e21',.36,'#6d737a','#c9ced4'),neon:coat(8,'#121016','#19151f',.5,'#5b5168','#ff4f98'),
  damask:{pt:9,body:[ST,'#8d949b',1,.72,'#e6eaee',.8],alt:[ST,'#7b8289',1,.78,'#dfe3e7',.8],wood:[WA,'#6b4a3a',0,.7,'#b98a63',.6],metal:[ST,'#8d949b',1,.7,'#e6eaee',.8],light:[ST,'#c6cbd0',1,.5,'#fff',.6],grip:[WA,'#5c3f31',0,.85,'#b98a63',.6],mark:[PO,'#14161a',0,.8,'#14161a',0]},
  scale:coat(10,'#1d5680','#143f61',.6,'#8fb7d2','#f2ead4'),comb:coat(11,'#4b525a','#363c43',.75,'#a4abb2','#ff9a3a'),topo:coat(12,'#2c6a60','#1f4d46',.85,'#86b3a5','#e6c98c'),splinter:coat(13,'#6b757e','#59626a',.85,'#aab2b9','#f0ece2'),
  dusk:coat(14,'#6a4a86','#4f3568',.55,'#c99ab8','#ffe0a0'),ink:coat(15,'#ece6d8','#dcd5c5',.5,'#fffaf0','#16171b'),pearl:coat(16,'#e9e4ec','#d8d6e2',.36,'#ffffff','#5c6f86'),kumach:coat(17,'#a52328','#8d1c22',.9,'#d98a7c','#f3e6c8')};
const TILE=[11,14,26,5.2,18]; // повторов фактуры на метр
const FRAG=NOISE+`
precision highp sampler2DArray;uniform sampler2DArray gA,gB;uniform sampler2D gM;uniform vec3 rC[11];uniform vec4 rS[11];uniform vec4 rW[11];uniform float rT[11];uniform float gP;uniform highp mat3 normalMatrix;varying vec3 vOP;varying vec3 vON;varying float vRo;varying vec2 vMk;varying vec2 vMP;varying vec3 vVP;uniform sampler2D kT;uniform vec4 kS[4];uniform vec4 kI;uniform vec4 kK;uniform float kR;
vec3 hue(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}
vec2 pl(vec3 p,int a){return a==0?p.zy:a==1?p.xz:p.xy;}
vec3 un(vec2 n,int a){return a==0?vec3(0.,n.y,n.x):a==1?vec3(n.x,0.,n.y):vec3(n.x,n.y,0.);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 cellv(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),o=h33(i+g);float d=length(g+o-f);if(d<a){b=a;a=d;id=o.x;}else if(d<b)b=d;}return vec3(a,b-a,id);}
float gAO,gRo,gMe;vec3 gNn,gEm;
vec3 gunSurface(){
  int ri=int(vRo+.5);vec4 s=rS[ri];vec3 n=normalize(vON),a=abs(n),p=vOP*rT[ri];float ly=s.x;gEm=vec3(0.);
  int ma=a.x>a.y&&a.x>a.z?0:a.y>a.z?1:2,mi=a.x<a.y&&a.x<a.z?0:a.y<a.z?1:2,me=3-ma-mi;if(ma==mi){mi=(ma+1)%3;me=3-ma-mi;}
  vec3 dx=dFdx(p),dy=dFdy(p);vec2 w=pow(vec2(a[ma],a[me]),vec2(7.));w/=w.x+w.y;
  vec4 A=textureGrad(gA,vec3(pl(p,ma),ly),pl(dx,ma),pl(dy,ma))*w.x+textureGrad(gA,vec3(pl(p,me),ly),pl(dx,me),pl(dy,me))*w.y;
  vec4 B1=textureGrad(gB,vec3(pl(p,ma),ly),pl(dx,ma),pl(dy,ma)),B2=textureGrad(gB,vec3(pl(p,me),ly),pl(dx,me),pl(dy,me));
  vec3 k=texture2D(gM,vMk).rgb;vec3 c=pow(A.rgb,vec3(2.2))*rC[ri];float ro=(B1.z*w.x+B2.z*w.y)*s.z,mt=s.y,nk=s.w;
  float big=.6*vn(vOP*31.)+.4*vn(vOP.zxy*67.+9.),mid=.6*vn(vOP*140.+3.)+.4*vn(vOP.yzx*290.+1.),fine=vn(vOP*620.);
  if(gP>.5&&(ri<3||ri==6)&&s.x!=3.){
    if(gP<1.5){vec3 q=cellv(vOP*vec3(46.,60.,60.)+big*.7);float cr=smoothstep(.10,.015,q.y),hot=smoothstep(.42,.78,vn(vOP*17.+5.)+.25*n.y);c*=.72+.5*q.z;c=mix(c,vec3(.36,.035,.012),cr*(.35+.65*hot));gEm=vec3(1.5,.23,.03)*cr*hot*.55;ro=mix(ro,.95,cr);}
    else if(gP<2.5){float q=vOP.y*62.+vOP.x*13.+big*2.2+vn(vOP*vec3(11.,30.,30.))*3.;float t=abs(fract(q)-.5)*2.;c=mix(c,c*vec3(.60,.55,.48),smoothstep(.52,.60,t));c=mix(c,vec3(.50,.40,.26),smoothstep(.93,.97,t)*.6);}
    else if(gP<3.5){vec3 q=cellv(vec3(vOP.x*24.+vOP.y*20.,vOP.y*52.-vOP.x*9.,vOP.z*30.)+mid*.12);c=q.z<.30?c*.48:q.z<.55?c*vec3(1.55,1.45,1.15):q.z<.68?vec3(.060,.045,.028):c;}
    else if(gP<4.5){vec3 q=cellv(vOP*vec3(70.,70.,70.)+vec3(big*.9));float fr=smoothstep(.35,.8,1.-k.r+.55*vn(vOP*22.)+k.g*.35);float ln=smoothstep(.09,.0,q.y);c=mix(c,vec3(.24,.40,.52),ln*fr*.75);c=mix(c,c*vec3(.72,.86,.97),(1.-fr)*.35);ro=mix(ro,.30,ln*fr);}
    else if(gP<6.5){vec3 q=vOP*vec3(30.,40.,40.)+big*1.1;float r=abs(vn(q)-.5)+.45*abs(vn(q*2.3+7.)-.5),b=smoothstep(.060,.012,r),h=smoothstep(.16,.02,r);c=mix(c,c*vec3(1.4,2.2,3.4),h*.8);c=mix(c,vec3(.45,.85,1.),b*.7);gEm=vec3(.05,.50,1.05)*(b*1.3+h*.10);}
    else if(gP<7.5){vec2 g=pl(vOP,ma)*300.,i=floor(g),f=fract(g);float fw=clamp(max(length(dFdx(g)),length(dFdy(g)))*1.2-.4,0.,1.),tw=step(1.5,mod(i.x+i.y,4.)),sh=tw>.5?sin(f.x*3.1416)*(.75+.25*sin(f.y*18.)):sin(f.y*3.1416)*(.75+.25*sin(f.x*18.));c*=mix(mix(.30,.95,tw)*(.45+.9*sh),.50,fw);ro=mix(.24,.34,fine);}
    else if(gP<8.5){float q=vOP.x*30.+vOP.y*36.,i=floor(q),f=fract(q),h=h31(vec3(i,3.,1.));vec3 a=h<.30?vec3(.90,.05,.27):h<.52?vec3(.02,.62,.66):h<.62?vec3(.92,.72,.10):c;vec2 dt=fract(vec2(q*9.,(vOP.y-vOP.x)*300.))-.5;float edge=smoothstep(.62,1.,f)*.62,fw=clamp(fwidth(q*9.)*1.4,0.,1.);c=mix(c,a,mix(step(length(dt),.62-edge),1.-edge,fw)*step(.05,f));}
    else if(gP<9.5){float q=vn(vOP*vec3(12.,24.,24.))*10.+vn(vOP*vec3(34.,60.,60.))*3.+vOP.y*50.,s=sin(q*3.4),l=smoothstep(-.35,.45,s);c*=mix(.26,1.15,l);ro=mix(.62,.34,l);mt=1.;}
    else if(gP<10.5){vec2 u=pl(vOP,ma)*42.;float hit=0.;for(int j=0;j<3&&hit<.5;j++){float rw=floor(u.y*2.)-float(2-j)+1.,of=mod(rw,2.)*.5;vec2 e=vec2(fract(u.x+of)-.5,u.y-rw*.5);float d=length(e);if(d<.53&&e.y>-.02){hit=1.;float r=d/.53,ln=smoothstep(.09,.03,abs(fract(r*3.5)-.5)-.10);c=mix(c*(.65+.9*r),vec3(.84,.80,.66),smoothstep(.86,.90,r));c=mix(c,vec3(.12,.36,.55),ln*(1.-step(.86,r))*.6);}}}
    else if(gP<11.5){vec2 u=pl(vOP,ma)*62.,r=vec2(1.,1.732),a1=mod(u,r)-r*.5,a2=mod(u-r*.5,r)-r*.5,g=dot(a1,a1)<dot(a2,a2)?a1:a2,id=u-g,q2=abs(g);float e=.5-max(q2.x,dot(q2,vec2(.5,.866))),h=h31(vec3(floor(id*3.+.5),2.));c*=.70+.5*h;c=mix(vec3(.010),c,smoothstep(.02,.055,e));if(h>.86){gEm=vec3(1.35,.42,.04)*smoothstep(.06,.12,e)*(.5+.6*fine);c*=.4;}c+=smoothstep(.055,.07,e)*smoothstep(.12,.08,e)*.05;}
    else if(gP<12.5){float h=vn(vOP*vec3(13.,20.,20.))*.72+vn(vOP*vec3(36.,48.,48.))*.28,q=h*12.,f=abs(fract(q)-.5)*2.,w=clamp(fwidth(q)*2.2,.05,.6),m5=step(3.5,mod(floor(q+.5),5.));c=mix(c,mix(c*1.1,vec3(.50,.37,.18),smoothstep(.42,.80,h)),.85);c=mix(c,vec3(.82,.72,.48),smoothstep(1.-w-(.05+.09*m5),1.-(.03+.06*m5),f)*(.45+.4*m5));}
    else if(gP<13.5){vec3 q=cellv(vec3(vOP.x*21.+vOP.y*26.,vOP.y*34.-vOP.x*15.,vOP.z*26.));c=q.z<.24?c*.34:q.z<.42?vec3(.52,.17,.045):q.z<.58?vec3(.62,.60,.55):q.z<.8?c*1.1:c*.62;c=mix(c,vec3(.02),smoothstep(.045,.02,q.y));}
    else if(gP<14.5){float t=clamp(.42+vOP.y*5.2+vOP.x*.55+(big-.5)*.10,0.,1.);c=mix(mix(vec3(.98,.33,.05),vec3(.74,.07,.17),smoothstep(.05,.42,t)),mix(vec3(.32,.05,.30),vec3(.045,.025,.13),smoothstep(.62,.98,t)),smoothstep(.36,.62,t));float ln=abs(fract(vOP.y*110.+.15*sin(vOP.x*70.))-.5)*2.;c=mix(c,vec3(1.,.72,.30),smoothstep(.72,.9,ln)*smoothstep(.42,.05,t)*.8);vec3 sp=cellv(vOP*170.);gEm=vec3(.9,.8,1.)*smoothstep(.16,.04,sp.x)*step(.72,sp.z)*smoothstep(.66,.9,t);}
    else if(gP<15.5){float b=vn(vOP*vec3(26.,34.,34.))*.58+vn(vOP*88.)*.28+vn(vOP*240.)*.14,m=smoothstep(.555,.572,b);vec3 sp=cellv(vOP*vec3(95.));m=max(m,smoothstep(.24,.18,sp.x)*step(.80,sp.z)*smoothstep(.44,.52,b));c=mix(c,vec3(.010,.011,.016),m);ro=mix(ro,.26,m);}
    else if(gP<16.5){vec3 vd=normalize(vVP),wn=normalize(normalMatrix*n);float v=dot(vd,wn);c*=mix(vec3(1.),hue(v*1.35+big*.35+vOP.x*2.2)*1.25,.36);mt=.30;ro=.26+.12*fine;}
    else if(gP<17.5){vec2 u=pl(vOP,ma)*vec2(46.,46.);float y=u.y+.35,row=floor(y*.5),v=fract(y*.5)*2.,x=abs(fract(u.x)-.5)*2.,m=0.;m=max(m,smoothstep(.13,.07,abs(v-.35-x*.45)));m=max(m,smoothstep(.10,.05,abs(v-.62-x*.45)));vec2 dm=abs(vec2(fract(u.x+.5)-.5,v-1.55));float r=dm.x*1.6+dm.y;m=max(m,smoothstep(.36,.31,r)-smoothstep(.20,.15,r)+smoothstep(.09,.05,r));m=max(m,smoothstep(.035,.015,abs(v-.10)));c=mix(c,vec3(.80,.70,.50),clamp(m,0.,1.)*(.86+.14*sin(u.x*60.)));}
    else{float gr=smoothstep(.45,.9,1.-k.b+.5*(mid-.4));c=mix(c,vec3(.045,.085,.060),gr*.75);ro=mix(ro,.9,gr);mt=mix(mt,.15,gr);}
  }
  // кромки: краска стёрта до основы, пятнами
  float e=smoothstep(.42,1.02,k.g*(.62+.75*big)+(mid-.5)*.55+(fine-.5)*.30)*rW[ri].a*smoothstep(.05,.35,k.g);e*=.35+.65*smoothstep(.38,.62,big);
  c=mix(c,rW[ri].rgb*(.82+.3*fine),e);if(mt>.4||s.x==0.){mt=mix(mt,1.,e);ro=mix(ro,.34,e*.8);}else ro=mix(ro,ro*.68,e);
  // пыль и масло в щелях
  float d=smoothstep(.12,.75,1.-k.b)*(.55+.6*mid);c*=1.-.62*d;ro=min(1.,ro+.22*d);if(s.x!=3.)c=mix(c,vec3(.085,.072,.058),d*.16);
  // наклейки: ложатся на бок оружия поверх краски, стираются по кромкам
  float ka=0.,kt=0.;if(kR>0.&&abs(n.z)>.62&&s.x!=4.){float sd=n.z<0.?-1.:1.;vec2 mx=dFdx(vMP)/kR,my=dFdy(vMP)/kR;for(int i=0;i<4;i++){if(kI[i]<0.)continue;vec2 q=(vMP-(sd<0.?kS[i].xy:kS[i].zw))/kR;float an=(h31(vec3(float(i),kI[i],4.))-.5)*.34,cs=cos(an),sn=sin(an);q.x*=sd;q=vec2(q.x*cs-q.y*sn,-(q.x*sn+q.y*cs));if(max(abs(q.x),abs(q.y))>1.)continue;
    vec2 cl=vec2(mod(kI[i],${GRID}.),floor(kI[i]/${GRID}.));vec4 t=textureGrad(kT,(cl+q*.5+.5)/${GRID}.,mx*.5/${GRID}.,my*.5/${GRID}.);float a=smoothstep(.35,.65,t.a)*(1.-.85*smoothstep(.40,.62,k.g*(.6+.8*mid)))*(1.-.8*smoothstep(.70,.76,vn(vOP*vec3(60.,420.,420.)+float(i)*9.)*vn(vOP*230.)*1.7));vec3 tc=mix(vec3(dot(t.rgb,vec3(.3,.6,.1))),t.rgb,1.12)*.72;kt=kK[i];
    if(kt>.5&&kt<1.5){float v=dot(normalize(vVP),normalize(normalMatrix*n));tc=mix(tc,tc*.35+hue(v*2.6+q.x*.55+q.y*.35)*(.25+.75*dot(tc,vec3(.33))),.58);}
    c=mix(c,tc,a);ro=mix(ro,kt>1.5?.24+.12*fine:kt>.5?.20:.42,a);mt=mix(mt,kt>1.5?.92:0.,a);gEm*=1.-a;ka=max(ka,a);}}
  c*=mix(.62,1.,k.r);ro*=.90+.22*big;gAO=k.r*mix(1.,A.a,.7);gRo=clamp(ro,.045,1.);gMe=mt;
  gNn=normalize(n+(un((B1.xy*2.-1.)*w.x,ma)+un((B2.xy*2.-1.)*w.y,me))*nk*(1.-.6*e)*(1.-.75*ka));return c;
}`;
function material(id,look){
  const{fin:f0,st}=parseLook(look),fin=f0,sl=SLOT[id],on=sl&&st.some(Boolean),u={kT:{value:on?atlas():null},kR:{value:on?sl[0]:0},kS:{value:(sl?.[1]||[[],[],[],[]]).map(a=>new T.Vector4(...a))},kI:{value:new T.Vector4(...st.map(s=>s?SK.indexOf(s):-1))},kK:{value:new T.Vector4(...st.map(s=>s?STICKER[s].k:0))},gA:U.A,gB:U.B,gM:{value:MASK[id]},rC:{value:[]},rS:{value:[]},rW:{value:[]},rT:{value:[]},gP:{value:FIN[fin]?.pt||0}},F=FIN[fin]||{},t=TONE[id]||{};
  for(const r of ROLES){const[l,c,m,ro,e,w]=F[r]||(fin==='std'||!FIN[fin]?t[r]:null)||BASE[r],k=new T.Color(c),x=new T.Color(e);if(!F[r]&&l!==WA&&k.r+k.g+k.b<.30)k.multiplyScalar(1.5);u.rC.value.push(new T.Vector3(k.r,k.g,k.b));u.rS.value.push(new T.Vector4(l,m,ro,r==='mark'||r==='glass'?.1:l===GR?1.1:.75));u.rW.value.push(new T.Vector4(x.r,x.g,x.b,w));u.rT.value.push(TILE[l])}
  const m=new T.MeshStandardMaterial({roughness:1,metalness:1});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader='attribute float ro;attribute vec2 mk;attribute vec2 mp;varying vec2 vMP;varying vec3 vVP;varying vec3 vOP;varying vec3 vON;varying float vRo;varying vec2 vMk;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vMP=mp;vON=normal;vRo=ro;vMk=mk;').replace('#include <project_vertex>','#include <project_vertex>\nvVP=-mvPosition.xyz;');
    s.fragmentShader=FRAG+'\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=gunSurface();').replace('#include <roughnessmap_fragment>','float roughnessFactor=gRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMe;').replace('#include <normal_fragment_maps>','normal=normalize(normalMatrix*gNn);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEm;').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(1.,gAO,.8)*smoothstep(-.1,.5,gAO);');inject(s)};
  m.customProgramCacheKey=()=>'gun';return m;
}
export const gunMat=(id,look='std')=>MATS[id+look]??=material(id,look);
// детали одной подвижной группы сливаются в одну сетку: роль хранится в вершине
function build(h,list,piv){
  const by={},o=new T.Group();for(const d of list)(by[d.part]??=[]).push(d);
  for(const p in by){const L=by[p],n=L.reduce((a,d)=>a+d.n,0),c=L.reduce((a,d)=>a+d.ix[2],0),P=new Float32Array(n*3),N=new Int8Array(n*4),K=new Uint16Array(n*2),R=new Uint8Array(n*4),I=n<65536?new Uint16Array(c):new Uint32Array(c),v=piv?.[p]||[0,0,0];let a=0,b=0;
    for(const d of L){const q=h.get(d.p),m=h.get(d.nr),u=h.get(d.uv),x=h.get(d.ix),r=ROLES.indexOf(d.role),e=d.role==='mark'?.00012:0;for(let i=0;i<d.n;i++){for(let j=0;j<3;j++){P[(a+i)*3+j]=q[i*3+j]*d.q-v[j]+m[i*3+j]/127*e;N[(a+i)*4+j]=m[i*3+j]}K[(a+i)*2]=u[i*2];K[(a+i)*2+1]=u[i*2+1];R[(a+i)*4]=r}for(let i=0;i<x.length;i++)I[b+i]=x[i]+a;a+=d.n;b+=x.length}
    const g=new T.BufferGeometry(),B=T.BufferAttribute;g.setAttribute('position',new B(P,3));g.setAttribute('normal',new B(N,4,true));g.setAttribute('mk',new B(K,2,true));{const Q=new Float32Array(n*2);for(let i=0;i<n;i++){Q[i*2]=P[i*3]+v[0];Q[i*2+1]=P[i*3+1]+v[1]}g.setAttribute('mp',new B(Q,2))}const rr=new Float32Array(n);for(let i=0;i<n;i++)rr[i]=R[i*4];g.setAttribute('ro',new B(rr,1));g.setIndex(new B(I,1));g.computeBoundingSphere();
    const m=new T.Mesh(g,null),t=new T.Group();m.castShadow=true;t.name=p;t.position.set(...v);t.add(m);o.add(t)}
  return o;
}
const cache={};
export function gun(id,fin,far){const c=cache[id+(far?1:0)]??=build(H[id],far?H[id].lod:H[id].parts,H[id].piv),o=c.clone(),m=gunMat(id,fin);o.traverse(q=>{if(q.isMesh)q.material=m});return o}
export const hasGun=id=>!!H[id];
async function layers(){ // фактуры → два массива: цвет и затенение; рельеф, шероховатость
  const S=512,img=s=>new Promise((r,x)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>x(Error('нет текстуры '+s));i.src=`/assets/tex/${s}.jpg`}),cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d',{willReadFrequently:true}),px=i=>{g.drawImage(i,0,0,S,S);return g.getImageData(0,0,S,S).data},A=new Uint8Array(S*S*4*LAYER.length),B=new Uint8Array(A.length);
  const all=await Promise.all(LAYER.flatMap(n=>['c','n','o'].map(k=>img(n+'_'+k))));LAYER.forEach((_,l)=>{const[c,n,o]=[0,1,2].map(k=>px(all[l*3+k])),f=l*S*S*4;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const s=((S-1-y)*S+x)*4,d=f+(y*S+x)*4;A[d]=c[s];A[d+1]=c[s+1];A[d+2]=c[s+2];A[d+3]=o[s];B[d]=n[s];B[d+1]=n[s+1];B[d+2]=o[s+1];B[d+3]=255}});
  for(const[k,a]of[['A',A],['B',B]]){const t=new T.DataArrayTexture(a,S,S,LAYER.length);t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;U[k]={value:t}}
}
export async function loadGuns(){const tl=new T.TextureLoader();await Promise.all([layers(),...GUNS.map(async id=>{const[h,t]=await Promise.all([loadBin(`/assets/guns/${id}.bin`),tl.loadAsync(`/assets/guns/${id}.webp`)]);t.anisotropy=8;H[id]=h;MASK[id]=t})])}
