// Pure logic for the assembly line (no Phaser): ingredients, recipes, unlocks, fair spawns, difficulty.
// Shared by AssemblyScene and tools/sim-assembly.mjs.

// t = stack thickness (px at scale 1) the layer adds to the stack — measured from the 3D-rendered L*.png (tools/render-sprites.html).
export const ING = [
  { name: 'Pão', t: 20 },          // 0 bun bottom
  { name: 'Carne', t: 22 },        // 1
  { name: 'Queijo', t: 9 },       // 2
  { name: 'Alface', t: 10 },       // 3
  { name: 'Tomate', t: 11 },       // 4
  { name: 'Bacon', t: 10 },        // 5
  { name: 'Ovo', t: 12 },          // 6
  { name: 'Cebola', t: 9 },       // 7
  { name: 'Presunto', t: 7 },     // 8
  { name: 'Pão', t: 48 },          // 9 bun top
  { name: 'Pão de forma', t: 16 }, // 10
];
export const WILD = 99;

// Chef level → what unlocks. This is the meta "more dishes as you grow" spine.
export const UNLOCKS = [
  { level: 1, ings: [0, 1, 2, 9], label: 'X-Burger' },
  { level: 2, ings: [3], label: 'Alface — X-Salada' },
  { level: 3, ings: [4], label: 'Tomate' },
  { level: 4, ings: [10, 8], label: 'Pão de forma — Misto Quente' },
  { level: 5, ings: [5], label: 'Bacon — X-Bacon' },
  { level: 6, ings: [6], label: 'Ovo — X-Egg' },
  { level: 7, ings: [7], label: 'Cebola — X-Tudo' },
];
export const unlockedIngs = (level) => UNLOCKS.filter((u) => u.level <= level).flatMap((u) => u.ings);
export const unlockAt = (level) => UNLOCKS.find((u) => u.level === level);

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const shuffle = (r, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function dishName(rec) {
  const has = (k) => rec.includes(k);
  if (rec[0] === 10) return has(8) && has(2) ? 'Misto Quente' : has(6) ? 'Sanduíche de Ovo' : 'Sanduíche Natural';
  const fill = rec.length - 2;
  if (fill >= 5 && (has(5) || has(6))) return 'X-Tudo';
  if (has(5) && has(6)) return 'X-Egg Bacon';
  if (has(5)) return 'X-Bacon';
  if (has(6)) return 'X-Egg';
  if (has(3) || has(4)) return 'X-Salada';
  if (has(2)) return 'X-Burger';
  return 'Hambúrguer';
}
export const dishValue = (rec) => 4 + rec.length * 3;

/** Build a recipe (bottom → top) for the current chef level and run progress. */
export function makeRecipe(r, level, served, tutorial = false) {
  const pool = unlockedIngs(level);
  const maxFill = Math.min(5, 2 + Math.floor((level - 1) / 2));
  let nFill = 1 + Math.floor(served / 6) - (r() < 0.35 ? 1 : 0);
  if (tutorial) nFill = served < 2 ? 1 : 2;
  nFill = Math.max(1, Math.min(maxFill, nFill));
  const sandwich = pool.includes(10) && r() < 0.35;
  if (sandwich) {
    const opts = [8, 2, 3, 4, 6].filter((k) => pool.includes(k));
    const fill = shuffle(r, opts.slice()).slice(0, Math.min(nFill, opts.length));
    return [10, ...fill, 10];
  }
  const extra = [2, 3, 4, 5, 6, 7].filter((k) => pool.includes(k));
  const fill = [1, ...shuffle(r, extra.slice()).slice(0, nFill - 1)];
  // patty usually low in the stack, a bit of variety for the rest
  return [0, ...fill, 9];
}

/** Run difficulty. served = dishes done, t = seconds into run, dda = dynamic difficulty (≈0.85–1.1). */
export function params(served, t, dda = 1, tutorial = false) {
  let speed = Math.min(210, 58 + served * 3.2) * dda;        // belt px/s
  let every = Math.max(0.55, 1.95 - served * 0.042) / dda;    // seconds between spawns
  let phase = 'normal';
  if (tutorial) { speed = 48; every = 2.1; }
  else if (t > 25) {
    const c = (t - 25) % 40;
    if (c < 12) { phase = 'rush'; every *= 0.74; }
    else if (c < 20) { phase = 'calm'; every *= 1.35; }
  }
  return { speed, every, phase };
}

/**
 * Choose next belt ingredient, biased toward what plates need but not yet supplied (fair, never pure luck).
 * plates: [{rec, placed}] ; supply: ingredient ids already on bench/belt.
 */
export function nextIngredient(r, plates, supply, level, served) {
  const pool = unlockedIngs(level);
  const left = supply.slice();
  const take = (k) => { const i = left.indexOf(k); if (i >= 0) { left.splice(i, 1); return true; } return false; };
  const nextNeed = [], laterNeed = [];
  for (const p of plates) {
    if (!p) continue;
    p.rec.slice(p.placed).forEach((k, i) => { if (!take(k)) (i === 0 ? nextNeed : laterNeed).push(k); });
  }
  const pNext = Math.max(0.3, 0.62 - served * 0.01);
  const x = r();
  if (nextNeed.length && x < pNext) return pick(r, nextNeed);
  if (laterNeed.length && x < pNext + 0.22) return pick(r, laterNeed);
  return pick(r, pool);
}
