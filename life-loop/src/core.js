/* ============================================================
   LIFE LOOP — ENDLESS EVOLUTION
   core: helpers, save, sound, layout, screens, input
   ============================================================ */
"use strict";

const W = 1280, H = 720;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const TAU = Math.PI * 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, y, seed) {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (seed | 0) * 1442695041;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function hexToRgb(hex) {
  if (typeof hex !== "string") return [255, 0, 255];
  const str = hex.trim();
  if (str.startsWith("rgb")) {
    const m = str.match(/[\d.]+/g);
    if (m && m.length >= 3) return [+m[0], +m[1], +m[2]];
  }
  const n = parseInt(str.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function shade(hex, amt) {
  let [r, g, b] = hexToRgb(hex);
  r = clamp(Math.round(r + amt), 0, 255);
  g = clamp(Math.round(g + amt), 0, 255);
  b = clamp(Math.round(b + amt), 0, 255);
  return `rgb(${r},${g},${b})`;
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/* ---------------- save ---------------- */
const SAVE_KEY = "lifeLoop.endless.v1";
const save = {
  data: { bestLevel: 1, bestName: "", runs: 0, ends: 0, sound: true },
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) Object.assign(this.data, JSON.parse(raw));
    } catch (e) { /* private mode */ }
  },
  write() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
  }
};
save.load();

/* ---------------- DOM ---------------- */
const DOM = {
  stage: $("stage"), canvas: $("game"), gl: $("gl"), avatar: $("avatar"),
  hud: $("hud"), controls: $("controls"),
  zoneName: $("zoneName"), formName: $("formName"), formLv: $("formLv"),
  xpLine: $("xpLine"), xpMini: $("xpMini"), goalChip: $("goalChip"),
  goalText: $("goalText"), goalPct: $("goalPct"),
  hpFill: $("hpFill"), enFill: $("enFill"), expFill: $("expFill"),
  hpVal: $("hpVal"), enVal: $("enVal"), expVal: $("expVal"),
  joy: $("joy"), joyKnob: $("joyKnob"),
  splitBtn: $("splitBtn"), evolveBtn: $("evolveBtn"), evolveCost: $("evolveCost"), eatBtn: $("eatBtn"),
  growthMini: $("growthMini"), growthVal: $("growthVal"), stageLine: $("stageLine"),
  airRow: $("airRow"), airFill: $("airFill"), airVal: $("airVal"),
  settingsBtn: $("settingsBtn"), soundBtn: $("soundBtn"), pauseBtn: $("pauseBtn"),
  screens: {
    start: $("scr-start"), howto: $("scr-howto"),
    pause: $("scr-pause"), gameover: $("scr-gameover")
  },
  pauseForm: $("pauseForm"), pauseSub: $("pauseSub"), pauseXp: $("pauseXp"),
  pauseNext: $("pauseNext"), pauseDepth: $("pauseDepth"), pauseZone: $("pauseZone"),
  pauseDeaths: $("pauseDeaths"), pausePerks: $("pausePerks"),
  goForm: $("goForm"), goLevel: $("goLevel"), goDepth: $("goDepth"),
  goZone: $("goZone"), goBest: $("goBest"), goBestName: $("goBestName"),
  goPerks: $("goPerks"), goPerksList: $("goPerksList"), goPips: $("goPips"),
  bestLine: $("bestLine"), statRuns: $("statRuns"), statDeaths: $("statDeaths"),
  evolveReveal: $("evolveReveal"), revealAvatar: $("revealAvatar"),
  revealName: $("revealName"), revealLv: $("revealLv"), revealTrait: $("revealTrait"),
  zoneBanner: $("zoneBanner"), toast: $("toast"), rotate: $("rotate")
};

let ctx = DOM.canvas.getContext("2d", { alpha: true });

/* ---------------- sound ---------------- */
const Sound = {
  ctx: null, master: null, soundOn: save.data.sound !== false,
  ambient: null,
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.soundOn ? 0.5 : 0;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  },
  setSound(on) {
    this.soundOn = !!on;
    save.data.sound = this.soundOn;
    save.write();
    if (this.master) this.master.gain.value = this.soundOn ? 0.5 : 0;
    updateSoundUi();
  },
  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || !this.soundOn) return;
    const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.16, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, freq) {
    if (!this.ctx || !this.soundOn) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq || 900;
    const g = this.ctx.createGain(); g.gain.value = vol || 0.1;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  },
  setAmbience(mode) {
    this.ensure();
    if (!this.ctx) return;
    if (this.ambMode === mode && this.ambient) return;
    this.stopAmbience();
    this.ambMode = mode;
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * 2.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2 * (1 - Math.abs(i / len - 0.5) * 0.4);
    }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = mode === "forest" ? 760 : mode === "mountain" ? 420 : mode === "land" ? 560 : mode === "cave" ? 190 : 980;
    f.Q.value = mode === "water" ? 0.7 : 0.4;
    const g = ctx.createGain();
    g.gain.value = mode === "land" || mode === "forest" || mode === "mountain" ? 0.028 : mode === "cave" ? 0.022 : 0.04;
    const lfo = ctx.createOscillator(); lfo.frequency.value = mode === "land" ? 0.11 : 0.19;
    const lg = ctx.createGain(); lg.gain.value = mode === "cave" ? 0.006 : 0.012;
    lfo.connect(lg); lg.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(); lfo.start();
    this.ambient = { src, f, g, lfo, lg };
  },
  stopAmbience() {
    if (!this.ambient) { this.ambMode = null; return; }
    try { this.ambient.src.stop(); this.ambient.lfo.stop(); } catch (e) {}
    try { this.ambient.g.disconnect(); } catch (e) {}
    this.ambient = null; this.ambMode = null;
  },
  setMusic(stage) {
    this.ensure();
    if (!this.ctx) return;
    if (this.musicStage === stage && this.musicTimer) return;
    this.stopMusic();
    this.musicStage = stage;
    this.musicStep = 0;
    this.musicTimer = setInterval(() => this.musicTick(stage), 470);
  },
  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null; this.musicStage = 0;
  },
  musicTick(stage) {
    if (!this.soundOn || !this.ctx || this.ctx.state !== "running") return;
    const scales = [[0, 3, 7, 10], [0, 2, 5, 7], [0, 4, 7, 11], [0, 3, 5, 7], [0, 2, 4, 7], [0, 5, 7, 12]];
    const roots = [196, 174.6, 220, 164.8, 146.8, 130.8];
    const sc = scales[Math.min(5, Math.max(0, stage - 1))];
    const root = roots[Math.min(5, Math.max(0, stage - 1))];
    const step = this.musicStep++;
    const n = root * Math.pow(2, sc[step % sc.length] / 12);
    this.tone(n, 0.5, stage >= 4 ? "triangle" : "sine", stage >= 4 ? 0.022 : 0.03, n * 1.004);
    if (step % 4 === 0) this.tone(root / 2, 1.1, "triangle", 0.018, root / 2);
    if (step % 8 === 4 && stage >= 4) this.tone(n * 2, 0.18, "square", 0.008, n * 2);
  },
  play(name) {
    if (!this.soundOn) return;
    this.ensure();
    if (!this.ctx) return;
    switch (name) {
      case "eat": this.tone(620 + Math.random() * 80, 0.09, "triangle", 0.10, 900); break;
      case "gold": this.tone(760, 0.1, "square", 0.07, 1180); this.tone(1120, 0.14, "sine", 0.08, 1500, 0.05); break;
      case "hurt": this.tone(150, 0.22, "sawtooth", 0.15, 62); this.noise(0.16, 0.08, 500); break;
      case "split": this.tone(340, 0.16, "sine", 0.11, 780); this.noise(0.12, 0.06, 1800); break;
      case "evolve": [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.34, "triangle", 0.09, f * 1.01, i * 0.09)); break;
      case "death": this.tone(220, 0.6, "sawtooth", 0.16, 45); this.noise(0.8, 0.12, 420); break;
      case "zone": this.tone(330, 0.5, "sine", 0.07, 440); this.tone(495, 0.6, "sine", 0.05, 660, 0.12); break;
      case "ui": this.tone(520, 0.06, "triangle", 0.08, 700); break;
      case "ready": this.tone(880, 0.12, "sine", 0.07, 1100); this.tone(1320, 0.18, "sine", 0.05, 1400, 0.1); break;
      case "warn": this.tone(200, 0.15, "square", 0.07, 160); break;
      case "jump": this.tone(260, 0.12, "triangle", 0.07, 520); break;
      case "bite": this.tone(120, 0.14, "sawtooth", 0.10, 70); this.noise(0.1, 0.06, 900); break;
    }
  }
};

function updateSoundUi() {
  const pbtn = document.getElementById("pauseSoundBtn");
  if (pbtn) pbtn.textContent = Sound.soundOn ? "SOUND ON" : "SOUND OFF";
  if (!DOM.soundBtn) return;
  DOM.soundBtn.classList.toggle("off", !Sound.soundOn);
  DOM.soundBtn.innerHTML = Sound.soundOn
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16.5 8.5a5 5 0 010 7"/><path d="M19 6a8.5 8.5 0 010 12"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16 9l5 6M21 9l-5 6"/></svg>`;
}

/* ---------------- screen / layout state ---------------- */
let curScreen = "start";
let paused = true;
let stageScale = 1;
let renderScale = 1;
let isPortrait = false;
let rotateDismissed = false;
let rotateAutoResume = false;
let lastT = 0;
let fpsAcc = 0, fpsN = 0, fpsValue = 60;
let debugPixelScale = 1;

function setScreen(name) {
  curScreen = name;
  for (const k in DOM.screens) DOM.screens[k].classList.toggle("on", k === name);
  const inGame = name === "game";
  DOM.hud.classList.toggle("hidden", name === "start" || name === "howto" || name === "gameover");
  DOM.controls.classList.toggle("on", inGame);
  paused = name !== "game";
  if (name === "start") refreshStartStats();
}

function refreshStartStats() {
  if (DOM.bestLine) {
    DOM.bestLine.textContent = save.data.bestLevel > 1
      ? `Best form: Lv. ${save.data.bestLevel} ${save.data.bestName}`
      : "Best form: none yet";
  }
  if (DOM.statRuns) DOM.statRuns.textContent = save.data.runs;
  if (DOM.statDeaths) DOM.statDeaths.textContent = save.data.ends;
}

function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const s = Math.min(vw / W, vh / H);
  stageScale = s;
  const offX = Math.round((vw - W * s) / 2);
  const offY = Math.round((vh - H * s) / 2);
  DOM.stage.style.transform = `translate(${offX}px, ${offY}px) scale(${s})`;
  document.body.classList.toggle("compact", s < 0.72);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderScale = clamp(s * dpr * debugPixelScale, 0.4, 2.25);
  DOM.canvas.width = Math.round(W * renderScale);
  DOM.canvas.height = Math.round(H * renderScale);
  ctx = DOM.canvas.getContext("2d", { alpha: false });
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  if (typeof Render3D !== "undefined" && Render3D.ready) Render3D.resize(W, H, s);

  isPortrait = vh > vw * 1.02;
  if (!isPortrait) rotateDismissed = false;
  const wantRotate = isPortrait && !rotateDismissed;
  DOM.rotate.classList.toggle("on", wantRotate);
  if (wantRotate) {
    if (curScreen === "game" && !paused) {
      paused = true;
      rotateAutoResume = true;
    }
  } else if (rotateAutoResume) {
    rotateAutoResume = false;
    if (curScreen === "game") paused = false;
  }
  if (typeof renderOnce === "function") renderOnce();
}

function dismissRotate() {
  rotateDismissed = true;
  layout();
  toast("Playing in portrait. Sideways is the roomier view.", "");
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      if (!el.requestFullscreen) { toast("Full screen is not available in this browser.", "warn"); return; }
      await el.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
    Sound.play("ui");
  } catch (e) {
    toast("Full screen was blocked by the browser.", "warn");
  }
}

/* ---------------- toast ---------------- */
let toastT = 0;
function toast(text, kind) {
  DOM.toast.textContent = text;
  DOM.toast.className = "on" + (kind ? " " + kind : "");
  toastT = 2.6;
}

/* ---------------- input ---------------- */
const input = {
  keys: new Set(),
  joyActive: false, joyId: null, joyX: 0, joyY: 0,
  x: 0, y: 0,
  splitPressed: false, evolvePressed: false, eatHeld: false
};

function recomputeInput() {
  if (input.joyActive) {
    input.x = input.joyX;
    input.y = input.joyY;
  } else {
    const k = input.keys;
    const left = k.has("ArrowLeft") || k.has("KeyA");
    const right = k.has("ArrowRight") || k.has("KeyD");
    const up = k.has("ArrowUp") || k.has("KeyW");
    const down = k.has("ArrowDown") || k.has("KeyS");
    input.x = (right ? 1 : 0) - (left ? 1 : 0);
    input.y = (down ? 1 : 0) - (up ? 1 : 0);
  }
  const len = Math.hypot(input.x, input.y);
  if (len > 1) { input.x /= len; input.y /= len; }
}

function bindKeyboard() {
  window.addEventListener("keydown", (e) => {
    const c = e.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Enter"].includes(c)) e.preventDefault();
    if (e.repeat) return;
    Sound.ensure();
    input.keys.add(c);
    recomputeInput();

    if (c === "Space") { input.splitPressed = true; }
    if (c === "KeyE") { input.eatHeld = true; }
    if (c === "KeyV") { input.evolvePressed = true; }
    if (c === "KeyM") Sound.setSound(!Sound.soundOn);
    if (c === "KeyF") toggleFullscreen();
    if (c === "Escape" || c === "KeyP") {
      if (typeof closePanel === "function" && closePanel()) return;
      if (curScreen === "game") pauseGame();
      else if (curScreen === "pause") resumeGame();
      else if (curScreen === "howto") setScreen("start");
      else if (curScreen === "start" && DOM.rotate.classList.contains("on")) dismissRotate();
    }
    if (c === "Enter") {
      if (DOM.rotate.classList.contains("on")) dismissRotate();
      else if (curScreen === "start" || curScreen === "gameover") startGame();
      else if (curScreen === "pause") resumeGame();
      else if (curScreen === "howto") startGame();
    }
    if (c === "KeyR" && (curScreen === "pause" || curScreen === "gameover")) startGame();
  });
  window.addEventListener("keyup", (e) => {
    input.keys.delete(e.code);
    if (e.code === "KeyE") input.eatHeld = false;
    recomputeInput();
  });
  window.addEventListener("blur", () => {
    input.keys.clear();
    input.eatHeld = false;
    if (input.joyActive) resetJoystick();
    else recomputeInput();
  });
}

function bindJoystick() {
  const joy = DOM.joy, knob = DOM.joyKnob;
  const set = (e) => {
    const r = joy.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = r.width * 0.30;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    input.joyX = dx / max; input.joyY = dy / max;
    const l = Math.hypot(input.joyX, input.joyY);
    if (l > 1) { input.joyX /= l; input.joyY /= l; }
    recomputeInput();
  };
  joy.addEventListener("pointerdown", (e) => {
    e.preventDefault(); e.stopPropagation();
    Sound.ensure();
    input.joyActive = true; input.joyId = e.pointerId;
    try { joy.setPointerCapture(e.pointerId); } catch (err) {}
    set(e);
  });
  joy.addEventListener("pointermove", (e) => {
    if (!input.joyActive || e.pointerId !== input.joyId) return;
    e.preventDefault();
    set(e);
  });
  const end = (e) => {
    if (!input.joyActive || (e && e.pointerId !== input.joyId)) return;
    resetJoystick();
  };
  joy.addEventListener("pointerup", end);
  joy.addEventListener("pointercancel", end);
  joy.addEventListener("pointerleave", (e) => { if (input.joyActive && !e.buttons) end(e); });
}

function resetJoystick() {
  input.joyActive = false; input.joyId = null;
  input.joyX = 0; input.joyY = 0;
  DOM.joyKnob.style.transform = "translate(-50%, -50%)";
  recomputeInput();
}

function bindButtons() {
  DOM.splitBtn.addEventListener("click", (e) => { e.stopPropagation(); Sound.ensure(); useSplit(); });
  DOM.evolveBtn.addEventListener("click", (e) => { e.stopPropagation(); Sound.ensure(); tryEvolve(); });
  if (DOM.eatBtn) {
    const stopEat = () => { input.eatHeld = false; DOM.eatBtn.classList.remove("held"); };
    DOM.eatBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); Sound.ensure();
      input.eatHeld = true; DOM.eatBtn.classList.add("held");
      try { DOM.eatBtn.setPointerCapture(e.pointerId); } catch (err) {}
    });
    DOM.eatBtn.addEventListener("pointerup", stopEat);
    DOM.eatBtn.addEventListener("pointercancel", stopEat);
    DOM.eatBtn.addEventListener("lostpointercapture", stopEat);
    window.addEventListener("pointerup", stopEat);
  }
  DOM.pauseBtn.addEventListener("click", () => { Sound.ensure(); pauseGame(); });
  DOM.soundBtn.addEventListener("click", () => { Sound.ensure(); Sound.setSound(!Sound.soundOn); Sound.play("ui"); });
  DOM.settingsBtn.addEventListener("click", () => { Sound.ensure(); pauseGame(); });

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    Sound.ensure(); Sound.play("ui");
    const act = el.dataset.act;
    if (act === "play") startGame();
    else if (act === "sound") { Sound.setSound(!Sound.soundOn); Sound.play("ui"); }
    else if (act === "fullscreen") toggleFullscreen();
    else if (act === "howto") setScreen("howto");
    else if (act === "back") setScreen("start");
    else if (act === "resume") resumeGame();
    else if (act === "restart") startGame();
    else if (act === "menu") quitToMenu();
    else if (act === "dismiss-rotate") dismissRotate();
  });

  window.addEventListener("resize", layout);
  window.addEventListener("orientationchange", () => setTimeout(layout, 120));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && curScreen === "game") pauseGame(true);
  });
}

function pauseGame(silent) {
  if (curScreen !== "game") return;
  setScreen("pause");
  paused = true;
  Sound.setTension && Sound.setTension(0);
  updatePauseUi();
  if (!silent) Sound.play("ui");
}
function resumeGame() {
  if (curScreen !== "pause") return;
  setScreen("game");
  paused = false;
  Sound.ensure();
  Sound.play("ui");
}
function quitToMenu() {
  run = null;
  paused = true;
  hideBanner();
  DOM.evolveReveal.classList.remove("on");
  setScreen("start");
  refreshStartStats();
  renderOnce();
}
function closePanel() {
  return false;
}

/* small UI helpers */
function hideBanner() { DOM.zoneBanner.classList.remove("on"); }
function showBanner(title, sub) {
  DOM.zoneBanner.querySelector("b").textContent = title;
  DOM.zoneBanner.querySelector("span").textContent = sub;
  DOM.zoneBanner.classList.add("on");
}
function updatePauseUi() {
  if (!run) return;
  const z = zoneAt(run.player.y);
  DOM.pauseForm.textContent = run.form.name;
  DOM.pauseSub.textContent = `Level ${run.level} · ${depthLabel(run.player.y)} · ${z.name}`;
  DOM.pauseXp.textContent = `${Math.floor(run.xp)} / ${run.xpNeed}`;
  DOM.pauseNext.textContent = `Next: Level ${run.level + 1}`;
  DOM.pauseDepth.textContent = depthLabel(run.player.y);
  DOM.pauseZone.textContent = run.medium === "land" ? landBiomeAt(run.player.x).name : z.name;
  DOM.pauseDeaths.textContent = run.mass.toFixed(1);
  const pst = stageAt(run.level);
  DOM.pausePerks.textContent = `Stage ${pst.n} · ${run.medium === "land" ? "Land" : "Water"}`;
}
