// EMBER HARVEST — everything the eye sees: starfield, actors, HUD, overlays.
// One clear job: draw the world state to the canvas. It never changes the rules,
// so a screenshot is always a faithful render of the live game.

import { COLORS, ENEMY_KINDS, makeSeededRng, PLAYER, VIEW } from './config.js';
import { multiplierOf } from './world.js';

// A fixed starfield, seeded once: the background never flickers between frames.
const STARS = (() => {
  const rng = makeSeededRng(1337);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      r: 0.5 + rng() * 1.6,
      twinkle: rng() * Math.PI * 2,
      layer: 0.4 + rng() * 0.6,
    });
  }
  return stars;
})();

function drawStarfield(ctx, time) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Faint nebula blobs, drawn once per frame from fixed positions.
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#5a3cff';
  ctx.beginPath();
  ctx.ellipse(200, 150, 260, 130, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(780, 500, 220, 120, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Grid, faint, so the arena reads as a playfield.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 80; x < VIEW.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW.height);
  }
  for (let y = 80; y < VIEW.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
  }
  ctx.stroke();
  for (const star of STARS) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 * star.layer + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayerShip(ctx, player, time) {
  if (!player.alive) return;
  // Blink while invulnerable: the player always knows why they are safe.
  if (player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  if (player.shield > 0) {
    ctx.strokeStyle = 'rgba(77, 232, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius + 9 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Engine flame, flickering with thrust.
  const flame = 10 + Math.sin(time * 30) * 4 + Math.hypot(player.vx, player.vy) * 0.03;
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.moveTo(-PLAYER.radius + 2, -6);
  ctx.lineTo(-PLAYER.radius - flame, 0);
  ctx.lineTo(-PLAYER.radius + 2, 6);
  ctx.closePath();
  ctx.fill();
  // Hull: a bold arrowhead, cyan body, white core.
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(PLAYER.radius + 6, 0);
  ctx.lineTo(-PLAYER.radius, -PLAYER.radius * 0.85);
  ctx.lineTo(-PLAYER.radius * 0.45, 0);
  ctx.lineTo(-PLAYER.radius, PLAYER.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, enemy, time) {
  const def = ENEMY_KINDS[enemy.kind];
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  if (enemy.flash > 0) {
    ctx.fillStyle = '#ffffff';
  } else {
    ctx.fillStyle = def.color;
  }
  if (enemy.kind === 'ember') {
    // Spiked drone: a ring of teeth around a hot core.
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 + time * 0.8;
      const r = i % 2 === 0 ? enemy.radius + 5 : enemy.radius - 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.core;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'splitter') {
    // Hex mote with a pulsing inner ring.
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.5;
      const px = Math.cos(a) * enemy.radius;
      const py = Math.sin(a) * enemy.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.core;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius * 0.45 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Dash spark: a fast dart with a motion tail.
    ctx.rotate(Math.atan2(enemy.vy, enemy.vx));
    ctx.beginPath();
    ctx.moveTo(enemy.radius + 8, 0);
    ctx.lineTo(-enemy.radius, -enemy.radius * 0.7);
    ctx.lineTo(-enemy.radius * 0.4, 0);
    ctx.lineTo(-enemy.radius, enemy.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.core;
    ctx.beginPath();
    ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // HP pips for the two-hit splitter, so damage is always legible.
  if (enemy.kind === 'splitter' && enemy.hp === 2) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(enemy.x - 10, enemy.y - enemy.radius - 12, 20, 3);
    ctx.fillStyle = def.color;
    ctx.fillRect(enemy.x - 10, enemy.y - enemy.radius - 12, 20, 3);
  }
}

function drawShards(ctx, shards) {
  for (const shard of shards) {
    const blink = shard.life < 2 ? (Math.floor(shard.life * 8) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.spin);
    ctx.fillStyle = COLORS.shard;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eafff8';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(0, 5);
    ctx.lineTo(-3.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawPowerups(ctx, powerups) {
  const colors = { shield: '#4de8ff', rapid: '#ffe14d', spread: '#ff8ad8' };
  const letters = { shield: 'S', rapid: 'R', spread: 'W' };
  for (const p of powerups) {
    const bob = Math.sin(p.bob) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.fillStyle = 'rgba(10, 8, 24, 0.85)';
    ctx.strokeStyle = colors[p.kind];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colors[p.kind];
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letters[p.kind], 0, 1);
    ctx.restore();
  }
}

function drawBullets(ctx, bullets) {
  ctx.fillStyle = COLORS.bullet;
  for (const b of bullets) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7b0';
    ctx.beginPath();
    ctx.ellipse(2, 0, 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = COLORS.bullet;
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, floaters) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The arcade HUD: score top-centre, lives top-left, wave top-right. */
function drawHud(ctx, world) {
  const pad = 16;
  // Top bar: a translucent strip so the HUD reads over any background.
  ctx.fillStyle = 'rgba(7, 5, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.strokeStyle = '#2a2150';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(VIEW.width, 64);
  ctx.stroke();

  // Lives, top-left, as ship icons plus a credits counter.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIVES', pad, 16);
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    drawShipIcon(ctx, pad + 14 + i * 28, 40, 1);
  }
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`CREDITS ${world.credits}`, pad, 56);

  // Score, top-centre, big and unmissable.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SCORE', VIEW.width / 2, 16);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 40);
  const mult = multiplierOf(world);
  if (mult > 1) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`COMBO x${mult}  (${world.combo} KILLS)`, VIEW.width / 2, 58);
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WAVE', VIEW.width - pad, 16);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.wave).padStart(2, '0'), VIEW.width - pad, 40);
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`SHARDS ${world.shards}   KILLS ${world.kills}`, VIEW.width - pad, 56);

  // Active power-up timers, bottom-left, so the player plans around them.
  const active = [];
  if (world.player.shield > 0) active.push(`SHIELD ${Math.ceil(world.player.shield)}s`);
  if (world.player.rapid > 0) active.push(`RAPID ${Math.ceil(world.player.rapid)}s`);
  if (world.player.spread > 0) active.push(`SPREAD ${Math.ceil(world.player.spread)}s`);
  if (active.length > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4de8ff';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(active.join('   '), pad, VIEW.height - 14);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS move  •  MOUSE aim  •  SPACE / CLICK fire  •  P pause  •  M mute', VIEW.width - pad, VIEW.height - 14);
}

function drawCenterMessage(ctx, world) {
  if (world.phase === 'gameover') return; // the game-over panel owns the centre.
  if (world.messageTimer <= 0 || world.message === '') return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.messageTimer * 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(255, 209, 102, 0.7)';
  ctx.shadowBlur = 18;
  ctx.fillText(world.message, VIEW.width / 2, VIEW.height / 2 - 60);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(7, 5, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 60, 0.8)';
  ctx.shadowBlur = 26;
  ctx.fillText('EMBER HARVEST', VIEW.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Harvest the shards. Dodge the embers. Survive the waves.', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS — move      MOUSE — aim      SPACE / CLICK — fire', VIEW.width / 2, 310);
  ctx.fillText('Shards are worth points. Kills build your combo. One rule, a hundred waves.', VIEW.width / 2, 340);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  // Pulse, never vanish: the start prompt must read in every screenshot.
  ctx.globalAlpha = 0.65 + 0.35 * Math.abs(Math.sin(world.time * 2.2));
  ctx.fillText('PRESS ENTER OR CLICK TO START', VIEW.width / 2, 410);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.muted;
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('An original arcade game — no cabinet, no clone. Best score wins the wave.', VIEW.width / 2, 480);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(7, 5, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 60, 0.8)';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', VIEW.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 240);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 290);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`WAVE ${world.wave}   •   ${world.kills} KILLS   •   ${world.shards} SHARDS   •   BEST COMBO x${1 + Math.floor(world.comboBest * 0.5)}`, VIEW.width / 2, 350);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Best this session: ${String(world.best).padStart(6, '0')}`, VIEW.width / 2, 390);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.globalAlpha = 0.65 + 0.35 * Math.abs(Math.sin(world.time * 2.2));
  ctx.fillText('PRESS R TO RESTART', VIEW.width / 2, 450);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.muted;
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('EMBER HARVEST — an original arcade game', VIEW.width / 2, 510);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(7, 5, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 34);
}

export function renderFrame(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 22;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawStarfield(ctx, world.time);
  drawShards(ctx, world.shardsList);
  drawPowerups(ctx, world.powerups);
  drawBullets(ctx, world.bullets);
  for (const enemy of world.enemies) drawEnemy(ctx, enemy, world.time);
  drawPlayerShip(ctx, world.player, world.time);
  drawParticles(ctx, world.particles);
  drawFloaters(ctx, world.floaters);
  ctx.restore();

  if (world.phase !== 'title') drawHud(ctx, world);
  drawCenterMessage(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'gameover') drawGameOver(ctx, world);
  if (world.phase === 'paused') drawPaused(ctx);
}
