const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('yuniteReplay', {
  parseReplay: (bytes) => ipcRenderer.invoke('replay:parse', bytes)
});
