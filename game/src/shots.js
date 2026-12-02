// The screenshot scenes behind ?shot=start|cover|action|finish. Each one plays the real
// rules forward from a fresh race for a fixed number of steps, the player's car steered by the
// same rival-driver logic as the AI, so every frame is what a real race looks like and the same
// seed always gives the same frame.
import { STEP } from './config.js';
import { createRivalDriver } from './ai.js';
import { SCREEN_PLAY, SCREEN_RESULTS, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 20;
const ACTION_SECONDS = 11;
const FINISH_LIMIT_SECONDS = 300;

/** Steer the player's car along the racing line, like a rival with no offset. */
function autopilot(car) {
  if (autopilot.driver === undefined) autopilot.driver = createRivalDriver(0, 1.0);
  return autopilot.driver.drive(car);
}

/** Run the race forward for `seconds`, or until the player finishes, whichever comes first. */
function playForward(race, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    race.step(STEP, autopilot(race.state.player.car));
    if (race.state.finished) break;
  }
}

/**
 * Set `race` to the named scene and return the screen to draw over it and the best lap to show.
 * Any name other than cover, action or finish is the title scene.
 */
export function stageShot(name, race) {
  race.reset();
  if (name === 'cover') {
    playForward(race, COVER_SECONDS);
    return { screen: SCREEN_PLAY, best: 9500 };
  }
  if (name === 'action') {
    playForward(race, ACTION_SECONDS);
    return { screen: SCREEN_PLAY, best: 9500 };
  }
  if (name === 'finish') {
    playForward(race, FINISH_LIMIT_SECONDS);
    return { screen: race.state.finished ? SCREEN_RESULTS : SCREEN_PLAY, best: 9500 };
  }
  return { screen: SCREEN_TITLE, best: 9500 };
}
