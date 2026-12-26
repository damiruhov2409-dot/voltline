// Материалы рук и клинков вблизи. Дополняют обычный MeshStandard/MeshPhysical, поэтому свет, тени и отражения карты работают как у всего остального.
// Сила отражений задаётся здесь, а не через material.envMapIntensity: three.js не применяет его к scene.environment.
export const LEVEL={value:.5}; // сколько света вокруг игрока; main.js обновляет каждый кадр, в витринах — постоянная
const patch=(m,name,f)=>{const was=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=function(s,r){was?.call(this,s,r);f(s)};m.customProgramCacheKey=()=>key+'|'+name;return m};
// Перчатка. Зоны берутся из карты шероховатости: ткань и замша остаются матовыми, тиснёная кожа блестит, резина и карбон глаже всех.
// Чёрная кожа отражает 3–4 % света, а не ноль, иначе в тени ладонь превращается в силуэт. Канты и швы — выпуклые места карты нормалей — потёрты
export const leather=m=>patch(m,'leather',s=>{s.fragmentShader=s.fragmentShader
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
float gR=roughnessFactor,gA=texture2D(aoMap,vAoMapUv).r,gL=dot(diffuseColor.rgb,vec3(.3,.6,.1));
diffuseColor.rgb+=vec3(.021,.0205,.0215)*(1.-smoothstep(0.,.045,gL))*(.35+.65*gA);
{vec2 e=1.3/vec2(textureSize(normalMap,0));float c=texture2D(normalMap,vNormalMapUv+vec2(e.x,0.)).x-texture2D(normalMap,vNormalMapUv-vec2(e.x,0.)).x+texture2D(normalMap,vNormalMapUv+vec2(0.,e.y)).y-texture2D(normalMap,vNormalMapUv-vec2(0.,e.y)).y;
vec2 q=vNormalMapUv*46.;float n=.5+.5*sin(q.x*1.7+sin(q.y*2.3)*1.9)*sin(q.y*1.3+sin(q.x*1.1)*2.1),w=smoothstep(.10,.42,c)*(.35+.65*n)*smoothstep(.45,.8,gA);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.45+.030,w*.55);
roughnessFactor=clamp(max(gR-.24*smoothstep(.93,.72,gR),min(gR,.50))+(1.-gA)*.18-w*.08,.42,1.);}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{float fz=pow(1.-saturate(dot(normal,geometryViewDir)),2.6)*smoothstep(.72,.92,gR);reflectedLight.indirectDiffuse+=irradiance*fz*.11*vec3(.86,.93,1.);}`)});
// Сталь: k — сила отражений, g — яркость бликов. Два вытянутых блика стоят на месте, как окна в студии, и пробегают по клинку, когда он поворачивается
export const steel=(m,k=1.35,g=1)=>patch(m,'steel'+k+'_'+g,s=>{s.uniforms.uLv=LEVEL;s.fragmentShader='uniform float uLv;\n'+s.fragmentShader.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
#ifdef USE_ENVMAP
{vec3 rv=reflect(-geometryViewDir,geometryNormal);float w=.07+material.roughness*.34,a=1.-smoothstep(0.,w,abs(rv.y-.42-rv.x*.28)),b=1.-smoothstep(0.,w*.6,abs(rv.y+.16-rv.x*.62));
radiance=radiance*${k.toFixed(3)}+uLv*${g.toFixed(3)}*(a*a*1.15+b*b*.5)*vec3(1.,.985,.955);}
#endif`)});
