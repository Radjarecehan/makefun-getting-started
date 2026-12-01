# EMBER HARVEST

An original arcade game for the make.fun "Make the best arcade game" bounty
(`best-arcade-game-20261201-2000`).

## The game

Pilot the last harvester through the ember fields. Collect star shards, blast
ember drones, split motes and dash sparks, and chain kills into a combo
multiplier that pays for risk. Every wave spawns faster and denser than the
last; clear a wave for a bonus, lose all three ships and the run ends.

- **Controls:** WASD / arrows to move, mouse to aim, Space or click to fire.
  `P` pauses, `M` mutes, `R` restarts after game over.
- **HUD:** score top-centre, lives and credits top-left, wave top-right,
  combo multiplier under the score, power-up timers bottom-left.
- **Power-ups:** Shield (S), Rapid fire (R), Spread shot (W) — dropped by
  destroyed enemies.
- **Sound:** synthesized WebAudio bleeps and a bass line. No audio files,
  no network requests, no assets: the whole game is canvas, code and CSS.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.
Running it twice writes byte-identical output.

## Layout

```
main.ts                  hand-in program (Node 22)
serve.ts                 local play-test server
vendor/makefun-game.ts   kit library, unchanged
game/
  index.html             page shell
  src/
    config.js            tuning constants, seeded RNG
    input.js             keyboard + mouse state
    audio.js             synthesized WebAudio sounds
    entities.js          player, bullets, enemies, pickups, particles
    world.js             rules: waves, scoring, combo, lives
    render.js            canvas drawing, HUD, title / game-over screens
    main.js              boot, frame loop, demo scenes for screenshots
screenshots/             4 renders of the game's own code
```

MIT licensed. Original work: no copied cabinet, character, art or music.
