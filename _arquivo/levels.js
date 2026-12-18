// Infinite procedural level generator. Same level number → same level (seeded).
import { ING, SHAPES, rng, pickW, emptyGrid, N, fitsAnywhere } from './logic.js';

// Dishes and which ingredients they use (indices into ING).
export const DISHES = [
  { e: '🥗', name: 'Salada', ings: [0, 1, 2] },
  { e: '🍕', name: 'Pizza', ings: [3, 0, 1] },
  { e: '🥪', name: 'Sanduíche', ings: [3, 1, 2] },
  { e: '🍔', name: 'Hambúrguer', ings: [4, 3, 1, 2] },
  { e: '🌮', name: 'Taco', ings: [4, 2, 0] },
  { e: '🍣', name: 'Sushi', ings: [5, 2] },
  { e: '🐟', name: 'Peixe Frito', ings: [5, 3, 0] },
];
export const CUSTOMERS = ['👩', '👨', '👵', '👴', '👧', '👦', '🧑‍🍳', '👮', '🧔', '👱‍♀️', '🤠', '🧕'];

export function ingCountForLevel(n) { return n < 3 ? 3 : n < 6 ? 4 : n < 10 ? 5 : 6; }

/** Difficulty tag: every 5th level is hard, every 10th very hard (spikes drive fail offers). */
export function levelTag(n) {
  if (n >= 10 && n % 10 === 0) return 'muito-dificil';
  if (n >= 5 && n % 5 === 0) return 'dificil';
  return 'normal';
}

// Tunables (calibrated by tools/sim.mjs)
export const TUNE = { movesPerItem: 0.8, baseMoves: 6, tutorialMult: 1.45, hardMult: 0.85, veryHardMult: 0.76 };

export function makeLevel(n) {
  const r = rng(n * 7919 + 17);
  const nIng = ingCountForLevel(n);
  const dishes = DISHES.filter((d) => d.ings.every((i) => i < nIng));
  const nCustomers = Math.min(5, 2 + Math.floor(n / 5));
  const perOrder = Math.min(16, 5 + Math.floor(n * 0.35));

  const orders = [];
  for (let k = 0; k < nCustomers; k++) {
    const dish = dishes[Math.floor(r() * dishes.length)];
    const nTypes = n < 2 ? 1 : Math.min(dish.ings.length, 1 + Math.floor(r() * (n < 8 ? 2 : 3)));
    const types = [...dish.ings].sort(() => r() - 0.5).slice(0, nTypes);
    const need = {};
    let left = perOrder;
    types.forEach((t, i) => {
      const amt = i === types.length - 1 ? left : Math.max(2, Math.round(left / (types.length - i) + (r() - 0.5) * 2));
      need[t] = amt; left -= amt;
    });
    orders.push({ dish: dish.e, dishName: dish.name, who: CUSTOMERS[Math.floor(r() * CUSTOMERS.length)], need });
  }

  const totalItems = orders.reduce((a, o) => a + Object.values(o.need).reduce((x, y) => x + y, 0), 0);
  const tag = levelTag(n);
  let moves = TUNE.baseMoves + totalItems * TUNE.movesPerItem;
  if (n <= 3) moves *= TUNE.tutorialMult;
  if (tag === 'dificil') moves *= TUNE.hardMult;
  if (tag === 'muito-dificil') moves *= TUNE.veryHardMult;
  moves = Math.round(moves);

  // Obstacles: dirty plates pre-placed on the board from level 4.
  const grid = emptyGrid();
  const plates = n < 4 ? 0 : Math.min(8, 1 + Math.floor((n - 4) / 3));
  for (let i = 0; i < plates; i++) {
    const rr = Math.floor(r() * N), cc = Math.floor(r() * N);
    if (!grid[rr][cc]) grid[rr][cc] = { ing: -1, kind: 'plate' };
  }

  return { n, orders, moves, grid, nIng, tag, seed: n * 104729 };
}

/**
 * Generate a tray of 3 pieces. Biased toward ingredients still needed, and guarantees at
 * least one piece fits (Block Blast fairness rule — failure must feel like the player's fault).
 */
export function makeTray(r, grid, level, needLeft, extraSpecial = null) {
  const shapes = SHAPES.filter((s) => !s.minLevel || level.n >= s.minLevel);
  const needed = Object.entries(needLeft).filter(([, v]) => v > 0).map(([k, v]) => [+k, v]);
  const pickIng = () => (needed.length && r() < 0.68 ? pickW(r, needed) : Math.floor(r() * level.nIng));
  for (let attempt = 0; attempt < 30; attempt++) {
    const tray = [];
    for (let i = 0; i < 3; i++) {
      const s = pickW(r, shapes.map((x) => [x, x.w]));
      tray.push({ cells: s.cells, shape: s.id, ing: pickIng() });
    }
    if (extraSpecial) tray[0] = { cells: [[0, 0]], shape: '1', ing: pickIng(), special: extraSpecial };
    // first try: every piece fits (fair); fallback: at least one fits
    const fit = tray.filter((p) => fitsAnywhere(grid, p.cells)).length;
    if (fit === 3 || (attempt >= 20 && fit > 0) || attempt === 29) return tray;
  }
}
