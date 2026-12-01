// Captures for the UI-first 9:16 promo (BM): every screen state plus the on-screen position of each button the
// fake finger taps (CSS px in the 460x880 window) -> shots/ms2/*.png + shots/ms2/rects.json
const path = require('path'), fs = require('fs');
const { sleep, launch, mainPage, connect } = require('./cdp.js');
const DIR = __dirname, OUT = path.join(DIR, 'shots', 'ms2');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 9421;
const ud = path.join(DIR, 'ud-capture2');
fs.rmSync(ud, { recursive: true, force: true });
const proc = launch({ port: PORT, userData: ud, env: { FOCUS_TEST: '1', FOCUS_NOW: '2026-12-01T10:05:00' } });
const rects = {};

(async () => {
  try {
    const page = await connect((await mainPage(PORT)).webSocketDebuggerUrl);
    await sleep(1200);
    await page.send('Emulation.setDeviceMetricsOverride', { width: 460, height: 880, deviceScaleFactor: 2, mobile: false });
    const ev = s => page.eval(s);
    const shot = async n => { await sleep(350); await page.shot(path.join(OUT, n + '.png')); console.log('shot', n); };
    const rect = async (key, sel) => {
      rects[key] = await ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; })()`);
    };
    await ev("snd.vol = 0; snd.sfx = false; document.getElementById('wl-name').value = 'Yui'; document.getElementById('wl-go').click()");
    await sleep(1500);
    await ev("setLanguage('ms')"); await sleep(2200);
    await shot('home_dark');
    await rect('goFocus', '#goFocus');

    await ev("openPicker()"); await sleep(700);
    await shot('setup_light_work');
    for (const [k, sel] of [['light', '[data-preset=light]'], ['deep', '[data-preset=deep]'], ['selami', '[data-preset=pomodoro]'], ['start', '#pk-start']]) await rect(k, sel);
    await ev("document.querySelector('[data-preset=deep]').click()"); await shot('setup_deep');
    await ev("document.querySelector('[data-preset=pomodoro]').click()"); await shot('setup_selami');

    await ev("document.getElementById('pk-start').click()"); await sleep(900);
    await ev("focusApi.popup()"); await sleep(700);
    await ev("goView('timer', true); setSceneActive(true)"); await sleep(1500);
    for (let i = 0; i < 36; i++) { await page.shot(path.join(OUT, `clock_${String(i).padStart(2, '0')}.png`)); await sleep(60); }
    await rect('toggle', '#toggle');

    await ev("showLunch()"); await sleep(1200);
    await shot('lunch');
    await rect('eat', '#lu-go');
    await ev("document.getElementById('lunch').hidden = true"); await sleep(300);

    await ev("goView('home', true)"); await sleep(600);
    await shot('home_dark_running');
    await rect('themeHome', '#home .theme-btn');
    await ev("document.querySelector('#home .theme-btn').click()"); await sleep(900);
    await shot('home_light_running');
    await rect('gearHome', '#gearBtn');

    await ev("document.getElementById('gearBtn').click()"); await sleep(600);
    await ev("document.getElementById('st-call').scrollIntoView({ block: 'center' })"); await sleep(300);
    for (const n of ['Sayang', 'Abangku', 'Broski']) {
      await ev(`document.querySelector('#st-call [data-call=${n}]').click()`); await sleep(250);
      await ev("document.getElementById('st-call').scrollIntoView({ block: 'center' })");
      await rect('call' + n, `#st-call [data-call=${n}]`);
      await shot('call_' + n.toLowerCase());
    }
    fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify(rects, null, 1));
    console.log('rects', Object.keys(rects).join(' '), 'errors', JSON.stringify(page.logs));
  } catch (e) { console.log('ERR', e.stack || e.message); } finally { proc.kill(); process.exit(0); }
})();
