// Pure logic for "Despensa" (pantry sort puzzle). No Phaser here: shared by PantryScene and tools/sim-pantry.mjs.
//
// Rules: crates hold piles of ingredients; only the TOP of each pile can be tapped. A tapped ingredient flies to
// the leftmost active order whose NEXT layer (bottom→top) is that ingredient, otherwise to the bench. Bench items auto-jump into orders when
// needed. Bench full = level lost. Serve every customer = level won.
//
// Generation guarantees solvability: we simulate a perfect consumption sequence and deal it into crates in reverse,
// then locally shuffle it (window w) so the player must park some items on the bench. w ≤ bench - 1 keeps it solvable.
import { ING, rng } from './assembly.js';

export { ING, rng };
export const ACTIVE_ORDERS = 3;
export const BENCH = 5;

// Level → which ingredients exist (new ingredient = new dish names = "more dishes as you progress").
const POOL = [
  { n: 1, ings: [0, 1, 9] }, { n: 2, ings: [2] }, { n: 4, ings: [3] }, { n: 6, ings: [4] },
  { n: 9, ings: [10, 8] }, { n: 13, ings: [5] }, { n: 17, ings: [6] }, { n: 22, ings: [7] },
];
export const poolFor = (n) => POOL.filter((p) => p.n <= n).flatMap((p) => p.ings);
export const newIngAt = (n) => POOL.find((p) => p.n === n && p.n > 1)?.ings;

// Endless sawtooth (Royal Match / Candy Crush pacing), by n % 10: relief right after each hard level (1, 6),
// pressure builds toward the "difícil" (5) and "muito difícil" (0) peaks. Offsets on the shuffle window.
const SAW = [0, -4, -2, -1, 0, 0, -3, -1, 0, 1];
const SAW_ORDERS = [15, 10, 11, 12, 13, 15, 10, 12, 13, 14];
export const levelTag = (n) => (n % 10 === 0 ? 'muito difícil' : n % 5 === 0 ? 'difícil' : '');

function recipe(r, pool, maxFill) {
  const sandwich = pool.includes(10) && r() < 0.35;
  const nFill = 1 + Math.floor(r() * maxFill);
  if (sandwich) {
    const opts = [8, 2, 3, 4, 6].filter((k) => pool.includes(k)).sort(() => r() - 0.5);
    return [10, ...opts.slice(0, Math.min(nFill, opts.length)), 10];
  }
  const extra = [2, 3, 4, 5, 6, 7].filter((k) => pool.includes(k)).sort(() => r() - 0.5);
  return [0, 1, ...extra.slice(0, nFill - 1), 9];
}

export function makeLevel(n) {
  // retry seeds until the planning bot can solve it → every level is fair
  for (let salt = 0; salt < 40; salt++) {
    const L = genLevel(n, salt);
    if (n <= 2 || [0, 1, 2].some(() => playBot(L, true).win)) return L;
  }
  return genLevel(n, 0, true);
}

function genLevel(n, salt, easy = false) {
  const r = rng(n * 7919 + 13 + salt * 104729);
  const tag = levelTag(n);
  const pool = poolFor(n);
  const nOrders = n === 1 ? 2 : n === 2 ? 3 : n > 30 ? SAW_ORDERS[n % 10] : Math.min(14, 3 + Math.floor(n * 0.45) + (tag ? 2 : 0));
  const maxFill = Math.min(4, 1 + Math.floor(n / 4));
  const orders = Array.from({ length: nOrders }, () => recipe(r, pool, maxFill));
  const nCrates = n <= 2 ? 3 : Math.min(8, 4 + Math.floor(n / 4));
  // window: how far the deal departs from the perfect order → how much bench juggling is needed
  let w = n <= 2 ? 0 : Math.min(9, 3 + Math.floor(n * 0.35));
  if (n > 30) w = Math.max(3, w + SAW[n % 10] + Math.min(2, Math.floor((n - 30) / 60))); // sawtooth + slow long-term creep
  if (tag === 'difícil') w += 3;
  if (tag === 'muito difícil') w += 5;
  if (easy) w = 2;

  // 1) perfect consumption sequence with 3 active orders
  const seq = [];
  const need = orders.map((o) => o.slice());
  let active = [0, 1, 2].filter((i) => i < nOrders), nextO = active.length;
  while (active.length) {
    const oi = active[Math.floor(r() * active.length)];
    const k = need[oi].shift(); // layers must be stacked in recipe order
    seq.push(k);
    if (!need[oi].length) { active = active.filter((x) => x !== oi); if (nextO < nOrders) active.push(nextO++); }
  }
  // 2) local shuffle (bounded displacement)
  for (let i = 0; i < seq.length; i++) {
    const j = Math.min(seq.length - 1, i + Math.floor(r() * (w + 1)));
    [seq[i], seq[j]] = [seq[j], seq[i]];
  }
  // 3) deal in reverse: first-needed ends up on top
  const crates = Array.from({ length: nCrates }, () => []);
  for (let i = seq.length - 1; i >= 0; i--) {
    const minH = Math.min(...crates.map((c) => c.length));
    const cands = crates.map((c, ci) => ci).filter((ci) => crates[ci].length <= minH + 1);
    crates[cands[Math.floor(r() * cands.length)]].push(seq[i]);
  }
  return { n, tag, orders, crates, bench: BENCH, nIng: pool.length };
}

/** Where should ingredient k go? → index of first active order (by slot) that still needs it, else -1. */
export function routeTo(active, k) {
  for (let s = 0; s < active.length; s++) {
    const o = active[s];
    if (!o) continue;
    const idx = o.got.indexOf(false); // only the NEXT layer of the stack is accepted
    if (idx >= 0 && o.rec[idx] === k) return { slot: s, idx };
  }
  return null;
}

/** Bot used to validate levels (smart = digs toward needed items) and by the balance sim. */
export function playBot(L, smart, extraBench = 0) {
  const crates = L.crates.map((c) => c.slice());
  const queue = L.orders.map((rec) => ({ rec, got: rec.map(() => false) }));
  const active = queue.splice(0, ACTIVE_ORDERS);
  const bench = [];
  const cap = L.bench + extraBench;
  let maxBench = 0;
  const settle = () => {
    let moved = true;
    while (moved) {
      moved = false;
      active.forEach((o, s) => { if (o && o.got.every(Boolean)) { active[s] = queue.shift() || null; moved = true; } });
      for (let b = 0; b < bench.length; b++) {
        const t = routeTo(active, bench[b]);
        if (t) { active[t.slot].got[t.idx] = true; bench.splice(b, 1); moved = true; break; }
      }
    }
  };
  for (let step = 0; step < 600; step++) {
    if (!active.some(Boolean)) return { win: true, maxBench };
    const tops = crates.map((c, i) => (c.length ? i : -1)).filter((i) => i >= 0);
    if (!tops.length) return { win: false, maxBench };
    let pick = tops.find((i) => routeTo(active, crates[i][crates[i].length - 1]));
    if (pick === undefined && smart) {
      let best = 1e9;
      for (const i of tops) {
        const c = crates[i];
        for (let d = 1; d < c.length; d++) if (routeTo(active, c[c.length - 1 - d])) { if (d < best) { best = d; pick = i; } break; }
      }
    }
    if (pick === undefined) pick = tops[Math.floor(Math.random() * tops.length)];
    const k = crates[pick].pop();
    const t = routeTo(active, k);
    if (t) active[t.slot].got[t.idx] = true; else bench.push(k);
    settle();
    maxBench = Math.max(maxBench, bench.length);
    if (bench.length >= cap) return { win: false, maxBench };
  }
  return { win: false, maxBench };
}

// ------------------------------------------------------------------ TURNO INFINITO (endless, Block Blast-style)
/** One endless chunk: 6 orders + their ingredients in consumption order. Difficulty rises with the chunk index:
 *  more ingredient types, taller recipes and a wider shuffle window (≤ 6, so the bench can still absorb it). */
export function endlessChunk(idx, seed) {
  const n = Math.min(60, 6 + idx * 4); // "effective level" for ingredient pool and recipe size
  const r = rng(seed * 7717 + idx * 131 + 5);
  const pool = poolFor(n);
  const maxFill = Math.min(4, 1 + Math.floor(n / 4));
  const orders = Array.from({ length: 6 }, () => recipe(r, pool, maxFill));
  const w = Math.min(6, 2 + Math.floor(idx * 0.6));
  const seq = [], need = orders.map((o) => o.slice());
  let active = [0, 1, 2], nextO = 3;
  while (active.length) {
    const oi = active[Math.floor(r() * active.length)];
    seq.push(need[oi].shift());
    if (!need[oi].length) { active = active.filter((x) => x !== oi); if (nextO < orders.length) active.push(nextO++); }
  }
  for (let i = 0; i < seq.length; i++) { const j = Math.min(seq.length - 1, i + Math.floor(r() * (w + 1))); [seq[i], seq[j]] = [seq[j], seq[i]]; }
  return { orders, seq };
}
