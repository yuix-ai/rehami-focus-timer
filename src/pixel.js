// An 8-bit scene on the clock screen, in the spirit of the offline-dinosaur game: a little pixel cat runs along the ground
// while the timer runs, hops over cactuses, stands still when you pause, and hops for joy when the session is done.
// It is drawn in code (no image files) on a tiny canvas that is scaled up with crisp edges. It only animates while the clock
// screen is showing and the window is visible, so it costs next to nothing.
const scene = $('pixelScene');
const sctx = scene.getContext('2d');
const SW = scene.width, SH = scene.height;     // 140 x 44 logical pixels
const GY = 36;                                  // the ground line
const CAT_X = 22;                               // where the cat stands
const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
let sceneActive = true;                         // false while the window is hidden or minimized
let sceneTimer = null, step = 0;
let ground = [], cacti = [], clouds = [], nextGap = 70;
let cat = { y: 0, vy: 0, jumping: false };
let cAccent = '#ffd84a', cInk = 'rgba(251,246,238,.66)', cDim = 'rgba(251,246,238,.30)';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
for (let i = 0; i < 12; i++) ground.push({ x: rnd(0, SW), y: GY + rnd(3, 6), w: rnd(2, 6) });
clouds.push({ x: 90, y: 11 }, { x: 28, y: 18 });

const sceneMode = () => (finished ? 'done' : (endsAt ? 'run' : 'idle'));
const box = (x, y, w, h, c) => { sctx.fillStyle = c; sctx.fillRect(Math.round(x), Math.round(y), w, h); };

function drawCat(x, y, frame, jumping) {        // y = where the paws touch the ground
  box(x + 3, y - 9, 12, 5, cAccent);            // body
  box(x + 14, y - 14, 7, 7, cAccent);           // head
  box(x + 14, y - 16, 2, 2, cAccent);           // ears
  box(x + 19, y - 16, 2, 2, cAccent);
  sctx.clearRect(x + 19, y - 12, 1, 1);         // eye
  box(x + 2, y - 14, 2, 7, cAccent);            // tail, up
  box(x, y - 16, 2, 3, cAccent);
  if (jumping) { box(x + 5, y - 4, 2, 2, cAccent); box(x + 12, y - 4, 2, 2, cAccent); } // legs tucked in the air
  else if (frame === 0) { box(x + 4, y - 4, 2, 4, cAccent); box(x + 12, y - 4, 2, 4, cAccent); } // legs apart
  else { box(x + 7, y - 4, 2, 4, cAccent); box(x + 10, y - 4, 2, 4, cAccent); }                  // legs together
}
function drawCactus(x) {
  box(x + 3, GY - 11, 3, 11, cInk);
  box(x, GY - 8, 3, 2, cInk); box(x, GY - 10, 2, 3, cInk);
  box(x + 6, GY - 6, 3, 2, cInk); box(x + 7, GY - 8, 2, 3, cInk);
}
function drawCloud(x, y) { box(x, y, 10, 3, cDim); box(x + 2, y - 2, 6, 2, cDim); }
function drawStar(x, y) { box(x, y - 1, 1, 3, cAccent); box(x - 1, y, 3, 1, cAccent); }

function drawScene() {
  sctx.clearRect(0, 0, SW, SH);
  const mode = sceneMode();
  clouds.forEach(c => drawCloud(c.x, c.y));
  box(0, GY, SW, 1, cInk);
  ground.forEach(g => box(g.x, g.y, g.w, 1, cDim));
  cacti.forEach(c => drawCactus(c.x));
  drawCat(CAT_X, GY + cat.y, step % 2, cat.jumping);
  if (mode === 'done') {                         // little stars around the cat when the session is done
    if (step % 4 < 2) { drawStar(CAT_X + 28, 14); drawStar(CAT_X - 6, 18); } else { drawStar(CAT_X + 24, 10); drawStar(CAT_X - 2, 12); }
  }
}

function updateScene() {
  const mode = sceneMode();
  step++;
  if (mode === 'run') {                          // the world scrolls and the cat hops over cactuses
    ground.forEach(g => { g.x -= 2; if (g.x + g.w < 0) { g.x = SW + rnd(0, 24); g.y = GY + rnd(3, 6); g.w = rnd(2, 6); } });
    cacti.forEach(c => { c.x -= 2; });
    cacti = cacti.filter(c => c.x > -12);
    if (!cacti.length || cacti[cacti.length - 1].x < SW - nextGap) { cacti.push({ x: SW + 4 }); nextGap = rnd(62, 110); }
    if (step % 3 === 0) clouds.forEach(c => { c.x -= 1; if (c.x < -12) { c.x = SW + rnd(0, 30); c.y = rnd(8, 20); } });
    const front = CAT_X + 20;
    if (!cat.jumping && cacti.some(c => c.x - front >= 0 && c.x - front <= 8)) { cat.jumping = true; cat.vy = -4; }
  } else if (mode === 'done' && !cat.jumping && step % 12 === 0) {   // a happy hop, over and over
    cat.jumping = true; cat.vy = -3;
  }
  if (cat.jumping) {
    cat.vy += 0.4; cat.y += cat.vy;
    if (cat.y >= 0) { cat.y = 0; cat.vy = 0; cat.jumping = false; }
  }
  drawScene();
}

function refreshSceneColours() {
  const cs = getComputedStyle($('timerView'));
  cAccent = cs.getPropertyValue('--accent').trim() || cAccent;
  cInk = cs.getPropertyValue('--ink-2').trim() || cInk;
  cDim = cs.getPropertyValue('--ink-3').trim() || cDim;
}
// Called every time the app re-renders: starts or stops the loop and redraws once.
function pixelUpdate() {
  refreshSceneColours();
  const mode = sceneMode();
  const animate = sceneActive && view === 'timer' && !REDUCED_MOTION && (mode === 'run' || mode === 'done');
  if (animate && !sceneTimer) sceneTimer = setInterval(updateScene, 83);   // about 12 frames a second: chunky and retro
  if (!animate && sceneTimer) { clearInterval(sceneTimer); sceneTimer = null; }
  if (mode === 'idle') { cat.y = 0; cat.vy = 0; cat.jumping = false; }
  drawScene();
}
function setSceneActive(v) { sceneActive = !!v; pixelUpdate(); }
