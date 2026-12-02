// Car physics, with no drawing and no browser in it: one car is a position, a heading and a
// speed. Steering bites harder the slower the car goes, grass drags the car down, and cars
// shove each other apart when their circles overlap.
import { CAR, TRACK } from './config.js';
import { nearestSample, sampleTangent } from './track.js';

export function createCar(x, y, angle, topSpeed) {
  return {
    x,
    y,
    angle,
    speed: 0,
    topSpeed,
    offTrack: false,
    sample: 0,
    sampleDistance: 0,
  };
}

/**
 * Advance one car one fixed step. `drive` is { steer: -1..1, throttle: bool, brake: bool }.
 * Returns nothing; the car's fields are updated in place.
 */
export function stepCar(car, dt, drive) {
  // Steering: the car turns quickest at low speed and less as it goes faster, but the rate
  // always stays positive — a car must never steer backwards at racing speed. A parked car
  // can still creep its nose around, so a driver facing the wrong way is never stuck.
  const speedFactor = Math.max(0.3, Math.min(1, Math.abs(car.speed) / 120));
  const turnRate = CAR.steerRate * (1 - 0.55 * Math.min(1, Math.abs(car.speed) / car.topSpeed));
  car.angle += drive.steer * turnRate * speedFactor * dt * Math.sign(car.speed || 1);

  if (drive.throttle) car.speed += CAR.accel * dt;
  if (drive.brake) {
    car.speed -= (car.speed > 20 ? CAR.brake : CAR.accel * 0.6) * dt;
  }
  // Rolling drag, then the surface limit: grass caps the speed well below the road's.
  car.speed -= car.speed * CAR.drag * dt;
  if (car.offTrack) {
    car.speed -= car.speed * CAR.grassDrag * dt;
    if (car.speed > CAR.grassTopSpeed) car.speed = CAR.grassTopSpeed;
  }
  if (car.speed > car.topSpeed) car.speed = car.topSpeed;
  if (car.speed < -CAR.reverseMax) car.speed = -CAR.reverseMax;
  if (Math.abs(car.speed) < 2 && !drive.throttle && !drive.brake) car.speed = 0;

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  const near = nearestSample(car.x, car.y, car.sample);
  car.sample = near.index;
  car.sampleDistance = near.distance;
  car.offTrack = near.distance > TRACK.halfWidth + 4;
}

/** Push two overlapping cars apart and bleed a little of their speed into the bump. */
export function separateCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const minDistance = CAR.radius * 2;
  if (distance >= minDistance || distance === 0) return;
  const push = (minDistance - distance) / 2;
  const nx = dx / distance;
  const ny = dy / distance;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const exchange = (a.speed - b.speed) * 0.12;
  a.speed -= exchange;
  b.speed += exchange;
}

/** The road's direction under a car, as an angle: used to tell a wrong-way driver apart. */
export function roadAngleAt(car) {
  const tangent = sampleTangent(car.sample);
  return Math.atan2(tangent[1], tangent[0]);
}
