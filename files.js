// Отдача файлов игры: и по http, и напрямую окну программы.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.bin':'application/octet-stream','.woff2':'font/woff2'};
// в сборке .exe нужные файлы библиотек лежат в lib, при обычном запуске — в node_modules
const lib=(n,p)=>fs.existsSync(path.join(root,'lib',n))?path.join(root,'lib',n):path.join(root,'node_modules',p);
const mounts=[['/shared/',path.join(root,'shared')],['/three/',lib('three','three/build')],['/addons/',lib('addons','three/examples/jsm')],['/fonts/',lib('fonts','@fontsource-variable/sofia-sans-condensed/files')],['/',path.join(root,'public')]];
export async function asset(url){
  let u;try{u=decodeURIComponent(new URL(url,'http://x').pathname)}catch{return{code:400,body:''}}
  if(u==='/')u='/index.html';const [pre,dir]=mounts.find(m=>u.startsWith(m[0])),f=path.join(dir,u.slice(pre.length));
  if(!f.startsWith(dir+path.sep))return{code:403,body:''};
  try{return{code:200,type:MIME[path.extname(f)]||'application/octet-stream',body:await fs.promises.readFile(f)}}catch{return{code:404,body:'404'}}
}
