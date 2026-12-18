// Procedural soundtrack (WebAudio, no files): a cozy café bossa and an upbeat puzzle groove.
// Lookahead scheduler (Chris Wilson pattern) so timing stays tight even when the main thread is busy.
import { S, save } from './state.js';

let ctx = null, master = null, musicBus = null, musicIn = null, sfxBus = null, noiseBuf = null;
let mood = null, timer = null, nextT = 0, step = 0;

export const settings = () => (S.settings ||= { music: true, sfx: true, vib: true });

export function audioCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = settings().music ? 0.32 : 0; musicBus.connect(master);
    // music "room": a warm plate-like reverb send + gentle low shelf cut so the mix never gets muddy under SFX
    musicIn = ctx.createGain();
    const shelf = ctx.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 160; shelf.gain.value = -3;
    musicIn.connect(shelf).connect(musicBus);
    const len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
    const conv = ctx.createConvolver(); conv.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.28;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000;
    musicIn.connect(lp).connect(conv).connect(wet).connect(musicBus);
    sfxBus = ctx.createGain(); sfxBus.gain.value = settings().sfx ? 1 : 0; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx;
}
export const sfxOut = () => (audioCtx(), sfxBus);

// ---------- instruments
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
// humanize: tiny random timing/velocity so the loop breathes like a player, and a random stereo spot per voice
const hv = (v) => v * (0.85 + Math.random() * 0.3);
function voiceOut(pan = (Math.random() - 0.5) * 0.5) { if (!ctx.createStereoPanner) return musicIn; const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(musicIn); return p; }
function epiano(t, note, dur, vol) { // soft Rhodes-ish: sine carrier + quick FM bell (+ detuned twin = chorus)
  t += Math.random() * 0.012; vol = hv(vol);
  const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.frequency.value = midi(note) * 1.004;
  g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(vol * 0.35, t + 0.02); g2.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o2.connect(g2).connect(voiceOut(0.45)); o2.start(t); o2.stop(t + dur + 0.05);
  const c = ctx, o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain();
  o.frequency.value = midi(note); m.frequency.value = midi(note) * 2; mg.gain.setValueAtTime(midi(note) * 0.9, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.4);
  m.connect(mg).connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g).connect(voiceOut()); o.start(t); m.start(t); o.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
}
function bass(t, note, dur, vol = 0.5) {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = 'triangle'; o.frequency.value = midi(note); f.type = 'lowpass'; f.frequency.value = 600;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(f).connect(g).connect(voiceOut()); o.start(t); o.stop(t + dur + 0.05);
}
function pluck(t, note, vol = 0.18) {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = 'square'; o.frequency.value = midi(note); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.18);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(f).connect(g).connect(voiceOut()); o.start(t); o.stop(t + 0.25);
}
function noise(t, dur, vol, hp = 7000) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(voiceOut()); s.start(t); s.stop(t + dur + 0.02);
}
function kick(t, vol = 0.55) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  o.connect(g).connect(voiceOut()); o.start(t); o.stop(t + 0.22);
}

// ---------- songs (16th-note steps; 4 bars × 16 = 64 steps loop)
const SONGS = {
  cafe: { // bossa in C: Cmaj7 – A7 – Dm7 – G7
    bpm: 96,
    chords: [[48, [64, 67, 71, 74]], [45, [61, 64, 67, 71]], [50, [65, 69, 72, 76]], [43, [65, 69, 71, 74]]],
    play(t, s, dur) {
      const bar = Math.floor(s / 16) % 4, i = s % 16, [root, ch] = this.chords[bar];
      if ([0, 3, 6, 10, 12].includes(i)) ch.forEach((n, k) => epiano(t + k * 0.012, n, i === 0 ? dur * 7 : dur * 3, 0.07));
      if (i === 0 || i === 6) bass(t, root - 12, dur * 5);
      if (i === 8 || i === 14) bass(t, root - 5, dur * 4, 0.4);
      if (i % 2 === 0) noise(t, 0.05, i % 4 === 0 ? 0.05 : 0.025);
      if (i === 0 || i === 7) kick(t, 0.28);
      if (bar === 3 && i === 12) epiano(t, ch[3] + 12, dur * 4, 0.05);
    },
  },
  puzzle: { // bright groove in F: F – Dm – Bb – C, pentatonic arps
    bpm: 118,
    chords: [[41, [65, 69, 72]], [38, [62, 65, 69]], [46, [62, 65, 70]], [48, [64, 67, 72]]],
    arp: [0, 1, 2, 1, 2, 0, 1, 2],
    play(t, s, dur) {
      const bar = Math.floor(s / 16) % 4, i = s % 16, [root, ch] = this.chords[bar];
      if (i % 2 === 0) pluck(t, ch[this.arp[(i / 2) % 8]] + (i >= 8 ? 12 : 0), 0.06);
      if (i % 4 === 0) bass(t, root - 12, dur * 3, 0.45);
      if (i === 0 || i === 8 || i === 10) kick(t, 0.45);
      if (i === 4 || i === 12) noise(t, 0.12, 0.09, 1800);
      if (i % 2 === 1) noise(t, 0.03, 0.03);
      if (i === 0) ch.forEach((n) => epiano(t, n, dur * 14, 0.035));
    },
  },
};

function scheduler() {
  const song = SONGS[mood]; if (!song) return;
  const dur = 60 / song.bpm / 4;
  while (nextT < ctx.currentTime + 0.25) { song.play(nextT, step, dur); nextT += dur; step = (step + 1) % 64; }
}

/** Switch soundtrack: 'cafe' | 'puzzle' | null. Crossfades the music bus. */
export function playMusic(m) {
  if (m === mood) return;
  mood = m;
  if (!ctx) return; // started on first gesture
  if (timer) clearInterval(timer);
  timer = null;
  if (!m) return;
  nextT = ctx.currentTime + 0.12; step = 0;
  if (settings().music) { musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.setValueAtTime(0, ctx.currentTime); musicBus.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 1.2); }
  timer = setInterval(scheduler, 60);
}

/** Duck the music under a big SFX moment (fanfare, purchase) and bring it back smoothly — keeps rewards readable. */
export function duckMusic(sec = 1.5) {
  if (!ctx || !settings().music) return;
  const g = musicBus.gain, t = ctx.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(0.08, t + 0.06); g.setValueAtTime(0.08, t + sec); g.linearRampToValueAtTime(0.32, t + sec + 0.8);
}

export function applySettings() {
  if (!ctx) return;
  const s = settings();
  musicBus.gain.setTargetAtTime(s.music ? 0.32 : 0, ctx.currentTime, 0.1);
  sfxBus.gain.setTargetAtTime(s.sfx ? 1 : 0, ctx.currentTime, 0.05);
  save();
}

// Browsers only allow audio after a user gesture; also go quiet when the app is in the background.
const unlock = () => { audioCtx(); ctx.resume(); const m = mood; mood = null; playMusic(m); };
window.addEventListener('pointerdown', unlock, { once: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });
