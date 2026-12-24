// Общий крой для агентов: брюки, ботинки, куртки, броня, шлемы, волосы, очки. Каждый агент собирает из этого свой силуэт.
import {tube,folds,cone,ell,sph,box,rot,smin,smax,gs,sm,cl,mix,noise,band,rbox,place,cyl,torus,lathe,tubeAlong,skinW,drop,grad,nrm,add,sub,len} from '../sculpt.mjs';import {eyeball,lids} from './head.mjs';
export const mir=p=>[Math.abs(p[0]),p[1],p[2]];
export function pantsOf(o={}){
  const th=o.thigh??1,kn=o.knee??1,ca=o.calf??1,an=o.ankle??1,hp=o.hip??1,c=k=>.089+Math.max(0,k-1)*.045,S=[[.10,.047*an,.052*an,.089,-.026],[.20,.056*an,.064*an,.089,-.016],[.34,.066*ca,.076*ca,c(ca),-.014],[.46,.063*kn,.068*kn,c(kn),-.004],[.53,.066*kn,.073*kn,c(kn),.006],[.64,.077*th,.084*th,c(th),.004],[.80,.092*th,.101*th,.092+(th-1)*.03,-.002],[.92,.098*th,.112*th,.094,-.004]];
  const leg=p=>tube(mir(p),1,S,o.pw||2.3),hip=p=>tube(p,1,[[.80,.095,.095,0,-.004],[.86,.150*hp,.112*hp,0,-.006],[.94,.166*hp,.118*hp,0,-.006],[1.02,.156*hp,.110,0,.002],[1.06,.150*hp,.106,0,.004]],2.5),fn=p=>smin(leg(p),hip(p),.045)+folds(p,o.fold??1.05,o);
  const one=s=>p=>{const x=p[0]*s;return x<.004?leg([.004,p[1],p[2]])+.05+.004-x:leg(p)};return{leg,fn,one}}
export function bootsOf(o={}){
  const h=o.h??.30,b=o.b??1,fn=p=>{const q=[Math.abs(p[0])-.089,p[1],p[2]];let d=tube(q,1,[[.045,.050*b,.060*b,0,-.024],[.11,.053*b,.061*b,0,-.024],[mix(.11,h,.52),.060*b,.068*b,0,-.017],[h-.015,.069*b,.078*b,0,-.013],[h,.068*b,.077*b,0,-.013]],2.2);d=smin(d,ell(q,[0,.052,.060],[.049*b,.046*b,.115]),.045);d=smin(d,ell(q,[0,.045,-.045],[.043*b,.045,.048]),.03);d=smax(d,-(p[1]-.010),.008);if(o.cap)d=smin(d,ell(q,[0,.040,.105],[.050*b,.040*b,.070]),.006);const e=gs(p[1],.125,.03)+gs(p[1],.185,.03)*.6;return d-(o.soft??.0028)*e*Math.pow(.5+.5*Math.sin(p[1]*185+q[2]*26+noise(q[0]*20,p[1]*18,q[2]*20)*5),1.4)};
  const sole=p=>{const q=[Math.abs(p[0])-.089,p[1],p[2]],w=(.047+.006*gs(q[2],.095,.05)-.006*gs(q[2],.02,.04))*b,d=Math.hypot(Math.max(Math.abs(q[0])-w+.02,0),Math.max(q[2]-.136,-.056-q[2],0))-.022,t=o.sole??.013;return Math.max(d,Math.abs(p[1]-t+.001)-t)-.002};return{fn,sole,h}}
export function jacketOf(o={}){
  const c=o.chest??1,w=o.waist??1,h=o.hem??1,hy=o.hemY??.865,a=o.arm??1,f=o.fore??a,sh=o.sh??0,e=o.end??.735,nk=o.neck??1;
  const T=[[hy,.196*h,.142*h,0,-.004],[Math.max(hy+.05,.94),.184*mix(h,w,.4),.134*mix(h,w,.4),0,-.004],[1.02,.158*w,.115*w,0,.002],[1.12,.155*w,.115*w,0,.008],[1.24,.169*c,.126*c,0,.012+(o.bust||0)*.012],[1.34,.177*c,.132*c,0,.010+(o.bust||0)*.004],[1.42,.151*c,.116*c,0,-.004],[1.475,.092*nk,.086*nk,0,-.014],[1.51,.070*nk,.074*nk,0,-.010]];
  const torso=p=>{let d=tube(p,1,T,o.pw||2.35);if(o.bust)d=smin(d,ell(mir(p),[.068,1.285,.095],[.058,.062,.052]),.05);return d},sleeve=p=>tube(mir(p),0,[[.12,.070*a,.072*a,1.432,-.030],[.19,.076*a+sh,.074*a+sh,1.432+sh*.5,-.052],[.28,.062*a,.063*a,1.439,-.064],[.40,.053*a,.054*a,1.441,-.068],[.47,.051*a,.053*a,1.441,-.070],[.56,.052*f,.052*f,1.441,-.069],[.66,.045*f,.046*f,1.441,-.067],[e,.037*f,.039*f,1.441,-.065]],2);
  const base=p=>smin(torso(p),sleeve(p),.055),fn=p=>base(p)+folds(p,o.fold??1.05,o);return{torso,sleeve,base,fn}}
// пути для ремней
export const ring=(y,rx=.20,rz=.16,z=0,n=12)=>[...Array(n).keys()].map(i=>{const a=i/n*Math.PI*2;return[Math.sin(a)*rx,y,Math.cos(a)*rz+z]});
export const armRing=(s,x,r=.08)=>[...Array(10).keys()].map(i=>{const a=i/10*Math.PI*2*s;return[s*x,1.441+Math.cos(a)*r,-.066+Math.sin(a)*r]});
export const legRing=(s,y,r=.088)=>[...Array(10).keys()].map(i=>{const a=i/10*Math.PI*2*s;return[s*.091+Math.cos(a)*Math.min(r,.078),y,-.005+Math.sin(a)*r]});
export const armW=(s,x)=>{const w=[[skinW([s*x,1.441,-.066])[0][0],1]];return()=>w};
// подвес предметов на поверхность одежды
export const hanger=on=>(g,x,y,off=0,z=.25,rz=0)=>{const p=drop(on,[x,y,z],off),n=nrm(grad(on,p,.02));return place(place(g,[0,0,0],0,0,rz),p,-Math.asin(cl(n[1],-1,1)),Math.atan2(n[0],n[2]),0)};
export const shell=(fn,off,t)=>p=>Math.abs(fn(p)-off)-t;
// подсумок: корпус, клапан, застёжка
export function pouch(S,hang,x,y,z,w,h,d,c=[7,8,9],o={}){S.add('nylon',c[0],hang(rbox(w,h,d,.008),x,y,d*.42,z),o);S.add('nylon',c[1],hang(place(rbox(w*1.04,h*.36,d*1.10,.007),[0,h*.34,0]),x,y,d*.44,z),o);S.add('plastic',c[2],hang(place(rbox(w*.30,.012,.006,.002),[0,h*.12,d*.55]),x,y,d*.44,z),o)}
export function mags(S,hang,xs,y,c,z=.25,w=.066,h=.120){for(const x of xs){S.add('nylon',c[0],hang(rbox(w+.006,h*.74,.032,.007),x,y-.012,.013,z));S.add('plastic',c[2],hang(place(rbox(w*.82,h*.34,.022,.004),[0,h*.44,-.002]),x,y,.013,z));S.add('strap',c[1],hang(place(rbox(.018,h*.60,.005,.002),[0,h*.22,.018]),x,y,.013,z))}}
// бронежилет: передняя и задняя панели, боковины
export function vestOf(on,o={}){const t=o.t??.013,off=o.off??.010,y0=o.y0??1.035,y1=o.y1??1.415,w=o.w??.142,fr=shell(on,off,t);return{panel:p=>{const a=mir(p),d=smax(fr(p),Math.max(a[0]-(w-.040*sm(1.29,1.40,p[1])+.010*sm(1.2,1.06,p[1])),p[1]-y1+(p[2]>0?.035*gs(p[0],0,.075):0),y0-p[1]),.012);return Math.max(d,.028-Math.abs(p[2]))},side:p=>smax(shell(on,off-.003,t*.62)(p),Math.max(Math.abs(p[1]-(o.cy??1.115))-(o.ch??.068),Math.abs(p[2])-.115),.008)}}
// ---------- голова
export const hc=1.692,hz=.018;
export function eyes(S,H,iris){for(const s of[-1,1]){const e=eyeball(H,s,iris);S.add('eye',0,e.g,{rgb:e.rgb,bone:'Head',flat:1,l0:1});const l=lids(H,s);S.add('skin',0,l.g,{rgb:l.rgb,bone:'Head',l0:1,name:'lids'})}}
export function face(S,H,hide,o={}){S.layer({name:'face',l0:.70,l1:.12,mat:'skin',rgb:H.col,fn:H.fn,lo:[-.105,o.y0??1.44,-.12],hi:[.105,1.83,.15],h:.0026,w:'head',hide,under:o.under??.0012})}
// волосы: шапка по черепу с прядями; line — высота линии волос спереди, side — над ухом, nape — на затылке
export function hairOf(H,o={}){
  const t=o.t??.012,fr=o.line??.060,sd=o.side??.004,np=o.nape??-.055,n=o.n??46;
  return P=>{const p=H.L(P),a=mir(p),ang=Math.atan2(p[0],p[2]+.02),fl=o.slick?Math.atan2(p[0],p[1]-.02)*n*.42+p[2]*9:ang*n*.5+p[1]*24,st=(Math.pow(.5+.5*Math.sin(fl*2.1+noise(p[0]*36,p[1]*30,p[2]*36)*7),1.3)*.0042+(noise(p[0]*90,p[1]*50,p[2]*90)-.5)*.0018)*(o.st??1);
    const temple=sm(.030,.070,a[0]),front=sm(-.005,.045,p[2]),back=sm(-.02,-.075,p[2]),edge=mix(mix(sd,fr-.022*temple,front),np,back)+(noise(p[0]*60,3,p[2]*60)-.5)*.008;
    const vol=t*(o.top?(1+o.top*sm(.05,.11,p[1])):1)*(o.sideT!=null?mix(1,o.sideT,sm(.10,.04,p[1])*sm(.03,.06,a[0])):1)*(o.quiff?1+o.quiff*sm(.02,.07,p[2])*sm(.05,.09,p[1]):1);
    let d=H.skull(P)-vol-st;d=smax(d,(edge-p[1])*.8,.006);d=smax(d,-ell(a,[.0775*H.q.w,-.004,-.012],[.012,.030,.020]),.004);if(o.extra)d=o.extra(d,p,P,a);return d}}
export const beardOf=(H,o={})=>P=>{const p=H.L(P),a=mir(p),ly=-.0640*H.q.long,st=(noise(p[0]*170,p[1]*70,p[2]*170)-.4)*.006+Math.pow(.5+.5*Math.sin(p[0]*330+p[1]*60+noise(p[0]*50,p[1]*40,p[2]*50)*7),1.4)*.003;let t=(o.t??.007)*(1+.9*sm(-.07,-.105,p[1]));
  let m=Math.max((p[1]-mix(-.046,-.012,sm(.045,.068,a[0]))),(-.008-p[2])+.0);m=smax(m,-(Math.hypot(a[0]*.62,(p[1]-ly)*1.0)-.0125),.003);if(o.goatee)m=Math.max(m,a[0]-.030);m=Math.max(m,1.572-P[1]);return smax(H.fn(P)-t-st,m,.006)};
// ушанка/шапка/балаклава: ровная ткань по голове
export const wrapHead=(H,off,o={})=>P=>H.skull(P)-off-(o.f??.0024)*Math.pow(.5+.5*Math.sin((P[1]+Math.abs(P[0])*.4)*(o.k??330)+noise(P[0]*40,P[1]*30,P[2]*30)*4),1.6);
// шлем: оболочка с вырезом; hi — высокий вырез у уха
export function helmetOf(H,o={}){
  const g=o.g??0,out=P=>{const a=mir(H.L(P));let d=ell(a,[0,.030,-.012],[.1000+g,.1090+g,.1200+g]);if(o.ridge)d=smin(d,box(rot(a,[0,.128,-.010]),[.012,.012,.075],.010),.03);return d};
  const br=o.brow??.052,ear=o.ear??.012,bk=o.back??-.050,cut=p=>{const a=Math.abs(Math.atan2(p[0],p[2]+.012));return a<.95?mix(br,br-.004,a/.95):a<1.35?mix(br-.004,ear,sm(.95,1.35,a)):a<1.9?ear:mix(ear,bk,sm(1.9,2.35,a))};
  const fn=P=>{const p=H.L(P);let d=out(P);d=smax(d,-(ell(mir(p),[0,.028,-.012],[.0890+g*.6,.0985+g*.6,.1080+g*.6])),.004);d=smax(d,(cut(p)-p[1])*.85,.006);if(o.groove)d+=.0016*o.groove(p);return d};
  const rim=[...Array(40).keys()].map(i=>{const a=i/40*Math.PI*2-Math.PI,p=[Math.sin(a)*.1,0,Math.cos(a)*.12-.012];return[p[0]*1.05,hc+cut(p)+.005,p[2]*1.05+hz]});return{fn,out,rim,cut}}
export const earcups=(S,H,c,o={})=>{for(const s of[-1,1]){const x=s*(.092+(o.x||0));S.add('plastic',c[0],place(lathe([[0,-.014],[.028,-.014],[.033,-.008],[.034,.006],[.028,.013],[.012,.017],[0,.017]],22),[x,hc-.004,hz-.012],0,0,-s*Math.PI/2,[1,1,1.0]),{bone:'Head'});S.add('leather',c[1],place(torus(.026,.0085,22,7),[x-s*.015,hc-.004,hz-.012],0,Math.PI/2,0),{bone:'Head'})}if(o.mic!==0)S.add('rubber',c[1],tubeAlong([[.100,hc-.018,hz+.005],[.098,hc-.050,hz+.045],[.070,hc-.074,hz+.090],[.036,hc-.076,hz+.106]],.0028,6),{bone:'Head'}),S.add('plastic',c[0],place(rbox(.020,.012,.010,.004),[.032,hc-.076,hz+.106],0,.3,0),{bone:'Head'})};
// очки: оправа и линза одной кривизны, y — смещение по высоте, tilt — наклон
export function goggles(S,H,o={}){
  const y=o.y??.004,z=o.z??0,w=o.w??.066,h=o.h??.027,til=o.tilt||0,L=P=>{const p=H.L(P);return rot(p,[0,y,z],til)},sur=p=>ell(p,[0,0,-.004],[.094,.120,.112]),msk=p=>{const x=Math.abs(p[0]),k=.018*gs(p[0],0,.016)*sm(.002,-.01,p[1])*(o.nose??1);return Math.hypot(Math.max(x-w+.018,0),Math.max(Math.abs(p[1])-h+.018,0))-.018+k};
  S.layer({mat:o.fmat||'rubber',slot:o.c?.[0]??9,fn:P=>{const p=L(P),m=msk(p);return smax(smax(Math.abs(sur(p)+.002)-.0095,m-.0075,.004),-(m+.0005),.002)+(p[2]<0?.1:0)},lo:[-.10,hc+y-.055,hz-.01],hi:[.10,hc+y+.055,hz+.145],h:.0044,w:'Head',l0:.6,solid:false});
  S.layer({mat:'lens',slot:o.c?.[1]??10,fn:P=>{const p=L(P);return Math.max(sur(p)-.0032,-(sur(p)+.0120),msk(p)-.002)+(p[2]<0?.1:0)},lo:[-.085,hc+y-.050,hz+.01],hi:[.085,hc+y+.050,hz+.145],h:.0050,w:'Head',l0:.6,solid:false})}
export const teamBand=(S,on,s,x,w,slot,t)=>S.add('knit',slot,band(on,armRing(s,x),w,.004,{loop:1}),{team:t,rigid:1,fp:x>.33});
// ---------- одежда слоями: брюки, ботинки, куртка
export function clothes(S,p,b,j,c,o={}){
  S.layer({mat:o.pm||'cloth',slot:c.pants,fn:p.fn,lo:[-.23,.10,-.17],hi:[.23,1.07,.17],h:.0095,hide:[j.base,b.fn]});
  S.layer({mat:o.jm||'cloth',slot:c.jacket,fp:1,l0:.55,fn:j.fn,lo:[-.76,o.hem??.80,-.20],hi:[.76,1.60,.22],h:.0092,hide:o.jhide||[]});
  S.layer({mat:o.bm||'leather',slot:c.boots,fn:b.fn,lo:[-.18,-.005,-.13],hi:[.18,b.h+.012,.20],h:.0075});S.layer({mat:'rubber',slot:c.sole,fn:b.sole,lo:[-.17,-.006,-.10],hi:[.17,.05,.19],h:.006,solid:false});
  for(const s of[-1,1])for(let i=0;i<(o.laces??4);i++){const y=.115+i*(b.h-.13)/5;S.add('strap',c.lace??c.sole,band(b.fn,[[s*.089-.026,y+.004,.10],[s*.089,y-.003,.12],[s*.089+.026,y+.004,.10]],.008,.0022))}}
const HB=(s,n,k)=>()=>{const e=s>0?'_l':'_r';return k};
import {BI} from '../sculpt.mjs';
export const bone2=(a,b,k)=>()=>[[BI[a],1-k],[BI[b],k]];
export const side=s=>s>0?'_l':'_r';
// наплечник: чаша на внешней стороне плеча
export function pauldron(S,s,slot,o={}){const C=[s*(.228+(o.x||0)),1.452,-.058],R=o.r||[.082,.078,.088],t=o.t??.006,w=()=>[[BI['upperarm'+side(s)],.72],[BI['clavicle'+side(s)],.28]];
  for(let i=0;i<(o.n||1);i++){const q=[C[0]+s*i*.042,C[1]-i*.004,C[2]],k=1-i*.10;S.layer({name:'plate',mat:o.mat||'armor',slot,fn:p=>{const e=[p[0]-q[0],p[1]-q[1],p[2]-q[2]],d=Math.abs(ell(e,[0,0,0],R.map(v=>v*k)))-t;return smax(smax(d,(o.cut??.004)-e[1],.005),Math.max(-s*e[0]-.052*k,s*e[0]-.066*k),.008)},lo:[q[0]-.11,1.42,-.17],hi:[q[0]+.11,1.56,.06],h:.0062,w})}}
// накладка предплечья на внешней стороне; от первого лица тоже видна
export function bracer(S,s,sleeve,slot,o={}){const x0=o.x0??.535,x1=o.x1??.700,w=armW(s,.6);S.layer({name:'plate',mat:o.mat||'armor',slot,fp:1,l0:.6,fn:p=>{const x=p[0]*s,y=p[1]-1.441,z=p[2]+.067;return smax(shell(sleeve,o.off??.009,o.t??.005)(p),Math.max(x0-x,x-x1,-(y*.92-z*.30)-(o.w??-.004)),.007)},lo:[Math.min(s*x0,s*x1)-.02,1.38,-.15],hi:[Math.max(s*x0,s*x1)+.02,1.53,.02],h:.0055,w});
  for(const x of[x0+.022,x1-.022])S.add('strap',o.strap??7,band(sleeve,armRing(s,x),.016,.003,{loop:1}),{fp:1,w})}
export function legPlate(S,s,leg,slot,y0,y1,o={}){const w=o.w||.060,fx=o.fx??.35;S.layer({name:'plate',mat:o.mat||'armor',slot,fn:p=>{const x=(p[0]*s-.091),a=Math.atan2(x,p[2]+.004),m=Math.max(Math.abs(a-fx)-(o.a??.85),p[1]-y1+(o.peak||0)*Math.abs(a-fx),y0-p[1]);return smax(shell(leg,o.off??.012,o.t??.006)(p),m*.07+(m>0?m*.02:0)+(Math.max(p[1]-y1,y0-p[1])>0?Math.max(p[1]-y1,y0-p[1]):0),.006)+(p[0]*s<.01?.05:0)},lo:[Math.min(s*.0,s*.20),y0-.02,-.13],hi:[Math.max(s*.0,s*.20),y1+.02,.15],h:.0062});
  for(const y of o.straps||[y0+.03,y1-.03])S.add('strap',o.strap??7,band(leg,legRing(s,y),.018,.003,{loop:1}))}
export function kneecap(S,s,leg,slot,o={}){legPlate(S,s,leg,slot,.470,.590,{fx:0,a:.95,off:.016,t:.007,straps:[.490,.570],...o})}
// стойка воротника: кольцо вокруг шеи, спереди вырез
export function collar(S,slot,o={}){const y0=o.y0??1.44,y1=o.y1??1.60,r=o.r??.105,f=o.flare??.02,z=o.z??-.012;S.layer({name:'plate',mat:o.mat||'armor',slot,w:o.w||'spine_03',fn:p=>{const k=cl((p[1]-y0)/(y1-y0)),R=r+f*k,x=p[0],zz=p[2]-z,q=Math.hypot(x,zz*1.0),a=Math.abs(Math.atan2(x,zz)),top=y1-(o.front??.05)*sm(1.1,.35,a)+(o.back??0)*sm(2.1,2.9,a);return smax(Math.abs(q-R)-(o.t??.006),Math.max(y0-p[1],p[1]-top,(o.open??.45)-a>0?((o.open??.45)-a)*R:-1),.006)},lo:[-.19,y0-.02,-.20],hi:[.19,y1+(o.back||0)+.02,.17],h:o.h??.0068})}
export function radio(S,hang,x,y,c,o={}){S.add('plastic',c[0],hang(rbox(.044,.092,.026,.007),x,y,.018),o);S.add('plastic',c[1],hang(place(cyl(.007,.022,12),[-.010,.056,0]),x,y,.018),o);S.add('rubber',c[1],hang(place(cyl(.0036,o.ant??.13,8),[.012,.045+(o.ant??.13)/2,0]),x,y,.018),o);S.add('metal',c[2]??c[1],hang(place(rbox(.028,.018,.003,.001),[0,.018,.014]),x,y,.018),o)}
export function holster(S,s,c,o={}){const b='thigh'+side(s);S.add('plastic',c[0],place(rbox(.034,.150,.066,.012),[s*(.198+(o.x||0)),.780,-.004],0,0,s*.05),{bone:b});S.add('plastic',c[1],place(rbox(.027,.062,.034,.008),[s*(.203+(o.x||0)),.868,-.018],.18,0,s*.05),{bone:b})}
export function belt(S,on,slot,buckle,o={}){S.add('strap',slot,band(p=>on(p)-.002,ring(o.y??.965,.21,.17),o.w??.042,.005,{loop:1}));S.add('metal',buckle,hanger(on)(rbox(.050,.036,.008,.003),0,(o.y??.965),.006))}
