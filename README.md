[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/c6mnxczqw8-beep/makefun-turkeygame-20261128/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/c6mnxczqw8-beep/makefun-turkeygame-20261128/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble Run — a turkey escape game

Thanksgiving is coming, and Farmer Hank has sharpened the carving knife. You are Gus, the
turkey: a side-scrolling runner across three stages — the farmyard, the orchard and the kitchen
yard — to the freedom gate 1,000 m away.

Jump the hay bales, fences, carving knives and ovens; duck under the low branches; splash
through mud only if you must (it slows you and the farmer gains); grab corn to keep your
distance. Three hearts, a farmer chase meter, a score, and two endings: caught, or escaped.

**Controls:** ↑ / SPACE / W jump (press twice to flap), ↓ duck, ← ease off, → surge, P pause.
Touch buttons appear on touch screens.

No build step, no libraries, no network: plain ES modules and one canvas, running entirely
from the files in `game/`.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).

## Layout

- `game/src/world.js` — the rules: turkey, farmer chase, obstacles, stages, collisions, endings
- `game/src/render.js` — all canvas drawing: scenery, characters, HUD, title and end panels
- `game/src/config.js` — tuning numbers and the autumn palette
- `game/src/input.js` — keyboard and touch input
- `game/src/random.js` — the seeded generator that makes runs (and screenshots) repeatable
- `game/src/shots.js` — the `?shot=start|play|end` scenes used for the screenshots
- `game/src/main.js` — boot, the fixed-step loop, screens and the little WebAudio synth
- `screenshots/` — real renders of the game (see `shots.json`)

MIT licensed.
