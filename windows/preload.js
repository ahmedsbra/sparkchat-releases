'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('sparkDesktop', {
  focusCall: () => ipcRenderer.send('spark-focus-call'),
  focusMessage: (name) => ipcRenderer.send('spark-focus-message', name),
});
