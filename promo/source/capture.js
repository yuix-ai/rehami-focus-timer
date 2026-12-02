// Captures the Rehami screens used in the promo (2x scale, 460x880 window).
const path = require('path'), fs = require('fs');
const { sleep, launch, mainPage, connect } = require('./cdp.js');
const LANG = process.argv[2] || 'ms';
const DIR = __dirname, OUT = path.join(DIR, 'shots', LANG);
fs.mkdirSync(OUT, { recursive: true });
const PORT = 9420;
const ud = path.join(DIR, 'ud-capture');
fs.rmSync(ud, { recursive: true, force: true });
const proc = launch({ port: PORT, userData: ud, env: { FOCUS_TEST: '1', FOCUS_NOW: '2026-12-01T10:05:00' } });
const avatar = '';

(async () => {
  try {
    const page = await connect((await mainPage(PORT)).webSocketDebuggerUrl);
    await sleep(1200);
    await page.send('Emulation.setDeviceMetricsOverride', { width: 460, height: 880, deviceScaleFactor: 2, mobile: false });
    const shot = async n => { await sleep(350); await page.shot(path.join(OUT, n + '.png')); console.log('shot', n); };
    const ev = s => page.eval(s);
    await ev("snd.vol = 0; snd.sfx = false; document.getElementById('wl-name').value = 'Yui'; document.getElementById('wl-go').click()");
    await sleep(1500);

    await ev(`setLanguage('${LANG}')`); await sleep(2200); // Malay UI; let the neon sign settle
    await shot('home_dark');

    await ev("openPicker()"); await sleep(600);
    await shot('setup_light_work');
    await ev("document.querySelector('[data-preset=deep]').click()"); await shot('setup_deep');
    await ev("document.querySelector('[data-preset=pomodoro]').click()"); await shot('setup_selami');
    await ev("document.querySelector('[data-preset=light]').click()");

    await ev("document.getElementById('pk-start').click()"); await sleep(900);
    await ev("focusApi.popup()"); await sleep(700);
    await ev("goView('timer', true); setSceneActive(true)"); await sleep(1500);
    for (let i = 0; i < 36; i++) { await page.shot(path.join(OUT, `clock_dark_${String(i).padStart(2, '0')}.png`)); await sleep(60); }
    console.log('clock frames');

    await ev("goView('home', true)"); await sleep(400);
    await ev("document.getElementById('gearBtn').click()"); await sleep(600);
    await ev("document.querySelector('#st-call [data-call=Broski]').click()"); await sleep(300);
    await ev("document.getElementById('st-call').scrollIntoView({ block: 'center' })");
    await shot('settings_call');
    await ev("document.querySelector('#st-call [data-call=Sayang]').click(); document.getElementById('st-done').click()"); await sleep(500);

    await ev("document.querySelector('#home .theme-btn').click()"); await sleep(900);
    await shot('home_light');
    await ev("goView('timer', true); setSceneActive(true)"); await sleep(1200);
    for (let i = 0; i < 24; i++) { await page.shot(path.join(OUT, `clock_light_${String(i).padStart(2, '0')}.png`)); await sleep(60); }
    await ev("document.querySelector('#timerView .theme-btn').click()"); await sleep(600);

    await ev("showLunch()"); await sleep(1200);
    await shot('lunch');
    console.log('errors', JSON.stringify(page.logs));
  } catch (e) { console.log('ERR', e.stack || e.message); } finally { proc.kill(); process.exit(0); }
})();
