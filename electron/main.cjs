const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const parseReplay = require('fortnite-replay-parser');
const { YuniteApi } = require('yunite');

let yuniteClient = null;
let yuniteGuildId = null;

function clean(value, depth = 0) {
  if (value === null || value === undefined || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value ?? null;
  if (depth > 6) return null;
  if (Buffer.isBuffer(value)) return { byteLength: value.length };
  if (Array.isArray(value)) return value.slice(0, 10000).map(item => clean(item, depth + 1));
  if (typeof value === 'object') {
    const output = {};
    for (const [key, child] of Object.entries(value)) {
      if (typeof child !== 'function') output[key] = clean(child, depth + 1);
    }
    return output;
  }
  return null;
}

ipcMain.handle('replay:parse', async (_event, bytes) => {
  if (!bytes || !ArrayBuffer.isView(bytes)) throw new Error('Replay file data was not received.');
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (buffer.length < 64) throw new Error('This file is too small to be a Fortnite replay.');
  const parsed = await parseReplay(buffer, { parseLevel: 10, parseEvents: true, parsePackets: true, debug: false });
  const gameData = parsed.gameData || {};
  const zones = Array.isArray(gameData.safeZones) ? gameData.safeZones : [];
  const players = Array.isArray(gameData.players) ? gameData.players : [];
  return {
    header: clean(parsed.header), info: clean(parsed.info), zones: clean(zones),
    players: clean(players), events: clean(Array.isArray(parsed.events) ? parsed.events.slice(0, 2000) : []),
    counts: { zones: zones.length, players: players.length, events: Array.isArray(parsed.events) ? parsed.events.length : 0 }
  };
});

ipcMain.handle('yunite:connect', async (_event, { token, guildId }) => {
  if (typeof token !== 'string' || !token.trim()) throw new Error('Enter your Yunite API v3 token.');
  if (typeof guildId !== 'string' || !/^\d{15,22}$/.test(guildId.trim())) throw new Error('Enter a valid Discord server ID.');
  if (yuniteClient) yuniteClient.dispose();
  yuniteClient = new YuniteApi(token.trim(), false, true, { timeout: 20000, requestTimeout: 45000, maxRetries: 2 });
  yuniteGuildId = guildId.trim();
  try {
    const response = await yuniteClient.getTournaments(yuniteGuildId, { page: 1, pageSize: 100 });
    return clean(response.data);
  } catch (error) {
    yuniteClient.dispose();
    yuniteClient = null;
    yuniteGuildId = null;
    throw new Error(error?.response?.data?.message || error.message || 'Yunite connection failed.');
  }
});

ipcMain.handle('yunite:matches', async (_event, tournamentId) => {
  if (!yuniteClient || !yuniteGuildId) throw new Error('Connect to Yunite first.');
  const response = await yuniteClient.getMatches(yuniteGuildId, String(tournamentId));
  return clean(response.data);
});

ipcMain.handle('yunite:match', async (_event, { tournamentId, sessionId, round }) => {
  if (!yuniteClient || !yuniteGuildId) throw new Error('Connect to Yunite first.');
  const query = { includeLive: false, includeLocations: true };
  if (Number.isInteger(round)) query.round = round;
  const [leaderboard, analytics] = await Promise.all([
    yuniteClient.getSingleLeaderboard(yuniteGuildId, String(tournamentId), String(sessionId), query),
    yuniteClient.getMatchAnalytics(yuniteGuildId, String(tournamentId), String(sessionId), Number.isInteger(round) ? round : undefined)
  ]);
  return { leaderboard: clean(leaderboard.data), analytics: clean(analytics.data) };
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1050, minHeight: 700,
    backgroundColor: '#080b12', title: 'Yunite Replay',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false }
  });
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('before-quit', () => { if (yuniteClient) yuniteClient.dispose(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
