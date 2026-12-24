import * as T from 'three';import {inject} from './light.js';
const L=new T.TextureLoader(),C={};
const one=(n,k)=>{const t=L.load(`/assets/tex/${n}_${k}.jpg`);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(k==='c')t.colorSpace=T.SRGBColorSpace;return t};
export const tex=n=>C[n]??={map:one(n,'c'),normalMap:one(n,'n'),orm:one(n,'o')};
export const preload=ns=>Promise.all(ns.flatMap(n=>Object.values(tex(n))).map(t=>new Promise(r=>{const f=()=>t.image?.complete?r():setTimeout(f,30);f()})));
export const pbr=(n,color='#fff',o={})=>{const t=tex(n);return new T.MeshStandardMaterial({color,map:t.map,normalMap:t.normalMap,roughnessMap:t.orm,metalnessMap:t.orm,aoMap:t.orm,roughness:1,metalness:1,...o})};
export const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// крупные пятна, грязь у земли и потёки сверху ломают повтор текстуры
export function weather(m,wall){
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 gr;varying vec2 vGr;varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=gr;vWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec2 vGr;varying vec3 vWp;\n'+NOISE+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float n1=vn(vWp*.23),n2=vn(vWp*1.3+7.),n3=vn(vWp*4.1);diffuseColor.rgb*=.80+.34*n1+.14*(n2-.5);
    ${wall?`float dd=smoothstep(1.25,0.,vGr.x+(n2-.5)*1.1+(n3-.5)*.35)*.55;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.45,.39),dd);
    float st=vn(vec3((vWp.x+vWp.z)*3.1,vWp.y*.22,1.));diffuseColor.rgb*=1.-.42*smoothstep(2.4*st,0.,vGr.y)*smoothstep(.35,.75,st);`:`diffuseColor.rgb*=1.-.22*smoothstep(.55,.8,vn(vWp*.6+3.));`}`);inject(s);
  };return m;
}
