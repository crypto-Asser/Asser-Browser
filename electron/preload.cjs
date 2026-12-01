const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('asserDesktop', {
  isDesktop: true,
  getKeyState: () => ipcRenderer.invoke('asser:get-key-state'),
  saveApiKey: value => ipcRenderer.invoke('asser:save-key', value),
  ask: payload => ipcRenderer.invoke('asser:ask', payload),
  getRemoteConfig: () => ipcRenderer.invoke('asser:get-remote-config'),
  checkForUpdate: () => ipcRenderer.invoke('asser:check-update'),
  downloadUpdate: () => ipcRenderer.invoke('asser:download-update'),
  installUpdate: () => ipcRenderer.invoke('asser:install-update'),
  onUpdateAvailable: callback => ipcRenderer.on('asser:update-available', (_event, info) => callback(info)),
  onUpdateDownloaded: callback => ipcRenderer.on('asser:update-downloaded', (_event, info) => callback(info)),
  onUpdateError: callback => ipcRenderer.on('asser:update-error', (_event, message) => callback(message)),
  onExternalNavigation: callback => ipcRenderer.on('asser:external-navigation', (_event, url) => callback(url)),
});
