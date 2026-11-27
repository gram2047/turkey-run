// All sound is synthesized with WebAudio: no audio files, no network.
// The context is created on the first player gesture; before that every
// call is a silent no-op, so headless screenshot runs never need audio.

let context = null;
let musicTimer = null;
let musicStep = 0;

// A loping banjo-ish line in A minor pentatonic, one pluck per step.
const MELODY = [220, 0, 261.63, 329.63, 0, 293.66, 261.63, 0, 220, 0, 196, 220, 246.94, 0, 293.66, 0];
const BASS = [110, 0, 0, 0, 98, 0, 0, 0, 110, 0, 0, 0, 82.41, 0, 98, 0];

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, seconds, type, gainValue, when = 0, slideTo = null) {
  if (!context) return;
  try {
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(context.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  } catch {
    // Sound never breaks the game.
  }
}

function noise(seconds, gainValue, lowpass) {
  if (!context) return;
  try {
    const t0 = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.value = gainValue;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start(t0);
  } catch {
    // Sound never breaks the game.
  }
}

export const sfx = {
  jump() {
    tone(280, 0.16, 'sine', 0.16, 0, 560);
  },
  doubleJump() {
    tone(360, 0.14, 'sine', 0.14, 0, 720);
  },
  slide() {
    noise(0.12, 0.08, 900);
  },
  corn() {
    tone(660, 0.09, 'triangle', 0.16);
    tone(990, 0.12, 'triangle', 0.14, 0.07);
  },
  pie() {
    tone(523, 0.1, 'triangle', 0.16);
    tone(659, 0.1, 'triangle', 0.16, 0.08);
    tone(784, 0.16, 'triangle', 0.16, 0.16);
  },
  feather() {
    tone(880, 0.12, 'sine', 0.14, 0, 1320);
    tone(1174, 0.18, 'sine', 0.12, 0.1);
  },
  hit() {
    noise(0.22, 0.22, 500);
    tone(140, 0.25, 'sawtooth', 0.16, 0, 60);
  },
  knife() {
    noise(0.18, 0.1, 3200);
  },
  oven() {
    noise(0.3, 0.12, 700);
  },
  click() {
    tone(520, 0.06, 'square', 0.08);
  },
  gobble() {
    // The turkey's victory cry: three quick gobbles, then a fanfare.
    const gobble = (when) => {
      tone(300, 0.07, 'sawtooth', 0.12, when, 180);
      tone(300, 0.07, 'sawtooth', 0.12, when + 0.09, 180);
      tone(340, 0.1, 'sawtooth', 0.12, when + 0.18, 200);
    };
    gobble(0);
    gobble(0.35);
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.16, 0.8 + i * 0.12));
  },
  caught() {
    [392, 370, 349, 311].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.12, i * 0.22, f * 0.94));
  },
};

export function startMusic() {
  if (!context || musicTimer !== null) return;
  musicTimer = setInterval(() => {
    if (!context || context.state !== 'running') return;
    const note = MELODY[musicStep % MELODY.length];
    const bass = BASS[musicStep % BASS.length];
    if (note) tone(note, 0.22, 'triangle', 0.05);
    if (bass) tone(bass, 0.3, 'sine', 0.06);
    musicStep += 1;
  }, 210);
}

export function stopMusic() {
  if (musicTimer !== null) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
