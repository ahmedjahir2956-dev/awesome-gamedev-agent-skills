# Life Loop

Two games live in this folder, both fully self-contained HTML files with no
build step, no dependencies and no external assets.

| File | Game | What it is |
|---|---|---|
| [`index.html`](index.html) | **Life Loop: Endless Evolution** | An infinite ocean and unlimited evolution — the main game. |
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
CSS, the renderer and the sound engine. Progress is saved to `localStorage` under
`lifeLoop.endless.v1`.

## The loop

You are a paramecium in an ocean with no far wall. Eat, split, and evolve into
whatever the run makes of you. There is no final body and no level cap.

- **Eat** green cells to fill EXP. Gold cells are worth four times as much. Red
  cells mend health.
- **Split** spends energy to punch out a decoy clone and stun nearby predators.
  The clone draws attention and can be sacrificed.
- **Evolve** when the EXP bar is full. Every evolution is a newly generated
  body, palette and passive trait — microbe, worm, jelly, crustacean, fish,
  amphibian, mammal, bird, human, or something past all of those.
- **Death** drops you back one form but permanently grants a **memory perk**
  (health, speed, energy, EXP, split cooldown or invulnerability). Three deaths
  end the run.
- **Depth** changes everything: light, palette, food value, predators and the
  forms that appear. Dive as far as you like.

### HUD

- **Health** (red) — reaching zero starts a death.
- **Energy** (blue) — regenerates over time and pays for Split.
- **EXP** (green) — fills the Evolve button's ring; the goal chip and the form
  card show the same progress.
- **Form card** — current name, level and the next level's requirement.
- **Zone chip** — current depth in metres and the zone name.
- **Evolve button** — `--p` ring tracks EXP; it pulses and reads `READY` when
  you can evolve.
- **Split button** — a radial cooldown sweep covers the icon while it recharges.

## Controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` / arrow keys | Swim in any direction |
| Drag the thumb-stick | Swim (touch or mouse) |
| `Space` / Split button | Split: clone + shockwave |
| `E` / Evolve button | Evolve when EXP is full |
| `Esc` / `P` / pause button | Pause |
| `M` | Sound on/off |
| `F` | Fullscreen |
| `Enter` | Start / resume / restart |
| `R` | Restart from pause or game over |

The 16:9 stage scales to any viewport. On phones the controls are a left
thumb-stick, a right Split button and a larger Evolve button; the HUD switches to
a compact layout when the stage is scaled below 0.72. Portrait shows a "best
played sideways" card with a **Play in this window** button, so narrow previews
are never stuck. There are no timer watchdogs: pause simply stops the update.

## The endless ocean

The world is a procedurally streamed 2D plane, not a set of levels:

- Horizontal travel and depth are **unbounded** (the only soft limit is the
  ocean surface above the starting pond).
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

## Unlimited evolution

`makeForm(level, seed)` generates a form deterministically from the run seed and
the level, so dropping a level after death returns the body you had before.

- Archetypes are chosen by band: microbe (1–3), worm (4–6), jelly/crustacean
  (7–9), fish (10–12), amphibian/mammal (13–15), mammal/bird (16–18),
  human/mammal (19–21), and a mixed energy/human/bird/mammal/fish pool from 22
  upward.
- Names are drawn from archetype-specific pools with random epithets
  (`Golden`, `Void`, `Tidal`, …), so a bird is never called a dolphin.
- Every form carries one passive trait: speed, max health, energy regen, EXP
  gain, split cooldown, contact spines or slow health regeneration.
- Level requirements grow as `20 × level^1.35`; food value grows with level and
  with depth, so the pace stays readable while the numbers keep climbing. There
  is no cap.

Death and memory:

- Death one and two return you one form lower with full health, a cleared
  threat radius and a new permanent perk.
- Death three ends the run. The start screen and game-over panel show the best
  level and form ever reached.

## Technical notes

- **One file.** `index.html` inlines markup, CSS, renderer, audio and save logic.
- **Canvas, no assets.** Every rock, kelp blade, coral, creature, HUD glyph and
  sound is generated in code. Sprites are pre-rendered once into offscreen
  canvases; glows use cached radial-gradient sprites instead of per-entity
  `shadowBlur`.
- **Streaming.** Chunks and entities are generated around the camera and
  discarded behind it, so memory and draw cost stay flat while the world grows
  without end.
- **Renderer.** 1280×720 design space scaled with one `transform`; the canvas is
  resized for device pixel ratio and capped for performance. Parallax rocks,
  caustics, god rays, bokeh, plankton and a foreground vignette build the water
  column; the palette is chosen from the current depth.
- **Responsive UI.** `body.compact` raises HUD sizes when the stage is small;
  safe-area insets are respected on phones.
- **Audio.** WebAudio oscillators and filtered noise, unlocked on the first
  gesture, with a single mute toggle.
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
