/* ============================================================
   UI — HUD, avatar, evolution reveal, boot, test API
   ============================================================ */

function fmt(n) {
  n = Math.floor(n);
  if (n >= 100000) return Math.round(n / 1000) + "k";
  if (n >= 10000) return (n / 1000).toFixed(1) + "k";
  return String(n);
}

function resizeTick() {}

function updateHud(force) {
  if (!run) return;
  const p = run.player;
  const hpPct = clamp(run.hp / run.maxHp, 0, 1) * 100;
  const enPct = clamp(run.en / run.maxEn, 0, 1) * 100;
  const xpPct = clamp(run.xp / run.xpNeed, 0, 1) * 100;
  const ready = run.xp >= run.xpNeed;

  DOM.hpFill.style.width = hpPct + "%";
  DOM.enFill.style.width = enPct + "%";
  DOM.expFill.style.width = xpPct + "%";
  DOM.hpVal.textContent = Math.ceil(Math.max(0, run.hp));
  DOM.enVal.textContent = Math.ceil(run.en);
  DOM.expVal.textContent = `${fmt(run.xp)}/${fmt(run.xpNeed)}`;

  DOM.formName.textContent = run.form.name;
  DOM.formLv.textContent = "Lv. " + run.level;
  const land = run.medium === "land";
  DOM.zoneName.textContent = land
    ? `${landBiomeAt(p.x).name} · Land`
    : `${depthLabel(p.y)} · ${zoneAt(p.y).name}`;
  DOM.xpLine.innerHTML = ready
    ? `<b style="color:#ffe9b0">READY TO EVOLVE</b> <span>· Level ${run.level + 1} awaits</span>`
    : `XP: ${fmt(run.xp)} / ${fmt(run.xpNeed)} <span>(Next: Level ${run.level + 1})</span>`;
  DOM.xpMini.style.width = xpPct + "%";

  const growthPct = clamp(run.growth / run.growthNeed, 0, 1) * 100;
  if (DOM.growthMini) DOM.growthMini.style.width = growthPct + "%";
  if (DOM.growthVal) DOM.growthVal.textContent = run.mass < 10 ? run.mass.toFixed(1) : Math.round(run.mass) + "";
  const st = stageAt(run.level);
  if (DOM.stageLine) DOM.stageLine.textContent = `Stage ${st.n} · ${st.name}`;
  if (DOM.airRow) {
    DOM.airRow.style.display = land ? "flex" : "none";
    if (DOM.airFill) DOM.airFill.style.width = clamp(run.air / run.maxAir, 0, 1) * 100 + "%";
    if (DOM.airVal) DOM.airVal.textContent = Math.ceil(run.air);
    if (DOM.airRow) DOM.airRow.classList.toggle("low", run.air < run.maxAir * 0.28);
  }
  if (DOM.eatBtn) {
    DOM.eatBtn.classList.toggle("noTarget", !run.eatTarget);
    DOM.eatBtn.classList.toggle("hasTarget", !!run.eatTarget);
  }

  DOM.goalChip.classList.toggle("ready", ready);
  DOM.goalText.textContent = ready ? "Evolve now"
    : (land && run.air < run.maxAir * 0.3 ? "Breath low — find water"
    : (run.level === 10 && !run.landUnlocked ? "Evolve to leave water" : "Hold EAT to feed"));
  DOM.goalPct.textContent = ready ? "100%" : Math.floor(xpPct) + "%";

  DOM.evolveBtn.classList.toggle("ready", ready);
  DOM.evolveBtn.style.setProperty("--p", ready ? 100 : xpPct.toFixed(1));
  DOM.evolveCost.textContent = ready ? "READY" : fmt(Math.max(0, run.xpNeed - run.xp)) + " XP";

  const cdFrac = run.splitCd > 0 ? run.splitCd / run.splitCdMax : 0;
  DOM.splitBtn.classList.toggle("cooling", cdFrac > 0.02);
  DOM.splitBtn.style.setProperty("--cd", cdFrac.toFixed(3));
}

function drawAvatar() {
  if (!DOM.avatar) return;
  const c = DOM.avatar.getContext("2d");
  const w = DOM.avatar.width, h = DOM.avatar.height;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  const t = performance.now() / 1000;
  const form = run ? run.form : { pal: FORM_PALETTES[0], shape: "microbe", tier: 1 };
  const pal = form.pal;
  // soft inner backdrop
  const bg = c.createRadialGradient(w * 0.42, h * 0.36, 4, w / 2, h / 2, w * 0.55);
  bg.addColorStop(0, rgba(pal.accent, 0.30));
  bg.addColorStop(0.7, rgba(pal.dark, 0.35));
  bg.addColorStop(1, "rgba(3,18,24,.55)");
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  drawForm(c, form, w / 2, h / 2 + 4, w * 0.30, t, 1, { phase: 0.8 });
}

function showEvolveReveal() {
  hideBanner();
  DOM.revealName.textContent = run.form.name;
  DOM.revealLv.textContent = "Level " + run.level + " · " + run.form.shape;
  DOM.revealTrait.innerHTML = `<b>${run.form.trait.name}.</b> ${run.form.trait.desc}`;
  const c = DOM.revealAvatar.getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, DOM.revealAvatar.width, DOM.revealAvatar.height);
  drawForm(c, run.form, DOM.revealAvatar.width / 2, DOM.revealAvatar.height / 2, 70, performance.now() / 1000, 1, { phase: 1.2 });
  DOM.evolveReveal.classList.add("on");
  DOM.evolveReveal.style.animation = "none";
  void DOM.evolveReveal.offsetWidth;
  DOM.evolveReveal.style.animation = "";
}

/* ---------------- boot ---------------- */
function init() {
  initArt();
  if (typeof Render3D !== "undefined") Render3D.init();
  layout();
  updateSoundUi();
  bindKeyboard();
  bindJoystick();
  bindButtons();
  refreshStartStats();
  drawAvatar();
  // warm the backdrop behind the menu
  renderOnce();
  rafId = requestAnimationFrame(loop);
}

/* ============================================================
   TEST / DEBUG API
   ============================================================ */
const LifeLoop = {
  version: "2.0.0",
  start: startGame,
  get screen() { return curScreen; },
  get fps() { return fpsValue; },
  state() {
    if (!run) return null;
    return {
      screen: curScreen, level: run.level, form: run.form.name, shape: run.form.shape,
      x: run.player.x, y: run.player.y, r: run.player.r,
      hp: run.hp, maxHp: run.maxHp, en: run.en, maxEn: run.maxEn,
      xp: run.xp, xpNeed: run.xpNeed, deaths: run.deaths,
      mass: run.mass, growth: run.growth, growthNeed: run.growthNeed, sizeTier: run.sizeTier,
      medium: run.medium, stage: stageAt(run.level).n, air: run.air, maxAir: run.maxAir,
      landUnlocked: run.landUnlocked, eating: !!run.eatTarget,
      zone: run.medium === "land" ? landBiomeAt(run.player.x).name : zoneAt(run.player.y).name,
      depth: Math.round(run.player.y),
      foods: world.foods.length, preds: world.preds.length, clones: run.clones.length,
      particles: world.particles.length, perks: run.perks.map(p => p.id),
      splitCd: run.splitCd, dead: !!run.dead, deadT: run.dead ? run.dead.t : 0,
      paused, frozen, zoom: camera.zoom, camX: camera.x, camY: camera.y,
      stats: { ...run.stats }, screen2: curScreen, best: save.data.bestLevel
    };
  },
  debug: {
    freeze() { freezeGame(); },
    setScale(v) { debugPixelScale = clamp(v || 1, 0.35, 1); layout(); renderOnce(); },
    resume() { resumeGameLoop(); },
    renderOnce() { renderOnce(); },
    step(dt, n) {
      if (!run || paused) return;
      const d = dt || 1 / 60;
      const count = n || 1;
      for (let i = 0; i < count; i++) update(d);
    },
    addXp(n) {
      if (!run) return;
      run.xp += n === undefined ? run.xpNeed : n;
      updateHud(true);
    },
    evolve() {
      if (!run) return;
      if (run.xp < run.xpNeed) run.xp = run.xpNeed;
      evolveNow();
    },
    damage(n) {
      if (!run) return;
      damagePlayer(n === undefined ? 25 : n, { x: run.player.x + 40, y: run.player.y });
    },
    kill() {
      if (!run) return;
      run.player.invuln = 0;
      run.hp = 1;
      damagePlayer(5, { x: run.player.x + 10, y: run.player.y });
    },
    god(on) {
      if (!run) return;
      run.player.invuln = on === false ? 0 : 1e9;
    },
    setHp(n) { if (run) { run.hp = n; updateHud(true); } },
    setEnergy(n) { if (run) { run.en = n; updateHud(true); } },
    setLevel(n) {
      if (!run) return;
      run.level = Math.max(1, n | 0);
      run.form = makeForm(run.level, run.seed);
      run.xp = 0;
      run.xpNeed = xpNeedFor(run.level);
      run.maxHp = 100 + (run.level - 1) * 10;
      run.hp = run.maxHp;
      run.splitCdMax = 5.4;
      if (run.level >= 11) run.landUnlocked = true;
      recomputeSize();
      updateHud(true);
      drawAvatar();
    },
    gotoLand(x) {
      if (!run) return;
      run.landUnlocked = true;
      const px = x === undefined ? 700 : x;
      const g = landGroundAt(px);
      run.medium = "land";
      run.player.x = px;
      run.player.y = (g === null ? -300 : g) - run.player.r * 0.58;
      run.player.vx = 0; run.player.vy = 0;
      camera.x = px; camera.y = run.player.y;
      world.foods.length = 0; world.preds.length = 0;
      for (let i = 0; i < 26; i++) spawnFood();
      for (let i = 0; i < 6; i++) spawnPred();
      showBanner(landBiomeAt(px).name, "Land · ahead of the lagoon");
      run.bannerT = 2.4;
      updateHud(true);
    },
    gotoDepth(y) {
      if (!run) return;
      run.player.y = y;
      run.player.x = 0;
      camera.y = y; camera.x = 0;
      run.zoneIdx = zoneIndexAt(y);
      world.foods.length = 0; world.preds.length = 0;
      for (let i = 0; i < 34; i++) spawnFood();
      for (let i = 0; i < 7; i++) spawnPred();
      showBanner(zoneAt(y).name, "Depth " + depthLabel(y));
      run.bannerT = 2.4;
      updateHud(true);
    },
    moveTo(x, y) {
      if (!run) return;
      run.player.x = x; run.player.y = y;
      camera.x = x; camera.y = y;
      run.zoneIdx = zoneIndexAt(y);
      world.foods.length = 0; world.preds.length = 0;
      for (let i = 0; i < 30; i++) spawnFood();
      for (let i = 0; i < 5; i++) spawnPred();
    },
    spawnFood(kind) { spawnFood(kind || "green"); },
    spawnPred(type) { spawnPred(type || "virus"); },
    clearPreds() { world.preds.length = 0; },
    split() { useSplit(); },
    hurt(n) { this.damage(n); },
    save() { return { ...save.data }; },
    resetSave() {
      save.data = { bestLevel: 1, bestName: "", runs: 0, ends: 0, sound: save.data.sound };
      save.write();
      refreshStartStats();
    },
    world() { return { foods: world.foods.length, preds: world.preds.length, decor: world.decor.size, bubbles: world.bubbles.length }; }
  }
};
window.LifeLoop = LifeLoop;

/* go */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
