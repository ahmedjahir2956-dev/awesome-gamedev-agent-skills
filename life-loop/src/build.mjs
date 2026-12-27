#!/usr/bin/env node
// Rebuild ../index.html from the editable sources.
// Usage: node life-loop/src/build.mjs   (from the repository root)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const files = [
  "vendor/three.min.js",
  "render3d.js",
  "core.js",
  "art.js",
  "world.js",
  "game.js",
  "ui.js"
];
const js = files
  .map((f) => `\n/* ===== ${f} ===== */\n` + fs.readFileSync(path.join(here, f), "utf8"))
  .join("\n");
const template = fs.readFileSync(path.join(here, "template.html"), "utf8");
const marker = "/* GAME SCRIPT INJECTED BELOW */";
if (!template.includes(marker)) throw new Error("template.html is missing the injection marker");
const out = template.replace(marker, js);
fs.writeFileSync(path.join(here, "..", "index.html"), out);
console.log(`built life-loop/index.html (${(out.length / 1024).toFixed(0)} KB)`);
