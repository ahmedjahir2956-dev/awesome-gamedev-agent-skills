/* ============================================================
   RENDER 3D — real WebGL scene (Three.js) for the 2D simulation
   ============================================================ */
const Render3D = (() => {
  let active = false, ready = false, failed = false;
  let renderer, scene, cam3, sun, hemi, playerLight;
  let bgMesh, bgMat, surfaceMesh, surfaceMat, rayGroup, landRoot, landSky, landSkyMat, waterRoot, skyRoot;
  let landTerrain, landGrass, landTrees = [], landSway = [], landShadow = null;
  let landSun = null, landClouds = [], landMotes = null, lagoon = null, lagoonMat = null;
  let decorRoot, entityRoot, fxRoot, menuGroup = null;
  let waterPts, bubblePts, burstPts;
  let waterData, bubbleData, burstData;
  let frames = 0, lastCamZ = 0;
  const DEG = Math.PI / 180;
  const GEO = {}, MAT = new Map(), TEX = new Map();

  const Z = { bg: -1500, ray: -620, decorBack: -240, decor: -90, food: -30, creature: 0, clone: -20, fx: 60 };

  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function color(hex) { return new THREE.Color(hex); }

  function makeGeo() {
    GEO.sphere = new THREE.SphereGeometry(1, 18, 14);
    GEO.sphereLo = new THREE.SphereGeometry(1, 12, 9);
    GEO.dome = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.52);
    GEO.capsule = new THREE.CapsuleGeometry(0.5, 1, 5, 10);
    GEO.cone = new THREE.ConeGeometry(1, 1, 12);
    GEO.coneLo = new THREE.ConeGeometry(1, 1, 6);
    GEO.cyl = new THREE.CylinderGeometry(1, 1, 1, 10);
    GEO.cylLo = new THREE.CylinderGeometry(1, 1, 1, 7);
    GEO.torus = new THREE.TorusGeometry(1, 0.09, 8, 26);
    GEO.box = new THREE.BoxGeometry(1, 1, 1);
    GEO.dodeca = new THREE.DodecahedronGeometry(1, 0);
    GEO.ico = new THREE.IcosahedronGeometry(1, 1);
    GEO.plane = new THREE.PlaneGeometry(1, 1);
    GEO.fin = (() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([
        0, 0, 0, -1.1, 0.9, 0, -0.8, -0.7, 0,
        0, 0, 0, -0.8, -0.7, 0, -1.1, 0.9, 0
      ], 3));
      g.computeVertexNormals();
      return g;
    })();
    GEO.leaf = (() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([
        0, 0, 0, 0.9, 0.5, 0.02, 0.5, 1.7, 0,
        0, 0, 0, 0.5, 1.7, 0, 0, 0, 0
      ], 3));
      g.computeVertexNormals();
      return g;
    })();
  }

  function mat(hex, opts) {
    opts = opts || {};
    const key = hex + "|" + [opts.r, opts.m, opts.e, opts.ei, opts.o, opts.t, opts.flat, opts.side].join(",");
    if (MAT.has(key)) return MAT.get(key);
    const m = new THREE.MeshStandardMaterial({
      color: color(hex),
      roughness: opts.r !== undefined ? opts.r : 0.52,
      metalness: opts.m !== undefined ? opts.m : 0.04,
      flatShading: !!opts.flat,
      transparent: !!opts.t,
      opacity: opts.o !== undefined ? opts.o : 1
    });
    if (opts.e) { m.emissive = color(opts.e); m.emissiveIntensity = opts.ei !== undefined ? opts.ei : 0.8; }
    if (opts.side) m.side = opts.side;
    MAT.set(key, m);
    return m;
  }

  function canvasTex(key, w, h, draw) {
    if (TEX.has(key)) return TEX.get(key);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const tx = new THREE.CanvasTexture(c);
    tx.encoding = THREE.sRGBEncoding;
    TEX.set(key, tx);
    return tx;
  }

  function glowTex(hex) {
    return canvasTex("glow" + hex, 128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, hex);
      gr.addColorStop(0.25, hex + "cc");
      gr.addColorStop(1, "#00000000");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  }

  function circleTex() {
    return canvasTex("circle", 64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.5, "rgba(220,255,250,.8)");
      gr.addColorStop(1, "rgba(180,255,245,0)");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  }

  function rayTex() {
    return canvasTex("ray", 64, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(210,255,250,.55)");
      gr.addColorStop(0.45, "rgba(180,250,240,.24)");
      gr.addColorStop(1, "rgba(160,240,235,0)");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  }

  function scaleTex(base, stroke) {
    return canvasTex("scale" + base + stroke, 128, 128, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      g.strokeStyle = stroke + "66"; g.lineWidth = 2;
      for (let y = 0; y < h + 16; y += 16) {
        for (let x = -8; x < w + 16; x += 16) {
          g.beginPath();
          g.arc(x + (y / 16 % 2) * 8, y, 8, 0.2, Math.PI - 0.2);
          g.stroke();
        }
      }
    });
  }

  function microbeMat(pal) {
    const base = mixHex(pal.body, pal.dark, 0.38);
    const spot = mixHex(pal.light, pal.body, 0.35);
    const key = "microbe" + base + spot;
    if (MAT.has(key)) return MAT.get(key);
    const tx = canvasTex(key, 256, 256, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      const rnd = mulberry32(918734);
      for (let i = 0; i < 90; i++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.46 * w;
        const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r;
        const rr = 1.5 + rnd() * 5;
        g.fillStyle = rnd() > 0.45 ? spot + "aa" : pal.dark + "55";
        g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
      }
      const gr = g.createRadialGradient(w * 0.38, h * 0.3, 0, w * 0.5, h * 0.5, w * 0.55);
      gr.addColorStop(0, "rgba(255,255,255,.36)");
      gr.addColorStop(0.55, "rgba(255,255,255,.04)");
      gr.addColorStop(1, "rgba(0,0,0,.18)");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tx, roughness: 0.4, metalness: 0.05, emissive: color(pal.dark), emissiveIntensity: 0.06 });
    MAT.set(key, m);
    return m;
  }

  function skinMat(pal, opts) {
    opts = opts || {};
    const base = mixHex(mixHex(pal.body, "#ffffff", 0.18), pal.dark, 0.2);
    const stroke = mixHex(pal.body, "#ffffff", 0.5);
    const key = "skin" + base + stroke;
    if (MAT.has(key)) return MAT.get(key);
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: scaleTex(base, stroke),
      roughness: opts.rough !== undefined ? opts.rough : 0.5,
      metalness: 0.08
    });
    MAT.set(key, m);
    return m;
  }

  /* ---------------- model helpers ---------------- */
  function mesh(parent, geo, material, x, y, z, sx, sy, sz, rx, ry, rz) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.scale.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    m.castShadow = false;
    parent.add(m);
    return m;
  }
  function sphere(parent, material, x, y, z, sx, sy, sz) {
    const m = mesh(parent, GEO.sphere, material, x, y, z, sx, sy, sz);
    if (sx >= 0.3) m.castShadow = true;
    return m;
  }
  function capsule(parent, material, x, y, z, len, rad, rz) {
    const m = mesh(parent, GEO.capsule, material, x, y, z, rad, len, rad);
    if (rz) m.rotation.z = rz;
    if (rad >= 0.3) m.castShadow = true;
    return m;
  }
  function eyePair(inner, pal, x, y, z, size, angry) {
    const white = mat("#f7ffff", { r: 0.22, m: 0.02 });
    const pupil = mat(pal.pupil || "#102028", { r: 0.15, m: 0.05 });
    const out = [];
    for (const s of [1, -1]) {
      const w = sphere(inner, white, x, y, z * s, size, size * 1.1, size * 0.85);
      const p = sphere(inner, pupil, x + size * 0.55, y + (angry ? -size * 0.1 : 0), z * s + (z >= 0 ? size * 0.62 : -size * 0.62), size * 0.42, size * 0.5, size * 0.35);
      if (angry) p.position.y -= size * 0.18;
      out.push(w, p);
    }
    if (angry) {
      const brow = mat(pal.dark, { r: 0.7 });
      for (const s of [1, -1]) {
        const b = mesh(inner, GEO.box, brow, x - size * 0.1, y + size * 0.85, z * s, size * 1.5, size * 0.22, size * 0.3);
        b.rotation.z = -0.35 * s;
      }
    }
    return out;
  }
  function mouth(inner, pal, x, y, z, sx, sy, sz) {
    const m = sphere(inner, mat("#1b0509", { r: 0.6 }), x, y, z, sx, sy, sz);
    m.userData.isMouth = true;
    return m;
  }

  function fin(parent, pal, x, y, z, sx, sy, rz) {
    const m = mesh(parent, GEO.fin, mat(pal.accent, { r: 0.4, m: 0.1, o: 0.92, t: true, side: THREE.DoubleSide }), x, y, z, sx, sy, 1);
    if (rz) m.rotation.z = rz;
    return m;
  }

  function buildFormModel(form, r, opts) {
    opts = opts || {};
    const pal = form.pal;
    const g = new THREE.Group();
    const inner = new THREE.Group();
    g.add(inner);
    g.scale.setScalar(r);
    const skin = skinMat(pal, { rough: opts.pred ? 0.38 : 0.5 });
    const dark = mat(pal.dark, { r: 0.55 });
    const light = mat(pal.light, { r: 0.35, e: pal.accent, ei: 0.12 });
    const acc = mat(pal.accent, { r: 0.3, e: pal.accent, ei: opts.pred ? 0.5 : 0.25 });
    const parts = [];
    let anim = () => {};

    const shape = form.shape;
    if (shape === "microbe") {
      const mm = microbeMat(pal);
      sphere(inner, mm, 0, 0, 0, 1, 0.87, 0.94);
      // surface nucleus and food vacuoles
      sphere(inner, mat(pal.nucleus, { r: 0.28, e: pal.nucleus, ei: 0.55 }), -0.2, 0.02, 0.58, 0.32, 0.3, 0.18);
      sphere(inner, mat(pal.dark, { r: 0.4, o: 0.65, t: true }), 0.05, 0.28, 0.72, 0.15, 0.13, 0.08);
      sphere(inner, mat(pal.light, { r: 0.35, o: 0.75, t: true }), -0.28, -0.3, 0.62, 0.12, 0.11, 0.07);
      const cilia = new THREE.Group();
      inner.add(cilia);
      const cm = new THREE.MeshBasicMaterial({ color: color(pal.accent), transparent: true, opacity: 0.62 });
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * Math.PI * 2;
        const c = mesh(cilia, GEO.cylLo, cm, Math.cos(a) * 1.0, Math.sin(a) * 0.9, 0, 0.018, 0.34, 0.018);
        c.rotation.z = a - Math.PI / 2;
        c.castShadow = false;
        parts.push(c);
      }
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const c = mesh(cilia, GEO.cylLo, cm, Math.cos(a) * 0.55, Math.sin(a) * 0.5, 0.72, 0.014, 0.22, 0.014);
        c.rotation.x = Math.PI / 2;
        c.rotation.y = a;
        c.castShadow = false;
        parts.push(c);
      }
      eyePair(inner, pal, 0.62, 0.24, 0.75, 0.25, opts.pred);
      // smile
      if (!GEO.smile) GEO.smile = new THREE.TorusGeometry(0.19, 0.035, 6, 18, Math.PI);
      const smile = new THREE.Mesh(GEO.smile, mat("#2a0a12", { r: 0.6 }));
      smile.position.set(0.72, -0.26, 0.76);
      smile.rotation.z = Math.PI;
      inner.add(smile);
      var m1 = mouth(inner, pal, 0.86, -0.12, 0.62, 0.16, 0.08, 0.1);
      parts.push(m1);
      if (opts.spikes) {
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2;
          const s = mesh(inner, GEO.coneLo, acc, Math.cos(a) * 1.1, Math.sin(a) * 1.0, 0, 0.1, 0.34, 0.1);
          s.rotation.z = a - Math.PI / 2;
          parts.push(s);
        }
      }
      anim = (t, speed, eating) => {
        cilia.rotation.z = Math.sin(t * 3) * 0.08;
        inner.position.y = Math.sin(t * 1.7) * 0.03;
        if (m1) { m1.scale.y = 0.11 + (eating ? 0.1 : 0); }
      };
    } else if (shape === "worm") {
      const segs = [];
      for (let i = 0; i < 5; i++) {
        const x = 0.55 - i * 0.42;
        const rr = 0.42 - i * 0.055;
        const s = sphere(inner, i === 0 ? skin : mat(mixHex(pal.body, pal.dark, i * 0.12), { r: 0.55 }), x, 0, 0, rr, rr * 0.9, rr);
        segs.push(s);
      }
      sphere(inner, skin, 0.92, 0.04, 0, 0.5, 0.46, 0.46);
      eyePair(inner, pal, 1.0, 0.2, 0.36, 0.15, opts.pred);
      var m2 = mouth(inner, pal, 1.28, -0.14, 0, 0.22, 0.13, 0.16);
      for (let i = 0; i < 4; i++) {
        const s = mesh(inner, GEO.coneLo, acc, 0.4 - i * 0.35, 0.45, 0, 0.06, 0.3, 0.06);
        s.rotation.z = -0.5;
      }
      anim = (t, speed, eating) => {
        for (let i = 0; i < segs.length; i++) segs[i].position.y = Math.sin(t * 5 + i * 0.7) * (0.05 + i * 0.02);
        inner.rotation.z = Math.sin(t * 3.2) * 0.06;
        if (m2) m2.scale.y = 0.13 + (eating ? 0.12 : 0);
      };
    } else if (shape === "jelly") {
      const dome = mesh(inner, GEO.dome, mat(pal.body, { r: 0.3, o: 0.62, t: true, e: pal.accent, ei: 0.2 }), 0, 0.15, 0, 1, 0.9, 1);
      dome.castShadow = false;
      sphere(inner, mat(pal.nucleus, { r: 0.3, e: pal.accent, ei: 0.8 }), 0, 0.18, 0.1, 0.3, 0.22, 0.3);
      const tent = [];
      for (let i = 0; i < 5; i++) {
        const tgrp = new THREE.Group();
        tgrp.position.set(-0.55 + i * 0.28, -0.1, 0);
        inner.add(tgrp);
        for (let j = 0; j < 3; j++) {
          const c = mesh(tgrp, GEO.cylLo, mat(pal.accent, { r: 0.4, o: 0.7, t: true, e: pal.accent, ei: 0.3 }), Math.sin(j) * 0.08, -0.25 - j * 0.28, 0, 0.035, 0.3, 0.035);
          c.castShadow = false;
        }
        tent.push(tgrp);
      }
      eyePair(inner, pal, 0.18, 0.3, 0.55, 0.14, opts.pred);
      var m3 = mouth(inner, pal, 0.2, -0.02, 0.62, 0.16, 0.12, 0.1);
      anim = (t, speed, eating) => {
        for (let i = 0; i < tent.length; i++) {
          tent[i].rotation.z = Math.sin(t * 2.4 + i) * 0.18;
          tent[i].rotation.x = Math.cos(t * 1.9 + i) * 0.12;
        }
        dome.scale.y = 0.9 + Math.sin(t * 2.2) * 0.06;
        if (m3) m3.scale.y = 0.12 + (eating ? 0.1 : 0);
      };
    } else if (shape === "crust") {
      sphere(inner, skin, 0, 0, 0, 1, 0.62, 0.78);
      for (let i = 0; i < 3; i++) {
        const s = sphere(inner, dark, -0.42 + i * 0.34, 0.12, 0, 0.24, 0.16, 0.55);
        s.castShadow = false;
      }
      sphere(inner, skin, 0.72, 0.04, 0, 0.55, 0.45, 0.55);
      const claws = [];
      for (const s of [1, -1]) {
        const cg = new THREE.Group();
        cg.position.set(0.82, -0.08, 0.3 * s);
        inner.add(cg);
        const c = mesh(cg, GEO.coneLo, acc, 0.25, 0, 0, 0.18, 0.55, 0.18);
        c.rotation.z = -1.1;
        claws.push(cg);
      }
      const legs = [];
      for (let i = 0; i < 3; i++) {
        for (const s of [1, -1]) {
          const l = mesh(inner, GEO.cylLo, dark, -0.35 + i * 0.3, -0.45, 0.28 * s, 0.045, 0.42, 0.045);
          l.rotation.z = 0.5 * s;
          legs.push(l);
        }
      }
      eyePair(inner, pal, 0.8, 0.32, 0.4, 0.16, opts.pred);
      var m4 = mouth(inner, pal, 1.08, -0.12, 0.1, 0.18, 0.1, 0.14);
      anim = (t, speed, eating) => {
        for (let i = 0; i < claws.length; i++) claws[i].rotation.z = Math.sin(t * 4 + i) * 0.15 - 0.05;
        for (let i = 0; i < legs.length; i++) legs[i].rotation.x = Math.sin(t * 9 + i) * 0.35;
        if (m4) m4.scale.y = 0.1 + (eating ? 0.08 : 0);
      };
    } else if (shape === "fish") {
      const fm = skinMat(pal, { rough: 0.3 });
      sphere(inner, fm, 0, 0, 0, 1.38, 0.78, 0.62);
      sphere(inner, skin, 0.7, 0.02, 0, 0.62, 0.55, 0.52);
      fin(inner, pal, -1.15, 0, 0, 1.1, 1.35, 0);
      fin(inner, pal, -0.2, 0.62, 0, 0.7, 0.55, Math.PI / 2);
      const pects = [];
      for (const s of [1, -1]) {
        const f = fin(inner, pal, 0.35, -0.18, 0.5 * s, 0.55, 0.42, s > 0 ? -0.7 : 0.7);
        f.rotation.y = s * 0.4;
        pects.push(f);
      }
      eyePair(inner, pal, 0.86, 0.18, 0.42, 0.18, opts.pred);
      var m5 = mouth(inner, pal, 1.3, -0.14, 0, 0.24, 0.12, 0.2);
      if (opts.pred) {
        for (let i = 0; i < 5; i++) {
          const tooth = mesh(inner, GEO.coneLo, mat("#f7fff4", { r: 0.3 }), 1.32, -0.08, -0.14 + i * 0.07, 0.035, 0.14, 0.035);
          tooth.rotation.z = 3.14;
        }
      }
      anim = (t, speed, eating) => {
        inner.rotation.z = Math.sin(t * 2.2) * 0.04;
        inner.position.y = Math.sin(t * 1.6) * 0.04;
        for (let i = 0; i < pects.length; i++) pects[i].rotation.z = Math.sin(t * 5 + i) * 0.3;
        if (m5) m5.scale.y = 0.12 + (eating ? 0.1 : 0);
      };
    } else if (shape === "amphibian") {
      sphere(inner, skin, 0, 0, 0, 1.05, 0.68, 0.82);
      sphere(inner, skin, 0.78, 0.16, 0, 0.52, 0.48, 0.55);
      for (let i = 0; i < 3; i++) {
        const gill = mesh(inner, GEO.coneLo, acc, 0.5, -0.05 - i * 0.1, 0.52, 0.06, 0.3, 0.06);
        gill.rotation.z = -0.5;
      }
      const legs = [];
      for (const s of [1, -1]) {
        for (const x of [0.45, -0.55]) {
          const hip = new THREE.Group(); hip.position.set(x, -0.32, 0.4 * s); inner.add(hip);
          const l = mesh(hip, GEO.capsule, dark, 0, -0.22, 0, 0.11, 0.28, 0.11);
          l.rotation.z = 0.25 * s;
          const foot = mesh(hip, GEO.sphereLo, dark, 0.1, -0.48, 0, 0.2, 0.09, 0.24);
          legs.push(hip);
        }
      }
      if (opts.variant === "lizard") {
        const tail = mesh(inner, GEO.coneLo, skin, -1.35, -0.06, 0, 0.34, 1.7, 0.34);
        tail.rotation.z = -Math.PI / 2;
        for (let i = 0; i < 4; i++) {
          const spike = mesh(inner, GEO.coneLo, acc, -0.9 - i * 0.28, 0.36, 0, 0.06, 0.24, 0.06);
          spike.rotation.z = -0.3;
        }
      }
      eyePair(inner, pal, 0.92, 0.38, 0.32, 0.19, opts.pred);
      var m6 = mouth(inner, pal, 1.18, -0.08, 0, 0.24, 0.12, 0.2);
      anim = (t, speed, eating) => {
        for (let i = 0; i < legs.length; i++) legs[i].rotation.z = Math.sin(t * 6 + i * 1.6) * 0.2;
        if (m6) m6.scale.y = 0.12 + (eating ? 0.09 : 0);
      };
    } else if (shape === "mammal") {
      const variant = opts.variant || "mammal";
      const body = mesh(inner, GEO.capsule, skin, 0, 0, 0, 0.62, opts.variant === "bear" ? 0.82 : 1.05, 0.62);
      body.rotation.z = Math.PI / 2;
      sphere(inner, skin, 0.86, 0.16, 0, 0.52, 0.48, 0.5);
      if (opts.variant === "bear") {
        sphere(inner, skin, 0.18, 0.42, 0, 0.5, 0.42, 0.55);
      }
      const ears = [];
      for (const s of [1, -1]) {
        const ear = mesh(inner, GEO.coneLo, skin, 0.92, 0.55, 0.26 * s, 0.16, 0.32, 0.12);
        ear.rotation.z = -0.2;
        ears.push(ear);
      }
      if (variant === "rabbit") {
        for (const e of ears) { e.scale.set(0.11, 0.95, 0.1); e.position.y = 0.85; e.rotation.z = -0.08; }
      } else if (variant === "fox" || variant === "wolf") {
        for (const e of ears) { e.scale.set(0.2, 0.55, 0.14); e.rotation.z = -0.35; }
      } else if (variant === "bear") {
        for (const e of ears) { e.scale.set(0.23, 0.22, 0.15); e.position.set(0.86, 0.52, 0.3 * Math.sign(e.position.z)); }
      } else if (variant === "deer" || variant === "goat") {
        for (const s of [1, -1]) {
          const horn = mesh(inner, GEO.cylLo, mat("#c8b890", { r: .6 }), 0.94, 0.62, 0.2 * s, 0.045, 0.42, 0.045);
          horn.rotation.z = s * 0.35;
          const tine = mesh(inner, GEO.coneLo, mat("#c8b890", { r: .6 }), 0.82, 0.86, 0.26 * s, 0.05, 0.26, 0.05);
          tine.rotation.z = s * 0.7;
          if (variant === "goat") {
            const curve = mesh(inner, GEO.cylLo, mat("#d8caa8", { r: .6 }), 0.86, 0.58, 0.22 * s, 0.05, 0.34, 0.05);
            curve.rotation.z = Math.PI * 0.55;
          }
        }
        for (const e of ears) { e.scale.set(0.13, 0.26, 0.11); e.rotation.z = -0.5; }
      } else if (variant === "boar") {
        sphere(inner, mat(pal.light, { r: .55 }), 1.24, -0.02, 0, 0.24, 0.2, 0.26);
        for (const s of [1, -1]) {
          const tusk = mesh(inner, GEO.coneLo, mat("#f4f0dc", { r: .3 }), 1.32, -0.2, 0.18 * s, 0.06, 0.3, 0.06);
          tusk.rotation.z = -2.1;
        }
        for (const e of ears) { e.scale.set(0.2, 0.24, 0.14); e.rotation.z = -0.7; }
      }
      const legs = [];
      for (const s of [1, -1]) {
        for (const x of [0.48, -0.58]) {
          const hip = new THREE.Group(); hip.position.set(x, -0.35, 0.34 * s); inner.add(hip);
          mesh(hip, GEO.cylLo, dark, 0, -0.26, 0, 0.1, 0.52, 0.1);
          if (variant === "bear") {
            const claw = mesh(hip, GEO.coneLo, mat("#e8e0cc", { r: .4 }), 0.14, -0.52, 0, 0.04, 0.16, 0.04);
            claw.rotation.z = -0.9;
          }
          legs.push(hip);
        }
      }
      const tail = mesh(inner, GEO.capsule, skin, -1.05, 0.05, 0, 0.14, 0.4, 0.14);
      tail.rotation.z = -1.1;
      if (variant === "rabbit") {
        sphere(inner, mat("#ffffff", { r: .8 }), -1.12, 0.12, 0, 0.18, 0.18, 0.18);
      } else if (variant === "fox") {
        const tip = mesh(inner, GEO.capsule, mat(pal.accent, { r: .7 }), -1.35, 0.06, 0, 0.2, 0.62, 0.2);
        tip.rotation.z = -1.25;
        sphere(inner, mat("#fff2e0", { r: .8 }), -1.5, 0.28, 0, 0.13, 0.13, 0.13);
      } else if (variant === "bear") {
        tail.scale.set(0.18, 0.18, 0.18);
      }
      eyePair(inner, pal, 1.08, 0.27, 0.35, 0.14, opts.pred);
      var m7 = mouth(inner, pal, 1.3, -0.06, 0, 0.2, 0.1, 0.16);
      anim = (t, speed, eating) => {
        for (let i = 0; i < legs.length; i++) legs[i].rotation.z = Math.sin(t * 7 + i * 1.7) * 0.32;
        tail.rotation.z = -1.1 + Math.sin(t * 3) * 0.18;
        if (m7) m7.scale.y = 0.1 + (eating ? 0.08 : 0);
      };
    } else if (shape === "bird") {
      sphere(inner, skin, 0, 0, 0, 0.95, 0.55, 0.62);
      sphere(inner, skin, 0.7, 0.22, 0, 0.4, 0.38, 0.36);
      const beak = mesh(inner, GEO.cone, mat("#ffc85e", { r: 0.3 }), opts.variant === "eagle" ? 1.22 : 1.1, 0.16, 0, opts.variant === "eagle" ? 0.24 : 0.18, opts.variant === "eagle" ? 0.58 : 0.42, opts.variant === "eagle" ? 0.22 : 0.18);
      beak.rotation.z = -Math.PI / 2;
      if (opts.variant === "eagle") {
        for (const s of [1, -1]) {
          for (let k = 0; k < 3; k++) {
            const claw = mesh(inner, GEO.coneLo, mat("#f0d8a0", { r: .4 }), 0.16, -0.86, 0.14 * s, 0.035, 0.2, 0.035);
            claw.rotation.z = 0.6 + k * 0.25;
          }
        }
      }
      const wings = [];
      for (const s of [1, -1]) {
        const w = new THREE.Group(); w.position.set(0, 0.1, 0.42 * s); inner.add(w);
        const feather = mesh(w, GEO.fin, mat(pal.accent, { r: 0.45, side: THREE.DoubleSide }), -0.1, 0, 0, 0.8, 0.9, 1);
        feather.rotation.y = Math.PI / 2;
        wings.push(w);
      }
      for (const s of [1, -1]) {
        const leg = mesh(inner, GEO.cylLo, mat("#c99a52", { r: 0.5 }), 0.1, -0.62, 0.14 * s, 0.045, 0.36, 0.045);
        leg.rotation.z = 0.1 * s;
      }
      eyePair(inner, pal, 0.82, 0.3, 0.28, 0.14, opts.pred);
      anim = (t) => {
        for (let i = 0; i < wings.length; i++) wings[i].rotation.z = Math.sin(t * 8 + i) * 0.55;
        inner.position.y = Math.sin(t * 2.2) * 0.04;
      };
    } else if (shape === "human") {
      const torso = mesh(inner, GEO.capsule, skin, 0, 0.02, 0, 0.45, 0.9, 0.42);
      sphere(inner, skin, 0.05, 0.8, 0, 0.36, 0.4, 0.36);
      const hair = mesh(inner, GEO.sphereLo, dark, 0.0, 0.96, 0, 0.38, 0.24, 0.36);
      const arms = [], legs = [];
      for (const s of [1, -1]) {
        const a = mesh(inner, GEO.capsule, skin, 0.36, 0.1, 0.34 * s, 0.11, 0.5, 0.11);
        a.rotation.z = 0.4; arms.push(a);
        const l = mesh(inner, GEO.capsule, skin, -0.05, -0.7, 0.2 * s, 0.14, 0.55, 0.14);
        l.rotation.z = -0.08 * s; legs.push(l);
      }
      eyePair(inner, pal, 0.3, 0.85, 0.26, 0.1, opts.pred);
      anim = (t) => {
        for (let i = 0; i < arms.length; i++) arms[i].rotation.z = 0.4 + Math.sin(t * 5 + i) * 0.25;
        for (let i = 0; i < legs.length; i++) legs[i].rotation.z = -0.08 + Math.sin(t * 6 + i) * 0.18;
      };
    } else if (shape === "energy") {
      sphere(inner, mat(pal.body, { r: 0.2, e: pal.accent, ei: 1.0, o: 0.9, t: true }), 0, 0, 0, 0.65, 0.65, 0.65);
      sphere(inner, mat("#ffffff", { r: 0.1, e: pal.accent, ei: 1.6 }), 0, 0, 0, 0.25, 0.25, 0.25);
      const rings = [];
      for (let i = 0; i < 2; i++) {
        const ring = mesh(inner, GEO.torus, mat(pal.accent, { r: 0.2, e: pal.accent, ei: 1.0, o: 0.8, t: true }), 0, 0, 0, 1.25, 1.25, 1.25);
        ring.rotation.x = i ? Math.PI / 2.5 : Math.PI / 2;
        ring.rotation.z = i ? 0.6 : 0;
        ring.castShadow = false;
        rings.push(ring);
      }
      eyePair(inner, pal, 0.3, 0.1, 0.4, 0.11, false);
      anim = (t) => {
        for (let i = 0; i < rings.length; i++) { rings[i].rotation.z += 0.006; rings[i].rotation.y = Math.sin(t + i) * 0.3; }
        inner.position.y = Math.sin(t * 2) * 0.06;
      };
    } else {
      sphere(inner, skin, 0, 0, 0, 1, 0.8, 0.8);
      eyePair(inner, pal, 0.5, 0.15, 0.45, 0.16, opts.pred);
      var m8 = mouth(inner, pal, 0.8, -0.15, 0.2, 0.18, 0.1, 0.12);
    }

    g.userData.inner = inner;
    g.userData.mouth = m1 || m2 || m3 || m4 || m5 || m6 || m7 || m8 || null;
    g.userData.anim = anim;
    g.userData.form = form;
    return g;
  }

  const FOOD_MATS = new Map();
  function foodMaterial(hue, mode) {
    const key = hue + "|" + mode;
    if (FOOD_MATS.has(key)) return FOOD_MATS.get(key);
    let m;
    if (mode === "core") m = new THREE.MeshBasicMaterial({ color: color(hue), toneMapped: false });
    else if (mode === "rim") m = new THREE.MeshBasicMaterial({ color: color("#ffffff"), toneMapped: false });
    else if (mode === "shell") m = new THREE.MeshBasicMaterial({ color: color(hue), transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false });
    else m = new THREE.SpriteMaterial({ map: glowTex(hue), color: color(hue), transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
    FOOD_MATS.set(key, m);
    return m;
  }
  function buildFoodMesh(kind, r) {
    const g = new THREE.Group();
    const hue = kind === "gold" || kind === "seed" ? "#ffd86a" : kind === "red" || kind === "berry" ? "#ff5f7a" : kind === "leaf" ? "#8cff6a" : "#6bff9c";
    const core = new THREE.Mesh(GEO.sphere, foodMaterial(hue, "core"));
    core.scale.set(1.02, 1.02, 1.02);
    g.add(core);
    const rim = new THREE.Mesh(GEO.sphere, foodMaterial("#ffffff", "rim"));
    rim.scale.set(0.2, 0.2, 0.2); rim.position.set(-0.3, 0.3, 0.78); g.add(rim);
    const shell = new THREE.Mesh(GEO.sphere, foodMaterial(hue, "shell"));
    shell.scale.setScalar(2.1);
    g.add(shell);
    const glow = new THREE.Sprite(foodMaterial(hue, "glow"));
    glow.scale.setScalar(3.1);
    g.add(glow);
    g.userData.glow = glow;
    g.userData.shell = shell;
    g.userData.core = core;
    return g;
  }

  /* ---------------- environment ---------------- */
  function buildBackground() {
    bgMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: color("#2cb2bd") },
        uMid: { value: color("#0f7382") },
        uBot: { value: color("#073544") },
        uAccent: { value: color("#7ff0d8") },
        uTime: { value: 0 },
        uDepth: { value: 0 },
        uLand: { value: 0 }
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `
        varying vec2 vUv;
        uniform vec3 uTop,uMid,uBot,uAccent;
        uniform float uTime,uDepth,uLand;
        void main(){
          vec2 p=vUv;
          vec3 col=mix(uBot,uMid,smoothstep(0.0,0.58,p.y));
          col=mix(col,uTop,smoothstep(0.52,1.0,p.y));
          float glow=pow(max(0.0,1.0-abs(p.y-0.84)*3.0),3.0);
          col+=uAccent*glow*(0.10-uDepth*0.075)*(1.0-uLand*0.7);
          float ca=sin(p.x*38.0+uTime*0.38)*sin(p.y*23.0-uTime*0.27);
          ca*=smoothstep(0.12,0.85,p.y)*(0.05+uDepth*0.02);
          col+=uAccent*ca*0.16;
          float v=smoothstep(0.0,0.42,p.y);
          col*=mix(0.72,1.0,v);
          col=mix(col,vec3(0.78,0.9,1.0),uLand*0.55);
          gl_FragColor=vec4(col,1.0);
        }`,
      depthWrite: false, depthTest: false
    });
    bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bgMat);
    bgMesh.position.z = Z.bg;
    bgMesh.scale.set(7000, 4200, 1);
    bgMesh.renderOrder = -100;
    bgMesh.visible = false;
    scene.add(bgMesh);

    // surface shimmer band
    surfaceMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.8 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader: `varying vec2 vUv; uniform float uTime,uOpacity;
        void main(){ float s=0.5+0.5*sin(vUv.x*26.0+uTime*1.2);
          float e=smoothstep(0.0,0.35,vUv.y)*smoothstep(1.0,0.45,vUv.y);
          vec3 c=mix(vec3(0.35,0.95,0.9),vec3(0.9,1.0,0.98),s);
          gl_FragColor=vec4(c,e*uOpacity*(0.16+0.18*s)); }`
    });
    surfaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), surfaceMat);
    surfaceMesh.scale.set(4200, 72, 1);
    surfaceMesh.position.z = Z.ray;
    surfaceMesh.renderOrder = -20;
    surfaceMesh.visible = false;
    scene.add(surfaceMesh);

    // god rays
    rayGroup = new THREE.Group();
    const rt = rayTex();
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
        map: rt, transparent: true, opacity: 0.15 + Math.random() * 0.18,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      m.scale.set(110 + Math.random() * 180, 1100 + Math.random() * 500, 1);
      m.position.set((Math.random() - 0.5) * 1900, 380 - i * 26, Z.ray + 50);
      m.rotation.z = (Math.random() - 0.5) * 0.35;
      m.userData.baseX = m.position.x;
      m.userData.ph = Math.random() * 10;
      rayGroup.add(m);
    }
    rayGroup.visible = false;
    scene.add(rayGroup);

    waterPts = makePoints(260, 5.5, 0x9df5ea, 0.55);
    bubblePts = makePoints(80, 8, 0xbdfbff, 0.75);
    burstPts = makePoints(320, 9, 0xffffff, 0.9);
    waterPts.visible = false;
    bubblePts.visible = false;
    burstPts.visible = false;
    scene.add(waterPts, bubblePts, burstPts);

    landRoot = new THREE.Group(); scene.add(landRoot);
    waterRoot = new THREE.Group(); scene.add(waterRoot);
    skyRoot = new THREE.Group(); scene.add(skyRoot);
    buildLand();
  }

  function buildLand() {
    const skyGeo = new THREE.PlaneGeometry(1, 1);
    landSkyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: color("#3e86c8") },
        uMid: { value: color("#9fd8ea") },
        uBot: { value: color("#dcecda") },
        uSun: { value: color("#ffe9b0") },
        uTime: { value: 0 },
        uNight: { value: 0 }
      },
      vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader: `varying vec2 vUv; uniform vec3 uTop,uMid,uBot,uSun; uniform float uTime,uNight;
        void main(){
          float h=clamp(vUv.y,0.0,1.0);
          vec3 col=mix(uBot,uMid,smoothstep(0.0,0.58,h));
          col=mix(col,uTop,smoothstep(0.52,1.0,h));
          float sun=1.0-smoothstep(0.0,0.10,length((vUv-vec2(0.74,0.58))*vec2(1.0,1.28)));
          col+=uSun*sun*0.75;
          col+=uSun*pow(max(0.0,1.0-length((vUv-vec2(0.74,0.58))*vec2(0.75,0.9))),3.0)*0.22;
          float cloud=sin(vUv.x*9.0+uTime*0.04)*sin(vUv.y*15.0-uTime*0.025);
          cloud=smoothstep(0.2,0.85,cloud)*smoothstep(0.28,0.62,h)*smoothstep(0.86,0.55,h)*0.30;
          col+=vec3(cloud)*vec3(1.0,0.99,0.95);
          float far=smoothstep(0.0,0.36,h);
          col=mix(col*vec3(0.86,0.92,0.96),col,far);
          col*=mix(1.0,0.32,uNight);
          gl_FragColor=vec4(col,1.0);
        }`,
      depthWrite: false, depthTest: false
    });
    landSky = new THREE.Mesh(skyGeo, landSkyMat);
    landSky.scale.set(9000, 2600, 1);
    landSky.position.z = -1250;
    landSky.renderOrder = -100;
    landSky.visible = false;
    landRoot.add(landSky);

    // terrain strip: top edge follows the same ground function as gameplay
    const segs = 1500, x0 = -18000, x1 = 18000;
    const pos = [], col = [], uv = [], idx = [];
    const topA = color("#4d7a30"), topB = color("#a89a46"), dirt = color("#3a2a1c"), rock = color("#6a7480");
    for (let i = 0; i <= segs; i++) {
      const x = x0 + (x1 - x0) * i / segs;
      const g = landGroundAt(x);
      const top = g === null ? -300 : g;
      const b = landBiomeAt(x);
      const vary = 0.82 + 0.16 * Math.sin(x * 0.013) + 0.08 * Math.sin(x * 0.031);
      let cTop = topA.clone();
      if (b.id === "grass" || b.id === "beach") cTop = topB.clone();
      if (b.id === "mountain") cTop = rock.clone();
      if (b.id === "cave") cTop = color("#3a2e4c");
      if (b.id === "ancient" || b.id === "ancient2") cTop = color("#547a5a");
      cTop.multiplyScalar(vary);
      const cBot = dirt.clone().multiplyScalar(0.7 + 0.25 * vary);
      pos.push(x, -top, -170, x, -(top + 1200), -170);
      col.push(cTop.r, cTop.g, cTop.b, cBot.r, cBot.g, cBot.b);
      const u = (x - x0) / 120;
      uv.push(u, 1, u, 0);
      if (i < segs) {
        const a = i * 2, bb = a + 1, c = a + 2, d = a + 3;
        idx.push(a, bb, c, bb, d, c);
      }
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    tg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    tg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    tg.setIndex(idx);
    tg.computeVertexNormals();
    const gtex = canvasTex("landground", 256, 256, (g, w, h) => {
      g.fillStyle = "#b8c0a8"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const a = Math.random();
        g.fillStyle = a < 0.4 ? "rgba(60,80,40,.5)" : a < 0.75 ? "rgba(210,220,180,.35)" : "rgba(30,40,24,.35)";
        const r = 0.5 + Math.random() * 2.2;
        g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 240; i++) {
        g.strokeStyle = "rgba(44,70,34,.32)";
        g.lineWidth = 1 + Math.random();
        const x = Math.random() * w, y = Math.random() * h;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 4, y - 4 - Math.random() * 10); g.stroke();
      }
    });
    gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping;
    gtex.repeat.set(1, 1.4);
    gtex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    landTerrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: gtex, bumpMap: gtex, bumpScale: 0.9, vertexColors: true, roughness: 0.96, metalness: 0 }));
    landTerrain.receiveShadow = true;
    landTerrain.castShadow = true;
    landRoot.add(landTerrain);

    // far mountains
    for (let i = 0; i < 30; i++) {
      const x = -17000 + i * 1160 + Math.sin(i * 2.1) * 180;
      const h = 420 + (i % 4) * 130;
      const m = new THREE.Mesh(new THREE.ConeGeometry(380 + (i % 3) * 120, h, 5), new THREE.MeshStandardMaterial({ color: color(i % 3 ? "#6c7f96" : "#586a80"), roughness: 1, flatShading: true }));
      m.position.set(x, -230 + h / 2, -980);
      m.castShadow = false; m.receiveShadow = false;
      landRoot.add(m);
      if (i % 2 === 0) {
        const snow = new THREE.Mesh(new THREE.ConeGeometry(150, h * 0.22, 5), new THREE.MeshStandardMaterial({ color: color("#e8f4ff"), roughness: .9, flatShading: true }));
        snow.position.set(x, -230 + h * 0.9, -980);
        landRoot.add(snow);
      }
    }

    // trees, palms, bushes
    const barkTex = canvasTex("bark", 128, 256, (g, w, h) => {
      g.fillStyle = "#8a6a48"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 520; i++) {
        g.strokeStyle = i % 3 ? "rgba(40,26,16,.34)" : "rgba(220,190,150,.24)";
        g.lineWidth = 1 + Math.random() * 2.4;
        const x = Math.random() * w;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + (Math.random() - .5) * 12, h * .3, x + (Math.random() - .5) * 14, h * .7, x + (Math.random() - .5) * 8, h);
        g.stroke();
      }
      for (let i = 0; i < 24; i++) {
        g.fillStyle = "rgba(30,18,10,.35)";
        g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 2, 0, 0, Math.PI * 2); g.fill();
      }
    });
    barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping;
    barkTex.repeat.set(1, 2.5);
    barkTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    let ti = 0;
    for (let x = x0 + 90; x < x1; x += 260 + (ti % 5) * 17) {
      ti++;
      const g = landGroundAt(x);
      if (g === null) continue;
      const b = landBiomeAt(x);
      if (Math.abs(x) < 420 && Math.abs(x) > 240) continue;
      if (Math.abs(x) > 15500) continue;
      const z = -340 - (ti % 3) * 150;
      const palm = b.id === "beach";
      const pine = b.id === "mountain" || b.id === "cave";
      const th = (palm ? 340 : 300) + (ti % 4) * 55;
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: color(palm ? "#c8a878" : "#b09070"), roughness: .95 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(16, 24, th, 7), trunkMat);
      trunk.position.set(x, -g + th / 2 - 6, z);
      trunk.castShadow = true; trunk.receiveShadow = true;
      landRoot.add(trunk);
      const leafCol = b.id === "grass" ? "#b8b04a" : b.id === "mountain" ? "#2f5a48" : b.id === "cave" ? "#5e4a7a" : b.id === "beach" ? "#4fae5a" : "#2f7a3e";
      if (palm) {
        for (let k = 0; k < 6; k++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(70, 300, 4), new THREE.MeshStandardMaterial({ color: color(leafCol), roughness: .8, flatShading: true }));
          frond.position.set(x, -g + th - 10, z);
          frond.rotation.z = Math.PI / 2.4;
          frond.rotation.y = k / 6 * Math.PI * 2;
          landRoot.add(frond);
          landSway.push({ o: frond, ph: k + ti, amp: 0.05, baseZ: frond.rotation.z, baseX: frond.rotation.x });
        }
      } else {
        const canopyMat = new THREE.MeshStandardMaterial({ color: color(leafCol), roughness: .9, flatShading: true });
        const layers = pine ? 4 : 3;
        for (let k = 0; k < layers; k++) {
          const rr = (pine ? 150 : 205) - k * (pine ? 28 : 34);
          const con = pine
            ? new THREE.Mesh(new THREE.ConeGeometry(rr, 420, 7), canopyMat)
            : new THREE.Mesh(new THREE.SphereGeometry(rr, 9, 7), canopyMat);
          con.position.set(x + (k % 2 ? 42 : -28), -g + th - 30 + k * (pine ? 210 : 120), z);
          con.scale.set(1, pine ? 1 : 0.8, 1);
          con.castShadow = true;
          landRoot.add(con);
          landSway.push({ o: con, ph: k + ti * 0.7, amp: 0.018, baseZ: con.rotation.z, baseX: con.rotation.x });
        }
        // low bush cluster
        for (let k = 0; k < 3; k++) {
          const bush = new THREE.Mesh(new THREE.SphereGeometry(40 + Math.random() * 26, 7, 5), canopyMat);
          bush.position.set(x - 120 + k * 70, -g + 28, z + 24);
          bush.scale.y = 0.7;
          bush.castShadow = true;
          landRoot.add(bush);
        }
      }
    }

    // foreground grass tufts (instanced, sway in the shader-free way)
    const grassGeo = new THREE.ConeGeometry(9, 46, 3);
    const grassMat = new THREE.MeshStandardMaterial({ color: color("#6aa84a"), roughness: 1, flatShading: true });
    landGrass = new THREE.InstancedMesh(grassGeo, grassMat, 500);
    const dummy = new THREE.Object3D();
    const gc = new THREE.Color();
    for (let i = 0; i < 500; i++) {
      const x = -15000 + Math.random() * 30000;
      const g = landGroundAt(x);
      const y = g === null ? -300 : g;
      dummy.position.set(x, -y + 18, -90 + Math.random() * 40);
      dummy.rotation.set(0, Math.random() * Math.PI, (Math.random() - 0.5) * 0.12);
      dummy.scale.set(0.7 + Math.random() * 1.4, 0.7 + Math.random() * 1.6, 1);
      dummy.updateMatrix();
      landGrass.setMatrixAt(i, dummy.matrix);
      const b = landBiomeAt(x);
      gc.set(b.id === "grass" || b.id === "beach" ? "#b8ae58" : b.id === "cave" ? "#6a5a7a" : b.id === "mountain" ? "#7a8a78" : "#6fb04a");
      gc.multiplyScalar(0.75 + Math.random() * 0.45);
      landGrass.setColorAt(i, gc);
    }
    landGrass.instanceMatrix.needsUpdate = true;
    if (landGrass.instanceColor) landGrass.instanceColor.needsUpdate = true;
    landGrass.castShadow = false;
    landRoot.add(landGrass);

    // scattered boulders
    for (let i = 0; i < 70; i++) {
      const x = -15000 + Math.random() * 30000;
      const g = landGroundAt(x);
      if (g === null) continue;
      const rr = 26 + Math.random() * 70;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), new THREE.MeshStandardMaterial({ color: color(i % 3 ? "#6a6e72" : "#8a8478"), roughness: .95, flatShading: true }));
      rock.position.set(x, -g + rr * 0.35, -170 - Math.random() * 100);
      rock.rotation.set(Math.random(), Math.random() * 3, Math.random());
      rock.castShadow = true; rock.receiveShadow = true;
      landRoot.add(rock);
    }

    lagoonMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader: `varying vec2 vUv; uniform float uTime;
        void main(){
          float edge = smoothstep(0.0,0.16,vUv.x) * smoothstep(1.0,0.84,vUv.x);
          vec3 deep=vec3(0.035,0.24,0.31), shallow=vec3(0.38,0.86,0.88);
          vec3 col=mix(deep,shallow,pow(vUv.y,1.5));
          float ripple=sin(vUv.x*28.0+uTime*1.1+vUv.y*9.0)*0.5+0.5;
          col+=vec3(0.10,0.30,0.32)*ripple*0.18;
          col+=vec3(0.72,0.98,0.95)*pow(max(0.0,1.0-abs(vUv.y-0.965)*22.0),2.0)*0.55;
          gl_FragColor=vec4(col, edge*0.92);
        }`
    });
    lagoon = new THREE.Mesh(new THREE.PlaneGeometry(500, 720), lagoonMat);
    lagoon.position.set(0, -60, -164);
    landRoot.add(lagoon);

    landSun = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex("#fff0c0"), color: color("#fff6d0"), transparent: true, opacity: 0.8,
      depthWrite: false, depthTest: false, toneMapped: false
    }));
    landSun.scale.set(900, 900, 1);
    landSun.position.z = -1150;
    landRoot.add(landSun);

    for (let i = 0; i < 7; i++) {
      const cl = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex("#ffffff"), color: color("#ffffff"), transparent: true, opacity: 0.16,
        depthWrite: false, toneMapped: false
      }));
      cl.scale.set(1100 + Math.random() * 800, 300 + Math.random() * 200, 1);
      cl.position.set((i - 3) * 900, 420 + (i % 3) * 120, -1080 - (i % 2) * 80);
      cl.material.opacity = 0.34;
      cl.userData.ph = i * 1.7;
      landClouds.push(cl);
      landRoot.add(cl);
    }

    landMotes = makePoints(150, 7, 0xe8f0b0, 0.5);
    landMotes.position.z = -70;
    landRoot.add(landMotes);

    // biome dressing: cave crystals, forest flowers, mountain snow drifts
    for (let i = 0; i < 90; i++) {
      const x = -15000 + (i / 90) * 30000 + Math.sin(i * 3.1) * 90;
      const g = landGroundAt(x);
      if (g === null) continue;
      const b = landBiomeAt(x);
      if (b.id === "cave") {
        const cm = new THREE.MeshStandardMaterial({ color: color(i % 2 ? "#8a6ae0" : "#5ac8d8"), emissive: color(i % 2 ? "#6a3ac8" : "#2a9aa8"), emissiveIntensity: 0.45, roughness: 0.35, flatShading: true });
        for (let k = 0; k < 3; k++) {
          const h = 60 + Math.random() * 150;
          const cr = new THREE.Mesh(new THREE.ConeGeometry(14 + Math.random() * 18, h, 5), cm);
          cr.position.set(x + (k - 1) * 34, -g + h / 2 - 8, -120 - k * 14);
          cr.rotation.z = (Math.random() - 0.5) * 0.4;
          cr.castShadow = true;
          landRoot.add(cr);
        }
      } else if (b.id === "grass" || b.id === "beach") {
        for (let k = 0; k < 4; k++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(5 + Math.random() * 4, 6, 4), new THREE.MeshStandardMaterial({ color: color(i % 3 ? "#ffd868" : "#ff9ab8"), emissive: color("#ffcf70"), emissiveIntensity: 0.2, roughness: .7 }));
          fl.position.set(x + (Math.random() - .5) * 120, -g + 14 + Math.random() * 20, -95);
          landRoot.add(fl);
        }
      }
    }

    const shadowTex = canvasTex("contactshadow", 128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      gr.addColorStop(0, "rgba(0,0,0,.62)");
      gr.addColorStop(0.55, "rgba(0,0,0,.28)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    landShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.85, depthWrite: false }));
    landShadow.scale.set(260, 70, 1);
    landShadow.position.z = -160;
    landRoot.add(landShadow);

    landRoot.visible = false;
  }

  function syncLand(t, land) {
    if (!landRoot) return;
    landRoot.visible = land;
    landSky.visible = land;
    if (!land) {
      sun.castShadow = false;
      renderer.toneMappingExposure = 0.9;
      document.body.classList.remove("land");
      return;
    }
    const b = landBiomeAt(run ? run.player.x : 0);
    const night = 0.35 + 0.35 * Math.sin(t * 0.022 + 1.2);
    landSkyMat.uniforms.uTop.value.set(b.id === "cave" ? "#2a2448" : b.id === "forest" ? "#4a9ac8" : b.id === "mountain" ? "#8fb8d8" : "#3e86c8");
    landSkyMat.uniforms.uMid.value.set(b.id === "cave" ? "#3a2e56" : b.id === "forest" ? "#a8d8e0" : "#9fd8ea");
    landSkyMat.uniforms.uBot.value.set(b.id === "cave" ? "#1a1628" : b.id === "forest" ? "#d8ecc8" : b.id === "mountain" ? "#e8f0f8" : "#e8f0d8");
    landSkyMat.uniforms.uTime.value = t;
    landSkyMat.uniforms.uNight.value = clamp(night * 0.62, 0, 0.7);
    landSkyMat.uniforms.uSun.value.set(b.id === "cave" ? "#b8a8ff" : "#ffe9b0");
    landSky.position.set(camera.x, -camera.y, -1250);
    if (landSun) {
      landSun.position.x = camera.x - 620;
      landSun.position.y = -camera.y + 300;
    }
    for (const cl of landClouds) {
      cl.position.x = camera.x - 900 + ((cl.userData.ph * 380 + t * 7) % 1800);
      cl.position.y = -camera.y + 430 + Math.sin(t * 0.05 + cl.userData.ph) * 40;
    }
    if (lagoon) {
      lagoon.position.y = -60 + Math.sin(t * 0.8) * 3;
      lagoonMat.uniforms.uTime.value = t;
    }
    if (landMotes) {
      landMotes.position.x = camera.x;
      landMotes.position.y = -camera.y;
      landMotes.rotation.z = Math.sin(t * 0.08) * 0.02;
      landMotes.visible = true;
    }
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 3.5;
    sun.color.set(b.id === "cave" ? "#b8b0e8" : "#ffe7c0");
    sun.intensity = (b.id === "cave" ? 0.65 : 1.15) * (1 - night * 0.42);
    hemi.intensity = b.id === "cave" ? 0.38 : 0.72;
    hemi.color.set(b.sky);
    hemi.groundColor.set("#3a4a28");
    renderer.toneMappingExposure = 0.82;
    document.body.classList.toggle("land", true);
    for (const s of landSway) s.o.rotation.z = s.baseZ + Math.sin(t * 0.7 + s.ph) * s.amp;
    if (landShadow && run) {
      const p = run.player;
      const g = landGroundAt(p.x);
      const gy = g === null ? -300 : g;
      landShadow.position.set(p.x, -gy + 6, -160);
      landShadow.scale.set(p.r * 2.1, p.r * 0.55, 1);
      landShadow.material.opacity = 0.28 + Math.sin(t * 1.4) * 0.03;
    }
    if (landGrass) {
      landGrass.position.x = 0;
    }
  }

  function makePoints(count, size, hex, opacity) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = color(hex);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 2400;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 1600;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 700;
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size, map: circleTex(), transparent: true, opacity,
      vertexColors: true, depthWrite: false, blending: THREE.AdditiveBlending,
      sizeAttenuation: true, alphaTest: 0.05
    });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    return p;
  }

  function buildLights() {
    hemi = new THREE.HemisphereLight(0xcaffff, 0x06212c, 0.34);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff2d0, 0.85);
    sun.position.set(420, 700, 900);
    sun.castShadow = false;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -1000;
    sun.shadow.camera.right = 1000;
    sun.shadow.camera.top = 700;
    sun.shadow.camera.bottom = -700;
    sun.shadow.camera.near = 100;
    sun.shadow.camera.far = 2600;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    scene.add(sun.target);
    const fill = new THREE.DirectionalLight(0x54d6ff, 0.28);
    fill.position.set(-600, -200, 400);
    scene.add(fill);
    playerLight = new THREE.PointLight(0x9bffee, 0.55, 700, 2);
    scene.add(playerLight);
  }

  /* ---------------- decor ---------------- */
  const decorMap = new Map();
  function buildRock(item) {
    const g = new THREE.Group();
    const pal = zoneVisual(item.y);
    const base = mat(mixHex(pal.bottom, "#16242c", 0.45), { r: 0.95, flat: true });
    const hi = mat(mixHex(pal.mid, "#40545a", 0.55), { r: 0.9, flat: true });
    const n = 2 + (item.scale > 1 ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const s = item.scale * (34 + Math.random() * 45) * (1 - i * 0.16);
      const m = mesh(g, GEO.dodeca, i === 0 ? base : hi, (Math.random() - 0.5) * s * 0.8, (Math.random() - 0.5) * s * 0.5, (Math.random() - 0.5) * 30, s, s * (0.55 + Math.random() * 0.5), s);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      m.castShadow = true;
    }
    g.position.set(item.x, -item.y, Z.decorBack);
    return g;
  }

  function buildPlant(item) {
    const g = new THREE.Group();
    const pal = zoneVisual(item.y);
    const tall = 150 + item.scale * 260;
    const stemMat = mat(mixHex(pal.accent, "#155c3e", 0.55), { r: 0.8 });
    const leafMat = mat(mixHex(pal.accent, "#1e7a4e", 0.4), { r: 0.65, side: THREE.DoubleSide });
    const stalk = mesh(g, GEO.cyl, stemMat, 0, tall * 0.5, 0, 4 + item.scale * 3, tall, 4 + item.scale * 3);
    stalk.castShadow = false;
    const leaves = new THREE.Group(); g.add(leaves);
    for (let i = 0; i < 5; i++) {
      const y = 26 + i * tall / 5.4;
      const l = mesh(leaves, GEO.sphere, leafMat, (i % 2 ? 1 : -1) * (28 + Math.random() * 16), y, 0, 8 + Math.random() * 7, 46 + Math.random() * 36, 5);
      l.rotation.z = (i % 2 ? 1 : -1) * (1.15 + Math.random() * 0.22);
      l.rotation.y = Math.random() * 0.7;
      l.castShadow = false;
    }
    g.position.set(item.x, -item.y, Z.decor);
    g.userData.leaves = leaves;
    g.userData.sway = item.sway || 0;
    return g;
  }

  function buildCoral(item) {
    const g = new THREE.Group();
    const pal = zoneVisual(item.y);
    const cm = mat(mixHex(pal.accent, "#ff8fc0", 0.55), { r: 0.55 });
    const n = 4 + Math.floor(item.scale * 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const h = 50 + Math.random() * 150 * item.scale;
      const b = mesh(g, GEO.cylLo, cm, Math.cos(a) * 20, h * 0.35, Math.sin(a) * 12, 8 + Math.random() * 8, h, 8);
      b.rotation.z = (Math.random() - 0.5) * 0.9;
      b.rotation.x = (Math.random() - 0.5) * 0.5;
      b.castShadow = false;
      const tip = mesh(g, GEO.sphereLo, cm, b.position.x + Math.sin(b.rotation.z) * h * 0.3, h * 0.7, b.position.z, 16 + Math.random() * 12, 16, 16);
      tip.castShadow = false;
    }
    g.position.set(item.x, -item.y, Z.decor);
    return g;
  }

  function syncDecor(t) {
    const cam = camera;
    const left = cam.x - 1100 / cam.zoom, right = cam.x + 1100 / cam.zoom;
    const top = cam.y - 700 / cam.zoom, bottom = cam.y + 700 / cam.zoom;
    const seen = new Set();
    for (const items of world.decor.values()) {
      for (const it of items) {
        if (it.x < left || it.x > right || it.y < top || it.y > bottom) continue;
        seen.add(it);
        let g = decorMap.get(it);
        if (!g) {
          g = it.kind === "rock" ? buildRock(it) : (it.zone >= 2 ? buildCoral(it) : buildPlant(it));
          g.userData.item = it;
          decorRoot.add(g);
          decorMap.set(it, g);
        }
        if (g.userData.leaves) {
          g.userData.leaves.rotation.z = Math.sin(t * 0.55 + g.userData.sway) * 0.045;
          g.userData.leaves.rotation.x = Math.cos(t * 0.4 + g.userData.sway) * 0.03;
        }
      }
    }
    for (const [it, g] of decorMap) {
      if (!seen.has(it)) {
        decorRoot.remove(g);
        decorMap.delete(it);
      }
    }
  }

  /* ---------------- entities ---------------- */
  const foodMap = new Map();
  const predMap = new Map();
  const cloneMap = new Map();
  let playerMesh = null, playerFormKey = "";

  function syncPlayer(t, dt) {
    if (!run) {
      if (playerMesh) { playerMesh.visible = false; }
      return;
    }
    const p = run.player;
    const key = run.form.seed + ":" + run.form.name + ":" + run.form.shape;
    if (!playerMesh || playerFormKey !== key) {
      if (playerMesh) entityRoot.remove(playerMesh);
      playerMesh = buildFormModel(run.form, p.r, {});
      playerMesh.userData.formKey = key;
      playerFormKey = key;
      entityRoot.add(playerMesh);
    }
    playerMesh.visible = true;
    playerMesh.position.set(p.x, -p.y, Z.creature);
    const evPulse = run.evolveT > 0 ? 1 + Math.sin((2.6 - run.evolveT) * 13) * 0.045 : 1;
    playerMesh.scale.setScalar(p.r * evPulse);
    const inner = playerMesh.userData.inner;
    inner.rotation.y = (p.facing || 1) < 0 ? Math.PI : 0;
    inner.position.y = Math.sin(t * 2 + p.x * 0.01) * 0.03;
    playerMesh.rotation.z = run.dead ? Math.min(1.2, run.dead.t * 1.5) : clamp(p.vy / 900, -0.25, 0.25);
    playerMesh.userData.anim(t, Math.hypot(p.vx, p.vy), p.eating > 0, run.dead);
    if (run.splitCd > 0) {
      // subtle cooldown shimmer
    }
    playerLight.position.set(p.x, -p.y, 120);
    playerLight.intensity = 0.5 + Math.sin(t * 3) * 0.08;
    camera.shake = camera.shake || 0;
  }

  function syncFoods() {
    const seen = new Set();
    for (const f of world.foods) {
      seen.add(f);
      let g = foodMap.get(f);
      if (!g) {
        g = buildFoodMesh(f.kind, f.r);
        entityRoot.add(g);
        foodMap.set(f, g);
      }
      g.visible = !run || f.medium === run.medium;
      g.position.set(f.x, -f.y, Z.food);
      g.scale.setScalar(f.r * (f.kind === "gold" || f.kind === "seed" ? 1.2 : 1));
      g.userData.core.rotation.y += 0.02;
      g.userData.core.rotation.x += 0.01;
      const pulse = 1 + Math.sin(world.t * 3 + f.phase) * 0.08;
      g.userData.glow.scale.setScalar(3.1 * pulse);
      g.userData.shell.scale.setScalar(2.1 * pulse);
    }
    for (const [f, g] of foodMap) if (!seen.has(f)) { entityRoot.remove(g); foodMap.delete(f); }
  }

  function syncPreds(t) {
    const seen = new Set();
    for (const pr of world.preds) {
      seen.add(pr);
      let g = predMap.get(pr);
      if (!g) {
        const def = PRED_TYPES[pr.type] || {};
        const body = mixHex(def.color || "#d05868", "#ffffff", 0.14);
        const dark = mixHex(body, "#241a12", 0.5);
        const pal = { light: "#ffe2e2", body, dark, accent: pr.role === "prey" ? "#ffd9a0" : body, nucleus: body, pupil: "#1a0008" };
        const shape = pr.shape || (pr.type === "eel" || pr.type === "worm" ? "worm" : pr.type === "jelly" ? "jelly" : pr.type === "fish" || pr.type === "diatom" ? "fish" : "microbe");
        g = buildFormModel({ shape, pal, tier: 3 }, pr.r, { pred: pr.role !== "prey", spikes: pr.type === "virus" || pr.type === "boar", variant: pr.type });
        g.userData.phase = pr.phase;
        entityRoot.add(g);
        predMap.set(pr, g);
      }
      g.visible = !run || pr.medium === run.medium;
      g.position.set(pr.x, -pr.y, Z.creature - 2);
      g.scale.setScalar(pr.r);
      const inner = g.userData.inner;
      inner.rotation.y = (pr.facing || 1) < 0 ? Math.PI : 0;
      g.rotation.z = clamp(pr.vy / 1200, -0.25, 0.25);
      g.userData.anim(t + (pr.phase || 0), Math.hypot(pr.vx, pr.vy), false, false);
      if (pr.stun > 0) {
        g.rotation.z += Math.sin(t * 18) * 0.05;
      }
    }
    for (const [pr, g] of predMap) if (!seen.has(pr)) { entityRoot.remove(g); predMap.delete(pr); }
  }

  function syncClones(t) {
    const seen = new Set();
    for (const cl of run.clones) {
      seen.add(cl);
      let g = cloneMap.get(cl);
      if (!g) {
        g = buildFormModel(cl.form, cl.r, {});
        entityRoot.add(g);
        cloneMap.set(cl, g);
      }
      g.position.set(cl.x, -cl.y, Z.clone);
      g.scale.setScalar(cl.r);
      g.userData.inner.rotation.y = (cl.facing || 1) < 0 ? Math.PI : 0;
      g.userData.anim(t + cl.phase, 50, false, false);
    }
    for (const [cl, g] of cloneMap) if (!seen.has(cl)) { entityRoot.remove(g); cloneMap.delete(cl); }
  }

  function syncParticles(dt) {
    const cam = camera;
    const arr = waterPts.geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 1] += dt * (4 + (i % 7) * 1.4);
      if (arr[i + 1] > cam.y + 800) { arr[i + 1] = cam.y - 800; arr[i] = cam.x + (Math.random() - 0.5) * 2400; }
      if (Math.abs(arr[i] - cam.x) > 1300) arr[i] = cam.x + (Math.random() - 0.5) * 2200;
    }
    waterPts.geometry.attributes.position.needsUpdate = true;
    const b = bubblePts.geometry.attributes.position.array;
    for (let i = 0; i < b.length; i += 3) {
      b[i + 1] += dt * (22 + (i % 9) * 3);
      if (b[i + 1] > cam.y + 800) { b[i + 1] = cam.y - 800; b[i] = cam.x + (Math.random() - 0.5) * 1800; }
    }
    bubblePts.geometry.attributes.position.needsUpdate = true;
    // real particles from bursts
    const bp = burstPts.geometry.attributes.position.array;
    const bc = burstPts.geometry.attributes.color.array;
    const n = Math.min(world.particles.length, 320);
    for (let i = 0; i < 320; i++) {
      if (i < n) {
        const p = world.particles[i];
        bp[i * 3] = p.x; bp[i * 3 + 1] = -p.y; bp[i * 3 + 2] = Z.fx;
        const c = new THREE.Color(p.color || "#aaffee");
        bc[i * 3] = c.r; bc[i * 3 + 1] = c.g; bc[i * 3 + 2] = c.b;
      } else { bp[i * 3 + 1] = -99999; }
    }
    burstPts.geometry.attributes.position.needsUpdate = true;
    burstPts.geometry.attributes.color.needsUpdate = true;
  }

  /* ---------------- main ---------------- */
  function init() {
    if (ready || failed) return active;
    const canvas = document.getElementById("gl");
    if (!canvas || typeof THREE === "undefined") { fail("three missing"); return false; }
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      renderer.setSize(W, H, false);
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.9;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x000000, 0);
      scene = new THREE.Scene();
      scene.fog = null;
      cam3 = new THREE.PerspectiveCamera(32, W / H, 8, 7000);
      makeGeo();
      buildLights();
      buildBackground();
      decorRoot = new THREE.Group(); scene.add(decorRoot);
      entityRoot = new THREE.Group(); scene.add(entityRoot);
      fxRoot = new THREE.Group(); scene.add(fxRoot);
      ready = true; active = true;
      document.body.classList.add("webgl");
      document.getElementById("gl").addEventListener("webglcontextlost", (e) => { e.preventDefault(); active = false; fail("context lost"); });
      resize(W, H, 1);
      return true;
    } catch (e) {
      fail(e && e.message ? e.message : String(e));
      return false;
    }
  }

  function fail(reason) {
    if (!failed) {
      failed = true;
      active = false;
      document.body.classList.remove("webgl");
      try { console.warn("Life Loop 3D unavailable, using 2D renderer:", reason); } catch (e) {}
    }
  }

  function resize(w, h, scale) {
    if (!ready) return;
    renderer.setPixelRatio(clamp(scale * (window.devicePixelRatio || 1), 0.7, 1.5));
    renderer.setSize(W, H, false);
    cam3.aspect = W / H;
    cam3.updateProjectionMatrix();
  }

  function updateCamera3(t) {
    const c = run ? camera : menuCam;
    const zoom = run ? camera.zoom : (1 + Math.sin(t * 0.12) * 0.02);
    const dist = (H / 2) / Math.tan(cam3.fov * 0.5 * DEG) / clamp(zoom, 0.35, 1.4);
    const shake = run && camera.shake ? camera.shake : 0;
    const sx = shake ? Math.cos(camera.shakeT) * shake : 0;
    const sy = shake ? Math.sin(camera.shakeT * 1.3) * shake : 0;
    cam3.position.set(c.x + sx, -c.y + sy, dist);
    cam3.lookAt(c.x + sx, -c.y + sy, 0);
    cam3.updateProjectionMatrix();
    const y = c.y;
    const z = zoneVisual(y);
    const depth = clamp((y + 300) / 5600, 0, 1);
    bgMat.uniforms.uTop.value.set(z.top);
    bgMat.uniforms.uMid.value.set(z.mid);
    bgMat.uniforms.uBot.value.set(z.bottom);
    bgMat.uniforms.uAccent.value.set(z.accent);
    bgMat.uniforms.uDepth.value = depth;
    bgMat.uniforms.uTime.value = t;
    bgMesh.position.set(c.x, -c.y, Z.bg);
    surfaceMesh.position.set(c.x, 300 + Math.sin(t * 0.4) * 4, Z.ray);
    surfaceMat.uniforms.uTime.value = t;
    surfaceMat.uniforms.uOpacity.value = clamp(1 - y / 1600, 0.03, 0.28);
    rayGroup.position.set(c.x, 0, 0);
    for (const m of rayGroup.children) {
      m.position.x = m.userData.baseX + Math.sin(t * 0.12 + m.userData.ph) * 18;
      m.material.opacity = clamp((1 - depth) * (0.12 + (m.userData.ph % 1) * 0.1), 0, 0.3);
    }
    sun.position.set(c.x + 420, -y + 700, 900);
    sun.target.position.set(c.x, -y, 0);
    if (scene.fog) {
      scene.fog.color.set(z.bottom);
      scene.fog.density = 0.00042 + depth * 0.00055;
    }
    hemi.color.set(z.top);
    hemi.groundColor.set(z.bottom);
    hemi.intensity = 0.3 + (1 - depth) * 0.18;
    renderer.setClearColor(new THREE.Color(z.bottom), 0);
    waterPts.material.opacity = 0.38 + (1 - depth) * 0.25;
    bubblePts.material.opacity = 0.5 + (1 - depth) * 0.3;
    if (surfaceMesh) surfaceMesh.visible = y > -420;
  }

  function menuScene(t) {
    if (!menuGroup) {
      menuGroup = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const f = makeForm(2 + i * 3, 1234 + i);
        const g = buildFormModel(f, 46 + i * 8, {});
        g.userData.menu = { x: -300 + i * 330, y: 60 - i * 90, ph: i * 2 };
        menuGroup.add(g);
      }
      for (let i = 0; i < 10; i++) {
        const fd = buildFoodMesh(i === 3 ? "gold" : "green", 10);
        fd.userData.menu = { x: -600 + i * 130, y: -120 + Math.sin(i) * 160, ph: i };
        menuGroup.add(fd);
      }
      scene.add(menuGroup);
    }
    const c = menuCam;
    menuGroup.position.set(c.x, -c.y, 0);
    for (const g of menuGroup.children) {
      const m = g.userData.menu;
      g.position.x = m.x + Math.sin(t * 0.4 + m.ph) * 20;
      g.position.y = m.y + Math.cos(t * 0.33 + m.ph) * 18;
      g.rotation.z = Math.sin(t * 0.5 + m.ph) * 0.08;
      if (g.userData.anim) g.userData.anim(t + m.ph, 30, false, false);
    }
  }

  function render(ts) {
    if (!ready) return;
    const t = ts / 1000;
    frames++;
    updateCamera3(t);
    if (run) {
      if (menuGroup) menuGroup.visible = false;
      syncPlayer(t, 0);
      syncFoods();
      syncPreds(t);
      syncClones(t);
      syncParticles(1 / 60);
      playerLight.visible = true;
    } else {
      playerLight.visible = false;
      if (menuGroup) menuGroup.visible = false;
      if (playerMesh) playerMesh.visible = false;
      for (const [, g] of foodMap) entityRoot.remove(g);
      foodMap.clear();
      for (const [, g] of predMap) entityRoot.remove(g);
      predMap.clear();
      for (const [, g] of cloneMap) entityRoot.remove(g);
      cloneMap.clear();
      decorRoot.visible = false;
      syncParticles(1 / 60);
    }
    decorRoot.visible = false;
    syncLand(t, !!(run && run.medium === "land"));
    if (surfaceMesh) surfaceMesh.visible = false;
    if (bgMesh) bgMesh.visible = false;
    if (rayGroup) rayGroup.visible = false;
    if (waterPts) waterPts.visible = false;
    if (bubblePts) bubblePts.visible = false;
    renderer.render(scene, cam3);
  }

  return {
    get active() { return active; },
    get ready() { return ready; },
    get scene() { return scene; },
    get renderer() { return renderer; },
    get camera() { return cam3; },
    init, resize, render, fail
  };
})();
