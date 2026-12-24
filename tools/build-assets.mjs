// Собирает игровые ассеты из CC0-наборов: node tools/build-assets.mjs <папка guns> <папка kenney> <папка anim>
import fs from 'node:fs';import path from 'node:path';
const [,,GUNS,KEN,ANIM]=process.argv,out='public/assets';fs.mkdirSync(out,{recursive:true});
// часть: [имя, xmin,xmax,ymin,ymax] — деталь попадает в часть, если целиком лежит в рамке
const SRC={
  chizh:['Pistol_5',.112,[['slide',-.4,1.42,.38,.8]],{keep:[1.05,1.5,.45,.64]}],
  strizh:['Pistol_1',.112,[['slide',-.4,1.47,.41,.8]],{keep:[1.1,1.5,.48,.67]}],
  faza:['Pistol_6',.112,[['slide',-.4,2.09,.41,.8]],{keep:[1.7,2.2,.48,.67]}],
  kulak:['Revolver_2',.135,[['cyl',.39,.75,.24,.56],['hammer',.05,.32,.4,.56]]],
  osa:['SubmachineGun_1',.15,[['mag',.69,1.12,-.8,.33]]],
  shmel:['SubmachineGun_3',.15,[['mag',.61,.93,-.8,.28]]],
  strekot:['SubmachineGun_5',.145,[['mag',.69,1.02,-.8,.2]]],
  molot:['Shotgun_3',.165,[['pump',1.6,2.6,-.2,.14]]],
  duplet:['Shotgun_SawedOff',.15,[]],
  granit:['AssaultRifle_2',.163,[['mag',.7,1.63,-.8,.42]]],
  linza:['AssaultRifle2_2',.178,[['mag',.63,1.2,-.75,.38]]],
  klin:['Bullpup_1',.15,[['mag',-1.22,-.77,-.35,.34]]],
  lis:['SniperRifle_4',.155,[['bolt',.2,.4,.05,.5]],{boltZ:.25}],
  igla:['SniperRifle_3',.158,[['bolt',.28,.38,.2,.5]],{boltZ:.25}],
  blade:['Accessories/Bayonet',.25,[]],
};
const q=(a,s)=>Buffer.from(new Int16Array(a.map(v=>Math.round(v*s))).buffer).toString('base64');
function pack(tris,scale,parts,opt={}){
  // tris: [{m,v:[[x,y,z]*3]}]; связные компоненты по совпадающим вершинам
  const par=[],id=new Map(),f=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a},k=v=>v.map(t=>t.toFixed(4)).join();
  for(const t of tris)t.i=t.v.map(v=>{const s=k(v);if(!id.has(s)){id.set(s,par.length);par.push(par.length)}return id.get(s)});
  for(const t of tris)for(const i of t.i)par[f(i)]=f(t.i[0]);
  const box=new Map();for(const t of tris){const r=f(t.i[0]),b=box.get(r)||[9,-9,9,-9,-9];for(const v of t.v){b[0]=Math.min(b[0],v[0]);b[1]=Math.max(b[1],v[0]);b[2]=Math.min(b[2],v[1]);b[3]=Math.max(b[3],v[1]);b[4]=Math.max(b[4],v[2])}box.set(r,b)}
  const inside=(b,p)=>b[0]>=p[0]&&b[1]<=p[1]&&b[2]>=p[2]&&b[3]<=p[3],tag=new Map();
  for(const[r,b]of box){let n='body';if(!(opt.keep&&inside(b,opt.keep)))for(const p of parts)if(inside(b,p.slice(1))&&(!(p[0]==='bolt'&&opt.boltZ)||b[4]>opt.boltZ))n=p[0];tag.set(r,n)}
  const g={},bb=[9,-9,9,-9];for(const t of tris){const n=tag.get(f(t.i[0]));((g[n]??={})[t.m]??=[]).push(...t.v.flat());for(const v of t.v){bb[0]=Math.min(bb[0],v[0]);bb[1]=Math.max(bb[1],v[0]);bb[2]=Math.min(bb[2],v[1]);bb[3]=Math.max(bb[3],v[1])}}
  const S=4000;for(const n in g)for(const m in g[n])g[n][m]=q(g[n][m],S);return{s:scale/S,box:bb.map(v=>+(v*scale).toFixed(4)),parts:g};
}
const guns={};
for(const[id,[file,sc,parts,opt]]of Object.entries(SRC)){
  const v=[],tris=[];let m='';for(const l of fs.readFileSync(path.join(GUNS,'OBJ',file+'.obj'),'utf8').split('\n')){const p=l.trim().split(/\s+/);if(p[0]==='v')v.push(p.slice(1,4).map(Number));else if(p[0]==='usemtl')m=p[1];else if(p[0]==='f'){const i=p.slice(1).map(s=>parseInt(s)-1);for(let k=2;k<i.length;k++)tris.push({m,v:[v[i[0]],v[i[k-1]],v[i[k]]]})}}
  guns[id]=pack(tris,sc,parts,opt);console.log(id,file,tris.length,Object.keys(guns[id].parts).join('+'));
}
const glb=f=>{const b=fs.readFileSync(f),l=b.readUInt32LE(12);return{j:JSON.parse(b.subarray(20,20+l)),bin:b.subarray(28+l)}};
const N={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},TA={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const read=(g,i)=>{const a=g.j.accessors[i],bv=g.j.bufferViews[a.bufferView],T=TA[a.componentType],n=a.count*N[a.type],o=(bv.byteOffset||0)+(a.byteOffset||0);return new T(g.bin.buffer.slice(g.bin.byteOffset+o,g.bin.byteOffset+o+n*T.BYTES_PER_ELEMENT))};
for(const L of (process.env.KENNEY||'D').split('')){
  const g=glb(path.join(KEN,'Models/GLTF format/blaster'+L+'.glb')),tris=[];
  for(const p of g.j.meshes[0].primitives){const v=read(g,p.attributes.POSITION),ix=read(g,p.indices),P=i=>[v[i*3+2],v[i*3+1],-v[i*3]];for(let i=0;i<ix.length;i+=3)tris.push({m:'K_'+g.j.materials[p.material].name,v:[P(ix[i]),P(ix[i+1]),P(ix[i+2])]})}
  guns[process.env.KENNEY?'k'+L:'val']=pack(tris,1,[]);
}
fs.writeFileSync(out+'/guns.json',JSON.stringify(guns));
// --- анимации: только нужные клипы, без постоянных дорожек
const KEEP=['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Crouch_Fwd_Loop','Crouch_Idle_Loop','Jump_Loop','Death01','Hit_Chest','Hit_Head','Pistol_Aim_Neutral','Pistol_Idle_Loop','Pistol_Reload','Pistol_Shoot','Fixing_Kneeling','Sword_Idle','Sword_Attack'];
const dir=path.join(ANIM,'Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb'),g=glb(dir),j=g.j,acc=[],bvs=[],buf=[];let off=0;const map=new Map();
const put=(arr,a,extra={})=>{const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(4-b.length%4)%4;bvs.push({buffer:0,byteOffset:off,byteLength:b.length});buf.push(b,Buffer.alloc(pad));off+=b.length+pad;acc.push({bufferView:bvs.length-1,componentType:a.componentType,type:a.type,count:arr.length/N[a.type],...(a.normalized?{normalized:true}:{}),...extra});return acc.length-1};
const mm=i=>({min:j.accessors[i].min,max:j.accessors[i].max}),cp=i=>{if(!map.has(i))map.set(i,put(read(g,i),j.accessors[i],j.accessors[i].min?mm(i):{}));return map.get(i)};
for(const m of j.meshes)for(const p of m.primitives){for(const k in p.attributes)if(/TEXCOORD_[1-9]|TANGENT|COLOR/.test(k))delete p.attributes[k];else p.attributes[k]=cp(p.attributes[k]);p.indices=cp(p.indices)}
for(const s of j.skins)s.inverseBindMatrices=cp(s.inverseBindMatrices);
j.animations=j.animations.filter(a=>KEEP.includes(a.name)).map(a=>{const samplers=[],channels=[];for(const c of a.channels){const s=a.samplers[c.sampler],o=read(g,s.output),n=j.nodes[c.target.node],k=c.target.path,w=k==='rotation'?4:3,rest=n[k]||(k==='scale'?[1,1,1]:k==='rotation'?[0,0,0,1]:[0,0,0]);let flat=true;for(let i=0;i<o.length&&flat;i++)if(Math.abs(o[i]-o[i%w])>2e-4)flat=false;if(flat&&k!=='rotation'&&rest.every((r,i)=>Math.abs(r-o[i])<1e-3))continue;const t=flat?Float32Array.of(0):null;const input=flat?(map.get('z')??(map.set('z',put(t,{componentType:5126,type:'SCALAR'},{min:[0],max:[0]})),map.get('z'))):cp(s.input);samplers.push({input,output:flat?put(o.slice(0,w),j.accessors[s.output]):cp(s.output),interpolation:flat?'STEP':s.interpolation});channels.push({sampler:samplers.length-1,target:c.target})}return{name:a.name,samplers,channels}});
j.accessors=acc;j.bufferViews=bvs;j.buffers=[{byteLength:off}];delete j.images;delete j.textures;delete j.samplers;delete j.extensionsUsed;delete j.extensionsRequired;
let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const h=Buffer.alloc(20),h2=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+off,8);h.writeUInt32LE(js.length,12);h.write('JSON',16);h2.writeUInt32LE(off,0);h2.write('BIN\0',4);
fs.writeFileSync(out+'/soldier.glb',Buffer.concat([h,js,h2,...buf]));
for(const f of fs.readdirSync(out))console.log(f,fs.statSync(path.join(out,f)).size);
