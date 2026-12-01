const { app, BrowserWindow, ipcMain, safeStorage, session } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');

const isDev = !app.isPackaged;
const rendererUrl = process.env.ASSER_RENDERER_URL || 'http://localhost:3000';
const backendUrl = (process.env.ASSER_BACKEND_URL || 'https://updates.asser.app').replace(/\/$/, '');
const keyFile = path.join(app.getPath('userData'), 'provider-key.bin');
let mainWindow;

function readApiKey() {
  try {
    if (!fs.existsSync(keyFile) || !safeStorage.isEncryptionAvailable()) return '';
    return safeStorage.decryptString(fs.readFileSync(keyFile));
  } catch { return ''; }
}

function saveApiKey(value) {
  if (!value) { try { fs.rmSync(keyFile, { force: true }); } catch {} return; }
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure local storage is unavailable on this device.');
  fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  fs.writeFileSync(keyFile, safeStorage.encryptString(value), { mode: 0o600 });
}

function getJson(urlString) {
  return new Promise((resolve, reject) => {
    const target = new URL(urlString);
    const client = target.protocol === 'http:' ? http : https;
    const request = client.get(target, { headers: { Accept: 'application/json' } }, response => {
      let data = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { data += chunk; });
      response.on('end', () => {
        try { const parsed = JSON.parse(data); if (response.statusCode >= 400) reject(new Error(parsed?.error || `Backend error ${response.statusCode}`)); else resolve(parsed); }
        catch { reject(new Error('The Asser backend returned invalid JSON.')); }
      });
    });
    request.setTimeout(8000, () => request.destroy(new Error('Asser backend request timed out.')));
    request.on('error', reject);
  });
}

function configureAutoUpdater() {
  if (!app.isPackaged) return;
  try {
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.setFeedURL({ provider: 'generic', url: `${backendUrl}/updates/` });
    autoUpdater.on('update-available', info => mainWindow?.webContents.send('asser:update-available', info));
    autoUpdater.on('update-downloaded', info => mainWindow?.webContents.send('asser:update-downloaded', info));
    autoUpdater.on('error', error => mainWindow?.webContents.send('asser:update-error', error.message));
  } catch (error) { console.warn('Auto-update setup failed:', error.message); }
}

function openWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: '#07111e',
    title: 'Asser',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: true,
    },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    mainWindow.webContents.send('asser:external-navigation', url);
    return { action: 'deny' };
  });
  if (isDev) mainWindow.loadURL(rendererUrl);
  else mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

function postJson(url, body, headers) {
  return new Promise((resolve, reject) => {
    const request = https.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers } }, response => {
      let data = '';
      response.on('data', chunk => { data += chunk; });
      response.on('end', () => {
        try { const parsed = JSON.parse(data); if (response.statusCode >= 400) reject(new Error(parsed?.error?.message || `Provider error ${response.statusCode}`)); else resolve(parsed); }
        catch { reject(new Error('The provider returned an unreadable response.')); }
      });
    });
    request.on('error', reject);
    request.write(JSON.stringify(body));
    request.end();
  });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(['media', 'geolocation'].includes(permission));
  });
  ipcMain.handle('asser:get-key-state', () => ({ connected: Boolean(readApiKey()) }));
  ipcMain.handle('asser:save-key', (_event, value) => { saveApiKey(String(value || '').trim()); return { connected: Boolean(value) }; });
  ipcMain.handle('asser:get-remote-config', async () => getJson(`${backendUrl}/api/ui-config`));
  ipcMain.handle('asser:check-update', async () => {
    if (!app.isPackaged) return { available: false, reason: 'development' };
    const result = await autoUpdater.checkForUpdates();
    return { available: Boolean(result?.updateInfo && result.updateInfo.version !== app.getVersion()), version: result?.updateInfo?.version || null };
  });
  ipcMain.handle('asser:download-update', async () => { await autoUpdater.downloadUpdate(); return { started: true }; });
  ipcMain.handle('asser:install-update', () => { autoUpdater.quitAndInstall(); return { started: true }; });
  ipcMain.handle('asser:ask', async (_event, { prompt, pageUrl, pageText }) => {
    const apiKey = readApiKey();
    if (!apiKey) throw new Error('Add your OpenAI API key in Settings first.');
    const context = `${pageUrl ? `\nThe user is viewing: ${pageUrl}` : ''}${pageText ? `\n\nUser-approved page text:\n${String(pageText).slice(0, 18000)}` : ''}`;
    const result = await postJson('https://api.openai.com/v1/chat/completions', { model: 'gpt-4o-mini', messages: [{ role: 'system', content: 'You are Asser, a concise browser assistant. Never claim to have read page contents unless they are provided.' }, { role: 'user', content: `${prompt}${context}` }], temperature: 0.2 }, { Authorization: `Bearer ${apiKey}` });
    return result?.choices?.[0]?.message?.content || 'No answer was returned.';
  });
  configureAutoUpdater();
  openWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) openWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
