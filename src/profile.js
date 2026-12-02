// Name, profile photo, language, accent colour, first-run welcome and the settings sheet.
const PROFILE_KEY = 'focus-profile-v1';
const ACCENTS = [
  { id: 'butter', color: '#ffd84a' }, { id: 'peach', color: '#ffab76' }, { id: 'rose', color: '#ff8fb1' },
  { id: 'sky', color: '#7cc7ff' }, { id: 'lime', color: '#c6f26b' },
];
let profile = { name: '', avatar: '', accent: ACCENTS[0].color, lang: 'en', done: false, theme: 'dark', call: 'Sayang' };

function loadProfile() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(PROFILE_KEY)); } catch {}
  if (saved && typeof saved === 'object') {
    profile = { ...profile, ...saved };
    if (!STRINGS[profile.lang]) profile.lang = 'en';
    if (!ACCENTS.some(a => a.color === profile.accent)) profile.accent = ACCENTS[0].color;
    if (!['dark', 'light', 'auto'].includes(profile.theme)) profile.theme = 'dark';
    if (profile.call !== '@name' && !CALLS.includes(profile.call)) profile.call = 'Sayang';
  } else {
    profile.lang = (navigator.language || '').toLowerCase().startsWith('ms') ? 'ms' : 'en'; // follow Windows language on first run
  }
  return !!profile.done;
}
function saveProfile() {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { toast(t('photoErrRead')); }
}
const displayName = () => profile.name.trim() || t('defaultName');

function toast(msg) {
  const el = $('toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.hidden = true; }, 6000);
}

// ---------- avatar ----------
function paintAvatar(el, fallback) {
  if (profile.avatar) {
    el.style.backgroundImage = `url("${profile.avatar}")`;
    el.classList.remove('letter');
    el.textContent = '';
  } else {
    el.style.backgroundImage = '';
    el.classList.add('letter');
    el.textContent = fallback ?? (displayName()[0] || '?').toUpperCase();
  }
}
// What the photo upload accepts. The same numbers appear in the hint under the photo buttons.
const PHOTO = { maxMB: 50, maxPx: 10000 };
const photoHint = () => t('photoHint', { mb: PHOTO.maxMB, px: PHOTO.maxPx });
const photoTypeOk = f => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || (!f.type && /\.(jpe?g|png|webp)$/i.test(f.name));

// Reads the picture size from the file header (PNG, JPEG, WebP) without decoding it.
async function readDims(file) {
  try {
    const b = new Uint8Array(await file.slice(0, 262144).arrayBuffer());
    const dv = new DataView(b.buffer);
    const ascii = (a, z) => String.fromCharCode(...b.slice(a, z));
    if (b[0] === 0x89 && b[1] === 0x50) return { w: dv.getUint32(16), h: dv.getUint32(20) };            // PNG
    if (b[0] === 0xff && b[1] === 0xd8) {                                                              // JPEG: find the frame header
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: dv.getUint16(i + 5), w: dv.getUint16(i + 7) };
        i += (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) ? 2 : 2 + dv.getUint16(i + 2);
      }
    }
    if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') {                                           // WebP
      const kind = ascii(12, 16);
      if (kind === 'VP8X') return { w: 1 + (b[24] | b[25] << 8 | b[26] << 16), h: 1 + (b[27] | b[28] << 8 | b[29] << 16) };
      if (kind === 'VP8 ') return { w: dv.getUint16(26, true) & 0x3fff, h: dv.getUint16(28, true) & 0x3fff };
      if (kind === 'VP8L') { const v = dv.getUint32(21, true); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    }
  } catch {}
  return null;
}

// Throws { key, vars } with the exact reason, so the message can say what to change.
async function fileToAvatar(file) {
  if (!photoTypeOk(file)) throw { key: 'photoErrType' };
  if (file.size > PHOTO.maxMB * 1048576) throw { key: 'photoErrSize', vars: { mb: (file.size / 1048576).toFixed(1), max: PHOTO.maxMB } };
  const dims = await readDims(file);
  if (dims && Math.max(dims.w, dims.h) > PHOTO.maxPx) throw { key: 'photoErrRes', vars: { w: dims.w, h: dims.h, max: PHOTO.maxPx } };
  let bmp;
  try {
    const small = dims ? 256 / Math.min(dims.w, dims.h) : 0;  // decode straight to a small size when we know the picture size
    bmp = small && small < 1
      ? await createImageBitmap(file, { resizeWidth: Math.max(256, Math.round(dims.w * small)), resizeHeight: Math.max(256, Math.round(dims.h * small)), resizeQuality: 'high' })
      : await createImageBitmap(file);
  } catch { throw { key: 'photoErrRead' }; }
  if (Math.max(bmp.width, bmp.height) > PHOTO.maxPx) { const e = { key: 'photoErrRes', vars: { w: bmp.width, h: bmp.height, max: PHOTO.maxPx } }; bmp.close?.(); throw e; }
  const side = Math.min(bmp.width, bmp.height);            // centre-crop to a square
  const c = document.createElement('canvas');
  c.width = c.height = 256;                                // small enough to keep in local storage
  c.getContext('2d').drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 256, 256);
  bmp.close?.();
  return c.toDataURL('image/jpeg', 0.86);
}
function pickPhoto() { $('photoInput').value = ''; $('photoInput').click(); }
$('photoInput').onchange = async e => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    profile.avatar = await fileToAvatar(file);
    saveProfile(); paintAll();
    sfx('pop');
  } catch (err) {
    toast(t(err?.key || 'photoErrRead', err?.vars));
    sfx('oops');
  }
};
function paintAll() {
  paintAvatar($('avatarBtn'));
  paintAvatar($('st-avatar'));
  paintAvatar($('wl-avatar'), $('wl-name').value.trim() ? $('wl-name').value.trim()[0].toUpperCase() : '+');
  $('nameBtn').textContent = displayName();
}

// ---------- applying the profile to the whole page ----------
// ---------- day / night ----------
const lightQuery = matchMedia('(prefers-color-scheme: light)');
const resolvedTheme = () => (profile.theme === 'auto' ? (lightQuery.matches ? 'light' : 'dark') : profile.theme);
function applyTheme() {
  const th = resolvedTheme();
  document.documentElement.dataset.theme = th;
  api?.setPrefs?.({ theme: th });                 // the small pop-up cards follow the same theme
}
lightQuery.addEventListener?.('change', () => { if (profile.theme === 'auto') { applyTheme(); render(); } });
// the small sun / moon buttons next to Settings flip between day and night
document.querySelectorAll('.theme-btn').forEach(b => { b.onclick = () => { profile.theme = resolvedTheme() === 'dark' ? 'light' : 'dark'; saveProfile(); applyTheme(); render(); sfx('pop'); }; });

// ---------- what Rehami calls you ----------
function renderCalls() {
  const box = $('st-call');
  const opts = [...CALLS, '@name'];
  box.textContent = '';
  for (const c of opts) {
    const b = document.createElement('button');
    b.className = 'pill' + (profile.call === c ? ' on' : ''); b.dataset.call = c;
    b.textContent = c === '@name' ? t('myName') + (profile.name.trim() ? ' (' + profile.name.trim() + ')' : '') : c;
    box.appendChild(b);
  }
}
$('st-call').onclick = e => {
  const c = e.target.closest('.pill')?.dataset.call;
  if (!c) return;
  profile.call = c; saveProfile(); applyProfile(); sfx('pop');
};

function applyProfile() {
  setLang(profile.lang);
  applyTheme();
  renderCalls();
  document.documentElement.style.setProperty('--focus', profile.accent);
  applyI18n();
  paintAll();
  render();
  if (!$('picker').hidden) buildRems();
  renderLangPills();
  renderAccent();
  window.buildDayPills?.();
  window.renderLunchChip?.();
  renderSoundUi();
  for (const id of ['avatarBtn', 'st-avatar', 'wl-avatar']) { // the photo rules appear as a small pop-up when you hover the picture
    $(id).dataset.tip = photoHint();
    $(id).setAttribute('aria-label', `${t('changePhoto')}. ${photoHint()}`);
  }
  $('st-about').textContent = t('about', { v: APP_VERSION });
}
function renderLangPills() {
  document.querySelectorAll('#st-lang .pill, #wl-lang .pill').forEach(b => b.classList.toggle('on', b.dataset.lang === profile.lang));
}
function renderAccent() {
  const box = $('st-accent');
  if (!box.children.length) {
    for (const a of ACCENTS) {
      const b = document.createElement('button');
      b.className = 'swatch'; b.style.background = a.color; b.dataset.color = a.color; b.setAttribute('aria-label', a.id);
      box.appendChild(b);
    }
  }
  box.querySelectorAll('.swatch').forEach(b => b.classList.toggle('on', b.dataset.color === profile.accent));
}
function setLanguage(l) { if (STRINGS[l]) { profile.lang = l; saveProfile(); applyProfile(); } }
$('st-lang').onclick = e => { const l = e.target.closest('.pill')?.dataset.lang; if (l) setLanguage(l); };
$('wl-lang').onclick = e => { const l = e.target.closest('.pill')?.dataset.lang; if (l) setLanguage(l); };
$('st-accent').onclick = e => { const c = e.target.closest('.swatch')?.dataset.color; if (c) { profile.accent = c; saveProfile(); applyProfile(); } };

// ---------- rename in place: tap the name in the greeting ----------
$('nameBtn').onclick = () => {
  const btn = $('nameBtn');
  const input = document.createElement('input');
  input.className = 'name-input'; input.maxLength = 24; input.value = profile.name; input.placeholder = t('defaultName');
  input.setAttribute('aria-label', t('yourName'));
  btn.replaceWith(input);
  input.focus(); input.select();
  let finished = false;
  const finish = commit => {
    if (finished) return;
    finished = true;
    const v = input.value.trim();
    if (commit && v) { profile.name = v; saveProfile(); }
    input.replaceWith(btn);
    paintAll();
  };
  input.onkeydown = e => { if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') { e.stopPropagation(); finish(false); } };
  input.onblur = () => finish(true);
};
$('avatarBtn').onclick = pickPhoto;

// ---------- first-run welcome ----------
let afterWelcome = null;
function showWelcome(next) {
  afterWelcome = next;
  $('wl-name').value = profile.name;
  renderLangPills();
  paintAll();
  $('welcome').hidden = false;
  $('wl-name').focus();
}
$('wl-name').oninput = () => paintAvatar($('wl-avatar'), $('wl-name').value.trim() ? $('wl-name').value.trim()[0].toUpperCase() : '+');
$('wl-avatar').onclick = pickPhoto;
function finishWelcome() {
  profile.name = $('wl-name').value.trim();
  profile.done = true;
  saveProfile();
  $('welcome').hidden = true;
  applyProfile();
  const next = afterWelcome; afterWelcome = null;
  next?.();
}
$('wl-go').onclick = finishWelcome;
$('wl-name').onkeydown = e => { if (e.key === 'Enter') finishWelcome(); };

// ---------- settings sheet ----------
async function openSettings() {
  $('st-name').value = profile.name;
  renderLangPills(); renderAccent(); paintAll();
  window.syncLunchSettings?.();
  window.renderIntroUi?.();
  notifyRunning(); // opening Settings while a timer runs: a small card says it is still going
  $('settings').hidden = false;
  if (api) {
    $('st-startup').hidden = false;
    api.getSettings().then(s => { $('st-login').checked = !!s.launchAtLogin; $('st-delay').value = String(s.bootDelayMin); }).catch(() => {});
  }
}
function closeSettings() { $('settings').hidden = true; }
$('gearBtn').onclick = openSettings;
$('pk-gear').onclick = openSettings;
$('st-close').onclick = closeSettings;
$('st-done').onclick = closeSettings;
$('st-avatar').onclick = pickPhoto;
$('st-photo').onclick = pickPhoto;
$('st-photo-rm').onclick = () => { profile.avatar = ''; saveProfile(); paintAll(); };
$('st-name').oninput = e => {
  const v = e.target.value.trim();
  if (v) { profile.name = v; saveProfile(); $('nameBtn').textContent = displayName(); paintAvatar($('avatarBtn')); paintAvatar($('st-avatar')); renderCalls(); }
};
$('st-name').onblur = () => { $('st-name').value = profile.name; };
$('st-login').onchange = e => api?.setSettings({ launchAtLogin: e.target.checked });
$('st-delay').onchange = e => api?.setSettings({ bootDelayMin: Number(e.target.value) });
