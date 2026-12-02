// English + Bahasa Melayu. t('key', {vars}) fills {vars}; applyI18n() fills every [data-i18n] element.
const STRINGS = {
  en: {
    hi: 'Hi,', plan: "What's your plan today?", editName: 'Change your name', openSettings: 'Settings',
    focus: 'Focus', shortBreak: 'Short break', longBreak: 'Long break',
    start: 'Start', pause: 'Pause', resume: 'Resume', reset: 'Reset', skip: 'Skip',
    pickTask: 'Pick a task below', stretchLine: 'Stand up, stretch a bit', sessionsToLong: 'Sessions until long break',
    streak: '{n} day streak', streak1: '1 day streak', sessions: '{n} sessions', sessions1: '1 session', focused: '{n} min focused',
    tasks: "Today's tasks", tasksDone: '{a} of {b} done', newTask: 'Add a task', noTasks: 'Nothing here yet. Add your first task.',
    markDone: 'Mark done', markUndone: 'Mark not done', deleteTask: 'Delete task', now: 'Now',
    nextRem: '{emoji} {name} in {n} min',
    lunchChip: 'Lunch {a} – {b}',
    hint: 'Space start / pause · S skip · R reset',

    water: '{call}. Drink some water', waterBody: 'A few sips is enough, {call}. Keep a glass on your desk.',
    stretch: 'Get up, {call}. Stretch it out', stretchBody: 'Stand, roll your shoulders and walk for a minute, {call}.',
    eyes: '{call}, your eyes are tired. Look far for a sec', eyesBody: 'Look at something 20 feet away for 20 seconds, {call}.',
    meal: "Hey, aren't you gonna eat? It's rest time!", mealBody: 'Step away from the desk and eat properly, {call}. Work can wait.',

    pickerTitle: 'Ready to lock in?', quickStart: 'Quick start',
    deep: 'Deep work', deepSub: '60 min · water, stretch out', light: 'Light work', lightSub: '30 min · water',
    pomodoro: 'Selami', pomodoroSub: '15 min · water',
    focusLength: 'Focus length', min: 'min', custom: 'Custom', remindMe: 'Remind me to', every: 'every',
    startFocus: 'Start focus', notNow: 'Not now',

    settingsTitle: 'Settings', close: 'Close', done: 'Done',
    profile: 'Profile', yourName: 'Your name', changePhoto: 'Change photo', removePhoto: 'Remove photo',
    photoHint: 'JPG, PNG or WebP · up to {mb} MB · up to {px} × {px} px',
    photoErrType: "That file isn't a JPG, PNG or WebP picture.",
    photoErrSize: 'That picture is {mb} MB. The limit is {max} MB.',
    photoErrRes: 'That picture is {w} × {h} px. The limit is {max} × {max} px.',
    photoErrRead: "Couldn't open that picture. Try another JPG, PNG or WebP.",
    language: 'Language', accent: 'Accent colour',
    soundTitle: 'Sounds', clickSounds: 'Click sounds', alarmSound: 'Reminder sound', volume: 'Volume',
    alarmCat: 'Cat', alarmDuck: 'Duck', alarmGoat: 'Goat', alarmOff: 'Off',
    lunchSiren: 'Lunch alarm', lunchSirenSub: 'Emergency siren, so you never miss lunch', test: 'Test', stopTest: 'Stop',
    lunchBreak: 'Lunch break', lunchOn: 'Remind me at lunch', days: 'Days', from: 'From', to: 'To',
    startup: 'Start-up', launchWin: 'Launch with Windows', launchWinSub: 'Opens Rehami when you sign in',
    popDelay: 'Pop up after start-up', popDelaySub: 'Wait this long, then ask',

    welcomeTo: 'Welcome to', welcomeTag: 'Rehat sekejap, nanti sambung balik', welcomeGloss: 'Rest a little, then pick it back up.',
    askName: 'What should I call you?', namePh: 'Your name', addPhoto: 'Add a photo (optional)',
    letsGo: "Let's go", defaultName: 'friend', about: 'Rehami v{v} · Rehat sekejap, nanti sambung balik',
    credit: '© 2026 Yui Senpai. Dev',
    miniOpen: 'Open Rehami', trayNoteTitle: 'Rehami is still running', trayNoteBody: 'Find its icon near the clock. Right-click it to quit.',
    letsFocus: "Let's focus now", backToTimer: 'Back to my timer', back: 'Back', runChip: '{mode} · {time} left',
    pkRunning: 'A timer is running ({mode}, {time} left). Starting again replaces it.',
    runningTitle: 'Your timer is still running', runningBody: "{mode} · {time} left. I'm keeping watch, {call}.",
    startedTitle: 'Focus started', startedBody: "{n} minutes. I'll keep watch, {call}.",
    stillHere: "I'm still here, {call}", stillHereBody: 'Click my icon near the clock to open me again.',
    introAnim: 'Intro animation', introSub: "Plays each time you press Let's focus now", introSkip: 'Tap to skip',
    hr: 'hr', mealHome: 'After I get home, or eat at home',
    themeSwitch: 'Switch day / night mode',
    callTitle: 'Call me', callHint: 'Rehami uses this in every message and pop-up.', myName: 'My name',
    startAgain: 'Start again', sessionEnded: 'Session done', justTimer: 'just the timer, no reminders',
    quickHint: 'Pick one and I set the length and the reminders for you.', lengthHint: 'How long this one session runs.',
    remindHint: 'Nudges while the timer runs. Switch them all off to get just the timer.',

    lunchTitle: "Hey, aren't you gonna eat? It's rest time!", lunchSub: 'Rest time · {a} – {b}',
    lunchPaused: "Your focus session is paused, {call}. It'll wait for you.",
    goingEat: 'Going to eat', snooze: '10 more minutes', skipToday: 'Skip today',
    overTitle: 'Lunch is over', overSub: 'Ready to get back, {call}?', resumeSession: 'Resume session', startNew: 'Start a new focus',
    lunchToast: "Hey, aren't you gonna eat? It's rest time!", lunchToastBody: 'Come on, {call}. Go eat!',
    overToast: 'Lunch is over', overToastBody: 'Ready to get back to it, {call}?',

    sessionDone: 'Focus session done', sessionDoneBody: 'Time for a break, {call}. Stand up and drink some water.',
    breakOver: 'Break over', breakOverBody: 'Back to it, {call}.',
    minLeft: '{n} min left', paused: 'paused', ready: 'ready', lunchUntil: 'Lunch until {t}',
  },
  ms: {
    hi: 'Hai,', plan: 'Apa plan kau hari ni?', editName: 'Tukar nama', openSettings: 'Tetapan',
    focus: 'Fokus', shortBreak: 'Rehat singkat', longBreak: 'Rehat panjang',
    start: 'Mula', pause: 'Jeda', resume: 'Sambung', reset: 'Set semula', skip: 'Langkau',
    pickTask: 'Pilih tugasan di bawah', stretchLine: 'Bangun, regangkan badan', sessionsToLong: 'Sesi sebelum rehat panjang',
    streak: '{n} hari berturut', streak1: '1 hari berturut', sessions: '{n} sesi', sessions1: '1 sesi', focused: '{n} min fokus',
    tasks: 'Tugasan hari ini', tasksDone: '{a} daripada {b} siap', newTask: 'Tambah tugasan', noTasks: 'Belum ada apa-apa. Tambah tugasan pertama.',
    markDone: 'Tanda siap', markUndone: 'Tanda belum siap', deleteTask: 'Padam tugasan', now: 'Kini',
    nextRem: '{name} dalam {n} min',
    lunchChip: 'Makan tengah hari {a} – {b}',
    hint: 'Space mula / jeda · S langkau · R set semula',

    water: '{call}. Minumlah air sikit', waterBody: 'Setegukan dua pun jadi, {call}. Letak segelas air atas meja.',
    stretch: 'Bangunlah {call}. Renggangkan badan', stretchBody: 'Bangun, pusing bahu dan jalan seminit, {call}.',
    eyes: 'Mata dah penat tu, {call}. Pandang jauh kejap', eyesBody: 'Pandang sesuatu 6 meter jauh selama 20 saat, {call}.',
    meal: 'Woi tak nak makan ke dah rehat ni!', mealBody: 'Tinggalkan meja dan makan dengan betul, {call}. Kerja boleh tunggu.',

    pickerTitle: 'Jom fokus?', quickStart: 'Mula pantas',
    deep: 'Deep work', deepSub: '60 min · minum air, stretch out', light: 'Light work', lightSub: '30 min · minum air',
    pomodoro: 'Selami', pomodoroSub: '15 min · minum air',
    focusLength: 'Tempoh fokus', min: 'min', custom: 'Lain', remindMe: 'Ingatkan saya untuk', every: 'setiap',
    startFocus: 'Mula fokus', notNow: 'Tak sekarang',

    settingsTitle: 'Tetapan', close: 'Tutup', done: 'Siap',
    profile: 'Profil', yourName: 'Nama kau', changePhoto: 'Tukar gambar', removePhoto: 'Buang gambar',
    photoHint: 'JPG, PNG atau WebP · sehingga {mb} MB · sehingga {px} × {px} px',
    photoErrType: 'Fail tu bukan gambar JPG, PNG atau WebP.',
    photoErrSize: 'Gambar tu {mb} MB. Had maksimum {max} MB.',
    photoErrRes: 'Gambar tu {w} × {h} px. Had maksimum {max} × {max} px.',
    photoErrRead: 'Gambar tu tak boleh dibuka. Cuba JPG, PNG atau WebP yang lain.',
    language: 'Bahasa', accent: 'Warna tema',
    soundTitle: 'Bunyi', clickSounds: 'Bunyi klik', alarmSound: 'Bunyi peringatan', volume: 'Kuat bunyi',
    alarmCat: 'Kucing', alarmDuck: 'Itik', alarmGoat: 'Kambing', alarmOff: 'Senyap',
    lunchSiren: 'Penggera makan tengah hari', lunchSirenSub: 'Siren kecemasan, supaya kau tak terlepas makan', test: 'Cuba', stopTest: 'Berhenti',
    lunchBreak: 'Waktu makan tengah hari', lunchOn: 'Ingatkan waktu makan', days: 'Hari', from: 'Dari', to: 'Hingga',
    startup: 'Permulaan', launchWin: 'Mula bersama Windows', launchWinSub: 'Buka Rehami bila kau log masuk',
    popDelay: 'Pop timbul selepas mula', popDelaySub: 'Tunggu sekejap, kemudian tanya',

    welcomeTo: 'Selamat datang ke', welcomeTag: 'Rehat sekejap, nanti sambung balik', welcomeGloss: 'Rest a little, then pick it back up.',
    askName: 'Nak panggil kau apa?', namePh: 'Nama kau', addPhoto: 'Letak gambar (pilihan)',
    letsGo: 'Jom mula', defaultName: 'kawan', about: 'Rehami v{v} · Rehat sekejap, nanti sambung balik',
    credit: '© 2026 Yui Senpai. Dev',
    miniOpen: 'Buka Rehami', trayNoteTitle: 'Rehami masih jalan', trayNoteBody: 'Cari ikonnya dekat jam. Klik kanan untuk keluar.',
    letsFocus: 'Ayuh fokus sekarang', backToTimer: 'Kembali ke timer', back: 'Kembali', runChip: '{mode} · tinggal {time}',
    pkRunning: 'Timer sedang berjalan ({mode}, tinggal {time}). Mula semula akan menggantikannya.',
    runningTitle: 'Timer kau masih berjalan', runningBody: '{mode} · tinggal {time}. Saya jaga masa, {call}.',
    startedTitle: 'Fokus dah bermula', startedBody: '{n} minit. Saya jaga masa, {call}.',
    stillHere: 'Saya ada kat sini tau, {call}', stillHereBody: 'Klik ikon saya dekat jam untuk buka semula.',
    introAnim: 'Animasi intro', introSub: 'Main setiap kali kau tekan Ayuh fokus sekarang', introSkip: 'Ketik untuk langkau',
    hr: 'jam', mealHome: 'Lepas balik rumah ataupun makan dekat rumah',
    themeSwitch: 'Tukar mod siang / malam',
    callTitle: 'Panggil aku', callHint: 'Rehami guna panggilan ni dalam semua mesej dan pop-up.', myName: 'Nama aku',
    startAgain: 'Mula lagi', sessionEnded: 'Sesi tamat', justTimer: 'timer sahaja, tiada peringatan',
    quickHint: 'Pilih satu, saya set tempoh dan peringatan untuk kau.', lengthHint: 'Berapa lama satu sesi ini berjalan.',
    remindHint: 'Peringatan semasa timer jalan. Tutup semua kalau nak timer sahaja.',

    lunchTitle: 'Woi tak nak makan ke dah rehat ni!', lunchSub: 'Waktu rehat · {a} – {b}',
    lunchPaused: 'Sesi fokus kau dijeda, {call}. Ia tunggu kau.',
    goingEat: 'Jom makan', snooze: '10 minit lagi', skipToday: 'Langkau hari ni',
    overTitle: 'Waktu makan dah habis', overSub: 'Dah sedia sambung, {call}?', resumeSession: 'Sambung sesi', startNew: 'Mula fokus baru',
    lunchToast: 'Woi tak nak makan ke dah rehat ni!', lunchToastBody: 'Jom pergi makan, {call}!',
    overToast: 'Waktu makan dah habis', overToastBody: 'Dah sedia sambung kerja, {call}?',

    sessionDone: 'Sesi fokus tamat', sessionDoneBody: 'Masa rehat, {call}. Bangun dan minum air.',
    breakOver: 'Rehat tamat', breakOverBody: 'Sambung kerja, {call}.',
    minLeft: '{n} min lagi', paused: 'dijeda', ready: 'sedia', lunchUntil: 'Makan tengah hari hingga {t}',
  },
};
const DAY_LETTERS = { en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], ms: ['I', 'S', 'R', 'K', 'J', 'S', 'A'] }; // Monday first
const APP_VERSION = '2.0.0';
let LANG = 'en';

// What Rehami calls you. "@name" means your own name from the profile.
const CALLS = ['Sayang', 'Cinta', 'Abangku', 'Broski', 'Walid'];
function callName() {
  try {
    if (profile.call === '@name') return (profile.name || '').trim() || 'Sayang';
    return CALLS.includes(profile.call) ? profile.call : 'Sayang';
  } catch { return 'Sayang'; }
}
// The name is wrapped in invisible word-joiners so the small pop-up cards can set it in light italic.
function t(key, vars) {
  let s = (STRINGS[LANG] && STRINGS[LANG][key]) ?? STRINGS.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
  if (s.includes('{call}')) s = s.split('{call}').join('\u2060' + callName() + '\u2060');
  return s;
}
function setLang(l) { LANG = STRINGS[l] ? l : 'en'; document.documentElement.lang = LANG === 'ms' ? 'ms' : 'en'; }
const locale = () => (LANG === 'ms' ? 'ms-MY' : 'en-GB');

// Fills static text: data-i18n (text), data-i18n-ph (placeholder), data-i18n-aria (aria-label), data-i18n-title (tooltip).
function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
}
