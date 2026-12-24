// RAVEN — разведчица: узкая куртка с откинутым капюшоном, хвост, гарнитура, лёгкая разгрузка, рация с антенной.
import {Sculpt,tube,ell,cone,smin,smax,gs,sm,cl,mix,noise,band,rbox,place,cyl,torus,tubeAlong,skinW} from '../sculpt.mjs';import {head} from './head.mjs';import * as K from './kit.mjs';
export default function(){
  const S=new Sculpt(),H=head({w:.945,jaw:.90,chin:.80,cheek:.86,brow:.66,nose:.86,noseW:.80,noseB:-.3,lip:.98,mw:.84,eye:.99,eyeH:.0056,eyeT:1.3,es:1.07,lash:1,mz:.35,neck:.86,long:.96,skin:[.70,.49,.38],browC:[.07,.05,.045],browT:.95,browY:.0024,lipC:[.56,.27,.26],
    full:1,paint:(c,p,a)=>{const k=.72*sm(.0095,.0065,Math.abs(p[1]+.020-(p[0]>0?.0:.0)+a[0]*.10))*sm(.020,.026,a[0])*sm(.066,.056,a[0])*sm(.03,.05,p[2]);return c.map((v,i)=>mix(v,[.05,.055,.06][i],k*(p[0]>0?1:0)))}});
  const P=K.pantsOf({thigh:.93,knee:.90,calf:.92,ankle:.95,hip:.98,fold:.62}),B=K.bootsOf({h:.36,b:.92,soft:.002}),J=K.jacketOf({chest:.90,waist:.84,hem:.90,hemY:.930,arm:.86,fore:.88,neck:.86,bust:.55,fold:.72});
  K.clothes(S,P,B,J,{pants:1,jacket:0,boots:3,sole:4},{hem:.91,laces:5});
  // вставки на боках и плечах, молния
  const on=p=>J.torso(p)-.003,hang=K.hanger(p=>J.torso(p)-.004);S.add('strap',4,band(on,[[0,.945,.15],[0,1.08,.15],[0,1.22,.17],[0,1.34,.17],[0,1.42,.15]],.010,.0028));
  for(const s of[-1,1]){S.add('strap',6,band(p=>J.base(p)-.003,[[s*.15,1.50,-.02],[s*.22,1.53,-.05],[s*.32,1.52,-.065],[s*.42,1.51,-.068]],.020,.0026),{});S.add('nylon',5,band(p=>J.sleeve(p)-.001,K.armRing(s,.700),.030,.0040,{loop:1}),{fp:1,w:K.armW(s,.6)})}
  // откинутый капюшон
  const hood=p=>{const z=p[2],y=p[1];let d=tube(p,1,[[1.425,.140,.110,0,-.030],[1.47,.128,.112,0,-.034],[1.52,.100,.104,0,-.034],[1.545,.090,.098,0,-.034]],2.1);d=smin(d,ell(p,[0,1.455,-.115],[.098,.080,.062]),.04);d-=.0065*Math.pow(.5+.5*Math.sin(y*105+Math.cos(Math.atan2(p[0],z))*3+noise(p[0]*16,y*16,z*16)*5),1.5);d=smax(d,-tube(p,1,[[1.44,.052,.060,0,.002],[1.50,.064,.070,0,.002],[1.56,.082,.084,0,-.010]],2),.012);return smax(d,-(Math.max(Math.abs(p[0])-.036,-(z-.02))),.02)};
  S.layer({mat:'cloth',slot:0,fn:hood,lo:[-.16,1.36,-.20],hi:[.16,1.57,.12],h:.0068,w:p=>skinW(p,'torso')});
  // лицо и волосы, хвост
  const hair=K.hairOf(H,{t:.0110,line:.070,side:-.010,nape:-.058,n:64,slick:1,top:.7,st:.8}),tail=p=>{const q=H.L(p);let d=cone(q,[0,.050,-.098],[0,.040,-.135],.018,.024);d=smin(d,cone(q,[0,.040,-.135],[0,-.050,-.160],.026,.024),.02);d=smin(d,cone(q,[0,-.050,-.160],[.006,-.150,-.150],.023,.008),.02);return d-.0035*Math.pow(.5+.5*Math.sin(Math.atan2(q[0],q[2]+.15)*9+noise(q[0]*50,q[1]*14,q[2]*50)*6),1.3)},lock=p=>{const q=H.L(p);let d=9;for(const[s,l]of[[1,1],[-1,.8]]){d=Math.min(d,smin(cone(q,[s*.040,.074,.066],[s*.066,.022,.058],.0095,.0100),cone(q,[s*.066,.022,.058],[s*.0665,-.062*l,.052],.0100,.0030),.010));d=Math.min(d,smin(cone(q,[s*.014,.080,.074],[s*.045,.052,.076],.0080,.0070),cone(q,[s*.045,.052,.076],[s*.064,.004,.064],.0070,.0024),.008))}return d-.0016*Math.pow(.5+.5*Math.sin(q[0]*620+q[2]*380+q[1]*30),1.3)};
  K.face(S,H,[hair,hood]);K.eyes(S,H,[.20,.27,.20]);const T=p=>.18+.7*noise(p[0]*120,p[1]*26,p[2]*120);
  S.layer({mat:'hair',slot:10,fn:p=>Math.min(hair(p),lock(p)),lo:[-.11,1.60,-.13],hi:[.11,1.83,.14],h:.0040,w:'Head',tone:T});S.layer({mat:'hair',slot:10,fn:tail,lo:[-.05,1.51,-.20],hi:[.05,1.78,-.05],h:.0048,w:'Head',tone:T});S.add('strap',6,place(torus(.021,.006,18,6),[0,1.739,-.095],.3,0,0),{bone:'Head'});
  K.earcups(S,H,[9,4],{x:-.004});S.add('plastic',9,tubeAlong([[-.088,1.700,.004],[-.092,1.76,-.002],[-.060,1.812,-.006],[0,1.829,-.008],[.060,1.812,-.006],[.092,1.76,-.002],[.088,1.700,.004]],.0052,7),{bone:'Head'});
  // узкая разгрузка
  for(const s of[-1,1])S.add('strap',7,band(on,[[s*.045,1.10,.15],[s*.070,1.25,.17],[s*.095,1.38,.12],[s*.100,1.44,0],[s*.070,1.36,-.13],[s*.02,1.20,-.15]],.024,.004),{hide:[hood]});S.add('strap',7,band(on,K.ring(1.165,.19,.16),.030,.0042,{loop:1}));
  K.mags(S,hang,[-.055,.020],1.165,[7,6,9],.25,.052,.110);K.radio(S,hang,.090,1.215,[9,4,11],{ant:.20});S.add('rubber',4,tubeAlong([[.090,1.27,.145],[.080,1.36,.150],[.092,1.44,.09],[.098,1.53,.055],[.094,1.64,.03]],.0028,6),{w:p=>skinW(p,'torso')});
  K.belt(S,p=>J.torso(p)-.002,7,11,{y:.965,w:.034});S.add('nylon',5,hang(rbox(.120,.075,.040,.012),.0,.975,.014,-.25));K.pouch(S,hang,-.150,.965,-.05,.066,.080,.036,[5,7,9]);
  for(const s of[-1])K.holster(S,s,[9,4],{x:-.014});for(const y of[.735,.775])S.add('strap',7,band(P.one(-1),K.legRing(-1,y),.018,.003,{loop:1}));
  // карта на бедре, наколенники
  S.add('nylon',5,place(rbox(.022,.135,.100,.008),[.186,.735,.004],0,0,.04),{bone:'thigh_l'});S.add('lens',11,place(rbox(.004,.090,.070,.002),[.199,.735,.004],0,0,.04),{bone:'thigh_l'});for(const y of[.70,.775])S.add('strap',7,band(P.one(1),K.legRing(1,y),.016,.003,{loop:1}));for(const s of[-1,1])K.kneecap(S,s,P.one(s),5,{mat:'nylon',off:.007,t:.006,strap:7});
  // знаки команд
  K.teamBand(S,p=>J.base(p)-.002,-1,.335,.040,12,0);S.add('knit',12,band(p=>hood(p)-.001,K.ring(1.50,.12,.13,-.03).slice(2,11),.022,.004),{team:0});S.layer({mat:'armor',slot:12,team:1,fn:p=>smax(K.shell(J.sleeve,.008,.004)(p),Math.max(.245-p[0],p[0]-.345,-(p[1]-1.450)),.006),lo:[.22,1.42,-.15],hi:[.37,1.54,.02],h:.006});
  return{S,meta:{pal:[['#3d3f38','#2c2b2b','#1e1e1e','#2a2523','#141414','#4a4a40','#a2541f','#232321','#2a2a28','#1a1b1c','#1d1715','#5a6a66','#a2541f'],['#2f3b47','#262a31','#1c1f23','#22242a','#121315','#3d4a57','#23756f','#1c2127','#28303a','#16191d','#191518','#4f7078','#23756f']]}};
}
