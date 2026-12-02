// Sound, all synthesised with WebAudio — no audio files, no network. A sawtooth engine whose
// pitch follows the player's speed, a beep for the countdown, and a short fanfare at the
// finish. Everything is guarded: if the browser refuses audio, the game stays silent and
// keeps working.
export function createAudio() {
  let context = null;
  let engineOsc = null;
  let engineGain = null;
  let engineFilter = null;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      engineOsc = context.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineFilter = context.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 700;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(context.destination);
      engineOsc.start();
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  function beep(frequency, duration, when = 0) {
    if (!ensure() || context === null) return;
    try {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, context.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + when + duration);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start(context.currentTime + when);
      osc.stop(context.currentTime + when + duration + 0.05);
    } catch {
      // A refused beep is not worth stopping the race over.
    }
  }

  return {
    /** Call from a user gesture so the browser allows sound. */
    unlock() {
      if (ensure() && context !== null && context.state === 'suspended') {
        context.resume().catch(() => {});
      }
    },
    /** Follow the player's speed: pitch rises with speed, volume with the throttle. */
    engine(speed, throttleOn) {
      if (!ensure() || context === null || engineOsc === null || engineGain === null || engineFilter === null) return;
      const target = throttleOn ? 0.05 : 0.02;
      engineGain.gain.setTargetAtTime(target, context.currentTime, 0.1);
      engineOsc.frequency.setTargetAtTime(55 + Math.abs(speed) * 0.55, context.currentTime, 0.08);
      engineFilter.frequency.setTargetAtTime(500 + Math.abs(speed) * 2.2, context.currentTime, 0.1);
    },
    engineOff() {
      if (context === null || engineGain === null) return;
      engineGain.gain.setTargetAtTime(0, context.currentTime, 0.1);
    },
    countdownBeep(final) {
      beep(final ? 880 : 440, final ? 0.5 : 0.18);
    },
    lapBeep() {
      beep(660, 0.12);
      beep(990, 0.2, 0.12);
    },
    fanfare() {
      beep(523, 0.16);
      beep(659, 0.16, 0.16);
      beep(784, 0.16, 0.32);
      beep(1047, 0.45, 0.48);
    },
  };
}
