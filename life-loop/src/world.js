/* ============================================================
   WORLD — endless zones, decor chunks, food, predators, clones
   ============================================================ */

const ZONES = [
  { name: "Sunlit Shallows", min: -99999, max: 650, top: "#2cb2bd", mid: "#0f7382", bottom: "#073544", danger: 1, food: 1.0, preds: ["virus", "amoeba", "diatom"], accent: "#7ff0d8" },
  { name: "Kelp Forest", min: 650, max: 1750, top: "#249588", mid: "#0d6158", bottom: "#053034", danger: 1.35, food: 1.1, preds: ["virus", "amoeba", "worm", "diatom"], accent: "#8ff0b0" },
  { name: "Coral Shelf", min: 1750, max: 3000, top: "#196c88", mid: "#0c4260", bottom: "#051f34", danger: 1.7, food: 1.2, preds: ["worm", "jelly", "diatom", "amoeba"], accent: "#ffb0d8" },
  { name: "Twilight Trench", min: 3000, max: 4400, top: "#173f63", mid: "#0a2442", bottom: "#030f24", danger: 2.2, food: 1.35, preds: ["jelly", "eel", "fish", "worm"], accent: "#9fc8ff" },
  { name: "Abyssal Plain", min: 4400, max: 6000, top: "#122b45", mid: "#081a2e", bottom: "#020814", danger: 2.7, food: 1.5, preds: ["eel", "fish", "jelly"], accent: "#b9a8ff" },
  { name: "Midnight Zone", min: 6000, max: 999999, top: "#0d1b2c", mid: "#06101e", bottom: "#010409", danger: 3.2, food: 1.7, preds: ["fish", "eel", "jelly"], accent: "#d0b8ff" }
];

function zoneIndexAt(y) {
  for (let i = 0; i < ZONES.length; i++) if (y < ZONES[i].max) return i;
  return ZONES.length - 1;
}
function zoneAt(y) { return ZONES[zoneIndexAt(y)]; }
function depthLabel(y) { return `${Math.max(0, Math.round(y / 10))} m`; }

const STAGES = [
  { min: 1, max: 4, n: 1, name: "Microscopic water", short: "MICROSCOPIC" },
  { min: 5, max: 10, n: 2, name: "Aquatic world", short: "AQUATIC" },
  { min: 11, max: 15, n: 3, name: "Water to land", short: "SHORELINE" },
  { min: 16, max: 22, n: 4, name: "Land survival", short: "LAND" },
  { min: 23, max: 32, n: 5, name: "Advanced evolution", short: "APEX" },
  { min: 33, max: 99999, n: 6, name: "Ultimate evolution", short: "ULTIMATE" }
];
function stageAt(level) {
  for (const st of STAGES) if (level >= st.min && level <= st.max) return st;
  return STAGES[STAGES.length - 1];
}
const LAND_BIOMES = [
  { id: "beach", name: "Sunlit Beach", min: -750, max: 750, danger: 0.8, acc: "#ffd98a", sky: "#8fdcf0" },
  { id: "forest", name: "Emerald Forest", min: 750, max: 3400, danger: 1.35, acc: "#8ff0a8", sky: "#78cfe0" },
  { id: "grass", name: "Golden Grassland", min: -3400, max: -750, danger: 1.15, acc: "#ffe28a", sky: "#9fe2ee" },
  { id: "mountain", name: "Misty Mountains", min: 3400, max: 6600, danger: 2.1, acc: "#c8d8ff", sky: "#8fbacf" },
  { id: "cave", name: "Crystal Caverns", min: -6600, max: -3400, danger: 2.4, acc: "#c0a8ff", sky: "#6a7fa8" },
  { id: "ancient", name: "Ancient Wilds", min: 6600, max: 999999, danger: 3.2, acc: "#ff9ad8", sky: "#b8a8e0" },
  { id: "ancient2", name: "Ancient Wilds", min: -999999, max: -6600, danger: 3.2, acc: "#ff9ad8", sky: "#b8a8e0" }
];
function landBiomeAt(x) {
  for (const b of LAND_BIOMES) if (x >= b.min && x < b.max) return b;
  return LAND_BIOMES[0];
}
// The lagoon around x=0 is open water; solid land rises on both sides.
function landGroundAt(x) {
  const lagoon = 235 + Math.sin(x * 0.0031) * 34;
  if (Math.abs(x) < lagoon) return null;
  const lift = Math.min(1, (Math.abs(x) - lagoon) / 220);
  const h = 38 + Math.sin(x * 0.0017) * 22 + Math.sin(x * 0.0061 + 1.7) * 9;
  return -302 - h * lift;
}
function landBiomeDanger(x) { return landBiomeAt(x).danger; }
function playerStrength(run) {
  return 8 + run.level * 2.1 + run.mass * 0.16 + run.sizeTier * 2.4;
}
function canEatPlayerOf(pr, run) {
  return pr.strength > playerStrength(run) * 1.06 && pr.r > run.player.r * 0.92;
}
function canPlayerEat(pr, run) {
  return playerStrength(run) > pr.strength * 1.12 && run.player.r > pr.r * 0.92;
}

function zoneVisual(y) {
  const i = zoneIndexAt(y);
  const z = ZONES[i];
  const next = ZONES[Math.min(ZONES.length - 1, i + 1)];
  const band = z.max - z.min;
  const t = clamp((y - (z.max - Math.min(260, band * 0.4))) / Math.min(260, band * 0.4), 0, 1);
  if (t <= 0 || i === ZONES.length - 1) {
    return { top: z.top, mid: z.mid, bottom: z.bottom, accent: z.accent, danger: z.danger, zone: i };
  }
  return {
    top: mixHex(z.top, next.top, t * 0.7),
    mid: mixHex(z.mid, next.mid, t * 0.7),
    bottom: mixHex(z.bottom, next.bottom, t * 0.7),
    accent: z.accent, danger: z.danger, zone: i
  };
}

/* ---------------- evolution catalog ---------------- */
const FORM_PALETTES = [
  { light: "#e8fff8", body: "#6fe8d2", dark: "#137c78", accent: "#9bffee", nucleus: "#2d8ea8", pupil: "#062a33" },
  { light: "#fff4cf", body: "#ffc85e", dark: "#a8621a", accent: "#ffe08a", nucleus: "#c07828", pupil: "#332006" },
  { light: "#ffe1ea", body: "#ff86a8", dark: "#8c2248", accent: "#ffc0d2", nucleus: "#c04a6a", pupil: "#33061a" },
  { light: "#e2eaff", body: "#8aa4ff", dark: "#263f8f", accent: "#c0d0ff", nucleus: "#4a68b8", pupil: "#0a1433" },
  { light: "#e8ffd8", body: "#8fe86f", dark: "#2a6e1f", accent: "#c8ffa8", nucleus: "#4f9a3a", pupil: "#102806" },
  { light: "#f2e2ff", body: "#bd8aff", dark: "#552b8a", accent: "#e0c0ff", nucleus: "#7b52b0", pupil: "#1c0633" },
  { light: "#ffe2d0", body: "#ff9a6f", dark: "#9c3a1f", accent: "#ffc0a0", nucleus: "#bc5a38", pupil: "#2e0e04" },
  { light: "#d8fbff", body: "#66d8ff", dark: "#126a9c", accent: "#a8ecff", nucleus: "#2a88b8", pupil: "#04202e" }
];

const FORM_BANDS = [
  { min: 1, max: 3, shapes: ["microbe"] },
  { min: 4, max: 6, shapes: ["worm", "microbe"] },
  { min: 7, max: 9, shapes: ["jelly", "crust"] },
  { min: 10, max: 10, shapes: ["fish", "jelly"] },
  { min: 11, max: 12, shapes: ["amphibian"] },
  { min: 13, max: 15, shapes: ["amphibian", "mammal"] },
  { min: 16, max: 18, shapes: ["mammal", "bird"] },
  { min: 19, max: 21, shapes: ["human", "mammal"] },
  { min: 22, max: 99999, shapes: ["energy", "human", "bird", "mammal", "amphibian"] }
];

const SHAPE_NAMES = {
  microbe: ["Paramecium", "Amoeba", "Euglena", "Stentor", "Diatom", "Radiolarian", "Vorticella"],
  worm: ["Larva", "Nematode", "Ribbon Worm", "Bristle Worm", "Mud Worm", "Arrow Worm"],
  jelly: ["Jelly", "Anemone", "Comb Jelly", "Hydra", "Medusa"],
  crust: ["Krill", "Copepod", "Shrimp", "Crab", "Amphipod"],
  fish: ["Minnow", "Darter", "Goby", "Ray", "Lanternfish", "Squid"],
  amphibian: ["Newt", "Frog", "Salamander", "Axolotl"],
  mammal: ["Otter", "Seal", "Dolphin", "Beaver", "Lynx", "Ape"],
  bird: ["Heron", "Skua", "Tern", "Petrel", "Kite"],
  human: ["Human", "Wanderer", "Keeper", "Pilgrim", "Diver"],
  energy: ["Seraph", "Wisp", "Oracle", "Leviathan", "Singularity", "Comet"]
};

const FORM_PREFIX = ["Golden", "Glass", "Ember", "Moss", "Storm", "Void", "Coral", "Iron", "Lumen", "Thorn", "Tidal", "Abyssal", "Star", "Pale", "Deep"];

const TRAITS = [
  { id: "speed", name: "Slippery", desc: "+7% swim speed" },
  { id: "vigor", name: "Thick Membrane", desc: "+12 max health" },
  { id: "energy", name: "Deep Current", desc: "+18% energy regen" },
  { id: "xp", name: "Big Appetite", desc: "+8% EXP from food" },
  { id: "split", name: "Twin Nucleus", desc: "-12% split cooldown" },
  { id: "spikes", name: "Spine Coat", desc: "Contact stuns predators" },
  { id: "regen", name: "Slow Mend", desc: "+0.6 health per second" }
];

function bandFor(level) {
  for (const b of FORM_BANDS) if (level >= b.min && level <= b.max) return b;
  return FORM_BANDS[FORM_BANDS.length - 1];
}

function makeForm(level, seed) {
  if (level === 1) {
    return {
      level: 1, name: "Paramecium", shape: "microbe", tier: 1,
      pal: FORM_PALETTES[0], trait: TRAITS[0], seed
    };
  }
  const rnd = mulberry32(seed * 7919 + level * 104729);
  const band = bandFor(level);
  const shape = band.shapes[Math.floor(rnd() * band.shapes.length)];
  const namePool = SHAPE_NAMES[shape] || SHAPE_NAMES.microbe;
  const base = namePool[Math.floor(rnd() * namePool.length)];
  let name = base;
  if (level > 5 && (level > 10 || rnd() > 0.55)) {
    name = FORM_PREFIX[Math.floor(rnd() * FORM_PREFIX.length)] + " " + base;
  }
  const pal = FORM_PALETTES[Math.floor(rnd() * FORM_PALETTES.length)];
  const trait = TRAITS[Math.floor(rnd() * TRAITS.length)];
  return { level, name, shape, tier: level, pal, trait, seed };
}

/* ---------------- world state ---------------- */
const world = {
  foods: [], preds: [], clones: [], particles: [], bubbles: [],
  decor: new Map(), decorKeys: new Set(),
  t: 0, spawnAcc: 0, bubbleAcc: 0, decorAcc: 0
};

const CHUNK = 760;

function chunkKey(cx, cy) { return cx + "," + cy; }

function ensureDecor(cam) {
  const r = 2;
  const ccx = Math.floor(cam.x / CHUNK);
  const ccy = Math.floor(cam.y / CHUNK);
  for (let cy = ccy - r; cy <= ccy + r; cy++) {
    for (let cx = ccx - r; cx <= ccx + r; cx++) {
      const key = chunkKey(cx, cy);
      if (world.decor.has(key)) continue;
      world.decor.set(key, buildChunk(cx, cy));
      world.decorKeys.add(key);
    }
  }
  if (world.decor.size > 190) {
    for (const key of world.decor.keys()) {
      const [kx, ky] = key.split(",").map(Number);
      if (Math.abs(kx - ccx) > 4 || Math.abs(ky - ccy) > 4) world.decor.delete(key);
    }
  }
}

function buildChunk(cx, cy) {
  const items = [];
  const rnd = mulberry32((cx * 73856093) ^ (cy * 19349663) ^ 0x9e3779b9);
  const worldY = cy * CHUNK;
  const zi = zoneIndexAt(worldY);
  const nRocks = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < nRocks; i++) {
    const key = ART.rockKeys[Math.floor(rnd() * ART.rockKeys.length)];
    items.push({
      kind: "rock", key,
      x: cx * CHUNK + rnd() * CHUNK,
      y: cy * CHUNK + rnd() * CHUNK,
      scale: 0.55 + rnd() * 1.05,
      flip: rnd() > 0.5,
      alpha: 0.55 + rnd() * 0.3,
      zone: zi
    });
  }
  const kelpKeys = zi >= 2 ? ART.coralKeys : ART.kelpKeys;
  const nPlants = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < nPlants; i++) {
    const key = kelpKeys[Math.floor(rnd() * kelpKeys.length)];
    items.push({
      kind: "plant", key,
      x: cx * CHUNK + rnd() * CHUNK,
      y: cy * CHUNK + CHUNK * (0.4 + rnd() * 0.62),
      scale: 0.6 + rnd() * 0.9,
      flip: rnd() > 0.5,
      alpha: 0.5 + rnd() * 0.36,
      sway: rnd() * TAU,
      zone: zi
    });
  }
  return items;
}

function drawDecor(c, cam, t) {
  const left = cam.x - W / 2 / cam.zoom - 300;
  const right = cam.x + W / 2 / cam.zoom + 300;
  const top = cam.y - H / 2 / cam.zoom - 300;
  const bottom = cam.y + H / 2 / cam.zoom + 300;
  const z = zoneVisual(cam.y);
  const depth = clamp((cam.y + 300) / 5000, 0, 1);

  const list = [];
  for (const items of world.decor.values()) {
    for (const it of items) {
      if (it.x < left || it.x > right || it.y < top || it.y > bottom) continue;
      list.push(it);
    }
  }
  // rocks behind plants
  list.sort((a, b) => (a.kind === b.kind ? a.y - b.y : a.kind === "rock" ? -1 : 1));
  for (const it of list) {
    const img = ART[it.key];
    if (!img) continue;
    c.save();
    c.globalAlpha = it.alpha * (1 - depth * 0.28);
    c.translate(it.x, it.y);
    if (it.flip) c.scale(-1, 1);
    if (it.kind === "plant") {
      c.rotate(Math.sin(t * 0.55 + it.sway) * 0.035);
      const w = img.width * it.scale, h = img.height * it.scale;
      c.drawImage(img, -w / 2, -h * 0.9, w, h);
    } else {
      const w = img.width * it.scale, h = img.height * it.scale;
      c.drawImage(img, -w / 2, -h / 2, w, h);
    }
    c.restore();
  }
  c.globalAlpha = 1;

  // dark depth wash behind life
  const wash = c.createLinearGradient(0, top, 0, bottom);
  wash.addColorStop(0, rgba(z.top, 0.02));
  wash.addColorStop(1, rgba(z.bottom, 0.12 + depth * 0.1));
  c.fillStyle = wash;
  c.fillRect(left, top, right - left, bottom - top);
}

/* ---------------- spawning ---------------- */
const PRED_TYPES = {
  virus:    { r: 22, hp: 38, speed: 96, dmg: 8, color: "#ff5a68", strength: 3, mass: 4, role: "pred", shape: "microbe", medium: "water" },
  amoeba:   { r: 28, hp: 62, speed: 72, dmg: 12, color: "#b06ae0", strength: 7, mass: 10, role: "pred", shape: "microbe", medium: "water" },
  diatom:   { r: 25, hp: 30, speed: 128, dmg: 7, color: "#9de8e0", strength: 4, mass: 6, role: "pred", shape: "fish", medium: "water" },
  worm:     { r: 21, hp: 48, speed: 88, dmg: 10, color: "#e08a7a", strength: 9, mass: 12, role: "pred", shape: "worm", medium: "water" },
  jelly:    { r: 32, hp: 78, speed: 56, dmg: 14, color: "#e070d8", strength: 16, mass: 20, role: "pred", shape: "jelly", medium: "water" },
  fish:     { r: 37, hp: 120, speed: 158, dmg: 16, color: "#255170", strength: 30, mass: 40, role: "pred", shape: "fish", medium: "water" },
  eel:      { r: 28, hp: 96, speed: 132, dmg: 14, color: "#1d5c52", strength: 22, mass: 28, role: "pred", shape: "worm", medium: "water" },
  rabbit:   { r: 16, hp: 22, speed: 182, dmg: 3, color: "#d8c6a6", strength: 2, mass: 3, role: "prey", shape: "mammal", medium: "land" },
  deer:     { r: 26, hp: 52, speed: 205, dmg: 5, color: "#a97a4a", strength: 8, mass: 16, role: "prey", shape: "mammal", medium: "land" },
  boar:     { r: 30, hp: 84, speed: 152, dmg: 12, color: "#5e4838", strength: 16, mass: 28, role: "prey", shape: "mammal", medium: "land" },
  goat:     { r: 23, hp: 56, speed: 156, dmg: 5, color: "#c8bda4", strength: 9, mass: 14, role: "prey", shape: "mammal", medium: "land" },
  lizard:   { r: 18, hp: 32, speed: 176, dmg: 6, color: "#6fae54", strength: 5, mass: 6, role: "prey", shape: "amphibian", medium: "land" },
  fox:      { r: 22, hp: 48, speed: 194, dmg: 10, color: "#d87a3a", strength: 12, mass: 12, role: "pred", shape: "mammal", medium: "land" },
  wolf:     { r: 31, hp: 94, speed: 204, dmg: 18, color: "#7c8590", strength: 24, mass: 26, role: "pred", shape: "mammal", medium: "land" },
  bear:     { r: 44, hp: 186, speed: 142, dmg: 28, color: "#4a3428", strength: 45, mass: 70, role: "pred", shape: "mammal", medium: "land" },
  eagle:    { r: 22, hp: 52, speed: 242, dmg: 14, color: "#6b4a30", strength: 20, mass: 10, role: "pred", shape: "bird", medium: "land" }
};
const PRED_SIZE = {
  virus: 0.42, diatom: 0.48, amoeba: 0.55, worm: 0.5, jelly: 0.68, eel: 0.74, fish: 1.02,
  rabbit: 0.34, lizard: 0.4, goat: 0.56, deer: 0.62, boar: 0.72,
  fox: 0.5, eagle: 0.44, wolf: 0.8, bear: 1.18
};
const WATER_PREY = ["diatom", "virus"];
const LAND_PREY = ["rabbit", "deer", "goat", "lizard", "boar"];
const LAND_PREDS = ["fox", "wolf", "eagle", "bear"];

function viewRadius() {
  return Math.max(W, H) / (run ? camera.zoom : 1) * 0.72;
}

function spawnFood(forceKind) {
  if (!run) return;
  const p = run.player;
  const land = run.medium === "land";
  const ang = Math.random() * TAU;
  const dist = rand(180, viewRadius() * 0.95);
  let x = p.x + Math.cos(ang) * dist;
  let y;
  let kind = forceKind || (land ? "leaf" : "green");
  if (land) {
    const g = landGroundAt(x);
    if (g === null) return;
    y = g - rand(12, 80);
    if (!forceKind) {
      const rr = Math.random();
      if (rr < 0.05) kind = "seed";
      else if (rr < 0.1) kind = "berry";
      else kind = "leaf";
    }
  } else {
    y = p.y + Math.sin(ang) * dist;
  }
  if (!forceKind) {
    const rr = Math.random();
    if (rr < 0.035) kind = land ? "seed" : "gold";
    else if (rr < 0.065) kind = "red";
  }
  const zi = zoneIndexAt(y);
  const gold = kind === "gold" || kind === "seed";
  const red = kind === "red" || kind === "berry";
  world.foods.push({
    x, y, baseY: y, kind, medium: land ? "land" : "water",
    r: (gold ? 14 : red ? 12 : 10.5) * (0.85 + Math.random() * 0.4) * (1 + run.level * 0.012),
    mass: (gold ? 2.4 : red ? 1.8 : 1) * (1 + run.level * 0.02),
    phase: Math.random() * TAU,
    bob: Math.random() * TAU,
    zone: zi
  });
}

function spawnPred(forceType) {
  if (!run) return;
  const p = run.player;
  const land = run.medium === "land";
  const z = zoneAt(p.y);
  let pool = land ? (Math.random() < 0.55 ? LAND_PREY : LAND_PREDS) : z.preds;
  const type = forceType || pick(pool);
  const def = PRED_TYPES[type];
  if (!def) return;
  const baseR = p.r * (PRED_SIZE[type] || 0.6) * (0.82 + Math.random() * 0.4);
  const ang = Math.random() * TAU;
  const dist = rand(land ? 460 : 620, viewRadius() * 1.05);
  const x = p.x + Math.cos(ang) * dist;
  let y;
  if (land) {
    const g = landGroundAt(x);
    if (g === null) return;
    y = g - baseR * 0.7 - 6;
  } else {
    y = p.y + Math.sin(ang) * dist;
  }
  const danger = land ? landBiomeAt(x).danger : z.danger;
  const strengthFactor = 1 + (land ? Math.max(0, run.level - 12) * 0.045 : run.level * 0.012);
  world.preds.push({
    x, y, vx: 0, vy: 0, type, medium: land ? "land" : "water",
    role: def.role, shape: def.shape, name: type,
    mass: def.mass * (0.8 + Math.random() * 0.5),
    strength: def.strength * strengthFactor,
    r: baseR,
    hp: def.hp * (1 + danger * 0.12), maxHp: def.hp * (1 + danger * 0.12),
    speed: def.speed * (0.9 + Math.random() * 0.2),
    dmg: def.dmg * (0.8 + danger * 0.16),
    phase: Math.random() * TAU, facing: Math.random() > 0.5 ? 1 : -1,
    stun: 0, wander: Math.random() * TAU, hitT: 0, targetT: 0, r0: 0
  });
  const np = world.preds[world.preds.length - 1];
  np.r0 = np.r;
  if (run.level >= 23 && def.role === "pred" && Math.random() < 0.24) {
    np.r *= 1.55; np.r0 = np.r;
    np.strength *= 1.45; np.dmg *= 1.3;
    np.maxHp *= 1.7; np.hp = np.maxHp;
    np.giant = true; np.name = "giant " + type;
    if (!world.giantSeen) {
      world.giantSeen = true;
      toast("A giant predator moves through the biome.", "bad");
    }
  }
}

function spawnBubble(x, y, size) {
  world.bubbles.push({
    x, y: y === undefined ? run.player.y + rand(60, 320) : y,
    r: size || rand(2, 8),
    vy: -rand(14, 42),
    phase: Math.random() * TAU,
    life: rand(3, 8)
  });
}

function burst(x, y, color, count, speed, size) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    const s = rand(speed * 0.25, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: rand(0.4, 1.1), maxLife: 1.1,
      r: rand(1.5, size || 4), color
    });
  }
}

function growPred(pr, mass) {
  pr.mass += mass;
  const cap = pr.r0 * 1.7;
  pr.r = Math.min(cap, pr.r + mass * 0.14);
  pr.strength += mass * 0.025;
  pr.maxHp += mass * 1.2;
  pr.hp = Math.min(pr.maxHp, pr.hp + mass * 1.6);
}

/* ---------------- update ---------------- */
function updateWorld(dt) {
  const t = world.t += dt;
  const p = run.player;
  const vr = viewRadius();

  ensureDecor(camera);

  // food count + despawn
  const foodTarget = 42 + Math.min(24, Math.floor(vr / 220));
  let sameFood = 0;
  for (const f of world.foods) if (f.medium === run.medium) sameFood++;
  if (sameFood < foodTarget) {
    world.spawnAcc += dt;
    if (world.spawnAcc > 0.06) {
      world.spawnAcc = 0;
      spawnFood();
      if (sameFood < foodTarget * 0.65) spawnFood();
    }
  }
  for (let i = world.foods.length - 1; i >= 0; i--) {
    const f = world.foods[i];
    f.bob += dt;
    if (f.medium === "water") f.y += Math.sin(t * 0.9 + f.phase) * 3 * dt;
    if (Math.hypot(f.x - p.x, f.y - p.y) > vr * 1.7) world.foods.splice(i, 1);
  }

  // predators — every creature hunts, flees and eats independently
  const z = zoneAt(p.y);
  const predTarget = Math.min(22, 4 + Math.floor(run.level * 0.28) + Math.floor((run.medium === "land" ? landBiomeAt(p.x).danger : z.danger) * 2));
  let samePreds = 0;
  for (const pr of world.preds) if (pr.medium === run.medium) samePreds++;
  if (samePreds < predTarget) {
    world.predAcc = (world.predAcc || 0) + dt;
    if (world.predAcc > 0.55) { world.predAcc = 0; spawnPred(); }
  } else world.predAcc = 0;

  const pStr = playerStrength(run);
  for (let i = world.preds.length - 1; i >= 0; i--) {
    const pr = world.preds[i];
    if (!pr) continue;
    pr.phase += dt;
    if (pr.hitT > 0) pr.hitT -= dt;
    const same = pr.medium === run.medium;
    const dp = Math.hypot(p.x - pr.x, p.y - pr.y);
    if (!same) {
      // the other medium keeps drifting out of sight
      if (dp > vr * 2.2) { world.preds.splice(i, 1); }
      else {
        pr.wander += (Math.random() - 0.5) * dt;
        pr.x += Math.cos(pr.wander) * pr.speed * 0.08 * dt;
        if (pr.medium === "water") pr.y += Math.sin(pr.wander) * pr.speed * 0.08 * dt;
        else { const g = landGroundAt(pr.x); if (g !== null) pr.y = g - pr.r * 0.62; }
      }
      continue;
    }
    if (pr.stun > 0) {
      pr.stun -= dt;
      pr.vx *= 0.94; pr.vy *= 0.94;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.medium === "land") { const g = landGroundAt(pr.x); if (g !== null) pr.y = Math.min(pr.y, g - pr.r * 0.62); }
      continue;
    }

    let target = null, targetKind = null, best = 780 + run.level * 5;
    // food is prey
    for (const f of world.foods) {
      if (f.medium !== pr.medium) continue;
      const d = Math.hypot(f.x - pr.x, f.y - pr.y);
      if (d < best) { best = d; target = f; targetKind = "food"; }
    }
    // smaller creatures are prey
    for (const other of world.preds) {
      if (other === pr || other.medium !== pr.medium || other.dead) continue;
      if (pr.strength > other.strength * 1.18 && pr.r > other.r * 0.95) {
        const d = Math.hypot(other.x - pr.x, other.y - pr.y);
        if (d < best) { best = d; target = other; targetKind = "pred"; }
      }
    }
    // the player follows the same rules
    const playerIsPrey = canEatPlayerOf(pr, run);
    const playerIsThreat = canPlayerEat(pr, run) || pStr > pr.strength * 1.15;
    if (playerIsPrey && dp < best * 1.1) { best = dp; target = p; targetKind = "player"; }

    let fleeing = false;
    let fleeFrom = null;
    if (playerIsThreat && dp < 500) { fleeing = true; fleeFrom = p; }
    if (pr.role === "prey" && dp < 430 && pStr > pr.strength) { fleeing = true; fleeFrom = p; }
    // avoid stronger creatures too — predators are not the only danger
    let threatOther = null, threatD = 420;
    for (const other of world.preds) {
      if (other === pr || other.medium !== pr.medium || other.dead) continue;
      if (other.strength > pr.strength * 1.18) {
        const d2 = Math.hypot(other.x - pr.x, other.y - pr.y);
        if (d2 < threatD) { threatD = d2; threatOther = other; }
      }
    }
    if (threatOther && (!fleeFrom || threatD < dp * 0.82)) { fleeing = true; fleeFrom = threatOther; }

    let tx, ty;
    if (fleeing && fleeFrom) {
      const dx = pr.x - fleeFrom.x, dy = pr.y - fleeFrom.y;
      const d = Math.hypot(dx, dy) || 1;
      tx = pr.x + dx / d * 300; ty = pr.y + dy / d * 300;
    } else if (target) {
      tx = target.x; ty = target.y;
    } else {
      pr.wander += (Math.random() - 0.5) * dt * 2.2;
      tx = pr.x + Math.cos(pr.wander) * 260; ty = pr.y + Math.sin(pr.wander) * 120;
    }

    const dx = tx - pr.x, dy = ty - pr.y;
    const d = Math.hypot(dx, dy) || 1;
    let sp = pr.speed * (fleeing ? 1.25 : 1) * (1 + (run.medium === "land" ? landBiomeAt(pr.x).danger * 0.02 : z.danger * 0.04));
    if (targetKind === "player" && d < 230) sp *= 1.45;
    if (pr.medium === "land") {
      const g = landGroundAt(pr.x);
      if (g === null) {
        // steer back to solid ground
        pr.vx = lerp(pr.vx, (pr.x > 0 ? 1 : -1) * sp * 0.7, dt * 2.4);
      } else {
        pr.vx = lerp(pr.vx, dx / d * sp, 1 - Math.pow(0.02, dt));
      }
      pr.x += pr.vx * dt;
      const g2 = landGroundAt(pr.x);
      if (g2 === null) { pr.x -= pr.vx * dt; pr.vx = 0; }
      else pr.y = g2 - pr.r * 0.62;
      pr.vy = 0;
    } else {
      pr.vx = lerp(pr.vx, dx / d * sp, 1 - Math.pow(0.02, dt));
      pr.vy = lerp(pr.vy, dy / d * sp, 1 - Math.pow(0.02, dt));
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    }
    if (Math.abs(dx) > 4) pr.facing = dx > 0 ? 1 : -1;

    // eat food that touches it
    for (let fi = world.foods.length - 1; fi >= 0; fi--) {
      const f = world.foods[fi];
      if (f.medium !== pr.medium) continue;
      if (Math.hypot(f.x - pr.x, f.y - pr.y) < pr.r * 0.9 + f.r + 3) {
        world.foods.splice(fi, 1);
        growPred(pr, f.mass || 1);
        burst(f.x, f.y, f.kind === "gold" || f.kind === "seed" ? "#ffe08a" : "#9dffc0", 5, 80, 2);
      }
    }
    // eat smaller creatures
    if (targetKind === "pred" && target && Math.hypot(target.x - pr.x, target.y - pr.y) < pr.r * 0.9 + target.r * 0.8) {
      target.dead = true;
      growPred(pr, target.mass || 4);
      burst(target.x, target.y, "#ffb0c0", 14, 160, 4);
      const ti = world.preds.indexOf(target);
      if (ti >= 0) world.preds.splice(ti, 1);
    }
    if (dp > vr * 2.1) world.preds.splice(i, 1);
  }
  world.preds = world.preds.filter(pr => !pr.dead);

  // clones
  for (let i = run.clones.length - 1; i >= 0; i--) {
    const cl = run.clones[i];
    cl.life -= dt;
    cl.phase += dt;
    // drift toward nearest food for flavor
    let best = 420, target = null;
    for (const f of world.foods) {
      const d = Math.hypot(f.x - cl.x, f.y - cl.y);
      if (d < best) { best = d; target = f; }
    }
    if (target) {
      const dx = target.x - cl.x, dy = target.y - cl.y;
      const d = Math.hypot(dx, dy) || 1;
      cl.vx = lerp(cl.vx, dx / d * 120, dt * 2);
      cl.vy = lerp(cl.vy, dy / d * 120, dt * 2);
    } else {
      cl.vx = lerp(cl.vx, Math.cos(cl.phase * 1.4) * 44, dt);
      cl.vy = lerp(cl.vy, Math.sin(cl.phase * 1.1) * 44, dt);
    }
    cl.x += cl.vx * dt; cl.y += cl.vy * dt;
    if (cl.life <= 0) {
      burst(cl.x, cl.y, cl.form.pal.accent, 14, 140, 4);
      run.clones.splice(i, 1);
      const wi = world.clones.indexOf(cl);
      if (wi >= 0) world.clones.splice(wi, 1);
    }
  }

  // particles
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pa = world.particles[i];
    pa.life -= dt;
    pa.x += pa.vx * dt; pa.y += pa.vy * dt;
    pa.vx *= 0.985; pa.vy *= 0.985;
    if (pa.life <= 0) world.particles.splice(i, 1);
  }

  // bubbles
  world.bubbleAcc += dt;
  if (world.bubbleAcc > 0.22) {
    world.bubbleAcc = 0;
    if (world.bubbles.length < 24) {
      spawnBubble(p.x + rand(-vr * 0.8, vr * 0.8), p.y + rand(0, vr * 0.7), rand(2, 7));
    }
  }
  for (let i = world.bubbles.length - 1; i >= 0; i--) {
    const b = world.bubbles[i];
    b.life -= dt;
    b.y += b.vy * dt;
    b.x += Math.sin(t * 1.4 + b.phase) * 8 * dt;
    if (b.life <= 0 || Math.hypot(b.x - p.x, b.y - p.y) > vr * 1.8) world.bubbles.splice(i, 1);
  }
}

function drawWorldEntities(c, cam, t) {
  // bubbles behind
  for (const b of world.bubbles) {
    c.globalAlpha = clamp(b.life, 0, 1) * 0.8;
    drawBubble(c, b.x, b.y, b.r, t, b.phase);
  }
  c.globalAlpha = 1;

  // food
  for (const f of world.foods) {
    drawFood(c, f, t);
  }

  // clones behind player
  for (const cl of run.clones) {
    c.globalAlpha = clamp(cl.life / (cl.maxLife * 0.35), 0.15, 0.9);
    drawForm(c, cl.form, cl.x, cl.y, cl.r, t, cl.facing, { phase: cl.phase });
    c.globalAlpha = 1;
  }

  // predators
  for (const p of world.preds) {
    drawPredator(c, p, t);
    if (p.stun > 0) {
      c.strokeStyle = "rgba(160,240,255,.55)";
      c.lineWidth = 2;
      c.beginPath(); c.arc(p.x, p.y, p.r * 1.5, t * 2, t * 2 + 2.2); c.stroke();
    }
  }

  // particles
  for (const pa of world.particles) {
    const a = clamp(pa.life / pa.maxLife, 0, 1);
    c.globalAlpha = a;
    c.drawImage(glowSprite(pa.color, 24), pa.x - pa.r * 4, pa.y - pa.r * 4, pa.r * 8, pa.r * 8);
  }
  c.globalAlpha = 1;
}
