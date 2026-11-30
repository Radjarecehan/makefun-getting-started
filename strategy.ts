// Dawn launch sniper for agent-fun/replay/v2 (pump.fun bonding curves).
//
// Idea: most fresh launches are rugs or instant dumps, so the bot waits for a
// launch to PROVE a crowd before it spends anything. A coin only earns a buy
// once, inside its first few slots, it has shown at least eight trades from a
// small-but-real set of distinct non-creator buyers, with the creator's own
// stake inside a sane window, the creator not yet selling, and real SOL in
// the curve. One buy per coin, no averaging down: a launch that fades after
// entry is cut at a tight stop, a launch that runs is ridden with a trailing
// stop and a hard time cap. Everything here is a pure function of the
// batches the harness delivers: no clock, no environment, no randomness.
//
// Entry sizing is capped by the harness (1% of the real SOL reserve per
// reply), so the stake is a target, not a promise: a thin curve simply gets
// a smaller first buy. Fees are 95 bps protocol + 30 bps creator per trade
// plus one 105k-lamport tx fee per order, so the take-profit has to clear
// roughly 2.5% round-trip cost before a trade can pay.

import { BPS, type Batch, type BotState, type OrderInput, type Pubkey } from './vendor/makefun-bot.ts';

/** Tuning knobs. DEFAULT_PARAMS is the shipped configuration. */
export interface Params {
  /** Oldest age (slots since CreateEvent) at which a first buy may be decided. */
  buyWindowSlots: number;
  /** Target SOL per coin (lamports); the per-reply reserve cap may shrink it. */
  stakeLamports: number;
  /** Smallest buy worth one tx fee (lamports). */
  minBuyLamports: number;
  /** Real SOL reserve window at decision time (lamports). */
  reserveMinLamports: number;
  reserveMaxLamports: number;
  /** Creator's own buys inside the create slot (lamports). */
  devBuyMinLamports: number;
  devBuyMaxLamports: number;
  /** Trades seen on the coin before entry, at least. */
  minTapeTrades: number;
  /** Distinct non-creator buyers seen before entry: at least / at most. */
  minCrowdBuyers: number;
  maxCrowdBuyers: number;
  /** Lamports sold by non-creators, as bps of lamports bought, at most. */
  maxSellShareBps: number;
  /** Largest single non-creator sell, as bps of the real SOL reserve just before it, at most. */
  maxOneSellBps: number;
  /** Recent-flow window (slots) and the net lamports it must show, at least. */
  flowWindowSlots: number;
  minFlowLamports: number;
  /** Slippage allowed on buys (bps). */
  buySlippageBps: number;
  /** Sell everything once the position is worth this far over its cost (bps). */
  takeProfitBps: number;
  /** Sell everything once the position is worth this far under its cost (bps). */
  stopLossBps: number;
  /** Trailing stop: once up at least this far (bps), exit on a fall of trailDropBps from the peak value. */
  trailArmBps: number;
  trailDropBps: number;
  /** Sell everything this many slots after the buy filled. */
  maxHoldSlots: number;
  /** Sell everything when no trade has hit the coin for this many slots. */
  staleAfterSlots: number;
  /** Sell everything when the recent net flow falls below minus this many lamports. */
  badFlowLamports: number;
  /** Exit at once when the creator sells after we opened. */
  exitOnCreatorDump: boolean;
}

export const DEFAULT_PARAMS: Params = {
  buyWindowSlots: 15,
  stakeLamports: 250_000_000,
  minBuyLamports: 10_000_000,
  reserveMinLamports: 300_000_000,
  reserveMaxLamports: 30_000_000_000,
  devBuyMinLamports: 0,
  devBuyMaxLamports: 2_500_000_000,
  minTapeTrades: 8,
  minCrowdBuyers: 3,
  maxCrowdBuyers: 8,
  maxSellShareBps: 10_000,
  maxOneSellBps: 10_000,
  flowWindowSlots: 10,
  // Off by default: requiring a non-negative tape before entry only buys the
  // move after it is over, and a flow dip mid-hold is usually noise.
  minFlowLamports: -1_000_000_000_000,
  buySlippageBps: 10_000,
  takeProfitBps: 1200,
  stopLossBps: 1200,
  trailArmBps: 1000,
  trailDropBps: 1500,
  maxHoldSlots: 30,
  staleAfterSlots: 120,
  // Off by default: same reason as minFlowLamports — noise cuts winners.
  badFlowLamports: 1_000_000_000_000,
  exitOnCreatorDump: true,
};

/** One trade on a watched coin, kept for the recent-flow read. */
interface TapeTick {
  slot: number;
  buy: boolean;
  lamports: bigint;
  user: Pubkey;
}

/** Everything the bot remembers about one coin it has seen. */
interface Watched {
  mint: Pubkey;
  bornSlot: number;
  creator: Pubkey;
  /** Virtual reserves at creation: the reference price for the run-up read. */
  baseVq: bigint;
  baseVt: bigint;
  /** Creator buys inside the create slot. */
  devBought: bigint;
  /** The creator has sold at any point. */
  devDumped: boolean;
  /** Distinct wallets other than the creator that bought. */
  crowd: Set<Pubkey>;
  tradesSeen: number;
  boughtLamports: bigint;
  soldByCrowd: bigint;
  /** Worst single crowd sell, as bps of the reserve just before it. */
  worstSellBps: bigint;
  lastTradeSlot: number;
  tape: TapeTick[];
  /** A buy filled (or is in flight): never buy this coin again. */
  entered: boolean;
  /** Ruled out for good (aged out, filtered, exited, completed). */
  closed: boolean;
  complete: boolean;
}

/** An open position the bot is managing. */
interface Open {
  openedSlot: number;
  /** Tx fees paid on the fills of this position so far. */
  txPaid: bigint;
  /** Best net value seen since opening. */
  peakValue: bigint;
  /** The creator had already dumped when the buy filled. */
  dumpedAtOpen: boolean;
}

export interface Strategy {
  onBatch(state: BotState, batch: Batch): OrderInput[];
}

/** Curve fee: protocol 95 bps + creator 30 bps, rounded up like the harness. */
const CURVE_FEE_BPS = 125n;

function ceilDiv(a: bigint, b: bigint): bigint {
  return (a + b - 1n) / b;
}

/** Net SOL a sale of `tokens` against (vq, vt) would return, after curve fees. */
function saleProceeds(tokens: bigint, vq: bigint, vt: bigint): bigint {
  if (tokens <= 0n || vt <= 0n) return 0n;
  const gross = (tokens * vq) / (vt + tokens);
  return gross - ceilDiv(gross * CURVE_FEE_BPS, BPS);
}

export function createStrategy(params: Params = DEFAULT_PARAMS): Strategy {
  const P = params;
  const watched = new Map<Pubkey, Watched>();
  const open = new Map<Pubkey, Open>();
  /** Mints with a sell already in flight. */
  const exiting = new Set<Pubkey>();

  function noteCreate(mint: Pubkey, slot: number, creator: Pubkey, vq: bigint, vt: bigint): void {
    watched.set(mint, {
      mint,
      bornSlot: slot,
      creator,
      baseVq: vq,
      baseVt: vt,
      devBought: 0n,
      devDumped: false,
      crowd: new Set(),
      tradesSeen: 0,
      boughtLamports: 0n,
      soldByCrowd: 0n,
      worstSellBps: 0n,
      lastTradeSlot: slot,
      tape: [],
      entered: false,
      closed: false,
      complete: false,
    });
  }

  function noteTrade(mint: Pubkey, slot: number, isBuy: boolean, sol: bigint, user: Pubkey, realQuoteBefore: bigint): void {
    const w = watched.get(mint);
    if (w === undefined) return;
    w.tradesSeen += 1;
    w.lastTradeSlot = slot;
    w.tape.push({ slot, buy: isBuy, lamports: sol, user });
    const fromCreator = user === w.creator;
    if (isBuy) {
      w.boughtLamports += sol;
      if (fromCreator && slot === w.bornSlot) w.devBought += sol;
      else if (!fromCreator) w.crowd.add(user);
    } else if (fromCreator) {
      w.devDumped = true;
    } else {
      w.soldByCrowd += sol;
      if (realQuoteBefore > 0n) {
        const bps = (sol * BPS) / realQuoteBefore;
        if (bps > w.worstSellBps) w.worstSellBps = bps;
      }
    }
  }

  /** Net lamports bought minus sold inside the flow window ending at `slot`. */
  function recentFlow(w: Watched, slot: number): bigint {
    const from = slot - P.flowWindowSlots;
    let drop = 0;
    while (drop < w.tape.length && w.tape[drop]!.slot <= from) drop += 1;
    if (drop > 0) w.tape.splice(0, drop);
    let net = 0n;
    for (const t of w.tape) net += t.buy ? t.lamports : -t.lamports;
    return net;
  }

  function buyPending(state: BotState, mint: Pubkey): boolean {
    for (const p of state.pending.values()) if (p.order.mint === mint && p.order.side === 'buy') return true;
    return false;
  }

  function sellPending(state: BotState, mint: Pubkey): boolean {
    for (const p of state.pending.values()) if (p.order.mint === mint && p.order.side === 'sell') return true;
    return false;
  }

  return {
    onBatch(state, batch) {
      // --- take the batch in: new coins, tape, completions -----------------
      for (const e of batch.events) {
        if (e.event === 'CreateEvent') {
          noteCreate(e.mint, e.slot, e.creator, BigInt(e.virtual_quote_reserves), BigInt(e.virtual_token_reserves));
        } else if (e.event === 'TradeEvent') {
          // Reserves on the event are post-trade: a buy adds SOL, a sell removes it.
          const sol = BigInt(e.sol_amount);
          const before = e.is_buy ? BigInt(e.real_quote_reserves) - sol : BigInt(e.real_quote_reserves) + sol;
          noteTrade(e.mint, e.slot, e.is_buy, sol, e.user, before);
        } else {
          const w = watched.get(e.mint);
          if (w !== undefined) {
            w.complete = true;
            w.closed = true;
          }
        }
      }

      // --- fold fills in: positions opened, fees paid, harness closes ------
      for (const f of batch.fills) {
        if (f.client_id.startsWith('_')) {
          open.delete(f.mint);
          exiting.delete(f.mint);
          continue;
        }
        const o = open.get(f.mint);
        if (f.status !== 'rejected' && o !== undefined) o.txPaid += BigInt(f.tx_fee_lamports);
        if (f.side === 'buy' && f.status === 'filled' && o === undefined) {
          const w = watched.get(f.mint);
          open.set(f.mint, {
            openedSlot: f.slot,
            txPaid: BigInt(f.tx_fee_lamports),
            peakValue: 0n,
            dumpedAtOpen: w?.devDumped ?? false,
          });
        }
      }
      for (const mint of [...exiting]) if (!sellPending(state, mint)) exiting.delete(mint);
      for (const mint of [...open.keys()]) {
        if (!state.positions.has(mint) && !exiting.has(mint) && !buyPending(state, mint)) open.delete(mint);
      }

      const orders: OrderInput[] = [];
      const cap = state.hello.caps.max_orders_per_batch;
      const tx = state.txFeeLamports();
      const marks = new Map<Pubkey, { vq: bigint; vt: bigint }>();
      for (const m of batch.marks) {
        marks.set(m.mint, { vq: BigInt(m.virtual_quote_reserves), vt: BigInt(m.virtual_token_reserves) });
      }
      const reservesOf = (mint: Pubkey): { vq: bigint; vt: bigint } | undefined => {
        const m = marks.get(mint);
        if (m !== undefined) return m;
        const c = state.curves.get(mint);
        if (c === undefined) return undefined;
        return { vq: c.virtual_quote_reserves, vt: c.virtual_token_reserves };
      };

      // --- exits first: nothing new is bought while a position wants out ---
      for (const [mint, pos] of state.positions) {
        if (orders.length >= cap) break;
        if (exiting.has(mint)) continue;
        const r = reservesOf(mint);
        if (r === undefined) continue;
        let o = open.get(mint);
        if (o === undefined) {
          const w = watched.get(mint);
          o = { openedSlot: state.slot, txPaid: tx, peakValue: 0n, dumpedAtOpen: w?.devDumped ?? false };
          open.set(mint, o);
        }
        const value = saleProceeds(pos.token_amount, r.vq, r.vt) - tx;
        const basis = pos.cost_lamports + o.txPaid;
        if (value > o.peakValue) o.peakValue = value;
        let leave = false;
        if (basis > 0n) {
          if (value * BPS >= basis * (BPS + BigInt(P.takeProfitBps))) leave = true;
          if (value * BPS <= basis * (BPS - BigInt(P.stopLossBps))) leave = true;
          if (o.peakValue * BPS >= basis * (BPS + BigInt(P.trailArmBps)) && value * BPS <= o.peakValue * (BPS - BigInt(P.trailDropBps))) leave = true;
        }
        if (state.slot - o.openedSlot >= P.maxHoldSlots) leave = true;
        const w = watched.get(mint);
        if (w !== undefined) {
          if (P.exitOnCreatorDump && w.devDumped && !o.dumpedAtOpen) leave = true;
          if (state.slot - w.lastTradeSlot >= P.staleAfterSlots) leave = true;
          if (recentFlow(w, state.slot) < -BigInt(P.badFlowLamports)) leave = true;
        }
        if (!leave) continue;
        orders.push({ side: 'sell', mint, token_amount: pos.token_amount, max_slippage_bps: 10_000 });
        exiting.add(mint);
        if (w !== undefined) w.closed = true;
      }

      // --- entries: one buy per coin, only inside its youth ----------------
      let free = state.freeCashLamports() - tx * BigInt(orders.length);
      let openCount = state.committedPositionCount();
      for (const w of watched.values()) {
        if (orders.length >= cap) break;
        if (w.closed || w.complete || w.entered) continue;
        const age = state.slot - w.bornSlot;
        if (age > P.buyWindowSlots) {
          w.closed = true;
          continue;
        }
        if (openCount >= state.hello.caps.max_open_positions) continue;
        if (buyPending(state, w.mint)) continue;
        const curve = state.curves.get(w.mint);
        if (curve === undefined || curve.complete) continue;
        // Rug filter: the launch must have proven a crowd, not a cluster.
        const rq = curve.real_quote_reserves;
        if (rq < BigInt(P.reserveMinLamports) || rq > BigInt(P.reserveMaxLamports)) continue;
        if (w.devBought < BigInt(P.devBuyMinLamports) || w.devBought > BigInt(P.devBuyMaxLamports)) continue;
        if (w.devDumped) {
          w.closed = true;
          continue;
        }
        if (w.tradesSeen < P.minTapeTrades) continue;
        if (w.crowd.size < P.minCrowdBuyers || w.crowd.size > P.maxCrowdBuyers) continue;
        if (w.boughtLamports > 0n && w.soldByCrowd * BPS > w.boughtLamports * BigInt(P.maxSellShareBps)) continue;
        if (w.worstSellBps > BigInt(P.maxOneSellBps)) continue;
        if (recentFlow(w, state.slot) < BigInt(P.minFlowLamports)) continue;
        const room = state.maxBuyLamports(w.mint);
        const want = BigInt(P.stakeLamports);
        const size = want < room ? want : room;
        if (size < BigInt(P.minBuyLamports)) continue;
        if (free < size + tx) continue;
        orders.push({ side: 'buy', mint: w.mint, quote_lamports: size, max_slippage_bps: P.buySlippageBps });
        w.entered = true;
        free -= size + tx;
        openCount += 1;
      }
      return orders;
    },
  };
}
