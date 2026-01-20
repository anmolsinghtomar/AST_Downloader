const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    downloadVideo: (url, options) => ipcRenderer.invoke('download-video', url, options),
    onProgress: (callback) => ipcRenderer.on('download-progress', (event, value) => callback(value)),
    getVersion: () => ipcRenderer.invoke('get-app-version'),
    openFolder: () => ipcRenderer.invoke('open-folder'),
    openFile: (path) => ipcRenderer.invoke('open-file', path),
    platform: process.platform
});
