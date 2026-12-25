import * as T from 'three';import {inject} from './light.js';
const L=new T.TextureLoader(),C={};
const one=(n,k)=>{const t=L.load(`/assets/tex/${n}_${k}.jpg`);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(k==='c')t.colorSpace=T.SRGBColorSpace;return t};
export const tex=n=>C[n]??={map:one(n,'c'),normalMap:one(n,'n'),orm:one(n,'o')};
export const preload=ns=>Promise.all(ns.flatMap(n=>Object.values(tex(n))).map(t=>new Promise(r=>{const f=()=>t.image?.complete?r():setTimeout(f,30);f()})));
export const pbr=(n,color='#fff',o={})=>{const t=tex(n);return new T.MeshStandardMaterial({color,map:t.map,normalMap:t.normalMap,roughnessMap:t.orm,metalnessMap:t.orm,aoMap:t.orm,roughness:1,metalness:1,...o})};
export const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// Стены и полы. Аморфные материалы берутся двумя сдвинутыми образцами, поэтому повтор не виден; штукатурка местами отбита до кладки
// по мировому шуму (гуще у земли, углов и верха); дальше — грязь у пола, потёки, мелкий рельеф вблизи.
const SOFT=new Set(['plaster','adobe','lime','sand','asphalt','packed','rock','snow','moss']),BROKEN={plaster:['brick',2.2,[1.2,1.32,1.34],.632],lime:['brick',2.6,[1.25,1.5,1.45],.638],adobe:['brick',2.4,[1.2,1.75,1.5],.645]};
export function weather(m,wall,name='',size=4){
  const soft=SOFT.has(name),br=wall&&BROKEN[name],bt=br&&tex(br[0]),bc=br&&new T.Vector3(...br[2]);
  m.onBeforeCompile=s=>{
    if(br)Object.assign(s.uniforms,{bC:{value:bt.map},bN:{value:bt.normalMap},bO:{value:bt.orm},bK:{value:bc}});
    s.vertexShader='attribute vec2 gr;varying vec2 vGr;varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=gr;vWp=(modelMatrix*vec4(position,1.)).xyz;');
    const G='vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);\n'+(soft?`float wk=vn(vWp*.41+3.)*7.,wi=floor(wk),wf=smoothstep(.25,.75,wk-wi);vec2 ua=vMapUv+sin(vec2(3.,7.)*wi)*.5,ub=vMapUv+sin(vec2(3.,7.)*(wi+1.))*.5;
#define WS(t) mix(textureGrad(t,ua,gx,gy),textureGrad(t,ub,gx,gy),wf)`:'#define WS(t) texture2D(t,vMapUv)');
    s.fragmentShader='varying vec2 vGr;varying vec3 vWp;\n'+(br?'uniform sampler2D bC,bN,bO;uniform vec3 bK;\n':'')+NOISE+s.fragmentShader.replace('#include <dithering_fragment>',wall?'#include <dithering_fragment>':'#include <dithering_fragment>\n#ifndef TONE_MAPPING\ngl_FragColor.a=1.-.96*smoothstep(.46,.10,roughnessFactor);\n#endif').replace('#include <map_fragment>',`${G}
    float n1=vn(vWp*.23),n2=vn(vWp*1.3+7.),n3=vn(vWp*4.1),near=1.-smoothstep(3.,11.,length(vViewPosition));vec4 wC=WS(map);vec3 wN=WS(normalMap).xyz*2.-1.,wO=WS(roughnessMap).rgb;
    if(near>0.){vec2 fn=textureGrad(normalMap,vMapUv*5.7,gx*5.7,gy*5.7).xy*2.-1.;wN.xy+=fn*.45*near;wC.rgb*=1.+(textureGrad(map,vMapUv*5.7,gx*5.7,gy*5.7).g-wC.g)*.35*near;}
    ${br?`vec2 bu=vMapUv*${(size/br[1]).toFixed(3)},bx=dFdx(bu),by=dFdy(bu);float hi=smoothstep(1.6,0.,vGr.x)*.050+smoothstep(.7,0.,vGr.y)*.035,big=vn(vWp*.62+11.),ds=big*.60+vn(vWp*1.9+5.)*.27+vn(vWp*6.3)*.10+vn(vWp*19.)*.05+hi,dm=smoothstep(0.,.010,ds-${br[3]}),lip=smoothstep(-.030,0.,ds-${br[3]})*(1.-dm);
    if(dm>0.){vec4 q=textureGrad(bC,bu,bx,by);vec3 qn=textureGrad(bN,bu,bx,by).xyz*2.-1.;q.rgb*=bK*(.80+.4*n3);float sh=smoothstep(.0,.030,ds-${br[3]});q.rgb*=.50+.50*sh;wC.rgb=mix(wC.rgb,q.rgb,dm);wN=mix(wN,qn,dm);wO=mix(wO,textureGrad(bO,bu,bx,by).rgb*vec3(.55+.45*sh,1.,1.),dm);}
    wC.rgb*=1.-.13*lip;{vec2 e=vec2(dFdx(ds),dFdy(ds))*-.9;float w=smoothstep(.016,0.,abs(ds-${br[3]}));wN.xy+=clamp(e*90.,-1.,1.)*w*.8*near;}`:''}
    diffuseColor*=wC;diffuseColor.rgb*=.82+.30*n1+.12*(n2-.5);
    ${wall?`float dd=smoothstep(1.15,0.,vGr.x+(n2-.5)*1.1+(n3-.5)*.35)*.50;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.47,.41),dd);
    float cx=dot(vWp.xz,vec2(1.)),st=vn(vec3(cx*3.1,vWp.y*.22,1.))*.7+vn(vec3(cx*11.,vWp.y*.5,4.))*.3,dr=smoothstep(2.6*st,0.,vGr.y)*smoothstep(.38,.75,st);diffuseColor.rgb*=1.-.40*dr;wO.g=min(1.,wO.g+.12*dd);`:`float dt=smoothstep(.55,.85,vn(vWp*.6+3.));diffuseColor.rgb*=1.-.20*dt;`}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*wO.g;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*wO.b;')
      .replace('#include <normal_fragment_maps>',NC.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec3 mapN=wN;')).replace('#include <aomap_fragment>',T.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r','wO.r'));inject(s);
  };m.customProgramCacheKey=()=>`w${+!!wall}${+soft}${br?name+size:''}`;return m;
}
const NC=T.ShaderChunk.normal_fragment_maps;
// мелкий рельеф ткани или металла поверх собственной карты нормалей
export function detail(m,name,sx,sy,k=1){const t=tex(name),was=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{was.call(m,s,r);Object.assign(s.uniforms,{dN:{value:t.normalMap},dS:{value:new T.Vector2(sx,sy)},dK:{value:k}});s.fragmentShader='uniform sampler2D dN;uniform vec2 dS;uniform float dK;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',NC.replace('mapN.xy *= normalScale;','mapN.xy *= normalScale;mapN.xy+=(texture2D(dN,vNormalMapUv*dS).xy*2.-1.)*dK;'))};m.customProgramCacheKey=()=>'detail';return m}

// освещённое окно: жалюзи, занавеска, тёплый свет лампы в глубине комнаты и тени от мебели вместо сплошного жёлтого щита
let WIN=null;
export function litWindow(){if(WIN)return WIN;const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#4a3a28';g.fillRect(0,0,512,512);
  for(let n=0;n<4;n++){const x=n%2*256,y=(n>>1)*256,q=g.createRadialGradient(x+70+n*38,y+70,4,x+128,y+110,210);q.addColorStop(0,'#fff6df');q.addColorStop(.18,'#f0c98e');q.addColorStop(.6,'#8f6a42');q.addColorStop(1,'#35281b');g.save();g.beginPath();g.rect(x,y,256,256);g.clip();g.fillStyle=q;g.fillRect(x,y,256,256);
    g.fillStyle='rgba(24,17,11,.72)';g.fillRect(x+20+n*22,y+176,70,80);g.fillRect(x+128,y+150+n*12,92,106);g.beginPath();g.arc(x+84+n*22,y+158,20,0,7);g.fill();
    if(n%2)for(let i=0;i<256;i+=13){g.fillStyle='rgba(30,22,14,.46)';g.fillRect(x,y+i,256,6);g.fillStyle='rgba(255,236,200,.16)';g.fillRect(x,y+i+6,256,2)}else for(const s of[0,1])for(let i=0;i<9;i++){g.fillStyle=`rgba(${i%2?'92,66,42':'140,104,66'},.72)`;g.fillRect(x+(s?256-(i+1)*8:i*8),y,8,256)}g.restore()}
  WIN=new T.CanvasTexture(c);WIN.colorSpace=T.SRGBColorSpace;WIN.wrapS=WIN.wrapT=T.RepeatWrapping;WIN.repeat.set(.5,.5);WIN.anisotropy=8;return WIN}
