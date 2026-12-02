// The race itself, with no drawing and no browser in it: four cars on the grid, a countdown,
// lap gates, live positions, the clock, and the dust a car kicks up off the road. step()
// advances one fixed step and returns what happened as bit flags.
import { CAR, FIELD, RACE_LAPS, RACERS, STEP, TRACK } from './config.js';
import { SAMPLE_POINTS, sampleTangent } from './track.js';
import { createCar, roadAngleAt, separateCars, stepCar } from './physics.js';
import { createRivalDriver } from './ai.js';

export const EVENT_LAP = 1;
export const EVENT_FINISH = 2;
export const EVENT_FINAL_LAP = 4;
export const EVENT_COUNTDOWN_GO = 8;

const COUNTDOWN_SECONDS = 3.0;

/** Samples from a grid slot to the start line: a car's progress starts that far behind it. */
function gridOffset(row) {
  return 14 + row * 10;
}

/** The grid slots: just behind the start line on the approach straight, spread across the
 *  road, so a driver holding the throttle alone still reaches the line on the road. */
function gridSpot(row, lane) {
  const index = (SAMPLE_POINTS.length - 14 - row * 10) % SAMPLE_POINTS.length;
  const point = SAMPLE_POINTS[index];
  const tangent = sampleTangent(index);
  const normal = [-tangent[1], tangent[0]];
  return {
    x: point[0] + normal[0] * lane * 22,
    y: point[1] + normal[1] * lane * 22,
    angle: Math.atan2(tangent[1], tangent[0]),
    sample: index,
  };
}

export function createRace() {
  const cars = RACERS.map((racer, i) => {
    const spot = gridSpot(racer.gridRow, racer.gridLane);
    const car = createCar(spot.x, spot.y, spot.angle, racer.topSpeed);
    car.sample = spot.sample;
    return {
      ...racer,
      car,
      driver: i === 0 ? null : createRivalDriver(racer.gridLane * 16, racer.skill),
      lap: 0,
      progress: -gridOffset(racer.gridRow),
      lapStart: 0,
      nextGate: 0,
      position: i + 1,
      finished: false,
      finishMs: null,
      lapTimesMs: [],
      lastLapMarkMs: 0,
      wrongWay: false,
    };
  });
  const player = cars[0];

  const state = {
    cars,
    player,
    countdown: COUNTDOWN_SECONDS,
    racing: false,
    raceMs: 0,
    goFlashUntilMs: 0,
    finished: false,
    results: null,
    dust: [],
    message: '',
    messageUntilMs: 0,
  };

  function reset() {
    for (let i = 0; i < cars.length; i += 1) {
      const racer = cars[i];
      const spot = gridSpot(racer.gridRow, racer.gridLane);
      racer.car.x = spot.x;
      racer.car.y = spot.y;
      racer.car.angle = spot.angle;
      racer.car.speed = 0;
      racer.car.sample = spot.sample;
      racer.car.offTrack = false;
      racer.lap = 0;
      racer.progress = -gridOffset(racer.gridRow);
      racer.lapStart = 0;
      racer.nextGate = 0;
      racer.position = i + 1;
      racer.finished = false;
      racer.finishMs = null;
      racer.lapTimesMs = [];
      racer.lastLapMarkMs = 0;
      racer.wrongWay = false;
    }
    state.countdown = COUNTDOWN_SECONDS;
    state.racing = false;
    state.raceMs = 0;
    state.goFlashUntilMs = 0;
    state.finished = false;
    state.results = null;
    state.dust = [];
    state.message = '';
    state.messageUntilMs = 0;
  }

  /** Put a lost car back on the road at its nearest sample, facing the way the road runs. */
  function putBackOnTrack(racer) {
    const point = SAMPLE_POINTS[racer.car.sample];
    const tangent = sampleTangent(racer.car.sample);
    racer.car.x = point[0];
    racer.car.y = point[1];
    racer.car.angle = Math.atan2(tangent[1], tangent[0]);
    racer.car.speed = 0;
    racer.car.offTrack = false;
  }

  /** Move every car one step, count laps through the gates, and rank the field. */
  function step(dt, playerDrive) {
    let events = 0;
    if (!state.racing) {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.racing = true;
        state.countdown = 0;
        state.goFlashUntilMs = 900;
        events |= EVENT_COUNTDOWN_GO;
      }
      return events;
    }
    if (state.finished) return events;
    state.raceMs += dt * 1000;

    for (const racer of cars) {
      const drive = racer.driver === null ? playerDrive : racer.driver.drive(racer.car);
      const before = racer.car.sample;
      stepCar(racer.car, dt, drive);
      // A car that has wandered far from the road is put back on it, so a driver can never
      // get lost off the edge of the world.
      if (racer.car.sampleDistance > 240) {
        putBackOnTrack(racer);
        if (racer === player) {
          state.message = 'BACK ON TRACK';
          state.messageUntilMs = state.raceMs + 1500;
        }
      }
      // Progress along the lap, in samples: forward is positive, reversing is negative.
      let delta = racer.car.sample - before;
      if (delta > SAMPLE_POINTS.length / 2) delta -= SAMPLE_POINTS.length;
      if (delta < -SAMPLE_POINTS.length / 2) delta += SAMPLE_POINTS.length;
      racer.progress += delta;

      // The lap gates: a lap only counts when the car has passed every quarter of the
      // circuit in order, so cutting across the infield buys nothing. `progress` is total
      // samples driven from the grid, and `lapStart` is the progress where the current lap
      // began (0 for the first lap, then one lap further each time the line is crossed).
      if (racer.progress >= racer.lapStart) {
        while (
          racer.nextGate < 3 &&
          racer.progress >= racer.lapStart + ((racer.nextGate + 1) * SAMPLE_POINTS.length) / 4
        ) {
          racer.nextGate += 1;
        }
        if (racer.progress >= racer.lapStart + SAMPLE_POINTS.length) {
          const counted = racer.nextGate === 3;
          racer.lapStart += SAMPLE_POINTS.length;
          racer.nextGate = 0;
          if (counted) {
            racer.lap += 1;
            const lapMs = state.raceMs - racer.lastLapMarkMs;
            racer.lastLapMarkMs = state.raceMs;
            racer.lapTimesMs.push(lapMs);
            if (racer === player) {
              events |= EVENT_LAP;
              if (racer.lap === RACE_LAPS - 1) {
                events |= EVENT_FINAL_LAP;
                state.message = 'FINAL LAP!';
                state.messageUntilMs = state.raceMs + 2500;
              }
            }
            if (racer.lap >= RACE_LAPS && !racer.finished) {
              racer.finished = true;
              racer.finishMs = state.raceMs;
            }
          }
        }
      }

      // Wrong way: moving fast against the road's direction under the car.
      const roadAngle = roadAngleAt(racer.car);
      const heading = Math.atan2(Math.sin(racer.car.angle), Math.cos(racer.car.angle));
      let diff = roadAngle - heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff <= -Math.PI) diff += Math.PI * 2;
      racer.wrongWay = Math.abs(diff) > 2.2 && Math.abs(racer.car.speed) > 60;

      // Dust puffs while sliding about off the road.
      if (racer.car.offTrack && Math.abs(racer.car.speed) > 80 && state.dust.length < 90) {
        state.dust.push({ x: racer.car.x, y: racer.car.y, life: 0.5, max: 0.5 });
      }
    }

    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) separateCars(cars[i].car, cars[j].car);
    }

    // Rank: most laps, then furthest along the lap, then furthest raw progress.
    const ranked = [...cars].sort((a, b) => {
      if (a.lap !== b.lap) return b.lap - a.lap;
      if (a.progress !== b.progress) return b.progress - a.progress;
      return b.car.sample - a.car.sample;
    });
    ranked.forEach((racer, index) => {
      racer.position = index + 1;
    });

    for (let i = state.dust.length - 1; i >= 0; i -= 1) {
      state.dust[i].life -= dt;
      if (state.dust[i].life <= 0) state.dust.splice(i, 1);
    }

    if (player.finished && !state.finished) {
      state.finished = true;
      events |= EVENT_FINISH;
      state.results = {
        position: player.position,
        totalMs: player.finishMs,
        lapTimesMs: [...player.lapTimesMs],
        bestLapMs: player.lapTimesMs.length > 0 ? Math.min(...player.lapTimesMs) : null,
        rivals: cars.slice(1).map((racer) => ({
          name: racer.name,
          position: racer.position,
          finished: racer.finished,
          finishMs: racer.finishMs,
        })),
      };
    }
    return events;
  }

  reset();
  return { state, reset, step };
}

/** Milliseconds as M:SS.cc, for the race clock and lap times. */
export function formatTime(ms) {
  if (ms === null || ms === undefined) return '--:--.--';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const hundredths = Math.floor((ms % 1000) / 10);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

/** A car's speed as km/h for the speedometer. */
export function speedKmh(car) {
  return Math.max(0, Math.round(Math.abs(car.speed) * 0.45));
}
