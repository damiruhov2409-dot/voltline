// Объёмный дым и огонь: облака с освещением от солнца и языки пламени на шейдерах.
import * as T from 'three';import {raycast} from '/shared/physics.js';
let map,cam,sun,U,SM,FL,light,sc,sun0=1;const clouds=[],fires=[];
const rnd=(a,b)=>a+Math.random()*(b-a),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
function noise(){const n=256,d=new Uint8Array(n*n*4),mk=()=>{const L=[4,8,16,32,64].map(s=>({s,v:Float32Array.from({length:s*s},Math.random)}));return(u,v)=>{let q=0,a=.5,w=0;for(const{s,v:g}of L){const x=u*s,y=v*s,i=x|0,j=y|0,f=x-i,h=y-j,k=(a,b)=>g[(b%s)*s+a%s],e=f*f*(3-2*f),z=h*h*(3-2*h);q+=a*((k(i,j)*(1-e)+k(i+1,j)*e)*(1-z)+(k(i,j+1)*(1-e)+k(i+1,j+1)*e)*z);w+=a;a*=.55}return q/w}},A=mk(),B=mk();
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;d[i]=cl((A(x/n,y/n)-.22)*1.8)*255;d[i+1]=cl((B(x/n,y/n)-.22)*1.8)*255;d[i+3]=255}const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
class Cards{ // набор плоскостей-карточек с одним шейдером
  constructor(max,attrs,vert,frag,add){this.max=max;const g=this.g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);this.a={};for(const[n,s]of Object.entries(attrs)){const b=this.a[n]=new T.InstancedBufferAttribute(new Float32Array(max*s),s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b)}
    const dec=Object.entries(attrs).map(([n,s])=>`attribute ${s===1?'float':'vec'+s} ${n};`).join('');this.m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,...(add?{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation}:{}),side:T.DoubleSide,vertexShader:dec+vert,fragmentShader:frag+END}));this.m.frustumCulled=false;this.m.renderOrder=add?6:5;g.instanceCount=0}
  write(l,f){const n=Math.min(l.length,this.max);for(let i=0;i<n;i++)f(l[i],i,this.a);this.g.instanceCount=n;for(const k in this.a)this.a[k].needsUpdate=true}
}
export function init(scene,m,camera,amb){
  map=m;cam=camera;sc=scene;clouds.length=fires.length=0;sun=new T.Vector3(...m.pal.dir).normalize();const s=new T.Color(m.pal.sun),h=new T.Color(m.pal.hemi[0]);
  U={tx:{value:init.t??=noise()},time:{value:0},sun:{value:new T.Vector3()},lit:{value:s.clone().multiplyScalar(.62).add(new T.Color('#fff').multiplyScalar(.30))},shade:{value:h.clone().multiplyScalar(.20).add(amb.clone().multiplyScalar(.09))},glow:{value:0}};
  SM=new Cards(460,{ip:3,iz:4,ic:4},`varying vec2 u;varying vec4 z,c;varying vec3 w;varying float d;void main(){vec4 v=viewMatrix*vec4(ip,1.);float a=cos(iz.y),b=sin(iz.y);vec2 q=mat2(a,b,-b,a)*position.xy*iz.x;v.xy+=q;gl_Position=projectionMatrix*v;u=uv*2.-1.;z=iz;c=ic;d=-v.z;w=ip+transpose(mat3(viewMatrix))*vec3(q,0.);}`,
  `uniform sampler2D tx;uniform float time;uniform vec3 sun,lit,shade;varying vec2 u;varying vec4 z,c;varying vec3 w;varying float d;
  void main(){float r=dot(u,u);if(r>1.)discard;vec2 q=u*.23+vec2(z.w,z.w*1.7);float s=time*.012;vec2 n1=texture2D(tx,q+vec2(s,-s*.7)).rg;float n2=texture2D(tx,q*2.3-vec2(s*1.9,s)).g;float n=n1.r*.68+n2*.32;
  float a=smoothstep(0.,.55,(1.-sqrt(r))*1.7-(1.-n)*.95+.10);
  float ca=cos(z.y),sa=sin(z.y);vec3 N=normalize(vec3(mat2(ca,sa,-sa,ca)*(u+(vec2(n1.r,n1.g)-.5)*1.1),sqrt(max(0.,1.-r))*.9+.12));
  float l=dot(N,sun)*.5+.5;l=l*l*c.x;vec3 col=mix(shade,lit,l*(.55+.45*n))*(.80+.32*n)*c.y;col+=vec3(1.5,.42,.08)*c.z*(.4+.6*n);
  float fl=smoothstep(0.,.45,w.y-z.z);gl_FragColor=vec4(col,a*fl*c.w*smoothstep(.12,1.1,d));`);
  FL=new Cards(420,{ip:3,iz:4},`varying vec2 u;varying vec4 z;varying float d;void main(){vec3 f=cameraPosition-ip;f.y=0.;f=normalize(f+vec3(1e-4,0.,0.));vec3 r=vec3(f.z,0.,-f.x);vec3 p=ip+r*position.x*iz.x+vec3(0.,(position.y+.5)*iz.y,0.)+f*.12;vec4 v=viewMatrix*vec4(p,1.);d=-v.z;gl_Position=projectionMatrix*v;u=uv;z=iz;}`,
  `uniform sampler2D tx;uniform float time;varying vec2 u;varying vec4 z;varying float d;
  void main(){float t=time*1.15+z.w*7.;vec2 b=vec2(u.x*.34+z.w*3.1,u.y*.30-t*.62);float n1=texture2D(tx,b).r,n2=texture2D(tx,b*2.1+vec2(.3,-t*.35)).g;float n=n1*.62+n2*.38;
  float x=(u.x-.5)*2.+(n1-.5)*1.15*u.y+(n2-.5)*.35;float body=(1.-u.y);float w=.86*pow(body,.62)*smoothstep(-.12,.16,u.y);float e=1.-abs(x)/max(w,.02);
  float i=clamp(e*1.35+(n-.62)*2.0*(.35+u.y*1.2)+.10,0.,1.)*z.z;i*=smoothstep(1.,.72,u.y+(.5-n)*.3);if(i<.01)discard;
  vec3 c=mix(vec3(.55,.035,.0),vec3(1.05,.20,.012),smoothstep(.04,.38,i));c=mix(c,vec3(1.25,.42,.05),smoothstep(.42,.82,i));c=mix(c,vec3(1.45,.80,.20),smoothstep(.86,1.,i));
  float k=smoothstep(0.,.30,i)*smoothstep(.35,2.4,d);gl_FragColor=vec4(c*k*.62,k*(.40+.30*i));`,true);
  light=new T.PointLight('#ff8a3a',0,11,1.6);scene.add(SM.m,FL.m,light);
}
export function clear(){for(const f of fires)sc.remove(f.sc);clouds.length=fires.length=0}
// ---------- дым: клубы вырываются из корпуса и заполняют объём, стены их не пропускают
export function smoke(p,age=0){
  const[x,y,z]=p,L=[];for(let i=0;i<104;i++){const a=i*2.39996,k=(i+.5)/104,u=Math.acos(1-1.55*k),r=2.75*Math.cbrt(rnd(.12,1)),dx=Math.sin(u)*Math.cos(a),dy=Math.cos(u)*.82,dz=Math.sin(u)*Math.sin(a),l=Math.hypot(dx,dy,dz);let q=r;const h=raycast(map,x,y+.75,z,dx/l,dy/l,dz/l,r+.7);if(h)q=Math.max(.05,Math.min(r,h.t-.55));
    const ty=Math.max(y+.42,y+.95+dy/l*q);L.push({x:x+dx/l*q,y:ty,z:z+dz/l*q,d:rnd(0,.55)+k*.12,s:rnd(1.9,2.7)*(h?.86:1),r:Math.random()*6.3,v:rnd(-.10,.10),w:Math.random()*40,o:.62+.38*cl((ty-y)/2.6),e:rnd(.92,1.06)})}
  for(let i=0;i<26;i++)L.push({jet:1,a:Math.random()*6.3,u:rnd(.05,.5),d:i*.045,s:rnd(.35,.6),r:Math.random()*6,v:rnd(-1,1),w:Math.random()*40,o:.9,e:1});clouds.push({x,y,z,t:age,L})}
// ---------- огонь по клеткам, которые прислал сервер
function scorch(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');for(let i=0;i<46;i++){const a=Math.random()*6.3,r=Math.sqrt(Math.random())*30,s=rnd(16,34),q=g.createRadialGradient(64+Math.cos(a)*r,64+Math.sin(a)*r,0,64+Math.cos(a)*r,64+Math.sin(a)*r,s);q.addColorStop(0,'rgba(24,17,12,.085)');q.addColorStop(1,'rgba(24,17,12,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
let scM;const pg=new T.PlaneGeometry(1.9,1.9).rotateX(-Math.PI/2);
export function fire(m){
  scM??=new T.MeshBasicMaterial({map:scorch(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});const g=new T.InstancedMesh(pg,scM,m.c.length),o=new T.Object3D(),L=[];g.renderOrder=1;let X=0,Y=0,Z=0;
  m.c.forEach(([x,y,z,at],i)=>{o.position.set(x,y+.012+i*.0004,z);o.rotation.y=Math.random()*6;o.updateMatrix();g.setMatrixAt(i,o.matrix);X+=x;Y+=y;Z+=z;for(let k=0;k<3;k++)L.push({x:x+rnd(-.48,.48),y:y-.03,z:z+rnd(-.48,.48),at:at+rnd(0,.18),w:rnd(.75,1.25),h:rnd(.75,1.55)*(1.1-.10*at/.27),s:Math.random(),c:i,k:rnd(.75,1)})});
  const n=m.c.length;sc.add(g);fires.push({id:m.id,t:0,sec:m.sec,L,sc:g,c:m.c.map(c=>[...c]),off:new Map(),x:X/n,y:Y/n+.7,z:Z/n,em:0})}
export function douse(m){const f=fires.find(f=>f.id===m.id);if(!f)return false;f.c.forEach((c,i)=>{if(!f.off.has(i)&&Math.hypot(c[0]-m.x,c[1]-m.y,c[2]-m.z)<3.1)f.off.set(i,f.t)});return f.off.size<f.c.length}
export function update(dt,spark,puff){
  if(!U)return;U.time.value+=dt;U.sun.value.copy(sun).transformDirection(cam.matrixWorldInverse);const l=[],c=cam.position;
  for(let i=clouds.length;i--;){const s=clouds[i];s.t+=dt;if(s.t>15.2){clouds.splice(i,1);continue}const out=s.t>12.6?1-sm(12.6,15.2,s.t):1;let hot=0;for(const f of fires)hot=Math.max(hot,cl(1-Math.hypot(f.x-s.x,f.z-s.z)/6)*sm(f.sec,f.sec-1,f.t));
    for(const p of s.L){const t=s.t-p.d;if(t<=0)continue;let x,y,z,q,a;if(p.jet){if(t>1.1)continue;const k=t/1.1,r=k*1.5;x=s.x+Math.cos(p.a)*r*p.u;z=s.z+Math.sin(p.a)*r*p.u;y=s.y+.08+k*1.7;q=p.s+k*1.3;a=(1-k)*.9}
      else{const k=1-Math.exp(-t*2.6),w=Math.sin(s.t*.35+p.w)*.10;x=s.x+(p.x-s.x)*k+w;y=s.y+.15+(p.y-s.y-.15)*(1-Math.exp(-t*2.1))+(1-out)*.6;z=s.z+(p.z-s.z)*k+Math.cos(s.t*.3+p.w)*.10;q=(.35+(p.s-.35)*(1-Math.exp(-t*2.2)))*(1+(1-out)*.35);a=Math.min(1,t*5)*out*.97}
      p.r+=p.v*dt;l.push({x,y,z,q,r:p.r,f:s.y,w:p.w,a,o:p.o,e:p.e,h:hot*cl(1-(y-s.y)/2.2)*.4,d:(x-c.x)**2+(y-c.y)**2+(z-c.z)**2})}}
  l.sort((a,b)=>b.d-a.d);SM.write(l,(p,i,A)=>{A.ip.setXYZ(i,p.x,p.y,p.z);A.iz.setXYZW(i,p.q,p.r,p.f,p.w);A.ic.setXYZW(i,p.o,p.e,p.h,p.a)});
  const F=[];let L=0;for(let i=fires.length;i--;){const f=fires[i];f.t+=dt;const T0=f.t;if(T0>f.sec+.6){if(T0>f.sec+30){sc.remove(f.sc);fires.splice(i,1)}continue}let n=0;for(const p of f.L){const of=f.off.get(p.c),a=sm(p.at,p.at+.3,T0)*(1-sm(f.sec-.7,f.sec+.5,T0+p.k*.3))*(of==null?1:1-sm(of,of+.35,T0));if(a<.02)continue;n++;const fl=1+.16*Math.sin(T0*9+p.s*40);F.push({x:p.x,y:p.y,z:p.z,w:p.w*(.6+.4*a),h:p.h*a*fl,k:a*p.k,s:p.s})}
    if(n){const k=n/f.L.length,D=Math.hypot(f.x-c.x,f.z-c.z);if(k*30/(1+D*.05)>L){L=k*30/(1+D*.05);light.position.set(f.x,f.y+.25*Math.sin(T0*11),f.z);light.userData.k=k}f.em-=dt;if(f.em<0){f.em=.05;const q=f.L[Math.random()*f.L.length|0];if(!f.off.has(q.c)&&T0>q.at&&T0<f.sec-.4){spark.add({x:q.x,y:q.y+rnd(.2,.9),z:q.z,vx:rnd(-.5,.5),vy:rnd(1.2,2.8),vz:rnd(-.5,.5),drag:.7,s0:rnd(.02,.045),s1:.008,life:rnd(.6,1.3),r:5,gg:1.8,b:.35});if(Math.random()<.45)puff.add({x:q.x,y:q.y+rnd(1,1.5),z:q.z,vx:rnd(-.2,.2),vy:rnd(.9,1.5),vz:rnd(-.2,.2),drag:.5,s0:.4,s1:rnd(1.3,2),life:rnd(1.2,2),al:.34,r:.10,gg:.09,b:.085,fade:k=>Math.min(1,k*5)*(1-k)})}}}}
  light.intensity=L?26*(light.userData.k||0)*(.85+.1*Math.sin(U.time.value*23)+.08*Math.sin(U.time.value*37)):0;
  for(const p of F)p.d=(p.x-c.x)**2+(p.z-c.z)**2;F.sort((a,b)=>b.d-a.d);FL.write(F,(p,i,A)=>{A.ip.setXYZ(i,p.x,p.y,p.z);A.iz.setXYZW(i,p.w,p.h,p.k,p.s)});
}
