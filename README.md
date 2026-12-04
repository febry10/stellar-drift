# Stellar Drift

A complete 2D space exploration game in the browser. Pilot the survey ship
**SSV Kestrel** across sector **Vela Reach**: a procedurally generated star
chart of planets, derelict ships and anomalies orbiting the star Vela Prime.

## How to play

Serve `game/` with any static server (for example `node serve.ts`, then open
http://localhost:8080) and play in desktop Chrome. No network requests, no
build step — vanilla JavaScript and canvas only.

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

- **Newtonian flight** — thrust and drift are real; every burn spends fuel,
  so a route is a decision.
- **Scan and survey** — 7 planets, 3 derelicts and 2 anomalies to discover
  and survey for fuel, alloys, exotic matter and credits.
- **Discovery log** — every find is written into the ship's log.
- **Contracts** — four missions pay credits for charting, surveying and
  recovering exotic matter.
- **Win the sector** — survey all 12 chartable sites to reach 100% and
  complete the survey. Run out of fuel far from the station and you are
  stranded.
- **Star chart minimap**, mission clock, synthesized WebAudio sound
  (thrust hum, scan ping, discovery chime) — no audio files.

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
