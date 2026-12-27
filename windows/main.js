'use strict';
// SparkChat Windows v3.7.0 — wrapper to Ahmed's SparkChat server.
// Web content auto-updates on open before login (server-side version check).
// v3.6.0: incoming call while idle/minimized brings the window front directly.
const { app, BrowserWindow, Menu, session, shell, ipcMain, Notification, Tray } = require('electron');
const path = require('path');
const HOME = 'https://cfo-ahmedsbraa.tail4a1e1b.ts.net/';
let win = null; let tray = null; let quitting = false;
function bringFront() {
  if (!win) { create(); return; }
  if (win.isMinimized()) win.restore();
  win.show(); win.focus(); win.flashFrame(true);
  setTimeout(() => { try { win.flashFrame(false); } catch {} }, 4000);
}
function create() {
  win = new BrowserWindow({ width: 1280, height: 860, title: 'SparkChat v3.7.0',
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: { nodeIntegration: false, contextIsolation: true,
      preload: path.join(__dirname, 'preload.js') } });
  Menu.setApplicationMenu(null);
  // mic/camera for calls on Ahmed's own SparkChat domain only
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => {
    const url = wc.getURL() || '';
    cb(url.startsWith(HOME) && ['media', 'notifications', 'geolocation'].includes(permission));
  });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.loadURL(HOME);
  // v3.7.0 close = hide to tray, app stays active with internet and
  // pops front on incoming message/call. Real quit from tray menu.
  win.on('close', (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });
  win.on('closed', () => { win = null; });
}
// one instance only: second launch focuses the running window
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', bringFront);
  function makeTray() {
    try {
      tray = new Tray(path.join(__dirname, 'icon.png'));
      tray.setToolTip('SparkChat — نشط في الخلفية');
      tray.setContextMenu(Menu.buildFromTemplate([
        { label: 'فتح SparkChat', click: bringFront },
        { type: 'separator' },
        { label: 'إنهاء', click: () => { quitting = true; app.quit(); } },
      ]));
      tray.on('click', bringFront);
    } catch {}
  }
  ipcMain.on('spark-focus-message', (_e, name) => {
    bringFront(); // v3.7.0 incoming message activates/opens the app
    try {
      const n = new Notification({ title: 'SparkChat — رسالة جديدة 💬',
        body: 'من ' + (name || 'صديق'), urgency: 'critical' });
      n.on('click', bringFront); n.show();
    } catch {}
  });
  ipcMain.on('spark-focus-call', () => {
    bringFront();
    try {
      const n = new Notification({ title: 'SparkChat — مكالمة واردة 📞',
        body: 'اضغط للفتح والرد', urgency: 'critical', silent: true }); // v3.7.5 SparkChat tone only
      n.on('click', bringFront); n.show();
    } catch {}
  });
  // silent shell auto-update on open: newer installer on Ahmed's server
  // downloads and installs /S with no clicks, then relaunches (runAfterFinish).
  async function checkShellUpdate() {
    try {
      const r = await fetch(HOME + 'app-version.json?t=' + Date.now());
      const info = await r.json();
      const w = info && info.windows;
      if (!w || !w.version || !w.url) return;
      const newer = String(w.version).split('.').map(Number)
        .some((n, i) => n > (app.getVersion().split('.').map(Number)[i] || 0) &&
          String(w.version).split('.').map(Number).slice(0, i)
            .every((m, j) => m === (app.getVersion().split('.').map(Number)[j] || 0)));
      if (!newer) return;
      const fs = require('fs'), os = require('os');
      const dest = path.join(os.tmpdir(), 'SparkChat-Setup-' + w.version + '.exe');
      const dl = await fetch(w.url);
      if (!dl.ok) return;
      fs.writeFileSync(dest, Buffer.from(await dl.arrayBuffer()));
      require('child_process').spawn(dest, ['/S'], { detached: true, stdio: 'ignore' }).unref();
      app.quit();
    } catch {}
  }
  app.whenReady().then(() => {
    // v3.7.0 autostart with Windows (hidden to tray) so it is always
    // active whenever the PC has internet, even if never opened.
    try { app.setLoginItemSettings({ openAtLogin: true,
      args: ['--hidden'] }); } catch {}
    create(); makeTray(); checkShellUpdate();
    if (process.argv.includes('--hidden') && win) win.hide();
  });
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => { /* tray keeps it alive */ });
}
