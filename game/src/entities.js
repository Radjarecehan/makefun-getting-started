// EMBER HARVEST — the things that move: player, bullets, enemies, pickups, particles.
// One clear job: spawn, move and collide the actors. Rules (waves, score, lives)
// live in world.js; drawing lives in render.js.

import { clamp, distance, ENEMY_KINDS, PLAYER, VIEW } from './config.js';

export function createPlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    invulnerable: 0,
    shield: 0,
    rapid: 0,
    spread: 0,
    alive: true,
  };
}

export function movePlayer(player, input, dt) {
  player.vx += input.moveX * PLAYER.accel * dt;
  player.vy += input.moveY * PLAYER.accel * dt;
  player.vx *= Math.pow(PLAYER.drag, dt * 60);
  player.vy *= Math.pow(PLAYER.drag, dt * 60);
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > PLAYER.maxSpeed) {
    player.vx = (player.vx / speed) * PLAYER.maxSpeed;
    player.vy = (player.vy / speed) * PLAYER.maxSpeed;
  }
  player.x = clamp(player.x + player.vx * dt, PLAYER.radius, VIEW.width - PLAYER.radius);
  player.y = clamp(player.y + player.vy * dt, PLAYER.radius, VIEW.height - PLAYER.radius);
  if (input.mouseAim) {
    player.angle = Math.atan2(input.aimY - player.y, input.aimX - player.x);
  } else if (speed > 20) {
    player.angle = Math.atan2(player.vy, player.vx);
  }
  player.fireTimer = Math.max(0, player.fireTimer - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.shield = Math.max(0, player.shield - dt);
  player.rapid = Math.max(0, player.rapid - dt);
  player.spread = Math.max(0, player.spread - dt);
}

/** Fire bullets from the player's nose; returns the new bullets (may be empty). */
export function fireBullets(player) {
  if (player.fireTimer > 0 || !player.alive) return [];
  const cooldown = player.rapid > 0 ? PLAYER.fireCooldown * 0.55 : PLAYER.fireCooldown;
  player.fireTimer = cooldown;
  const angles = player.spread > 0 ? [-0.22, 0, 0.22] : [0];
  return angles.map((offset) => {
    const a = player.angle + offset;
    return {
      x: player.x + Math.cos(a) * (PLAYER.radius + 6),
      y: player.y + Math.sin(a) * (PLAYER.radius + 6),
      vx: Math.cos(a) * PLAYER.bulletSpeed + player.vx * 0.4,
      vy: Math.sin(a) * PLAYER.bulletSpeed + player.vy * 0.4,
      radius: PLAYER.bulletRadius,
      life: 1.1,
    };
  });
}

export function moveBullets(bullets, dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > VIEW.width + 20 || b.y < -20 || b.y > VIEW.height + 20) {
      bullets.splice(i, 1);
    }
  }
}

/** Pick a spawn point just outside one edge of the arena. */
function edgeSpawnPoint(rng) {
  const edge = Math.floor(rng() * 4);
  const margin = 30;
  if (edge === 0) return { x: rng() * VIEW.width, y: -margin };
  if (edge === 1) return { x: VIEW.width + margin, y: rng() * VIEW.height };
  if (edge === 2) return { x: rng() * VIEW.width, y: VIEW.height + margin };
  return { x: -margin, y: rng() * VIEW.height };
}

export function spawnEnemy(kind, wave, rng) {
  const def = ENEMY_KINDS[kind];
  const p = edgeSpawnPoint(rng);
  const speed = def.speed * (1 + (wave - 1) * 0.09);
  return {
    kind,
    x: p.x,
    y: p.y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp: def.hp,
    speed,
    score: def.score,
    dashTimer: 1.2 + rng() * 1.6,
    dashing: 0,
    wobble: rng() * Math.PI * 2,
    flash: 0,
  };
}

export function moveEnemy(enemy, player, dt, time) {
  enemy.flash = Math.max(0, enemy.flash - dt);
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const d = Math.hypot(dx, dy) || 1;
  let speed = enemy.speed;
  if (enemy.kind === 'dasher') {
    enemy.dashTimer -= dt;
    if (enemy.dashTimer <= 0) {
      enemy.dashing = 0.45;
      enemy.dashTimer = 1.6 + Math.random() * 1.4;
    }
    if (enemy.dashing > 0) {
      enemy.dashing -= dt;
      speed *= 2.6;
    }
  }
  // Split motes wobble sideways so their path is readable, never straight.
  const wobble = enemy.kind === 'splitter' ? Math.sin(time * 2.2 + enemy.wobble) * 0.5 : 0;
  const ax = dx / d - (dy / d) * wobble;
  const ay = dy / d + (dx / d) * wobble;
  enemy.vx = ax * speed;
  enemy.vy = ay * speed;
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
}

/** Bullet-vs-enemy hits. Returns { kills, hitEnemies } for scoring. */
export function collideBulletsEnemies(bullets, enemies) {
  const kills = [];
  for (let bi = bullets.length - 1; bi >= 0; bi--) {
    const b = bullets[bi];
    for (let ei = enemies.length - 1; ei >= 0; ei--) {
      const e = enemies[ei];
      if (distance(b.x, b.y, e.x, e.y) < b.radius + e.radius) {
        bullets.splice(bi, 1);
        e.hp -= 1;
        e.flash = 0.12;
        if (e.hp <= 0) {
          kills.push(enemies.splice(ei, 1)[0]);
        }
        break;
      }
    }
  }
  return kills;
}

/** Enemy-vs-player touch. Returns true when a live hit lands (shield/invulnerability handled by caller). */
export function enemyTouchesPlayer(enemy, player) {
  return distance(enemy.x, enemy.y, player.x, player.y) < enemy.radius + player.radius * 0.85;
}

export function spawnShard(x, y, rng) {
  return {
    x,
    y,
    vx: (rng() - 0.5) * 90,
    vy: (rng() - 0.5) * 90,
    radius: 9,
    life: 9,
    spin: rng() * Math.PI * 2,
  };
}

export function moveShard(shard, player, dt) {
  const d = distance(shard.x, shard.y, player.x, player.y);
  if (d < 110) {
    const pull = 1 - d / 110;
    shard.vx += ((player.x - shard.x) / (d || 1)) * 620 * pull * dt;
    shard.vy += ((player.y - shard.y) / (d || 1)) * 620 * pull * dt;
  }
  shard.vx *= Math.pow(0.92, dt * 60);
  shard.vy *= Math.pow(0.92, dt * 60);
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  shard.life -= dt;
  shard.spin += dt * 4;
}

export function spawnPowerup(x, y, kind) {
  return { x, y, kind, radius: 14, life: 10, bob: 0 };
}

export function movePowerup(powerup, dt) {
  powerup.bob += dt * 3;
  powerup.life -= dt;
}

export function spawnBurst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      radius: 1.5 + Math.random() * 3,
      color,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
    });
  }
}

export function moveParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.94, dt * 60);
    p.vy *= Math.pow(0.94, dt * 60);
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}
