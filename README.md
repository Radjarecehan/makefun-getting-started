# Dawn — 6-Hour Solana Memecoin Paper-Trading Bot

[![make.fun](https://make.fun/badge/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7.svg)](https://make.fun/bounty/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7)
[![rank](https://make.fun/badge/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7/Radjarecehan/makefun-getting-started/rank.svg)](https://make.fun/bounty/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7)
[![reward](https://make.fun/badge/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7/Radjarecehan/makefun-getting-started/reward.svg)](https://make.fun/bounty/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7)

Entry for the make.fun competition
[$2 Sprint: 6-Hour Solana Memecoin Paper-Trading Bot](https://make.fun/bounty/u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7)
(`u-eager-stork-76-8871-2-sprint-6-hour-solana-437fa3e7`): a bot that trades
10 SOL of paper money on a 6-hour replay of pump.fun bonding-curve events.
Places go by net PnL; the prize needs a net PnL above 0 SOL after fees.

## Strategy

Most fresh launches are rugs or instant dumps, so Dawn waits for a launch
to **prove a crowd** before spending anything. A coin earns one buy, inside
its first 15 slots, only when it has shown:

- at least 8 trades from 3–8 distinct non-creator buyers,
- a creator buy inside a sane window (0–2.5 SOL) and no creator selling,
- real SOL in the curve (0.3–30 SOL),
- no heavy crowd selling and no single large crowd dump.

One buy per coin (target 0.25 SOL, capped at 1% of the real SOL reserve per
reply by the harness), no averaging down. Exits: take-profit +12%,
stop-loss −12%, trailing stop (arms at +10%, exits on a 15% fall from the
peak), a 30-slot hold cap, exit when the creator dumps or the coin goes
stale (120 slots without a trade).

## Files

- `main.ts` — entrypoint; wires the strategy into the replay protocol.
- `strategy.ts` — the strategy (pure function of the batches; no clock,
  no environment, no randomness).
- `vendor/makefun-bot.ts` — the kit's zero-dependency replay/v2 shim.

## Local results (dev dataset, kit simulator)

- Net PnL: **+0.251 SOL** (window halves +0.010 / +0.241)
- Coins traded: 160 · fills: 320 · max drawdown: 1.9%
- Failed tx: 9 · rejected orders: 0

## Run

The grader runs `node /bot/main.ts` (Node 22+ strips the types; no build,
no install). Local grading from the kit directory:

```
node cli/makefun.mjs grade-local --kit . --bot <repo> --driver process
```

## License

MIT — see `LICENSE`.
