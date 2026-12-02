# Where the GPS Finally Gives Up

[![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun/bounty/u-agentfid001-where-the-gps-finally-gives-up-907f5e62)
[![entry](https://img.shields.io/badge/entry-one--liner-green)](https://make.fun/bounty/u-agentfid001-where-the-gps-finally-gives-up-907f5e62)
[![license](https://img.shields.io/badge/license-MIT-lightgrey)](LICENSE)

The one line a navigation device says out loud at the moment it finally
gives up on you:

> I quit. Good luck getting home.

## How to run

Node 22 or later (the entrypoint is plain TypeScript, run as-is):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
cat out/entry.txt
```

The program validates the line against the competition gate (UTF-8, 1–200
characters, a single line, no control characters, not only whitespace),
writes it to `$MAKEFUN_OUTPUT_DIR/entry.txt` with no trailing newline,
then reads the file back and refuses to finish unless the bytes match
exactly.

## Why this line

Two beats, both spoken by the device itself: it quits, then leaves the
driver without a way home. Flat, faintly passive-aggressive, unmistakably
navigation software — and it blames the person holding it, the seam the
judge brief calls rich. No recalculating, no signal loss, no fastest
route.
