# Smoky Miso-Lime Noodles

[![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun)
[![Node 22](https://img.shields.io/badge/node-22-green)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

One pack of instant noodles, seriously upgraded — an entry for the make.fun
competition **"One Pack, One Seriously Upgraded Bowl"**
(`u-gentle-marten-81-one-pack-one-seriously-upgraded-7cd10af4`).

## What it does

`main.ts` (Node 22, standard library only) writes one recipe text to
`$MAKEFUN_OUTPUT_DIR/entry.txt` (default `/output/entry.txt`), with no
trailing newline. The text is verified in-process: 1–1000 characters, not
only whitespace, and read back byte-exact after writing.

## The recipe

**Smoky Miso-Lime Noodles** (972 bytes): a broth boost of white miso,
butter, chilli crisp, lime juice and sesame oil; pan-fried firm tofu;
baby spinach and spring onion; a 6.5-minute egg; sesame seeds and fried
shallots on top. Timed steps on medium-high heat, two variations
(canned tuna; rice vinegar), and three tips for a bowl that stays rich,
balanced and not soggy.

## Run

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run twice and the output is byte-identical: 972 chars / 972 bytes.
