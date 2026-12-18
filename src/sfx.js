// Sound design (no audio files): every effect is LAYERED like a produced SFX —
//   transient (click/noise, gives "snap") + body (FM bell / marimba / pluck, gives pitch & warmth) + tail (shared reverb).
// Tricks used by commercial casual games: ±3% random detune so repeats never sound robotic, stereo pan from the
// screen position, a polyphony throttle (same sound within 30 ms is merged), and music ducking under big moments.
// Routed through audio.js's sfx bus → respects the Sons / Vibração settings.
import { audioCtx, sfxOut, settings, duckMusic } from './audio.js';
import { haptic } from './native.js';

const ac = audioCtx;
let rev = null, dry = null;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const vary = (f, amt = 0.03) => f * (1 + (Math.random() * 2 - 1) * amt);

/** Shared bus: dry + a small, bright room (generated impulse) — glues every sound into the same space. */
function bus() {
  const a = ac();
  if (!dry) {
    dry = a.createGain(); dry.gain.value = 1; dry.connect(sfxOut());
    const len = Math.floor(a.sampleRate * 1.1), ir = a.createBuffer(2, len, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    const conv = a.createConvolver(); conv.buffer = ir;
    const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500; // keep the low end dry and punchy
    rev = a.createGain(); rev.gain.value = 0.22;
    rev.connect(hp).connect(conv).connect(sfxOut());
  }
  return a;
}
/** Output node for one voice: panned, with a reverb send. */
function out(pan = 0, send = 1) {
  const a = bus(), p = a.createStereoPanner ? a.createStereoPanner() : a.createGain();
  if (p.pan) p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
  const s = a.createGain(); s.gain.value = send;
  p.connect(dry); p.connect(s).connect(rev);
  return p;
}

// ------------------------------------------------------------------ voices
/** FM bell / marimba: carrier + modulator with a decaying index → bright attack that mellows (the "mobile game ding"). */
function bell(t, f, { dur = 0.5, vol = 0.18, ratio = 3.5, index = 2.2, pan = 0, send = 1, type = 'sine' } = {}) {
  const a = ac(), o = a.createOscillator(), m = a.createOscillator(), mg = a.createGain(), g = a.createGain();
  o.type = type; o.frequency.value = f; m.frequency.value = f * ratio;
  mg.gain.setValueAtTime(f * index, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + dur * 0.6);
  m.connect(mg).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out(pan, send));
  o.start(t); m.start(t); o.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
}
/** Pitched body with a quick pitch drop (wood "tock", bubble "pop", soft kick). */
function drop(t, f0, f1, { dur = 0.12, vol = 0.25, type = 'sine', pan = 0, send = 0.3 } = {}) {
  const a = ac(), o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out(pan, send)); o.start(t); o.stop(t + dur + 0.03);
}
let noiseBuf = null;
/** Filtered noise: transient clicks, sparkles, whooshes (with an optional filter sweep). */
function noise(t, { dur = 0.05, vol = 0.12, type = 'bandpass', f = 3000, f2 = 0, q = 1, pan = 0, send = 0.5 } = {}) {
  const a = ac();
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const n = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  n.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(fl).connect(g).connect(out(pan, send)); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02);
}

// ------------------------------------------------------------------ plumbing
const last = {};
/** Run a sound safely, merging identical triggers within 30 ms (10 coins landing at once ≠ 10× louder). */
function play(key, fn) {
  try {
    const a = ac(); if (a.state !== 'running') return;
    const now = a.currentTime; if (last[key] && now - last[key] < 0.03) return; last[key] = now;
    fn(now + 0.005);
  } catch { /* audio blocked */ }
}
const buzz = (ms) => { if (!settings().vib) return; if (!haptic(Array.isArray(ms) || ms >= 30)) navigator.vibrate?.(ms); };
const panOf = (x) => (typeof x === 'number' ? (x / (window.innerWidth || 1)) * 2 - 1 : 0);
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28]; // major pentatonic: any run of notes sounds musical

export const sfx = {
  /** UI button: soft wooden tock + tiny click. */
  tap: (x) => play('tap', (t) => { const p = panOf(x); drop(t, vary(900), 420, { dur: 0.07, vol: 0.16, pan: p }); noise(t, { dur: 0.018, vol: 0.05, f: 5200, q: 2, pan: p }); buzz(8); }),
  /** Correct layer placed: marimba note climbing a pentatonic scale with the combo (the "melody of progress"). */
  pop: (n = 1, x) => play('pop', (t) => {
    const p = panOf(x), f = vary(midi(67 + PENTA[(n - 1) % PENTA.length]), 0.006);
    bell(t, f, { dur: 0.32, vol: 0.16, ratio: 4, index: 1.4, pan: p, send: 0.6 });
    drop(t, f / 2, f / 4, { dur: 0.09, vol: 0.12, pan: p });
    noise(t, { dur: 0.02, vol: 0.05, f: 4500, q: 1.5, pan: p });
    buzz(10);
  }),
  /** Item lands on the bench: muted thud (not a reward). */
  land: (n = 0) => play('land', (t) => { drop(t, vary(260 + n * 30), 120, { dur: 0.1, vol: 0.2, send: 0.15 }); noise(t, { dur: 0.04, vol: 0.05, type: 'lowpass', f: 1200 }); }),
  /** Order complete: bright two-note "ta-da" chime + sparkle. */
  box: (combo = 1) => play('box', (t) => {
    const r = midi(72 + Math.min(combo, 5) * 2);
    [0, 4, 7, 12].forEach((s, i) => bell(t + i * 0.055, r * 2 ** (s / 12), { dur: 0.6, vol: 0.13, ratio: 3.01, index: 1.8, pan: (i - 1.5) * 0.25, send: 0.9 }));
    noise(t + 0.12, { dur: 0.45, vol: 0.05, type: 'highpass', f: 7000, send: 1 });
    buzz(20);
  }),
  deny: () => play('deny', (t) => { drop(t, 210, 150, { dur: 0.16, vol: 0.2, type: 'triangle' }); drop(t + 0.09, 170, 120, { dur: 0.18, vol: 0.18, type: 'triangle' }); buzz([20, 30, 20]); }),
  overflow: () => play('overflow', (t) => { drop(t, 300, 110, { dur: 0.35, vol: 0.2, type: 'triangle' }); noise(t, { dur: 0.3, vol: 0.06, type: 'lowpass', f: 800, f2: 200 }); }),
  /** Coin: the classic two-partial metallic "ding" (FM ratio 1.4 = metallic), slightly random so a shower sparkles. */
  coin: (x) => play('coin', (t) => { const f = vary(1975, 0.02), p = panOf(x); bell(t, f, { dur: 0.35, vol: 0.09, ratio: 1.41, index: 1.2, pan: p }); bell(t + 0.05, f * 1.335, { dur: 0.45, vol: 0.08, ratio: 1.41, index: 1, pan: p }); }),
  whoosh: () => play('whoosh', (t) => noise(t, { dur: 0.28, vol: 0.09, f: 600, f2: 3500, q: 1.2, send: 0.4 })),
  /** Purchase: rising sparkle arpeggio + shimmer, music ducks. */
  buy: () => play('buy', (t) => {
    duckMusic(1.4);
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => bell(t + i * 0.06, midi(72 + s), { dur: 0.7, vol: 0.11, ratio: 3.5, index: 2, pan: (i / 6) * 1.2 - 0.6, send: 1 }));
    noise(t, { dur: 0.9, vol: 0.04, type: 'highpass', f: 8000, send: 1 }); drop(t, 120, 50, { dur: 0.25, vol: 0.25 });
    buzz(30);
  }),
  /** Level lost: soft descending minor, not punishing. */
  lose: () => play('lose', (t) => { duckMusic(2); [64, 60, 57, 52].forEach((n, i) => bell(t + i * 0.17, midi(n), { dur: 0.6, vol: 0.12, ratio: 2, index: 0.8, type: 'triangle', send: 0.7 })); buzz(200); }),
  /** Cash register: bell "ka" + coin cascade "ching". */
  cash: (x) => play('cash', (t) => {
    const p = panOf(x);
    noise(t, { dur: 0.04, vol: 0.1, f: 2500, q: 3, pan: p });
    bell(t + 0.02, 2349, { dur: 0.6, vol: 0.1, ratio: 1.41, index: 1.5, pan: p, send: 0.9 });
    for (let i = 0; i < 5; i++) bell(t + 0.08 + i * 0.045, vary(2637 + i * 220, 0.03), { dur: 0.25, vol: 0.05, ratio: 1.41, index: 1, pan: p + (Math.random() - 0.5) * 0.4 });
    buzz(15);
  }),
  /** Booster fired: rising zap. */
  rush: () => play('rush', (t) => { noise(t, { dur: 0.25, vol: 0.08, f: 800, f2: 6000, q: 2 }); bell(t + 0.12, midi(84), { dur: 0.4, vol: 0.1, ratio: 2, index: 3, send: 1 }); }),
  // ---- new
  /** Star i (1..3) on the win screen: each a step higher, the 3rd with an extra sparkle. */
  star: (i = 1) => play('star' + i, (t) => { const f = midi([76, 79, 84][i - 1] || 84); bell(t, f, { dur: 0.8, vol: 0.14, ratio: 3.5, index: 2.4, pan: (i - 2) * 0.4, send: 1 }); drop(t, 160, 60, { dur: 0.18, vol: 0.22 }); if (i === 3) noise(t + 0.05, { dur: 0.6, vol: 0.05, type: 'highpass', f: 7500, send: 1 }); buzz(12); }),
  /** Win fanfare: I–V–I chord stab with a sparkle roll. Music ducks under it. */
  win: () => play('win', (t) => {
    duckMusic(2.2);
    [[60, 64, 67], [67, 71, 74], [72, 76, 79, 84]].forEach((ch, k) => ch.forEach((n, i) => bell(t + k * 0.16 + i * 0.012, midi(n), { dur: k === 2 ? 1.4 : 0.35, vol: 0.09, ratio: 2.01, index: 1.2, pan: (i - 1) * 0.3, send: 1 })));
    drop(t + 0.32, 140, 50, { dur: 0.3, vol: 0.3 });
    for (let i = 0; i < 8; i++) bell(t + 0.36 + i * 0.04, midi(96 + PENTA[i % 6]), { dur: 0.2, vol: 0.035, ratio: 3.5, index: 1, pan: Math.random() * 1.2 - 0.6 });
  }),
  /** Chef level up / mission complete: bright "achievement" sting. */
  levelUp: () => play('lvl', (t) => { duckMusic(1.6); [0, 7, 12, 16, 19, 24].forEach((s, i) => bell(t + i * 0.07, midi(67 + s), { dur: 0.9, vol: 0.1, ratio: 3, index: 1.6, pan: (i / 5) * 1 - 0.5, send: 1 })); drop(t, 150, 55, { dur: 0.3, vol: 0.28 }); }),
  /** Dialog opens / closes: airy swish. */
  open: () => play('open', (t) => { noise(t, { dur: 0.16, vol: 0.05, f: 1200, f2: 4000, q: 0.9, send: 0.3 }); drop(t, 500, 700, { dur: 0.08, vol: 0.05 }); }),
  close: () => play('close', (t) => noise(t, { dur: 0.12, vol: 0.04, f: 3500, f2: 1000, q: 0.9, send: 0.2 })),
  /** Café: furniture placed (soft wooden knock). */
  place: () => play('place', (t) => { drop(t, 220, 90, { dur: 0.14, vol: 0.26, send: 0.25 }); noise(t, { dur: 0.05, vol: 0.06, type: 'lowpass', f: 1800 }); buzz(14); }),
  /** Counter tick for rolling numbers. */
  tick: () => play('tick', (t) => drop(t, vary(1800, 0.05), 1500, { dur: 0.025, vol: 0.05, send: 0.1 })),
};
