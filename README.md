# ★ Starlight Greenhouse

[![make.fun](https://make.fun/badge.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

An original gardening game for the [make.fun "Make the best gardening game" bounty](https://make.fun/c/best-gardening-game-20261201-2200) ($100, 50 paid places).

Grow exotic star-fruit inside a climate-controlled glass greenhouse. Plant seeds in 8 beds,
water them with the can, tune the temperature and humidity dials to each crop's taste,
harvest when the fruit glows, and sell when the season's bonus crop pays double.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server).
Keyboard + mouse, no network, no external files — all art is canvas-drawn, all sound is
synthesized WebAudio.

- **Plant:** pick a seed (keys 1–5) and click an empty bed.
- **Water:** the watering can is always in hand (key C) — click a bed to soak it. Dry beds don't grow.
- **Harvest:** click a glowing, ripe crop (key H switches to the harvest tool).
- **Climate:** temperature and humidity dials (arrow keys, or the +/− buttons) — each crop grows
  fastest inside its own comfort band.
- **Sell:** the Sell Harvest button pays out; the season's bonus crop sells for double.
- **End Day (N):** crops grow on watered soil, moisture decays, the tank tops up.
  Seven days make a season; four seasons make a year, each with its own bonus crop.
- **Pause (P), instant restart (R), mute (M).**

## Crops

| Crop | Days | Seed | Sell | Climate taste |
| --- | --- | --- | --- | --- |
| Starberry | 2 | 6c | 14c | warm, medium damp |
| Comet Carrot | 1 | 3c | 7c | cool, dry |
| Sunpepper | 2 | 8c | 18c | hot, dry |
| Moonmelon | 3 | 10c | 26c | mild, very damp |
| Nebula Grape | 4 | 15c | 40c | cool, damp |

## Layout

- `game/index.html` — the page; `game/style.css` — page chrome
- `game/src/crops.js` — crop catalogue, seasons, climate maths
- `game/src/state.js` — game state and rules (plant / water / harvest / sell / day end)
- `game/src/sprites.js` — canvas-drawn plants, watering can, starfield
- `game/src/render.js` — HUD, panels, beds, season calendar, end-of-day totals
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/main.js` — input, loop, `?shot=` scene staging for screenshots
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
