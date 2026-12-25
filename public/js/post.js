// Картинка после отрисовки мира: HDR-буфер со сглаживанием, затенение в углах (GTAO), лучи солнца по карте теней, мягкое свечение, тональная кривая и цвет.
import * as T from 'three';
// одна тональная кривая для всех уровней графики: на «Низком» её применяют сами материалы, выше — финальный проход
export const CURVE=`vec3 voltTone(vec3 x){x*=.80;vec3 a=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);float l=max(dot(x,vec3(.2126,.7152,.0722)),1e-4),m=clamp((l*(2.51*l+.03))/(l*(2.43*l+.59)+.14),0.,1.);vec3 b=x*(m/l);return clamp(mix(a,min(b,vec3(1.)),.38),0.,1.);}`;
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,CURVE+'\nvec3 CustomToneMapping(vec3 color){return voltTone(color*toneMappingExposure);}');
export const TONE=T.CustomToneMapping;
// уровни: масштаб картинки, сглаживание, затенение [срезы, шаги, доля разрешения], свечение, лучи, тени, отражения
export const LEVELS=[
  {name:'Низкая',pr:.8,post:false,sh:1024,every:3,probe:0},
  {name:'Средняя',pr:1,post:true,ms:2,ao:[2,3,.5],rays:0,sh:2048,every:2,probe:1},
  {name:'Высокая',pr:1.25,post:true,ms:4,ao:[3,4,.5],vao:1,rays:10,sh:4096,every:2,probe:1,ssr:16},
  {name:'Ультра',pr:1.6,post:true,ms:4,ao:[4,5,1],vao:1,rays:18,sh:4096,every:1,probe:2,ssr:26},
];
export const level=q=>LEVELS[Math.max(0,Math.min(3,q|0))];
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));tri.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(tri);quad.frustumCulled=false;const qs=new T.Scene();qs.add(quad);
const pass=(fs,u,d={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;\n'+fs,uniforms:u,defines:d,depthTest:false,depthWrite:false,toneMapped:false}),U=(...k)=>Object.fromEntries(k.map(k=>[k,{value:null}]));
const IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
const AOFS=`uniform highp sampler2D tD;uniform vec2 res,pj,nf;uniform float R,K;
${IGN}
float lz(float d){return nf.x*nf.y/((nf.y-nf.x)*d-nf.y);}
vec3 at(vec2 p){float z=lz(textureLod(tD,p,0.).r);return vec3((p*2.-1.)/pj*-z,z);}
#if RAYS>0
uniform mat4 cw,sm;uniform highp sampler2DShadow sh;uniform vec3 sd;uniform float rl;
float rays(vec3 P,float n){vec3 o=cw[3].xyz,q=(cw*vec4(P,1.)).xyz,d=q-o;float l=length(d);d/=l;l=min(l,rl);float s=0.;for(int i=0;i<RAYS;i++){float t=(float(i)+n)/float(RAYS);t=t*t*.35+t*.65;vec4 c=sm*vec4(o+d*(t*l),1.);s+=c.x<.0||c.x>1.||c.y<0.||c.y>1.?1.:textureLod(sh,vec3(c.xy,c.z-.0006),0.);}
float m=dot(d,sd),h=.30+.70*pow(max(m,0.)*.5+.5,8.)*2.2;return s/float(RAYS)*l/rl*h;}
#endif
void main(){float d=textureLod(tD,v,0.).r;if(d>.99999){
#if RAYS>0
vec3 P=vec3((v*2.-1.)/pj*rl,-rl);gl_FragColor=vec4(1.,rays(P,ign(gl_FragCoord.xy)),-700.,1.);
#else
gl_FragColor=vec4(1.,0.,-700.,1.);
#endif
return;}
vec3 P=at(v);vec2 px=1./res;vec3 l=at(v-vec2(px.x,0.)),r=at(v+vec2(px.x,0.)),b=at(v-vec2(0.,px.y)),t=at(v+vec2(0.,px.y));
vec3 dx=abs(r.z-P.z)<abs(P.z-l.z)?r-P:P-l,dy=abs(t.z-P.z)<abs(P.z-b.z)?t-P:P-b,N=normalize(cross(dx,dy)),V=normalize(-P);P+=N*(-P.z)*.0012;
float n1=ign(gl_FragCoord.xy),n2=fract(n1*7.31+ign(gl_FragCoord.yx+17.)),rp=clamp(R/-P.z*pj.y*.5*res.y,2.5,res.y*.16),a=0.;
for(int s=0;s<SL;s++){float ph=(float(s)+n1)*3.14159265/float(SL);vec2 om=vec2(cos(ph),sin(ph));vec3 D=vec3(om,0.),O=D-dot(D,V)*V,A=normalize(cross(D,V)),pN=N-A*dot(N,A);float lN=length(pN)+1e-5,cg=clamp(dot(pN,V)/lN,-1.,1.),g=sign(dot(O,pN))*acos(cg);
vec2 H=vec2(-1.);for(int k=0;k<ST;k++){float q=(float(k)+n2)/float(ST);q=q*q*.8+q*.2;vec2 o=om*(q*rp+1.2)*px;for(int e=0;e<2;e++){vec3 S=at(v+(e==0?-o:o))-P;float d2=dot(S,S),w=clamp(1.15-d2/(R*R),0.,1.);float h=mix(-1.,dot(S,V)/sqrt(d2+1e-9),w);if(e==0)H.x=max(H.x,h);else H.y=max(H.y,h);}}
float h0=g+max(-acos(clamp(H.x,-1.,1.))-g,-1.5707963),h1=g+min(acos(clamp(H.y,-1.,1.))-g,1.5707963);a+=lN*.25*((cg+2.*h0*sin(g)-cos(2.*h0-g))+(cg+2.*h1*sin(g)-cos(2.*h1-g)));}
a=pow(clamp(a/float(SL),0.,1.),K);
#if RAYS>0
gl_FragColor=vec4(a,rays(P,n1),P.z,1.);
#else
gl_FragColor=vec4(a,0.,P.z,1.);
#endif
}`;
const BLUR=`uniform sampler2D t;uniform vec2 res;void main(){vec3 c=texture2D(t,v).rgb;float w=1.,z=c.b;vec2 s=c.rg;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){if(i==0&&j==0||abs(i)+abs(j)>3)continue;vec3 q=textureLod(t,v+vec2(i,j)/res,0.).rgb;float k=max(0.,1.-abs(q.b-z)/(abs(z)*.035+.004));s+=q.rg*k;w+=k;}gl_FragColor=vec4(s/w,z,1.);}`;
const DOWN=`uniform sampler2D t;uniform vec2 res;uniform float first;vec3 g(float x,float y){return min(texture2D(t,v+vec2(x,y)/res).rgb,vec3(24.));}
void main(){vec3 a=g(-1.,-1.)+g(1.,-1.)+g(-1.,1.)+g(1.,1.),b=g(-2.,-2.)+g(2.,-2.)+g(-2.,2.)+g(2.,2.),c=g(-2.,0.)+g(2.,0.)+g(0.,-2.)+g(0.,2.),m=g(0.,0.);vec3 o=a*.125+b*.03125+c*.0625+m*.125;if(first>.5){float l=max(o.r,max(o.g,o.b));o*=.10+.90*smoothstep(.85,3.2,l);o/=1.+l*.06;}gl_FragColor=vec4(o,1.);}`;
const UP=`uniform sampler2D t;uniform vec2 res;void main(){vec2 p=1./res;vec3 s=texture2D(t,v).rgb*4.;s+=(texture2D(t,v+vec2(p.x,0.)).rgb+texture2D(t,v-vec2(p.x,0.)).rgb+texture2D(t,v+vec2(0.,p.y)).rgb+texture2D(t,v-vec2(0.,p.y)).rgb)*2.;s+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(s/16.,1.);}`;
// сборка мира и рук до свечения
const JOIN=`${IGN}
uniform sampler2D tA,tB,tO,tQ;uniform highp sampler2D tD;uniform vec2 ar,nf;uniform vec3 sun;uniform float hasB,hasQ,ray;
#if SSR>0
uniform vec2 pj;uniform vec3 upv;
float dz(vec2 p){float d=textureLod(tD,p,0.).r;return nf.x*nf.y/((nf.y-nf.x)*d-nf.y);}
vec3 ssr(vec3 c,float g,float z,float n){vec3 P=vec3((v*2.-1.)/pj*-z,z),V=normalize(P),D=reflect(V,upv);if(D.z>.35)return c;float s=.12+.02*-z,hit=0.;vec3 q=P+upv*.02,a=q;for(int i=0;i<SSR;i++){a=q;q+=D*s*(i==0?.3+n:1.);if(q.z>-.05)break;vec2 u=q.xy*pj/-q.z*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;float e=dz(u)-q.z;if(e>0.&&e<s*1.6+.25){hit=1.;break;}s*=1.24;}
if(hit<.5)return c;for(int i=0;i<5;i++){vec3 m=(a+q)*.5;vec2 u=m.xy*pj/-m.z*.5+.5;if(dz(u)>m.z)q=m;else a=m;}vec2 u=q.xy*pj/-q.z*.5+.5,e=smoothstep(vec2(0.),vec2(.08),u)*smoothstep(vec2(1.),vec2(.92),u);float f=.10+.90*pow(1.-clamp(dot(-V,upv),0.,1.),3.);return mix(c,textureLod(tA,u,0.).rgb,g*f*e.x*e.y);}
#endif

vec2 up(sampler2D o,float z){vec2 p=v*ar-.5,f=fract(p),b=(floor(p)+.5)/ar;vec2 s=vec2(0.);float w=0.;for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec3 q=textureLod(o,b+vec2(i,j)/ar,0.).rgb;float k=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)*(1./(.02+abs(q.b-z)/abs(z)*12.))+1e-5;s+=q.rg*k;w+=k;}return s/w;}
void main(){vec4 c4=texture2D(tA,v);vec3 c=c4.rgb;float d=texture2D(tD,v).r,z=nf.x*nf.y/((nf.y-nf.x)*d-nf.y);
#if SSR>0
if(c4.a<.98&&d<.9999)c=ssr(c,1.-c4.a,z,ign(gl_FragCoord.xy));
#endif
vec2 o=up(tO,max(z,-700.));float l=dot(c,vec3(.3,.6,.1)),a=mix(o.r,1.,clamp(l*.22,0.,.45));vec3 al=clamp(c*.6,0.,.8);c*=max(vec3(a),((a*(2.04*al-.33)+(-4.8*al+.64))*a+(2.76*al+.69))*a);c+=sun*o.g*ray;
if(hasB>.5){vec4 b=texture2D(tB,v);if(b.a>0.){float q=hasQ>.5?texture2D(tQ,v).r:1.;c=c*(1.-min(b.a,1.))+b.rgb*mix(q,1.,.12);}}gl_FragColor=vec4(c,1.);}`;
const FINAL=`uniform sampler2D tC,tG;uniform vec2 res;uniform float ex,gl,sharp,vg,t,sat,con;uniform vec3 lift,gain;
${CURVE}
${IGN}
void main(){vec3 c=texture2D(tC,v).rgb;vec2 p=1./res;vec3 n=texture2D(tC,v+vec2(p.x,0.)).rgb,s=texture2D(tC,v-vec2(p.x,0.)).rgb,e=texture2D(tC,v+vec2(0.,p.y)).rgb,w=texture2D(tC,v-vec2(0.,p.y)).rgb;
vec3 mn=min(c,min(min(n,s),min(e,w))),mx=max(c,max(max(n,s),max(e,w)));vec3 k=clamp(min(mn,2.-mx)/max(mx,1e-3),0.,1.);c=clamp((c+(4.*c-n-s-e-w)*.25*sharp*sqrt(k)),mn*.92,mx*1.06+.001);
c+=texture2D(tG,v).rgb*gl;vec2 q=v-.5;c*=1.-vg*smoothstep(.18,.85,dot(q,q)*1.9);c=voltTone(c*ex);
c=sRGBTransferOETF(vec4(c,1.)).rgb;c=(c-.5)*con+.5;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=c*mix(vec3(1.),gain,smoothstep(.25,.95,l))+lift*(1.-smoothstep(0.,.55,l));c+=(ign(gl_FragCoord.xy+t)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
export class Post{
  constructor(ren){this.r=ren;this.q=-1;this.w=this.h=0;this.grade={ex:1,sat:1,con:1.02,lift:[0,0,0],gain:[1,1,1]};this.sun=null;this.sc=new T.Color();this.ray=.0}
  free(){for(const k of['A','B','O','O2','Q','Q2','C'])this[k]&&(this[k].dispose(),this[k].depthTexture?.dispose(),this[k]=null);for(const m of this.mip||[])m.dispose();this.mip=[];for(const m of this.mt||[])m.dispose();this.mt=[]}
  // w, h — размер буфера в точках
  size(q,w,h){
    if(this.q===q&&this.w===w&&this.h===h)return;this.free();this.q=q;this.w=w;this.h=h;const L=this.L=level(q);if(!L.post)return;
    const hf={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false},scene=()=>{const d=new T.DepthTexture(w,h,T.UnsignedIntType);d.minFilter=d.magFilter=T.NearestFilter;return new T.WebGLRenderTarget(w,h,{...hf,depthBuffer:true,samples:L.ms,depthTexture:d})},rt=(x,y,o)=>new T.WebGLRenderTarget(Math.max(1,x|0),Math.max(1,y|0),{...hf,...o});
    this.A=scene();this.B=scene();const k=L.ao[2],aw=Math.ceil(w*k),ah=Math.ceil(h*k),near={minFilter:T.NearestFilter,magFilter:T.NearestFilter};this.O=rt(aw,ah,near);this.O2=rt(aw,ah,near);this.C=rt(w,h);if(L.vao){this.Q=rt(Math.ceil(w/2),Math.ceil(h/2));this.Q2=rt(Math.ceil(w/2),Math.ceil(h/2))}
    this.mip=[];for(let i=1,x=w,y=h;i<=6&&Math.min(x,y)>12;i++){x=Math.ceil(x/2);y=Math.ceil(y/2);this.mip.push(rt(x,y))}
    this.ao=pass(AOFS,U('tD','res','pj','nf','R','K','cw','sm','sh','sd','rl'),{SL:L.ao[0],ST:L.ao[1],RAYS:0});this.aor=L.rays?pass(AOFS,U('tD','res','pj','nf','R','K','cw','sm','sh','sd','rl'),{SL:L.ao[0],ST:L.ao[1],RAYS:L.rays}):null;this.blur=pass(BLUR,U('t','res'));this.down=pass(DOWN,U('t','res','first'));this.up=pass(UP,U('t','res'));this.up.blending=T.CustomBlending;this.up.blendSrc=T.OneFactor;this.up.blendDst=T.OneFactor;this.up.transparent=true;this.join=pass(JOIN,U('tA','tB','tO','tQ','tD','ar','nf','sun','hasB','hasQ','ray','pj','upv'),{SSR:L.ssr||0});this.fin=pass(FINAL,U('tC','tG','res','ex','gl','sharp','vg','t','sat','con','lift','gain'));this.mt=[this.ao,this.aor,this.blur,this.down,this.up,this.join,this.fin].filter(Boolean);
  }
  go(m,to,u){for(const k in u)m.uniforms[k].value=u[k];quad.material=m;this.r.setRenderTarget(to);this.r.render(qs,cam)}
  aoPass(rt,c,to,tmp,R,K,rays){
    const m=rays?this.aor:this.ao,p=c.projectionMatrix.elements,u={tD:rt.depthTexture,res:(this.v0??=new T.Vector2()).set(to.width,to.height),pj:(this.v1??=new T.Vector2()).set(p[0],p[5]),nf:(this.v2??=new T.Vector2()).set(c.near,c.far),R,K};
    if(rays){const s=this.sun;Object.assign(u,{cw:c.matrixWorld,sm:s.shadow.matrix,sh:s.shadow.map.depthTexture||s.shadow.map.texture,sd:this.sd,rl:55})}this.go(m,tmp,u);this.go(this.blur,to,{t:tmp.texture,res:this.v0});
  }
  // draw — мир, hands — руки (или null); обе функции рисуют в подставленный буфер
  render(world,c,hands,vc,t){
    const r=this.r,L=this.L;if(!L.post){r.setRenderTarget(null);r.toneMapping=TONE;r.toneMappingExposure=this.grade.ex;r.clear();world();if(hands){r.clearDepth();hands()}return}
    const cc=r.getClearColor(this.c0??=new T.Color()).clone(),ca=r.getClearAlpha();r.toneMapping=T.NoToneMapping;r.setRenderTarget(this.A);r.clear();world();
    if(hands){r.setRenderTarget(this.B);r.setClearColor(0,0);r.clear();hands();r.setClearColor(cc,ca)}
    const s=this.sun,rays=!!(this.aor&&this.ray>0&&s?.shadow.map&&s.castShadow);if(rays){(this.sd??=new T.Vector3()).copy(s.position).sub(s.target.position).normalize();this.sc.copy(s.color).multiplyScalar(s.intensity)}
    this.aoPass(this.A,c,this.O,this.O2,1.15,1.35,rays);const q=hands&&this.Q;if(q)this.aoPass(this.B,vc,this.Q,this.Q2,.045,1.25,false);
    this.go(this.join,this.C,{tA:this.A.texture,tB:this.B.texture,tO:this.O.texture,tQ:q?this.Q.texture:null,tD:this.A.depthTexture,ar:(this.v3??=new T.Vector2()).set(this.O.width,this.O.height),nf:(this.v4??=new T.Vector2()).set(c.near,c.far),sun:this.sc,hasB:hands?1:0,hasQ:q?1:0,ray:rays?this.ray:0,pj:(this.v8??=new T.Vector2()).set(c.projectionMatrix.elements[0],c.projectionMatrix.elements[5]),upv:(this.v9??=new T.Vector3()).set(0,1,0).transformDirection(c.matrixWorldInverse)});
    const P=this.mip,vz=this.v5??=new T.Vector2();let src=this.C;for(let i=0;i<P.length;i++){this.go(this.down,P[i],{t:src.texture,res:vz.set(src.width,src.height),first:i?0:1});src=P[i]}const ac=r.autoClear;r.autoClear=false;for(let i=P.length-1;i>0;i--)this.go(this.up,P[i-1],{t:P[i].texture,res:vz.set(P[i].width,P[i].height)});r.autoClear=ac;
    const g=this.grade;this.go(this.fin,null,{tC:this.C.texture,tG:P[0].texture,res:vz.set(this.w,this.h),ex:g.ex,gl:g.glow??.055,sharp:.55,vg:.22,t:(t*60|0)%64*5.588,sat:g.sat,con:g.con,lift:(this.v6??=new T.Vector3()).fromArray(g.lift),gain:(this.v7??=new T.Vector3()).fromArray(g.gain)});r.toneMapping=TONE;
  }
}
