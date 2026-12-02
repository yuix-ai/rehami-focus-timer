// Lunch break alarm. Default: Monday to Friday, 12:30 to 1:30 pm. Configurable in Settings.
const LUNCH_KEY = 'focus-lunch-v1';
const LUNCH_DAY_KEY = 'focus-lunch-day-v1';
const DAY_VALUES = [1, 2, 3, 4, 5, 6, 0]; // Monday first, as JavaScript getDay() numbers
let lunch = { on: true, days: [1, 2, 3, 4, 5], start: '12:30', end: '13:30' };
let lday = { date: '', shown: false, acked: false, skipped: false, snoozeUntil: 0, overShown: false, pausedForLunch: false };

const toMin = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + m; };
const isTime = s => /^\d{1,2}:\d{2}$/.test(String(s)) && toMin(s) >= 0 && toMin(s) < 24 * 60;
function fmtTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }); // 12:30 PM, in both languages
}

try {
  const s = JSON.parse(localStorage.getItem(LUNCH_KEY));
  if (s && typeof s === 'object') {
    lunch = {
      on: s.on !== false,
      days: Array.isArray(s.days) ? s.days.filter(d => DAY_VALUES.includes(d)) : lunch.days,
      start: isTime(s.start) ? s.start : lunch.start,
      end: isTime(s.end) ? s.end : lunch.end,
    };
    if (toMin(lunch.end) <= toMin(lunch.start)) { lunch.start = '12:30'; lunch.end = '13:30'; }
  }
} catch {}
try { const d = JSON.parse(localStorage.getItem(LUNCH_DAY_KEY)); if (d && typeof d === 'object') lday = { ...lday, ...d }; } catch {}
lday.pausedForLunch = false; // the timer itself doesn't survive a restart, so neither does "paused for lunch"

const saveLunch = () => { try { localStorage.setItem(LUNCH_KEY, JSON.stringify(lunch)); } catch {} };
const saveDay = () => { try { localStorage.setItem(LUNCH_DAY_KEY, JSON.stringify(lday)); } catch {} };

// ---------- when is lunch? ----------
function lunchToday() { return lunch.on && lunch.days.includes(nowDate().getDay()); }
function minsNow() { const d = nowDate(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; }
function inLunchWindow() { const m = minsNow(); return lunchToday() && m >= toMin(lunch.start) && m < toMin(lunch.end); }
function rolloverDay() {
  const key = dayKey(nowDate());
  if (lday.date !== key) {
    lday = { date: key, shown: false, acked: false, skipped: false, snoozeUntil: 0, overShown: false, pausedForLunch: false };
    saveDay();
  }
}
// While lunch is on, the normal start-up focus pop-up waits (unless you chose "Skip today").
function lunchHoldsPopup() { rolloverDay(); return inLunchWindow() && !lday.skipped; }
function lunchLine() {
  rolloverDay();
  return inLunchWindow() && lday.acked ? t('lunchUntil', { t: fmtTime(lunch.end) }) : '';
}
function renderLunchChip() {
  $('lunchChip').hidden = !lunch.on;
  $('lunchChipTxt').textContent = t('lunchChip', { a: fmtTime(lunch.start), b: fmtTime(lunch.end) });
}

// ---------- the alarm ----------
function showLunch() {
  lday.shown = true;
  if (endsAt) { pause(); lday.pausedForLunch = true; } // lunch beats the timer
  saveDay();
  $('lu-title').textContent = t('lunchTitle', { name: displayName() });
  $('lu-sub').textContent = t('lunchSub', { a: fmtTime(lunch.start), b: fmtTime(lunch.end) });
  $('lu-paused').hidden = !lday.pausedForLunch;
  $('lunch').hidden = false;
  api?.front();
  startEmergency(); // angry siren, repeats until you answer (it gives up by itself after 2 minutes)
  trayUpdate();
}
function showLunchOver() {
  lday.overShown = true; saveDay();
  stopEmergency();
  $('lunch').hidden = true;
  $('lo-sub').textContent = t('overSub', { name: displayName() });
  $('lo-resume').hidden = !lday.pausedForLunch;
  $('lunchover').hidden = false;
  api?.front();
  chime();
  trayUpdate();
}
function lunchTick() {
  rolloverDay();
  if (!lunchToday()) return;
  const m = minsNow(), end = toMin(lunch.end);
  if (m >= toMin(lunch.start) && m < end) {
    if (!lday.skipped && !lday.acked && nowDate().getTime() >= lday.snoozeUntil && $('lunch').hidden) showLunch();
  } else if (m >= end && lday.shown && !lday.skipped && !lday.overShown) {
    showLunchOver();
  }
}

$('lu-go').onclick = () => { stopEmergency(); lday.acked = true; saveDay(); $('lunch').hidden = true; api?.hideToTray(); trayUpdate(); };
$('lu-snooze').onclick = () => { stopEmergency(); lday.snoozeUntil = nowDate().getTime() + 10 * MS_MIN; saveDay(); $('lunch').hidden = true; api?.hideToTray(); };
$('lu-skip').onclick = () => {
  stopEmergency();
  lday.skipped = true;
  if (lday.pausedForLunch) { lday.pausedForLunch = false; start(); } // working through lunch: carry on
  saveDay(); $('lunch').hidden = true; api?.hideToTray(); trayUpdate();
};
$('lo-resume').onclick = () => { lday.pausedForLunch = false; saveDay(); $('lunchover').hidden = true; start(); api?.hideToTray(); };
$('lo-new').onclick = () => { lday.pausedForLunch = false; saveDay(); $('lunchover').hidden = true; openPicker(); };
$('lo-later').onclick = () => { $('lunchover').hidden = true; api?.hideToTray(); };

// ---------- settings controls ----------
function buildDayPills() {
  const box = $('st-days');
  box.innerHTML = '';
  DAY_LETTERS[LANG].forEach((letter, i) => {
    const b = document.createElement('button');
    b.className = 'pill' + (lunch.days.includes(DAY_VALUES[i]) ? ' on' : '');
    b.textContent = letter; b.dataset.day = DAY_VALUES[i];
    box.appendChild(b);
  });
}
function syncLunchSettings() {
  $('st-lunch-on').checked = lunch.on;
  $('st-lunch-start').value = lunch.start.padStart(5, '0');
  $('st-lunch-end').value = lunch.end.padStart(5, '0');
  buildDayPills();
}
function lunchChanged() {
  saveLunch(); renderLunchChip(); lunchTick(); trayUpdate();
}
$('st-lunch-on').onchange = e => { lunch.on = e.target.checked; lunchChanged(); };
$('st-days').onclick = e => {
  const day = Number(e.target.closest('.pill')?.dataset.day);
  if (Number.isNaN(day)) return;
  lunch.days = lunch.days.includes(day) ? lunch.days.filter(d => d !== day) : [...lunch.days, day];
  buildDayPills(); lunchChanged();
};
function timeChanged() {
  const s = $('st-lunch-start').value, e = $('st-lunch-end').value;
  if (!isTime(s) || !isTime(e)) { syncLunchSettings(); return; }
  lunch.start = s;
  lunch.end = toMin(e) > toMin(s) ? e : `${String(Math.min(23, Math.floor((toMin(s) + 60) / 60))).padStart(2, '0')}:${String((toMin(s) + 60) % 60).padStart(2, '0')}`; // end must come after start
  syncLunchSettings(); lunchChanged();
}
$('st-lunch-start').onchange = timeChanged;
$('st-lunch-end').onchange = timeChanged;

function startLunchWatch() {
  lunchTick();
  setInterval(lunchTick, 1000);
  document.addEventListener('visibilitychange', lunchTick); // also catches waking from sleep
}
