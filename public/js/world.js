import * as T from 'three';import {mergeGeometries} from '/addons/utils/BufferGeometryUtils.js';
import {idx} from '/shared/physics.js';import {pbr,weather,tex,NOISE,litWindow} from './tex.js';import {STYLES,box} from './decor.js';import {buildLight} from './light.js';import {motes} from './motes.js';import {litter} from './litter.js';export {box};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.g=[];this.i=[]}
  quad(v,n,uv,col,gr){const b=this.p.length/3;v.forEach((q,k)=>{this.p.push(...q);this.n.push(...n);this.u.push(...uv[k]);this.c.push(col[k],col[k],col[k]);this.g.push(...gr[k])});this.i.push(b,b+1,b+2,b,b+2,b+3)}
  mesh(m){const g=new T.BufferGeometry();for(const[k,a,s]of[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3],['gr',this.g,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,s));g.setIndex(this.i);const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}}
function leafTex(kind){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=rng(kind.length*7+3);
  if(kind==='palm'){for(let i=0;i<64;i++){const y=250-i*3.9,l=112*Math.sin(Math.min(1,(i+4)/20)*1.57)*(1-Math.pow(i/64,3)*.8);for(const s of[-1,1]){g.strokeStyle=`hsl(${74+r()*22},${34+r()*18}%,${24+r()*18}%)`;g.lineWidth=3.2;g.beginPath();g.moveTo(128,y);g.quadraticCurveTo(128+s*l*.6,y-6,128+s*l,y-22+r()*10);g.stroke()}}g.strokeStyle='#8a8446';g.lineWidth=5;g.beginPath();g.moveTo(128,254);g.lineTo(128,4);g.stroke()}
  else if(kind==='pine'){for(let b=0;b<5;b++){const x0=30+b*49,y0=250;for(let i=0;i<62;i++){const t=i/62,x=x0+(128-x0)*.12*t,y=y0-t*235,l=(1-t)*30+7;for(const s of[-1,1]){g.strokeStyle=`hsl(${120+r()*30},${22+r()*14}%,${16+r()*15}%)`;g.lineWidth=2.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+s*l,y+l*.45);g.stroke()}}}}
  else for(let i=0;i<150;i++){const a=r()*6.283,d=Math.sqrt(r())*112,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,l=11+r()*11;g.save();g.translate(x,y);g.rotate(r()*6.283);const h=kind==='bloom'&&r()<.6?`hsl(${338+r()*14},${45+r()*20}%,${70+r()*16}%)`:kind==='ivy'?`hsl(${92+r()*30},${34+r()*18}%,${17+r()*19}%)`:`hsl(${78+r()*32},${32+r()*20}%,${22+r()*22}%)`;g.fillStyle=h;g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(0,-l*.62,l,0);g.quadraticCurveTo(0,l*.62,-l,0);g.fill();g.strokeStyle='rgba(0,0,0,.18)';g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke();g.restore()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const LM={};const leafMat=k=>LM[k]??=new T.MeshStandardMaterial({map:leafTex(k),alphaTest:.45,side:T.DoubleSide,roughness:.85,vertexColors:true});
// карточки листвы с нормалями «от центра» — крона освещается как объём
function foliage(cards,r){
  const p=[],n=[],u=[],c=[],ix=[],v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
  for(const[x,y,z,s,nx,ny,nz,sh=1,fix]of cards){const b=p.length/3;e.set(fix?fix[0]:(r()-.5)*2.2,fix?fix[1]:r()*6.283,fix?fix[2]:(r()-.5)*1.4);q.setFromEuler(e);const k=sh*(.78+r()*.4);for(const[a,o]of[[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(a*s,o*s,0).applyQuaternion(q);p.push(x+v.x,y+v.y,z+v.z);n.push(nx,ny,nz);u.push(a*.5+.5,o*.5+.5);c.push(k,k,k)}ix.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g;
}
const skyMat=(P,lit=1)=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color(P.sky[0])},b:{value:new T.Color(P.sky[1])},d:{value:new T.Vector3(...P.dir).normalize()},au:{value:P.aurora||0},s:{value:new T.Color(P.sun)},k:{value:lit}},vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;uniform vec3 a,b,d,s;uniform float k,au;${NOISE}
float fb(vec3 p){float q=0.,w=.5;for(int i=0;i<5;i++){q+=w*vn(p);p=p*2.07+3.1;w*=.5;}return q;}
void main(){vec3 n=normalize(v);float h=pow(clamp(n.y,0.,1.),.55);vec3 c=mix(b,a,h);float q=max(dot(n,d),0.),m0=0.;
if(n.y>.01){vec2 p=n.xz/(n.y+.12);float f=fb(vec3(p*1.15,2.)),g=fb(vec3(p*1.15+d.xz*.22,2.));float m=smoothstep(.50,.72,f)*smoothstep(.01,.16,n.y);float l=clamp(.62+(f-g)*3.2,0.,1.);vec3 cl=mix(mix(a,vec3(.62),.55)*.82,mix(vec3(1.),s,.35)*1.02,l);c=mix(c,cl,m*.82);m0=m;}
if(au>0.&&n.y>.02){vec2 p=n.xz/(n.y+.35);float w=p.x*1.1+fb(vec3(p*.9,1.))*2.6,b1=pow(max(0.,1.-abs(fract(w*.42)-.5)*2.6),3.),v1=.55+.45*vn(vec3(p.x*9.,p.y*2.,4.)),t1=smoothstep(.08,.35,n.y)*(1.-smoothstep(.55,.95,n.y));c+=au*b1*v1*t1*mix(vec3(.10,.95,.52),vec3(.42,.30,.95),smoothstep(.3,.8,n.y));vec3 sp=floor(n*210.);float st=step(.9975,h31(sp))*smoothstep(.12,.5,n.y);c+=st*.55*(1.-m0);}c+=s*(pow(q,900.)*6.*k+pow(q,60.)*.22+pow(q,6.)*.12);if(n.y<0.)c=mix(b,b*.55,smoothstep(0.,-.35,n.y));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
let ren=null,pm=null;export const setRenderer=r=>{ren=r;pm=new T.PMREMGenerator(r)};
export function buildWorld(m,scene,o={}){
  const P={...m.pal,...o.pal},root=new T.Group(),R=rng(m.W*91+m.H),ST=STYLES[m.style],lamps=[...m.lamps],LIN=m.lin;scene.add(root);
  const wp=a=>weather(pbr(a[0],a[2],{vertexColors:true}),true,a[0],a[1]),fp=a=>weather(pbr(a[0],a[2],{vertexColors:true}),false,a[0],a[1]);
  const mats={wall:wp(P.wall),wall2:wp(P.wall2),floor:fp(P.floor),roof:fp(P.roof),stair:fp(['concrete',4,P.wall[2]])},SZ={wall:P.wall[1],wall2:P.wall2[1],floor:P.floor[1],roof:P.roof[1],stair:4},G={};if(P.stair)mats.stair=fp(P.stair);(P.walls||[]).forEach((a,i)=>{mats['w'+i]=wp(a);SZ['w'+i]=a[1]});for(const q of m.wz||[])if(!mats['z_'+q[4]]){const a=P.wzm[q[4]];mats['z_'+q[4]]=wp(a);SZ['z_'+q[4]]=a[1]}if(P.inner){mats.inner=wp(P.inner);SZ.inner=P.inner[1]}for(const k in P.fl||{}){mats['f_'+k]=fp(P.fl[k]);SZ['f_'+k]=P.fl[k][1]}for(const k in mats)G[k]=new Geo();
  const fz=(x,z)=>{for(let i=(m.fz||[]).length-1;i>=0;i--){const q=m.fz[i];if(x>=q[0]&&z>=q[1]&&x<q[0]+q[2]&&z<q[1]+q[3])return'f_'+q[4]}return'floor'},CE=(x,z)=>{const i=idx(m,x,z);return i<0?99:m.c[i]};
  const H=(x,z)=>{const i=idx(m,x,z);return i<0?-6:m.h[i]},TY=(x,z)=>{const i=idx(m,x,z);return i<0?1:m.t[i]},isW=(x,z)=>TY(x,z)===1,base=(x,z)=>{const b=m.boxes.find(b=>x>=b.x&&x<b.x+b.w&&z>=b.z&&z<b.z+b.d);return b?b.y:H(x,z)};
  // материал дома зависит от его высоты: рядом стоящие дома различаются
  const wm=h=>P.walls?'w'+Math.abs(Math.round(h*31.7))%P.walls.length:Math.abs((h*10|0)%18-7)<1?'wall2':'wall';
  const wzone=(x,z)=>{for(const q of m.wz||[])if(x>=q[0]&&z>=q[1]&&x<q[0]+q[2]&&z<q[1]+q[3])return q[4];return''};
  const ao=(x,z,h)=>{let k=0;for(const[a,b]of[[0,0],[-1,0],[0,-1],[-1,-1]])if(H(x+a,z+b)>h+.6)k++;return 1-k*.17};
  for(let z=0;z<m.H;z++)for(let x=0;x<m.W;x++){
    const t=TY(x,z),h=t===2?base(x,z):H(x,z),k=t===1?'roof':t===3?'stair':fz(x,z),s=SZ[k];
    G[k].quad([[x,h,z],[x,h,z+1],[x+1,h,z+1],[x+1,h,z]],[0,1,0],[[x/s,-z/s],[x/s,-(z+1)/s],[(x+1)/s,-(z+1)/s],[(x+1)/s,-z/s]],t===1?[1,1,1,1]:[ao(x,z,h),ao(x,z+1,h),ao(x+1,z+1,h),ao(x+1,z,h)],[[9,9],[9,9],[9,9],[9,9]]);
  }
  const L={},add=(k,g)=>(L[k]??=[]).push(g),M4=new T.Matrix4(),runs=[];
  for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){
    const lines=dx?m.W:m.H,len=dx?m.H:m.W;
    for(let a=0;a<lines;a++){let cur=null;const end=()=>{if(cur)runs.push(cur);cur=null};
      for(let b=0;b<=len;b++){const x=dx?a:b,z=dx?b:a;if(b===len){end();break}
        const h=TY(x,z)===2?base(x,z):H(x,z),q=TY(x+dx,z+dz)===2?base(x+dx,z+dz):H(x+dx,z+dz);if(h<=q+.001){end();continue}
        const w=isW(x,z),nw=isW(x+dx,z+dz),ce=nw?99:CE(x+dx,z+dz),wz=m.wz&&!nw?wzone(x+dx,z+dz):'',id=idx(m,x+dx,z+dz)<0;if(id){end();continue}
        if(cur&&cur.h===h&&cur.lo===q&&cur.w===w&&cur.nw===nw&&cur.ce===ce&&cur.wz===wz)cur.n++;else{end();cur={dx,dz,a,b,n:1,h,lo:q,w,nw,ce,wz}}}
    }
  }
  for(const r of runs){
    const{dx,dz,a,b,n,h,lo}=r,pl=a+(dx+dz>0?1:0),k=r.w?(r.wz?'z_'+r.wz:r.ce<99&&mats.inner?'inner':wm(h)):'stair',s=SZ[k],flip=dx>0||dz<0;
    const pt=(t,y)=>dx?[pl,y,t]:[t,y,pl];const ys=r.w&&h-lo>1.4?[lo,lo+1.1,h]:[lo,h];
    for(let i=0;i<n;i++)for(let j=0;j+1<ys.length;j++){let t0=b+i,t1=b+i+1;if(flip)[t0,t1]=[t1,t0];const y0=ys[j],y1=ys[j+1],c0=j?1:.72,g=y=>[r.w?y-lo:9,r.nw?9:h-y],u=t=>(flip?-t:t)/s;
      G[k].quad([pt(t0,y0),pt(t1,y0),pt(t1,y1),pt(t0,y1)],[dx,0,dz],[[u(t0),y0/s],[u(t1),y0/s],[u(t1),y1/s],[u(t0),y1/s]],[c0,c0,1,1],[g(y0),g(y0),g(y1),g(y1)])}
    if(r.w)facade(r,pl);
  }
  function facade(r,pl){
    const{dx,dz,b,n,h,lo}=r,th=Math.atan2(dx,dz),cx=dx?pl:b+n/2,cz=dx?b+n/2:pl,H0=h-lo,rot=new T.Matrix4().makeRotationY(th).setPosition(cx,0,cz);
    const put=(k,g,s,y,o)=>{g.translate(s,y,o);g.applyMatrix4(rot);add(k,g)};
    if(ST){const w4=new T.Vector3();const free=s=>{for(const o of[-1.3,0,1.3]){const q=dx?[dx>0?pl:pl-1,Math.floor(cz-(dx>0?1:-1)*(s+o))]:[Math.floor(cx+(dz>0?1:-1)*(s+o)),dz>0?pl:pl-1];if(TY(q[0],q[1])!==0)return false}return true};
      return ST.facade({m,put,s0:R,n,lo,h,H0,nw:r.nw,wz:r.wz,k:wm(h),inner:r.ce<99,ceil:r.ce,free,hash:R(),P,lamp:(s,y,o,c,r,i,omni)=>{w4.set(s,y,o).applyMatrix4(rot);lamps.push({x:w4.x,y:w4.y,z:w4.z,c,r,i,omni,k:'none'})}},r)}
    if(H0<2)return;
    put('trim',box(n+.02,.3,.2,3),0,h-.12,.06);put('trim',box(n+.02,.1,.12,3),0,h-.34,.04);if(!r.nw)put('trim',box(n+.02,.42,.07,3),0,lo+.21,.02);
    if(m.id==='caravan'&&h>4.8)for(let i=0;i<n*1.25;i++)put('beam',new T.CylinderGeometry(.06,.065,.42+R()*.2,8).rotateX(Math.PI/2),(i+.5)/(n*1.25)*n-n/2,h-.72,.2);
    const inner=n-.6;if(inner<1.4)return;
    const slot=m.id==='greenhouse'?3.4:2.9,cnt=Math.max(1,Math.floor(inner/slot)),up=r.nw?lo+.55:lo+2.75;
    const free=s=>{for(const o of[-.6,.6]){const t=(dx?-dx:dz)*(s+o),q=dx?[dx>0?pl:pl-1,Math.floor(cz-(dx>0?1:-1)*(s+o))]:[Math.floor(cx+(dz>0?1:-1)*(s+o)),dz>0?pl:pl-1];if(TY(q[0],q[1])!==0)return false}return true};
    for(let i=0;i<cnt;i++){
      const s=(i+.5)/cnt*inner-inner/2,q=R();
      if(!r.nw&&q<.17&&free(s)){door(put,s,lo);if(R()<.7)put('dark',box(1.7,.07,.6),s,lo+2.45,.3);continue}
      if(h-up>1.5&&q<.80){win(put,s,up,Math.min(1.45,h-up-.55));if(h-up>4)win(put,s,up+2.5,1.35);continue}
      if(q<.88&&h>lo+3.6){const y=lo+3;put('white',box(.86,.58,.32),s,y,.2);put('dark',new T.CylinderGeometry(.22,.22,.02,18).rotateX(Math.PI/2),s-.12,y,.365);put('dark',box(.05,.05,.34),s-.3,y-.31,.17);put('dark',box(.05,.05,.34),s+.3,y-.31,.17);put('dark',new T.CylinderGeometry(.02,.02,2.2,6),s+.36,y-1.35,.05)}
      else if(!r.nw){put('dark',box(.07,.07,.42),s,lo+3.1,.21);put('dark',new T.ConeGeometry(.2,.18,14,1,true),s,lo+3,.42);put('bulb',new T.SphereGeometry(.07,10,8),s,lo+2.95,.42)}
    }
    if(!r.nw&&n>4){const s=(R()<.5?-1:1)*(n/2-.28);put('pipe',new T.CylinderGeometry(.055,.055,H0-.3,10),s,lo+H0/2-.1,.09);for(let y=lo+.6;y<h-.5;y+=1.5)put('dark',box(.17,.05,.12),s,y,.06);put('pipe',new T.CylinderGeometry(.06,.075,.2,10).rotateX(.7),s,lo+.12,.14)}
    if(!r.nw&&n>7&&R()<.6){const pts=[],y=lo+3.9+R()*.6;if(y<h-.4){for(let i=0;i<=n;i++)pts.push(new T.Vector3(i-n/2,y-(i%2?.07:0),.05));put('dark',new T.TubeGeometry(new T.CatmullRomCurve3(pts),n*3,.016,5),0,0,0)}}
    if(m.id==='greenhouse'&&!r.nw&&R()<.62){const cards=[],w=1.6+R()*Math.min(5,n*.5),s0=(R()-.5)*(n-w)*.8,top=Math.min(h,lo+2.6+R()*3);for(let i=0;i<w*46;i++){const e=(R()-.5)*w,y=lo+.1+Math.pow(R(),.8)*(top-lo)*(1-Math.abs(e/w)*.8);cards.push([s0+e,y,.05+R()*.09,.13+R()*.14,0,.25,.97,.85,[(R()-.5)*.7,(R()-.5)*.8,R()*6.28]])}put('ivy',foliage(cards,R),0,0,0)}
    if(m.id==='caravan'&&!r.nw&&n>5&&R()<.45){const w=1.1+R()*.7;put('rug',box(w,1.9,.03,2.2),(R()-.5)*(n-w-1),lo+1.75,.03)}
    if(m.id==='observatory'&&R()<.8)for(let i=0;i<n*1.6;i++){const l=.12+R()*.5;put('ice',new T.ConeGeometry(.02+l*.05,l,6).rotateX(Math.PI),(R()-.5)*n,h-.27-l/2,.13)}
  }
  function win(put,s,y,hh){
    const w=1.12,g=m.id;put(g==='observatory'&&R()<.45?'lit':'glass',box(w,hh,.03),s,y+hh/2,.015);
    for(const o of[-1,1])put('paint',box(.08,hh+.1,.1),s+o*w/2,y+hh/2,.04);for(const o of[0,1])put('paint',box(w+.1,.08,.1),s,y+hh*o,.04);put('paint',box(.05,hh,.07),s,y+hh/2,.03);put('paint',box(w,.045,.07),s,y+hh*.62,.03);
    put('trim',box(w+.36,.1,.2,3),s,y-.09,.09);put('trim',box(w+.3,.17,.12,3),s,y+hh+.13,.05);
    if((g==='shipyard'||g==='caravan')&&R()<.75)for(const o of[-1,1]){const k='shut'+(1+(s*7+y|0)%2&1);put(k,box(.54,hh+.04,.05),s+o*(w/2+.32),y+hh/2,.05);for(let j=0;j<8;j++)put(k,box(.44,.05,.03).rotateX(.5),s+o*(w/2+.32),y+.12+j*(hh-.2)/7,.085)}
    else if(R()<.35)for(let j=-3;j<=3;j++)put('dark',new T.CylinderGeometry(.012,.012,hh,6),s+j*.16,y+hh/2,.12);
    if(g==='observatory')put('snow',box(w+.34,.06,.17,2),s,y-.02,.09);
  }
  function door(put,s,y){put('trim',box(1.34,.14,.16,3),s,y+2.2,.06);for(const o of[-1,1])put('trim',box(.14,2.15,.16,3),s+o*.6,y+1.07,.06);put('doorw',box(1.06,2.13,.06,1.4),s,y+1.065,.03);for(const h of[.35,1.1,1.85])put('dark',box(1.0,.07,.02),s,y+h,.066);put('steel',new T.SphereGeometry(.035,10,8),s+.4,y+1.02,.09);put('trim',box(1.5,.08,.34,3),s,y+.04,.15)}
  for(const k in G)if(G[k].i.length)root.add(G[k].mesh(mats[k]));
  // перемычки проходов: та же кладка, каменный обвод снизу
  for(const d of m.doors){let top=LIN;const thin=d.w<d.d,s=SZ.wall,W=d.w+(thin?.16:0),D=d.d+(thin?0:.16);const g=box(W,top-d.c,D,s);g.setAttribute('gr',new T.Float32BufferAttribute(new Float32Array(48).fill(9),2));g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(72).fill(.92),3));const o=new T.Mesh(g,mats[P.inner?'inner':'wall']);o.position.set(d.x+d.w/2,(top+d.c)/2,d.z+d.d/2);o.castShadow=o.receiveShadow=true;root.add(o);
    const tr=(w,h,e,x,y,z)=>{const g=box(w,h,e,3);g.translate(x,y,z);add('trim',g)};tr(W+.1,.22,D+.1,d.x+d.w/2,d.c+.1,d.z+d.d/2);tr(W+.14,.14,D+.14,d.x+d.w/2,top+.03,d.z+d.d/2)}
  // крыши: плита от потолка до верха, проёмы световых фонарей остаются открытыми
  for(const q of m.roofs){const used=new Set(),ok=(x,z)=>x<q.x+q.w&&z<q.z+q.d&&!used.has(z*m.W+x)&&Math.abs(CE(x,z)-q.c)<.01;for(let z=q.z;z<q.z+q.d;z++)for(let x=q.x;x<q.x+q.w;x++){if(!ok(x,z))continue;let w=1,d=1;while(ok(x+w,z))w++;grow:while(true){for(let i=0;i<w;i++)if(!ok(x+i,z+d))break grow;d++}for(let j=0;j<d;j++)for(let i=0;i<w;i++)used.add((z+j)*m.W+x+i);
      add(ST?.deckOf?ST.deckOf(q):'deck',box(w,.1,d,ST?.deckS||2.4).translate(x+w/2,q.c+.05,z+d/2));add('trim',box(w,LIN-q.c-.1,d,3).translate(x+w/2,(LIN+q.c+.1)/2,z+d/2))}
    ST?.ceiling?.({add,m,P,R},q)}
  if(ST)for(const l of lamps)ST.lamp(add,l);
  // ящики, контейнеры, клумбы
  for(const b of m.boxes){
    const x=b.x+b.w/2,z=b.z+b.d/2,y=b.y,at=(k,g,px,py,pz)=>{g.translate(px,py,pz);add(k,g)};
    if(ST&&b.k&&b.k!=='crate'&&b.k!=='cont'){const al=b.w>=b.d,L=al?b.w:b.d,D=al?b.d:b.w,w4=new T.Vector3(),mt=new T.Matrix4().makeRotationY(al?(b.flip?Math.PI:0):-Math.PI/2+(b.flip?Math.PI:0)).setPosition(x,y,z);if(ST.block({m,b,L,D,h:b.h,R,P,at:(k,g,a,e,c)=>{g.translate(a,e,c);g.applyMatrix4(mt);add(k,g)},lamp:(a,e,c,col,r,i,omni)=>{w4.set(a,e,c).applyMatrix4(mt);lamps.push({x:w4.x,y:w4.y,z:w4.z,c:col,r,i,omni,k:'none'})}},b))continue}
    if(b.k==='crate'&&b.h>1.5){for(const e of[0,1])crate({...b,y:b.y+e*b.h/2,h:b.h/2},e);continue}
    if(m.id==='greenhouse'&&b.h<1){at('trim',box(b.w,b.h,b.d,3),x,y+b.h/2,z);at('trim',box(b.w+.1,.12,b.d+.1,3),x,y+b.h-.06,z);const c=[];for(let i=0;i<b.w*b.d*20;i++){const a=x+(R()-.5)*(b.w-.3),e=z+(R()-.5)*(b.d-.3);c.push([a,y+b.h+.1+R()*.22,e,.2+R()*.12,(a-x)*.4,.9,(e-z)*.4,.9])}add('leaf',foliage(c,R));continue}
    if(b.h>=1.9){const k='cont'+(b.x+b.z)%3;at(k,box(b.w-.06,b.h-.04,b.d-.06,2),x,y+b.h/2,z);for(const i of[-1,1])for(const j of[-1,1])at('contf',box(.12,b.h,.12),x+i*(b.w/2-.06),y+b.h/2,z+j*(b.d/2-.06));for(const o of[.06,b.h-.06]){for(const j of[-1,1]){at('contf',box(b.w,.12,.1),x,y+o,z+j*(b.d/2-.05));at('contf',box(.1,.12,b.d),x+j*(b.w/2-.05),y+o,z)}}at('contf',box(b.w-.1,.03,b.d-.1),x,y+b.h-.015,z)}
    else crate(b,0);
    if(m.id==='observatory')at('snow',box(b.w-.12,.05,b.d-.12,3),x,y+b.h+.012,z);
  }
  function crate(b,up){const x=b.x+b.w/2,z=b.z+b.d/2,y=b.y,at=(k,g,px,py,pz)=>{g.translate(px,py,pz);add(k,g)};
    {at('wood',box(b.w-.05,b.h-.03,b.d-.05,1.6),x,y+b.h/2,z);const t=.11;for(const i of[-1,1])for(const j of[-1,1])at('woodf',box(t,b.h,t,1.6),x+i*(b.w/2-t/2),y+b.h/2,z+j*(b.d/2-t/2));for(const o of[t/2,b.h-t/2])for(const j of[-1,1]){at('woodf',box(b.w,t,t*.8,1.6),x,y+o,z+j*(b.d/2-t*.4));at('woodf',box(t*.8,t,b.d,1.6),x+j*(b.w/2-t*.4),y+o,z)}
      for(const j of[-1,1]){const g=box(Math.hypot(b.w,b.h)*.86,t,.05,1.6);g.rotateZ(Math.atan2(b.h,b.w)*j);at('woodf',g,x,y+b.h/2,z+j*(b.d/2-.02))}for(const i of[-1,1])for(const j of[-1,1])for(const e of[0,1])at('steel',box(.17,.17,.17),x+i*(b.w/2-.08),y+(e?b.h-.08:.08),z+j*(b.d/2-.08))}
  }
  // навесы из ткани между домами: только вид, пули и гранаты проходят
  for(const[x,z,w,d,y]of m.awnings||[]){const b=H(x+(w>>1),z+(d>>1)),g=new T.PlaneGeometry(w,d,12,12).rotateX(-Math.PI/2),p=g.attributes.position,al=w>d;for(let i=0;i<p.count;i++){const u=p.getX(i)/w,v=p.getZ(i)/d;p.setY(i,-.55*(1-4*u*u)*(1-3*v*v)-.1+.05*Math.sin(u*19+z)*Math.cos(v*13+x))}const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/2.4,uv.getY(i)*d/2.4);g.computeVertexNormals();g.translate(x+w/2,b+y,z+d/2);add('awn'+(x+z)%3,g);for(const i of[-1,1])for(const j of[-1,1])add('dark',new T.CylinderGeometry(.012,.012,.7,5).rotateZ(i*.9).translate(x+w/2+i*(w/2),b+y+.1,z+d/2+j*(d/2)))}
  if(m.id==='caravan')for(const r of runs)if(r.w&&!r.nw&&r.n>3&&R()<.5){const pl=r.a+(r.dx+r.dz>0?1:0),t=r.b+.6+R()*.5,k=2+(R()*2|0);for(let i=0;i<k;i++){const s=.7+R()*.5,g=new T.LatheGeometry([[0,0],[.1,0],[.17,.12],[.19,.24],[.15,.38],[.08,.45],[.08,.5],[.105,.53],[.09,.53],[.065,.5],[.06,.44]].map(p=>new T.Vector2(p[0]*s,p[1]*s)),16),o=.24,q=t+i*.36;g.translate(r.dx?pl+r.dx*o:q,r.lo,r.dx?q:pl+r.dz*o);add('clay',g)}}
  props(m,root,H,add,R);ST?.props?.({add,m,H,R,P});
  const flat=(c,r=.7,mt=0,e={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:mt,...e}),K={
    trim:pbr('concrete',P.trim),paint:flat(P.paint[0],.6),shut0:flat(P.paint[0],.75),shut1:flat(P.paint[1],.75),dark:flat('#26282b',.55,.6),white:flat('#c9c7bf',.6,.1),steel:flat('#8b8f94',.35,.95),pipe:flat('#7d8286',.45,.7),glass:flat('#10181d',.06,.55,{envMapIntensity:1.6}),lit:flat('#33251a',.15,0,{emissive:'#ffcf96',emissiveMap:litWindow(),emissiveIntensity:2}),bulb:flat('#fff3d6',.4,0,{emissive:'#ffd9a0',emissiveIntensity:2.2}),
    doorw:pbr('wood',P.paint[1]),wood:pbr('wood','#d8c4a6'),woodf:pbr('wood','#a88b66'),cont0:pbr('metal',P.paint[0]),cont1:pbr('metal',P.paint[1]),cont2:pbr('metal',P.paint[2]),contf:flat('#3a3d3f',.6,.5),snow:pbr('snow','#fff'),ice:flat('#dff1ff',.08,.1,{transparent:true,opacity:.7}),beam:pbr('stockwood','#7b5a3c',{metalness:0}),rug:pbr('cloth','#ffffff'),awn0:pbr('cloth','#ffffff',{side:T.DoubleSide}),awn1:pbr('cloth','#b9c9c4',{side:T.DoubleSide}),awn2:pbr('fabric','#c9b083',{metalness:0,side:T.DoubleSide}),clay:pbr('adobe','#c0744a'),azure:pbr('adobe','#3f8f9c'),ivy:leafMat('ivy'),leaf:leafMat('leaf'),bloom:leafMat('bloom'),pine:leafMat('pine'),bark:pbr('stockwood','#7a6450',{metalness:0}),crane:pbr('metal','#c8742c'),tankm:pbr('metal','#c9c3b4'),domeg:flat('#a9c8c0',.08,.2,{transparent:true,opacity:.35,side:T.DoubleSide}),dish:flat('#d8dade',.5,.2,{side:T.DoubleSide}),roofb:flat('#5d6673',.4,.6),frond:leafMat('palm'),amberb:flat('#d9a441',.3,.9)};
  if(ST)Object.assign(K,{dado:pbr('plaster',P.dado||'#4f6468'),deck:pbr('metal','#5d6468')},ST.mats(P));else K.deck??=mats.roof;
  if(m.motes)root.add(motes(m));
  for(const k in L){const gs=L[k].map(g=>{const q=g.index?g.toNonIndexed():g;for(const a in q.attributes)if(!['position','normal','uv','color'].includes(a))q.deleteAttribute(a);if(!K[k].vertexColors)q.deleteAttribute('color');return q});const o=new T.Mesh(mergeGeometries(gs),K[k]);if(!K[k])throw Error('нет материала '+k);o.castShadow=!['glass','lit','ice','bulb','domeg',...(ST?.noCast||[])].includes(k);o.receiveShadow=true;root.add(o)}
  marks(m,root,H,isW);if(!o.pal)scene.userData.litter=litter(m,root,runs,{H,TY,CE,R:rng(m.W*7+m.H)});
  const sky=new T.Mesh(new T.SphereGeometry(480,32,20),skyMat(P));sky.position.set(m.W/2,0,m.H/2);root.add(sky);
  if(pm){const es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(50,24,16),skyMat(P,.15)));scene.environment=pm.fromScene(es,0,.1,100).texture;scene.environmentIntensity=o.env??.62}
  scene.fog=new T.Fog(P.fog,o.near??45,o.far??330);root.add(new T.HemisphereLight(P.hemi[0],P.hemi[1],P.hemiI));
  const sun=new T.DirectionalLight(P.sun,P.sunI),d=new T.Vector3(...P.dir).normalize();sun.target.position.set(m.W/2,0,m.H/2);sun.position.copy(sun.target.position).addScaledVector(d,90);sun.castShadow=true;const q=Math.hypot(m.W,m.H)/2;Object.assign(sun.shadow.camera,{left:-q,right:q,top:q,bottom:-q,near:1,far:200});sun.shadow.mapSize.setScalar(o.shadow||4096);sun.shadow.bias=-.0003;sun.shadow.normalBias=.05;sun.shadow.radius=o.pal?1:1.7;root.add(sun,sun.target);scene.userData.sun=sun;
  outside(m,root,P,R,ST);scene.userData.lv=buildLight(m,lamps,{sun:P.sun,sunI:P.sunI,amb:P.amb});return root;
}
// краска на полу и стенах узлов
function stencil(txt,col,arrow){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=rng(txt.charCodeAt(0));g.fillStyle=g.strokeStyle=col;g.font='800 190px "Sofia Sans Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,128,132);if(arrow){g.lineWidth=14;g.beginPath();g.moveTo(20,240);g.lineTo(236,240);g.stroke()}g.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){g.fillStyle=`rgba(0,0,0,${r()*.7})`;g.beginPath();g.arc(r()*256,r()*256,r()*3.4,0,7);g.fill()}for(const x of[-34,34]){g.fillStyle='rgba(0,0,0,.9)';if(txt==='B')g.fillRect(128+x*.55-3,20,6,220)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function marks(m,root,H,isW){
  for(const s of m.sites){
    const mt=new T.MeshStandardMaterial({map:stencil(s.n,m.id==='observatory'?'#d8862a':'#e8e2d2',1),transparent:true,opacity:.88,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}),cx=s.x+s.w/2,cz=s.z+s.d/2;
    let y=99;for(let j=s.z;j<s.z+s.d;j++)for(let i=s.x;i<s.x+s.w;i++)y=Math.min(y,H(i,j));
    const line=new T.MeshStandardMaterial({color:m.pal.accent,transparent:true,opacity:.62,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false});const seg=(w,d,x,z)=>{const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),line);o.position.set(x,y+.008,z);o.receiveShadow=true;root.add(o)};
    for(let i=0;i<s.w;i+=2){seg(1.3,.14,s.x+i+.8,s.z);seg(1.3,.14,s.x+i+.8,s.z+s.d)}for(let i=0;i<s.d;i+=2){seg(.14,1.3,s.x,s.z+i+.8);seg(.14,1.3,s.x+s.w,s.z+i+.8)}
    for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){let x=Math.floor(cx),z=Math.floor(cz),n=0;while(!isW(x,z)&&n++<22){x+=dx;z+=dz}if(n>=22)continue;const o=new T.Mesh(new T.PlaneGeometry(1.7,1.7),mt);o.position.set(dx?(dx>0?x:x+1)-dx*.075:cx,y+1.65,dz?(dz>0?z:z+1)-dz*.075:cz);o.rotation.y=Math.atan2(-dx,-dz);o.receiveShadow=true;root.add(o)}
  }
}
function props(m,root,H,add,R){
  const B=(w,h,d,s=2)=>box(w,h,d,s),cy=(a,b,h,s=12)=>new T.CylinderGeometry(a,b,h,s);
  for(const p of m.props){
    const y=H(p.x,p.z),W=new T.Matrix4().compose(new T.Vector3(p.x+.5,y-.02,p.z+.5),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p.type==='crane'?(p.x>40?2.6:.5):p.x*1.7),new T.Vector3(p.s,p.s,p.s)),A=(k,g,x=0,yy=0,z=0,rx=0,ry=0,rz=0)=>{const e=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,yy,z);g.applyMatrix4(e);g.applyMatrix4(W);add(k,g)};
    const crown=(k,list,n,cs)=>{const c=[];for(const[x,yy,z,r]of list)for(let i=0;i<n;i++){const a=R()*6.283,u=R()*2-1,q=Math.sqrt(1-u*u),rr=r*Math.cbrt(.35+.65*R()),nx=q*Math.cos(a),nz=q*Math.sin(a);c.push([x+nx*rr,yy+u*rr*.85,z+nz*rr,cs*(.8+R()*.5),nx,u*.7+.35,nz,.62+.42*(u*.5+.5)])}A(k,foliage(c,R))};
    if(p.type==='crane'){for(const s of[-1,1])for(const z of[0,1.7]){A('crane',B(.32,12,.32),s*1.4,6,z,0,0,s*.05);for(let i=0;i<5;i++)A('contf',B(.08,2.6,.08),0,1.4+i*2.3,z,0,0,s*.95)}A('tankm',B(2.8,2,2.6),0,12.8,.8);A('glass',B(2.2,.8,.06),0,13,2.12);for(const s of[-1,1]){A('crane',B(.16,.16,18),s*.35,14.1,4.4);A('crane',B(.16,.16,18),0,14.9,4.4)}for(let i=0;i<13;i++)A('crane',B(.08,.08,1.6),0,14.5,-3.4+i*1.32,i%2?.62:-.62);A('dark',cy(.03,.03,6),0,11.2,11);A('contf',B(.5,.6,.5),0,8.1,11);A('contf',B(1.7,1.2,1.7),0,14.2,-3.6)}
    if(p.type==='tank'){A('tankm',cy(2,2,4.5,28),0,2.25);A('contf',cy(.25,2.05,.8,28),0,4.9);for(const h of[.3,2.2,4.2])A('contf',new T.TorusGeometry(2.02,.06,8,32),0,h,0,Math.PI/2);A('dark',B(.05,4.8,.05),1.98,2.4,.2);A('dark',B(.05,4.8,.05),1.98,2.4,-.2);for(let i=0;i<14;i++)A('dark',B(.04,.04,.4),2,.3+i*.33)}
    if(p.type==='tree'){A('bark',cy(.13,.3,4.2),0,2.1,0,0,0,.05);for(let i=0;i<4;i++)A('bark',cy(.04,.1,2),Math.cos(i*1.6)*.55,4,Math.sin(i*1.6)*.55,Math.sin(i*1.6)*.7,0,-Math.cos(i*1.6)*.7);crown('leaf',[[0,4.9,0,1.7],[1,4.4,.5,1.2],[-1,4.5,-.5,1.2],[.1,6,-.2,1.1]],70,.42)}
    if(p.type==='bigtree'){A('bark',cy(.55,1.05,6,14),0,3);for(let i=0;i<6;i++){const a=i*1.047;A('bark',cy(.12,.34,3.8,8),Math.cos(a)*1.3,6.2,Math.sin(a)*1.3,Math.sin(a)*.85,0,-Math.cos(a)*.85)}const l=[];for(let i=0;i<7;i++){const a=i*.9;l.push([Math.cos(a)*2.9,7.6+(i%3)*.7,Math.sin(a)*2.9,1.9])}crown('leaf',l,120,.5);crown('bloom',[...l,[0,9.6,0,2.3]],46,.42)}
    if(p.type==='pine'){A('bark',cy(.08,.2,6),0,3);const c=[];for(let l=0;l<11;l++){const yy=1.3+l*.47,rr=1.75*(1-l/11.5);const n=7+(11-l);for(let i=0;i<n;i++){const a=i/n*6.283+l;c.push([Math.cos(a)*rr*.55,yy,Math.sin(a)*rr*.55,rr*.62+.12,Math.cos(a)*.7,.6,Math.sin(a)*.7,.8+l*.03,[-1.15,-a+Math.PI/2+Math.PI,0]])}}A('pine',foliage(c,R));for(let l=0;l<5;l++)A('snow',new T.ConeGeometry(1.15-l*.2,.3,10,1,true),0,2.2+l*1.0)}
    if(p.type==='palm'){let x=0,yy=0,z=0;for(let i=0;i<9;i++){const g=cy(.13-i*.007,.17-i*.007,.78,10);A('bark',g,x,yy+.38,z,.035*i*.4,0,-.03*i);x+=.035*i;yy+=.72}for(let i=0;i<13;i++){const a=i/13*6.283+R()*.3,l=2.1+R()*.6,g=new T.PlaneGeometry(.85,l,2,8),q=g.attributes.position,n=g.attributes.normal,c=[];for(let k=0;k<q.count;k++){const t=(q.getY(k)+l/2)/l,s=q.getX(k),dr=(R()<2?1:1)*(.55*t-1.25*t*t)*(i%2?1:.75)+.12;q.setXYZ(k,s,dr*1.25-Math.abs(s)*.28,t*l*.92);n.setXYZ(k,s*.6,.9,.2);c.push(.95,.95,.9)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));A('frond',g,x,yy,z,0,a,0)}}
    if(p.type==='tower'){for(const h of[0,1.1])A('trim',B(5.3,.18,5.3,3),0,h*2+.05);for(const s of[-1,1])for(const z of[-1,1])A('trim',B(.7,2.4,.7,3),s*1.9,1.2,z*1.9);A('trim',B(4.8,.3,4.8,3),0,2.5);A('azure',new T.SphereGeometry(2,32,14,0,6.3,0,1.57),0,2.6);A('steel',cy(.03,.06,1.1),0,5);A('amberb',new T.SphereGeometry(.13,12,8),0,5.5)}
    if(p.type==='cupola'){A('trim',cy(1.5,1.6,.7,24),0,.35);A(p.x%2?'azure':'white',new T.SphereGeometry(1.45,28,12,0,6.3,0,1.57),0,.7);A('steel',cy(.02,.04,.6),0,2.4)}
    if(p.type==='watertank'){for(const s of[-1,1])for(const z of[-1,1])A('beam',B(.14,2.4,.14),s*.8,1.2,z*.8,z*.05,0,-s*.05);A('beam',B(2,.1,2),0,2.4);A('tankm',cy(.95,.95,1.5,22),0,3.2);A('contf',cy(.1,1,.4,22),0,4.1)}
    if(p.type==='dome'){A('domeg',new T.SphereGeometry(6,28,12,0,6.3,0,1.57));for(let i=0;i<9;i++)A('white',new T.TorusGeometry(6.03,.05,6,40,Math.PI),0,0,0,0,i*.349,0);for(const h of[.35,.75,1.1])A('white',new T.TorusGeometry(6.03*Math.cos(h),.045,6,48),0,6.03*Math.sin(h),0,Math.PI/2);A('trim',cy(6.2,6.2,.5,36),0,.2)}
    if(p.type==='dish'){A('trim',cy(.5,.9,2.6,16),0,1.3);A('contf',cy(.35,.45,1.4,16),0,3);const g=new T.SphereGeometry(3.2,32,12,0,6.3,0,.9).translate(0,-3.2,0).rotateX(Math.PI);A('dish',g,0,4.1,0,.75,0,0);A('dark',cy(.04,.04,2.5,8),0,5,.95,.75);A('white',cy(.16,.16,.3,12),0,5.9,1.8,.75)}
    if(p.type==='scope'){A('trim',cy(2.7,2.9,2,28),0,1);for(let i=0;i<8;i++)A('lit',B(.4,.6,.06),Math.sin(i*.785)*2.8,1.2,Math.cos(i*.785)*2.8,0,i*.785);A('roofb',new T.SphereGeometry(2.7,32,14,.25,5.8,0,1.57),0,2);A('tankm',cy(.72,.6,5,20),.9,4.2,.9,.7,0,-.7);A('glass',cy(.66,.66,.06,20),2.5,6,2.3,.7,0,-.7);A('contf',new T.TorusGeometry(2.72,.09,8,40),0,2,0,Math.PI/2)}
  }
}
function outside(m,root,P,R,ST){
  const sz=900,sg=130,g=new T.PlaneGeometry(sz,sz,sg,sg).rotateX(-Math.PI/2),p=g.attributes.position,c=[],col=new T.Color(),nz=(x,z)=>Math.sin(x*.021+3)*Math.cos(z*.017)+.5*Math.sin(x*.051+z*.043)+.27*Math.sin(x*.12-z*.09)+.14*Math.cos(x*.23+z*.19),amp={shipyard:9,greenhouse:26,observatory:95,caravan:20}[m.id]??P.hills??9;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.max(0,Math.hypot(x,z)-68)/170,q=nz(x,z),h=-6.2+Math.min(1.5,d*d)*amp*(.62+.5*q)+(d>0?q*2:0);p.setY(i,h);
    if(P.ground)col.set(P.ground[0]).lerp(new T.Color(P.ground[1]),Math.min(1,Math.max(0,.5+.5*Math.sin(x*.05+z*.031+h*.2))));else if(m.id==='caravan')col.set('#dcbf8b').lerp(new T.Color('#a87c50'),Math.min(1,Math.max(0,(h-4)/18)));else if(m.id==='shipyard')col.set('#b7a684').lerp(new T.Color('#7e8268'),Math.min(1,Math.max(0,h/9)));else if(m.id==='greenhouse')col.set('#6f7d54').lerp(new T.Color('#4c6045'),.5+.5*Math.sin(x*.13+z*.07));else col.set('#eef1f7').lerp(new T.Color('#6f7280'),Math.min(.85,Math.max(0,Math.abs(Math.sin(x*.09+z*.05+h*.12))-.45)*1.9));c.push(col.r,col.g,col.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();const o=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));o.position.set(m.W/2,0,m.H/2);root.add(o);
  if(ST){const L={},add=(k,g)=>(L[k]??=[]).push(g);ST.skyline({add,m,P,R});const K={...ST.mats(P),...ST.far(P)};for(const k in L){const q=new T.Mesh(mergeGeometries(L[k].map(g=>{const e=g.index?g.toNonIndexed():g;for(const a in e.attributes)if(!['position','normal','uv'].includes(a))e.deleteAttribute(a);return e})),K[k]);root.add(q)}}
  else if(m.id!=='observatory'){const wl=[],rf=[];for(let i=0;i<54;i++){const a=i/54*6.283+R()*.08,d=78+R()*70,h=7+R()*12,w=8+R()*12,e=8+R()*10,x=m.W/2+Math.cos(a)*d,z=m.H/2+Math.sin(a)*d;wl.push(box(w,h+8,e,P.wall[1]*1.6).rotateY(R()*.6).translate(x,h/2-8,z));rf.push(box(w+.5,.5,e+.5,4).translate(x,h-4,z))}const A=new T.Mesh(mergeGeometries(wl),pbr(P.wall[0],P.wall[2])),B=new T.Mesh(mergeGeometries(rf),pbr('concrete',P.trim));root.add(A,B)}
}
