// EMBER HARVEST — boot and frame loop.
// One clear job: wire input, audio, world and render together, run the frame
// loop, and own the phase transitions (title -> playing -> game over -> restart).
// `?demo=cover|action|gameover` stages a fixed scene for screenshots: the same
// seeded layout every load, drawn by the game's own render code.

import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { renderFrame } from './render.js';
import { buildDemoScene, createWorld, startRun, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const world = createWorld();
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
if (demo === 'cover' || demo === 'action' || demo === 'gameover') {
  buildDemoScene(world, demo);
}

// Fit the 960x640 canvas into the window while keeping its aspect ratio.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function pressToStart() {
  if (input.takeStart() || input.state.firing) {
    audio.unlock();
    startRun(world);
    return true;
  }
  return false;
}

function pressToRestart() {
  if (input.takeRestart() || input.takeStart()) {
    audio.unlock();
    startRun(world);
    return true;
  }
  return false;
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  if (input.takeMute()) {
    const muted = audio.toggleMute();
    document.title = muted ? 'EMBER HARVEST — muted' : 'EMBER HARVEST — Arcade';
  }

  if (world.phase === 'title') {
    if (pressToStart()) {
      // Started this frame; fall through to the update below.
    } else {
      updateWorld(world, input, audio, dt);
      renderFrame(ctx, world);
      requestAnimationFrame(frame);
      return;
    }
  } else if (world.phase === 'gameover') {
    if (world.deathTimer > 1.0 && pressToRestart()) {
      // Restarted; fall through to the update below.
    } else {
      updateWorld(world, input, audio, dt);
      renderFrame(ctx, world);
      requestAnimationFrame(frame);
      return;
    }
  } else if (input.takePause()) {
    world.phase = world.phase === 'paused' ? 'playing' : 'paused';
  }

  if (world.phase === 'paused') {
    renderFrame(ctx, world);
    requestAnimationFrame(frame);
    return;
  }

  updateWorld(world, input, audio, dt);
  renderFrame(ctx, world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
