// Sound. Every sound comes from the sound pack in app/sounds (from the "sfx apps" folder). Nothing is synthesized.
//   open.mp3   Transition Reveal Open   plays when the app opens
//   click1-4   UI Click 1-4             soft clicks
//   press.mp3  Controller Press 01      start / confirm
//   meow1-5    Cat Meow 1-5             reminder sound "Cat"
//   duck.mp3   Duck                     reminder sound "Duck"
//   goat.mp3   Cartoon Goat             reminder sound "Goat"
//   beep.mp3   Alarm Beep 01            lunch alarm (loops until you answer)
const SOUND_KEY = 'focus-sound-v1';
const ALARMS = ['cat', 'duck', 'goat', 'off'];
const FILES = {
  open: 'sounds/open.mp3',
  press: 'sounds/press.mp3',
  beep: 'sounds/beep.mp3',
  clicks: [1, 2, 3, 4].map(n => `sounds/click${n}.mp3`),
  cat: [1, 2, 3, 4, 5].map(n => `sounds/meow${n}.mp3`),
  duck: ['sounds/duck.mp3'],
  goat: ['sounds/goat.mp3'],
};
let snd = { sfx: true, alarm: 'cat', vol: 0.7 };
try {
  const s = JSON.parse(localStorage.getItem(SOUND_KEY));
  if (s && typeof s === 'object') snd = {
    sfx: s.sfx !== false,
    alarm: ALARMS.includes(s.alarm) ? s.alarm : 'cat', // an older "chicken" choice falls back to the cat
    vol: Number.isFinite(s.vol) ? Math.min(1, Math.max(0, s.vol)) : 0.7,
  };
} catch {}
const saveSnd = () => { try { localStorage.setItem(SOUND_KEY, JSON.stringify(snd)); } catch {} };

// ---------- playback ----------
const played = [];     // the last sounds played (also used by the tests)
let lastAudio = null;
let clickNo = 0;
function play(src, { gain = 1, rate = 1, min = 0 } = {}) {
  try {
    const a = new Audio(src);
    a.volume = Math.min(1, Math.max(min, gain * Math.pow(snd.vol, 1.5)));
    a.playbackRate = rate; a.preservesPitch = false;           // rate also changes pitch, so one click can sound like several
    const p = a.play(); if (p && p.catch) p.catch(() => {});
    played.push({ src, at: Date.now() }); if (played.length > 80) played.shift();
    lastAudio = a;
    return a;
  } catch { return null; }
}
const pick = list => list[Math.floor(Math.random() * list.length)];
const nextClick = () => FILES.clicks[clickNo++ % FILES.clicks.length];
function ensureAudio() {} // kept for app.js: browsers need no unlock inside the app

// ---------- click sounds (quiet on purpose) ----------
const SFX = {
  tick:    () => play(nextClick(), { gain: 0.5 }),
  soft:    () => play(nextClick(), { gain: 0.4, rate: 1.1 }),
  on:      () => play(nextClick(), { gain: 0.55, rate: 1.25 }),
  off:     () => play(nextClick(), { gain: 0.5, rate: 0.85 }),
  start:   () => play(FILES.press, { gain: 0.7 }),
  pause:   () => play(FILES.press, { gain: 0.5, rate: 0.85 }),
  done:    () => play(FILES.press, { gain: 0.6, rate: 1.25 }),
  confirm: () => play(FILES.press, { gain: 0.6 }),
  del:     () => play(nextClick(), { gain: 0.6, rate: 0.7 }),
  pop:     () => play(nextClick(), { gain: 0.5, rate: 1.4 }),
  oops:    () => play(nextClick(), { gain: 0.5, rate: 0.6 }),
};
function sfx(name) { if (snd.sfx) SFX[name]?.(); }
function playOpen() { if (snd.sfx) play(FILES.open, { gain: 0.8 }); }

// ---------- reminder sound (cat, duck or goat) ----------
function playAlarm() {
  if (snd.alarm === 'off') return null;
  return play(pick(FILES[snd.alarm]), { gain: 1 });
}
function chime() { playAlarm(); } // app.js calls this for reminders and session ends

// ---------- lunch: alarm beep, repeating until you answer ----------
let siren = null;
function startEmergency(maxSeconds = 120) {
  stopEmergency();
  const a = new Audio(FILES.beep);
  a.loop = true;
  a.volume = Math.max(0.7, snd.vol);   // always clearly audible, whatever the volume slider says
  const p = a.play(); if (p && p.catch) p.catch(() => {});
  played.push({ src: FILES.beep, at: Date.now() });
  siren = { a, cap: setTimeout(stopEmergency, maxSeconds * 1000) }; // never rings forever
  window.renderSoundUi?.();
}
function stopEmergency() {
  if (!siren) return;
  clearTimeout(siren.cap);
  siren.a.pause(); siren.a.currentTime = 0;
  siren = null;
  window.renderSoundUi?.();
}

// ---------- click sounds on the whole page ----------
let lastSfx = 0;
document.addEventListener('click', e => {
  if (!snd.sfx) return;
  const el = e.target.closest('button, select, input[type=checkbox], .row');
  if (!el || el.classList.contains('switch') || el.tagName === 'SELECT' || el.closest('#st-alarm') || el.id === 'st-siren-test') return;
  const now = performance.now();
  if (now - lastSfx < 40) return;
  lastSfx = now;
  if (el.id === 'toggle') return SFX[endsAt ? 'pause' : 'start']();
  if (el.classList.contains('check')) return SFX[el.closest('.row')?.classList.contains('done') ? 'soft' : 'done']();
  if (el.classList.contains('del')) return SFX.del();
  if (el.classList.contains('big-btn')) return SFX.confirm();
  if (el.classList.contains('add-row')) return;
  if (el.classList.contains('row') || el.matches('.pill, .swatch, .len, .preset, .mini, .soft-btn, .link-btn, .ghost, .icon-btn, .avatar, .name-btn')) return SFX.soft();
  SFX.tick();
}, true);
document.addEventListener('change', e => {
  if (!snd.sfx) return;
  const el = e.target;
  if (el.classList?.contains('switch')) SFX[el.checked ? 'on' : 'off']();
  else if (el.tagName === 'SELECT') SFX.soft();
});

// ---------- the Sounds section in Settings ----------
const ALARM_LABEL = { cat: ['🐱', 'alarmCat'], duck: ['🦆', 'alarmDuck'], goat: ['🐐', 'alarmGoat'], off: ['🔇', 'alarmOff'] };
function renderSoundUi() {
  $('st-sfx').checked = snd.sfx;
  $('st-vol').value = Math.round(snd.vol * 100);
  const box = $('st-alarm');
  if (!box.children.length) for (const a of ALARMS) { const b = document.createElement('button'); b.className = 'pill'; b.dataset.alarm = a; box.appendChild(b); }
  box.querySelectorAll('.pill').forEach(b => {
    const [emoji, key] = ALARM_LABEL[b.dataset.alarm];
    b.textContent = `${emoji} ${t(key)}`;
    b.classList.toggle('on', b.dataset.alarm === snd.alarm);
  });
  $('st-siren-test').textContent = siren ? t('stopTest') : t('test');
}
$('st-alarm').onclick = e => {
  const a = e.target.closest('.pill')?.dataset.alarm;
  if (!a) return;
  snd.alarm = a; saveSnd(); renderSoundUi(); playAlarm();
};
$('st-sfx').onchange = e => { snd.sfx = e.target.checked; saveSnd(); };
$('st-vol').oninput = e => { snd.vol = Number(e.target.value) / 100; saveSnd(); if (lastAudio && !lastAudio.paused && lastAudio !== siren?.a) lastAudio.volume = Math.min(1, Math.pow(snd.vol, 1.5)); };
$('st-vol').onchange = () => SFX.tick();
$('st-siren-test').onclick = () => {
  if (siren) { stopEmergency(); return; }
  startEmergency(2.5); // a short test, stops by itself
};

// warm the cache so the first click has no delay
for (const src of [FILES.open, FILES.press, FILES.beep, ...FILES.clicks, ...FILES.cat, ...FILES.duck, ...FILES.goat]) { const a = new Audio(src); a.preload = 'auto'; }
