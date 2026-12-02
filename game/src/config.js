// Crab Circuit GP — every tuning number, colour and the track shape in one place.
// The world is a fixed 1280x720 logical area; the whole circuit is visible at once, so the
// renderer never needs a camera and a screenshot always shows the full track.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Laps in one race. */
export const RACE_LAPS = 3;

/** The circuit, clockwise, as control points for a closed Catmull-Rom spline. The shape is a
 *  fat loop with a tight hairpin at the top-left and a kinked chicane along the bottom, so the
 *  track reads as one recognisable shape from a single screenshot. */
export const CONTROL_POINTS = [
  [640, 596],
  [860, 600],
  [1030, 566],
  [1132, 462],
  [1148, 330],
  [1072, 216],
  [912, 158],
  [736, 168],
  [596, 146],
  [478, 178],
  [402, 276],
  [388, 396],
  [442, 500],
  [420, 576],
  [516, 628],
];

/** How many samples the spline is cut into, and half the road's width in pixels. */
export const TRACK = { samples: 720, halfWidth: 46 };

export const CAR = {
  length: 30,
  width: 16,
  radius: 13,
  accel: 380,
  brake: 720,
  reverseMax: 130,
  topSpeed: 430,
  grassTopSpeed: 150,
  grassDrag: 1.9,
  drag: 0.35,
  steerRate: 3.1,
};

/** The four cars: the player first, then the three rivals, each with a grid slot behind the
 *  start line, a colour and a slightly different top speed so the field spreads out. */
export const RACERS = [
  { name: 'YOU', colour: '#ff5a3c', topSpeed: 430, skill: 1.0, gridRow: 3, gridLane: -1 },
  { name: 'MIRA', colour: '#ffd23c', topSpeed: 402, skill: 0.94, gridRow: 0, gridLane: 1 },
  { name: 'BODI', colour: '#37b6ff', topSpeed: 396, skill: 0.92, gridRow: 1, gridLane: -1 },
  { name: 'SARI', colour: '#b26bff', topSpeed: 390, skill: 0.9, gridRow: 2, gridLane: 1 },
];

export const PALETTE = {
  backdrop: '#14210f',
  grass: '#2e6b34',
  grassDark: '#27592c',
  grassLight: '#35803c',
  asphalt: '#3d414c',
  asphaltEdge: '#f2f2e8',
  centreLine: '#e8e8d8',
  kerbRed: '#d93a2b',
  kerbWhite: '#f4f4ec',
  sand: '#c9a86a',
  tree: '#1d5c26',
  treeLight: '#2f7d38',
  stand: '#7a4a2b',
  panel: 'rgba(10, 12, 16, 0.78)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  text: '#f5f7fa',
  muted: '#aab2bd',
  accent: '#ffd23c',
  good: '#7ee787',
  bad: '#ff7b72',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best lap is kept between visits (this browser only). */
export const BEST_KEY = 'crab-circuit-gp.best-lap-ms';
