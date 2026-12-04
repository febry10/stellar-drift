# stellar-drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/febry10/stellar-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/febry10/stellar-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Stellar Drift is a 2D space exploration game that runs entirely in the browser. You fly the survey ship **SSV Kestrel** through sector **Vela Reach**, a procedurally generated star chart of planets, wrecked ships and strange anomalies circling the star Vela Prime. Chart every site, manage your fuel, and bring the sector's survey to 100%.

## Run it

```sh
npx serve game
```

Or, from inside `game/`:

```sh
python3 -m http.server
```

Then open the served page in desktop Chrome. There is no build step and no network traffic — plain JavaScript and canvas.

## How to play

| Key | Action |
| --- | --- |
| W / ↑ | Thrust (burns fuel) |
| A D / ← → | Turn the ship |
| S / ↓ | Brake |
| E | Scan — reveals hidden sites within range (costs 1 fuel) |
| F | Survey a site when close and slow · dock at Waystation Halcyon to refuel |
| Click | Set a nav target on the chart |
| P | Pause · M mute · R restart · Enter launch |

## The game

- **Newtonian flight** — thrust and drift behave like real physics; each burn spends fuel, so every route is a choice.
- **Scan and survey** — 7 planets, 3 derelicts and 2 anomalies to uncover and survey for fuel, alloys, exotic matter and credits.
- **Discovery log** — each find is written into the ship's log as you go.
- **Contracts** — four missions pay credits for charting, surveying and recovering exotic matter.
- **Win the sector** — survey all 12 chartable sites to reach 100% and finish the survey. Run out of fuel far from the station and you are stranded.
- **Star chart minimap**, mission clock, and synthesized WebAudio sound (thrust hum, scan ping, discovery chime) — no audio files.

## Layout

- `game/js/main.js` — boot, game loop, game state, contracts, docking
- `game/js/world.js` — procedural sector generation and orbital drift
- `game/js/ship.js` — Newtonian thrust, drift, fuel burn
- `game/js/scanner.js` — scan pulse and survey channel
- `game/js/render.js` — drawing the sector, planets, ship and particles
- `game/js/hud.js` — top bar, discovery log, star chart, contracts, screens
- `game/js/input.js` — keyboard and mouse
- `game/js/audio.js` — synthesized WebAudio sound
- `game/js/rng.js` — seeded random numbers

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=xttqesbf&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
