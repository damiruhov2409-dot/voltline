// SENTINEL — защитник рубежа: седой, высокий бронированный ворот, наплечники, щиток на левом предплечье, планшет на груди.
import {Sculpt,tube,ell,cone,smin,smax,gs,sm,cl,mix,noise,band,rbox,place,cyl,torus,lathe,tubeAlong,skinW} from '../sculpt.mjs';import {head} from './head.mjs';import * as K from './kit.mjs';
export default function(){
  const S=new Sculpt(),H=head({w:1.02,jaw:1.16,chin:1.14,cheek:.98,brow:1.22,nose:1.10,noseW:1.08,lip:.84,mw:1.04,eyeH:.0042,eyeT:-.6,age:1,long:1.03,adam:1,neck:1.06,skin:[.66,.47,.38],browC:[.42,.40,.38],browT:1.25,beard:.35,lipC:[.54,.34,.30],hairline:.070});
  const P=K.pantsOf({thigh:1.06,knee:1.05,calf:1.06,ankle:1.05,fold:.9}),B=K.bootsOf({h:.30,b:1.06,cap:1}),J=K.jacketOf({chest:1.06,waist:1.06,hem:1.0,hemY:.922,arm:1.05,fore:1.06,sh:.004,fold:.9});
  K.clothes(S,P,B,J,{pants:1,jacket:0,boots:3,sole:4},{hem:.90});
  const on=p=>J.torso(p)-.003,V=K.vestOf(on,{t:.015,off:.012,y0:1.02,w:.150}),hangJ=K.hanger(p=>J.torso(p)-.026),hang=K.hanger(on);
  S.layer({name:'plate',mat:'nylon',slot:5,fn:V.panel,lo:[-.19,.99,-.20],hi:[.19,1.45,.22],h:.0078});S.layer({name:'plate',mat:'nylon',slot:6,fn:V.side,lo:[-.23,1.02,-.17],hi:[.23,1.21,.17],h:.0078});
  // жёсткая грудная пластина с ребром
  S.layer({name:'plate',mat:'armor',slot:2,fn:p=>{const x=Math.abs(p[0]);return smax(K.shell(on,.034,.0065)(p),Math.max(x-.118+.35*Math.max(0,1.235-p[1]),p[1]-1.392+.30*Math.max(0,x-.05),1.165-p[1],.02-p[2]),.006)-.004*gs(x,.0,.006)},lo:[-.15,1.13,.02],hi:[.15,1.42,.23],h:.0060});
  for(const s of[-1,1]){S.add('strap',7,band(p=>J.base(p)-.012,[[s*.105,1.39,.13],[s*.108,1.46,.05],[s*.108,1.475,-.03],[s*.105,1.41,-.12]],.050,.009))}
  // ворот из двух колец и мягкая подкладка
  K.collar(S,2,{y0:1.435,y1:1.615,r:.124,flare:.020,front:.060,back:.012,open:.42,t:.0075,z:-.016});K.collar(S,7,{y0:1.440,y1:1.598,r:.110,flare:.018,front:.060,back:.012,open:.36,t:.008,mat:'knit',z:-.016});for(const s of[-1,1])S.add('metal',11,place(rbox(.018,.052,.012,.003),[s*.054,1.500,.106],0,s*.45,0),{bone:'spine_03'});
  // наплечники, щиток, наручи, набедренники
  for(const s of[-1,1]){K.pauldron(S,s,2,{r:[.092,.088,.100],t:.0065,n:2,x:-.006});K.bracer(S,s,J.sleeve,2,{x0:.545,x1:.685});K.legPlate(S,s,P.one(s),2,.625,.800,{a:.72,fx:.45,off:.014,t:.006});K.kneecap(S,s,P.one(s),2,{strap:7});K.legPlate(S,s,P.one(s),2,.300,.430,{a:.80,fx:.12,off:.016,t:.0055,straps:[.33,.41]})}
  S.layer({name:'plate',mat:'armor',slot:5,fp:1,l0:.6,fn:p=>{const x=p[0]-.605,z=p[2]+.080,y=p[1]-1.441,e=Math.hypot(Math.max(Math.abs(x)-.098,0),Math.max(Math.abs(z)-.052,0))-.022,b=.078-2.2*z*z-.8*x*x;return smax(Math.abs(y-b)-.0055,e,.005)-(Math.abs(Math.abs(z)-.030)<.004&&Math.abs(x)<.085?.0016:0)},lo:[.47,1.47,-.18],hi:[.74,1.56,.02],h:.0055,w:K.armW(1,.6)});S.add('plastic',8,place(rbox(.052,.014,.040,.005),[.605,1.528,-.080]),{fp:1,w:K.armW(1,.6)});S.add('glow',12,place(rbox(.030,.004,.005,.001),[.605,1.5365,-.080]),{fp:1,w:K.armW(1,.6)});
  // голова: короткая седая стрижка, усы и бородка, тонкая гарнитура
  const hair=K.hairOf(H,{t:.0048,line:.072,side:.004,nape:-.050,n:80,slick:1,top:1.1,st:.42}),beard=K.beardOf(H,{t:.0036}),must=P=>{const p=H.L(P),x=Math.abs(p[0]);return smax(H.fn(P)-.0058-.0022*noise(p[0]*300,p[1]*60,1),Math.max(Math.abs(p[1]+.0505+x*x*7)-.0062,x-.030,.06-p[2]),.004)};
  K.face(S,H,[beard,hair]);K.eyes(S,H,[.34,.42,.46]);const T=p=>.25+.6*noise(p[0]*150,p[1]*40,p[2]*150);S.layer({mat:'hair',slot:10,fn:hair,lo:[-.11,1.60,-.13],hi:[.11,1.83,.14],h:.0044,w:'Head',tone:T});S.layer({mat:'hair',slot:10,fn:p=>smin(beard(p),must(p),.004),lo:[-.09,1.565,-.01],hi:[.09,1.70,.140],h:.0036,w:'Head',tone:T});
  S.add('plastic',8,place(lathe([[0,-.010],[.018,-.010],[.021,-.004],[.020,.007],[0,.010]],18),[-.088,K.hc-.004,K.hz-.012],0,0,Math.PI/2),{bone:'Head'});S.add('rubber',4,tubeAlong([[-.090,1.680,.010],[-.090,1.650,.050],[-.062,1.626,.095],[-.034,1.622,.112]],.0026,6),{bone:'Head'});S.add('rubber',4,tubeAlong([[-.088,1.676,-.004],[-.094,1.62,-.03],[-.090,1.56,-.05],[-.10,1.48,-.05]],.0026,6),{w:p=>skinW(p,'head')});
  // планшет на груди, подсумки
  S.add('plastic',8,hangJ(rbox(.124,.082,.014,.006),.0,1.262,.020),{});S.add('lens',9,hangJ(place(rbox(.106,.064,.003,.001),[0,0,.0075]),.0,1.262,.020));for(let i=0;i<3;i++)S.add('glow',12,hangJ(place(rbox(.060-i*.016,.0035,.001,.0004),[-.015-i*.008,.016-i*.014,.0095]),.0,1.262,.020));
  K.mags(S,hangJ,[-.092,.092],1.120,[6,7,8],.25,.060,.105);K.pouch(S,hangJ,0,1.110,.25,.090,.085,.040,[6,7,8]);K.belt(S,p=>J.torso(p)-.002,7,11,{y:.950,w:.048});for(const x of[-.155,.155])K.pouch(S,hang,x,.945,-.06,.078,.100,.050,[6,7,8]);K.holster(S,-1,[8,4]);
  // энергоблок на спине
  S.add('plastic',8,place(rbox(.230,.240,.072,.018),[0,1.270,-.205]),{bone:'spine_03'});S.add('armor',2,place(rbox(.170,.160,.020,.008),[0,1.290,-.243]),{bone:'spine_03'});for(const x of[-.05,0,.05])S.add('metal',11,place(rbox(.028,.110,.008,.003),[x,1.290,-.255]),{bone:'spine_03'});
  K.teamBand(S,J.base,-1,.400,.034,13,0);S.add('armor',13,place(rbox(.060,.010,.004,.001),[0,1.395,-.243]),{team:0,bone:'spine_03'});S.add('rubber',4,tubeAlong([[-.080,1.38,-.205],[-.082,1.55,-.215],[-.084,1.74,-.222]],.0040,6),{team:0,bone:'spine_03'});
  K.teamBand(S,J.base,1,.400,.034,13,1);for(const s of[-1,1])S.add('armor',13,place(rbox(.010,.110,.006,.002),[s*.080,1.29,-.254]),{team:1,bone:'spine_03'});
  return{S,meta:{pal:[['#4b4a45','#35342f','#6f6a5d','#25221f','#131313','#3f3d36','#57523f','#2a2824','#1b1c1d','#0e1416','#6b6865','#8c8f92','#ffb163','#a2541f'],['#3e4a54','#2b333b','#5f7280','#20252a','#121416','#31404c','#465a68','#222a31','#181b1f','#0c1418','#64676a','#8c979f','#7fe0ff','#23756f']]}};
}
