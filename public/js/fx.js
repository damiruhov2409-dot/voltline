// Частицы, трассеры, следы пуль, дым, взрывы.
import * as T from 'three';import {raycast} from '/shared/physics.js';import * as GAS from './gas.js';export {fire,douse} from './gas.js';
let scene,map,cam,amb=new T.Color('#fff');const list=[],live=[];export const smokes=[];
const rnd=(a,b)=>a+Math.random()*(b-a),V=(...a)=>new T.Vector3(...a);
function puffTex(){const n=128,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);const G=[];for(let o=0;o<4;o++){const s=4<<o;G.push({s,v:Float32Array.from({length:s*s},Math.random)})}
  const nz=(u,v)=>{let q=0,a=.5;for(const{s,v:g}of G){const x=u*s,y=v*s,i=x|0,j=y|0,f=x-i,h=y-j,k=(a,b)=>g[(b%s)*s+a%s],e=f*f*(3-2*f),w=h*h*(3-2*h);q+=a*((k(i,j)*(1-e)+k(i+1,j)*e)*(1-w)+(k(i,j+1)*(1-e)+k(i+1,j+1)*e)*w);a*=.55}return q};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n,d=Math.hypot(u-.5,v-.5)*2,q=nz(u,v),a=Math.max(0,Math.min(1,(1-d)*2.1-(1-q)*.75)),i=(y*n+x)*4,s=190+q*70-v*40;im.data[i]=im.data[i+1]=im.data[i+2]=s;im.data[i+3]=255*a*a*(3-2*a)}g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
class Sys{
  constructor(max,add,tex){this.max=max;const g=this.g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
    this.P=new T.InstancedBufferAttribute(new Float32Array(max*3),3);this.C=new T.InstancedBufferAttribute(new Float32Array(max*4),4);this.S=new T.InstancedBufferAttribute(new Float32Array(max*2),2);for(const[k,a]of[['ip',this.P],['ic',this.C],['si',this.S]]){a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
    this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{m:{value:tex}},vertexShader:'attribute vec3 ip;attribute vec4 ic;attribute vec2 si;varying vec2 u;varying vec4 c;varying float d;void main(){vec4 v=viewMatrix*vec4(ip,1.);float a=cos(si.y),b=sin(si.y);v.xy+=mat2(a,b,-b,a)*position.xy*si.x;gl_Position=projectionMatrix*v;u=uv;c=ic;d=-v.z;}',fragmentShader:`uniform sampler2D m;varying vec2 u;varying vec4 c;varying float d;void main(){vec4 t=texture2D(m,u);gl_FragColor=vec4(t.rgb*c.rgb,t.a*c.a*smoothstep(.15,.9,d));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));this.m.frustumCulled=false;this.m.renderOrder=add?6:5;this.a=[]}
  add(o){if(this.a.length>=this.max)this.a.shift();this.a.push({t:0,vx:0,vy:0,vz:0,g:0,drag:0,s0:.2,s1:.4,rot:Math.random()*6.3,rv:rnd(-.6,.6),r:1,gg:1,b:1,al:1,life:1,...o})}
  step(dt){const c=cam.position;this.a=this.a.filter(p=>{p.t+=dt;if(p.t<0)return true;if(p.t>=p.life)return false;const k=Math.exp(-p.drag*dt);p.vx*=k;p.vy=(p.vy-p.g*dt)*k;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rot+=p.rv*dt;p.d=(p.x-c.x)**2+(p.y-c.y)**2+(p.z-c.z)**2;return true});
    const v=this.a.filter(p=>p.t>=0).sort((a,b)=>b.d-a.d);v.forEach((p,i)=>{const k=p.t/p.life,e=1-(1-k)**3,al=p.fade?p.fade(k,p.t):(1-k);this.P.setXYZ(i,p.x,p.y,p.z);this.C.setXYZW(i,p.r,p.gg,p.b,p.al*al);this.S.setXY(i,p.s0+(p.s1-p.s0)*e,p.rot)});this.g.instanceCount=v.length;this.P.needsUpdate=this.C.needsUpdate=this.S.needsUpdate=true}
}
let puff,spark,light,dec,di=0,ring;const tg=new T.CylinderGeometry(.011,.011,1,5).rotateX(Math.PI/2),sg=new T.CylinderGeometry(.005,.005,.022,8),dg=new T.DodecahedronGeometry(.07,0);let shellM,debM;
function holeTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,30);r.addColorStop(0,'rgba(8,8,8,1)');r.addColorStop(.28,'rgba(14,13,12,.96)');r.addColorStop(.36,'rgba(70,64,56,.7)');r.addColorStop(.62,'rgba(90,84,74,.28)');r.addColorStop(1,'rgba(90,84,74,0)');g.fillStyle=r;g.fillRect(0,0,64,64);g.strokeStyle='rgba(20,18,16,.7)';for(let i=0;i<6;i++){const a=Math.random()*6.3;g.beginPath();g.moveTo(32,32);g.lineTo(32+Math.cos(a)*rnd(12,24),32+Math.sin(a)*rnd(12,24));g.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
export function reset(s,m,camera){
  scene=s;map=m;cam=camera;smokes.length=0;live.length=0;list.length=0;amb.set(m.pal.sun).lerp(new T.Color(m.pal.fog),.6);
  const t=reset.t??=puffTex();puff=new Sys(620,false,t);spark=new Sys(400,true,t);scene.add(puff.m,spark.m);GAS.init(s,m,camera,amb);light=new T.PointLight('#ffb56a',0,14,1.7);scene.add(light);
  dec=new T.InstancedMesh(new T.PlaneGeometry(.13,.13),new T.MeshBasicMaterial({map:reset.h??=holeTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),220);dec.count=0;di=0;dec.frustumCulled=false;scene.add(dec);
  shellM??=new T.MeshStandardMaterial({color:'#c79a4b',metalness:1,roughness:.35});debM??=new T.MeshStandardMaterial({color:'#4a443d',roughness:.95});
}
export function clear(){GAS.clear();if(dec)dec.count=0;di=0;smokes.length=0;if(puff){puff.a=[];spark.a=[]}for(const o of live)scene.remove(o.o);live.length=0}
const run=(o,life,f)=>{scene.add(o);live.push({o,t:0,life,f})};
export function flash(p,i=30,c='#ffb56a',dist=14){light.color.set(c);light.position.set(p.x,p.y,p.z);light.intensity=Math.max(light.intensity,i);light.distance=dist}
export function tracer(a,e){const b=V(e[0],e[1],e[2]),l=a.distanceTo(b);if(l<3)return;const o=new T.Mesh(tg,new T.MeshBasicMaterial({color:'#ffdf9c',transparent:true,blending:T.AdditiveBlending,depthWrite:false})),d=b.sub(a).normalize(),n=Math.min(5,l*.45);o.scale.z=n;o.lookAt(d);const s=a.clone();run(o,Math.min(.16,l/260+.03),k=>{o.position.copy(s).addScaledVector(d,n/2+(l-n)*k);o.material.opacity=.8*(1-k)})}
export function muzzle(p,d,big=1){for(let i=0;i<3;i++)puff.add({x:p.x+d.x*.1*i,y:p.y+d.y*.1*i,z:p.z+d.z*.1*i,vx:d.x*1.6,vy:.25,vz:d.z*1.6,drag:4,s0:.08*big,s1:.5*big,life:.5,al:.16,r:amb.r,gg:amb.g,b:amb.b})}
export function starburst(p,s=.3){spark.add({x:p.x,y:p.y,z:p.z,s0:s,s1:s*1.4,life:.05,r:4,gg:2.4,b:1});spark.add({x:p.x,y:p.y,z:p.z,s0:s*.45,s1:s*.5,life:.05,r:7,gg:6,b:4})}
export function impact(e,o,kind){
  if(!kind)return;const p=V(e[0],e[1],e[2]),d=p.clone().sub(V(...o)),l=d.length();d.divideScalar(l||1);
  if(kind>=2){for(let i=0;i<5;i++)puff.add({x:p.x,y:p.y,z:p.z,vx:d.x*rnd(.3,2)+rnd(-.7,.7),vy:rnd(-.2,1),vz:d.z*rnd(.3,2)+rnd(-.7,.7),g:3,drag:3,s0:.05,s1:rnd(.18,.34),life:.4,al:.6,r:.24,gg:.03,b:.03});return}
  const h=raycast(map,...o,d.x,d.y,d.z,l+.15),n=V(...(h?.n||[0,1,0])),q=new T.Object3D();q.position.copy(p).addScaledVector(n,.012);q.lookAt(p.clone().add(n));q.rotateZ(Math.random()*6.3);q.scale.setScalar(rnd(.8,1.25));q.updateMatrix();dec.setMatrixAt(di,q.matrix);di=(di+1)%220;dec.count=Math.max(dec.count,di||220);dec.instanceMatrix.needsUpdate=true;
  const c=new T.Color(map.pal.wall[2]).multiply(amb).multiplyScalar(.75);for(let i=0;i<4;i++)puff.add({x:p.x,y:p.y,z:p.z,vx:n.x*rnd(.5,2.4)+rnd(-.5,.5),vy:n.y*rnd(.5,2)+rnd(0,.9),vz:n.z*rnd(.5,2.4)+rnd(-.5,.5),g:.6,drag:3.4,s0:.06,s1:rnd(.3,.6),life:rnd(.4,.8),al:.45,r:c.r,gg:c.g,b:c.b});
  for(let i=0;i<4;i++)spark.add({x:p.x,y:p.y,z:p.z,vx:n.x*rnd(1,5)+rnd(-2,2),vy:n.y*3+rnd(0,3),vz:n.z*rnd(1,5)+rnd(-2,2),g:12,s0:.035,s1:.01,life:rnd(.12,.3),r:4,gg:2.2,b:.8});
}
export function head(p,helm){for(let i=0;i<(helm?26:6);i++)spark.add({x:p.x,y:p.y,z:p.z,vx:rnd(-4,4),vy:rnd(-.5,5),vz:rnd(-4,4),g:12,drag:.6,s0:rnd(.03,.07),s1:.01,life:rnd(.15,.45),r:6,gg:3.6,b:1.4});if(helm)spark.add({x:p.x,y:p.y,z:p.z,s0:.5,s1:.7,life:.07,r:3,gg:2,b:1.2});for(let i=0;i<8;i++)puff.add({x:p.x,y:p.y,z:p.z,vx:rnd(-1.4,1.4),vy:rnd(0,1.7),vz:rnd(-1.4,1.4),g:4,drag:3,s0:.06,s1:rnd(.25,.5),life:.5,al:.6,r:.26,gg:.03,b:.03})}
export function shell(p,r){const o=new T.Mesh(sg,shellM),v=V(r.x*rnd(1.6,2.6),rnd(1.4,2.4),r.z*rnd(1.6,2.6)),y0=p.y-1.45;o.position.copy(p);let hit=false;run(o,1.6,(k,dt)=>{v.y-=11*dt;o.position.addScaledVector(v,dt);o.rotation.x+=dt*17*(hit?.2:1);o.rotation.z+=dt*11*(hit?.2:1);if(o.position.y<y0+.02&&v.y<0){o.position.y=y0+.02;v.y*=-.35;v.x*=.5;v.z*=.5;hit=true}})}
export function smoke(p,age=0){smokes.push({x:p[0],y:p[1]+1.2,z:p[2],t:age});GAS.smoke(p,age)}
// бутылка с «Жаром»: осколки и вспышка, фитиль в полёте, пар при тушении
export function shatter([x,y,z]){flash({x,y:y+.5,z},260,'#ff9a4a',16);for(let i=0;i<34;i++)spark.add({x,y,z,vx:rnd(-5,5),vy:rnd(1,5),vz:rnd(-5,5),g:11,s0:rnd(.03,.08),s1:.01,life:rnd(.25,.7),r:5,gg:2,b:.5});for(let i=0;i<16;i++)spark.add({x:x+rnd(-.3,.3),y:y+rnd(0,.4),z:z+rnd(-.3,.3),vx:rnd(-2.5,2.5),vy:rnd(.6,2.6),vz:rnd(-2.5,2.5),drag:3,s0:.5,s1:rnd(1,1.7),life:rnd(.25,.5),r:4,gg:1.3,b:.25,al:.8});for(let i=0;i<8;i++)puff.add({x,y:y+.4,z,vx:rnd(-1,1),vy:rnd(1,2),vz:rnd(-1,1),drag:1.4,s0:.5,s1:2,life:1.5,al:.4,r:.12,gg:.11,b:.1})}
export function wick(p,dt){if(Math.random()<dt*60)spark.add({x:p.x,y:p.y,z:p.z,vy:.6,s0:.16,s1:.05,life:.22,r:4,gg:1.6,b:.35})}
export function steam([x,y,z]){for(let i=0;i<18;i++)puff.add({x:x+rnd(-1.6,1.6),y:y+rnd(.1,.5),z:z+rnd(-1.6,1.6),vx:rnd(-.4,.4),vy:rnd(1,2.2),vz:rnd(-.4,.4),drag:1,s0:.4,s1:rnd(1.2,2),life:rnd(.8,1.5),al:.5,r:amb.r,gg:amb.g,b:amb.b})}
export const inSmoke=p=>{let k=0;for(const s of smokes){const g=Math.min(1,s.t/1)*(s.t>13?Math.max(0,1-(s.t-13)/2):1);k=Math.max(k,g*Math.min(1,Math.max(0,(3.1-Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z))/.9)))}return k};
function debris(p,n,pow){for(let i=0;i<n;i++){const o=new T.Mesh(dg,debM),v=V(rnd(-1,1)*pow,rnd(.5,1.5)*pow,rnd(-1,1)*pow);o.scale.setScalar(rnd(.4,1.8));o.position.set(...p);run(o,2.2,(k,dt)=>{v.y-=14*dt;o.position.addScaledVector(v,dt);o.rotation.x+=dt*8;o.rotation.y+=dt*6;if(o.position.y<p[1]-.1&&v.y<0){o.position.y=p[1]-.1;v.multiplyScalar(.4);v.y*=-1}if(k>.8)o.scale.multiplyScalar(.9)})}}
function wave(p,R,life,op){const o=new T.Mesh(new T.RingGeometry(.86,1,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffd9a8',transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}));o.position.set(p[0],p[1]+.15,p[2]);run(o,life,k=>{o.scale.setScalar(.3+R*(1-(1-k)**2));o.material.opacity=op*(1-k)})}
export function blast(p,k){
  const[x,y,z]=p;if(k==='flash'){flash({x,y:y+.4,z},900,'#ffffff',40);for(let i=0;i<3;i++)spark.add({x,y:y+.3,z,s0:1.2+i,s1:3+i*2,life:.16,r:9,gg:9,b:9});for(let i=0;i<14;i++)puff.add({x,y:y+.2,z,vx:rnd(-2,2),vy:rnd(0,2),vz:rnd(-2,2),drag:2.5,s0:.3,s1:1.5,life:1.4,al:.5,r:amb.r,gg:amb.g,b:amb.b});return}
  const big=k==='bomb',S=big?3.6:1;flash({x,y:y+1.1*S,z},big?9000:900,'#ff9a4a',big?90:26);wave(p,big?26:6,big?.9:.32,.5);
  for(let i=0;i<(big?90:26);i++)spark.add({x:x+rnd(-.2,.2)*S,y:y+rnd(.1,.6)*S,z:z+rnd(-.2,.2)*S,vx:rnd(-3,3)*S,vy:rnd(.5,4)*S,vz:rnd(-3,3)*S,drag:2.8,s0:.5*S,s1:rnd(1,2)*S,t:big?-rnd(0,.35):0,life:rnd(.22,.5)*(big?2:1),r:5,gg:1.7,b:.4,al:.8});
  for(let i=0;i<(big?70:30);i++)spark.add({x,y:y+.3,z,vx:rnd(-9,9)*(big?2:1),vy:rnd(1,10)*(big?1.6:1),vz:rnd(-9,9)*(big?2:1),g:12,s0:.08*(big?2:1),s1:.02,life:rnd(.4,1.1),r:6,gg:3,b:1});
  for(let i=0;i<(big?120:26);i++){const s=rnd(.1,.34);puff.add({x:x+rnd(-.5,.5)*S,y:y+rnd(.1,.9)*S,z:z+rnd(-.5,.5)*S,vx:rnd(-2,2)*S,vy:rnd(.6,big?3.4:2)*S,vz:rnd(-2,2)*S,g:-.4,drag:1.5,s0:.4*S,s1:rnd(1.3,2.5)*S,t:-rnd(.02,big?.5:.08),life:rnd(1.2,2.4)*(big?2.6:1),al:.75,r:s,gg:s*.93,b:s*.86,fade:q=>Math.min(1,q*9)*(1-q)})}
  debris([x,y+.2,z],big?46:12,big?12:6);
}
export function update(dt){
  if(!scene)return;light.intensity*=Math.exp(-dt*(light.distance>50?3.4:20));for(const s of smokes)s.t+=dt;while(smokes.length&&smokes[0].t>15)smokes.shift();GAS.update(dt,spark,puff);puff.step(dt);spark.step(dt);
  for(let i=live.length;i--;){const f=live[i];f.t+=dt;const k=f.t/f.life;if(k>=1){scene.remove(f.o);if(f.o.geometry!==tg&&f.o.geometry!==sg&&f.o.geometry!==dg)f.o.geometry.dispose();if(f.o.material!==shellM&&f.o.material!==debM)f.o.material.dispose();live.splice(i,1)}else f.f(k,dt)}
}
