// The rivals' driving: each one chases a point on the racing line a little ahead of itself,
// on its own lateral offset, and lifts off the throttle when the road ahead bends hard. No
// rubber-banding, no cheating — a rival is just a car with this module for hands.
import { SAMPLE_POINTS, sampleBend } from './track.js';

const LOOKAHEAD_BASE = 14;

/** Wrap an index around the sample list. */
function wrap(i) {
  const n = SAMPLE_POINTS.length;
  return ((i % n) + n) % n;
}

/** The smallest signed angle from `from` to `to`, in (-PI, PI]. */
function angleDifference(from, to) {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff <= -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function createRivalDriver(laneOffset, skill) {
  return {
    laneOffset,
    skill,
    /** The { steer, throttle, brake } this rival wants this step. */
    drive(car) {
      const lookahead = LOOKAHEAD_BASE + Math.round(Math.abs(car.speed) * 0.045);
      const targetIndex = wrap(car.sample + lookahead);
      const target = SAMPLE_POINTS[targetIndex];
      const tangent = [
        SAMPLE_POINTS[wrap(targetIndex + 1)][0] - SAMPLE_POINTS[wrap(targetIndex - 1)][0],
        SAMPLE_POINTS[wrap(targetIndex + 1)][1] - SAMPLE_POINTS[wrap(targetIndex - 1)][1],
      ];
      const length = Math.hypot(tangent[0], tangent[1]) || 1;
      // Aim at the point, shifted sideways onto this rival's own line through the corner.
      const aimX = target[0] + (-tangent[1] / length) * this.laneOffset;
      const aimY = target[1] + (tangent[0] / length) * this.laneOffset;
      const wanted = Math.atan2(aimY - car.y, aimX - car.x);
      const diff = angleDifference(car.angle, wanted);
      const steer = Math.max(-1, Math.min(1, diff * 2.2));

      // Brake for the bend ahead: the sharper the next few samples bend, the slower the
      // rival wants to be going when it gets there. A slow car never brakes for pointing the
      // wrong way — it drives forward while it turns, or it would sit still forever.
      let bend = 0;
      for (let step = 1; step <= 5; step += 1) {
        bend = Math.max(bend, Math.abs(sampleBend(wrap(car.sample + step * 8))));
      }
      const cornerSpeed = 430 - Math.min(280, bend * 2600);
      const wantBrake = (Math.abs(diff) > 0.85 && car.speed > 60) || car.speed > cornerSpeed * this.skill;
      return {
        steer,
        throttle: !wantBrake,
        brake: wantBrake && car.speed > 60,
      };
    },
  };
}
