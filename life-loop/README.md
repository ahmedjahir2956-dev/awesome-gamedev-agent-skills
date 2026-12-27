# Life Loop

Two games live in this folder, both fully self-contained HTML files with no
build step, no dependencies and no external assets.

| File | Game | What it is |
|---|---|---|
| [`index.html`](index.html) | **Life Loop: Endless Evolution** | A real-3D hybrid evolution game: microscope to land predator across six stages — the main game. |
| [`odyssey.html`](odyssey.html) | **Life Loop: An Evolution Odyssey** | The original 14-form, 5-world story with bosses and an ending. |

The rest of this file documents the endless game. The classic story keeps its
own in-game tutorials and is described in the [Odyssey section](#the-14-form-odyssey).

## Play

Any static file server works:

```bash
cd life-loop
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly also works — everything is inlined, including the
CSS, Three.js, the renderer and the sound engine. Progress is saved to
`localStorage` under `lifeLoop.endless.v1`.

## Sources

[`src/`](src/) holds the editable version of the game and a zero-dependency
build script. The shipped `index.html` is generated and should not be hand-edited:

```bash
node life-loop/src/build.mjs   # from the repository root
```

`src/vendor/three.min.js` is Three.js r149 (MIT). The build does not download
anything and the resulting page makes no external requests.

## The loop

You begin as a single-celled organism in a living ocean. Eat, grow, evolve, and
carry the same life through six stages — microscopic water, the aquatic food
chain, the shoreline, land survival, advanced evolution and the ultimate
predator tier. One body, one life, one continuous journey.

- **Hold to eat.** Hold `E` or the green **EAT** button. The mouth searches for
  the nearest edible target, pulls it in and absorbs it. Food raises **mass**,
  **size** and **EXP**; red/berry food also heals. Too-strong creatures are
  rejected and the button dims.
- **Universal food chain.** Every creature has size, mass, strength, health,
  speed and a predator/prey role. Smaller and weaker organisms are edible;
  larger and stronger ones can eat you. Similar sizes compete and damage each
  other instead of swallowing cleanly.
- **AI lives without you.** Predators select weaker prey, chase, eat and grow;
  prey detect threats, flee, avoid stronger creatures and compete for the same
  food. Other creatures hunt each other even when you stand still.
- **Split** spends energy to punch out a decoy clone and stun nearby predators.
  The clone draws attention and can be sacrificed.
- **Evolve** with `V` or the Evolve button when EXP is full. Evolution rebuilds
  the 3D body, unlocks new movement and traits, and at level 11 grows lungs so
  you can leave the water.
- **Grow.** The growth line fills with every meal. A growth surge makes the body
  visibly larger and tougher, which unlocks bigger prey.
- **Land.** After the air-breather evolution, swim up out of the lagoon and walk
  onto the beach. Sprint, jump, hunt berries and seeds, dive back through the
  lagoon, and watch the air bar: lungs drain on land and refill in water.
- **Death ends the journey.** If a larger creature eats you, or you drown or run
  out of health, the death animation plays and the game-over screen offers a
  **rebirth**: a brand-new microscopic run in a freshly randomised ecosystem.
  Saved sound/quality settings and the best-level record persist.

### Six stages

| Stage | Levels | What changes |
|---|---|---|
| 1 · Microscopic water | 1–4 | Paramecium-scale cells, cilia, tiny food, first viruses |
| 2 · Aquatic world | 5–10 | Worms, jellies, crustaceans, fish, deeper zones and rich food |
| 3 · Water to land | 11–15 | Amphibian body, lungs, the lagoon and the first beach |
| 4 · Land survival | 16–22 | Forests, grasslands, mountains and caverns; berries, seeds, land prey |
| 5 · Advanced evolution | 23–32 | Bigger mammals and birds, new movement, competing predators |
| 6 · Ultimate evolution | 33+ | Giant rare predators, apex forms, ancient biomes |

### HUD

- **Health** (red) — reaching zero starts a death.
- **Energy** (blue) — regenerates over time and pays for Split.
- **Air** (pale blue) — appears on land; drains while walking and refills in water.
- **EXP** (gold) — fills the Evolve button's ring; the goal chip and the form
  card show the same progress.
- **Growth** — mass gained from eating; the bar fills toward a growth surge.
- **Stage line** — current stage name and number.
- **Form card** — current name, level and the next level's requirement.
- **Zone chip** — depth/zone in water, biome name on land.
- **Evolve button** — `--p` ring tracks EXP; it pulses and reads `READY` when
  you can evolve.
- **EAT / Split buttons** — hold EAT to feed; Split shows a radial cooldown.

## Controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` / arrow keys | Swim; walk on land |
| `W` / up on land | Jump |
| Drag the thumb-stick | Swim / walk (touch or mouse) |
| `E` (hold) / EAT button | Hold to eat the nearest edible target |
| `Space` / Split button | Split: clone + shockwave |
| `V` / Evolve button | Evolve when EXP is full |
| `Esc` / `P` / pause button | Pause |
| `M` | Sound on/off |
| `F` | Fullscreen |
| `Enter` | Start / resume / restart |
| `R` | Restart from pause or game over |

The 16:9 stage scales to any viewport. On phones the controls are a left
thumb-stick, a right EAT button, Split and Evolve; the HUD switches to a compact
layout when the stage is scaled below 0.72. Portrait shows a "best played
sideways" card with a **Play in this window** button, so narrow previews are
never stuck. There are no timer watchdogs: pause simply stops the update.

## The endless world

The simulation is a 2D side-view plane, rendered with real 3D art, and is
procedurally streamed rather than split into levels:

- Horizontal travel and depth are **unbounded**. The ocean continues downward;
  above the surface, the land continues left and right through beach, forest,
  grassland, mountain, cavern and ancient wilds biomes.
- The lagoon around the starting point is open water; solid ground rises on both
  sides after lungs evolve. Walk back into the lagoon to return to the sea.
- Decoration chunks (rocks, kelp, coral) are generated deterministically from
  chunk coordinates and recycled as you swim away.
- Food, predators, bubbles and plankton spawn in a moving ring around the
  camera; the population scales with view size and evolution level.
- Five named depth zones fade into a sixth, the **Midnight Zone**, and the deep
  keeps going:

| Zone | Depth | Feel |
|---|---|---|
| Sunlit Shallows | 0–65 m | Bright turquoise, god rays, small viruses and diatoms |
| Kelp Forest | 65–175 m | Green water, dense blades, worms join the hunt |
| Coral Shelf | 175–300 m | Violet coral, jellies and ambush predators |
| Twilight Trench | 300–440 m | Cold blue, eels and fish |
| Abyssal Plain | 440–600 m | Near-black water, sparse bioluminescence |
| Midnight Zone | 600 m+ | The open deep; the food is richer and so are the teeth |

## Evolution

`makeForm(level, seed)` generates a form deterministically from the run seed and
the level.

- Archetypes are chosen by band: microbe (1–3), worm (4–6), jelly/crustacean
  (7–9), fish (10), amphibian (11–12), amphibian/mammal (13–15),
  mammal/bird (16–18), human/mammal (19–21), and a mixed
  energy/human/bird/mammal/amphibian pool from 22 upward. Fish are never chosen
  for a land stage, so an air-breathing form can always walk.
- Names are drawn from archetype-specific pools with random epithets
  (`Golden`, `Void`, `Tidal`, …), so a bird is never called a dolphin.
- Every form carries one passive trait: speed, max health, energy regen, EXP
  gain, split cooldown, contact spines or slow health regeneration.
- Level requirements grow as `20 × level^1.35`; food value grows with level and
  with depth/biome, so the pace stays readable while the numbers keep climbing.
  There is no cap.
- Level 11 unlocks lungs, the beach and the air meter. Level 16 extends lung
  capacity. Level 23 introduces giant rare predators.

Death and rebirth:

- Health zero, drowning or being swallowed triggers a cinematic death. The body
  shrinks and is pulled into the killer, particles burst, the camera shakes and
  the game-over panel follows.
- Rebirth starts a completely new level-1 microscopic run with a new seed and a
  fresh ecosystem. Growth, mass, size, evolution, air and position all reset.
- The best level/form and the saved sound setting persist across runs.

## Technical notes

- **One file.** `index.html` inlines markup, CSS, the Three.js renderer, audio
  and save logic. `src/` contains the editable sources and a build script; the
  shipped page remains dependency-free and offline.
- **Real 3D, 2D gameplay.** Gameplay remains a side-view 2D simulation. The
  renderer is Three.js r149 (WebGL) with a perspective camera, layered parallax
  depths, textured and lit creatures, dynamic hills/trees/rocks, shadows, sky,
  day/night lighting and particles. The painted 2D water backdrop remains behind
  the 3D creatures/food for the best underwater composition; land uses a full 3D
  terrain strip, sky, sun, clouds and biome dressing, with a translucent lagoon
  plane (animated ripples and a foam line) marking the shore.
- **Hybrid fallback.** If WebGL is missing or the context is lost, the game
  switches to the canvas renderer and keeps playing, including a painted land
  backdrop.
- **Creature models.** Each species gets a procedural 3D body: microbe cilia,
  eyes and mouth; worm segments; jelly tentacles; crustacean legs/claws; fish
  fins and teeth; amphibian legs; mammal bodies with per-species ears, antlers,
  tusks, tails and claws; birds with wings and talons; human and energy forms.
  Procedural scale textures, standard materials, emissive accents and shadow
  casting are generated in code.
- **Streaming.** Decor chunks and entities are generated around the camera and
  discarded behind it, so memory and draw cost stay flat while the world grows
  without end. Land terrain/trees/grass are frustum-culled static meshes.
- **Renderer details.** 1280×720 design space scaled with one `transform`;
  device-pixel-ratio capped; ACES tone mapping; sRGB output; 2048 shadow maps on
  land; instanced grass; a single instanced terrain strip.
- **Responsive UI.** `body.compact` raises HUD sizes when the stage is small;
  safe-area insets are respected on phones.
- **Audio.** WebAudio oscillators/filtered noise for eat, grow, evolve, hurt,
  death and UI; a filtered-noise ambience bed switches between water, forest,
  mountain, land and cave; each of the six stages gets its own sparse musical
  arpeggio. Unlocked on the first gesture with one mute toggle.
- **No watchdog timers.** The game loop uses `requestAnimationFrame` with a
  clamped delta; pause and death timers advance inside `update(dt)`.

## Debug API

Open the console and use `window.LifeLoop`:

```js
LifeLoop.start()                 // start a run
LifeLoop.state()                 // level, form, hp, xp, depth, zone, camera…
LifeLoop.screen                  // "start" | "game" | "pause" | "gameover"
LifeLoop.debug.freeze()          // stop the loop for screenshots
LifeLoop.debug.resume()
LifeLoop.debug.step(1 / 60, 120)  // advance 120 fixed steps while frozen
LifeLoop.debug.setScale(0.5)     // render at half resolution (readback-friendly)
LifeLoop.debug.addXp(500)
LifeLoop.debug.evolve()
LifeLoop.debug.setLevel(20)
LifeLoop.debug.gotoDepth(4200)   // jump to a zone and repopulate
LifeLoop.debug.gotoLand(700)     // unlock lungs, stand on land, repopulate
LifeLoop.debug.moveTo(12000, 3000)
LifeLoop.debug.split()
LifeLoop.debug.damage(40)
LifeLoop.debug.kill()
LifeLoop.debug.god(true / false)
LifeLoop.debug.spawnFood("gold")
LifeLoop.debug.spawnPred("fish")
LifeLoop.debug.clearPreds()
LifeLoop.debug.resetSave()
```

## The 14-form odyssey

[`odyssey.html`](odyssey.html) is the original story game, preserved in full.
Start as a bacterium in the Tiny Pond and climb fourteen hand-authored forms
across five worlds (Tiny Pond, River & Swamp, Jungle & Sky, Forest, Village),
with a boss gate per world and a final altar build. It keeps its own controls
(hold `Space` for burrow/camouflage/build abilities), its evolution tree, its
memory perks and its ending screen. The endless game links to it from the start
screen; it is also self-contained and can be opened on its own.
