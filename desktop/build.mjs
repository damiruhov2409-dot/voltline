// Собирает dist/VOLTLINE.exe: складывает нужные игре файлы в app/ и отдаёт их electron-builder.
import fs from 'node:fs';import path from 'node:path';import {build,Platform} from 'electron-builder';
const here=import.meta.dirname,root=path.dirname(here),app=path.join(here,'app'),nm=path.join(root,'node_modules'),dir=process.argv.includes('--dir');
const cp=(a,b)=>fs.cpSync(a,path.join(app,b),{recursive:true}),{version,dependencies}=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
if(!fs.existsSync(path.join(nm,'three')))throw Error('Сначала выполните npm install в папке игры');
const deep=path.join(here,'node_modules/app-builder-lib/templates/nsis/include/StdUtils.nsh');if(!dir&&process.platform==='win32'&&deep.length>=259)throw Error('Путь к папке слишком длинный для сборщика. Перенесите игру ближе к корню диска, например в C:\\Games\\voltline');
fs.rmSync(app,{recursive:true,force:true});fs.mkdirSync(app);
for(const f of['server.js','files.js','keep.js','room.js','bots.js','ranked','shared','public'])cp(path.join(root,f),f);
for(const f of['main.mjs','host.mjs','preload.cjs','discord.mjs'])cp(path.join(here,f),f);
cp(path.join(nm,'ws'),'node_modules/ws');
for(const f of['three.module.js','three.core.js'])cp(path.join(nm,'three/build',f),'lib/three/'+f);
cp(path.join(nm,'@fontsource-variable/sofia-sans-condensed/files'),'lib/fonts');
// из дополнений three.js берём только те, что игра подключает, вместе с их собственными зависимостями
const jsm=path.join(nm,'three/examples/jsm'),done=new Set(),add=f=>{if(done.has(f))return;done.add(f);const s=fs.readFileSync(path.join(jsm,f),'utf8');cp(path.join(jsm,f),'lib/addons/'+f);for(const m of s.matchAll(/from\s*['"](\.[^'"]+)['"]/g))add(path.posix.join(path.posix.dirname(f),m[1]))};
for(const f of fs.readdirSync(path.join(root,'public/js')))for(const m of fs.readFileSync(path.join(root,'public/js',f),'utf8').matchAll(/['"]\/addons\/([^'"]+)['"]/g))add(m[1]);
fs.writeFileSync(path.join(app,'lib/LICENSES.txt'),['three','ws','@fontsource-variable/sofia-sans-condensed'].map(n=>`=== ${n}\n`+fs.readFileSync(path.join(nm,n,'LICENSE'),'utf8')).join('\n\n'));
fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({name:'voltline',productName:'VOLTLINE',description:'VOLTLINE',author:'VOLTLINE',version,private:true,type:'module',main:'main.mjs',dependencies:{ws:dependencies.ws}}));
const out=await build({projectDir:here,targets:Platform.WINDOWS.createTarget(dir?'dir':'portable'),publish:'never',config:{
  appId:'local.voltline.game',productName:'VOLTLINE',directories:{app:'app',output:'../dist',buildResources:'res'},files:['**/*'],asar:true,npmRebuild:false,electronVersion:JSON.parse(fs.readFileSync(path.join(here,'package.json'),'utf8')).devDependencies.electron,electronLanguages:['ru','en-US'],
  win:{icon:'res/icon.svg'},portable:{artifactName:'VOLTLINE.exe',unpackDirName:'voltline-game',splashImage:path.join(here,'res/splash.bmp')},
  electronFuses:{runAsNode:false,enableNodeOptionsEnvironmentVariable:false,enableNodeCliInspectArguments:false,onlyLoadAppFromAsar:true}}});
console.log(out.join('\n'));
