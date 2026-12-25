// Окно игры для Windows. Сервер матчей работает внутри программы, страница берётся из её же файлов.
import {app,BrowserWindow,utilityProcess,Menu,protocol,ipcMain,screen} from 'electron';import fs from 'node:fs';import path from 'node:path';
import {asset} from './files.js';import * as keep from './keep.js';
import {discord} from './discord.mjs';
protocol.registerSchemesAsPrivileged([{scheme:'volt',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
app.commandLine.appendSwitch('force_high_performance_gpu');Menu.setApplicationMenu(null);
let win=null;const file=()=>path.join(app.getPath('userData'),'window.json');
const conf={full:true};try{Object.assign(conf,JSON.parse(fs.readFileSync(file(),'utf8')))}catch{}
const setFull=v=>{conf.full=!!v;try{fs.writeFileSync(file(),JSON.stringify(conf))}catch{}win.setFullScreen(conf.full);win.webContents.send('full',conf.full)};
// сервер матчей живёт отдельно (host.mjs); если он упадёт, поднимаем снова на том же порту, и страница подключится сама
let host=null,port=0,quit=false;const wait={own:[],share:[]},ask=(t,o)=>new Promise(r=>{wait[t].push(r);host.postMessage({t,...o})});
async function serve(){
  host=utilityProcess.fork(path.join(import.meta.dirname,'host.mjs'),[],{serviceName:'VOLTLINE'});
  host.on('message',m=>wait[m.t].splice(0).forEach(r=>r(m)));host.on('exit',()=>{wait.share.splice(0).forEach(r=>r({list:[]}));if(!quit)setTimeout(serve,500)});
  port=(await ask('own',{port})).port;
}
app.on('before-quit',()=>quit=true);
if(!app.requestSingleInstanceLock())app.quit();else{
  app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
  app.on('window-all-closed',()=>app.quit());
  // не await: готовность приходит только после загрузки этого файла
  app.whenReady().then(start,e=>{console.error(e);app.exit(1)});
}
async function start(){
  protocol.handle('volt',async q=>{const a=await asset(q.url);return new Response(a.body,{status:a.code,headers:{'content-type':a.type||'text/plain'}})});
  await serve();
  ipcMain.on('boot',e=>{e.returnValue={host:`127.0.0.1:${port}`,full:conf.full,keep:keep.read()}});ipcMain.on('keep',(_,o)=>keep.write(o));
  ipcMain.handle('share',async()=>(await ask('share')).list);ipcMain.on('full',(e,v)=>{if(!!v!==conf.full)setFull(v)});
  const area=screen.getPrimaryDisplay().workAreaSize;
  win=new BrowserWindow({title:'VOLTLINE',width:Math.min(1600,area.width),height:Math.min(900,area.height),minWidth:1024,minHeight:640,show:false,fullscreen:conf.full,backgroundColor:'#0b0c0e',
    webPreferences:{preload:path.join(import.meta.dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,autoplayPolicy:'no-user-gesture-required',spellcheck:false}});
  const w=win.webContents;w.session.setPermissionRequestHandler((_,p,cb)=>cb(['pointerLock','fullscreen','keyboardLock'].includes(p)));
  w.setWindowOpenHandler(()=>({action:'deny'}));w.on('will-navigate',e=>e.preventDefault());
  w.on('render-process-gone',(_,d)=>{if(d.reason!=='clean-exit')w.reload()});
  win.once('ready-to-show',()=>win.show());win.on('closed',()=>win=null);
  win.loadURL('volt://game/');
  discord('1585978762628177992','https://cdn.discordapp.com/app-icons/1585978762628177992/eae44b5fa4cd6eb4bb9f86ee0a9dca31.png?size=512');
}
