// NOMAD — проводник по пустыне: платок на голове и шее, длинная выгоревшая куртка, скатка и фляга.
import {Sculpt,tube,ell,cone,smin,smax,gs,sm,cl,mix,noise,band,rbox,place,cyl,torus,lathe,tubeAlong,skinW} from '../sculpt.mjs';import {head} from './head.mjs';import * as K from './kit.mjs';
export default function(){
  const S=new Sculpt(),H=head({jaw:1.04,chin:1.05,cheek:1.18,brow:1.12,nose:1.12,noseW:1.02,noseB:.4,lip:.92,eyeH:.0043,eyeT:.6,age:.75,long:1.03,adam:1,skin:[.52,.345,.245],browC:[.10,.065,.045],browT:1.2,beard:.5,lipC:[.45,.26,.21]});
  const P=K.pantsOf({thigh:1.12,knee:1.14,calf:1.16,ankle:1.12,fold:1.35}),B=K.bootsOf({h:.235,soft:.004}),J=K.jacketOf({hem:1.06,hemY:.780,waist:1.06,arm:1.08,fore:1.10,end:.705,fold:1.35,neck:.98});
  // куртка расстёгнута: разрез спереди, под ней рубаха
  const cut=p=>{const w=.030+.050*sm(1.10,.78,p[1])+.012*sm(1.25,1.45,p[1]);return p[2]>0?Math.max(Math.abs(p[0]-.006)-w,-(p[2]-.02)):.1},jk0=p=>J.fn(p)-.004-.0045*sm(1.0,.78,p[1])*Math.pow(.5+.5*Math.sin(Math.atan2(p[0],p[2])*7+p[1]*9),2)*2,jk=p=>smax(smax(jk0(p),-(J.torso(p)+.010),.004),-cut(p),.006);
  const shirt=K.jacketOf({hemY:.90,chest:.95,waist:.98,hem:.94,neck:1.0});
  S.layer({mat:'cloth',slot:1,fn:P.fn,lo:[-.24,.10,-.18],hi:[.24,1.07,.18],h:.0095,hide:[B.fn]});
  S.layer({mat:'cloth',slot:2,fn:p=>shirt.torso(p)+.001*Math.sin(p[1]*300)*.6,lo:[-.20,.88,-.17],hi:[.20,1.52,.18],h:.0095});
  const solidJ=p=>smax(J.base(p)-.006,-cut(p),.006);
  S.layer({mat:'cloth',slot:0,fp:1,l0:.6,fn:p=>Math.abs(p[0])>.24?J.fn(p)-.004:jk(p),lo:[-.73,.755,-.21],hi:[.73,1.61,.22],h:.0085});
  S.layer({mat:'suede',slot:3,fn:B.fn,lo:[-.18,-.005,-.13],hi:[.18,.247,.20],h:.0075});S.layer({mat:'rubber',slot:4,fn:B.sole,lo:[-.17,-.006,-.10],hi:[.17,.05,.19],h:.006,solid:false});
  // обмотки на голени
  for(const s of[-1,1])for(let i=0;i<5;i++){const y=.215+i*.028,q=K.legRing(s,y).map((v,k)=>[v[0],v[1]+.010*Math.sin(k*.628+i),v[2]]);S.add('knit',i%2?9:2,band(p=>Math.min(P.one(s)(p)-(i%2)*.0015,(p[0]*s>.004?B.fn(p):1)),q,.036,.0045,{loop:1}))}
  const on=p=>J.torso(p)-.012,hang=K.hanger(on);
  // лицо, борода, платок
  const wrap=P=>{const p=H.L(P),a=K.mir(p);let d=H.skull(P)-.013;d=smin(d,ell(p,[0,.062,-.020],[.100,.052,.118]),.03);d=smin(d,ell(p,[.030,.092,.020],[.066,.032,.074]),.02);const fl=p[1]*95+p[0]*42+p[2]*12+noise(p[0]*18,p[1]*18,p[2]*18)*5;d-=.0052*Math.pow(.5+.5*Math.sin(fl),1.5);const line=mix(.044,-.075,sm(.045,-.045,p[2]))+.010*Math.sin(p[0]*24);return smax(d,(line-p[1])*.85,.008)};
  const scarf=P=>{const p=H.L(P);let d=tube(P,1,[[1.385,.150,.128,0,.004],[1.43,.142,.130,0,.006],[1.48,.122,.118,.004,.006],[1.53,.105,.108,.004,.004],[1.572,.090,.096,0,.002]],2.1);d=smin(d,ell(P,[.018,1.395,.120],[.090,.075,.052]),.05);const a=Math.atan2(P[0],P[2]),fl=P[1]*98+Math.sin(a+.8)*3.2+noise(P[0]*15,P[1]*15,P[2]*15)*6;d-=.0075*Math.pow(.5+.5*Math.sin(fl),1.45);return smax(d,-ell(P,[0,1.62,.02],[.080,.075,.092]),.012)};
  const beard=K.beardOf(H,{t:.0065});
  K.face(S,H,[wrap,scarf,beard]);K.eyes(S,H,[.34,.22,.10]);S.layer({mat:'hair',slot:10,fn:beard,lo:[-.085,1.565,-.01],hi:[.085,1.70,.135],h:.0038,w:'Head',hide:[scarf],tone:p=>.25+.6*noise(p[0]*150,p[1]*40,p[2]*150)});
  S.layer({mat:'cloth',slot:5,fn:wrap,lo:[-.12,1.60,-.16],hi:[.12,1.85,.13],h:.0060,w:'Head'});S.layer({mat:'cloth',slot:5,fn:scarf,lo:[-.18,1.30,-.16],hi:[.18,1.60,.20],h:.0070,w:p=>skinW(p,'head')});
  // хвост платка на спине
  S.add('cloth',5,band(p=>J.torso(p)-.016,[[.05,1.52,-.12],[.07,1.44,-.15],[.085,1.34,-.18],[.08,1.25,-.18]],.085,.006),{});
  // очки на лбу поверх платка
  K.goggles(S,H,{y:.072,z:.016,w:.058,h:.021,tilt:-.42,nose:0,c:[8,11]});S.add('strap',7,band(P=>wrap(P),K.ring(1.772,.12,.14,.0),.020,.003,{loop:1}),{bone:'Head'});
  // скатка, ремни, фляга, сумка
  const roll=place(lathe([[0,-.235],[.030,-.235],[.058,-.228],[.064,-.215],[.066,0],[.064,.215],[.058,.228],[.030,.235],[0,.235]],22),[0,1.325,-.212],0,0,Math.PI/2);S.add('cloth',9,roll,{bone:'spine_03'});for(const x of[-.236,.236]){S.add('cloth',5,place(torus(.034,.010,22,6,Math.PI*2),[x,1.325,-.212],0,Math.PI/2,0),{bone:'spine_03'})}for(const x of[-.12,.12])S.add('leather',6,place(torus(.067,.005,26,6),[x,1.325,-.212],0,Math.PI/2,0,[1,1,2.2]),{bone:'spine_03'});
  S.add('leather',6,band(on,[[-.13,1.44,-.09],[-.155,1.45,.02],[-.10,1.32,.14],[.02,1.18,.15],[.13,1.05,.12],[.18,.99,0],[.10,1.10,-.13],[-.04,1.30,-.15],[-.13,1.44,-.09]],.036,.005),{});
  for(let i=0;i<5;i++){const t=i/4,x=mix(-.085,.095,t),y=mix(1.295,1.095,t);S.add('leather',6,hang(rbox(.030,.052,.022,.006),x,y,.014,.25,-.7));S.add('metal',8,hang(rbox(.018,.008,.004,.0015),x-.006,y+.010,.027,.25,-.7))}
  S.add('leather',6,band(p=>J.torso(p)-.012,K.ring(.985,.22,.18),.040,.005,{loop:1}),{});S.add('metal',8,hang(torus(.022,.004,18,6),0,.985,.008));
  const bt='pelvis';S.add('metal',8,place(lathe([[0,-.075],[.040,-.075],[.050,-.066],[.052,.030],[.044,.052],[.018,.062],[.016,.074],[.020,.076],[.020,.090],[0,.090]],20),[.212,.905,-.035],0,0,.05,[1,1,.55]),{bone:bt});S.add('cloth',9,place(lathe([[0,-.078],[.043,-.077],[.054,-.066],[.056,.020],[.054,.022]],20),[.212,.905,-.035],0,0,.05,[1,1,.55]),{bone:bt});
  S.add('leather',6,place(rbox(.052,.135,.120,.016),[-.205,.895,-.020],0,0,-.05),{bone:bt});S.add('leather',7,place(rbox(.058,.060,.126,.014),[-.207,.940,-.020],0,0,-.05),{bone:bt});S.add('metal',8,place(rbox(.008,.022,.018,.003),[-.238,.915,-.020],0,0,-.05),{bone:bt});
  // закатанные манжеты
  for(const s of[-1,1])S.add('cloth',0,band(p=>J.sleeve(p)-.003,K.armRing(s,.690),.036,.007,{loop:1}),{fp:1,w:K.armW(s,.6)});
  K.teamBand(S,p=>J.base(p)-.006,-1,.330,.044,12,0);K.teamBand(S,p=>J.base(p)-.006,1,.330,.030,12,1);S.add('cloth',12,band(p=>J.torso(p)-.017,[[-.055,1.50,-.12],[-.07,1.42,-.155],[-.08,1.30,-.18]],.05,.005),{team:0});K.radio(S,hang,.105,1.300,[13,4],{team:1,ant:.10});
  return{S,meta:{pal:[['#9c8460','#6f5d44','#b8a789','#6b4a30','#2a221b','#b59a6a','#5a3c26','#3f2c1e','#8a7a5c','#7c5f3e','#2a1c14','#3a2c18','#a2471f','#2a2a28'],['#8d8a72','#5f5d4c','#b3ab92','#5c4632','#26221d','#7f9092','#4b3a2b','#33291f','#7e7a6a','#566166','#241a14','#18282c','#23756f','#23272a']]}};
}
