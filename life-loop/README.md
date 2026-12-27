# Life Loop — a 14-form evolution odyssey

A complete 2D evolution game in **one HTML file**. No build step, no dependencies,
no images, no fonts, no audio files: every creature, world and sound is generated
in code at runtime.

You are trapped in a planet's evolution cycle. Start as a bacterium in a warm pond,
eat, grow a body with legs, wings and hands, and climb fourteen forms to build a
machine that breaks the loop. Death is not the end — it drops you back one form and
leaves a **memory** that makes the next life a little easier.

The whole game presents as a **16:9 landscape stage** (1280×720 design space). It
scales to fill any screen without stretching, and letterboxes on portrait screens.
Portrait shows a **"Best played sideways"** card with a one-tap *Play in this window*
option, so narrow desktop panes and embedded previews are never stuck. On phones it
is built around a left thumb-stick and a right ability button, both clear of notches
and edges.

## Play

Any static file server works:

```bash
cd life-loop
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly also works. The file is fully self-contained, so it
can be dropped on any static host.

### Controls

| Input | Action |
|---|---|
| `←` `→` / `A` `D` | Move |
| `↑` `↓` / `W` `S` | Move up/down (swim/fly) or jump (ground forms) |
| `Space` | Use your form's ability (hold for burrow, camouflage, build, etc.) |
| `P` / `Esc` | Pause / resume |
| `M` | Mute |
| `F` | Fullscreen |
| `Enter` | Start, restart, or resume |
| `R` | Restart on pause / game over / victory |
| `H` | How to play (start screen) |
| `T` | Evolution tree (start screen) |

On touch devices a joystick appears bottom-left and a context-sensitive ability
button bottom-right. The pause button sits top-right with the sound toggle.
"Touch: on/off" in the pause menu forces the on-screen controls on a desktop.

## The loop

- **Food** has a green outline and fills the **evolution bar**. When the bar is full,
  the next form unlocks with a 2-second morph animation.
- **Predators** have a red outline and a red ring. They chase, charge, drift, fly or
  shoot. The red ring is a warning, not decoration.
- **Dying** drops you back one form (never below the first form of the current world),
  adds one **memory perk**, and restarts the current world at its checkpoint.
- **Three deaths end the run** on the game-over screen.
- **Memory perks** persist between runs in `localStorage` (key `lifeLoop.save.v1`):
  extra speed, health, food value, shorter cooldowns, more energy, or regeneration.
- Each world ends with an arena, a **world boss**, and a gate to the next world.
  The final world ends at an altar where the modern human builds the escape machine
  by holding the ability button.

## The fourteen forms

| # | Form | Ability | Weakness |
|---|---|---|---|
| 1 | Bacterium | Split — leave a decoy predators chase | Very fragile |
| 2 | Amoeba | Stretch — grab distant food | Slow |
| 3 | Jellyfish | Sting — pulse venom at nearby predators | Drifts, hard to steer |
| 4 | Worm | Burrow — hide in the silt | Cannot swim fast |
| 5 | Fish | Dash — burst forward, damaging anything hit | Must stay in water |
| 6 | Frog | Tongue — snatch food or stun a predator | Weak on dry land |
| 7 | Lizard | Camouflage — fade and slow your hunters | Slow in the cold |
| 8 | Dinosaur | Stomp — shake the ground and stun | Needs a lot of food |
| 9 | Bird | Dive — fold and dive through the air | Low health |
| 10 | Mouse | Squeeze — slip through tight gaps | Hunted constantly |
| 11 | Wolf | Pack call — summon spirit wolves | Burns energy fast |
| 12 | Monkey | Throw — hurl a stone; swing from vines | Weak in water |
| 13 | Early human | Firebrand — a torch that burns attackers | No natural armour |
| 14 | Modern human | Build — the final escape machine at the altar | No natural weapons |

## Worlds and bosses

| World | Forms | Look | Boss |
|---|---|---|---|
| 1 · Tiny Pond | 1–4 | Turquoise water, light shafts, coral seabed | **The Gulper** — a lantern-jawed pond mouth |
| 2 · River & Swamp | 5–7 | Half water, half tooth; reeds and mud | **Miremaw** — a crocodile of the shallows |
| 3 · Jungle & Sky | 8–9 | Green below, gold above; vines and sun | **Stormwing** — a pterosaur in the canopy |
| 4 · Forest | 10–12 | A dusk that watches back; bioluminescence | **Old Grey** — the wolf that remembers |
| 5 · Village | 13–14 | The last warm place; huts and lanterns | **The Loop Keeper** — the machine that keeps the cycle |

Every world is wider than the screen and uses a follow camera with a slight
look-ahead, plus its own hazards: vents and currents, cold mist and mud, thorns and
wind, fog and fire. Bosses have telegraphed attacks, a phase change at 50% health,
and an exposed window that takes extra damage.

## Screens

Start · How to play · Evolution tree (all 14 forms with stats) · Game · Pause ·
Game over · Victory. The evolution tree is also reachable from the pause menu, and
every form opens a detail card with its full stats, ability and weakness.

## Technical notes

- **One file.** `index.html` holds the CSS, DOM shell and the whole game engine.
  There are no external requests.
- **Art.** All creatures, bosses, terrain, props and UI icons are drawn from canvas
  paths and gradients. The HUD icons are repainted on small canvases.
- **Audio.** A tiny WebAudio synth generates every sound effect and the ambient
  music. Audio starts on the first user gesture, as browsers require.
- **Scaling.** `#stage` is a fixed 1280×720 box transformed with
  `translate(...) scale(...)` from a top-left origin, so it fills wide screens,
  letterboxes cleanly and never stretches. The canvas backing store is scaled by
  device pixel ratio and clamped for performance.
- **Touch.** Pointer Events with capture, dead-zone joystick math, and
  `touch-action: none` on the controls. The stage itself is not scrollable.
- **Safe areas.** HUD and controls use `env(safe-area-inset-*)`; the stage is
  letterboxed on phones, which keeps controls away from notches.
- **Responsive text.** When the stage is scaled below 0.72 (phone landscape), a
  `compact` class enlarges HUD and menu text so it stays readable at physical size.
- **Persistence.** `lifeLoop.save.v1` stores best form/world, runs, wins, sound and
  music preferences, screen shake, and unlocked memory perks. To reset:
  `localStorage.removeItem("lifeLoop.save.v1")`.

### Debug console

`window.LifeLoop` is exposed for testing:

```js
LifeLoop.state()                   // snapshot of the current run
LifeLoop.debug.goto(world, stage)  // jump to a world/stage
LifeLoop.debug.addEvo(100)         // fill the evolution bar
LifeLoop.debug.killBoss()          // finish the current boss
LifeLoop.debug.win()               // victory screen
LifeLoop.debug.freeze() / resume() // stop/start the frame loop
```

## Files

- `index.html` — the entire game.
- `README.md` — this document.
