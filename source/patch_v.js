// Adds a 9:16 layout to promo.html (?fmt=v): the text layer is drawn in landscape space on an offscreen canvas and placed
// in the top half; the app window sits underneath, captions below it inside the Shorts safe area.
const fs = require('fs');
const p = __dirname + '/promo.html';
let s = fs.readFileSync(p, 'utf8');
function rep(a, b) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`expected 1 match, found ${n}: ${a.slice(0, 80)}`); s = s.replace(a, () => b); }

rep("const W = 1920, H = 1080, g = document.getElementById('c').getContext('2d');",
`const V = new URLSearchParams(location.search).get('fmt') === 'v';   // 9:16 version
const cv = document.getElementById('c');
if (V) { cv.width = 1080; cv.height = 1920; cv.style.width = '1080px'; cv.style.height = '1920px'; }
const W = 1920, H = 1080;                     // the text layout always lives in 1920x1080 space
const main = cv.getContext('2d');
const offCv = document.createElement('canvas'); offCv.width = W; offCv.height = H;
const off = offCv.getContext('2d');
let g = main;`);

rep("const WIN = { x: 1215, y: 92, w: 470, h: 899 };",
    "const WIN = V ? { x: Math.round((1080 - 303) / 2), y: 850, w: 303, h: 580 } : { x: 1215, y: 92, w: 470, h: 899 };");
rep("  const x = WIN.x + slide, y = WIN.y, w = WIN.w, h = WIN.h;",
    "  const x = WIN.x + (V ? 0 : slide), y = WIN.y + (V ? slide * .8 : 0), w = WIN.w, h = WIN.h;");

rep(`    if (al > 0) txt(s, W / 2, 1040, { font: 'futura', size: 34, align: 'center', alpha: al });`,
    `    if (al > 0) txt(s, V ? 540 : W / 2, V ? 1500 : 1040, { font: 'futura', size: V ? 36 : 34, align: 'center', alpha: al });`);

// split render(): background, then the text layer, then window / end card / captions
rep(`function render(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; g.globalAlpha = 1;
  g.fillStyle = '#0d0c0a'; g.fillRect(0, 0, W, H);
  const bx = 640 + Math.sin(t * .35) * 120, by = 470 + Math.cos(t * .28) * 60;
  const bg = g.createRadialGradient(bx, by, 40, bx, by, 900);
  bg.addColorStop(0, 'rgba(255,200,60,.07)'); bg.addColorStop(1, 'rgba(255,200,60,0)');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
`,
`function render(t) {
  const MW = cv.width, MH = cv.height;
  g = main;
  g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; g.globalAlpha = 1;
  g.fillStyle = '#0d0c0a'; g.fillRect(0, 0, MW, MH);
  const bx = (V ? 540 : 640) + Math.sin(t * .35) * 120, by = (V ? 560 : 470) + Math.cos(t * .28) * 60;
  const bg = g.createRadialGradient(bx, by, 40, bx, by, 900);
  bg.addColorStop(0, 'rgba(255,200,60,.07)'); bg.addColorStop(1, 'rgba(255,200,60,0)');
  g.fillStyle = bg; g.fillRect(0, 0, MW, MH);
  if (V) { g = off; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.clearRect(0, 0, W, H); }
`);
rep(`  drawWindow(t);

  // S8 end card`, `  if (!V) drawWindow(t);

  // S8 end card`);
rep(`  captions(t);
  const fb = Math.max(1 - seg(t, 0, .25), seg(t, DUR - .35, DUR));
  if (fb > 0) { g.globalAlpha = fb; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }`,
`  if (V) {
    g = main;
    drawWindow(t);
    // the hook and the end card are centred; every other scene is the left text block
    const centred = t < T.s1 + .05 || t >= T.winOut;
    if (centred) g.drawImage(offCv, 360, 150, 1200, 750, 40, 640, 1000, 625);
    else g.drawImage(offCv, 100, 180, 1100, 720, 40, 200, 1000, 655);
  }
  captions(t);
  const fb = Math.max(1 - seg(t, 0, .25), seg(t, DUR - .35, DUR));
  if (fb > 0) { g.globalAlpha = fb; g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH); g.globalAlpha = 1; }`);
fs.writeFileSync(p, s);
console.log('promo.html: 9:16 layout added');
