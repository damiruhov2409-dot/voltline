// Агенты: модели из tools/blender/agents.py (анатомическое тело, ткань рассчитана физикой, снаряжение), один общий материал на агента и сторону.
// Вид детали (ткань, кордура, кожа, лицо, стекло…) хранится в вершинах; карты: _n — рельеф и затенение, _m — кромки и щели, _c — роспись лица, швы, пыль.
import * as T from 'three';import {inject} from './light.js';import {NOISE} from './tex.js';import {loadBin} from './bin.js';import {AGENTS} from '/shared/items.js';
const D={},W={},TX={},MT={},G={},U={};export const isAgent=id=>typeof id==='string'&&Object.hasOwn(AGENTS,id),ready=id=>!!D[id],meta=id=>D[id];
const LAYER=['acloth','acord','aknit','aleath','askin','gpoly','gsteel','grub'],[CL,CO,KN,LE,SK,PO,ST,RU]=[0,1,2,3,4,5,6,7];
// вид: [фактура, шероховатость, металличность, сила рельефа, цвет потёртой кромки (доля к своему), сила износа, особый вид: 1 кожа, 2 глаз, 3 стекло, 4 свечение, 5 волос]
const ROLE={cloth:[CL,1,0,.9,1.35,.35],pants:[CL,1,0,.9,1.35,.4],soft:[KN,1,0,1,1.25,.2],scarf:[KN,1,0,.9,1.2,.2],nylon:[CO,1,0,1,1.45,.5],web:[CO,.95,0,.8,1.4,.5],velcro:[KN,1,0,1.2,1.2,.2],poly:[PO,.80,0,.8,2.6,.6],poly2:[PO,.88,0,.8,2.2,.55],shell:[PO,.90,.02,.9,1.9,.75],metal:[ST,.66,1,.7,1.35,.7],rubber:[RU,1,0,.8,1.8,.4],boot:[LE,1,0,1,1.6,.7],boot2:[CO,.95,0,.9,1.5,.5],leather:[LE,.95,0,1,1.6,.7],skin:[SK,1,0,.55,1,0,1],eye:[SK,.14,0,0,1,0,2],glass:[PO,.10,.55,0,1.4,.12,3],accent:[CL,.95,0,.8,1.25,.3],mark:[PO,.85,0,.2,1,0],hair:[CL,.62,0,0,1,0,5],fur:[CL,.85,0,0,1,0,5],glow:[PO,.4,0,0,1,0,4],cap:[CL,1,0,.9,1.35,.4],foam:[RU,1,0,.7,1.3,.2]};
const IMG=new T.ImageLoader();
const layers=()=>U.w??=(async()=>{ // фактуры → два массива: цвет и затенение; рельеф, шероховатость
  const S=512,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d',{willReadFrequently:true}),px=i=>{g.drawImage(i,0,0,S,S);return g.getImageData(0,0,S,S).data},A=new Uint8Array(S*S*4*LAYER.length),B=new Uint8Array(A.length),all=await Promise.all(LAYER.flatMap(n=>['c','n','o'].map(k=>IMG.loadAsync(`/assets/tex/${n}_${k}.jpg`))));
  LAYER.forEach((_,l)=>{const[c,n,o]=[0,1,2].map(k=>px(all[l*3+k])),f=l*S*S*4;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const s=((S-1-y)*S+x)*4,d=f+(y*S+x)*4;A[d]=c[s];A[d+1]=c[s+1];A[d+2]=c[s+2];A[d+3]=o[s];B[d]=n[s];B[d+1]=n[s+1];B[d+2]=o[s+1];B[d+3]=255}});
  for(const[k,a]of[['A',A],['B',B]]){const t=new T.DataArrayTexture(a,S,S,LAYER.length);t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;U[k]={value:t}}
})();
export function need(id){
  if(!isAgent(id))return Promise.resolve(false);const TL=new T.TextureLoader();
  return W[id]??=Promise.all([loadBin(`/assets/agents/${id}.bin`),layers(),...['n','m','c'].map(k=>TL.loadAsync(`/assets/agents/${id}_${k}.webp`))]).then(([h,,n,m,c])=>{for(const t of[n,m,c])t.anisotropy=4;TX[id]={n,m,c};return D[id]=h}).catch(e=>{console.error(e);delete W[id];return false})}
const FRAG=NOISE+`
precision highp sampler2DArray;uniform sampler2DArray gA,gB;uniform sampler2D tN,tM,tC;uniform vec3 rC[25];uniform vec4 rS[25];uniform vec4 rW[25];varying vec3 vRP;varying vec3 vRN;varying vec2 vMk;flat varying float vRo;
float aAO,aRo,aMe,aK,aSt;varying vec3 vVP;vec3 aDn,aEm;vec2 aNt;
vec2 pl(vec3 p,int a){return a==0?p.zy:a==1?p.xz:p.xy;}
vec3 un(vec2 n,int a){return a==0?vec3(0.,n.y,n.x):a==1?vec3(n.x,0.,n.y):vec3(n.x,n.y,0.);}
vec3 agentSurface(){
  int ri=int(vRo+.5);vec4 s=rS[ri],w4=rW[ri];aK=w4.w;vec3 n=normalize(vRN),a=abs(n);int ly=int(s.x);float tl=ly==0?13.:ly==1?25.:ly==2?27.:ly==3?11.:ly==4?21.:ly==5?14.:ly==6?11.:18.;vec3 p=vRP*tl;
  int ma=a.x>a.y&&a.x>a.z?0:a.y>a.z?1:2,mi=a.x<a.y&&a.x<a.z?0:a.y<a.z?1:2,me=3-ma-mi;if(ma==mi){mi=(ma+1)%3;me=3-ma-mi;}
  vec3 dx=dFdx(p),dy=dFdy(p);vec2 w=pow(vec2(a[ma],a[me]),vec2(8.));w/=w.x+w.y;
  vec4 A=textureGrad(gA,vec3(pl(p,ma),s.x),pl(dx,ma),pl(dy,ma))*w.x+textureGrad(gA,vec3(pl(p,me),s.x),pl(dx,me),pl(dy,me))*w.y;
  vec4 B1=textureGrad(gB,vec3(pl(p,ma),s.x),pl(dx,ma),pl(dy,ma)),B2=textureGrad(gB,vec3(pl(p,me),s.x),pl(dx,me),pl(dy,me));
  {vec3 a=dFdx(vRP),b=dFdy(vRP),c=dFdx(vVP),d=dFdy(vVP);float l=(length(a)+length(b))/max(length(c)+length(d),1e-9),s=length(cross(a,b))/max(length(cross(c,d)),1e-14);aSt=smoothstep(.22,.55,min(l,s/max(l,.05)));}A=mix(vec4(.86,.86,.86,1.),A,aSt); // растянутая ткань: рисунок гаснет
  vec3 tn=texture2D(tN,vMk).rgb,tm=texture2D(tM,vMk).rgb,tc=texture2D(tC,vMk).rgb;
  vec3 c=rC[ri]*pow(tc/.7296,vec3(2.2))*mix(vec3(1.),pow(A.rgb,vec3(2.2))*1.32,aK==2.||aK==4.?0.:1.);float ro=(B1.z*w.x+B2.z*w.y)*s.y;aMe=s.z;aEm=vec3(0.);
  float big=.6*vn(vRP*17.)+.4*vn(vRP.zxy*39.+9.),mid=.6*vn(vRP*95.+3.)+.4*vn(vRP.yzx*210.+1.);
  if(aK==0.){c*=.88+.24*big;ro*=.93+.14*big;
    float e=smoothstep(.40,1.,tm.r*(.60+.75*big)+(mid-.5)*.55)*w4.z*smoothstep(.05,.35,tm.r);c=mix(c,s.z>.5?vec3(.62):c*w4.y+w4.y*.008,e);ro=mix(ro,ro*.75,e);
    float d=smoothstep(.10,.72,1.-tm.g)*(.55+.6*mid);c*=1.-.50*d;ro=min(1.,ro+.12*d);}
  else if(aK==2.)ro=.12;
  else if(aK==3.){c*=.85+.3*big*tm.g;ro=mix(.055,.22,smoothstep(.55,.85,mid)*.5+(1.-tm.g)*.6);}
  else if(aK==4.){aEm=c*(2.1+.5*tn.b);c*=.2;}
  else if(aK==5.){c*=(.55+.75*vMk.x)*(.8+.4*vn(vRP*vec3(900.,120.,900.)));}
  aAO=tn.b*mix(1.,A.a,.75);c*=mix(.70,1.,tn.b);aRo=clamp(ro,.045,1.);aNt=(tn.rg*2.-1.)*aSt;aDn=(un((B1.xy*2.-1.)*w.x,ma)+un((B2.xy*2.-1.)*w.y,me))*s.w*aSt;return c;
}
// рельеф развёртки и рисунок ткани, заданный в исходной позе, переносятся на согнутое тело через производные
vec3 agentNormal(vec3 N,vec3 V,float face){
  vec3 q0=dFdx(V),q1=dFdy(V);vec2 s0=dFdx(vMk),s1=dFdy(vMk);vec3 a=cross(q1,N),b=cross(N,q0),t=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;float d=max(dot(t,t),dot(u,u)),k=d>0.?inversesqrt(d):0.;vec3 r=N+(t*aNt.x+u*aNt.y)*k*face*1.15;
  vec3 rx=dFdx(vRP),ry=dFdy(vRP);float sc=1./max(length(rx)+length(ry),1e-9);rx*=sc;ry*=sc;float a1=dot(rx,rx),a2=dot(rx,ry),a3=dot(ry,ry),dt=a1*a3-a2*a2;if(abs(dt)>1e-6){float b1=dot(aDn,rx),b2=dot(aDn,ry);r+=(q0*(b1*a3-b2*a2)+q1*(b2*a1-b1*a2))*sc/dt;}
  return normalize(r);}
`;
// обычные бойцы: те же тела без имени, в простой форме своей стороны
export const STOCK=[['breach','vanguard','raven'],['sentinel','raven','vanguard']];
const DRAB=[[['#77684d','#544a3a','#5e5340','#4b4537'],['#66684a','#4f4a3b','#54543f','#45463a'],['#7d5f49','#4b443b','#5a4a3d','#453d36']],[['#54616d','#3d4650','#4a545e','#363e46'],['#4a5b60','#3c474c','#435156','#343d41'],['#5f6a73','#424a52','#505a63','#3a4148']]];
export const palette=(id,team,st)=>{const p=D[id].pal[team];if(st==null)return p;const[c,t,s,n]=DRAB[team][st];return{...p,cloth:c,pants:t,shell:s,nylon:n,web:n,cap:s,soft:t,scarf:s,glow:'#1b1d20'}};
export const needStock=()=>Promise.all([...new Set(STOCK.flat())].map(need));
function material(id,team,st){
  const h=D[id],pal=palette(id,team,st),u={gA:U.A,gB:U.B,tN:{value:TX[id].n},tM:{value:TX[id].m},tC:{value:TX[id].c},rC:{value:[]},rS:{value:[]},rW:{value:[]}};
  for(const r of h.roles){const[l,ro,me,nk,e,w,k=0]=ROLE[r],c=new T.Color(pal[r]||'#808080');u.rC.value.push(new T.Vector3(c.r,c.g,c.b));u.rS.value.push(new T.Vector4(l,ro,me,nk));u.rW.value.push(new T.Vector4(0,e,w,k))}
  const m=new T.MeshPhysicalMaterial({roughness:1,metalness:1,side:T.DoubleSide,specularIntensity:.9});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader='attribute float ro;attribute vec2 mk;varying vec3 vRP;varying vec3 vRN;varying vec2 vMk;varying vec3 vVP;flat varying float vRo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position;vRN=normal;vRo=ro;vMk=mk;').replace('#include <project_vertex>','#include <project_vertex>\nvVP=mvPosition.xyz;');
    s.fragmentShader=FRAG+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=agentSurface();').replace('#include <roughnessmap_fragment>','float roughnessFactor=aRo;').replace('#include <metalnessmap_fragment>','float metalnessFactor=aMe;').replace('#include <normal_fragment_maps>','normal=agentNormal(normal,-vViewPosition,faceDirection);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=aEm;').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=aAO;reflectedLight.indirectSpecular*=mix(1.,aAO,.8)*smoothstep(-.1,.5,aAO);')
      .replace('#include <opaque_fragment>',`{float vz=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        if(aK==1.)outgoingLight+=diffuseColor.rgb*vec3(.55,.15,.09)*(pow(vz,2.5)*.22+(1.-aAO)*.05);
        else if(aK==0.&&aMe<.5)outgoingLight+=diffuseColor.rgb*reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.02))*pow(vz,4.)*.10;}
      #include <opaque_fragment>`);inject(s)};
  m.customProgramCacheKey=()=>'agent';return m;
}
export const agentMat=(id,team,st)=>MT[id+team+(st??'')]??=material(id,team,st);
function geometry(h,L,team){ // треугольники: общие, затем стороны 0, затем стороны 1
  const n=L.n,p=h.get(L.p),nr=h.get(L.nr),P=new Float32Array(n*3),R=new Float32Array(n),B=T.BufferAttribute,g=new T.BufferGeometry();for(let i=0;i<n*3;i++)P[i]=p[i]*L.q;for(let i=0;i<n;i++)R[i]=nr[i*4+3];
  g.setAttribute('position',new B(P,3));g.setAttribute('normal',new B(nr,4,true));g.setAttribute('mk',new B(h.get(L.uv),2,true));g.setAttribute('ro',new B(R,1));g.setAttribute('skinIndex',new B(h.get(L.bi),4));g.setAttribute('skinWeight',new B(h.get(L.bw),4,true));
  const ix=h.get(L.ix),[c,a,b]=L.sets,o=team?c+a:c,k=team?b:a,I=new ix.constructor((c+k)*3);I.set(ix.subarray(0,c*3));I.set(ix.subarray(o*3,(o+k)*3),c*3);g.setIndex(new B(I,1));return g;
}
// {near,mid,far} — геометрии трёх уровней подробности
export function parts(id,team,st){const k=id+team,h=D[id];if(!h)return null;const g=G[k]??={near:geometry(h,h.lod[0],team),mid:geometry(h,h.lod[1],team),far:geometry(h,h.lod[2],team)};return{...g,m:agentMat(id,team,st)}}
// тень рисует упрощённая сетка, на экране её не видно
export const castMat=()=>MT.cast??=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
