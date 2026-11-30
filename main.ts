// Dawn — a 6-hour Solana memecoin paper-trading bot for make.fun.
//
// The bot watches every fresh pump.fun launch and buys only the ones that
// prove a real crowd in their first slots: enough trades, enough distinct
// non-creator buyers, a sane creator stake, no creator selling, and real SOL
// in the curve. One buy per coin, fast take-profit, tight stop, trailing
// stop, and a hard hold cap. Deterministic: no clock, no environment, no
// randomness — every decision is a pure function of the replayed batches.
//
// Run by the grader as `node /bot/main.ts` (Node 22 strips the types).

import { runBot } from './vendor/makefun-bot.ts';
import { createStrategy, DEFAULT_PARAMS } from './strategy.ts';

const strategy = createStrategy(DEFAULT_PARAMS);

await runBot({
  onBatch: (state, batch) => strategy.onBatch(state, batch),
});
