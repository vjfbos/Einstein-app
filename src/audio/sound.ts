/** Zachte geluidjes, gemaakt met de Web Audio API (geen bestanden nodig). */
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** iPad Safari: audio mag pas na een aanraking. Roep dit aan bij de eerste tik. */
export function unlockAudio() {
  const c = ac();
  if (!c) return;
  const b = c.createBuffer(1, 1, 22050);
  const s = c.createBufferSource();
  s.buffer = b;
  s.connect(c.destination);
  s.start(0);
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12, slideTo?: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  tap: () => tone(660, 0, 0.06, 'sine', 0.06),
  good: () => {
    tone(523.25, 0, 0.14, 'triangle', 0.1);
    tone(659.25, 0.08, 0.14, 'triangle', 0.1);
    tone(783.99, 0.16, 0.24, 'triangle', 0.1);
  },
  tryAgain: () => {
    tone(392, 0, 0.14, 'sine', 0.07);
    tone(349.23, 0.12, 0.2, 'sine', 0.06);
  },
  zoem: () => {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const lfo = c.createOscillator();
    const lg = c.createGain();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.value = 210;
    lfo.frequency.value = 28;
    lg.gain.value = 14;
    lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass';
    f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.035, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(f).connect(g).connect(c.destination);
    o.start(t);
    lfo.start(t);
    o.stop(t + 0.5);
    lfo.stop(t + 0.5);
  },
  /** Muzieknoot (bloemenmelodie). */
  note: (freq: number, dur = 0.35) => tone(freq, 0, dur, 'triangle', 0.11),
  point: () => tone(880, 0, 0.07, 'sine', 0.06),
  bonus: () => {
    tone(880, 0, 0.08, 'sine', 0.07);
    tone(1175, 0.06, 0.12, 'sine', 0.07);
  },
  jump: () => tone(420, 0, 0.12, 'sine', 0.06, 760),
  bump: () => tone(200, 0, 0.16, 'triangle', 0.08, 110),
  plop: () => tone(300, 0, 0.12, 'sine', 0.12, 700),
  fanfare: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.09));
  },
};
