// Subtle Web Audio API synthesizer for tactile card feedback (zero external audio files).

let ctx = null;
let enabled = true;

function getCtx() {
  if (!enabled || typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(val) {
  enabled = Boolean(val);
}

function playTone(freq, duration, type = 'sine', gainVal = 0.06, delay = 0, freqEnd = null) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  draw() {
    playTone(320, 0.09, 'triangle', 0.05, 0, 520);
  },
  playAlien() {
    playTone(440, 0.12, 'sine', 0.055, 0, 587);
    playTone(659, 0.14, 'triangle', 0.04, 0.06, 784);
  },
  playSpaceship() {
    playTone(260, 0.18, 'triangle', 0.06, 0, 520);
    playTone(520, 0.22, 'sine', 0.05, 0.09, 880);
  },
  playHazard() {
    playTone(210, 0.22, 'sawtooth', 0.045, 0, 95);
    playTone(145, 0.26, 'triangle', 0.05, 0.07, 72);
  },
  select() {
    playTone(560, 0.06, 'sine', 0.035, 0, 620);
  },
  discard() {
    playTone(280, 0.09, 'triangle', 0.04, 0, 180);
  },
  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => playTone(n, 0.34, 'triangle', 0.065, i * 0.11));
  },
  lose() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => playTone(n, 0.32, 'sine', 0.055, i * 0.13));
  },
};
