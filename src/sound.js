// Butterfly Space Rescue — Procedural Cosmic Background Music & Rich Card SFX
// 100% Web Audio API (zero external audio files, works offline & in standalone HTML).

let ctx = null;
let sfxEnabled = true;
let musicEnabled = true;
let musicRunning = false;
let musicTimer = null;
let musicMasterGain = null;
let musicStep = 0;

// Restore audio preferences if available
try {
  const savedSfx = localStorage.getItem('bsr_sfx_enabled');
  const savedMusic = localStorage.getItem('bsr_music_enabled');
  if (savedSfx !== null) sfxEnabled = savedSfx === '1';
  if (savedMusic !== null) musicEnabled = savedMusic === '1';
} catch {
  // Ignore storage errors in sandboxed iframes
}

function getCtx() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) {
    ctx = new AudioCtx();
    musicMasterGain = ctx.createGain();
    musicMasterGain.gain.value = musicEnabled ? 0.16 : 0.0001;
    musicMasterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function isSoundEnabled() {
  return sfxEnabled;
}

export function setSoundEnabled(val) {
  sfxEnabled = Boolean(val);
  try {
    localStorage.setItem('bsr_sfx_enabled', sfxEnabled ? '1' : '0');
  } catch {}
}

export function isMusicEnabled() {
  return musicEnabled;
}

export function setMusicEnabled(val) {
  musicEnabled = Boolean(val);
  try {
    localStorage.setItem('bsr_music_enabled', musicEnabled ? '1' : '0');
  } catch {}
  const c = getCtx();
  if (c && musicMasterGain) {
    const now = c.currentTime;
    musicMasterGain.gain.cancelScheduledValues(now);
    musicMasterGain.gain.setTargetAtTime(musicEnabled ? 0.16 : 0.0001, now, 0.15);
  }
  if (musicEnabled) {
    startBackgroundMusic();
  } else {
    stopBackgroundMusic();
  }
}

// =========================================================
// COSMIC AMBIENT SYNTH BACKGROUND MUSIC LOOP
// Uplifting celestial chord progression (Fmaj7 -> G6 -> Em7 -> Am9)
// =========================================================
const CHORDS = [
  // Pad freqs (Hz) + Arpeggio notes (Hz) + Bass root (Hz)
  { pad: [174.61, 220.0, 261.63, 329.63], arp: [349.23, 440.0, 523.25, 659.25, 523.25, 440.0, 659.25, 783.99], bass: 87.31 },
  { pad: [196.0, 246.94, 293.66, 329.63], arp: [392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 659.25, 783.99], bass: 98.0 },
  { pad: [164.81, 196.0, 246.94, 293.66], arp: [329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 659.25, 587.33], bass: 82.41 },
  { pad: [220.0, 261.63, 329.63, 392.0], arp: [440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 783.99, 987.77], bass: 110.0 },
];

function scheduleMusicTick() {
  if (!musicRunning || !musicEnabled) return;
  const c = getCtx();
  if (!c || c.state !== 'running' || !musicMasterGain) return;

  const now = c.currentTime;
  const chordIdx = Math.floor(musicStep / 8) % CHORDS.length;
  const beatInBar = musicStep % 8;
  const chord = CHORDS[chordIdx];

  // Warm breathing pad + deep cosmic bass on bar start (beat 0)
  if (beatInBar === 0) {
    const padFilter = c.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(920, now);
    padFilter.connect(musicMasterGain);

    for (const freq of chord.pad) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      osc.connect(g);
      g.connect(padFilter);
      osc.start(now);
      osc.stop(now + 3.5);
    }

    // Soft sub-bass pulse
    const bassOsc = c.createOscillator();
    const bassGain = c.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(chord.bass, now);
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.24, now + 0.12);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);
    bassOsc.connect(bassGain);
    bassGain.connect(musicMasterGain);
    bassOsc.start(now);
    bassOsc.stop(now + 3.2);
  }

  // Sparkling butterfly-wing bell arpeggio on every eighth-step
  const arpFreq = chord.arp[beatInBar % chord.arp.length];
  const bell = c.createOscillator();
  const bellGain = c.createGain();
  bell.type = 'sine';
  bell.frequency.setValueAtTime(arpFreq, now);
  const peak = beatInBar % 2 === 0 ? 0.13 : 0.085;
  bellGain.gain.setValueAtTime(0.0001, now);
  bellGain.gain.linearRampToValueAtTime(peak, now + 0.02);
  bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
  bell.connect(bellGain);
  bellGain.connect(musicMasterGain);
  bell.start(now);
  bell.stop(now + 0.62);

  // Subtle starlight shimmer octave ping on beat 4
  if (beatInBar === 4) {
    const shimmer = c.createOscillator();
    const shGain = c.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(arpFreq * 2, now);
    shGain.gain.setValueAtTime(0.0001, now);
    shGain.gain.linearRampToValueAtTime(0.045, now + 0.04);
    shGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    shimmer.connect(shGain);
    shGain.connect(musicMasterGain);
    shimmer.start(now);
    shimmer.stop(now + 0.74);
  }

  musicStep += 1;
}

export function startBackgroundMusic() {
  if (!musicEnabled) return;
  const c = getCtx();
  if (!c) return;
  if (musicMasterGain) {
    musicMasterGain.gain.setTargetAtTime(0.16, c.currentTime, 0.2);
  }
  if (musicRunning) return;
  musicRunning = true;
  scheduleMusicTick();
  musicTimer = setInterval(scheduleMusicTick, 420);
}

export function stopBackgroundMusic() {
  musicRunning = false;
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function unlockAudioOnGesture() {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') {
    c.resume().then(() => {
      if (musicEnabled) startBackgroundMusic();
    }).catch(() => {});
  } else if (musicEnabled && !musicRunning) {
    startBackgroundMusic();
  }
}

// =========================================================
// RICH TACTILE SOUND EFFECTS
// =========================================================
function playTone(freq, duration, type = 'sine', gainVal = 0.075, delay = 0, freqEnd = null) {
  if (!sfxEnabled) return;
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
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playNoiseSwoosh(duration = 0.14, freqStart = 900, freqEnd = 2400, gainVal = 0.055) {
  if (!sfxEnabled) return;
  const c = getCtx();
  if (!c) return;
  const bufferSize = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  const now = c.currentTime;
  filter.frequency.setValueAtTime(freqStart, now);
  filter.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
  filter.Q.value = 1.8;

  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start(now);
}

export const sfx = {
  draw() {
    playNoiseSwoosh(0.13, 850, 2600, 0.065);
    playTone(340, 0.09, 'triangle', 0.055, 0.02, 540);
  },
  cardFly() {
    playNoiseSwoosh(0.11, 1100, 2200, 0.045);
  },
  playAlien() {
    playNoiseSwoosh(0.1, 700, 1800, 0.04);
    playTone(440, 0.14, 'sine', 0.07, 0, 587.33);
    playTone(659.25, 0.16, 'triangle', 0.055, 0.06, 880);
    playTone(880, 0.2, 'sine', 0.04, 0.11, 1046.5);
  },
  playSpaceship() {
    playNoiseSwoosh(0.24, 320, 1900, 0.075);
    playTone(220, 0.22, 'sawtooth', 0.04, 0, 520);
    playTone(523.25, 0.22, 'triangle', 0.065, 0.08, 783.99);
    playTone(783.99, 0.26, 'sine', 0.055, 0.16, 1046.5);
  },
  playHazard() {
    playNoiseSwoosh(0.22, 1600, 240, 0.075);
    playTone(240, 0.22, 'sawtooth', 0.055, 0, 88);
    playTone(155, 0.28, 'triangle', 0.065, 0.06, 62);
  },
  abduct() {
    playTone(660, 0.18, 'sine', 0.06, 0, 990);
    playTone(880, 0.22, 'triangle', 0.055, 0.08, 440);
    playTone(587, 0.18, 'sine', 0.055, 0.16, 880);
  },
  select() {
    playTone(580, 0.065, 'sine', 0.045, 0, 700);
  },
  discard() {
    playNoiseSwoosh(0.11, 1200, 500, 0.045);
    playTone(300, 0.09, 'triangle', 0.045, 0, 175);
  },
  turnStart() {
    playTone(523.25, 0.11, 'sine', 0.05, 0);
    playTone(659.25, 0.15, 'triangle', 0.055, 0.08);
  },
  badgeUnlock() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => playTone(n, 0.24, 'triangle', 0.065, i * 0.08));
  },
  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => playTone(n, 0.36, 'triangle', 0.075, i * 0.1));
    playTone(523.25, 0.65, 'sine', 0.06, 0.42);
    playTone(783.99, 0.65, 'sine', 0.05, 0.42);
  },
  lose() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => playTone(n, 0.34, 'sine', 0.06, i * 0.13));
  },
};
