// electron render.js <ms|en> [v|v2|v3] [seconds ...] -> frames/<lang>[_v|_v2|_v3]/f_00000.jpg (reads the canvas directly)
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const FPS = 30;
const args = process.argv.slice(2);
const lang = args.includes('en') ? 'en' : 'ms';
const fmt = args.includes('v') ? 'v' : 'h';
const ver = args.find(a => /^v[2-9]$/.test(a));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1920, height: 1920, show: false, webPreferences: { backgroundThrottling: false } });
  await win.loadFile(path.join(__dirname, ver ? 'promo_' + ver + '.html' : 'promo.html'), { query: { lang, fmt } });
  await win.webContents.executeJavaScript('window.ready');
  if (ver) console.log('fonts:', JSON.stringify(await win.webContents.executeJavaScript('window.fontStatus()')));
  const dur = await win.webContents.executeJavaScript('window.DUR');
  const out = path.join(__dirname, 'frames', lang + (ver ? '_' + ver : fmt === 'v' ? '_v' : ''));
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const only = args.filter(a => /^\d+(\.\d+)?$/.test(a)).map(Number); // optional: only these seconds (preview stills)
  const list = only.length ? only.map(s => Math.round(s * FPS)) : [...Array(Math.round(dur * FPS)).keys()];
  for (const i of list) {
    const url = await win.webContents.executeJavaScript(`render(${i / FPS}); document.getElementById('c').toDataURL('image/jpeg', 0.95)`);
    fs.writeFileSync(path.join(out, `f_${String(i).padStart(5, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    if (!only.length && i % 100 === 0) console.log('frame', i, new Date().toLocaleTimeString());
  }
  console.log(lang, 'frames', list.length, 'dur', dur);
  app.quit();
});
