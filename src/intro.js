// Intro animation: a 9:16 loading animation in the style of the Yui Senpai intro (about 2.7 seconds, no logo or name: barcode loader, percent counter and yellow wireframe shards locking into a hexagon).
//  - plays once when Rehami opens, after the home screen is up (requestIntro)
//  - plays as the transition every time you press "Ayuh fokus sekarang" (playTransition)
// The front of the video runs fast; the logo moment is slower. Then a circular reveal opens from the centre onto the NEXT
// screen, which has been switched on underneath, so there is no dark fade: the dark screen simply opens up.
// The reveal is animated in code at the screen's own frame rate, so it is smooth. Tap or Esc skips it (the reveal is
// then quick but still smooth). It can be switched off in Settings. If the video can't play, Rehami just carries on.
const INTRO_KEY = 'focus-intro-v1';
const INTRO_AT = 2.45;       // seconds of video before the reveal starts (the logo has been up a moment by then)
const IRIS_MS = 950;         // how long the circular reveal takes
const IRIS_SKIP_MS = 320;    // ...when you skip
const IRIS_Y = 0.46;         // where the reveal opens from (the logo's centre), as a fraction of the height
let introOn = true;
try { const s = JSON.parse(localStorage.getItem(INTRO_KEY)); if (s && s.on === false) introOn = false; } catch {}
let introDone = false, introPending = false, introBusy = false;

// The circular reveal: a soft-edged hole grows from the centre of the dark overlay, with a thin glowing ring on its edge.
function irisReveal(ms, onDone) {
  const box = $('intro'), ring = $('introRing');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return; }
  const W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight;
  const rmax = Math.hypot(W / 2, H * (1 - IRIS_Y)) + 56;      // far enough to clear the farthest corner
  const ease = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // slow in, slow out
  const t0 = performance.now();
  box.classList.add('iris'); ring.hidden = false;
  box.style.setProperty('--r', '0px');
  const frame = now => {
    const p = Math.min(1, (now - t0) / ms), r = rmax * ease(p);
    box.style.setProperty('--r', r + 'px');
    const d = 2 * Math.max(0, r - 22);                          // the ring rides the middle of the soft edge
    ring.style.width = ring.style.height = d + 'px';
    ring.style.opacity = String(Math.min(1, p * 8) * (1 - p));
    if (p < 1) requestAnimationFrame(frame); else onDone();
  };
  requestAnimationFrame(frame);
}

// Plays the video over everything. done() runs once, when the reveal starts, so whatever should appear next is already
// underneath the dark overlay.
function runIntro(done) {
  if (introBusy) return;
  introBusy = true;
  const box = $('intro'), v = $('introVid'), ring = $('introRing');
  let revealing = false, over = false;
  const finish = () => {
    if (over) return;
    over = true;
    box.hidden = true; box.classList.remove('iris', 'revealed'); box.style.removeProperty('--r');
    ring.hidden = true; ring.style.opacity = '0';
    try { v.pause(); } catch {}
    introBusy = false;
  };
  const reveal = ms => {
    if (revealing || over) return;
    revealing = true;
    box.classList.add('revealed');                              // hides the "tap to skip" hint
    try { if (done) done(); } catch {}                          // the next screen switches on underneath
    irisReveal(ms, finish);
  };
  const watch = () => {                                         // check the playhead every frame
    if (over || revealing) return;
    if (v.currentTime >= INTRO_AT) { reveal(IRIS_MS); return; }
    requestAnimationFrame(watch);
  };
  v.muted = !snd.sfx;
  v.volume = snd.vol === 0 ? 0 : Math.min(1, Math.pow(snd.vol, 1.2));
  try { v.currentTime = 0; } catch {}
  box.hidden = false; box.classList.remove('iris', 'revealed');
  box.style.removeProperty('--r');
  box.onclick = () => reveal(IRIS_SKIP_MS);
  v.onended = () => reveal(IRIS_MS);
  v.onerror = () => reveal(1);
  const p = v.play(); if (p && p.catch) p.catch(() => reveal(1));
  requestAnimationFrame(watch);
  setTimeout(() => reveal(1), 6000);                            // safety: never stuck on the intro
}

// When Rehami opens: wait for the home screen (and the welcome card on a first run), then play it.
function requestIntro() {
  if (introDone) return;
  introPending = true;
  setTimeout(flushIntro, 450);
}
function flushIntro() {
  if (!introPending || introDone) return;
  if (!$('welcome').hidden) return;               // wait for the welcome card to finish
  introDone = true; introPending = false;
  playOpen();                                     // opening Rehami only plays the short opening sound; the intro comes with "Ayuh fokus sekarang"
}

// Every time you press "Ayuh fokus sekarang": the intro plays, the setup screen switches on underneath, and the dark
// screen opens onto it. With the intro off it goes straight there.
function playTransition(next) {
  if (introBusy) return;
  if (!introOn) { next(); return; }
  runIntro(next);
}

function renderIntroUi() { $('st-intro').checked = introOn; }
$('st-intro').onchange = e => {
  introOn = e.target.checked;
  try { localStorage.setItem(INTRO_KEY, JSON.stringify({ on: introOn })); } catch {}
};
