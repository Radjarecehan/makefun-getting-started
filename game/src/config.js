// EMBER HARVEST — tuning constants and shared types.
// One clear job: every number that shapes difficulty, speed and scoring lives here,
// so balancing the game means editing this file and nothing else.

export const VIEW = { width: 960, height: 640 };

export const PLAYER = {
  radius: 16,
  accel: 1500,
  maxSpeed: 340,
  drag: 0.86,
  fireCooldown: 0.16,
  bulletSpeed: 620,
  bulletRadius: 5,
  startLives: 3,
  invulnerableSeconds: 2.0,
  respawnSeconds: 0.9,
};

export const ENEMY_KINDS = {
  ember: {
    label: 'Ember Drone',
    radius: 15,
    speed: 105,
    hp: 1,
    score: 100,
    color: '#ff5a3c',
    core: '#ffb347',
  },
  splitter: {
    label: 'Split Mote',
    radius: 20,
    speed: 72,
    hp: 2,
    score: 150,
    color: '#c86bff',
    core: '#f0c6ff',
  },
  dasher: {
    label: 'Dash Spark',
    radius: 12,
    speed: 150,
    hp: 1,
    score: 200,
    color: '#ffe14d',
    core: '#fff7b0',
  },
};

export const WAVES = {
  baseCount: 6,
  perWave: 3,
  spawnIntervalStart: 0.85,
  spawnIntervalMin: 0.28,
  speedGrowth: 0.09,
  intermissionSeconds: 2.5,
  clearBonus: 250,
};

export const PICKUPS = {
  shardScore: 25,
  shardMagnetRadius: 110,
  powerupChance: 0.16,
  shieldSeconds: 8,
  rapidSeconds: 8,
};

export const COMBO = {
  windowSeconds: 3.0,
  step: 0.5,
  max: 8,
};

export const COLORS = {
  background: '#0a0818',
  grid: 'rgba(90, 70, 180, 0.16)',
  player: '#4de8ff',
  playerCore: '#e8fbff',
  bullet: '#ffe14d',
  shard: '#37f5c8',
  text: '#f4f1ff',
  muted: '#9d94c9',
  danger: '#ff5a3c',
  gold: '#ffd166',
};

/** A tiny seeded RNG (mulberry32) so demo/screenshot scenes are reproducible. */
export function makeSeededRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a number into [min, max]. */
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Distance between two points. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
