// Drawing only: the race state and the current screen in, pixels out. The 1280x720 world is
// scaled to fit the window and centred. Flat shapes and canvas text: the track, its kerbs and
// chequered start line, four cars, the HUD (position, lap, clock, speedometer, minimap) and the
// title, pause and results panels.
import { CAR, FIELD, FONT, PALETTE, RACE_LAPS, TRACK } from './config.js';
import { createRandom } from './random.js';
import { SAMPLE_POINTS, sampleBend, sampleTangent, trackBounds } from './track.js';
import { formatTime, speedKmh } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_RESULTS = 'results';

// ---- track dressing, fixed once from a seed so every run paints the same circuit ----
const dressingRandom = createRandom(20261203);
const SPECKLES = [];
for (let i = 0; i < 900; i += 1) {
  SPECKLES.push({
    x: dressingRandom() * FIELD.width,
    y: dressingRandom() * FIELD.height,
    size: 2 + dressingRandom() * 4,
    light: dressingRandom() > 0.5,
  });
}
const TREES = [];
for (let i = 0; i < 260 && TREES.length < 42; i += 1) {
  const x = 30 + dressingRandom() * (FIELD.width - 60);
  const y = 30 + dressingRandom() * (FIELD.height - 60);
  let near = Infinity;
  for (let s = 0; s < SAMPLE_POINTS.length; s += 6) {
    const dx = x - SAMPLE_POINTS[s][0];
    const dy = y - SAMPLE_POINTS[s][1];
    near = Math.min(near, dx * dx + dy * dy);
  }
  if (near > 120 * 120) TREES.push({ x, y, r: 9 + dressingRandom() * 7 });
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight = '600') {
    const key = `${weight}:${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function chip(x, y, width, height) {
    context.fillStyle = PALETTE.panel;
    roundedRect(context, x, y, width, height, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.stroke();
  }

  function traceTrack() {
    context.beginPath();
    context.moveTo(SAMPLE_POINTS[0][0], SAMPLE_POINTS[0][1]);
    for (let i = 1; i < SAMPLE_POINTS.length; i += 1) {
      context.lineTo(SAMPLE_POINTS[i][0], SAMPLE_POINTS[i][1]);
    }
    context.closePath();
  }

  function drawGrass() {
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const speck of SPECKLES) {
      context.fillStyle = speck.light ? PALETTE.grassLight : PALETTE.grassDark;
      context.globalAlpha = 0.35;
      context.fillRect(speck.x, speck.y, speck.size, speck.size);
    }
    context.globalAlpha = 1;
    // Sand traps outside the hairpin and the chicane, where cars run wide.
    context.fillStyle = PALETTE.sand;
    context.beginPath();
    context.ellipse(330, 210, 52, 30, -0.5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(330, 560, 44, 26, 0.4, 0, Math.PI * 2);
    context.fill();
    for (const tree of TREES) {
      context.fillStyle = PALETTE.tree;
      context.beginPath();
      context.arc(tree.x + 2, tree.y + 2, tree.r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.treeLight;
      context.beginPath();
      context.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
      context.fill();
    }
    // The circuit's name, painted on the infield grass, above the trees.
    context.save();
    context.globalAlpha = 0.5;
    text('CRAB CIRCUIT', 760, 380, 44, '#ffffff', 'center', '800');
    text('GRAND PRIX', 760, 424, 26, '#ffffff', 'center', '700');
    context.restore();
    // Grandstands along the start straight.
    for (const standX of [500, 880]) {
      context.fillStyle = PALETTE.stand;
      context.fillRect(standX, 648, 180, 34);
      context.fillStyle = 'rgba(255,255,255,0.25)';
      for (let row = 0; row < 3; row += 1) context.fillRect(standX + 6, 654 + row * 10, 168, 4);
    }
  }

  function drawKerbs() {
    for (let i = 0; i < SAMPLE_POINTS.length; i += 6) {
      if (Math.abs(sampleBend(i)) < 0.045) continue;
      const point = SAMPLE_POINTS[i];
      const tangent = sampleTangent(i);
      const normal = [-tangent[1], tangent[0]];
      const red = Math.floor(i / 6) % 2 === 0;
      context.fillStyle = red ? PALETTE.kerbRed : PALETTE.kerbWhite;
      for (const side of [-1, 1]) {
        context.save();
        context.translate(point[0] + normal[0] * side * (TRACK.halfWidth + 2), point[1] + normal[1] * side * (TRACK.halfWidth + 2));
        context.rotate(Math.atan2(tangent[1], tangent[0]));
        context.fillRect(-7, -4, 14, 8);
        context.restore();
      }
    }
  }

  function drawStartLine() {
    const point = SAMPLE_POINTS[0];
    const tangent = sampleTangent(0);
    const normal = [-tangent[1], tangent[0]];
    const angle = Math.atan2(tangent[1], tangent[0]);
    const cell = 11;
    for (let row = 0; row < 2; row += 1) {
      for (let col = -4; col < 4; col += 1) {
        const across = col * cell;
        const along = row * cell;
        const x = point[0] + normal[0] * across + tangent[0] * along;
        const y = point[1] + normal[1] * across + tangent[1] * along;
        context.fillStyle = (row + col) % 2 === 0 ? '#111111' : '#f4f4ec';
        context.save();
        context.translate(x, y);
        context.rotate(angle);
        context.fillRect(-cell / 2, -cell / 2, cell, cell);
        context.restore();
      }
    }
  }

  function drawTrack() {
    drawKerbs();
    context.lineJoin = 'round';
    context.lineCap = 'round';
    traceTrack();
    context.strokeStyle = PALETTE.asphaltEdge;
    context.lineWidth = TRACK.halfWidth * 2 + 8;
    context.stroke();
    traceTrack();
    context.strokeStyle = PALETTE.asphalt;
    context.lineWidth = TRACK.halfWidth * 2;
    context.stroke();
    traceTrack();
    context.strokeStyle = PALETTE.centreLine;
    context.globalAlpha = 0.55;
    context.lineWidth = 3;
    context.setLineDash([18, 24]);
    context.stroke();
    context.setLineDash([]);
    context.globalAlpha = 1;
    drawStartLine();
  }

  function drawCar(racer, isPlayer) {
    const car = racer.car;
    context.save();
    context.translate(car.x, car.y);
    // Soft shadow, offset down-right.
    context.fillStyle = 'rgba(0,0,0,0.3)';
    context.beginPath();
    context.ellipse(3, 4, CAR.length / 2, CAR.width / 2, car.angle, 0, Math.PI * 2);
    context.fill();
    context.rotate(car.angle);
    // Body.
    context.fillStyle = racer.colour;
    roundedRect(context, -CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 5);
    context.fill();
    if (isPlayer) {
      context.strokeStyle = '#ffffff';
      context.lineWidth = 2;
      context.stroke();
    }
    // Nose stripe, windshield, rear wing, headlights.
    context.fillStyle = 'rgba(255,255,255,0.35)';
    context.fillRect(-2, -CAR.width / 2 + 2, 5, CAR.width - 4);
    context.fillStyle = '#bfe3f5';
    context.fillRect(1, -CAR.width / 2 + 3, 7, CAR.width - 6);
    context.fillStyle = 'rgba(0,0,0,0.45)';
    context.fillRect(-CAR.length / 2 - 2, -CAR.width / 2 - 1, 4, CAR.width + 2);
    context.fillStyle = '#fff6b0';
    context.fillRect(CAR.length / 2 - 2, -CAR.width / 2 + 2, 2, 3);
    context.fillRect(CAR.length / 2 - 2, CAR.width / 2 - 5, 2, 3);
    context.restore();
    // Name tag above the car.
    text(racer.name, car.x, car.y - CAR.width / 2 - 7, 12, isPlayer ? '#ffffff' : 'rgba(255,255,255,0.85)', 'center', '700');
  }

  function drawDust(state) {
    for (const puff of state.dust) {
      context.globalAlpha = (puff.life / puff.max) * 0.5;
      context.fillStyle = '#d8c49a';
      context.beginPath();
      context.arc(puff.x, puff.y, 6 + (1 - puff.life / puff.max) * 10, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMinimap(state) {
    const box = { x: 24, y: FIELD.height - 148, width: 216, height: 124 };
    chip(box.x, box.y, box.width, box.height);
    const bounds = trackBounds();
    const pad = 14;
    const scale = Math.min(
      (box.width - pad * 2) / (bounds.maxX - bounds.minX),
      (box.height - pad * 2) / (bounds.maxY - bounds.minY),
    );
    const offsetX = box.x + pad + ((box.width - pad * 2) - (bounds.maxX - bounds.minX) * scale) / 2;
    const offsetY = box.y + pad + ((box.height - pad * 2) - (bounds.maxY - bounds.minY) * scale) / 2;
    const mapX = (x) => offsetX + (x - bounds.minX) * scale;
    const mapY = (y) => offsetY + (y - bounds.minY) * scale;
    context.beginPath();
    context.moveTo(mapX(SAMPLE_POINTS[0][0]), mapY(SAMPLE_POINTS[0][1]));
    for (let i = 1; i < SAMPLE_POINTS.length; i += 1) context.lineTo(mapX(SAMPLE_POINTS[i][0]), mapY(SAMPLE_POINTS[i][1]));
    context.closePath();
    context.strokeStyle = '#e8e8d8';
    context.lineWidth = 5;
    context.stroke();
    context.strokeStyle = '#3d414c';
    context.lineWidth = 3;
    context.stroke();
    for (const racer of state.cars) {
      const isPlayer = racer === state.player;
      context.fillStyle = racer.colour;
      context.beginPath();
      context.arc(mapX(racer.car.x), mapY(racer.car.y), isPlayer ? 5 : 4, 0, Math.PI * 2);
      context.fill();
      if (isPlayer) {
        context.strokeStyle = '#ffffff';
        context.lineWidth = 2;
        context.stroke();
      }
    }
  }

  function drawHud(state, bestLapMs) {
    const player = state.player;
    const lapShown = Math.min(player.lap + 1, RACE_LAPS);
    // Position, top-left.
    chip(24, 20, 190, 64);
    text(`P${player.position}/4`, 40, 62, 38, PALETTE.text, 'left', '800');
    text('POSITION', 198, 44, 13, PALETTE.muted, 'right', '700');
    // Lap, top-centre.
    chip(FIELD.width / 2 - 95, 20, 190, 64);
    text(`LAP ${lapShown}/${RACE_LAPS}`, FIELD.width / 2, 62, 38, player.lap === RACE_LAPS - 1 ? PALETTE.accent : PALETTE.text, 'center', '800');
    // Clock + best lap, top-right.
    chip(FIELD.width - 274, 20, 250, 64);
    text(formatTime(state.raceMs), FIELD.width - 40, 52, 30, PALETTE.text, 'right', '800');
    text(`BEST ${formatTime(bestLapMs)}`, FIELD.width - 40, 76, 16, PALETTE.muted, 'right', '700');
    // Speedometer, bottom-right.
    chip(FIELD.width - 214, FIELD.height - 104, 190, 80);
    text(`${speedKmh(player.car)}`, FIELD.width - 88, FIELD.height - 46, 52, PALETTE.text, 'right', '800');
    text('km/h', FIELD.width - 40, FIELD.height - 46, 18, PALETTE.muted, 'right', '700');
    drawMinimap(state);
    // Countdown, centre stage.
    if (!state.racing && state.countdown > 0) {
      const number = Math.ceil(state.countdown);
      context.fillStyle = 'rgba(10,12,16,0.45)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      text(String(number), FIELD.width / 2, FIELD.height / 2 + 44, 130, PALETTE.accent, 'center', '800');
      text('GET READY', FIELD.width / 2, FIELD.height / 2 + 96, 26, PALETTE.text, 'center', '700');
    }
    if (state.racing && state.raceMs < state.goFlashUntilMs) {
      text('GO!', FIELD.width / 2, FIELD.height / 2 + 44, 130, PALETTE.good, 'center', '800');
    }
    // Flash messages.
    if (state.message && state.raceMs < state.messageUntilMs) {
      text(state.message, FIELD.width / 2, 150, 46, PALETTE.accent, 'center', '800');
    }
    if (player.wrongWay && state.racing) {
      text('WRONG WAY!', FIELD.width / 2, 150, 46, PALETTE.bad, 'center', '800');
    }
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 36;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(10, 12, 16, 0.92)';
    roundedRect(context, x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center', '800');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 36, 21, PALETTE.muted, 'center', '600');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, PALETTE.accent, 'center', '700');
  }

  /** Paint one frame: the circuit, the cars, then the HUD or a panel for the screen. */
  function draw(state, screen, bestLapMs) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawGrass();
    drawTrack();
    drawDust(state);
    for (const racer of state.cars) drawCar(racer, racer === state.player);
    if (screen === SCREEN_TITLE) {
      drawPanel(
        'CRAB CIRCUIT GP',
        [
          '3 laps around the crab-shaped circuit. Beat MIRA, BODI and SARI.',
          'Drive: ↑ / W accelerate · ↓ / S brake · ← → / A D steer · P pause',
          `Best lap: ${formatTime(bestLapMs)}`,
        ],
        'Press SPACE or click to start',
      );
      return;
    }
    drawHud(state, bestLapMs);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The race waits for you.'], 'Press P to resume');
    } else if (screen === SCREEN_RESULTS && state.results !== null) {
      const results = state.results;
      const positionWord = ['1st', '2nd', '3rd', '4th'][results.position - 1];
      const lines = [
        `You finished ${positionWord} of 4 — total ${formatTime(results.totalMs)}`,
        `Best lap ${formatTime(results.bestLapMs)}  ·  Laps ${results.lapTimesMs.map((t) => formatTime(t)).join('  ·  ')}`,
        results.rivals
          .map((rival) => `${rival.name}: ${rival.finished ? formatTime(rival.finishMs) : 'still racing'}`)
          .join('   '),
      ];
      drawPanel('RACE COMPLETE', lines, 'Press SPACE to race again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
