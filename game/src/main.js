// Boot and the one loop: input is read every frame, the race advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between four screens: title, play, paused and results.
//
// ?shot=start|cover|action|finish stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRace, EVENT_COUNTDOWN_GO, EVENT_FINAL_LAP, EVENT_FINISH, EVENT_LAP } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_RESULTS, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const race = createRace();
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best lap then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, race);
  let painted = 0;
  function paint() {
    renderer.draw(race.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastCountdownSecond = 4;

  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    audio.unlock();
    race.reset();
    accumulator = 0;
    lastCountdownSecond = 4;
    screen = SCREEN_PLAY;
    announce('Crab Circuit GP. 3 laps. Beat MIRA, BODI and SARI.');
  }

  function finishRace() {
    screen = SCREEN_RESULTS;
    const results = race.state.results;
    if (results !== null && results.bestLapMs !== null && (best === 0 || results.bestLapMs < best)) {
      best = results.bestLapMs;
      saveBest(best);
    }
    audio.engineOff();
    audio.fanfare();
    announce(
      results === null
        ? 'Race complete.'
        : `Race complete. You finished ${results.position} of 4 in ${results.totalMs} ms.`,
    );
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_RESULTS)) startRace();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.engineOff();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Racing.');
    }
  }

  function step() {
    const state = race.state;
    if (!state.racing) {
      const second = Math.ceil(state.countdown);
      if (second !== lastCountdownSecond && second >= 1) {
        lastCountdownSecond = second;
        audio.countdownBeep(false);
      }
    }
    const events = race.step(STEP, {
      steer: input.steer(),
      throttle: input.throttleOn(),
      brake: input.brakeOn(),
    });
    if (events & EVENT_COUNTDOWN_GO) audio.countdownBeep(true);
    if (events & EVENT_LAP) audio.lapBeep();
    if (events & EVENT_FINAL_LAP) announce('Final lap!');
    if (events & EVENT_FINISH) finishRace();
    if (screen === SCREEN_PLAY && state.racing) {
      audio.engine(state.player.car.speed, input.throttleOn());
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    // The title screen is a still backdrop (the cars wait on the grid); only a running race
    // advances the simulation.
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(race.state, screen, best);
  }

  // Leaving the tab pauses a running race rather than letting rivals drive off unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.engineOff();
      announce('Paused.');
    }
  });

  announce('Crab Circuit GP. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
