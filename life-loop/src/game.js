/* ============================================================
   GAME — player, camera, evolution, split, death, render loop
   ============================================================ */

let run = null;
let frozen = false;
let rafId = null;

const camera = { x: 0, y: -120, zoom: 1, shake: 0, shakeT: 0 };
const menuCam = { x: 0, y: -160, zoom: 1 };

const DEATH_PERKS = [
  { id: "vigor", name: "Stronger Membrane", desc: "+18 max health" },
  { id: "speed", name: "Faster Currents", desc: "+8% swim speed" },
  { id: "energy", name: "Deeper Lungs", desc: "+20% energy regen" },
  { id: "xp", name: "Long Memory", desc: "+10% EXP" },
  { id: "split", name: "Twin Instinct", desc: "-15% split cooldown" },
  { id: "invuln", name: "Ghost Skin", desc: "+0.3 s invulnerability" }
];

function xpNeedFor(level) {
  return Math.round(20 * Math.pow(level, 1.35));
}
function radiusFor(level) {
  return 48 + level * 2.2;
}
function zoomFor(level) {
  return clamp(1.02 - level * 0.012, 0.52, 1);
}
function speedFor(level, mul) {
  return (292 + Math.min(level, 40) * 3.4) * mul;
}

function newRun() {
  const seed = (Math.random() * 1e9) | 0;
  const form = makeForm(1, seed);
  const p = { x: 0, y: -120, vx: 0, vy: 0, r: radiusFor(1), facing: 1, invuln: 2.4, trail: 0 };
  run = {
    seed, level: 1, xp: 0, xpNeed: xpNeedFor(1), form,
    player: p,
    hp: 100, maxHp: 100, en: 100, maxEn: 100,
    deaths: 0, perks: [], clones: [],
    speedMul: 1, xpMul: 1, energyMul: 1, splitMul: 1, regen: 0, spikes: false,
    splitCd: 0, splitCdMax: 5.4,
    dead: null, zoneIdx: zoneIndexAt(p.y), bannerT: 0, evolveT: 0,
    readyAnnounced: false, toastCd: 0, t: 0,
    mass: 1, growth: 0, growthNeed: 8, sizeTier: 0, baseR: p.r,
    medium: "water", landUnlocked: false, air: 100, maxAir: 100, biomeId: "beach",
    eatCharge: 0, eatTarget: null, onGround: false, stage: 1, airWarn: 0, eatCd: 0,
    stats: { food: 0, evolves: 0, time: 0, maxDepth: 0, splits: 0, kills: 0, bestLevel: 1, landTime: 0 }
  };
  world.foods.length = 0; world.preds.length = 0;
  world.clones.length = 0; world.particles.length = 0; world.bubbles.length = 0;
  world.decor.clear();
  world.giantSeen = false;
  Sound.ensure();
  Sound.setAmbience("water");
  Sound.setMusic(1);
  camera.x = p.x; camera.y = p.y; camera.zoom = zoomFor(1);
  camera.shake = 0;

  // a gentle starter spread so the pond never looks empty
  for (let i = 0; i < 26; i++) spawnFood();
  for (let i = 0; i < 4; i++) spawnPred();
  spawnPred("virus");
  if (world.preds.length) {
    const guard = world.preds[world.preds.length - 1];
    guard.x = p.x + 560; guard.y = p.y - 90; guard.stun = 3.5;
  }
  spawnPred("diatom");
  if (world.preds.length) {
    const drifter = world.preds[world.preds.length - 1];
    drifter.x = p.x - 720; drifter.y = p.y + 180; drifter.stun = 5;
  }
  for (let i = 0; i < 14; i++) spawnBubble(p.x + rand(-700, 700), p.y + rand(-300, 400), rand(2, 6));
}

function startGame() {
  Sound.ensure();
  Sound.play("ui");
  save.data.runs++;
  save.write();
  newRun();
  setScreen("game");
  paused = false;
  DOM.evolveReveal.classList.remove("on");
  updateHud(true);
  drawAvatar();
  refreshStartStats();
  showBanner(zoneAt(run.player.y).name, "Depth " + depthLabel(run.player.y));
  run.bannerT = 2.4;
  if (DOM.rotate.classList.contains("on")) { /* keep the card until dismissed */ }
}

function finishRun() {
  const goBest = Math.max(save.data.bestLevel, run.level);
  save.data.bestLevel = goBest;
  if (run.level >= save.data.bestLevel) save.data.bestName = run.form.name;
  save.data.ends++;
  save.write();
  DOM.goForm.textContent = run.form.name;
  DOM.goLevel.textContent = "Level " + run.level;
  DOM.goDepth.textContent = depthLabel(run.stats.maxDepth);
  DOM.goZone.textContent = run.stats.landTime > 0 ? landBiomeAt(run.player.x).name : zoneAt(run.stats.maxDepth).name;
  DOM.goBest.textContent = "Level " + save.data.bestLevel;
  DOM.goBestName.textContent = save.data.bestName || run.form.name;
  DOM.goPerks.textContent = run.stats.kills;
  DOM.goPerksList.textContent = run.stats.kills ? `${run.stats.food} cells eaten` : "none";
  DOM.goPips.innerHTML = "";
  for (let i = 0; i < 1; i++) {
    const d = document.createElement("i");
    d.className = "death-pip";
    DOM.goPips.appendChild(d);
  }
  Sound.stopMusic();
  Sound.stopAmbience();
  setScreen("gameover");
  refreshStartStats();
}

/* ---------------- split ---------------- */
function useSplit() {
  if (!run || curScreen !== "game" || run.dead || paused) return;
  if (run.splitCd > 0) { toast("Split is still reforming.", ""); return; }
  const cost = 26;
  if (run.en < cost) { toast("Not enough energy to split.", "warn"); Sound.play("warn"); return; }
  run.en -= cost;
  run.splitCd = run.splitCdMax;
  run.stats.splits++;
  Sound.play("split");

  const p = run.player;
  const clone = {
    x: p.x - Math.cos(Math.atan2(p.vy, p.vx) || 0) * 46,
    y: p.y + 30, vx: -60, vy: 30,
    r: p.r * 0.82, form: run.form, phase: Math.random() * TAU,
    life: 5.4 + run.level * 0.18, maxLife: 5.4 + run.level * 0.18,
    facing: p.facing
  };
  run.clones.push(clone);
  world.clones.push(clone);

  // shockwave: stun + chip nearby predators
  const waveR = 300 + run.level * 5;
  const dmg = 26 + run.level * 5;
  for (const pr of world.preds) {
    const d = Math.hypot(pr.x - p.x, pr.y - p.y);
    if (d < waveR) {
      pr.stun = Math.max(pr.stun, 2.4);
      pr.hp -= dmg;
      pr.hitT = 0.2;
      if (pr.hp <= 0) {
        run.stats.kills++;
        burst(pr.x, pr.y, pr.type === "virus" ? "#ff8a9a" : "#9fffe0", 18, 220, 5);
        world.foods.push({ x: pr.x, y: pr.y, kind: "gold", r: 11, phase: 0, bob: 0, zone: zoneIndexAt(pr.y) });
        pr.dead = true;
      }
    }
  }
  world.preds = world.preds.filter(pr => !pr.dead);
  burst(p.x, p.y, "#a8f0ff", 30, 320, 6);
  camera.shake = Math.max(camera.shake, 6);

  for (let i = 0; i < 14; i++) {
    world.particles.push({
      x: p.x, y: p.y, vx: Math.cos(i / 14 * TAU) * 260, vy: Math.sin(i / 14 * TAU) * 260,
      life: 0.45, maxLife: 0.45, r: 3, color: "#c8fbff"
    });
  }
}

/* ---------------- evolve ---------------- */
function tryEvolve() {
  if (!run || curScreen !== "game" || run.dead || paused) return;
  if (run.xp < run.xpNeed) {
    const left = Math.ceil(run.xpNeed - run.xp);
    if (run.toastCd <= 0) {
      toast(`Not enough EXP. ${left} more to evolve.`, "warn");
      Sound.play("warn");
      run.toastCd = 1.4;
    }
    return;
  }
  evolveNow();
}

function evolveNow() {
  const p = run.player;
  run.xp -= run.xpNeed;
  run.level++;
  run.form = makeForm(run.level, run.seed);
  run.maxHp += 10;
  run.maxEn += 5;
  run.hp = Math.min(run.maxHp, run.hp + 16);
  run.en = run.maxEn;
  run.xpNeed = xpNeedFor(run.level);
  run.stats.evolves++;
  run.stats.bestLevel = Math.max(run.stats.bestLevel, run.level);
  applyFormTrait(run.form.trait);
  run.splitCdMax = Math.max(2.4, run.splitCdMax * 0.995);
  run.evolveT = 2.6;
  run.readyAnnounced = false;
  recomputeSize();

  if (run.level >= 11 && !run.landUnlocked) {
    run.landUnlocked = true;
    run.maxAir = 100;
    run.air = 100;
    toast("Air-breather — swim up out of the lagoon and walk onto land.", "");
  }
  if (run.level >= 16) {
    run.maxAir = 128;
    run.air = Math.max(run.air, run.maxAir);
  }

  if (run.level > save.data.bestLevel) {
    save.data.bestLevel = run.level;
    save.data.bestName = run.form.name;
    save.write();
  }

  Sound.play("evolve");
  burst(p.x, p.y, run.form.pal.accent, 46, 300, 6);
  camera.shake = Math.max(camera.shake, 5);
  showEvolveReveal();
  updateHud(true);
  drawAvatar();
}

function applyFormTrait(tr) {
  if (!tr) return;
  switch (tr.id) {
    case "speed": run.speedMul *= 1.07; break;
    case "vigor": run.maxHp += 12; run.hp += 12; break;
    case "energy": run.energyMul *= 1.18; break;
    case "xp": run.xpMul *= 1.08; break;
    case "split": run.splitCdMax *= 0.88; break;
    case "spikes": run.spikes = true; break;
    case "regen": run.regen += 0.6; break;
  }
}

/* ---------------- damage / death ---------------- */
function damagePlayer(amount, from) {
  const p = run.player;
  if (run.dead || p.invuln > 0) return;
  run.hp -= amount;
  p.invuln = 1.1 + (run.perks.some(pe => pe.id === "invuln") ? 0.3 : 0);
  camera.shake = Math.max(camera.shake, 11);
  Sound.play("hurt");
  const ang = Math.atan2(p.y - from.y, p.x - from.x);
  p.vx += Math.cos(ang) * 280;
  p.vy += Math.sin(ang) * 280;
  burst(p.x, p.y, "#ff6b7a", 16, 220, 5);
  if (run.hp <= 0) die(from);
}

function die(from) {
  if (run.dead) return;
  const p = run.player;
  run.hp = 0;
  run.dead = { t: 0, dur: 2.35, killer: from || null, ox: p.x, oy: p.y };
  run.deaths++;
  Sound.play("death");
  camera.shake = 16;
  burst(p.x, p.y, run.form.pal.accent, 54, 340, 7);
  burst(p.x, p.y, "#ffffff", 22, 180, 4);
  for (const pr of world.preds) {
    if (Math.hypot(pr.x - p.x, pr.y - p.y) < 420) pr.stun = 3.2;
  }
}

function afterDeath() {
  // A consumed life ends the whole journey; Rebirth starts at the microscope.
  run.dead = null;
  finishRun();
}

function applyDeathPerk(perk) {
  switch (perk.id) {
    case "vigor": run.maxHp += 18; run.hp += 18; break;
    case "speed": run.speedMul *= 1.08; break;
    case "energy": run.energyMul *= 1.2; break;
    case "xp": run.xpMul *= 1.10; break;
    case "split": run.splitCdMax *= 0.85; break;
    case "invuln": /* used in damagePlayer */ break;
  }
}

/* ---------------- growth, eating, land ---------------- */
function recomputeSize() {
  const base = radiusFor(run.level);
  const boost = 0.94 + 0.22 * Math.min(1, Math.log2(1 + run.mass) / 7);
  run.player.r = base * boost * (1 + run.sizeTier * 0.035);
}

function addMass(m) {
  if (!run || m <= 0) return;
  run.mass += m;
  run.growth += m;
  let surged = false;
  while (run.growth >= run.growthNeed) {
    run.growth -= run.growthNeed;
    run.growthNeed = Math.round(run.growthNeed * 1.22 + 1);
    run.sizeTier++;
    run.maxHp += 8;
    run.hp = Math.min(run.maxHp, run.hp + 10);
    surged = true;
  }
  recomputeSize();
  if (surged) {
    Sound.play("evolve");
    burst(run.player.x, run.player.y, "#b8ffd9", 22, 170, 4);
    toast("Growth surge — your body is larger and stronger.", "");
  }
}

function xpForFood(f) {
  const gold = f.kind === "gold" || f.kind === "seed";
  const base = 5 + run.level * 1.8;
  const zoneMul = f.medium === "land" ? (landBiomeAt(f.x).danger * 0.9 + 0.35) : zoneAt(f.y).food;
  return base * (gold ? 4 : 1) * zoneMul * run.xpMul;
}

function consumeFood(f) {
  const i = world.foods.indexOf(f);
  if (i < 0) return;
  world.foods.splice(i, 1);
  run.stats.food++;
  run.xp += xpForFood(f);
  addMass(f.mass || 1);
  const isRed = f.kind === "red" || f.kind === "berry";
  const isGold = f.kind === "gold" || f.kind === "seed";
  if (isRed) {
    run.hp = Math.min(run.maxHp, run.hp + 22);
    Sound.play("gold");
    burst(f.x, f.y, "#ff8a9a", 12, 130, 3);
  } else {
    run.en = Math.min(run.maxEn, run.en + (isGold ? 10 : 2.5));
    Sound.play(isGold ? "gold" : "eat");
    burst(f.x, f.y, isGold ? "#ffe08a" : (f.medium === "land" ? "#9dff9d" : "#8affb4"), isGold ? 16 : 6, isGold ? 180 : 100, 3);
  }
  if (run.xp >= run.xpNeed && !run.readyAnnounced) {
    run.readyAnnounced = true;
    Sound.play("ready");
    toast("Evolution ready — press V or tap Evolve.", "");
    updateHud(true);
  }
}

function consumeCreature(pr) {
  if (!pr || pr.dead) return;
  pr.dead = true;
  const i = world.preds.indexOf(pr);
  if (i >= 0) world.preds.splice(i, 1);
  run.stats.kills++;
  run.xp += (pr.mass * 2.4 + 8) * (1 + run.level * 0.02) * run.xpMul;
  addMass(pr.mass * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + pr.mass * 0.35);
  Sound.play("bite");
  burst(pr.x, pr.y, "#ffd0c0", 26, 240, 6);
  camera.shake = Math.max(camera.shake, 5);
  if (run.xp >= run.xpNeed && !run.readyAnnounced) {
    run.readyAnnounced = true;
    Sound.play("ready");
    toast("Evolution ready — press V or tap Evolve.", "");
  }
}

function findEatTarget() {
  const p = run.player;
  const reach = p.r * 1.45 + 46;
  let best = null, bestD = reach, kind = null;
  for (const f of world.foods) {
    if (f.medium !== run.medium) continue;
    const d = Math.hypot(f.x - p.x, f.y - p.y);
    if (d < bestD && (f.x - p.x) * (p.facing || 1) > -p.r * 0.7) { best = f; bestD = d; kind = "food"; }
  }
  for (const pr of world.preds) {
    if (pr.medium !== run.medium || pr.dead || !canPlayerEat(pr, run)) continue;
    const d = Math.hypot(pr.x - p.x, pr.y - p.y);
    if (d < bestD + pr.r * 0.4) { best = pr; bestD = d; kind = "creature"; }
  }
  return { target: best, kind, d: bestD };
}

function updateEating(dt) {
  const p = run.player;
  p.eating = input.eatHeld && !run.dead ? 1 : 0;
  if (!p.eating) { run.eatCharge = 0; run.eatTarget = null; return; }
  const found = findEatTarget();
  run.eatTarget = found.target;
  if (!found.target) {
    run.eatCharge = 0;
    if (Math.random() < dt * 5) {
      const a = (p.facing || 1) > 0 ? 0 : Math.PI;
      world.particles.push({
        x: p.x + Math.cos(a) * p.r * 1.2, y: p.y + rand(-p.r * 0.4, p.r * 0.4),
        vx: Math.cos(a) * 90, vy: rand(-20, 20), life: 0.4, maxLife: 0.4, r: 2, color: run.form.pal.accent
      });
    }
    return;
  }
  const target = found.target;
  const dx = p.x - target.x, dy = p.y - target.y;
  const d = Math.hypot(dx, dy) || 1;
  const pull = found.kind === "creature" ? 260 : 420;
  target.x += dx / d * pull * dt;
  target.y += dy / d * pull * dt;
  if (found.kind === "creature" && target.stun !== undefined) target.stun = Math.max(target.stun, 0.18);
  run.eatCharge += dt;
  const reach = p.r * 1.02 + (target.r || 8) + 4;
  if (d <= reach || run.eatCharge > (found.kind === "creature" ? 0.7 : 0.42)) {
    if (found.kind === "food") consumeFood(target);
    else consumeCreature(target);
    run.eatCharge = 0;
    run.eatTarget = null;
  } else if (run.eatCd === undefined || run.eatCd <= 0) {
    run.eatCd = 0.28;
    Sound.play("eat");
  }
  if (run.eatCd > 0) run.eatCd -= dt;
}

function landStandY(x, r) {
  const g = landGroundAt(x);
  return g === null ? null : g - r * 0.58;
}

/* ---------------- update ---------------- */
function update(dt) {
  if (!run) return;
  resizeTick(dt);

  const p = run.player;
  run.t += dt;
  run.stats.time += dt;
  run.stats.maxDepth = Math.max(run.stats.maxDepth, p.y);
  if (run.toastCd > 0) run.toastCd -= dt;

  // timers
  if (run.bannerT > 0) {
    run.bannerT -= dt;
    if (run.bannerT <= 0) hideBanner();
  }
  if (run.evolveT > 0) {
    run.evolveT -= dt;
    if (run.evolveT <= 0) DOM.evolveReveal.classList.remove("on");
  }

  if (run.dead) {
    run.dead.t += dt;
    world.t += dt;
    if (run.dead.killer && !run.dead.killer.dead) {
      const k = run.dead.killer;
      p.x = lerp(p.x, k.x, dt * 1.8);
      p.y = lerp(p.y, k.y, dt * 1.8);
      p.r = Math.max(6, p.r * (1 - dt * 0.9));
    }
    updateWorldParticlesOnly(dt);
    updateCamera(dt);
    if (run.dead.t >= run.dead.dur) afterDeath();
    return;
  }

  // input intents
  if (input.splitPressed) { input.splitPressed = false; useSplit(); }
  if (input.evolvePressed) { input.evolvePressed = false; tryEvolve(); }

  if (p.invuln > 0) p.invuln -= dt;
  if (run.splitCd > 0) run.splitCd = Math.max(0, run.splitCd - dt);

  // land or water movement
  const landUnlocked = run.landUnlocked;
  const wasMedium = run.medium;
  const onLand = landUnlocked && p.y < -300;
  const speed = speedFor(run.level, run.speedMul);
  const ease = 1 - Math.pow(0.0008, dt);
  if (onLand) {
    run.medium = "land";
    const walk = speed * 0.86;
    p.vx = lerp(p.vx, input.x * walk, 1 - Math.pow(0.00035, dt));
    if (p.onGround && input.y < -0.35) {
      p.vy = -640;
      p.onGround = false;
      Sound.play("jump");
    }
    p.vy += 1500 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const stand = landStandY(p.x, p.r);
    if (stand !== null && p.y >= stand) { p.y = stand; p.vy = 0; p.onGround = true; }
    else p.onGround = false;
    if (stand === null && p.y > -300) { run.medium = "water"; }
    if (Math.abs(p.vx) > 12) p.facing = p.vx > 0 ? 1 : -1;
    p.trail += dt;
    if (p.onGround && Math.abs(p.vx) > 60 && p.trail > 0.11) {
      p.trail = 0;
      world.particles.push({ x: p.x - p.vx * 0.02, y: p.y + p.r * 0.45, vx: -p.vx * 0.08 + rand(-12, 12), vy: rand(-18, -4), life: 0.45, maxLife: 0.45, r: 2.2, color: "#d8c9a0" });
    }
  } else {
    run.medium = "water";
    const targetVx = input.x * speed;
    const targetVy = input.y * speed;
    p.vx = lerp(p.vx, targetVx, ease);
    p.vy = lerp(p.vy, targetVy, ease);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (Math.abs(p.vx) > 12) p.facing = p.vx > 0 ? 1 : -1;
    // the surface is soft until lungs evolve
    if (!landUnlocked && p.y < -300) { p.y = -300; p.vy = Math.max(0, p.vy); }
    p.trail += dt;
    if (p.trail > 0.14 && Math.hypot(p.vx, p.vy) > 40) {
      p.trail = 0;
      world.particles.push({
        x: p.x - p.vx * 0.05, y: p.y - p.vy * 0.05,
        vx: -p.vx * 0.08 + rand(-14, 14), vy: -p.vy * 0.08 + rand(-14, 14),
        life: 0.7, maxLife: 0.7, r: 2.4, color: run.form.pal.accent
      });
    }
  }
  if (p.y > run.stats.maxDepth) run.stats.maxDepth = p.y;

  // surface splash when the medium changes
  if (wasMedium !== run.medium) {
    Sound.setAmbience(run.medium === "land" ? "land" : "water");
    if (Math.abs(p.x) < 700) {
      burst(p.x, -300, "#bffcff", 18, 190, 4);
      Sound.play("zone");
    }
  }

  // air
  if (run.medium === "land") {
    run.stats.landTime += dt;
    run.air = Math.max(0, run.air - (run.level >= 16 ? 2.6 : 4.4) * dt);
    if (run.air <= 0) {
      run.hp -= 8 * dt;
      if (run.hp <= 0) die(null);
      run.airWarn -= dt;
      if (run.airWarn <= 0) { run.airWarn = 2.2; toast("Out of air — return to the water.", "bad"); Sound.play("warn"); }
    }
  } else {
    run.air = Math.min(run.maxAir, run.air + 28 * dt);
    run.airWarn = 0;
  }

  // energy + regen
  run.en = Math.min(run.maxEn, run.en + (5.6 * run.energyMul) * dt);
  if (run.regen > 0) run.hp = Math.min(run.maxHp, run.hp + run.regen * dt);

  // stage + biome / zone announcements
  const st = stageAt(run.level);
  if (st.n !== run.stage) {
    run.stage = st.n;
    Sound.setMusic(st.n);
    if (run.level >= 11) Sound.setAmbience(run.medium === "land" ? "land" : "water");
    showBanner(st.name, `Stage ${st.n} · Level ${run.level}`);
    run.bannerT = 2.8;
    Sound.play("zone");
  }
  if (run.medium === "land") {
    const b = landBiomeAt(p.x);
    if (run.biomeId !== b.id) {
      run.biomeId = b.id;
      Sound.setAmbience(b.id === "cave" ? "cave" : b.id === "forest" ? "forest" : b.id === "mountain" ? "mountain" : "land");
      showBanner(b.name, "Dry land · " + Math.round(Math.abs(p.x) / 10) + " m from the lagoon");
      run.bannerT = 2.6;
      Sound.play("zone");
    }
  } else {
    const zi = zoneIndexAt(p.y);
    if (zi !== run.zoneIdx) {
      run.zoneIdx = zi;
      showBanner(ZONES[zi].name, "Depth " + depthLabel(p.y));
      run.bannerT = 2.6;
      Sound.play("zone");
    }
  }

  // hold to eat
  updateEating(dt);

  // contact with other creatures
  const pStr = playerStrength(run);
  for (const pr of world.preds) {
    if (pr.medium !== run.medium || pr.dead) continue;
    const d = Math.hypot(pr.x - p.x, pr.y - p.y);
    if (d < p.r * 0.76 + pr.r * 0.8) {
      if (pr.stun > 0) continue;
      if (canPlayerEat(pr, run) && input.eatHeld) continue;
      if (run.spikes && canEatPlayerOf(pr, run)) {
        pr.stun = Math.max(pr.stun, 1.4);
        pr.hp -= 12;
        if (pr.hp <= 0) pr.dead = true;
        burst(pr.x, pr.y, "#d8fff0", 10, 150, 3);
        continue;
      }
      if (p.invuln > 0) continue;
      if (canEatPlayerOf(pr, run)) {
        damagePlayer(pr.dmg, pr);
        pr.hitT = 0.45;
      } else if (pr.role === "prey" && pStr > pr.strength * 1.1) {
        pr.stun = Math.max(pr.stun, 0.35);
      } else {
        damagePlayer(Math.max(2, pr.dmg * 0.35), pr);
        pr.hitT = 0.55;
      }
    }
    // clones distract predators
    for (let ci = run.clones.length - 1; ci >= 0; ci--) {
      const cl = run.clones[ci];
      if (Math.hypot(pr.x - cl.x, pr.y - cl.y) < pr.r + cl.r) {
        burst(cl.x, cl.y, cl.form.pal.accent, 20, 200, 4);
        run.clones.splice(ci, 1);
        const wi = world.clones.indexOf(cl);
        if (wi >= 0) world.clones.splice(wi, 1);
        pr.stun = Math.max(pr.stun, 2.6);
        pr.hitT = 0.25;
        Sound.play("split");
        break;
      }
    }
  }
  world.preds = world.preds.filter(pr => !pr.dead);

  updateWorld(dt);
  updateCamera(dt);

  // HUD at ~12 fps
  hudAcc += dt;
  if (hudAcc > 0.08) { hudAcc = 0; updateHud(false); }

  // toast lifetime (UI only)
  if (toastT > 0) {
    toastT -= dt;
    if (toastT <= 0) DOM.toast.classList.remove("on");
  }
}

let hudAcc = 0;

function updateWorldParticlesOnly(dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pa = world.particles[i];
    pa.life -= dt;
    pa.x += pa.vx * dt; pa.y += pa.vy * dt;
    pa.vx *= 0.98; pa.vy *= 0.98;
    if (pa.life <= 0) world.particles.splice(i, 1);
  }
}

function updateCamera(dt) {
  const p = run.player;
  const zoomTarget = run.dead ? camera.zoom * 1.02 : (run.medium === "land" ? zoomFor(run.level) * 0.60 : zoomFor(run.level));
  camera.zoom = lerp(camera.zoom, clamp(zoomTarget, 0.4, 1.2), 1 - Math.pow(0.05, dt));
  const lookX = input.x * 46;
  const lookY = input.y * 30;
  const tx = p.x + lookX;
  const ty = p.y + lookY;
  const k = 1 - Math.pow(0.0009, dt);
  camera.x = lerp(camera.x, tx, k);
  camera.y = lerp(camera.y, ty, k);
  if (camera.shake > 0.2) {
    camera.shake *= Math.pow(0.02, dt);
    camera.shakeT += dt * 46;
  } else camera.shake = 0;
}

/* ---------------- render ---------------- */
function drawBackdrop2D(ts) {
  const t = ts / 1000;
  const c = ctx;
  c.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  if (!run) {
    drawBackdrop(c, menuCam, t);
    drawMenuLife(c, t);
    drawScreenFx(c, t, 0.12);
    return;
  }
  if (run.medium === "land") {
    if (typeof Render3D !== "undefined" && Render3D.active) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, W * renderScale, H * renderScale);
    } else {
      drawLandBackdrop(c, t);
    }
    return;
  }
  drawBackdrop(c, camera, t);
  drawDecor(c, camera, t);
  // world particles and bubbles stay in the painted layer
  for (const b of world.bubbles) {
    c.globalAlpha = clamp(b.life, 0, 1) * 0.8;
    drawBubble(c, b.x, b.y, b.r, t, b.phase);
  }
  c.globalAlpha = 1;
  for (const pa of world.particles) {
    const a = clamp(pa.life / pa.maxLife, 0, 1);
    c.globalAlpha = a;
    c.drawImage(glowSprite(pa.color, 24), pa.x - pa.r * 4, pa.y - pa.r * 4, pa.r * 8, pa.r * 8);
  }
  c.globalAlpha = 1;
  drawScreenFx(c, t, clamp((camera.y + 300) / 5200, 0, 1));
  if (run.hp / run.maxHp < 0.32 && !run.dead) {
    const a = 0.16 + Math.sin(t * 5) * 0.07;
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.72);
    g.addColorStop(0, "rgba(255,40,60,0)");
    g.addColorStop(1, `rgba(255,40,60,${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
}

function render(ts) {
  if (typeof Render3D !== "undefined" && Render3D.active) {
    try {
      drawBackdrop2D(ts);
      Render3D.render(ts);
      return;
    }
    catch (e) { console.error("3D render failed", e && e.stack ? e.stack : e); Render3D.fail(e && e.message ? e.message : String(e)); }
  }
  const t = ts / 1000;
  const c = ctx;
  c.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";

  if (!run) {
    drawBackdrop(c, menuCam, t);
    drawMenuLife(c, t);
    drawScreenFx(c, t, 0.12);
    return;
  }

  const shakeX = camera.shake ? Math.cos(camera.shakeT) * camera.shake : 0;
  const shakeY = camera.shake ? Math.sin(camera.shakeT * 1.3) * camera.shake : 0;

  if (run.medium === "land") {
    drawLandBackdrop(c, t);
  } else {
    drawBackdrop(c, camera, t);
    c.save();
    c.translate(W / 2 + shakeX, H / 2 + shakeY);
    c.scale(camera.zoom, camera.zoom);
    c.translate(-camera.x, -camera.y);
    drawDecor(c, camera, t);
    c.restore();
  }

  c.save();
  c.translate(W / 2 + shakeX, H / 2 + shakeY);
  c.scale(camera.zoom, camera.zoom);
  c.translate(-camera.x, -camera.y);

  drawWorldEntities(c, camera, t);

  // player
  const p = run.player;
  if (!run.dead) {
    const alpha = p.invuln > 0 ? (Math.sin(t * 22) > 0 ? 0.45 : 1) : 1;
    c.globalAlpha = alpha;
    drawForm(c, run.form, p.x, p.y, p.r, t, p.facing, { phase: p.x * 0.01 });
    c.globalAlpha = 1;
    if (run.splitCd > 0) {
      c.strokeStyle = "rgba(160,240,255,.18)";
      c.lineWidth = 2 / camera.zoom;
      c.beginPath(); c.arc(p.x, p.y, p.r * 1.7, 0, TAU * (1 - run.splitCd / run.splitCdMax)); c.stroke();
    }
  } else {
    // dissolving silhouette
    c.globalAlpha = clamp(1 - run.dead.t / run.dead.dur, 0, 1) * 0.6;
    drawForm(c, run.form, p.x, p.y, p.r * (1 - run.dead.t * 0.12), t, p.facing, { phase: p.x * 0.01 });
    c.globalAlpha = 1;
  }
  c.restore();

  drawScreenFx(c, t, clamp((camera.y + 300) / 5200, 0, 1));

  // low-health edge pulse
  if (run.hp / run.maxHp < 0.32 && !run.dead) {
    const a = 0.16 + Math.sin(t * 5) * 0.07;
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.72);
    g.addColorStop(0, "rgba(255,40,60,0)");
    g.addColorStop(1, `rgba(255,40,60,${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
}

function drawMenuLife(c, t) {
  // foreground reef dressing on the right
  c.save();
  c.globalAlpha = 0.85;
  c.drawImage(ART.rock100, W * 0.72, H * 0.62, 520, 520);
  c.globalAlpha = 0.8;
  c.drawImage(ART.kelp201, W * 0.60, H * 0.50, 300, 520);
  c.drawImage(ART.kelp202, W * 0.93, H * 0.44, 260, 500);
  c.globalAlpha = 1;
  for (let i = 0; i < 10; i++) {
    const bx = W * 0.62 + ((i * 97 + t * 9) % 460);
    const by = H * 0.95 - ((i * 61 + t * 14) % 420);
    drawBubble(c, bx, by, 2 + (i % 3) * 2, t, i);
  }
  c.restore();
  // A calm paramecium and drifting food on the right of the menu
  const x = W * 0.735 + Math.sin(t * 0.4) * 18;
  const y = H * 0.41 + Math.cos(t * 0.32) * 12;
  const form = { pal: FORM_PALETTES[0], shape: "microbe", tier: 1 };
  c.save();
  c.globalAlpha = 0.9;
  drawForm(c, form, x, y, 74, t, 1, { phase: 0.5 });
  for (let i = 0; i < 9; i++) {
    const a = i * 1.83 + t * 0.24;
    const rr = 190 + (i % 4) * 34;
    const fx = x + Math.cos(a) * rr;
    const fy = y + Math.sin(a * 1.1) * rr * 0.62;
    drawFood(c, { x: fx, y: fy, r: i % 5 === 0 ? 9 : 6.5, kind: i % 5 === 0 ? "gold" : "green", phase: a }, t);
  }
  c.restore();
  c.globalAlpha = 1;
}

/* ---------------- loop ---------------- */
function loop(ts) {
  if (frozen) { rafId = null; return; }
  rafId = requestAnimationFrame(loop);
  if (!lastT) lastT = ts;
  let dt = (ts - lastT) / 1000;
  lastT = ts;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0;

  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fpsValue = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }

  if (run && curScreen === "game" && !paused) update(dt);
  else if (run && curScreen === "pause") {
    // keep the scene alive under the pause panel
    world.t += dt * 0.2;
  }

  render(ts);
}

function renderOnce() {
  try { render(performance.now()); } catch (e) { /* before art ready */ }
}

function freezeGame() {
  frozen = true;
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  renderOnce();
}
function resumeGameLoop() {
  if (!frozen) return;
  frozen = false;
  lastT = 0;
  rafId = requestAnimationFrame(loop);
}
