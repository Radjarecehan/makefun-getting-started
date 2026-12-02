# Crab Circuit GP

A top-down 2D racing game for the make.fun competition
`best-racing-game-20261202-2000` (Make the best racing game).

Race 3 laps around the crab-shaped Crab Circuit against three rivals — MIRA, BODI and
SARI. Keyboard (arrows/WASD) or mouse click to start. The whole circuit is visible at
once: position, lap, race clock, best lap, speedometer and a live minimap are always on
screen, and the chequered start line, red-and-white kerbs and hairpin are the track's
landmarks.

## Play

```
node serve.ts        # then open http://localhost:8080
```

- ↑ / W — accelerate · ↓ / S — brake / reverse · ← → / A D — steer · P — pause
- Off the road the car slows on the grass; cutting the infield does not count a lap
  (every quarter of the circuit is a gate a lap must pass through).
- Best lap is kept in the browser's local storage.

## Shots

`shots.json` lists the four staged screenshot scenes (`?shot=start|cover|action|finish`).
Each one plays the real rules forward from a fresh race, so every screenshot is a frame
a real race produces.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, copied from
the kit unchanged).

## License

MIT — see LICENSE.
