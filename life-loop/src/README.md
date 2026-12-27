# Life Loop sources

The shipped `../index.html` is a single self-contained file. These sources are
the editable version; there is no bundler and no npm install.

```
template.html   markup + CSS, with the script injection marker
render3d.js     Three.js / WebGL renderer (creatures, water decor, land terrain)
core.js         DOM, save/settings, input, sound, screen layout
art.js          painted 2D water + land backdrops and 2D fallback drawing
world.js        zones, stages, biomes, forms, spawns, creature AI
game.js         run state, movement, eating, growth, death, render bridge
ui.js           HUD, avatar, evolution reveal, boot, window.LifeLoop debug API
vendor/         Three.js r149 UMD build (MIT, see THREE-LICENSE.txt)
```

Rebuild from the repository root:

```bash
node life-loop/src/build.mjs
```

Then serve `life-loop/` with any static server. The build does not fetch
anything, and the output has no external requests.

Quick checks:

```bash
node --check life-loop/src/game.js
node --check life-loop/src/world.js
node life-loop/src/build.mjs
```
