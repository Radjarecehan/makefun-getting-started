// The circuit: a closed Catmull-Rom spline through the control points, cut into even samples.
// Everything about the road — where it is, which way it runs, how sharp it is — is answered
// from the sample list, so the physics, the AI and the renderer all share one definition.
import { CONTROL_POINTS, TRACK } from './config.js';

const SAMPLES = TRACK.samples;

/** One Catmull-Rom segment point: p1 and p2 bracket the segment, p0 and p3 its neighbours. */
function splinePoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildSamples() {
  const points = [];
  const count = CONTROL_POINTS.length;
  for (let i = 0; i < count; i += 1) {
    const p0 = CONTROL_POINTS[(i - 1 + count) % count];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % count];
    const p3 = CONTROL_POINTS[(i + 2) % count];
    const perSegment = SAMPLES / count;
    for (let j = 0; j < perSegment; j += 1) {
      points.push(splinePoint(p0, p1, p2, p3, j / perSegment));
    }
  }
  return points;
}

export const SAMPLE_POINTS = buildSamples();

/** Unit tangent at sample i (the direction the road runs there). */
export function sampleTangent(i) {
  const a = SAMPLE_POINTS[(i - 1 + SAMPLES) % SAMPLES];
  const b = SAMPLE_POINTS[(i + 1) % SAMPLES];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

/** How sharply the road bends at sample i, as the angle between neighbouring tangents. */
export function sampleBend(i) {
  const t0 = sampleTangent((i - 2 + SAMPLES) % SAMPLES);
  const t1 = sampleTangent((i + 2) % SAMPLES);
  const cross = t0[0] * t1[1] - t0[1] * t1[0];
  const dot = t0[0] * t1[0] + t0[1] * t1[1];
  return Math.atan2(cross, dot);
}

function distanceSquared(x, y, point) {
  const dx = x - point[0];
  const dy = y - point[1];
  return dx * dx + dy * dy;
}

/**
 * The nearest sample to (x, y), searched in a window around `hint` (a car's last sample), so
 * the answer stays on the car's own stretch of road instead of jumping across the infield.
 * Falls back to a full scan when the car is far from its hint, e.g. right after a reset.
 */
export function nearestSample(x, y, hint) {
  const window = 90;
  let best = hint;
  let bestDistance = Infinity;
  for (let offset = -window; offset <= window; offset += 1) {
    const i = (((hint + offset) % SAMPLES) + SAMPLES) % SAMPLES;
    const d = distanceSquared(x, y, SAMPLE_POINTS[i]);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  if (bestDistance > (TRACK.halfWidth + 40) * (TRACK.halfWidth + 40)) {
    for (let i = 0; i < SAMPLES; i += 1) {
      const d = distanceSquared(x, y, SAMPLE_POINTS[i]);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
  }
  return { index: best, distance: Math.sqrt(bestDistance) };
}

/** The sample indices of the four lap gates (start, quarter, half, three-quarter). */
export const GATE_SAMPLES = [0, SAMPLES / 4, SAMPLES / 2, (3 * SAMPLES) / 4].map((v) => Math.round(v));

/** The track's bounding box, for the minimap. */
export function trackBounds() {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of SAMPLE_POINTS) {
    minX = Math.min(minX, point[0]);
    minY = Math.min(minY, point[1]);
    maxX = Math.max(maxX, point[0]);
    maxY = Math.max(maxY, point[1]);
  }
  return { minX, minY, maxX, maxY };
}
