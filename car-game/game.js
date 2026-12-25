/* ============================================================
   SUNSET OVERDRIVE — a pseudo-3D arcade racer in vanilla JS.
   Segment-based road renderer (no libraries, no assets):
   every sprite (palms, traffic, billboards...) is drawn
   procedurally to offscreen canvases at startup.
   ============================================================ */
'use strict';

/* ---------------- utils ---------------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
function increase(start, inc, max) {
  let r = start + inc;
  while (r >= max) r -= max;
  while (r < 0) r += max;
  return r;
}
const easeIn = (a, b, p) => a + (b - a) * p * p;
const easeInOut = (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);
const percentRemaining = (n, total) => (n % total) / total;

/* ---------------- constants ---------------- */
const SEG_LEN = 200;              // world-unit length of one road segment
const RUMBLE = 3;                 // segments per rumble-stripe band
const LANES = 3;
const ROAD_W = 2000;              // half-width of the road in world units
const DRAW_DIST = 175;            // segments drawn ahead
const CAM_H = 1050;               // camera height
const FOV = 100;
const BASE_CAM_DEPTH = 1 / Math.tan(((FOV / 2) * Math.PI) / 180);
const MAX_SPEED = SEG_LEN / (1 / 60);   // 12000 units/sec
const ACCEL = MAX_SPEED / 5;
const BRAKE_DECEL = -MAX_SPEED * 0.85;
const NATURAL_DECEL = -MAX_SPEED / 6;
const OFFROAD_DECEL = -MAX_SPEED * 0.9;
const OFFROAD_LIMIT = MAX_SPEED * 0.27;
const CENTRIFUGAL = 0.22;
const PLAYER_HALF = 0.27;         // player half-width, in road-half-width units
const FOG_RGB = [240, 166, 102];  // sunset haze
const BEST_KEY = 'sunset-overdrive-best';

/* ---------------- canvas / viewport ---------------- */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1, skyGrad = null;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 1.75);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.floor(W * DPR);
  canvas.height = Math.floor(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0.00, '#22264e');
  skyGrad.addColorStop(0.32, '#533468');
  skyGrad.addColorStop(0.52, '#a4445e');
  skyGrad.addColorStop(0.68, '#e06644');
  skyGrad.addColorStop(0.82, '#f7945a');
  skyGrad.addColorStop(1.00, '#f9bd7e');
}
window.addEventListener('resize', resize);

/* ---------------- colours ---------------- */
const hexCache = {};
function hexRgb(hex) {
  if (!hexCache[hex]) {
    hexCache[hex] = [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ];
  }
  return hexCache[hex];
}
function mixFog(hex, t) {
  if (t <= 0.001) return hex;
  const c = hexRgb(hex), f = FOG_RGB;
  return 'rgb(' + Math.round(lerp(c[0], f[0], t)) + ',' +
    Math.round(lerp(c[1], f[1], t)) + ',' + Math.round(lerp(c[2], f[2], t)) + ')';
}
const ROAD_COLORS = {
  light: { road: '#6f6770', ground: '#dd9459', rumble: '#f2e7d8', lane: '#f7e5bb' },
  dark:  { road: '#655c66', ground: '#d0874e', rumble: '#cf4756', lane: '#f7e5bb' },
};

/* ---------------- paints ---------------- */
const PAINTS = [
  { name: 'Sunset Orange', base: '#ff7a1a', light: '#ffab52', dark: '#c74e00', panel: '#e85d04' },
  { name: 'Cyber Cyan',    base: '#19b8d6', light: '#5fe3f5', dark: '#0b7d99', panel: '#0e9bb5' },
  { name: 'Neon Magenta',  base: '#e63aa5', light: '#ff7ac4', dark: '#b01e78', panel: '#c92a8c' },
  { name: 'Viper Green',   base: '#37c94b', light: '#74e283', dark: '#218838', panel: '#2dab41' },
  { name: 'Pearl White',   base: '#ddd9ce', light: '#ffffff', dark: '#a49e90', panel: '#c6c2b4' },
  { name: 'Ultra Violet',  base: '#7b3fe4', light: '#a879ff', dark: '#551fae', panel: '#652fc2' },
];
let paintIdx = 0;

/* ============================================================
   SPRITE FACTORY — everything is drawn procedurally.
   ============================================================ */
function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function finishSprite(img, worldW, collidable) {
  // Pre-render a fog-coloured silhouette so distant sprites can be
  // cross-faded into the haze cleanly (no visible bounding boxes).
  const [fog, fg] = mkCanvas(img.width, img.height);
  fg.drawImage(img, 0, 0);
  fg.globalCompositeOperation = 'source-in';
  fg.fillStyle = 'rgb(' + FOG_RGB.join(',') + ')';
  fg.fillRect(0, 0, img.width, img.height);
  return { img, fog, worldW, halfW: worldW / 2 / ROAD_W, collidable: !!collidable };
}
function groundShadow(g, cx, cy, rx, ry) {
  g.save();
  g.fillStyle = 'rgba(40,12,8,0.35)';
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}

function drawPalm() {
  const [c, g] = mkCanvas(260, 340);
  // leaning trunk, tapered segments
  const topX = 165, topY = 62;
  g.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const t0 = i / 7, t1 = (i + 1) / 7;
    const x0 = lerp(105, topX, t0 * t0), y0 = lerp(338, topY, t0);
    const x1 = lerp(105, topX, t1 * t1), y1 = lerp(338, topY, t1);
    g.strokeStyle = i % 2 ? '#7d5533' : '#8f653c';
    g.lineWidth = lerp(17, 8, t0);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  // fronds
  const greens = ['#2e7d32', '#43a047', '#37953d', '#57b25e'];
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + (i / 8) * Math.PI * 1.15;
    const len = rand(78, 112);
    const ex = topX + Math.cos(a) * len, ey = topY + Math.sin(a) * len * 0.55 + len * 0.38;
    const mx = topX + Math.cos(a) * len * 0.55, my = topY + Math.sin(a) * len * 0.4 - 16;
    g.strokeStyle = greens[i % greens.length];
    g.lineWidth = 7 - (i % 3);
    g.beginPath(); g.moveTo(topX, topY); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
  }
  // coconuts
  g.fillStyle = '#6d4a2a';
  [[topX - 7, topY + 6], [topX + 6, topY + 9], [topX, topY + 14]].forEach(p => {
    g.beginPath(); g.arc(p[0], p[1], 7, 0, Math.PI * 2); g.fill();
  });
  groundShadow(g, 105, 334, 42, 9);
  return finishSprite(c, 780, true);
}

function drawCactus() {
  const [c, g] = mkCanvas(190, 290);
  const grad = g.createLinearGradient(60, 0, 130, 0);
  grad.addColorStop(0, '#3f9e57'); grad.addColorStop(0.5, '#2e7d46'); grad.addColorStop(1, '#256b3b');
  g.fillStyle = grad;
  rr(g, 145 - 78, 128, 30, 92, 15); g.fill();           // right arm (drawn first)
  rr(g, 33, 150, 30, 84, 15); g.fill();                  // left arm
  g.fillRect(48, 196, 34, 18); g.fillRect(112, 176, 42, 18); // connectors
  rr(g, 67, 30, 48, 252, 24); g.fill();                  // trunk
  g.strokeStyle = 'rgba(190,255,200,0.35)'; g.lineWidth = 3;
  [80, 91, 102].forEach(x => { g.beginPath(); g.moveTo(x, 44); g.lineTo(x, 266); g.stroke(); });
  g.fillStyle = '#ff7aa8';
  g.beginPath(); g.arc(91, 28, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd166';
  g.beginPath(); g.arc(91, 28, 3.5, 0, Math.PI * 2); g.fill();
  groundShadow(g, 91, 282, 44, 8);
  return finishSprite(c, 540, false);
}

function drawRock() {
  const [c, g] = mkCanvas(210, 140);
  groundShadow(g, 105, 130, 86, 11);
  const grad = g.createLinearGradient(0, 20, 0, 130);
  grad.addColorStop(0, '#9b8d84'); grad.addColorStop(1, '#6f6259');
  g.fillStyle = grad;
  g.beginPath();
  const pts = [[8, 128], [24, 78], [58, 40], [104, 18], [152, 30], [186, 66], [202, 128]];
  g.moveTo(pts[0][0], pts[0][1]);
  pts.forEach(p => g.lineTo(p[0], p[1]));
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(50,38,30,0.4)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(58, 40); g.lineTo(88, 92); g.lineTo(152, 30); g.stroke();
  g.beginPath(); g.moveTo(88, 92); g.lineTo(104, 52); g.stroke();
  g.strokeStyle = 'rgba(255,240,220,0.25)';
  g.beginPath(); g.moveTo(58, 40); g.lineTo(104, 18); g.stroke();
  return finishSprite(c, 720, false);
}

function drawBush() {
  const [c, g] = mkCanvas(190, 140);
  groundShadow(g, 95, 130, 60, 8);
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const bx = 95 + rand(-26, 26), by = 132;
    const ex = bx + rand(-38, 38), ey = rand(30, 96);
    g.strokeStyle = i % 3 ? '#8a6a3b' : '#a37f46';
    g.lineWidth = rand(2, 4);
    g.beginPath(); g.moveTo(bx, by);
    g.quadraticCurveTo(bx + (ex - bx) * 0.3, by - (by - ey) * 0.6, ex, ey);
    g.stroke();
  }
  g.fillStyle = '#e0813a';
  for (let i = 0; i < 10; i++) {
    g.beginPath(); g.arc(rand(50, 140), rand(36, 100), rand(2.5, 4.5), 0, Math.PI * 2); g.fill();
  }
  return finishSprite(c, 560, false);
}

function drawSign() {
  const [c, g] = mkCanvas(200, 250);
  g.fillStyle = '#4a4d55';
  g.fillRect(94, 110, 12, 132);
  g.fillStyle = '#33353c';
  g.fillRect(88, 236, 24, 10);
  g.save();
  g.translate(100, 66); g.rotate(Math.PI / 4);
  const grad = g.createLinearGradient(-52, -52, 52, 52);
  grad.addColorStop(0, '#ffb020'); grad.addColorStop(1, '#f48400');
  g.fillStyle = grad; rr(g, -52, -52, 104, 104, 14); g.fill();
  g.strokeStyle = '#fff6e8'; g.lineWidth = 7; rr(g, -40, -40, 80, 80, 10); g.stroke();
  g.restore();
  g.fillStyle = '#2b1c07';
  g.font = '900 62px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('!', 100, 69);
  groundShadow(g, 100, 244, 30, 6);
  return finishSprite(c, 640, true);
}

function drawBillboardVariant(title, sub, bg1, bg2, fg, accent) {
  const [c, g] = mkCanvas(440, 280);
  g.fillStyle = '#3a3d45';
  g.fillRect(96, 176, 16, 96); g.fillRect(328, 176, 16, 96);
  g.fillRect(80, 264, 48, 12); g.fillRect(312, 264, 48, 12);
  const grad = g.createLinearGradient(0, 16, 0, 182);
  grad.addColorStop(0, bg1); grad.addColorStop(1, bg2);
  g.fillStyle = grad; rr(g, 12, 16, 416, 166, 12); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; rr(g, 22, 26, 396, 146, 8); g.stroke();
  // little sun graphic
  g.fillStyle = accent;
  g.beginPath(); g.arc(368, 62, 24, 0, Math.PI * 2); g.fill();
  g.fillStyle = fg; g.textAlign = 'center';
  g.font = '900 52px Arial';
  g.fillText(title, 220, 92);
  g.font = '800 30px Arial';
  g.fillText(sub, 220, 140);
  groundShadow(g, 220, 272, 190, 9);
  return finishSprite(c, 2300, true);
}

/* ---- traffic sprites (rear view) ---- */
function tailLight(g, x, y, w, h) {
  const grad = g.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#ff6b5e'); grad.addColorStop(1, '#c80f26');
  g.save();
  g.shadowColor = 'rgba(255,30,40,0.8)'; g.shadowBlur = 12;
  g.fillStyle = grad; rr(g, x, y, w, h, 8); g.fill();
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  rr(g, x + 3, y + 3, w - 6, h * 0.35, 5); g.fill();
}
function wheels(g, w, h, pos) {
  g.fillStyle = '#131318';
  rr(g, 14, h - pos - 52, 36, 58, 11); g.fill();
  rr(g, w - 50, h - pos - 52, 36, 58, 11); g.fill();
  g.fillStyle = '#8f959e';
  g.beginPath(); g.arc(32, h - pos - 26, 10, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(w - 32, h - pos - 26, 10, 0, Math.PI * 2); g.fill();
}
function plate(g, w, y, txt) {
  g.fillStyle = '#f2efe6'; rr(g, w / 2 - 24, y, 48, 24, 4); g.fill();
  g.fillStyle = '#22252c'; g.font = '800 13px Arial';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, w / 2, y + 13);
}
const PLATES = ['OVR-88', 'XLR-204', 'SUN-11', 'ZEP-777', 'KRA-303', 'DRF-9'];

function drawSedan(cs) {
  const [c, g] = mkCanvas(360, 250);
  const w = 360, h = 250;
  groundShadow(g, w / 2, h - 8, 158, 15);
  wheels(g, w, h, 4);
  const grad = g.createLinearGradient(0, 80, 0, 210);
  grad.addColorStop(0, cs.light); grad.addColorStop(0.45, cs.base); grad.addColorStop(1, cs.dark);
  g.fillStyle = grad; rr(g, 20, 88, w - 40, 122, 30); g.fill();
  // cabin
  const gg = g.createLinearGradient(0, 34, 0, 92);
  gg.addColorStop(0, '#46586e'); gg.addColorStop(1, '#1c2431');
  g.fillStyle = gg;
  g.beginPath();
  g.moveTo(86, 92); g.lineTo(106, 40); g.quadraticCurveTo(112, 30, 126, 30);
  g.lineTo(234, 30); g.quadraticCurveTo(248, 30, 254, 40); g.lineTo(274, 92);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.20)';
  g.beginPath(); g.moveTo(128, 34); g.lineTo(172, 34); g.lineTo(142, 92); g.lineTo(108, 92); g.closePath(); g.fill();
  g.fillStyle = cs.base; rr(g, 102, 18, 156, 24, 12); g.fill();
  g.fillStyle = cs.dark; rr(g, 48, 134, w - 96, 52, 14); g.fill();
  tailLight(g, 34, 140, 72, 22); tailLight(g, w - 106, 140, 72, 22);
  g.fillStyle = '#1e2026'; rr(g, 44, 182, w - 88, 26, 10); g.fill();
  plate(g, w, 148, choice(PLATES));
  g.fillStyle = '#3a3d44'; rr(g, w - 74, 196, 26, 12, 5); g.fill();
  return finishSprite(c, 1030, false);
}
function drawHatch(cs) {
  const [c, g] = mkCanvas(360, 250);
  const w = 360, h = 250;
  groundShadow(g, w / 2, h - 8, 158, 15);
  wheels(g, w, h, 4);
  const grad = g.createLinearGradient(0, 84, 0, 210);
  grad.addColorStop(0, cs.light); grad.addColorStop(0.45, cs.base); grad.addColorStop(1, cs.dark);
  g.fillStyle = grad; rr(g, 22, 92, w - 44, 118, 28); g.fill();
  const gg = g.createLinearGradient(0, 30, 0, 100);
  gg.addColorStop(0, '#4b6076'); gg.addColorStop(1, '#1a2230');
  g.fillStyle = gg;
  g.beginPath();
  g.moveTo(72, 98); g.lineTo(94, 38); g.quadraticCurveTo(100, 28, 114, 28);
  g.lineTo(244, 28); g.quadraticCurveTo(260, 28, 268, 40); g.lineTo(290, 98);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.20)';
  g.beginPath(); g.moveTo(120, 32); g.lineTo(168, 32); g.lineTo(134, 98); g.lineTo(94, 98); g.closePath(); g.fill();
  g.fillStyle = '#1e2026'; rr(g, 84, 22, 192, 14, 7); g.fill();   // spoiler lip
  tailLight(g, 36, 132, 66, 26); tailLight(g, w - 102, 132, 66, 26);
  g.fillStyle = '#1e2026'; rr(g, 44, 180, w - 88, 26, 10); g.fill();
  plate(g, w, 140, choice(PLATES));
  return finishSprite(c, 1030, false);
}
function drawTaxi(cs) {
  const [c, g] = mkCanvas(360, 254);
  const w = 360, h = 254;
  groundShadow(g, w / 2, h - 8, 158, 15);
  wheels(g, w, h, 4);
  const grad = g.createLinearGradient(0, 80, 0, 214);
  grad.addColorStop(0, '#ffd94d'); grad.addColorStop(0.5, cs.base); grad.addColorStop(1, cs.dark);
  g.fillStyle = grad; rr(g, 20, 88, w - 40, 124, 30); g.fill();
  const gg = g.createLinearGradient(0, 34, 0, 92);
  gg.addColorStop(0, '#46586e'); gg.addColorStop(1, '#1c2431');
  g.fillStyle = gg;
  g.beginPath();
  g.moveTo(86, 92); g.lineTo(106, 42); g.quadraticCurveTo(112, 32, 126, 32);
  g.lineTo(234, 32); g.quadraticCurveTo(248, 32, 254, 42); g.lineTo(274, 92);
  g.closePath(); g.fill();
  // checker band
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? '#15161a' : '#f5f2ea';
    g.fillRect(28 + i * 19, 172, 19, 15);
  }
  tailLight(g, 34, 138, 68, 22); tailLight(g, w - 102, 138, 68, 22);
  g.fillStyle = '#1e2026'; rr(g, 44, 190, w - 88, 24, 10); g.fill();
  plate(g, w, 146, choice(PLATES));
  // roof sign
  g.fillStyle = '#fff8e6'; rr(g, w / 2 - 40, 4, 80, 30, 9); g.fill();
  g.strokeStyle = '#22242a'; g.lineWidth = 3; rr(g, w / 2 - 40, 4, 80, 30, 9); g.stroke();
  g.fillStyle = '#22242a'; g.font = '900 19px Arial';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('TAXI', w / 2, 20);
  return finishSprite(c, 1030, false);
}
function drawPickup(cs) {
  const [c, g] = mkCanvas(360, 260);
  const w = 360, h = 260;
  groundShadow(g, w / 2, h - 8, 160, 15);
  wheels(g, w, h, 2);
  const grad = g.createLinearGradient(0, 96, 0, 218);
  grad.addColorStop(0, cs.light); grad.addColorStop(0.5, cs.base); grad.addColorStop(1, cs.dark);
  g.fillStyle = grad; rr(g, 18, 104, w - 36, 116, 22); g.fill();
  // cab
  const gg = g.createLinearGradient(0, 36, 0, 108);
  gg.addColorStop(0, '#46586e'); gg.addColorStop(1, '#1c2431');
  g.fillStyle = gg; rr(g, 92, 42, 176, 66, 18); g.fill();
  g.fillStyle = cs.base; rr(g, 88, 28, 184, 22, 11); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath(); g.moveTo(116, 46); g.lineTo(156, 46); g.lineTo(132, 104); g.lineTo(104, 104); g.closePath(); g.fill();
  // bed inner
  g.fillStyle = '#191b20'; rr(g, 52, 100, w - 104, 26, 9); g.fill();
  // tailgate
  g.fillStyle = cs.dark; rr(g, 52, 128, w - 104, 58, 12); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.16)'; rr(g, w / 2 - 26, 140, 52, 10, 5); g.fill();
  tailLight(g, 28, 132, 30, 52); tailLight(g, w - 58, 132, 30, 52);
  g.fillStyle = '#1e2026'; rr(g, 40, 192, w - 80, 26, 10); g.fill();
  plate(g, w, 150, choice(PLATES));
  return finishSprite(c, 1060, false);
}
function drawVan(cs) {
  const [c, g] = mkCanvas(360, 276);
  const w = 360, h = 276;
  groundShadow(g, w / 2, h - 8, 162, 15);
  wheels(g, w, h, 4);
  const grad = g.createLinearGradient(0, 26, 0, 224);
  grad.addColorStop(0, cs.light); grad.addColorStop(0.45, cs.base); grad.addColorStop(1, cs.dark);
  g.fillStyle = grad; rr(g, 24, 28, w - 48, 198, 26); g.fill();
  const gg = g.createLinearGradient(0, 48, 0, 128);
  gg.addColorStop(0, '#4b6076'); gg.addColorStop(1, '#1a2230');
  g.fillStyle = gg;
  rr(g, 46, 52, 122, 78, 13); g.fill();
  rr(g, w - 168, 52, 122, 78, 13); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath(); g.moveTo(62, 56); g.lineTo(100, 56); g.lineTo(78, 126); g.lineTo(52, 126); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(w / 2 - 2, 140, 4, 66);
  tailLight(g, 34, 150, 26, 58); tailLight(g, w - 60, 150, 26, 58);
  g.fillStyle = '#1e2026'; rr(g, 42, 204, w - 84, 24, 10); g.fill();
  plate(g, w, 164, choice(PLATES));
  return finishSprite(c, 1140, false);
}
function drawTruck(cs, label) {
  const [c, g] = mkCanvas(380, 306);
  const w = 380, h = 306;
  groundShadow(g, w / 2, h - 8, 178, 16);
  g.fillStyle = '#131318';
  rr(g, 26, h - 78, 46, 74, 12); g.fill();
  rr(g, w - 72, h - 78, 46, 74, 12); g.fill();
  g.fillStyle = '#8f959e';
  g.beginPath(); g.arc(49, h - 42, 13, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(w - 49, h - 42, 13, 0, Math.PI * 2); g.fill();
  // cargo box
  const grad = g.createLinearGradient(0, 14, 0, 220);
  grad.addColorStop(0, '#f5f1e8'); grad.addColorStop(1, '#d9d2c2');
  g.fillStyle = grad; rr(g, 14, 14, w - 28, 208, 10); g.fill();
  g.fillStyle = cs.base; g.fillRect(14, 120, w - 28, 16);
  g.fillStyle = cs.dark; g.font = '900 44px Arial';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, w / 2, 74);
  // roll-door lines
  g.strokeStyle = 'rgba(90,80,60,0.35)'; g.lineWidth = 2;
  for (let y = 152; y < 214; y += 12) {
    g.beginPath(); g.moveTo(26, y); g.lineTo(w - 26, y); g.stroke();
  }
  // marker lights
  g.fillStyle = '#ff9f1c';
  for (let i = 0; i < 5; i++) {
    g.beginPath(); g.arc(w / 2 - 60 + i * 30, 24, 4, 0, Math.PI * 2); g.fill();
  }
  tailLight(g, 26, 196, 24, 36); tailLight(g, w - 50, 196, 24, 36);
  g.fillStyle = '#22242a'; rr(g, 30, 232, w - 60, 22, 8); g.fill();
  plate(g, w, 238, choice(PLATES));
  return finishSprite(c, 1290, false);
}

/* ---- sky assets ---- */
function makeSunSprite() {
  const [c, g] = mkCanvas(420, 420);
  const glow = g.createRadialGradient(210, 210, 40, 210, 210, 208);
  glow.addColorStop(0, 'rgba(255,190,100,0.55)');
  glow.addColorStop(0.5, 'rgba(255,130,70,0.18)');
  glow.addColorStop(1, 'rgba(255,120,60,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 420, 420);
  const disc = g.createLinearGradient(0, 100, 0, 320);
  disc.addColorStop(0, '#ffe29a'); disc.addColorStop(0.55, '#ffb15e'); disc.addColorStop(1, '#ff7e47');
  g.fillStyle = disc;
  g.beginPath(); g.arc(210, 210, 112, 0, Math.PI * 2); g.fill();
  // synthwave slats in the lower half
  g.globalCompositeOperation = 'destination-out';
  let y = 226, th = 3;
  while (y < 322) { g.fillRect(80, y, 260, th); y += th + 13; th += 2.4; }
  g.globalCompositeOperation = 'source-over';
  return c;
}
function makeRidgeTile(height, colorTop, colorBottom, seed) {
  const tw = 1024;
  const [c, g] = mkCanvas(tw, height);
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const pts = [];
  const n = 16;
  let v = 0.45;
  for (let i = 0; i < n; i++) {
    v = clamp(v + (rnd() - 0.5) * 0.55, 0.08, 0.95);
    pts.push(v);
  }
  const grad = g.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, colorTop); grad.addColorStop(1, colorBottom);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, height);
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * tw;
    const y = height - pts[i % n] * height * 0.92 - 2;
    g.lineTo(x, y);
  }
  g.lineTo(tw, height);
  g.closePath(); g.fill();
  return c;
}
function makeCloud() {
  const [c, g] = mkCanvas(300, 120);
  const grad = g.createLinearGradient(0, 20, 0, 100);
  grad.addColorStop(0, 'rgba(255,214,200,0.95)');
  grad.addColorStop(1, 'rgba(214,120,140,0.75)');
  g.fillStyle = grad;
  const puffs = [[80, 74, 44], [130, 60, 56], [190, 66, 50], [232, 78, 36], [52, 84, 28]];
  puffs.forEach(p => { g.beginPath(); g.ellipse(p[0], p[1], p[2], p[2] * 0.45, 0, 0, Math.PI * 2); g.fill(); });
  g.fillRect(50, 66, 190, 26);
  return c;
}

/* ============================================================
   TRACK
   ============================================================ */
let segments = [];
let trackLength = 0;
function lastY() { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }
function addSegment(curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    p1: { world: { x: 0, y: lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { x: 0, y: y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    curve: curve,
    sprites: [], cars: [], coins: [],
    fog: 0, clip: 0, looped: false, hidden: false,
  });
}
function addRoad(enter, hold, leave, curve, totalHeight) {
  const startY = lastY();
  const endY = startY + totalHeight * SEG_LEN;
  const total = enter + hold + leave;
  let n;
  for (n = 0; n < enter; n++) addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
  for (n = 0; n < leave; n++) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  // the eased loops stop one step short of endY — snap the last segment
  // so chained sections (and the whole loop seam) land exactly on height
  if (segments.length) segments[segments.length - 1].p2.world.y = endY;
}
const addStraight = (n) => addRoad(n, n, n, 0, 0);
const addHill = (n, h) => addRoad(n, n, n, 0, h);
const addCurve = (n, curve, h) => addRoad(n, n, n, curve, h || 0);

function buildTrack() {
  segments = [];
  addStraight(30);
  addHill(40, 35);
  addCurve(50, 3, -15);
  addStraight(25);
  addHill(40, -20);            // heights net to zero here
  addCurve(60, -4, 25);
  addStraight(25);
  addRoad(25, 25, 25, 4, -25); // S-curves
  addRoad(25, 25, 25, -4, 25);
  addHill(50, 40);
  addCurve(60, 5, -15);
  addStraight(30);
  addCurve(70, -5, -25);       // heights net to zero again
  addHill(50, -35);
  addCurve(50, 3, 35);
  addCurve(70, 6, -20);        // hairpin right
  addHill(40, 20);
  addCurve(70, -6, 0);         // hairpin left
  addStraight(40);
  // safety: always close the loop smoothly at the same elevation
  const ly = lastY();
  if (Math.abs(ly) > 0.001) addRoad(40, 40, 40, 0, -ly / SEG_LEN);
  trackLength = segments.length * SEG_LEN;
}

/* ============================================================
   WORLD POPULATION (sprites, traffic, coins)
   ============================================================ */
let SPRITES = null;
let trafficPool = [];
const TRAFFIC_COLORS = [
  { base: '#c0392b', light: '#e75a4c', dark: '#8e241a' },
  { base: '#2468c9', light: '#4f8fe8', dark: '#174a94' },
  { base: '#b9bec7', light: '#dde1e8', dark: '#8d939e' },
  { base: '#2b2d34', light: '#4a4d57', dark: '#17181d' },
  { base: '#13a08a', light: '#3ec9b2', dark: '#0b7261' },
  { base: '#ece7db', light: '#ffffff', dark: '#bdb5a2' },
  { base: '#7a3b99', light: '#a05fc4', dark: '#57266e' },
];
function buildSprites() {
  const billboards = [
    drawBillboardVariant('TURBO COLA', 'TASTE THE SPEED', '#ff5e7a', '#d90429', '#ffffff', '#ffd166'),
    drawBillboardVariant('DINER →', 'OPEN ALL NIGHT', '#12a5b8', '#0b6e7d', '#ffffff', '#ffe29a'),
    drawBillboardVariant('MOTEL', 'SUNSET INN · VACANCY', '#ff9f1c', '#f48400', '#3a1503', '#ffffff'),
  ];
  SPRITES = {
    palm: [drawPalm()],
    cactus: [drawCactus()],
    rock: [drawRock()],
    bush: [drawBush()],
    sign: [drawSign()],
    billboard: billboards,
  };
  trafficPool = [];
  const add = (spr, type, w) => { for (let i = 0; i < w; i++) trafficPool.push({ spr, type }); };
  TRAFFIC_COLORS.slice(0, 3).forEach(cs => add(drawSedan(cs), 'car', 3));
  TRAFFIC_COLORS.slice(3, 5).forEach(cs => add(drawSedan(cs), 'car', 3));
  TRAFFIC_COLORS.slice(5).forEach(cs => add(drawSedan(cs), 'car', 2));
  TRAFFIC_COLORS.slice(0, 4).forEach(cs => add(drawHatch(cs), 'car', 2));
  add(drawTaxi(TRAFFIC_COLORS[2]), 'car', 2);
  TRAFFIC_COLORS.slice(0, 3).forEach(cs => add(drawPickup(cs), 'car', 2));
  TRAFFIC_COLORS.slice(3, 5).forEach(cs => add(drawVan(cs), 'van', 2));
  TRAFFIC_COLORS.slice(5).forEach(cs => add(drawVan(cs), 'van', 2));
  add(drawTruck(TRAFFIC_COLORS[1], 'TURBO⚡COLA'), 'truck', 2);
  add(drawTruck(TRAFFIC_COLORS[3], 'SPEEDY'), 'truck', 2);
}

function placeRoadsideSprites() {
  const table = [
    ['palm', 34], ['cactus', 22], ['rock', 14], ['bush', 16], ['sign', 9], ['billboard', 5],
  ];
  const pickType = () => {
    let r = Math.random() * 100;
    for (const [name, w] of table) { if ((r -= w) <= 0) return name; }
    return 'palm';
  };
  segments.forEach((seg, i) => {
    if (i < 24) return;                       // keep the start straight clean
    if (Math.random() < 0.52) {
      const type = pickType();
      const spr = choice(SPRITES[type]);
      const side = Math.random() < 0.5 ? -1 : 1;
      const dist = type === 'billboard' ? rand(3.4, 5.2) : rand(1.7, 4.4);
      seg.sprites.push({ spr, offset: side * dist });
    }
    if (i % 9 === 0 && Math.random() < 0.4) { // occasional opposite-side pairing
      const type = pickType();
      const spr = choice(SPRITES[type]);
      const side = seg.sprites.length && seg.sprites[0].offset > 0 ? -1 : 1;
      seg.sprites.push({ spr, offset: side * rand(1.8, 4.2) });
    }
  });
}

/* ---- traffic ---- */
let traffic = [];
const laneCenter = () => choice([-0.62, 0, 0.62]) + rand(-0.1, 0.1);
function wrapDelta(a) {
  let d = ((a % trackLength) + trackLength) % trackLength;
  if (d > trackLength / 2) d -= trackLength;
  return d;
}
function segOfZ(z) { return segments[Math.floor(z / SEG_LEN) % segments.length]; }
function placeCarAhead(car, fromZ, minD, maxD) {
  let z = fromZ, tries = 0;
  do {
    z = increase(fromZ, rand(minD, maxD), trackLength);
    tries++;
  } while (tries < 5 && traffic.some(o => o !== car && Math.abs(wrapDelta(o.z - z)) < 1800 && Math.abs(o.offset - car.offset) < 0.5));
  car.z = z;
}
function resetTraffic() {
  const startZ = increase(position, CAM_H * camDepthCur, trackLength);
  traffic = [];
  for (let i = 0; i < 26; i++) {
    const e = choice(trafficPool);
    const car = {
      spr: e.spr, type: e.type,
      z: 0, offset: laneCenter(),
      speedFrac: e.type === 'truck' ? rand(0.24, 0.33) : e.type === 'van' ? rand(0.27, 0.38) : rand(0.3, 0.5),
      counted: false, hitThisPass: false, tracking: false, minGap: Infinity,
    };
    car.speed = car.speedFrac * MAX_SPEED;
    placeCarAhead(car, startZ, 8000 + i * 6500, 15000 + i * 6500);
    traffic.push(car);
  }
}
function respawnCar(car, playerAbsZ) {
  car.offset = laneCenter();
  // spread traffic over a long stretch ahead (past the fog wall) so cars
  // stay roughly evenly spaced instead of bunching into a single wall
  const ramp = Math.min(7000, elapsedPlay * 25);
  const minD = Math.max(25000, 33000 - ramp);
  placeCarAhead(car, playerAbsZ, minD, minD + rand(60000, 115000));
  car.counted = false; car.hitThisPass = false; car.tracking = false; car.minGap = Infinity;
  if (car.type !== 'truck') car.speedFrac = clamp(car.speedFrac + rand(-0.02, 0.05), 0.24, 0.56);
  car.speed = car.speedFrac * MAX_SPEED;
}

/* ---- coins ---- */
let coins = [];
function addCoinToSegment(coin) {
  coin.seg = segOfZ(coin.z);
  coin.seg.coins.push(coin);
}
function resetCoins() {
  segments.forEach(s => { s.coins.length = 0; });
  coins = [];
  let z = 5000;
  while (z < trackLength - 9000) {
    const off = laneCenter();
    const run = 4;
    for (let k = 0; k < run; k++) {
      const coin = { z: z + k * 420, offset: off, taken: false, phase: rand(0, 6.28), seg: null };
      coins.push(coin);
      addCoinToSegment(coin);
    }
    z += run * 420 + rand(9000, 17000);
  }
}
// Coins keep their track positions forever (the loop brings them back
// around each lap) — just re-arm them once they are far behind us.
function recycleCoin(coin) {
  coin.taken = false;
}

/* ============================================================
   AUDIO — synthesized engine, wind and SFX (WebAudio)
   ============================================================ */
const AudioSys = {
  ctx: null, master: null, muted: false,
  osc1: null, osc2: null, engGain: null, engFilter: null,
  windGain: null, windFilter: null, noiseBuf: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(ctx.destination);
    // shared noise buffer
    const len = ctx.sampleRate * 1.2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    // engine: saw + sub square through lowpass
    this.engFilter = ctx.createBiquadFilter();
    this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 420; this.engFilter.Q.value = 2;
    this.engGain = ctx.createGain(); this.engGain.gain.value = 0;
    this.engFilter.connect(this.engGain); this.engGain.connect(this.master);
    this.osc1 = ctx.createOscillator(); this.osc1.type = 'sawtooth'; this.osc1.frequency.value = 52;
    this.osc2 = ctx.createOscillator(); this.osc2.type = 'square'; this.osc2.frequency.value = 26;
    const g2 = ctx.createGain(); g2.gain.value = 0.5;
    this.osc1.connect(this.engFilter);
    this.osc2.connect(g2); g2.connect(this.engFilter);
    this.osc1.start(); this.osc2.start();
    // wind loop
    const windSrc = ctx.createBufferSource(); windSrc.buffer = this.noiseBuf; windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter(); this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 500; this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter); this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    windSrc.start();
  },
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03);
  },
  update(speedPct, boosting, active, rev) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const sp = clamp(speedPct, 0, 1.5);
    let freq = 48 + sp * 175 + (boosting ? 28 : 0);
    if (rev) freq += 34 + Math.sin(performance.now() * 0.03) * 9;
    this.osc1.frequency.setTargetAtTime(freq, t, 0.07);
    this.osc2.frequency.setTargetAtTime(freq / 2, t, 0.07);
    this.engFilter.frequency.setTargetAtTime(280 + sp * 1150 + (boosting ? 500 : 0), t, 0.09);
    this.engGain.gain.setTargetAtTime(active ? 0.05 + sp * 0.05 + (rev ? 0.02 : 0) : 0, t, 0.09);
    this.windFilter.frequency.setTargetAtTime(380 + sp * 1000, t, 0.15);
    this.windGain.gain.setTargetAtTime(active ? sp * sp * 0.11 : 0, t, 0.18);
  },
  tone(type, f0, f1, dur, vol, delay) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noiseBurst(dur, vol, filterType, f0, f1) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    src.playbackRate.value = rand(0.8, 1.2);
    const flt = ctx.createBiquadFilter(); flt.type = filterType;
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(this.master);
    src.start(t, rand(0, 0.5)); src.stop(t + dur + 0.02);
  },
  coin() { this.tone('sine', 940, 940, 0.07, 0.16); this.tone('sine', 1420, 1420, 0.14, 0.16, 0.06); },
  whoosh() { this.noiseBurst(0.32, 0.22, 'bandpass', 500, 2600); },
  crash(vol) {
    this.noiseBurst(0.3, vol || 0.4, 'lowpass', 2600, 140);
    this.tone('sine', 130, 38, 0.32, 0.45);   // (exponentialRamp guards >0 below)
  },
  beep(go) { this.tone('square', go ? 880 : 440, go ? 880 : 440, go ? 0.42 : 0.16, 0.14); },
  click() { this.tone('square', 700, 500, 0.07, 0.1); },
  jingle(win) {
    if (!this.ctx || this.muted) return;
    if (win) { [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, 0.22, 0.16, i * 0.11)); }
    else { [392, 330, 262, 196].forEach((f, i) => this.tone('triangle', f, f, 0.26, 0.16, i * 0.14)); }
  },
};

/* ============================================================
   GAME STATE
   ============================================================ */
let gameState = 'menu';       // menu | countdown | playing | paused | gameover
let prevState = 'playing';
let position = 0;             // camera z
let speed = 0;
let playerX = 0;              // normalised: -1..1 is the road surface
let steerVis = 0;             // smoothed steering for visuals
let camDepthCur = BASE_CAM_DEPTH;
let skyOff = 0, hillOff = 0, farOff = 0;
let animTime = 0;
let elapsedPlay = 0;

let score = 0, best = 0;
let timeLeft = 60;
let comboMult = 1, comboTimer = 0;
let nitro = 100;
let invuln = 0, crashT = 0, shake = 0;
let stats = null;
let countdownT = 0, countdownLast = 4;
let lastLowBeep = 99;

function freshStats() { return { distanceKm: 0, overtakes: 0, nearMiss: 0, coins: 0, topKmh: 0 }; }
function loadBest() {
  try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (e) { return 0; }
}
function saveBest() { try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } }

function resetRaceVars() {
  score = 0; timeLeft = 60;
  comboMult = 1; comboTimer = 0;
  nitro = 100; invuln = 0; crashT = 0; shake = 0;
  elapsedPlay = 0; lastLowBeep = 99;
  stats = freshStats();
}

function startRace() {
  AudioSys.init();
  AudioSys.click();
  resetRaceVars();
  position = 0; speed = 0; playerX = 0; steerVis = 0;
  camDepthCur = BASE_CAM_DEPTH;
  resetTraffic();
  resetCoins();
  countdownT = 3.6; countdownLast = 4;
  gameState = 'countdown';
  showStateUI();
}
function toMenu() {
  gameState = 'menu';
  score = 0; comboTimer = 0; comboMult = 1; invuln = 0; crashT = 0; shake = 0;
  traffic.forEach(c => { c.counted = false; c.hitThisPass = false; c.tracking = false; c.minGap = Infinity; });
  el.menuBest.classList.toggle('hidden', best <= 0);
  el.menuBest.querySelector('strong').textContent = best.toLocaleString('en-US');
  showStateUI();
  AudioSys.update(0, false, false, false);
}
function endRace() {
  gameState = 'gameover';
  timeLeft = 0;
  const isNewBest = Math.floor(score) > best;
  if (isNewBest) { best = Math.floor(score); saveBest(); }
  el.finalScore.textContent = Math.floor(score).toLocaleString('en-US');
  el.newBestBadge.classList.toggle('hidden', !isNewBest);
  el.statDistance.textContent = stats.distanceKm.toFixed(2) + ' km';
  el.statOvertakes.textContent = stats.overtakes;
  el.statNearMiss.textContent = stats.nearMiss;
  el.statCoins.textContent = stats.coins;
  el.statTop.textContent = Math.round(stats.topKmh) + ' km/h';
  el.statBest.textContent = best.toLocaleString('en-US');
  el.bestValue.textContent = best.toLocaleString('en-US');
  AudioSys.jingle(isNewBest);
  AudioSys.update(0, false, false, false);
  showStateUI();
}
function togglePause(force) {
  if (gameState === 'paused' && force !== true) {
    gameState = prevState;
    clearInputs();
  } else if ((gameState === 'playing' || gameState === 'countdown') && force !== false) {
    prevState = gameState;
    gameState = 'paused';
    AudioSys.update(0, false, false, false);
  }
  showStateUI();
}

/* ---------------- DOM refs ---------------- */
function $(id) { return document.getElementById(id); }
const el = {
  hud: $('hud'), scoreValue: $('scoreValue'), bestValue: $('bestValue'),
  comboBadge: $('comboBadge'), timerChip: $('timerChip'), timerValue: $('timerValue'),
  timerBar: $('timerBar'), nitroChip: $('nitroChip'), nitroBar: $('nitroBar'),
  nitroPct: $('nitroPct'), distValue: $('distValue'), kmhValue: $('kmhValue'),
  gaugeProgress: $('gaugeProgress'), needle: $('needle'), gaugeTicks: $('gaugeTicks'),
  floaters: $('floaters'), countdown: $('countdown'),
  menu: $('menu'), menuBest: $('menuBest'), pauseMenu: $('pauseMenu'), gameOver: $('gameOver'),
  finalScore: $('finalScore'), newBestBadge: $('newBestBadge'),
  statDistance: $('statDistance'), statOvertakes: $('statOvertakes'),
  statNearMiss: $('statNearMiss'), statCoins: $('statCoins'),
  statTop: $('statTop'), statBest: $('statBest'),
  muteBtn: $('muteBtn'), pauseBtn: $('pauseBtn'),
  vignette: $('vignette'), damageFlash: $('damageFlash'),
  paintDots: $('paintDots'), paintName: $('paintName'),
};

function showStateUI() {
  const inRace = gameState === 'playing' || gameState === 'countdown' || gameState === 'paused';
  el.hud.classList.toggle('hidden', !inRace);
  el.menu.classList.toggle('hidden', gameState !== 'menu');
  el.pauseMenu.classList.toggle('hidden', gameState !== 'paused');
  el.gameOver.classList.toggle('hidden', gameState !== 'gameover');
  document.body.classList.toggle('hide-touch',
    gameState === 'menu' || gameState === 'gameover' || gameState === 'paused');
  el.pauseBtn.textContent = gameState === 'paused' ? '▶' : '⏸';
  if (!inRace) el.vignette.classList.remove('nitro');
}

let flashTimeout = null;
function flashDamage() {
  el.damageFlash.classList.add('hit');
  clearTimeout(flashTimeout);
  flashTimeout = setTimeout(() => el.damageFlash.classList.remove('hit'), 110);
}
function floatText(txt, cls) {
  while (el.floaters.children.length >= 4) el.floaters.firstChild.remove();
  const d = document.createElement('div');
  d.className = 'floater' + (cls ? ' ' + cls : '');
  d.textContent = txt;
  el.floaters.appendChild(d);
  setTimeout(() => d.remove(), 1180);
}

/* ---------------- input ---------------- */
const keys = { left: false, right: false, gas: false, brake: false, nitro: false };
const touchIn = { left: false, right: false, gas: false, brake: false, nitro: false };
const input = { steer: 0, gas: false, brake: false, nitro: false };
function clearInputs() {
  keys.left = keys.right = keys.gas = keys.brake = keys.nitro = false;
  touchIn.left = touchIn.right = touchIn.gas = touchIn.brake = touchIn.nitro = false;
  document.querySelectorAll('[data-hold]').forEach(b => b.classList.remove('active'));
}
function readInput() {
  input.steer = ((keys.left || touchIn.left) ? -1 : 0) + ((keys.right || touchIn.right) ? 1 : 0);
  input.gas = keys.gas || touchIn.gas;
  input.brake = keys.brake || touchIn.brake;
  input.nitro = keys.nitro || touchIn.nitro;
  return input;
}
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas',
  ArrowDown: 'brake', KeyS: 'brake',
  Space: 'nitro', ShiftLeft: 'nitro', ShiftRight: 'nitro',
};
window.addEventListener('keydown', (e) => {
  const k = KEYMAP[e.code];
  if (k) { keys[k] = true; e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyM') toggleMute();
  else if (e.code === 'KeyP' || e.code === 'Escape') { if (gameState === 'playing' || gameState === 'countdown' || gameState === 'paused') togglePause(); }
  else if (e.code === 'Enter') {
    if (gameState === 'menu') startRace();
    else if (gameState === 'gameover') startRace();
    else if (gameState === 'paused') togglePause();
  } else if (e.code === 'Space' && gameState === 'menu') startRace();
  else if (e.code === 'KeyR' && (gameState === 'gameover' || gameState === 'paused')) startRace();
  else if (e.code === 'KeyC' && gameState === 'menu') setPaint((paintIdx + 1) % PAINTS.length);
});
window.addEventListener('keyup', (e) => {
  const k = KEYMAP[e.code];
  if (k) { keys[k] = false; e.preventDefault(); }
});
window.addEventListener('blur', () => {
  clearInputs();
  if (gameState === 'playing') togglePause(true);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (gameState === 'playing' || gameState === 'countdown')) togglePause(true);
});

function toggleMute() {
  AudioSys.init();
  AudioSys.setMuted(!AudioSys.muted);
  el.muteBtn.textContent = AudioSys.muted ? '🔇' : '🔊';
}

/* ============================================================
   PARTICLES (screen space — dust, sparks, nitro flames)
   ============================================================ */
let particles = [];
let playerScreenX = 0, playerScreenY = 0, playerCarW = 200;
function spawnParticle(p) {
  if (particles.length > 260) particles.shift();
  particles.push(p);
}
function burst(x, y, n, colors, speedMin, speedMax, life, size, grav) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(speedMin, speedMax);
    particles.length < 260 && spawnParticle({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      life: 0, maxLife: rand(life * 0.5, life), size: rand(size * 0.5, size),
      color: choice(colors), grav: grav || 0, drag: 0.92,
    });
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
    p.vy += (p.grav || 0) * dt;
    p.vx *= Math.pow(p.drag, dt * 60); p.vy *= Math.pow(p.drag, dt * 60);
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}
function drawParticles() {
  for (const p of particles) {
    const t = 1 - p.life / p.maxLife;
    ctx.globalAlpha = clamp(t * 1.4, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * t), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ============================================================
   PROJECTION
   ============================================================ */
function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = p.world.x - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = camDepthCur / p.camera.z;
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}
function findSegment(z) {
  return segments[Math.floor(z / SEG_LEN) % segments.length];
}
function playerAbsZPos() {
  return increase(position, CAM_H * camDepthCur, trackLength);
}
function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

/* draw a sprite anchored bottom-centre at (cx, bottomY), clipped at clipY, fog-blended */
function drawWorldSprite(spr, cx, bottomY, destW, clipY, fog) {
  if (destW < 2) return;
  const destH = destW * spr.img.height / spr.img.width;
  const topY = bottomY - destH;
  if (cx + destW / 2 < -40 || cx - destW / 2 > W + 40) return;
  let srcH = spr.img.height, drawH = destH;
  if (bottomY > clipY) {
    drawH = clipY - topY;
    if (drawH <= 0) return;
    srcH = spr.img.height * drawH / destH;
  }
  const x = cx - destW / 2;
  ctx.drawImage(spr.img, 0, 0, spr.img.width, srcH, x, topY, destW, drawH);
  if (fog > 0.03) {
    ctx.globalAlpha = fog;
    ctx.drawImage(spr.fog, 0, 0, spr.img.width, srcH, x, topY, destW, drawH);
    ctx.globalAlpha = 1;
  }
}
function drawCoin(cx, bottomY, scale, phase) {
  const d = scale * 380 * W / 2;
  if (d < 3) return;
  const r = d / 2;
  const cy = bottomY - r - Math.abs(Math.sin(animTime * 3 + phase)) * r * 0.35;
  const spin = 0.16 + 0.84 * Math.abs(Math.cos(animTime * 3.4 + phase));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(spin, 1);
  ctx.fillStyle = 'rgba(255,200,70,0.25)';
  ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, '#ffe58a'); grad.addColorStop(0.5, '#ffc93c'); grad.addColorStop(1, '#e89b0c');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a86e06'; ctx.lineWidth = Math.max(1, r * 0.13);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  // lightning bolt emblem
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(r * 0.16, -r * 0.52);
  ctx.lineTo(-r * 0.28, r * 0.1);
  ctx.lineTo(r * 0.02, r * 0.1);
  ctx.lineTo(-r * 0.16, r * 0.52);
  ctx.lineTo(r * 0.3, -r * 0.08);
  ctx.lineTo(-r * 0.01, -r * 0.08);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* ============================================================
   BACKGROUND (sky, sun, clouds, ridges, birds)
   ============================================================ */
let sunSprite = null, ridgeFar = null, ridgeNear = null, cloudImgs = [];
let clouds = [], birds = [], stars = [];
function buildSkyAssets() {
  sunSprite = makeSunSprite();
  ridgeFar = makeRidgeTile(210, '#8a5570', '#633d5e', 1234567);
  ridgeNear = makeRidgeTile(170, '#53305e', '#37203f', 987654);
  cloudImgs = [makeCloud(), makeCloud(), makeCloud()];
  clouds = [];
  for (let i = 0; i < 6; i++) {
    clouds.push({ img: cloudImgs[i % 3], x: Math.random(), y: rand(0.04, 0.3), s: rand(0.7, 1.6), v: rand(0.004, 0.012) });
  }
  birds = [];
  for (let i = 0; i < 5; i++) birds.push({ seed: Math.random(), y: rand(0.12, 0.3), sp: rand(0.012, 0.025), s: rand(0.7, 1.3), ph: rand(0, 6.28) });
  stars = [];
  for (let i = 0; i < 46; i++) stars.push({ x: Math.random(), y: Math.random() * 0.3, r: rand(0.7, 1.8), ph: rand(0, 6.28) });
}
function drawTiled(img, offNorm, bottomY) {
  const tileW = Math.max(1024, W * 0.65);
  const tileH = tileW * img.height / img.width;
  let x = -((offNorm * tileW) % tileW);
  for (; x < W; x += tileW) ctx.drawImage(img, x, bottomY - tileH, tileW, tileH);
}
function drawBackground() {
  ctx.fillStyle = skyGrad || '#e06644';
  ctx.fillRect(0, 0, W, H);
  // early stars fading near the horizon glow
  for (const st of stars) {
    const a = 0.25 + 0.35 * Math.abs(Math.sin(animTime * 0.8 + st.ph));
    ctx.globalAlpha = a * (1 - st.y * 2.4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sun (drifts very slightly with heading)
  const sunSize = clamp(Math.min(W, H) * 0.62, 220, 620);
  const sunX = W * 0.68 - skyOff * W * 0.05;
  const sunY = H * 0.30;
  ctx.drawImage(sunSprite, sunX - sunSize / 2, sunY - sunSize / 2, sunSize, sunSize);
  // clouds
  for (const cl of clouds) {
    const x = (((cl.x + animTime * cl.v) % 1.25) - 0.15) * W - skyOff * 60;
    const cw = 300 * cl.s * (W / 1400 + 0.35);
    ctx.globalAlpha = 0.85;
    ctx.drawImage(cl.img, x, cl.y * H, cw, cw * 0.4);
  }
  ctx.globalAlpha = 1;
  // birds
  ctx.strokeStyle = 'rgba(35,18,40,0.75)';
  ctx.lineCap = 'round';
  for (const b of birds) {
    const bx = (((b.seed + animTime * b.sp) % 1.3) - 0.15) * W;
    const by = b.y * H + Math.sin(animTime * 0.7 + b.ph) * 8;
    const flap = Math.sin(animTime * 7 + b.ph) * 5 * b.s;
    const s = 9 * b.s;
    ctx.lineWidth = 2 * b.s;
    ctx.beginPath();
    ctx.moveTo(bx - s, by + flap);
    ctx.quadraticCurveTo(bx - s * 0.4, by - s * 0.5, bx, by);
    ctx.quadraticCurveTo(bx + s * 0.4, by - s * 0.5, bx + s, by + flap);
    ctx.stroke();
  }
  // layered ridges, parallaxed by road curvature
  drawTiled(ridgeFar, farOff, H * 0.56);
  drawTiled(ridgeNear, hillOff, H * 0.585);
}

/* ============================================================
   ROAD RENDER
   ============================================================ */
function renderSegment(seg) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const cols = Math.floor(seg.index / RUMBLE) % 2 === 0 ? ROAD_COLORS.light : ROAD_COLORS.dark;
  const fog = seg.fog;
  // ground band
  ctx.fillStyle = mixFog(cols.ground, fog);
  ctx.fillRect(0, p2.y, W, p1.y - p2.y + 1);
  const r1 = Math.max(2, p1.w / 6), r2 = Math.max(2, p2.w / 6);
  // rumble strips
  const rc = mixFog(cols.rumble, fog);
  polygon(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rc);
  polygon(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rc);
  // asphalt
  polygon(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, mixFog(cols.road, fog));
  // lane dashes (only on light bands -> dashed effect)
  if (cols === ROAD_COLORS.light) {
    const lw1 = Math.max(1, p1.w / 26), lw2 = Math.max(1, p2.w / 26);
    const lc = mixFog(cols.lane, fog);
    [-1 / 3, 1 / 3].forEach(f => {
      const lx1 = p1.x + p1.w * f, lx2 = p2.x + p2.w * f;
      polygon(lx1 - lw1, p1.y, lx1 + lw1, p1.y, lx2 + lw2, p2.y, lx2 - lw2, p2.y, lc);
    });
  }
}

function renderWorld() {
  const baseSegment = findSegment(position);
  const basePercent = percentRemaining(position, SEG_LEN);
  const playerZ = CAM_H * camDepthCur;
  const pSeg = findSegment(increase(position, playerZ, trackLength));
  const pPercent = percentRemaining(increase(position, playerZ, trackLength), SEG_LEN);
  const playerY = lerp(pSeg.p1.world.y, pSeg.p2.world.y, pPercent);

  let maxY = H;
  let x = 0, dx = -(baseSegment.curve * basePercent);
  // pass 1: project near -> far
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2.1) * 0.98;
    seg.clip = maxY;
    const camZshift = seg.looped ? trackLength : 0;
    project(seg.p1, playerX * ROAD_W - x, playerY + CAM_H, position - camZshift);
    project(seg.p2, playerX * ROAD_W - x - dx, playerY + CAM_H, position - camZshift);
    x += dx; dx += seg.curve;
    seg.hidden = (seg.p1.camera.z <= camDepthCur) ||
      (seg.p2.screen.y >= seg.p1.screen.y) ||
      (seg.p2.screen.y >= maxY);
    if (!seg.hidden) maxY = seg.p1.screen.y;
  }
  // refill per-frame car buckets
  for (const seg of segments) seg.cars.length = 0;
  for (const car of traffic) {
    if (car.gone) continue;
    findSegment(car.z).cars.push(car);
  }
  // pass 2: paint far -> near
  for (let n = DRAW_DIST - 1; n >= 0; n--) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    if (seg.hidden) continue;
    renderSegment(seg);
    const p1 = seg.p1.screen, p2 = seg.p2.screen;
    // roadside sprites (anchored at segment start)
    for (const s of seg.sprites) {
      const scale = p1.scale;
      const destX = p1.x + scale * s.offset * ROAD_W * W / 2;
      drawWorldSprite(s.spr, destX, p1.y, scale * s.spr.worldW * W / 2, seg.clip, seg.fog);
    }
    // coins
    for (const coin of seg.coins) {
      if (coin.taken) continue;
      const pct = percentRemaining(coin.z, SEG_LEN);
      const scale = lerp(p1.scale, p2.scale, pct);
      const cx = lerp(p1.x, p2.x, pct) + scale * coin.offset * ROAD_W * W / 2;
      const cy = lerp(p1.y, p2.y, pct);
      if (cy - scale * 380 * W / 2 < seg.clip) drawCoin(cx, cy, scale, coin.phase);
    }
    // traffic
    for (const car of seg.cars) {
      const pct = percentRemaining(car.z, SEG_LEN);
      const scale = lerp(p1.scale, p2.scale, pct);
      const cx = lerp(p1.x, p2.x, pct) + scale * car.offset * ROAD_W * W / 2;
      const cy = lerp(p1.y, p2.y, pct);
      drawWorldSprite(car.spr, cx, cy, scale * car.spr.worldW * W / 2, seg.clip, seg.fog);
    }
  }
}

/* ============================================================
   PLAYER CAR (drawn live every frame for tilt/flames/lights)
   ============================================================ */
function drawPlayerCar() {
  const paint = PAINTS[paintIdx];
  const speedPct = clamp(speed / MAX_SPEED, 0, 1.5);
  const isTouch = document.body.classList.contains('touch');
  const carW = clamp(Math.min(W * 0.44, H * 0.58), 150, 470);
  const bottomMargin = isTouch ? Math.min(152, H * 0.22) : 14;
  const playingNow = gameState === 'playing' || gameState === 'countdown';
  const offroad = Math.abs(playerX) > 1;

  let bounce = Math.sin(playerAbsZPos() * 0.012) * speedPct * 2.4;
  if (offroad && speed > 100) bounce += rand(-2.4, 2.4) * speedPct;
  if (gameState === 'countdown' && input.gas) bounce += Math.sin(animTime * 42) * 1.6;
  if (gameState === 'menu' || gameState === 'gameover') bounce += Math.sin(animTime * 9) * 0.8;

  const sx = W / 2 + clamp(playerX, -1.4, 1.4) * W * 0.045 + steerVis * 10;
  const sy = H - bottomMargin + bounce;
  playerScreenX = sx; playerScreenY = sy; playerCarW = carW;

  let tilt = steerVis * 0.05;
  if (crashT > 0) tilt += Math.sin(animTime * 34) * 0.07 * crashT;
  const braking = playingNow && input.brake && speed > 60;
  const boosting = playingNow && input.nitro && input.gas && nitro > 0 && speed > 200;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(tilt);
  if (invuln > 0 && gameState === 'playing') ctx.globalAlpha = 0.82 + 0.18 * Math.sin(animTime * 28);
  const s = carW / 300;
  ctx.scale(s, s);

  // underglow while boosting
  if (boosting) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,120,40,0.35)';
    ctx.beginPath(); ctx.ellipse(0, -4, 152, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // ground shadow
  ctx.fillStyle = 'rgba(25,6,4,0.42)';
  ctx.beginPath(); ctx.ellipse(0, -3, 148, 16, 0, 0, Math.PI * 2); ctx.fill();

  // wheels
  ctx.fillStyle = '#121217';
  rr(ctx, -140, -66, 38, 62, 11); ctx.fill();
  rr(ctx, 102, -66, 38, 62, 11); ctx.fill();
  ctx.fillStyle = '#9aa0a8';
  ctx.beginPath(); ctx.arc(-121, -32, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(121, -32, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24262c';
  ctx.beginPath(); ctx.arc(-121, -32, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(121, -32, 5.5, 0, Math.PI * 2); ctx.fill();

  // main body
  const bodyGrad = ctx.createLinearGradient(0, -106, 0, -16);
  bodyGrad.addColorStop(0, paint.light);
  bodyGrad.addColorStop(0.45, paint.base);
  bodyGrad.addColorStop(1, paint.dark);
  ctx.fillStyle = bodyGrad;
  rr(ctx, -141, -104, 282, 88, 30); ctx.fill();

  // haunches
  ctx.save();
  ctx.globalAlpha = 0.35 * (invuln > 0 && gameState === 'playing' ? ctx.globalAlpha : 1);
  ctx.fillStyle = paint.light;
  ctx.beginPath(); ctx.ellipse(-108, -60, 54, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(108, -60, 54, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // rear panel
  ctx.fillStyle = paint.panel;
  rr(ctx, -117, -93, 234, 58, 18); ctx.fill();

  // tail light bar (brightens under braking)
  ctx.save();
  if (braking) { ctx.shadowColor = 'rgba(255,30,45,0.95)'; ctx.shadowBlur = 26; }
  else { ctx.shadowColor = 'rgba(255,40,60,0.55)'; ctx.shadowBlur = 10; }
  const tl = ctx.createLinearGradient(0, -85, 0, -67);
  tl.addColorStop(0, braking ? '#ff8a7a' : '#ff6b5e');
  tl.addColorStop(1, braking ? '#f90429' : '#d90429');
  ctx.fillStyle = tl;
  rr(ctx, -112, -84, 224, 17, 8); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(120,0,10,0.35)';
  for (let lx = -94; lx <= 94; lx += 18) ctx.fillRect(lx, -83, 3, 15);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  rr(ctx, -106, -82, 212, 5, 2); ctx.fill();

  // side markers
  ctx.fillStyle = '#ff9f1c';
  rr(ctx, -138, -72, 10, 16, 3); ctx.fill();
  rr(ctx, 128, -72, 10, 16, 3); ctx.fill();

  // plate
  ctx.fillStyle = '#f4f1e8';
  rr(ctx, -28, -59, 56, 27, 5); ctx.fill();
  ctx.fillStyle = '#22262b';
  ctx.font = '800 14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('OVRDRV', 0, -45);

  // diffuser + fins
  ctx.fillStyle = '#17181d';
  rr(ctx, -122, -33, 244, 21, 9); ctx.fill();
  ctx.strokeStyle = '#2e313a'; ctx.lineWidth = 2.5;
  for (let fx = -104; fx <= 104; fx += 16) {
    ctx.beginPath(); ctx.moveTo(fx, -30); ctx.lineTo(fx, -15); ctx.stroke();
  }
  // exhausts
  [-104, 80].forEach(ex => {
    ctx.fillStyle = '#c8ccd2'; rr(ctx, ex, -27, 26, 12, 6); ctx.fill();
    ctx.fillStyle = '#26262b'; rr(ctx, ex + 4, -24, 18, 6, 3); ctx.fill();
  });

  // cabin / rear glass
  const glass = ctx.createLinearGradient(0, -150, 0, -96);
  glass.addColorStop(0, '#3d4d66'); glass.addColorStop(1, '#131a26');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-94, -98); ctx.lineTo(-77, -139);
  ctx.quadraticCurveTo(-73, -150, -59, -150);
  ctx.lineTo(59, -150);
  ctx.quadraticCurveTo(73, -150, 77, -139);
  ctx.lineTo(94, -98);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.moveTo(-68, -147); ctx.lineTo(-28, -147); ctx.lineTo(-56, -100); ctx.lineTo(-84, -100);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath();
  ctx.moveTo(26, -147); ctx.lineTo(52, -147); ctx.lineTo(34, -100); ctx.lineTo(14, -100);
  ctx.closePath(); ctx.fill();

  // roof
  const roofGrad = ctx.createLinearGradient(0, -158, 0, -138);
  roofGrad.addColorStop(0, paint.light); roofGrad.addColorStop(1, paint.base);
  ctx.fillStyle = roofGrad;
  rr(ctx, -79, -158, 158, 19, 9); ctx.fill();

  // deck highlight
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.ellipse(-52, -101, 72, 9, -0.06, 0, Math.PI * 2); ctx.fill();

  // mirrors
  ctx.fillStyle = paint.dark;
  rr(ctx, -114, -128, 23, 13, 5); ctx.fill();
  rr(ctx, 91, -128, 23, 13, 5); ctx.fill();
  ctx.fillStyle = 'rgba(220,235,255,0.55)';
  rr(ctx, -110, -125, 15, 7, 3); ctx.fill();
  rr(ctx, 95, -125, 15, 7, 3); ctx.fill();

  // spoiler
  ctx.fillStyle = '#1d1f26';
  ctx.fillRect(-94, -134, 10, 22); ctx.fillRect(84, -134, 10, 22);
  rr(ctx, -137, -139, 274, 15, 7); ctx.fill();
  ctx.fillStyle = paint.base;
  rr(ctx, -137, -139, 274, 6, 3); ctx.fill();
  ctx.fillStyle = '#101116';
  rr(ctx, -141, -145, 10, 27, 4); ctx.fill();
  rr(ctx, 131, -145, 10, 27, 4); ctx.fill();

  // nitro flames from exhausts (pointing back at the viewer)
  if (boosting) {
    [-92, 92].forEach(ex => {
      const len = 34 + Math.random() * 26;
      const sway = rand(-3, 3);
      ctx.fillStyle = 'rgba(255,106,0,0.9)';
      ctx.beginPath();
      ctx.moveTo(ex - 12, -16);
      ctx.quadraticCurveTo(ex - 9, -14 + len * 0.55, ex + sway, -13 + len);
      ctx.quadraticCurveTo(ex + 9, -14 + len * 0.55, ex + 12, -16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,210,60,0.95)';
      ctx.beginPath();
      ctx.moveTo(ex - 7, -15);
      ctx.quadraticCurveTo(ex - 4 + sway * 0.4, -13 + len * 0.4, ex + sway * 0.6, -13 + len * 0.65);
      ctx.quadraticCurveTo(ex + 5, -13 + len * 0.4, ex + 7, -15);
      ctx.closePath(); ctx.fill();
    });
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

/* ---------------- speed lines while boosting ---------------- */
function drawSpeedLines() {
  const boosting = isBoosting();
  if (!boosting || gameState !== 'playing') return;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  const cx = W / 2, cy = H * 0.55;
  for (let i = 0; i < 8; i++) {
    const a = rand(0, Math.PI * 2);
    const r0 = rand(Math.min(W, H) * 0.35, Math.max(W, H) * 0.62);
    const len = rand(40, 130);
    ctx.globalAlpha = rand(0.1, 0.4);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.7);
    ctx.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 0.7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function isBoosting() {
  return gameState === 'playing' && input.nitro && input.gas && nitro > 0 && speed > 200;
}

/* ============================================================
   SIMULATION
   ============================================================ */
function awardPass(car, gap) {
  stats.overtakes++;
  if (gap < 0.32) {
    // squeezed past within a whisker
    const pts = 150 * comboMult;
    score += pts;
    timeLeft = Math.min(120, timeLeft + 2.5);
    nitro = clamp(nitro + 35, 0, 100);
    stats.nearMiss++;
    comboTimer = 4;
    const used = comboMult;
    comboMult = Math.min(5, comboMult + 1);
    floatText('NEAR MISS +' + pts + (used > 1 ? '  ×' + used : ''), 'near-miss');
    AudioSys.whoosh();
    burst(playerScreenX + (car.offset > playerX ? playerCarW * 0.4 : -playerCarW * 0.4),
      playerScreenY - 30, 10, ['#ff9de2', '#ffd166', '#ffffff'], 120, 340, 0.5, 4, 300);
  } else if (gap < 0.62) {
    // close (same-lane style) overtake earns time; distant passes don't,
    // so cruising in an empty lane can't beat the clock by itself
    score += 100;
    timeLeft = Math.min(120, timeLeft + 1);
    floatText('+100', 'time');
  } else {
    score += 40;
  }
}
function crashIntoCar(car) {
  invuln = 1.2; crashT = 0.65; shake = 16;
  speed = Math.min(speed * 0.35, car.speed * 0.6 + 400);
  const dir = playerX < car.offset ? -1 : 1;
  playerX = clamp(playerX + dir * 0.38, -2.4, 2.4);
  comboMult = 1; comboTimer = 0;
  car.hitThisPass = true;
  flashDamage();
  floatText('CRASH!', 'crash');
  AudioSys.crash(0.45);
  burst(playerScreenX, playerScreenY - playerCarW * 0.2, 26,
    ['#ffb020', '#ff5e3a', '#ffffff', '#8a8f98'], 140, 520, 0.7, 5, 520);
}
function scrapeSprite(spr) {
  invuln = 0.8; crashT = 0.4; shake = 10;
  speed *= 0.45;
  playerX = clamp(playerX - Math.sign(playerX) * 0.3, -2.4, 2.4);
  flashDamage();
  AudioSys.crash(0.25);
  burst(playerScreenX + (playerX > 0 ? playerCarW * 0.42 : -playerCarW * 0.42),
    playerScreenY - 24, 16, ['#ffb020', '#ff5e3a', '#c9cdd4'], 120, 420, 0.6, 4.5, 520);
}

function updateTraffic(dt, playerAbsZ, gameplay) {
  for (const car of traffic) {
    car.z = increase(car.z, dt * car.speed, trackLength);
    const rel = wrapDelta(car.z - playerAbsZ);
    if (rel < -9000) { respawnCar(car, playerAbsZ); continue; }
    if (!gameplay || car.counted) continue;
    if (rel > 0 && rel < 2600) { car.tracking = true; if (car.minGap === Infinity) car.minGap = 9; }
    if (car.tracking && rel > -1400 && rel < 1400) {
      const gap = Math.abs(playerX - car.offset) - (car.spr.halfW + PLAYER_HALF);
      if (gap < car.minGap) car.minGap = gap;
      if (gap < 0 && Math.abs(rel) < 560 && invuln <= 0 && !car.hitThisPass) {
        crashIntoCar(car);
      }
    }
    if (car.tracking && rel < -750 && !car.counted) {
      car.counted = true; car.tracking = false;
      if (!car.hitThisPass) awardPass(car, car.minGap);
    }
  }
}
let lastCoinFloatAt = -9;
function updateCoins(dt, playerAbsZ, gameplay) {
  for (const coin of coins) {
    const rel = wrapDelta(coin.z - playerAbsZ);
    if (rel < -9000) { recycleCoin(coin); continue; }
    if (!gameplay || coin.taken) continue;
    if (Math.abs(rel) < 480 && Math.abs(playerX - coin.offset) < 0.44) {
      coin.taken = true;
      stats.coins++;
      score += 30;
      nitro = clamp(nitro + 5, 0, 100);
      if (animTime - lastCoinFloatAt > 0.45) {
        lastCoinFloatAt = animTime;
        floatText('+30', '');
      }
      AudioSys.coin();
      burst(playerScreenX + clamp((coin.offset - playerX), -1, 1) * playerCarW * 0.35,
        playerScreenY - playerCarW * 0.35, 12, ['#ffd166', '#ffe58a', '#ffffff'], 60, 260, 0.55, 4, 200);
    }
  }
}

function stepPlayer(dt, inp, gameplay) {
  const playerZ = CAM_H * camDepthCur;
  const playerAbsZ = increase(position, playerZ, trackLength);
  const pSeg = findSegment(playerAbsZ);
  const speedPct = clamp(speed / MAX_SPEED, 0, 1.6);

  // camera FOV zoom while boosting
  const boosting = gameplay && inp.nitro && inp.gas && nitro > 0 && speed > 100;
  const targetDepth = boosting ? BASE_CAM_DEPTH * 0.8 : BASE_CAM_DEPTH;
  camDepthCur = lerp(camDepthCur, targetDepth, clamp(dt * 3.2, 0, 1));

  // smooth steering visual
  steerVis = lerp(steerVis, inp.steer, clamp(dt * 9, 0, 1));

  // longitudinal physics
  if (boosting) nitro = clamp(nitro - 30 * dt, 0, 100);
  const effMax = boosting ? MAX_SPEED * 1.45 : MAX_SPEED;
  if (inp.gas) speed += ACCEL * dt * (boosting ? 1.5 : 1);
  else speed += NATURAL_DECEL * dt;
  if (inp.brake) speed += BRAKE_DECEL * dt;
  if (speed > effMax) speed = Math.max(effMax, speed - MAX_SPEED * 0.45 * dt);
  speed = clamp(speed, 0, MAX_SPEED * 1.5);

  // off-road
  const offroad = Math.abs(playerX) > 1;
  if (offroad) {
    if (speed > OFFROAD_LIMIT) speed = Math.max(OFFROAD_LIMIT, speed + OFFROAD_DECEL * dt);
    if (speed > 500 && Math.random() < 0.6) {
      const side = Math.random() < 0.5 ? -1 : 1;
      spawnParticle({
        x: playerScreenX + side * playerCarW * rand(0.28, 0.44),
        y: playerScreenY - rand(0, 8),
        vx: -side * rand(30, 140) + rand(-30, 30), vy: -rand(40, 190),
        life: 0, maxLife: rand(0.35, 0.8), size: rand(4, 10),
        color: choice(['#d99a5b', '#c4824a', '#e8b07a']), grav: 320, drag: 0.96,
      });
    }
  }

  // steering + centrifugal push
  const dx = dt * 2.15 * speedPct;
  playerX += inp.steer * dx;
  playerX -= dx * speedPct * pSeg.curve * CENTRIFUGAL;
  playerX = clamp(playerX, -2.4, 2.4);

  // background parallax
  skyOff = (skyOff + pSeg.curve * speedPct * dt * 0.012 + 1) % 1;
  farOff = (farOff + pSeg.curve * speedPct * dt * 0.008 + 1) % 1;
  hillOff = (hillOff + pSeg.curve * speedPct * dt * 0.02 + 1) % 1;

  // advance along track
  position = increase(position, dt * speed, trackLength);

  // timers
  if (invuln > 0) invuln -= dt;
  if (crashT > 0) crashT = Math.max(0, crashT - dt * 1.4);
  shake = Math.max(0, shake - dt * 34);
  if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) comboMult = 1; }

  // world entities
  updateTraffic(dt, playerAbsZ, gameplay);
  updateCoins(dt, playerAbsZ, gameplay);

  if (gameplay) {
    elapsedPlay += dt;
    const kmh = speed / MAX_SPEED * 260;
    stats.distanceKm += (kmh / 3600) * dt;
    if (kmh > stats.topKmh) stats.topKmh = kmh;
    score += dt * speedPct * 12;

    // roadside sprite collision (only the segment we are in)
    if (invuln <= 0 && speed > MAX_SPEED * 0.12) {
      for (const s of pSeg.sprites) {
        if (!s.spr.collidable) continue;
        if (Math.abs(playerX - s.offset) < PLAYER_HALF + s.spr.halfW - 0.06) {
          scrapeSprite(s.spr);
          break;
        }
      }
    }
  }

  // exhaust flame particles while boosting
  if (boosting && Math.random() < 0.85) {
    const side = Math.random() < 0.5 ? -1 : 1;
    spawnParticle({
      x: playerScreenX + side * playerCarW * 0.305,
      y: playerScreenY - playerCarW * 0.055,
      vx: side * rand(10, 60), vy: rand(180, 340),
      life: 0, maxLife: rand(0.12, 0.26), size: rand(5, 11),
      color: choice(['#ff7a1a', '#ffa62b', '#ffd23c']), grav: 0, drag: 0.9,
    });
  }

  AudioSys.update(speedPct, boosting, gameplay || gameState === 'countdown',
    gameState === 'countdown' && inp.gas);
}

/* demo driving behind the menu / game-over screens */
function demoInput() {
  const playerAbsZ = playerAbsZPos();
  const pSeg = findSegment(playerAbsZ);
  const speedPct = clamp(speed / MAX_SPEED, 0, 1.5);
  let steer = clamp(pSeg.curve * 0.3 * speedPct - playerX * 0.85, -1, 1);
  // avoid traffic ahead
  let nearest = null, nearestRel = 1e9;
  for (const car of traffic) {
    const rel = wrapDelta(car.z - playerAbsZ);
    if (rel > 300 && rel < 4200 && rel < nearestRel) { nearest = car; nearestRel = rel; }
  }
  if (nearest && Math.abs(nearest.offset - playerX) < 0.9) {
    const desired = nearest.offset + (playerX < nearest.offset ? -0.95 : 0.95);
    steer = clamp((desired - playerX) * 1.6, -1, 1);
  }
  const out = { steer, gas: speed < MAX_SPEED * 0.52, brake: false, nitro: false };
  return out;
}

function updatePlaying(dt) {
  const inp = readInput();
  timeLeft -= dt;
  if (timeLeft <= 0) { endRace(); return; }
  if (timeLeft < 5.5) {
    const s = Math.ceil(timeLeft);
    if (s !== lastLowBeep && s >= 1) { lastLowBeep = s; AudioSys.beep(false); }
  }
  stepPlayer(dt, inp, true);
}
function updateCountdown(dt) {
  const inp = readInput();
  countdownT -= dt;
  const n = Math.ceil(countdownT);
  if (n !== countdownLast && n >= 1 && n <= 3) {
    countdownLast = n;
    showCountdown(String(n), false);
    AudioSys.beep(false);
  }
  // traffic rolls away, player holds position and revs
  const playerAbsZ = playerAbsZPos();
  for (const car of traffic) car.z = increase(car.z, dt * car.speed, trackLength);
  playerX = lerp(playerX, 0, dt * 4);
  steerVis = lerp(steerVis, inp.steer * 0.6, clamp(dt * 8, 0, 1));
  AudioSys.update(0, false, true, inp.gas);
  if (countdownT <= 0) {
    gameState = 'playing';
    showCountdown('GO!', true);
    AudioSys.beep(true);
    showStateUI();
  }
}
function showCountdown(txt, go) {
  const cEl = el.countdown;
  cEl.textContent = txt;
  cEl.classList.remove('hidden', 'go', 'pop');
  void cEl.offsetWidth;
  cEl.classList.add('pop');
  if (go) {
    cEl.classList.add('go');
    setTimeout(() => cEl.classList.add('hidden'), 950);
  }
}

function update(dt) {
  animTime += dt;
  updateParticles(dt);
  if (gameState === 'playing') updatePlaying(dt);
  else if (gameState === 'countdown') updateCountdown(dt);
  else if (gameState === 'menu' || gameState === 'gameover') stepPlayer(dt, demoInput(), false);
}

/* ============================================================
   HUD
   ============================================================ */
let lastComboShown = 1, lastBoostUi = false;
function updateHUD() {
  el.scoreValue.textContent = Math.floor(score).toLocaleString('en-US');
  el.bestValue.textContent = best.toLocaleString('en-US');
  el.timerValue.textContent = Math.max(0, timeLeft).toFixed(1);
  el.timerBar.style.width = clamp(timeLeft / 60 * 100, 0, 100) + '%';
  el.timerChip.classList.toggle('danger', gameState === 'playing' && timeLeft <= 10);
  el.nitroBar.style.width = nitro + '%';
  el.nitroPct.textContent = Math.ceil(nitro) + '%';
  el.nitroChip.classList.toggle('boosting', isBoosting());
  el.nitroChip.classList.toggle('empty', nitro <= 0.5);
  const boostNow = isBoosting() && gameState === 'playing';
  if (boostNow !== lastBoostUi) {
    lastBoostUi = boostNow;
    el.vignette.classList.toggle('nitro', boostNow);
  }
  // combo badge
  if (comboMult > 1 && comboTimer > 0) {
    el.comboBadge.classList.remove('hidden');
    const label = 'COMBO ×' + comboMult;
    if (el.comboBadge.textContent !== label) {
      el.comboBadge.textContent = label;
      if (comboMult !== lastComboShown) {
        el.comboBadge.style.animation = 'none';
        void el.comboBadge.offsetWidth;
        el.comboBadge.style.animation = '';
      }
      lastComboShown = comboMult;
    }
  } else {
    el.comboBadge.classList.add('hidden');
    lastComboShown = 1;
  }
  // speedo
  const kmh = Math.round(speed / MAX_SPEED * 260);
  el.kmhValue.textContent = kmh;
  const pct = clamp(kmh / 340, 0, 1);
  el.gaugeProgress.setAttribute('stroke-dasharray', (pct * 75).toFixed(1) + ' 100');
  el.gaugeProgress.style.stroke = pct > 0.82 ? '#ff5e7a' : pct > 0.6 ? '#ff8a3d' : '#ffd166';
  const deg = -120 + pct * 240;
  el.needle.setAttribute('transform', 'rotate(' + deg.toFixed(1) + ' 100 100)');
  if (stats) el.distValue.textContent = stats.distanceKm.toFixed(2) + ' km';
}

/* ============================================================
   RENDER
   ============================================================ */
function render() {
  ctx.save();
  if (shake > 0.2 && gameState !== 'paused') {
    ctx.translate(rand(-shake, shake) * 0.6, rand(-shake, shake) * 0.45);
  }
  drawBackground();
  renderWorld();
  drawPlayerCar();
  drawParticles();
  drawSpeedLines();
  ctx.restore();
  if (!el.hud.classList.contains('hidden')) updateHUD();
}

/* ============================================================
   UI WIRING
   ============================================================ */
function buildGauge() {
  const NS = 'http://www.w3.org/2000/svg';
  for (let kmh = 0; kmh <= 320; kmh += 40) {
    const deg = (-120 + (kmh / 340) * 240) * Math.PI / 180;
    const x1 = 100 + Math.sin(deg) * 68, y1 = 100 - Math.cos(deg) * 68;
    const x2 = 100 + Math.sin(deg) * 60, y2 = 100 - Math.cos(deg) * 60;
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', x1.toFixed(1)); line.setAttribute('y1', y1.toFixed(1));
    line.setAttribute('x2', x2.toFixed(1)); line.setAttribute('y2', y2.toFixed(1));
    el.gaugeTicks.appendChild(line);
    if (kmh % 80 === 0) {
      const tx = 100 + Math.sin(deg) * 46, ty = 100 - Math.cos(deg) * 46;
      const txt = document.createElementNS(NS, 'text');
      txt.setAttribute('x', tx.toFixed(1)); txt.setAttribute('y', ty.toFixed(1));
      txt.textContent = String(kmh);
      el.gaugeTicks.appendChild(txt);
    }
  }
}
function setPaint(i) {
  paintIdx = i;
  el.paintName.textContent = PAINTS[i].name;
  el.paintDots.querySelectorAll('.paint-dot').forEach((d, j) => {
    d.classList.toggle('selected', j === i);
  });
}
function buildPaintDots() {
  PAINTS.forEach((p, i) => {
    const d = document.createElement('button');
    d.className = 'paint-dot';
    d.style.background = 'linear-gradient(145deg,' + p.light + ',' + p.base + ' 55%,' + p.dark + ')';
    d.title = p.name;
    d.addEventListener('click', () => { AudioSys.init(); AudioSys.click(); setPaint(i); });
    el.paintDots.appendChild(d);
  });
  setPaint(0);
}
function bindTouchControls() {
  document.querySelectorAll('[data-hold]').forEach(btn => {
    const key = btn.dataset.hold;
    const on = (e) => { e.preventDefault(); touchIn[key] = true; btn.classList.add('active'); };
    const off = (e) => { e.preventDefault(); touchIn[key] = false; btn.classList.remove('active'); };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });
}
function bindUI() {
  $('startBtn').addEventListener('click', startRace);
  $('againBtn').addEventListener('click', startRace);
  $('restartBtn').addEventListener('click', startRace);
  $('resumeBtn').addEventListener('click', () => togglePause());
  $('quitBtn').addEventListener('click', toMenu);
  $('menuBtn').addEventListener('click', toMenu);
  el.pauseBtn.addEventListener('click', () => { AudioSys.init(); togglePause(); });
  el.muteBtn.addEventListener('click', toggleMute);
  window.addEventListener('pointerdown', () => AudioSys.init(), { once: true });
}

/* ============================================================
   BOOT + MAIN LOOP
   ============================================================ */
resize();
buildSkyAssets();
buildSprites();
buildTrack();
placeRoadsideSprites();
best = loadBest();
stats = freshStats();
resetTraffic();
resetCoins();
buildGauge();
buildPaintDots();
bindTouchControls();
bindUI();
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
  document.body.classList.add('touch');
}
el.bestValue.textContent = best.toLocaleString('en-US');
toMenu();

let lastTs = 0, acc = 0;
const STEP = 1 / 60;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  let dt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (dt > 0.1) dt = 0.1;
  if (gameState !== 'paused') {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) { update(STEP); acc -= STEP; n++; }
    if (acc > STEP) acc = 0;
  }
  render();
}
requestAnimationFrame(frame);
