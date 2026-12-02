// Timer, tasks, stats, reminders and the setup screen.
//
// How the pieces fit together (kept simple on purpose):
//   Quick start   -> a shortcut: one tap fills in BOTH the focus length and the reminders below.
//   Focus length  -> how long this one session runs.
//   Remind me to  -> optional nudges while the timer runs. Switch them all off and Start gives you just the timer.
//   The clock     -> one session: a countdown with Reset and Pause. When it ends it says so; no automatic break/focus cycle.
const api = window.focusApi || null; // only present inside the desktop app
const DURATIONS = { focus: 25 };     // minutes: the length of the session on the clock
const MS_MIN = api?.fast ? 1000 : 60000; // one "minute" (a second in test mode)
const KEY = 'focus-timer-v1';
const modeName = () => t('focus');
const $ = id => document.getElementById(id);
const nowDate = () => new Date(Date.now() + (api?.clockOffset || 0)); // real clock, or the test clock

// ---------- state ----------
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; // local date
const today = () => dayKey(new Date());
let state = { tasks: [], activeId: null, days: {} };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

let remaining = DURATIONS.focus * MS_MIN; // ms left in this session
let endsAt = null;                        // timestamp while running
let tick = null;
let finished = false;                     // the session ran to the end and the clock is showing "done"
const total = () => DURATIONS.focus * MS_MIN;
const isFull = () => remaining >= total();
const sessionActive = () => !!endsAt || (!finished && !isFull()); // running, or paused part-way

// ---------- timer ----------
const R = 60, CIRC = 2 * Math.PI * R;
$('bar').style.strokeDasharray = CIRC;

function setMode() {                // back to a fresh, not-started session of the chosen length
  pause();
  clearReminders();
  finished = false;
  remaining = total();
  render();
}
function start() {
  if (endsAt) return;
  ensureAudio();
  if (finished) { finished = false; remaining = total(); } // "start again" after a finished session
  endsAt = Date.now() + remaining;
  armReminders();
  tick = setInterval(update, 250);
  render();
}
function pause() {
  if (!endsAt) return;
  freezeReminders();
  remaining = Math.max(0, endsAt - Date.now());
  endsAt = null;
  clearInterval(tick);
  render();
}
function update() {
  remaining = Math.max(0, endsAt - Date.now());
  if (remaining === 0) finish();
  else { checkReminders(); renderTime(); }
}
function finish() {                 // the session ran to the end: count it, say so, and stop (no automatic break cycle)
  clearInterval(tick); endsAt = null;
  clearReminders();
  const d = state.days[today()] ||= { sessions: 0, minutes: 0 };
  d.sessions++; d.minutes += DURATIONS.focus;
  const task = state.tasks.find(x => x.id === state.activeId);
  if (task) task.poms = (task.poms || 0) + 1;
  finished = true; remaining = 0;
  save();
  chime();
  notify('✅', t('sessionDone'), t('sessionDoneBody'));
  render();
}

// ---------- notifications (sounds live in sound.js) ----------
// Rehami's own small card in the screen corner. No Windows or Electron notifications.
function notify(emoji, title, body) {
  try { api?.showReminder({ emoji, title, body }); } catch {}
}

// ---------- stats ----------
function dayStreak() {
  let n = 0; const d = new Date();
  if (!state.days[today()]?.sessions) d.setDate(d.getDate() - 1); // streak stays alive until today ends
  while (state.days[dayKey(d)]?.sessions) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- render ----------
const fmt = ms => { const s = Math.ceil(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

function renderTime() {
  $('time').textContent = fmt(remaining);
  $('bar').style.strokeDashoffset = finished ? 0 : CIRC * (1 - remaining / total());
  document.title = `${fmt(remaining)} · ${modeName()}`;
  const nx = nextReminder();
  $('next').textContent = nx ? t('nextRem', { emoji: nx.emoji, name: nx.name, n: Math.ceil(nx.ms / MS_MIN) }) : '';
  trayUpdate();
  miniUpdate();
  $('runChipTxt').textContent = t('runChip', { mode: modeName(), time: fmt(remaining) });
}

function render() {
  renderTime();
  const active = sessionActive();
  $('toggle').textContent = finished ? t('startAgain') : endsAt ? t('pause') : (active ? t('resume') : t('start'));
  $('goFocus').textContent = active ? t('backToTimer') : t('letsFocus');
  $('runChip').hidden = !active;
  $('pk-running').hidden = !active;
  $('pk-running').textContent = t('pkRunning', { mode: modeName(), time: fmt(remaining) });
  $('pk-start').textContent = active ? t('startNew') : t('startFocus');
  $('modeLabel').textContent = finished ? t('sessionEnded') : modeName();

  const task = state.tasks.find(x => x.id === state.activeId && !x.done);
  $('label').textContent = task ? task.text : '';

  const d = state.days[today()] || { sessions: 0, minutes: 0 };
  const streak = dayStreak();
  $('streakTxt').textContent = streak === 1 ? t('streak1') : t('streak', { n: streak });
  $('sessionsTxt').textContent = d.sessions === 1 ? t('sessions1') : t('sessions', { n: d.sessions });
  $('minutesTxt').textContent = t('focused', { n: Math.round(d.minutes) });

  const doneCount = state.tasks.filter(x => x.done).length;
  $('taskCount').textContent = state.tasks.length ? t('tasksDone', { a: doneCount, b: state.tasks.length }) : '';

  const ul = $('tasks');
  ul.innerHTML = '';
  for (const item of state.tasks) {
    const li = document.createElement('li');
    li.className = 'row' + (item.done ? ' done' : '') + (item.id === state.activeId && !item.done ? ' active' : '');
    li.innerHTML = `<button class="check" aria-label="${item.done ? t('markUndone') : t('markDone')}"></button><span class="txt"></span>
      ${item.id === state.activeId && !item.done ? `<span class="now">${t('now')}</span>` : ''}
      ${item.poms ? `<span class="pom">${item.poms}</span>` : ''}
      <button class="del" aria-label="${t('deleteTask')}">×</button>`;
    li.querySelector('.txt').textContent = item.text;
    li.querySelector('.check').onclick = e => { e.stopPropagation(); setDone(item.id, !item.done); };
    li.querySelector('.del').onclick = e => { e.stopPropagation(); state.tasks = state.tasks.filter(x => x !== item); if (state.activeId === item.id) state.activeId = null; save(); render(); };
    li.onclick = () => { if (item.done) return; state.activeId = state.activeId === item.id ? null : item.id; save(); render(); };
    ul.appendChild(li);
  }
  const add = document.createElement('li');
  add.className = 'row add-row';
  add.innerHTML = `<span class="plus" aria-hidden="true">+</span><input id="newTask" type="text" maxlength="140" placeholder="${t('newTask')}" autocomplete="off" aria-label="${t('newTask')}">`;
  const input = add.querySelector('input');
  input.onkeydown = e => { if (e.key === 'Enter' && input.value.trim()) { addTasks([input.value]); render(); $('newTask').focus(); } };
  ul.appendChild(add);
  if (!state.tasks.length) { const hint = document.createElement('li'); hint.className = 'empty'; hint.textContent = t('noTasks'); ul.appendChild(hint); }
  window.renderLunchChip?.();
  window.pixelUpdate?.();
}

// ---------- task helpers ----------
let nextId = Math.max(0, ...state.tasks.map(x => x.id)) + 1;
function addTasks(texts) {
  const added = [];
  for (const raw of texts) {
    const text = String(raw).trim().slice(0, 140);
    if (!text) continue;
    const task = { id: nextId++, text, done: false, poms: 0 };
    state.tasks.push(task); added.push(task);
  }
  if (!state.activeId && added[0]) state.activeId = added[0].id;
  save();
  return added;
}
function setDone(id, done) {
  const task = state.tasks.find(x => x.id === id);
  if (!task) return null;
  task.done = done;
  if (done && state.activeId === id) state.activeId = state.tasks.find(x => !x.done)?.id ?? null;
  save(); render();
  return task;
}

// ---------- the three screens: home -> setup -> clock ----------
let view = 'home';
function goView(v, quiet) {
  const prev = view;
  view = v;
  $('home').hidden = v !== 'home';
  $('picker').hidden = v !== 'setup';
  $('timerView').hidden = v !== 'timer';
  document.body.dataset.view = v;
  if (prev === 'timer' && v !== 'timer' && finished) { finished = false; remaining = total(); } // leaving a finished session clears it
  if (!quiet && v !== 'timer' && prev !== v) notifyRunning(); // you left the clock while it keeps running
  render();
}
// Rehami's own small card (never a Windows notification), fading away by itself.
let lastRunNote = 0;
function notifyRunning() {
  if (!api || !endsAt) return;
  const now = Date.now();
  if (now - lastRunNote < 8000) return;                       // not again and again while you click around
  lastRunNote = now;
  api.showReminder({ kind: 'soft', icon: true, title: t('runningTitle'), body: t('runningBody', { mode: modeName(), time: fmt(remaining) }) });
}
$('goFocus').onclick = () => {
  if (sessionActive()) { goView('timer'); return; }          // a timer is going: straight back to it
  playTransition(() => openPicker());                          // intro first, then the setup screen
};
$('runChip').onclick = () => goView('timer');
$('tm-back').onclick = () => goView('home');

// ---------- timer events ----------
// Only the two buttons on the clock change the timer. Moving between screens or opening Settings never stops it,
// and there are no one-key shortcuts that could pause or reset it by accident.
$('toggle').onclick = () => endsAt ? pause() : start();
$('reset').onclick = () => setMode();

// =====================================================================
// Reminders
// =====================================================================
const REMINDERS = {
  water:   { emoji: '💧', every: 30,  on: true,  choices: [5, 10, 15, 30, 45, 60] },
  stretch: { emoji: '🧍', every: 60,  on: true,  choices: [30, 60, 120, 180], hours: true },
  eyes:    { emoji: '👀', every: 30,  on: false, choices: [30, 60, 120], hours: true },
  meal:    { emoji: '🍽️', every: 180, on: false, choices: [60, 180, 480], hours: true, special: { 480: 'mealHome' } },
};
// "10 min", "1 jam", "3 jam"; a special choice (8 hours) has its own wording
const fmtEvery = (c, r) => r.special && r.special[c] ? t(r.special[c]) : (r.hours && c >= 60 ? `${c / 60} ${t('hr')}` : `${c} ${t('min')}`);
for (const [k, r] of Object.entries(REMINDERS)) { r.key = k; r.nextAt = null; r.leftMs = null; }
const remName = r => t(r.key);
const remBody = r => t(r.key + 'Body');

// Reminders only run while the session is running. Pausing freezes them; a reset or the end clears them.
// Two reminders are started half a "minute" apart so their cards never land on top of each other.
function armReminders() {
  const now = Date.now();
  let k = 0;
  for (const r of Object.values(REMINDERS)) {
    if (!r.on) { r.nextAt = null; r.leftMs = null; continue; }
    const wait = r.leftMs !== null ? r.leftMs : r.every * MS_MIN + k * MS_MIN * 0.5;
    r.nextAt = now + wait;
    r.leftMs = null;
    k++;
  }
}
function freezeReminders() {
  const now = Date.now();
  for (const r of Object.values(REMINDERS)) if (r.nextAt) { r.leftMs = Math.max(0, r.nextAt - now); r.nextAt = null; }
}
function clearReminders() {
  for (const r of Object.values(REMINDERS)) { r.nextAt = null; r.leftMs = null; }
}
function checkReminders() {
  const now = Date.now();
  for (const r of Object.values(REMINDERS)) {
    if (r.nextAt && now >= r.nextAt) {
      r.nextAt = now + r.every * MS_MIN;
      if (remaining > MS_MIN / 2) { chime(); notify(r.emoji, remName(r), remBody(r)); } // skip if the session is about to end anyway
    }
  }
}
function nextReminder() {
  let best = null;
  for (const r of Object.values(REMINDERS)) if (r.nextAt && (!best || r.nextAt < best.nextAt)) best = r;
  return best ? { emoji: best.emoji, name: remName(best), ms: Math.max(0, best.nextAt - Date.now()) } : null;
}

// ---------- tray tooltip ----------
let lastTray = '';
function trayUpdate() {
  if (!api) return;
  const lunch = !endsAt && window.lunchLine?.();
  const text = lunch || `${modeName()}: ${endsAt ? t('minLeft', { n: Math.ceil(remaining / MS_MIN) }) : (finished ? t('sessionEnded') : (isFull() ? t('ready') : t('paused')))}`;
  const key = text + '|' + !!endsAt;
  if (key !== lastTray) { lastTray = key; api.setTray({ tooltip: 'Rehami · ' + text, running: !!endsAt }); }
}

// ---------- the small card shown when the window is minimized ----------
let lastMini = '';
function miniUpdate() {
  if (!api || !api.setMini) return;
  const st = {
    time: fmt(remaining), mode: finished ? t('sessionEnded') : modeName(), running: !!endsAt,
    accent: getComputedStyle($('timerView')).getPropertyValue('--accent').trim(), theme: document.documentElement.dataset.theme || 'dark',
    labels: { toggle: finished ? t('startAgain') : endsAt ? t('pause') : (isFull() ? t('start') : t('resume')), open: t('miniOpen') },
  };
  const key = JSON.stringify(st);
  if (key !== lastMini) { lastMini = key; api.setMini(st); }
}

// =====================================================================
// The setup screen
// =====================================================================
const SESSION_KEY = 'focus-session-v1';
// Quick start, left to right. Each one sets the length AND the reminders; the intervals are chosen so they really fire
// inside the session, and two reminders never fall on the same minute.
const PRESETS = {
  light:    { focus: 30, rem: { water: [true, 15] } },                          // Light work: 30 min, water
  deep:     { focus: 60, rem: { water: [true, 15], stretch: [true, 30] } },     // Deep work: 60 min, water + stretch out
  pomodoro: { focus: 15, rem: { water: [true, 10] } },                          // Selami: 15 min, water
};
const LENS = [15, 30, 45, 60, 90]; // the length buttons; anything else is "Custom"
let pk = { focus: 30, rem: {} };
let nudge = null;

function fromPreset(p) {
  const d = { focus: p.focus, rem: {} };
  for (const [k, r] of Object.entries(REMINDERS)) {
    const v = p.rem[k];
    d.rem[k] = v ? { on: v[0], every: v[1] } : { on: false, every: r.every };
  }
  return d;
}
const defaultDraft = () => fromPreset(PRESETS.light); // a first-time setup starts as "Light work"
function loadPrefs() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch {}
  const d = defaultDraft();
  if (saved && typeof saved === 'object') {
    if (Number.isFinite(saved.focus)) d.focus = Math.min(240, Math.max(5, Math.round(saved.focus)));
    for (const k of Object.keys(REMINDERS)) {
      const s = saved.rem?.[k];
      if (s) d.rem[k] = { on: !!s.on, every: REMINDERS[k].choices.includes(s.every) ? s.every : REMINDERS[k].every };
    }
  }
  return d;
}
function applyDraft(d) {
  DURATIONS.focus = d.focus;
  for (const [k, r] of Object.entries(REMINDERS)) { r.on = d.rem[k].on; r.every = d.rem[k].every; }
}
// Which quick start does the current setup equal? (so it lights up; change anything by hand and it goes out)
function matchPreset() {
  for (const [key, p] of Object.entries(PRESETS)) {
    if (pk.focus !== p.focus) continue;
    const same = Object.keys(REMINDERS).every(k => { const v = p.rem[k], cur = pk.rem[k]; return v ? (cur.on && cur.every === v[1]) : !cur.on; });
    if (same) return key;
  }
  return null;
}

function buildRems() {
  $('pk-rems').innerHTML = Object.entries(REMINDERS).map(([k, r]) => `
    <li class="rem">
      <span class="em" aria-hidden="true">${r.emoji}</span>
      <span class="nm">
        <b class="rn">${remName(r)}</b>
        <span class="every"><small>${t('every')}</small><select class="sel" data-k="${k}" aria-label="${remName(r)}">${r.choices.map(c => `<option value="${c}">${fmtEvery(c, r)}</option>`).join('')}</select></span>
      </span>
      <input type="checkbox" class="switch" data-k="${k}" aria-label="${remName(r)}">
    </li>`).join('');
  syncPicker();
}
function syncPicker(keepCustom) {
  document.querySelectorAll('#pk-lens .len').forEach(b => b.classList.toggle('on', Number(b.dataset.min) === pk.focus));
  const custom = !LENS.includes(pk.focus);
  $('pk-custom').classList.toggle('on', custom);
  if (!keepCustom) $('pk-custom').value = custom ? pk.focus : '';
  for (const k of Object.keys(REMINDERS)) {
    const sw = document.querySelector(`.switch[data-k="${k}"]`), sel = document.querySelector(`.sel[data-k="${k}"]`);
    if (!sw || !sel) continue;
    sw.checked = pk.rem[k].on;
    sel.value = String(pk.rem[k].every);
    sel.disabled = !pk.rem[k].on;
  }
  const match = matchPreset();
  document.querySelectorAll('#pk-presets .preset').forEach(b => b.classList.toggle('on', b.dataset.preset === match));
  // a plain-words summary of exactly what Start will do
  const on = Object.values(REMINDERS).filter(r => pk.rem[r.key].on);
  $('pk-summary').textContent = `${pk.focus} ${t('min')} · ` + (on.length ? on.map(r => `${r.emoji} ${fmtEvery(pk.rem[r.key].every, r)}`).join('  ·  ') : t('justTimer'));
}
function openPicker() {
  pk = loadPrefs();
  $('pk-date').textContent = new Date().toLocaleDateString(locale(), { weekday: 'long', month: 'long', day: 'numeric' });
  buildRems();
  goView('setup');
  $('picker').scrollTop = 0;                                   // always start at the top
  $('pk-start').focus({ preventScroll: true, focusVisible: false }); // keyboard focus on Start, without scrolling there
}
function closePicker() { goView('home', true); }
function dismissPicker() {
  goView('home');
  clearTimeout(nudge);
  // Still no session? Ask again in 15 minutes (not during lunch).
  if (api) nudge = setTimeout(() => { if (!sessionActive() && !window.lunchHoldsPopup?.()) api.popup(); }, 15 * MS_MIN);
}
function startSession() {
  clearTimeout(nudge);
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(pk)); } catch {}
  applyDraft(pk);
  setMode();
  goView('timer');                // the round clock
  start();
  if (api) {
    // the window hides to the tray right away, with a small card from Rehami that fades away
    api.showReminder({ kind: 'soft', icon: true, title: t('startedTitle'), body: t('startedBody', { n: DURATIONS.focus }) });
    lastRunNote = Date.now();
    api.hideToTray();
  }
}

$('pk-presets').onclick = e => {
  const p = PRESETS[e.target.closest('.preset')?.dataset.preset];
  if (!p) return;
  pk = fromPreset(p);             // a quick start fills in the length and the reminders together
  syncPicker();
};
$('pk-lens').onclick = e => {
  const b = e.target.closest('.len');
  if (b) { pk.focus = Number(b.dataset.min); syncPicker(); }
};
$('pk-custom').oninput = e => {
  const n = Math.round(Number(e.target.value));
  if (n >= 5 && n <= 240) { pk.focus = n; syncPicker(true); }
};
$('pk-rems').onchange = e => {
  const k = e.target.dataset.k;
  if (!k) return;
  if (e.target.classList.contains('switch')) pk.rem[k].on = e.target.checked;
  else pk.rem[k].every = Number(e.target.value);
  syncPicker();
};
$('pk-start').onclick = startSession;
$('pk-skip').onclick = dismissPicker;
