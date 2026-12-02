// Tiny Chrome DevTools Protocol helper to drive the Rehami dev build (Electron) for screen captures.
const { spawn } = require('child_process');
const fs = require('fs');
const APP = 'D:/Claude System/yui senpai work @ claude/focus-app';
const ELECTRON = `${APP}/node_modules/electron/dist/electron.exe`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function launch({ port, userData, env = {} }) {
  return spawn(ELECTRON, [APP, `--remote-debugging-port=${port}`, `--user-data-dir=${userData}`], { env: { ...process.env, ...env }, stdio: 'ignore' });
}
async function targets(port) {
  try { return await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { return []; }
}
async function waitFor(fn, ms = 10000, step = 200) {
  const end = Date.now() + ms;
  while (Date.now() < end) { const v = await fn(); if (v) return v; await sleep(step); }
  return null;
}
async function mainPage(port) {
  return waitFor(async () => (await targets(port)).find(t => t.type === 'page' && /index\.html/.test(t.url)), 20000, 300);
}
async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const logs = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable');
  return {
    logs, send,
    async eval(expr) {
      const d = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (d.result.exceptionDetails) throw new Error(JSON.stringify(d.result.exceptionDetails.exception || d.result.exceptionDetails));
      return d.result.result.value;
    },
    async shot(file) {
      const d = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(file, Buffer.from(d.result.data, 'base64'));
    },
    close() { ws.close(); },
  };
}
module.exports = { sleep, launch, targets, waitFor, mainPage, connect };
