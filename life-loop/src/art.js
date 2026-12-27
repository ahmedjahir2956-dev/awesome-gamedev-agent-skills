/* ============================================================
   ART — procedural ocean, creatures, forms, cached sprites
   ============================================================ */

const ART = {};
const GLOW_CACHE = new Map();

function glowSprite(color, radius) {
  const key = color + "@" + radius;
  if (GLOW_CACHE.has(key)) return GLOW_CACHE.get(key);
  const c = document.createElement("canvas");
  c.width = c.height = radius * 2;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(radius, radius, 0, radius, radius, radius);
  grad.addColorStop(0, rgba(color, 0.75));
  grad.addColorStop(0.35, rgba(color, 0.30));
  grad.addColorStop(1, rgba(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, radius * 2, radius * 2);
  GLOW_CACHE.set(key, c);
  return c;
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

/* ---------------- background sprites ---------------- */
function makeRock(seed, palette) {
  const size = 460;
  const c = makeCanvas(size, size);
  const g = c.getContext("2d");
  const r = mulberry32(seed);
  const cx = size / 2, cy = size / 2 + 20;

  // main body
  const pts = [];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const rad = size * (0.26 + r() * 0.13);
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.82]);
  }
  function blob(px, py, rad, squash) {
    g.beginPath();
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * TAU;
      const rr = rad * (0.86 + 0.16 * Math.sin(a * 3 + seed));
      const x = px + Math.cos(a) * rr;
      const y = py + Math.sin(a) * rr * squash;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  }

  const base = g.createRadialGradient(cx - 60, cy - 80, 20, cx, cy, size * 0.44);
  base.addColorStop(0, palette.rockLight);
  base.addColorStop(0.5, palette.rockMid);
  base.addColorStop(1, palette.rockDark);
  g.fillStyle = base;
  blob(cx, cy, size * 0.4, 0.86); g.fill();

  // secondary lumps
  for (let i = 0; i < 3; i++) {
    const bx = cx + (r() - 0.5) * 190;
    const by = cy + (r() - 0.3) * 120;
    const br = 50 + r() * 80;
    const grd = g.createRadialGradient(bx - 20, by - 30, 4, bx, by, br);
    grd.addColorStop(0, palette.rockMid);
    grd.addColorStop(1, palette.rockDark);
    g.fillStyle = grd;
    blob(bx, by, br, 0.8); g.fill();
  }

  // moss / algae patches
  const moss = palette.moss;
  for (let i = 0; i < 240; i++) {
    const a = r() * TAU, rad = Math.sqrt(r()) * size * 0.35;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad * 0.8 - 34;
    const rr = 0.5 + r() * 2.1;
    g.fillStyle = rgba(moss, 0.14 + r() * 0.34);
    g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
    if (r() > 0.86) {
      g.fillStyle = rgba(palette.plant, 0.22);
      g.beginPath(); g.arc(x + (r() - 0.5) * 10, y + (r() - 0.5) * 8, rr * 1.6, 0, TAU); g.fill();
    }
  }
  // little plants on top
  for (let i = 0; i < 8; i++) {
    const x = cx + (r() - 0.5) * size * 0.46;
    const y = cy - size * 0.24 - r() * 40;
    g.strokeStyle = rgba(palette.plant, 0.35 + r() * 0.3);
    g.lineWidth = 2 + r() * 2;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + (r() - 0.5) * 30, y - 26, x + (r() - 0.5) * 52, y - 38 - r() * 26);
    g.stroke();
  }

  // crevices
  g.strokeStyle = "rgba(2,14,18,.35)";
  g.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const sx = cx + (r() - 0.5) * size * 0.4;
    const sy = cy + (r() - 0.5) * size * 0.3;
    g.beginPath(); g.moveTo(sx, sy);
    g.quadraticCurveTo(sx + (r() - 0.5) * 80, sy + (r() - 0.5) * 60, sx + (r() - 0.5) * 130, sy + (r() - 0.5) * 90);
    g.stroke();
  }

  // rim light
  g.globalCompositeOperation = "lighter";
  const rim = g.createRadialGradient(cx - 96, cy - 120, 10, cx, cy, size * 0.46);
  rim.addColorStop(0, rgba(palette.rim, 0.5));
  rim.addColorStop(0.35, rgba(palette.rim, 0.14));
  rim.addColorStop(1, rgba(palette.rim, 0));
  g.fillStyle = rim;
  g.beginPath(); g.arc(cx, cy, size * 0.45, 0, TAU); g.fill();
  g.strokeStyle = rgba(palette.rim, 0.16);
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(cx, cy, size * 0.39, size * 0.33, 0, Math.PI * 0.9, Math.PI * 1.9);
  g.stroke();
  g.globalCompositeOperation = "source-over";

  ART["rock" + seed] = c;
  return c;
}

function makeKelp(seed, palette) {
  const w = 300, h = 520;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  const r = mulberry32(seed);
  const blades = 3 + Math.floor(r() * 3);
  for (let b = 0; b < blades; b++) {
    const bx = w * (0.32 + r() * 0.36);
    const sway = (r() - 0.5) * 150;
    const height = h * (0.5 + r() * 0.42);
    const topx = bx + sway;
    const topy = h - height;
    const grad = g.createLinearGradient(bx, h, topx, topy);
    grad.addColorStop(0, rgba(palette.kelpDark, 0.96));
    grad.addColorStop(0.45, rgba(palette.kelpMid, 0.95));
    grad.addColorStop(1, rgba(palette.kelpLight, 0.9));
    g.strokeStyle = grad;
    g.lineWidth = 9 + r() * 8;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(bx, h);
    g.bezierCurveTo(bx + sway * 0.15, h - height * 0.4, topx + sway * 0.5, h - height * 0.72, topx, topy);
    g.stroke();
    g.strokeStyle = rgba(palette.kelpLight, 0.32);
    g.lineWidth = Math.max(2, (9 + r() * 8) * 0.28);
    g.stroke();
    // drooping fronds
    for (let l = 1; l <= 8; l++) {
      const t = l / 9;
      const px = bx + (topx - bx) * t + sway * 0.25 * Math.sin(t * 5);
      const py = h - height * t;
      const side = l % 2 ? 1 : -1;
      g.fillStyle = rgba(palette.kelpMid, 0.4 + r() * 0.28);
      g.beginPath();
      g.ellipse(px + side * (16 + r() * 12), py + 6, 26 + r() * 20, 4.5 + r() * 3, side * (0.55 + r() * 0.25), 0, TAU);
      g.fill();
    }
  }
  ART["kelp" + seed] = c;
  return c;
}

function makeCoral(seed, palette) {
  const w = 420, h = 360;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  const r = mulberry32(seed);
  function branch(x, y, ang, len, wid, depth) {
    if (depth <= 0 || len < 8) return;
    const nx = x + Math.cos(ang) * len;
    const ny = y + Math.sin(ang) * len;
    const grad = g.createLinearGradient(x, y, nx, ny);
    grad.addColorStop(0, rgba(palette.coralDark, 0.9));
    grad.addColorStop(1, rgba(palette.coralLight, 0.82));
    g.strokeStyle = grad;
    g.lineWidth = wid;
    g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
    branch(nx, ny, ang + (r() - 0.5) * 0.9 - 0.18, len * (0.66 + r() * 0.18), wid * 0.7, depth - 1);
    branch(nx, ny, ang + (r() - 0.5) * 0.9 + 0.22, len * (0.6 + r() * 0.2), wid * 0.66, depth - 1);
  }
  for (let i = 0; i < 4; i++) {
    branch(w * (0.28 + r() * 0.4), h * 0.94, -Math.PI / 2 + (r() - 0.5) * 0.5, 52 + r() * 34, 12 + r() * 6, 5);
  }
  // bulb tips
  for (let i = 0; i < 36; i++) {
    g.fillStyle = rgba(palette.coralLight, 0.25 + r() * 0.4);
    g.beginPath();
    g.arc(r() * w, h * 0.2 + r() * h * 0.7, 2 + r() * 5, 0, TAU);
    g.fill();
  }
  ART["coral" + seed] = c;
  return c;
}

function makeBokeh() {
  const size = 180;
  const c = makeCanvas(size, size);
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(190,255,240,.30)");
  grad.addColorStop(0.55, "rgba(120,230,220,.13)");
  grad.addColorStop(0.86, "rgba(120,230,220,.06)");
  grad.addColorStop(1, "rgba(120,230,220,0)");
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  ART.bokeh = c;
}

function makeRay() {
  const w = 260, h = 900;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "rgba(210,255,245,.55)");
  grad.addColorStop(0.35, "rgba(170,255,235,.18)");
  grad.addColorStop(1, "rgba(140,255,230,0)");
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(w * 0.38, 0); g.lineTo(w * 0.62, 0);
  g.lineTo(w, h); g.lineTo(0, h);
  g.closePath(); g.fill();
  ART.ray = c;
}

function makeCaustic(seed) {
  const size = 640;
  const c = makeCanvas(size, size);
  const g = c.getContext("2d");
  const r = mulberry32(seed);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) {
    const x = r() * size, y = r() * size;
    const rad = 40 + r() * 150;
    const a0 = r() * TAU;
    const a1 = a0 + 0.8 + r() * 1.9;
    g.strokeStyle = `rgba(190,255,240,${0.05 + r() * 0.10})`;
    g.lineWidth = 0.8 + r() * 2.2;
    g.beginPath();
    g.ellipse(x, y, rad, rad * (0.28 + r() * 0.45), r() * TAU, a0, a1);
    g.stroke();
    if (r() > 0.55) {
      const x2 = x + (r() - 0.5) * 160, y2 = y + (r() - 0.5) * 120;
      g.strokeStyle = `rgba(220,255,250,${0.03 + r() * 0.06})`;
      g.lineWidth = 0.7 + r() * 1.6;
      g.beginPath();
      g.ellipse(x2, y2, rad * (0.5 + r() * 0.5), rad * 0.2, r() * TAU, r() * TAU, r() * TAU + 1.4);
      g.stroke();
    }
  }
  ART["caustic" + seed] = c;
  return c;
}

function makeVignette() {
  const c = makeCanvas(W, H);
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
  grad.addColorStop(0, "rgba(0,8,12,0)");
  grad.addColorStop(0.7, "rgba(0,8,12,.18)");
  grad.addColorStop(1, "rgba(0,6,10,.55)");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  ART.vignette = c;
}

function makeSurface() {
  const c = makeCanvas(W, 220);
  const g = c.getContext("2d");
  for (let i = 0; i < 5; i++) {
    const y = 40 + i * 30;
    g.strokeStyle = `rgba(200,255,245,${0.10 - i * 0.012})`;
    g.lineWidth = 2 + i * 1.4;
    g.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const yy = y + Math.sin(x * 0.014 + i * 1.7) * (7 + i * 2);
      if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
  }
  ART.surface = c;
}

const PALETTES = [
  { rockLight: "#417d70", rockMid: "#245653", rockDark: "#0d2b30", moss: "#8ee06f", plant: "#66c98a", rim: "#c6ffe9", kelpDark: "#0d5a4a", kelpMid: "#25a06a", kelpLight: "#a8ea7c", coralDark: "#b85670", coralLight: "#ffb09a" },
  { rockLight: "#285258", rockMid: "#173a44", rockDark: "#081d26", moss: "#6fcb8f", plant: "#3f9f83", rim: "#9ff7e6", kelpDark: "#0a3f45", kelpMid: "#166c66", kelpLight: "#63c6a0", coralDark: "#8a4a78", coralLight: "#ee8fc0" },
  { rockLight: "#3b4a66", rockMid: "#24314c", rockDark: "#0b1424", moss: "#7a8fe0", plant: "#5876c4", rim: "#b5c8ff", kelpDark: "#202c58", kelpMid: "#3b4a8a", kelpLight: "#8c9ce8", coralDark: "#6b4a9a", coralLight: "#c39cff" },
  { rockLight: "#2a3550", rockMid: "#1a2338", rockDark: "#070c16", moss: "#4b7fb8", plant: "#356292", rim: "#8fd8ff", kelpDark: "#111c36", kelpMid: "#22345c", kelpLight: "#5d7eb0", coralDark: "#4c3f7a", coralLight: "#9b86e0" },
  { rockLight: "#232b42", rockMid: "#141a2a", rockDark: "#05080f", moss: "#2e6c8a", plant: "#25546e", rim: "#6fb8d8", kelpDark: "#0b1224", kelpMid: "#172238", kelpLight: "#3d5878", coralDark: "#3a3560", coralLight: "#7466a8" }
];

function initArt() {
  makeBokeh();
  makeRay();
  makeCaustic(11);
  makeCaustic(29);
  makeVignette();
  makeSurface();
  for (let i = 0; i < 4; i++) makeRock(100 + i, PALETTES[i % 3]);
  for (let i = 0; i < 3; i++) makeKelp(200 + i, PALETTES[i % 2]);
  for (let i = 0; i < 2; i++) makeCoral(300 + i, PALETTES[1]);
  ART.rockKeys = [0, 1, 2, 3].map(i => "rock" + (100 + i));
  ART.kelpKeys = [0, 1, 2].map(i => "kelp" + (200 + i));
  ART.coralKeys = [0, 1].map(i => "coral" + (300 + i));
  ART.caustics = ["caustic11", "caustic29"];
}

/* ---------------- food / predators ---------------- */
function drawFood(c, f, t) {
  const pulse = 1 + Math.sin(t * 2.4 + f.phase) * 0.09;
  const r = f.r * pulse;
  const isGold = f.kind === "gold" || f.kind === "seed";
  const isRed = f.kind === "red" || f.kind === "berry";
  const glowR = r * (isGold ? 5.6 : 4.2);
  c.globalAlpha = 1;
  c.drawImage(glowSprite(isGold ? "#ffd86a" : isRed ? "#ff6b7a" : "#6bff9c", 48), f.x - glowR, f.y - glowR, glowR * 2, glowR * 2);
  c.globalAlpha = 0.55;
  const halo = r * 2.1;
  c.drawImage(glowSprite(isGold ? "#fff2b0" : isRed ? "#ffb0b8" : "#c8ffd0", 32), f.x - halo, f.y - halo, halo * 2, halo * 2);
  c.globalAlpha = 1;

  if (isGold) {
    const g = c.createRadialGradient(f.x - r * 0.4, f.y - r * 0.4, 0, f.x, f.y, r * 1.2);
    g.addColorStop(0, "#fffdf0"); g.addColorStop(0.45, "#ffe27a"); g.addColorStop(0.8, "#ffc02e"); g.addColorStop(1, "#c98a1a");
    c.fillStyle = g;
    c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
    c.strokeStyle = "rgba(120,72,0,.55)"; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = "rgba(255,255,255,.75)";
    c.beginPath(); c.arc(f.x - r * 0.35, f.y - r * 0.38, r * 0.22, 0, TAU); c.fill();
    // sparkle
    c.strokeStyle = "rgba(255,246,200,.8)"; c.lineWidth = 1.5;
    const sp = Math.sin(t * 3 + f.phase) * r * 0.5;
    c.beginPath(); c.moveTo(f.x + r * 1.2, f.y - sp); c.lineTo(f.x + r * 2.0, f.y - sp); c.stroke();
  } else if (isRed) {
    const g = c.createRadialGradient(f.x - r * 0.4, f.y - r * 0.4, 0, f.x, f.y, r * 1.2);
    g.addColorStop(0, "#ffd4d8"); g.addColorStop(0.45, "#ff6b7a"); g.addColorStop(1, "#a01f36");
    c.fillStyle = g;
    c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
    c.strokeStyle = "rgba(255,240,240,.85)"; c.lineWidth = Math.max(1.6, r * 0.22);
    c.beginPath();
    c.moveTo(f.x - r * 0.42, f.y); c.lineTo(f.x + r * 0.42, f.y);
    c.moveTo(f.x, f.y - r * 0.42); c.lineTo(f.x, f.y + r * 0.42);
    c.stroke();
  } else {
    const g = c.createRadialGradient(f.x - r * 0.35, f.y - r * 0.35, 0, f.x, f.y, r * 1.25);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.3, "#d4ffd0"); g.addColorStop(0.62, "#7dff96"); g.addColorStop(0.88, "#2fe070"); g.addColorStop(1, "#18a050");
    c.fillStyle = g;
    c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
    c.strokeStyle = "rgba(10,80,40,.45)"; c.lineWidth = 1.1; c.stroke();
    // inner organelles
    c.fillStyle = "rgba(255,255,255,.72)";
    c.beginPath(); c.arc(f.x - r * 0.3, f.y - r * 0.3, r * 0.26, 0, TAU); c.fill();
    c.fillStyle = "rgba(10,90,50,.30)";
    c.beginPath(); c.arc(f.x + r * 0.25, f.y + r * 0.18, r * 0.28, 0, TAU); c.fill();
    c.fillStyle = "rgba(220,255,210,.55)";
    c.beginPath(); c.arc(f.x + r * 0.1, f.y - r * 0.35, r * 0.12, 0, TAU); c.fill();
  }
}

function drawPredator(c, p, t) {
  const type = p.type;
  const r = p.r;
  const wob = Math.sin(t * 3 + p.phase) * 0.1;
  c.save();
  c.translate(p.x, p.y);
  c.scale(p.facing || 1, 1);

  if (p.stun > 0) c.globalAlpha = 0.75;

  if (p.shape === "mammal" || p.shape === "bird" || p.shape === "amphibian") {
    const def = typeof PRED_TYPES !== "undefined" ? PRED_TYPES[type] : null;
    const body = def ? def.color : "#d05868";
    const pal = { light: "#ffe2e2", body, dark: "#3a2e22", accent: "#ffd9a0", nucleus: body, pupil: "#1a0008" };
    drawForm(c, { shape: p.shape, pal, tier: 3 }, 0, 0, r, t, 1, { phase: p.phase });
    c.restore();
    return;
  }

  if (type === "virus") {
    c.rotate(wob * 0.3);
    // spikes
    const spikes = 14;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * TAU + p.phase;
      const sr = r * (1.35 + Math.sin(t * 4 + i) * 0.08);
      c.strokeStyle = "rgba(255,120,130,.75)";
      c.lineWidth = Math.max(1.6, r * 0.07);
      c.beginPath();
      c.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      c.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
      c.stroke();
      c.fillStyle = "rgba(255,140,150,.9)";
      c.beginPath(); c.arc(Math.cos(a) * sr, Math.sin(a) * sr, Math.max(1.5, r * 0.09), 0, TAU); c.fill();
    }
    const g = c.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r);
    g.addColorStop(0, "#ff9aa6"); g.addColorStop(0.55, "#e33a52"); g.addColorStop(1, "#7b0f24");
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = "rgba(90,0,15,.5)"; c.lineWidth = 1.4; c.stroke();
    drawAngryEyes(c, r * 0.42, -r * 0.1, r * 0.20, "#2a0008");
  } else if (type === "amoeba") {
    const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r * 1.2);
    g.addColorStop(0, "#f0b8ff"); g.addColorStop(0.5, "#a25ad8"); g.addColorStop(1, "#3d1360");
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = (i / 22) * TAU;
      const rr = r * (1 + 0.16 * Math.sin(a * 3 + p.phase + t * 1.2) + 0.08 * Math.sin(a * 5 - t));
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,.18)";
    c.beginPath(); c.arc(-r * 0.3, -r * 0.25, r * 0.22, 0, TAU); c.fill();
    drawAngryEyes(c, r * 0.34, -r * 0.12, r * 0.19, "#24063a");
  } else if (type === "diatom") {
    c.rotate(wob * 0.4);
    const g = c.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, "rgba(150,240,230,.65)"); g.addColorStop(0.4, "rgba(230,255,250,.9)"); g.addColorStop(1, "rgba(120,210,200,.5)");
    c.fillStyle = g;
    c.beginPath(); c.ellipse(0, 0, r * 1.5, r * 0.8, 0, 0, TAU); c.fill();
    c.strokeStyle = "rgba(190,255,245,.75)"; c.lineWidth = 1.6; c.stroke();
    c.strokeStyle = "rgba(90,190,180,.35)"; c.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      c.beginPath(); c.moveTo(i * r * 0.34, -r * 0.62); c.lineTo(i * r * 0.34, r * 0.62); c.stroke();
    }
    drawAngryEyes(c, r * 0.45, -r * 0.05, r * 0.16, "#123");
  } else if (type === "worm") {
    const segs = 7;
    for (let i = segs - 1; i >= 0; i--) {
      const px = -i * r * 0.55;
      const py = Math.sin(t * 4 + p.phase + i * 0.7) * r * 0.22;
      const rr = r * (0.92 - i * 0.07);
      const g = c.createRadialGradient(px - rr * 0.3, py - rr * 0.3, 0, px, py, rr);
      g.addColorStop(0, i === 0 ? "#ffc0a8" : "#e08a7a");
      g.addColorStop(1, i === 0 ? "#b3463c" : "#6b1f2a");
      c.fillStyle = g;
      c.beginPath(); c.arc(px, py, rr, 0, TAU); c.fill();
      c.strokeStyle = "rgba(60,10,20,.35)"; c.lineWidth = 1; c.stroke();
      if (i < segs - 1) {
        c.strokeStyle = "rgba(255,200,180,.55)";
        c.beginPath(); c.moveTo(px, py - rr * 0.85); c.lineTo(px, py - rr * 1.3); c.stroke();
      }
    }
    drawAngryEyes(c, r * 0.25, -r * 0.05, r * 0.16, "#2a0008");
  } else if (type === "jelly") {
    const g = c.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, "rgba(255,190,240,.92)"); g.addColorStop(0.55, "rgba(220,110,220,.78)"); g.addColorStop(1, "rgba(120,40,150,.55)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, Math.PI, TAU);
    c.quadraticCurveTo(r * 0.8, r * 0.25, 0, r * 0.18);
    c.quadraticCurveTo(-r * 0.8, r * 0.25, -r, 0);
    c.closePath(); c.fill();
    c.strokeStyle = "rgba(255,220,250,.65)"; c.lineWidth = 1.6; c.stroke();
    for (let i = 0; i < 5; i++) {
      const bx = (i - 2) * r * 0.34;
      c.strokeStyle = "rgba(255,170,240,.55)"; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(bx, r * 0.12);
      for (let k = 1; k <= 4; k++) {
        c.lineTo(bx + Math.sin(t * 3 + i + k) * r * 0.14, r * 0.12 + k * r * 0.35);
      }
      c.stroke();
    }
    drawAngryEyes(c, r * 0.28, -r * 0.3, r * 0.13, "#3a0030");
  } else if (type === "fish") {
    const g = c.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, "#5a8ab0"); g.addColorStop(0.5, "#255170"); g.addColorStop(1, "#0c2538");
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, 0, r * 1.3, r * 0.7, 0, 0, TAU); c.fill();
    c.beginPath();
    c.moveTo(-r * 1.15, 0);
    c.lineTo(-r * 1.9, -r * 0.7 + Math.sin(t * 6 + p.phase) * r * 0.18);
    c.lineTo(-r * 1.9, r * 0.7 + Math.sin(t * 6 + p.phase) * r * 0.18);
    c.closePath(); c.fill();
    c.fillStyle = "rgba(150,210,240,.32)";
    c.beginPath(); c.ellipse(-r * 0.1, -r * 0.25, r * 0.8, r * 0.28, -0.2, 0, TAU); c.fill();
    // teeth
    c.fillStyle = "#fff";
    c.beginPath(); c.moveTo(r * 0.55, r * 0.05); c.lineTo(r * 0.4, r * 0.2); c.lineTo(r * 0.66, r * 0.16); c.closePath(); c.fill();
    drawAngryEyes(c, r * 0.55, -r * 0.15, r * 0.18, "#001018");
  } else if (type === "eel") {
    c.strokeStyle = "#1d5c52"; c.lineWidth = r * 0.7; c.lineCap = "round";
    c.beginPath();
    for (let i = 0; i <= 10; i++) {
      const x = -i * r * 0.5;
      const y = Math.sin(t * 4 + p.phase + i * 0.55) * r * 0.5;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    c.strokeStyle = "rgba(120,255,200,.28)"; c.lineWidth = r * 0.2; c.stroke();
    drawAngryEyes(c, r * 0.2, -r * 0.1, r * 0.16, "#002018");
  } else {
    // fallback blob
    const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
    g.addColorStop(0, "#ff9bb0"); g.addColorStop(1, "#5a1020");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    drawAngryEyes(c, r * 0.3, -r * 0.1, r * 0.2, "#200008");
  }
  c.restore();
  c.globalAlpha = 1;
}

function drawAngryEyes(c, x, y, r, pupil) {
  for (const s of [-1, 1]) {
    c.fillStyle = "#fff8f0";
    c.beginPath(); c.ellipse(x, y + s * r * 1.15, r * 1.05, r * 0.9, 0, 0, TAU); c.fill();
    c.fillStyle = pupil;
    c.beginPath(); c.arc(x + r * 0.35, y + s * r * 1.15, r * 0.58, 0, TAU); c.fill();
    c.fillStyle = "rgba(255,255,255,.85)";
    c.beginPath(); c.arc(x + r * 0.5, y + s * r * 1.0, r * 0.2, 0, TAU); c.fill();
    // angry brow
    c.strokeStyle = pupil; c.lineWidth = Math.max(1.6, r * 0.42); c.lineCap = "round";
    c.beginPath();
    c.moveTo(x - r * 0.9, y + s * r * 2.15);
    c.lineTo(x + r * 0.9, y + s * r * 1.72);
    c.stroke();
  }
}

/* ---------------- player forms ---------------- */
function drawEyes(c, x, y, r, pupil, happy) {
  for (const s of [-1, 1]) {
    c.fillStyle = "#fffef8";
    c.beginPath(); c.ellipse(x + s * r * 1.55, y, r, r * 1.15, 0, 0, TAU); c.fill();
    c.fillStyle = pupil;
    c.beginPath(); c.arc(x + s * r * 1.55 + r * 0.22, y + r * 0.08, r * 0.55, 0, TAU); c.fill();
    c.fillStyle = "rgba(255,255,255,.9)";
    c.beginPath(); c.arc(x + s * r * 1.55 + r * 0.38, y - r * 0.22, r * 0.2, 0, TAU); c.fill();
  }
  if (happy) {
    c.strokeStyle = pupil; c.lineWidth = Math.max(1.2, r * 0.22); c.lineCap = "round";
    c.beginPath(); c.arc(x, y + r * 1.6, r * 0.7, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  }
}

function formGrad(c, r, pal) {
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.08, 0, 0, r * 1.12);
  g.addColorStop(0, pal.light);
  g.addColorStop(0.5, pal.body);
  g.addColorStop(1, pal.dark);
  return g;
}

function drawForm(c, form, x, y, r, t, facing, opts) {
  opts = opts || {};
  const pal = form.pal;
  const phase = opts.phase || 0;
  c.save();
  c.translate(x, y + Math.sin(t * 2 + phase) * r * 0.035);
  c.scale((facing || 1), 1);

  // soft aura
  if (form.tier >= 12) {
    c.globalAlpha = 0.5;
    c.drawImage(glowSprite(pal.accent, 64), -r * 2.6, -r * 2.6, r * 5.2, r * 5.2);
    c.globalAlpha = 1;
  } else {
    c.globalAlpha = 0.35;
    c.drawImage(glowSprite(pal.accent, 64), -r * 2.1, -r * 2.1, r * 4.2, r * 4.2);
    c.globalAlpha = 1;
  }

  const shape = form.shape;
  if (shape === "microbe") drawMicrobe(c, r, t, pal, phase, opts);
  else if (shape === "worm") drawWormForm(c, r, t, pal, phase);
  else if (shape === "jelly") drawJellyForm(c, r, t, pal, phase);
  else if (shape === "crust") drawCrustForm(c, r, t, pal, phase);
  else if (shape === "fish") drawFishForm(c, r, t, pal, phase);
  else if (shape === "amphibian") drawAmphibianForm(c, r, t, pal, phase);
  else if (shape === "mammal") drawMammalForm(c, r, t, pal, phase);
  else if (shape === "bird") drawBirdForm(c, r, t, pal, phase);
  else if (shape === "human") drawHumanForm(c, r, t, pal, phase);
  else if (shape === "energy") drawEnergyForm(c, r, t, pal, phase);
  else drawMicrobe(c, r, t, pal, phase, opts);

  c.restore();
  c.globalAlpha = 1;
}

function drawMicrobe(c, r, t, pal, phase, opts) {
  // cilia
  c.strokeStyle = rgba(pal.accent, 0.55);
  c.lineWidth = Math.max(1, r * 0.045);
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const wob = Math.sin(t * 10 + i * 0.8 + phase) * 0.3;
    const x1 = Math.cos(a) * r * 0.99, y1 = Math.sin(a) * r * 0.83;
    const x2 = Math.cos(a + wob) * r * 1.19, y2 = Math.sin(a + wob) * r * 1.0;
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(x1 * 1.08, y1 * 1.08, x2, y2); c.stroke();
  }
  // flagellum
  c.strokeStyle = rgba(pal.accent, 0.65);
  c.lineWidth = Math.max(1.2, r * 0.06);
  c.beginPath();
  c.moveTo(-r * 1.02, 0);
  const fl = r * 0.95;
  const wob = Math.sin(t * 5 + phase) * r * 0.28;
  c.bezierCurveTo(-r * 1.05 - fl * 0.4, -wob, -r * 1.05 - fl * 0.8, wob, -r * 1.05 - fl * 1.5, Math.sin(t * 5 + 1.2 + phase) * r * 0.2);
  c.stroke();
  // body
  const g = formGrad(c, r, pal);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.82, 0, 0, TAU);
  c.fill();
  c.strokeStyle = rgba(pal.dark, 0.8);
  c.lineWidth = Math.max(1.2, r * 0.05);
  c.stroke();
  // membrane inner rim
  c.strokeStyle = rgba(pal.light, 0.5);
  c.lineWidth = Math.max(1, r * 0.03);
  c.beginPath(); c.ellipse(0, 0, r * 0.92, r * 0.75, 0, 0, TAU); c.stroke();
  // organelles
  c.fillStyle = rgba(pal.nucleus, 0.42);
  c.beginPath(); c.ellipse(-r * 0.18, r * 0.1, r * 0.34, r * 0.27, -0.2, 0, TAU); c.fill();
  c.fillStyle = rgba(pal.nucleus, 0.8);
  c.beginPath(); c.arc(-r * 0.14, r * 0.12, r * 0.13, 0, TAU); c.fill();
  // golden food vacuoles
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + phase;
    c.fillStyle = "rgba(255,216,120,.55)";
    c.beginPath();
    c.arc(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.34, r * (0.075 + (i % 2) * 0.03), 0, TAU);
    c.fill();
    c.strokeStyle = "rgba(255,240,200,.4)"; c.lineWidth = 1; c.stroke();
  }
  // clear vacuoles
  for (let i = 0; i < 5; i++) {
    const a = i * 2.1 + phase + 0.6;
    c.strokeStyle = "rgba(230,255,250,.35)";
    c.lineWidth = Math.max(1, r * 0.02);
    c.beginPath();
    c.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.34, r * (0.06 + (i % 3) * 0.025), 0, TAU);
    c.stroke();
  }
  // glossy membrane sheen
  c.fillStyle = "rgba(255,255,255,.14)";
  c.beginPath(); c.ellipse(0, 0, r * 0.86, r * 0.68, 0, 0, TAU); c.fill();
  c.fillStyle = "rgba(255,255,255,.42)";
  c.beginPath(); c.ellipse(-r * 0.3, -r * 0.4, r * 0.36, r * 0.16, -0.5, 0, TAU); c.fill();
  drawEyes(c, r * 0.16, -r * 0.16, r * 0.16, pal.pupil, true);
}

function drawWormForm(c, r, t, pal, phase) {
  const segs = 7;
  for (let i = segs - 1; i >= 0; i--) {
    const px = -i * r * 0.55;
    const py = Math.sin(t * 4 + phase + i * 0.7) * r * 0.3;
    const rr = r * (0.95 - i * 0.08);
    c.fillStyle = formGrad(c, rr, pal);
    c.beginPath(); c.arc(px, py, rr, 0, TAU); c.fill();
    c.strokeStyle = rgba(pal.dark, 0.6); c.lineWidth = Math.max(1, r * 0.04); c.stroke();
    if (i > 0) {
      c.strokeStyle = rgba(pal.accent, 0.55); c.lineWidth = Math.max(1, r * 0.045);
      c.beginPath(); c.moveTo(px, py - rr * 0.85); c.lineTo(px, py - rr * 1.35); c.stroke();
    }
  }
  c.fillStyle = "rgba(255,255,255,.25)";
  c.beginPath(); c.ellipse(r * 0.15, -r * 0.4, r * 0.3, r * 0.14, -0.4, 0, TAU); c.fill();
  drawEyes(c, r * 0.25, -r * 0.05, r * 0.18, pal.pupil, true);
}

function drawJellyForm(c, r, t, pal, phase) {
  // tentacles
  for (let i = 0; i < 6; i++) {
    const bx = (i - 2.5) * r * 0.32;
    c.strokeStyle = rgba(pal.accent, 0.5); c.lineWidth = Math.max(1.4, r * 0.07);
    c.beginPath(); c.moveTo(bx, r * 0.3);
    for (let k = 1; k <= 5; k++) {
      c.lineTo(bx + Math.sin(t * 3 + i + k + phase) * r * 0.16, r * 0.3 + k * r * 0.32);
    }
    c.stroke();
  }
  const g = c.createLinearGradient(0, -r, 0, r * 0.6);
  g.addColorStop(0, pal.light); g.addColorStop(0.55, pal.body); g.addColorStop(1, rgba(pal.dark, 0.55));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, Math.PI, TAU);
  c.quadraticCurveTo(r * 0.85, r * 0.4, 0, r * 0.28);
  c.quadraticCurveTo(-r * 0.85, r * 0.4, -r, 0);
  c.closePath(); c.fill();
  c.strokeStyle = rgba(pal.light, 0.7); c.lineWidth = Math.max(1.3, r * 0.045); c.stroke();
  c.fillStyle = "rgba(255,255,255,.3)";
  c.beginPath(); c.ellipse(-r * 0.25, -r * 0.4, r * 0.38, r * 0.16, -0.35, 0, TAU); c.fill();
  c.fillStyle = rgba(pal.nucleus, 0.5);
  c.beginPath(); c.arc(0, -r * 0.1, r * 0.3, 0, TAU); c.fill();
  drawEyes(c, 0, r * 0.05, r * 0.16, pal.pupil, true);
}

function drawCrustForm(c, r, t, pal, phase) {
  // legs
  c.strokeStyle = rgba(pal.dark, 0.9); c.lineWidth = Math.max(1.4, r * 0.06);
  for (let i = 0; i < 4; i++) {
    const x = -r * 0.5 + i * r * 0.34;
    c.beginPath(); c.moveTo(x, r * 0.35);
    c.quadraticCurveTo(x - r * 0.1, r * 0.8, x - r * 0.25 + Math.sin(t * 7 + i) * r * 0.1, r * 1.05);
    c.stroke();
  }
  // claws
  for (const s of [-1, 1]) {
    c.fillStyle = rgba(pal.accent, 0.9);
    c.beginPath(); c.ellipse(r * 0.75, s * r * 0.5, r * 0.3, r * 0.18, s * 0.4, 0, TAU); c.fill();
    c.strokeStyle = rgba(pal.dark, 0.7); c.lineWidth = 1; c.stroke();
  }
  c.fillStyle = formGrad(c, r, pal);
  c.beginPath(); c.ellipse(0, 0, r, r * 0.7, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(pal.dark, 0.7); c.lineWidth = Math.max(1.2, r * 0.05); c.stroke();
  // shell ridges
  c.strokeStyle = rgba(pal.light, 0.35); c.lineWidth = Math.max(1, r * 0.035);
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.arc(i * r * 0.3, -r * 0.1, r * 0.5, 0.2, Math.PI - 0.2); c.stroke();
  }
  c.fillStyle = rgba(pal.nucleus, 0.35);
  c.beginPath(); c.ellipse(0, r * 0.1, r * 0.45, r * 0.22, 0, 0, TAU); c.fill();
  drawEyes(c, r * 0.3, -r * 0.25, r * 0.16, pal.pupil, true);
}

function drawFishForm(c, r, t, pal, phase) {
  const wag = Math.sin(t * 6 + phase) * r * 0.18;
  // tail
  c.fillStyle = rgba(pal.accent, 0.9);
  c.beginPath();
  c.moveTo(-r * 1.05, 0);
  c.lineTo(-r * 1.8, -r * 0.7 + wag);
  c.lineTo(-r * 1.5, 0);
  c.lineTo(-r * 1.8, r * 0.7 + wag);
  c.closePath(); c.fill();
  // fins
  c.fillStyle = rgba(pal.accent, 0.75);
  c.beginPath(); c.moveTo(-r * 0.1, -r * 0.6); c.quadraticCurveTo(r * 0.2, -r * 1.15, r * 0.55, -r * 0.5); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(r * 0.05, r * 0.5, r * 0.42, r * 0.2, 0.5, 0, TAU); c.fill();
  // body
  c.fillStyle = formGrad(c, r, pal);
  c.beginPath(); c.ellipse(0, 0, r * 1.18, r * 0.72, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(pal.dark, 0.75); c.lineWidth = Math.max(1.2, r * 0.05); c.stroke();
  // scales
  c.strokeStyle = rgba(pal.light, 0.25); c.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.arc(i * r * 0.34, 0, r * 0.28, -0.9, 0.9); c.stroke();
  }
  c.fillStyle = "rgba(255,255,255,.28)";
  c.beginPath(); c.ellipse(-r * 0.15, -r * 0.38, r * 0.5, r * 0.16, -0.15, 0, TAU); c.fill();
  drawEyes(c, r * 0.55, -r * 0.12, r * 0.15, pal.pupil, true);
  // mouth
  c.strokeStyle = rgba(pal.dark, 0.8); c.lineWidth = Math.max(1.2, r * 0.04);
  c.beginPath(); c.arc(r * 0.95, r * 0.18, r * 0.14, 0.1, 1.2); c.stroke();
}

function drawAmphibianForm(c, r, t, pal, phase) {
  const kick = Math.sin(t * 4 + phase) * 0.18;
  const limb = (x1, y1, x2, y2, w, col) => {
    c.strokeStyle = rgba(pal.dark, 0.85);
    c.lineWidth = w + Math.max(2, r * 0.06);
    c.lineCap = "round";
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = col || pal.body;
    c.lineWidth = w;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  };
  // back legs
  limb(-r * 0.55, r * 0.35, -r * 0.95, r * 0.95 + kick * r * 0.1, r * 0.2);
  limb(r * 0.35, r * 0.4, r * 0.85, r * 0.95 - kick * r * 0.1, r * 0.2);
  // webbed feet
  for (const [fx, fy] of [[-r * 0.95, r * 0.98 + kick * r * 0.1], [r * 0.85, r * 0.98 - kick * r * 0.1]]) {
    c.fillStyle = rgba(pal.accent, 0.9);
    c.beginPath(); c.ellipse(fx, fy, r * 0.26, r * 0.12, fx < 0 ? 0.5 : -0.5, 0, TAU); c.fill();
    c.strokeStyle = rgba(pal.dark, 0.7); c.lineWidth = 1.4; c.stroke();
  }
  // body
  c.fillStyle = formGrad(c, r, pal);
  c.beginPath(); c.ellipse(0, r * 0.08, r * 1.02, r * 0.72, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(pal.dark, 0.7); c.lineWidth = Math.max(1.4, r * 0.045); c.stroke();
  // belly
  c.fillStyle = rgba(pal.light, 0.38);
  c.beginPath(); c.ellipse(r * 0.12, r * 0.3, r * 0.62, r * 0.34, 0, 0, TAU); c.fill();
  // spots
  c.fillStyle = rgba(pal.dark, 0.28);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.9 + phase;
    c.beginPath(); c.arc(Math.cos(a) * r * 0.55, r * 0.05 + Math.sin(a) * r * 0.3, r * (0.06 + (i % 3) * 0.022), 0, TAU); c.fill();
  }
  // external gill frills
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const bx = r * 0.28 + side * r * 0.18;
      const by = -r * 0.42 + i * r * 0.1;
      c.strokeStyle = rgba(pal.accent, 0.78);
      c.lineWidth = Math.max(1.8, r * 0.075);
      c.lineCap = "round";
      c.beginPath(); c.moveTo(bx, by);
      c.quadraticCurveTo(bx + side * r * (0.4 + i * 0.03), by - r * 0.1, bx + side * r * (0.56 + i * 0.04), by + r * (0.02 + Math.sin(t * 5 + i + phase) * 0.05));
      c.stroke();
      c.fillStyle = rgba(pal.light, 0.5);
      c.beginPath(); c.arc(bx + side * r * (0.58 + i * 0.04), by + r * 0.02, r * 0.045, 0, TAU); c.fill();
    }
  }
  // front arms
  limb(r * 0.25, r * 0.3, r * 0.7, r * 0.62 + kick * r * 0.06, r * 0.16);
  limb(-r * 0.45, r * 0.3, -r * 0.78, r * 0.6 - kick * r * 0.06, r * 0.16);
  // eye bumps
  for (const s2 of [-1, 1]) {
    c.fillStyle = rgba(pal.light, 0.85);
    c.beginPath(); c.arc(r * 0.34 + s2 * r * 0.26, -r * 0.42, r * 0.27, 0, TAU); c.fill();
    c.strokeStyle = rgba(pal.dark, 0.5); c.lineWidth = Math.max(1, r * 0.035); c.stroke();
    c.fillStyle = "#fffef8";
    c.beginPath(); c.arc(r * 0.34 + s2 * r * 0.26, -r * 0.44, r * 0.19, 0, TAU); c.fill();
    c.fillStyle = pal.pupil;
    c.beginPath(); c.arc(r * 0.38 + s2 * r * 0.26, -r * 0.44, r * 0.1, 0, TAU); c.fill();
    c.fillStyle = "rgba(255,255,255,.95)";
    c.beginPath(); c.arc(r * 0.43 + s2 * r * 0.26, -r * 0.48, r * 0.038, 0, TAU); c.fill();
  }
  // smile
  c.strokeStyle = rgba(pal.dark, 0.8); c.lineWidth = Math.max(1.2, r * 0.04);
  c.beginPath(); c.arc(r * 0.5, r * 0.12, r * 0.2, 0.15, Math.PI - 0.2); c.stroke();
  // highlight
  c.fillStyle = "rgba(255,255,255,.22)";
  c.beginPath(); c.ellipse(-r * 0.2, -r * 0.28, r * 0.32, r * 0.12, -0.3, 0, TAU); c.fill();
}

function drawMammalForm(c, r, t, pal, phase) {
  // flippers
  c.fillStyle = rgba(pal.accent, 0.85);
  c.beginPath(); c.ellipse(-r * 0.15, r * 0.5, r * 0.45, r * 0.2, 0.5 + Math.sin(t * 3 + phase) * 0.15, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(r * 0.5, r * 0.35, r * 0.3, r * 0.14, 0.8, 0, TAU); c.fill();
  // body
  c.fillStyle = formGrad(c, r, pal);
  c.beginPath(); c.ellipse(-r * 0.05, 0, r * 1.15, r * 0.7, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(pal.dark, 0.65); c.lineWidth = Math.max(1.2, r * 0.045); c.stroke();
  // head
  c.fillStyle = formGrad(c, r * 0.8, pal);
  c.beginPath(); c.arc(r * 0.75, -r * 0.25, r * 0.52, 0, TAU); c.fill();
  c.strokeStyle = rgba(pal.dark, 0.55); c.stroke();
  // ear
  c.fillStyle = rgba(pal.accent, 0.9);
  c.beginPath(); c.ellipse(r * 0.55, -r * 0.72, r * 0.16, r * 0.2, -0.4, 0, TAU); c.fill();
  // snout
  c.fillStyle = rgba(pal.light, 0.6);
  c.beginPath(); c.ellipse(r * 1.15, -r * 0.1, r * 0.34, r * 0.24, 0, 0, TAU); c.fill();
  c.fillStyle = rgba(pal.pupil, 0.85);
  c.beginPath(); c.ellipse(r * 1.4, -r * 0.08, r * 0.1, r * 0.08, 0, 0, TAU); c.fill();
  drawEyes(c, r * 0.68, -r * 0.36, r * 0.13, pal.pupil, false);
  // whiskers
  c.strokeStyle = "rgba(255,255,255,.45)"; c.lineWidth = 1;
  for (let i = -1; i <= 1; i++) {
    c.beginPath(); c.moveTo(r * 1.25, -r * 0.05); c.lineTo(r * 1.75, -r * 0.05 + i * r * 0.16); c.stroke();
  }
  // fur ridge
  c.strokeStyle = rgba(pal.accent, 0.35); c.lineWidth = Math.max(1, r * 0.03);
  c.beginPath(); c.moveTo(-r * 0.9, -r * 0.4); c.quadraticCurveTo(-r * 0.2, -r * 0.65, r * 0.4, -r * 0.55); c.stroke();
}

function drawBirdForm(c, r, t, pal, phase) {
  const flap = Math.sin(t * 5 + phase) * 0.5;
  // wings
  c.fillStyle = rgba(pal.accent, 0.85);
  c.beginPath();
  c.moveTo(-r * 0.1, -r * 0.1);
  c.quadraticCurveTo(-r * 0.9, -r * (0.7 + flap), -r * 1.5, -r * (0.2 + flap * 0.6));
  c.quadraticCurveTo(-r * 0.8, -r * 0.05, -r * 0.1, r * 0.25);
  c.closePath(); c.fill();
  c.beginPath();
  c.moveTo(-r * 0.1, -r * 0.1);
  c.quadraticCurveTo(r * 0.7, -r * (0.8 + flap), r * 1.3, -r * (0.3 + flap * 0.6));
  c.quadraticCurveTo(r * 0.7, -r * 0.02, r * 0.15, r * 0.25);
  c.closePath(); c.fill();
  // tail
  c.beginPath(); c.moveTo(-r * 0.9, 0); c.lineTo(-r * 1.5, -r * 0.35); c.lineTo(-r * 1.5, r * 0.35); c.closePath(); c.fill();
  // body
  c.fillStyle = formGrad(c, r, pal);
  c.beginPath(); c.ellipse(0, 0, r * 0.95, r * 0.62, -0.15, 0, TAU); c.fill();
  c.strokeStyle = rgba(pal.dark, 0.6); c.lineWidth = Math.max(1.2, r * 0.045); c.stroke();
  // head
  c.fillStyle = formGrad(c, r * 0.62, pal);
  c.beginPath(); c.arc(r * 0.75, -r * 0.35, r * 0.45, 0, TAU); c.fill();
  // beak
  c.fillStyle = "#ffc24a";
  c.beginPath(); c.moveTo(r * 1.1, -r * 0.35); c.lineTo(r * 1.62, -r * 0.22); c.lineTo(r * 1.08, -r * 0.08); c.closePath(); c.fill();
  drawEyes(c, r * 0.72, -r * 0.45, r * 0.12, pal.pupil, false);
  // feather sheen
  c.strokeStyle = rgba(pal.light, 0.3); c.lineWidth = 1.4;
  c.beginPath(); c.arc(0, 0, r * 0.7, -2.4, -0.8); c.stroke();
}

function drawHumanForm(c, r, t, pal, phase) {
  const kick = Math.sin(t * 4 + phase) * 0.3;
  // legs
  c.strokeStyle = rgba(pal.dark, 0.9); c.lineWidth = Math.max(3, r * 0.16); c.lineCap = "round";
  c.beginPath(); c.moveTo(-r * 0.1, r * 0.35);
  c.quadraticCurveTo(-r * 0.25, r * 0.8, -r * 0.1 + kick * r * 0.2, r * 1.2); c.stroke();
  c.beginPath(); c.moveTo(r * 0.15, r * 0.35);
  c.quadraticCurveTo(r * 0.3, r * 0.8, r * 0.25 - kick * r * 0.2, r * 1.2); c.stroke();
  // arms
  c.lineWidth = Math.max(2.6, r * 0.13);
  c.beginPath(); c.moveTo(-r * 0.15, -r * 0.3);
  c.quadraticCurveTo(-r * 0.8, -r * 0.5 + kick * r * 0.2, -r * 1.05, -r * 0.15); c.stroke();
  c.beginPath(); c.moveTo(r * 0.2, -r * 0.3);
  c.quadraticCurveTo(r * 0.75, -r * 0.55 - kick * r * 0.2, r * 1.0, -r * 0.2); c.stroke();
  // torso
  c.fillStyle = formGrad(c, r, pal);
  c.beginPath(); c.ellipse(0, 0, r * 0.52, r * 0.72, 0, 0, TAU); c.fill();
  c.strokeStyle = rgba(pal.dark, 0.55); c.lineWidth = Math.max(1.2, r * 0.045); c.stroke();
  // head
  c.fillStyle = formGrad(c, r * 0.5, pal);
  c.beginPath(); c.arc(r * 0.03, -r * 0.92, r * 0.42, 0, TAU); c.fill();
  c.strokeStyle = rgba(pal.dark, 0.5); c.stroke();
  // hair
  c.fillStyle = rgba(pal.accent, 0.9);
  c.beginPath(); c.arc(-r * 0.02, -r * 1.0, r * 0.43, Math.PI * 0.95, Math.PI * 2.05); c.fill();
  // face
  c.fillStyle = pal.pupil;
  c.beginPath(); c.arc(r * 0.16, -r * 0.95, r * 0.05, 0, TAU); c.fill();
  c.beginPath(); c.arc(r * 0.32, -r * 0.95, r * 0.05, 0, TAU); c.fill();
  c.strokeStyle = pal.pupil; c.lineWidth = Math.max(1, r * 0.03);
  c.beginPath(); c.arc(r * 0.24, -r * 0.82, r * 0.09, 0.15, Math.PI - 0.15); c.stroke();
  // chest emblem
  c.strokeStyle = rgba(pal.light, 0.5); c.lineWidth = Math.max(1, r * 0.035);
  c.beginPath(); c.arc(0, -r * 0.1, r * 0.2, 0, TAU); c.stroke();
}

function drawEnergyForm(c, r, t, pal, phase) {
  // rings
  for (let i = 0; i < 3; i++) {
    c.save();
    c.rotate(t * 0.6 + i * 2.1 + phase);
    c.strokeStyle = rgba(pal.accent, 0.45);
    c.lineWidth = Math.max(1.4, r * 0.05);
    c.beginPath(); c.ellipse(0, 0, r * (1.15 + i * 0.18), r * (0.42 + i * 0.1), 0, 0, TAU); c.stroke();
    c.restore();
  }
  // core
  const g = c.createRadialGradient(-r * 0.2, -r * 0.25, 0, 0, 0, r * 0.9);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, pal.light); g.addColorStop(0.75, pal.body); g.addColorStop(1, rgba(pal.dark, 0.65));
  c.fillStyle = g;
  c.beginPath(); c.arc(0, 0, r * 0.78, 0, TAU); c.fill();
  // orbit sparks
  for (let i = 0; i < 6; i++) {
    const a = t * 1.6 + i * (TAU / 6) + phase;
    const rr = r * (1.15 + Math.sin(t * 2 + i) * 0.15);
    c.fillStyle = rgba(pal.accent, 0.9);
    c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.55, r * 0.07, 0, TAU); c.fill();
  }
  drawEyes(c, 0, -r * 0.12, r * 0.15, pal.pupil, false);
  c.fillStyle = "rgba(255,255,255,.5)";
  c.beginPath(); c.arc(-r * 0.2, -r * 0.4, r * 0.18, 0, TAU); c.fill();
}

/* ---------------- background rendering ---------------- */
function drawBackdrop(c, cam, t) {
  const z = zoneVisual(cam.y);
  const depth = clamp((cam.y + 320) / 6200, 0, 1);
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, z.top);
  g.addColorStop(0.42, z.mid);
  g.addColorStop(1, z.bottom);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);

  // surface glow near the top of the water column
  if (cam.y < 900) {
    const sg = c.createLinearGradient(0, 0, 0, H * 0.75);
    const a = clamp(1 - cam.y / 900, 0, 1);
    sg.addColorStop(0, `rgba(180,255,245,${0.30 * a})`);
    sg.addColorStop(0.4, `rgba(120,230,220,${0.10 * a})`);
    sg.addColorStop(1, "rgba(120,230,220,0)");
    c.fillStyle = sg;
    c.fillRect(0, 0, W, H);
  }

  // bright ceiling shimmer
  if (cam.y < 1400) {
    const sg2 = c.createLinearGradient(0, -40, 0, 240);
    const aa = clamp(1 - cam.y / 1400, 0, 1);
    sg2.addColorStop(0, `rgba(210,255,250,${0.34 * aa})`);
    sg2.addColorStop(0.55, `rgba(150,245,235,${0.10 * aa})`);
    sg2.addColorStop(1, "rgba(150,245,235,0)");
    c.fillStyle = sg2;
    c.fillRect(0, 0, W, 260);
  }

  // surface bloom
  if (cam.y < 1800) {
    const bloomA = clamp(1 - cam.y / 1800, 0, 1);
    c.save();
    c.globalCompositeOperation = "lighter";
    const bloom = c.createRadialGradient(W * 0.6, -H * 0.25, 0, W * 0.6, -H * 0.25, H * 1.15);
    bloom.addColorStop(0, `rgba(214,255,250,${0.30 * bloomA})`);
    bloom.addColorStop(0.45, `rgba(140,245,235,${0.10 * bloomA})`);
    bloom.addColorStop(1, "rgba(140,245,235,0)");
    c.fillStyle = bloom;
    c.fillRect(0, 0, W, H);
    c.restore();
  }

  // god rays, screen space
  c.save();
  c.globalCompositeOperation = "lighter";
  const rays = 5;
  for (let i = 0; i < rays; i++) {
    const rx = ((i * 317 + t * 7) % (W + 400)) - 200;
    const sway = Math.sin(t * 0.18 + i * 1.7) * 40;
    c.save();
    c.translate(rx + sway, -80);
    c.rotate(-0.16 + Math.sin(t * 0.12 + i) * 0.04 + i * 0.015);
    const a = (0.22 + 0.08 * Math.sin(t * 0.4 + i)) * (1 - depth * 0.65) * (cam.y < 1200 ? 1 : 0.5);
    c.globalAlpha = Math.max(0, a);
    c.drawImage(ART.ray, -ART.ray.width / 2, 0, ART.ray.width * 1.2, H * 1.5);
    c.restore();
  }
  c.restore();

  // caustics
  c.save();
  c.globalCompositeOperation = "lighter";
  const ca = ART[ART.caustics[0]], cb = ART[ART.caustics[1]];
  const causticA = clamp(1 - cam.y / 1900, 0, 1) * 0.12;
  if (causticA > 0.01) {
    c.globalAlpha = causticA;
    const s = 2.3;
    const ox = (t * 7 + cam.x * 0.05) % (640 * s);
    const oy = (t * 4 + cam.y * 0.04) % (640 * s);
    for (let yy = -1; yy < H / (640 * s) + 1; yy++) {
      for (let xx = -1; xx < W / (640 * s) + 1; xx++) {
        c.drawImage(ca, xx * 640 * s - ox, yy * 640 * s - oy, 640 * s, 640 * s);
      }
    }
    c.globalAlpha = causticA * 0.7;
    const ox2 = (-t * 6 + cam.x * 0.04) % (640 * s);
    const oy2 = (-t * 4 + cam.y * 0.03) % (640 * s);
    for (let yy = -1; yy < H / (640 * s) + 1; yy++) {
      for (let xx = -1; xx < W / (640 * s) + 1; xx++) {
        c.drawImage(cb, xx * 640 * s - ox2, yy * 640 * s - oy2, 640 * s, 640 * s);
      }
    }
  }
  c.restore();

  // far silhouettes (parallax)
  c.save();
  c.globalAlpha = 0.30 - depth * 0.12;
  const far = 0.45;
  const keys = ART.rockKeys;
  const tile = 900;
  const startX = Math.floor((cam.x * far - W) / tile) - 1;
  const endX = Math.ceil((cam.x * far + W) / tile) + 1;
  for (let gx = startX; gx <= endX; gx++) {
    const hs = hash2(gx, 0, 77);
    const wx = gx * tile + hs * 300;
    const wy = H * 0.55 + Math.sin(gx * 1.7) * 150 - (cam.y * far * 0.18) % tile;
    const scale = 2.4 + hs * 1.6;
    const kk = keys[((gx % keys.length) + keys.length) % keys.length];
    c.drawImage(ART[kk], wx - cam.x * far - 230 * scale, wy, 460 * scale, 460 * scale);
  }
  c.restore();

  // far particles
  c.save();
  for (let i = 0; i < 26; i++) {
    const s = hash2(i, 3, 9);
    const sp = 0.10 + s * 0.22;
    const px = ((i * 211 + t * (6 + s * 10) - cam.x * sp) % (W + 240) + W + 240) % (W + 240) - 120;
    const py = ((i * 149 + Math.sin(t * 0.4 + i) * 30 - cam.y * sp * 0.6) % (H + 200) + H + 200) % (H + 200) - 100;
    const size = 10 + s * 46;
    c.globalAlpha = 0.16 + s * 0.30;
    c.drawImage(ART.bokeh, px - size / 2, py - size / 2, size, size);
  }
  c.restore();

  // tiny bright plankton specks
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let i = 0; i < 42; i++) {
    const s = hash2(i, 8, 31);
    const sp = 0.22 + s * 0.5;
    const px = ((i * 167 + t * (3 + s * 7) - cam.x * sp) % (W + 80) + W + 80) % (W + 80) - 40;
    const py = ((i * 233 + Math.sin(t * 0.7 + i) * 22 - cam.y * sp * 0.55) % (H + 80) + H + 80) % (H + 80) - 40;
    c.globalAlpha = 0.18 + s * 0.4;
    c.fillStyle = i % 7 === 0 ? "#ffe9a8" : "#c8fff2";
    c.beginPath(); c.arc(px, py, 0.7 + s * 1.7, 0, TAU); c.fill();
  }
  c.restore();
  c.globalAlpha = 1;
}

function drawScreenFx(c, t, depth) {
  if (run && run.medium === "land") {
    const haze = c.createLinearGradient(0, 0, 0, H);
    haze.addColorStop(0, "rgba(255,246,214,.05)");
    haze.addColorStop(1, "rgba(18,30,16,.16)");
    c.fillStyle = haze;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 0.5;
    c.drawImage(ART.vignette, 0, 0, W, H);
    c.globalAlpha = 1;
    return;
  }
  // depth fog
  const fog = c.createLinearGradient(0, 0, 0, H);
  fog.addColorStop(0, `rgba(2,18,26,${0.03 + depth * 0.10})`);
  fog.addColorStop(1, `rgba(1,10,16,${0.22 + depth * 0.28})`);
  c.fillStyle = fog;
  c.fillRect(0, 0, W, H);
  // vignette
  c.globalAlpha = 0.85;
  c.drawImage(ART.vignette, 0, 0, W, H);
  c.globalAlpha = 1;
}

function drawBubble(c, x, y, r, t, phase) {
  c.strokeStyle = "rgba(200,255,250,.45)";
  c.lineWidth = 1.2;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.fillStyle = "rgba(160,240,240,.10)";
  c.fill();
  c.fillStyle = "rgba(255,255,255,.55)";
  c.beginPath(); c.arc(x - r * 0.35, y - r * 0.4, Math.max(0.8, r * 0.22), 0, TAU); c.fill();
}

/* ---------------- painted land backdrop (2D fallback) ---------------- */
function drawLandBackdrop(c, t) {
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  const b = landBiomeAt(camera.x);
  const cave = b.id === "cave";
  const sky = c.createLinearGradient(0, 0, 0, H);
  if (cave) {
    sky.addColorStop(0, "#1c1830");
    sky.addColorStop(0.55, "#2c2440");
    sky.addColorStop(1, "#0d0b16");
  } else {
    sky.addColorStop(0, b.sky);
    sky.addColorStop(0.55, "#cfe9e4");
    sky.addColorStop(1, "#e8dcc0");
  }
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);

  const gy = (y) => (y - camera.y) + H / 2;

  // sun / moon
  const sunX = W * 0.78 - (camera.x * 0.02) % W;
  const sunY = gy(-1500) + 120;
  const sg = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  sg.addColorStop(0, cave ? "rgba(200,180,255,.95)" : "rgba(255,244,200,.95)");
  sg.addColorStop(0.35, cave ? "rgba(160,130,255,.35)" : "rgba(255,230,150,.35)");
  sg.addColorStop(1, "rgba(255,230,150,0)");
  c.fillStyle = sg;
  c.beginPath(); c.arc(sunX, sunY, 150, 0, TAU); c.fill();

  // clouds
  c.globalAlpha = cave ? 0.08 : 0.22;
  c.fillStyle = "#ffffff";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 420 - camera.x * 0.04 + t * 6) % (W + 500)) - 250;
    const cy = gy(-1650) + (i % 3) * 46;
    c.beginPath();
    c.ellipse(cx, cy, 150, 32, 0, 0, TAU);
    c.ellipse(cx + 90, cy - 14, 100, 26, 0, 0, TAU);
    c.ellipse(cx - 80, cy + 4, 90, 22, 0, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;

  // parallax hills
  const hills = cave
    ? [["#2a2440", 0.10, 0.52], ["#342b4c", 0.18, 0.62]]
    : [["#7fa8a0", 0.09, 0.50], ["#5f8a70", 0.16, 0.60], ["#4a7458", 0.26, 0.68]];
  for (let li = 0; li < hills.length; li++) {
    const [col, par, base] = hills[li];
    c.fillStyle = col;
    c.globalAlpha = 0.9;
    c.beginPath();
    c.moveTo(-20, H);
    for (let sx = -20; sx <= W + 20; sx += 24) {
      const wx = camera.x + (sx - W / 2) * (1 - par);
      const y = H * base + Math.sin(wx * 0.0016 + li) * 60 + Math.sin(wx * 0.0007 + li * 2) * 90;
      c.lineTo(sx, y);
    }
    c.lineTo(W + 20, H);
    c.closePath();
    c.fill();
  }
  c.globalAlpha = 1;

  // distant tree line
  const treeCol = cave ? "#241c34" : b.id === "forest" ? "#2f6244" : b.id === "grass" ? "#6a7a3a" : "#4a6a52";
  c.fillStyle = treeCol;
  const par = 0.45;
  const step = 90;
  const off = (camera.x * (1 - par)) % step;
  for (let sx = -step; sx < W + step; sx += step) {
    const seed = Math.sin((sx + Math.floor(camera.x * (1 - par) / step) * step) * 12.9898) * 43758.5453;
    const rr = 22 + (seed - Math.floor(seed)) * 26;
    const baseY = H * 0.70 + Math.sin(sx * 0.03) * 8;
    c.fillRect(sx - off, baseY - rr * 2.3, 5, rr * 2.3);
    c.beginPath();
    c.moveTo(sx - off - rr, baseY - rr * 1.7);
    c.lineTo(sx - off, baseY - rr * 3.4);
    c.lineTo(sx - off + rr, baseY - rr * 1.7);
    c.fill();
  }

  // gameplay ground, exact camera projection
  c.beginPath();
  c.moveTo(-20, H + 40);
  for (let sx = -20; sx <= W + 20; sx += 12) {
    const wx = camera.x + (sx - W / 2);
    const g = landGroundAt(wx);
    c.lineTo(sx, gy(g === null ? -295 : g));
  }
  c.lineTo(W + 20, H + 40);
  c.closePath();
  const soil = c.createLinearGradient(0, H * 0.55, 0, H);
  soil.addColorStop(0, cave ? "#4a3a5e" : b.id === "grass" ? "#a89a4a" : b.id === "mountain" ? "#8a9098" : "#6a9a4a");
  soil.addColorStop(0.18, "#4a6a34");
  soil.addColorStop(1, "#2a1c12");
  c.fillStyle = soil;
  c.fill();

  // grass tufts + rocks along the crest
  for (let sx = -10; sx <= W + 10; sx += 17) {
    const wx = camera.x + (sx - W / 2);
    const g = landGroundAt(wx);
    if (g === null) continue;
    const y = gy(g);
    const n = Math.sin(wx * 0.37) * 0.5 + 0.5;
    c.strokeStyle = cave ? "#8a7ab0" : b.id === "grass" ? "#e0d070" : "#8fd060";
    c.globalAlpha = 0.55 + n * 0.35;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(sx, y + 2);
    c.lineTo(sx + Math.sin(t * 1.2 + wx * 0.02) * 5, y - 8 - n * 16);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = cave ? "#6a5a7a" : "#8a8478";
  for (let i = 0; i < 12; i++) {
    const wx = camera.x + ((i * 173) % 900) - 450;
    const g = landGroundAt(wx);
    if (g === null) continue;
    const sx = (wx - camera.x) + W / 2;
    const y = gy(g);
    c.beginPath();
    c.ellipse(sx, y - 6, 12 + (i % 4) * 5, 8 + (i % 3) * 4, 0, 0, TAU);
    c.fill();
  }

  // vignette
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.9);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, cave ? "rgba(0,0,0,.62)" : "rgba(10,20,10,.35)");
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);
}
