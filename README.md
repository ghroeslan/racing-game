# Sunset Switchback GP

[![make.fun racing game bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/ghroeslan/racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/ghroeslan/racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A polished top-down 2D canvas racing game on a coastal sunset circuit. Race five AI opponents over three laps, brake for folded switchbacks, drift with tyre marks and smoke, hit blue boost pads, and cross a checkered finish line that only counts after every checkpoint.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

Controls: arrow keys or WASD to drive, Space for handbrake drift, Enter or the mouse button to start and restart, and M to mute. The game is static files under `game/` and makes no network requests while playing.

## Hand-in

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.
