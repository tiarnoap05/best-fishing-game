// Every sound is synthesized: no files, no network. Water, wood, line and
// coin, from oscillators and filtered noise. The context wakes on the
// first press, as browsers insist.

let ctx = null;
let master = null;
let muted = false;
let ambientStarted = false;

function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startAmbient();
    return true;
  } catch {
    return false;
  }
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!wake() || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, low = 400, high = 2400, delay = 0, sweepTo = null } = {}) {
  if (!wake() || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime((low + high) / 2, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// The bay itself: slow water breathing under everything.
function startAmbient() {
  if (ambientStarted || !ctx) return;
  ambientStarted = true;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brown-ish
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const g = ctx.createGain();
  g.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  step: () => noise(0.09, { gain: 0.1, low: 200, high: 700 }),
  cast: (power) => noise(0.4, { gain: 0.12 + power * 0.1, low: 900, high: 3200, sweepTo: 500 }),
  splash: () => { noise(0.35, { gain: 0.22, low: 500, high: 2600, sweepTo: 700 }); tone(320, 0.18, { gain: 0.06, slideTo: 140 }); },
  jig: () => tone(620, 0.09, { gain: 0.05, slideTo: 880 }),
  nibble: () => { tone(880, 0.07, { gain: 0.09, slideTo: 660 }); noise(0.06, { gain: 0.05, low: 1200, high: 3000 }); },
  bite: () => { tone(1180, 0.16, { type: 'triangle', gain: 0.22, slideTo: 1560 }); tone(1560, 0.22, { type: 'triangle', gain: 0.18, delay: 0.09 }); noise(0.25, { gain: 0.16, low: 600, high: 2800 }); },
  hook: () => { tone(220, 0.2, { type: 'sawtooth', gain: 0.08, slideTo: 440 }); noise(0.3, { gain: 0.18, low: 400, high: 2200 }); },
  windup: () => tone(520, 0.4, { type: 'sine', gain: 0.07, slideTo: 940 }),
  reel: (tension) => tone(1400 + tension * 1600, 0.03, { type: 'square', gain: 0.028 }),
  jump: () => { noise(0.28, { gain: 0.14, low: 700, high: 3000, sweepTo: 900 }); tone(480, 0.2, { gain: 0.05, slideTo: 240 }); },
  snap: () => { tone(1900, 0.3, { type: 'sawtooth', gain: 0.14, slideTo: 180 }); noise(0.2, { gain: 0.12, low: 1500, high: 5000 }); },
  miss: () => tone(392, 0.35, { gain: 0.1, slideTo: 262 }),
  land: () => { noise(0.4, { gain: 0.24, low: 350, high: 2000, sweepTo: 500 }); tone(196, 0.3, { type: 'triangle', gain: 0.16 }); },
  coins: () => { [1318, 1568, 2093].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.12, delay: i * 0.07 })); },
  buy: () => { tone(880, 0.14, { type: 'triangle', gain: 0.14 }); tone(1318, 0.24, { type: 'triangle', gain: 0.14, delay: 0.09 }); },
  denied: () => tone(220, 0.22, { type: 'square', gain: 0.06, slideTo: 185 }),
  catchFanfare: (rarity) => {
    const base = [523, 659, 784, 1046, 1318];
    const notes = rarity >= 4 ? [...base, 1568, 2093] : base.slice(0, 3 + Math.min(2, rarity));
    notes.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.13, delay: 0.12 + i * 0.1 }));
  },
};
