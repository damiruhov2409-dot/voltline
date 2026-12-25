// Единственное, что странице игры доступно от программы.
const {contextBridge,ipcRenderer}=require('electron'),boot=ipcRenderer.sendSync('boot');
contextBridge.exposeInMainWorld('volt',{host:boot.host,full:boot.full,keep:boot.keep,save:o=>ipcRenderer.send('keep',o),share:()=>ipcRenderer.invoke('share'),setFull:v=>ipcRenderer.send('full',!!v),onFull:f=>{ipcRenderer.on('full',(_,v)=>f(v))}});
