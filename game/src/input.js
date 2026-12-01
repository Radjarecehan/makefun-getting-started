// EMBER HARVEST — keyboard and mouse input.
// One clear job: turn raw DOM events into a clean, frame-stable control state
// (move vector, aim point, fire held, and one-shot action presses).

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    aimX: canvas.width / 2,
    aimY: canvas.height / 2,
    firing: false,
    mouseAim: false,
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
    startPressed: false,
  };

  function refreshMoveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    state.moveX = x;
    state.moveY = y;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ') state.firing = true;
    if (key === 'r') state.restartPressed = true;
    if (key === 'p') state.pausePressed = true;
    if (key === 'm') state.mutePressed = true;
    if (key === 'enter') state.startPressed = true;
    refreshMoveVector();
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    keys.delete(key);
    if (key === ' ') state.firing = false;
    refreshMoveVector();
  });

  window.addEventListener('blur', () => {
    keys.clear();
    state.firing = false;
    refreshMoveVector();
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    state.aimX = p.x;
    state.aimY = p.y;
    state.mouseAim = true;
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const p = canvasPoint(event);
    state.aimX = p.x;
    state.aimY = p.y;
    state.mouseAim = true;
    state.firing = true;
  });

  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) state.firing = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    state,
    /** Consume a one-shot press so it fires exactly once. */
    takeRestart() {
      const v = state.restartPressed;
      state.restartPressed = false;
      return v;
    },
    takePause() {
      const v = state.pausePressed;
      state.pausePressed = false;
      return v;
    },
    takeMute() {
      const v = state.mutePressed;
      state.mutePressed = false;
      return v;
    },
    takeStart() {
      const v = state.startPressed;
      state.startPressed = false;
      return v;
    },
  };
}
