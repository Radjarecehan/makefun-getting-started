// EMBER HARVEST — synthesized sound, no audio assets.
// One clear job: every beep, boom and jingle is built with WebAudio oscillators,
// so the game ships zero sound files and makes zero network requests.

export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A slow, moody bass line: A minor pentatonic, one note per beat.
  const BASS_LINE = [110.0, 0, 130.81, 0, 98.0, 0, 146.83, 0, 110.0, 0, 164.81, 0, 98.0, 130.81, 0, 0];

  function ensureContext() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function playTone(freq, duration, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensureContext();
    if (ctx === null || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  function startMusic() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const freq = BASS_LINE[musicStep % BASS_LINE.length];
      musicStep += 1;
      if (freq > 0) playTone(freq, 0.42, 'triangle', 0.05);
    }, 300);
  }

  return {
    /** Unlock audio after the first real player gesture. */
    unlock() {
      const ctx = ensureContext();
      if (ctx !== null && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      playTone(880, 0.07, 'square', 0.045, 440);
    },
    enemyDown() {
      playTone(220, 0.22, 'sawtooth', 0.09, 55);
      playTone(440, 0.12, 'triangle', 0.06, 110);
    },
    shardPickup() {
      playTone(1320, 0.09, 'sine', 0.07, 1980);
    },
    powerup() {
      playTone(523, 0.1, 'sine', 0.08);
      window.setTimeout(() => playTone(784, 0.14, 'sine', 0.08), 90);
      window.setTimeout(() => playTone(1046, 0.18, 'sine', 0.08), 180);
    },
    playerHit() {
      playTone(160, 0.35, 'sawtooth', 0.12, 40);
    },
    waveClear() {
      [523, 659, 784, 1046].forEach((f, i) => {
        window.setTimeout(() => playTone(f, 0.16, 'triangle', 0.07), i * 90);
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => {
        window.setTimeout(() => playTone(f, 0.3, 'triangle', 0.08), i * 160);
      });
    },
  };
}
