const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('yuniteReplay', {
  parseReplay: (bytes) => ipcRenderer.invoke('replay:parse', bytes),
  connectYunite: (token, guildId) => ipcRenderer.invoke('yunite:connect', { token, guildId }),
  getYuniteMatches: (tournamentId) => ipcRenderer.invoke('yunite:matches', tournamentId),
  getYuniteMatch: (tournamentId, sessionId, round) => ipcRenderer.invoke('yunite:match', { tournamentId, sessionId, round })
});
