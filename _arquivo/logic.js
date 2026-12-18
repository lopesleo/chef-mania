// Pure board logic (no Phaser) — shared by the game scene and the balancing simulator.
export const N = 8;

// Ingredients: emoji + block color. Order of unlock matters (see levels.js).
export const ING = [
  { e: '🍅', c: 0xff4d5e, name: 'Tomate' },
  { e: '🧀', c: 0xffc93c, name: 'Queijo' },
  { e: '🥬', c: 0x4fd16b, name: 'Alface' },
  { e: '🍞', c: 0xf08c3a, name: 'Pão' },
  { e: '🥩', c: 0xb5485a, name: 'Carne' },
  { e: '🐟', c: 0x3fa9f5, name: 'Peixe' },
];

// Polyomino shapes as [row, col] offsets. weight = how common; minLevel = unlock.
export const SHAPES = [
  { id: '1', cells: [[0, 0]], w: 3 },
  { id: '2h', cells: [[0, 0], [0, 1]], w: 6 },
  { id: '2v', cells: [[0, 0], [1, 0]], w: 6 },
  { id: '3h', cells: [[0, 0], [0, 1], [0, 2]], w: 6 },
  { id: '3v', cells: [[0, 0], [1, 0], [2, 0]], w: 6 },
  { id: 'sq2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], w: 6 },
  { id: 'L3a', cells: [[0, 0], [1, 0], [1, 1]], w: 4 },
  { id: 'L3b', cells: [[0, 1], [1, 0], [1, 1]], w: 4 },
  { id: 'L3c', cells: [[0, 0], [0, 1], [1, 0]], w: 4 },
  { id: 'L3d', cells: [[0, 0], [0, 1], [1, 1]], w: 4 },
  { id: '4h', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], w: 4 },
  { id: '4v', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], w: 4 },
  { id: 'T', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], w: 3, minLevel: 4 },
  { id: 'L4', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], w: 3, minLevel: 4 },
  { id: 'J4', cells: [[0, 1], [1, 1], [2, 1], [2, 0]], w: 3, minLevel: 4 },
  { id: 'S', cells: [[0, 1], [0, 2], [1, 0], [1, 1]], w: 2, minLevel: 8 },
  { id: 'Z', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], w: 2, minLevel: 8 },
  { id: '5h', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], w: 2, minLevel: 6 },
  { id: '5v', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], w: 2, minLevel: 6 },
  { id: 'L5', cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], w: 2, minLevel: 10 },
  { id: 'sq3', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], w: 1, minLevel: 12 },
];

export const shapeSize = (cells) => ({
  rows: Math.max(...cells.map((c) => c[0])) + 1,
  cols: Math.max(...cells.map((c) => c[1])) + 1,
});

export const emptyGrid = () => Array.from({ length: N }, () => Array(N).fill(null));

/** Seeded RNG so a level is identical on every retry (fair, learnable). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pickW = (r, entries) => { // [[value, weight]]
  const tot = entries.reduce((a, e) => a + e[1], 0);
  let x = r() * tot;
  for (const [v, w] of entries) if ((x -= w) <= 0) return v;
  return entries[entries.length - 1][0];
};

export function canPlace(g, cells, r0, c0) {
  for (const [dr, dc] of cells) {
    const r = r0 + dr, c = c0 + dc;
    if (r < 0 || c < 0 || r >= N || c >= N || g[r][c]) return false;
  }
  return true;
}

export function fitsAnywhere(g, cells) {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (canPlace(g, cells, r, c)) return true;
  return false;
}

/** Rows/cols that would be full after placing (without mutating). */
export function linesAfter(g, cells, r0, c0) {
  const filled = new Set(cells.map(([dr, dc]) => (r0 + dr) * N + (c0 + dc)));
  const has = (r, c) => g[r][c] || filled.has(r * N + c);
  const rows = [], cols = [];
  for (let r = 0; r < N; r++) { let ok = true; for (let c = 0; c < N; c++) if (!has(r, c)) { ok = false; break; } if (ok) rows.push(r); }
  for (let c = 0; c < N; c++) { let ok = true; for (let r = 0; r < N; r++) if (!has(r, c)) { ok = false; break; } if (ok) cols.push(c); }
  return { rows, cols };
}

/**
 * Place a piece and resolve clears. Returns { placed:[r,c], cleared:[{r,c,cell}], lines }.
 * piece: { cells, ing, special?: 'fire'|'bomb' }
 */
export function placeAndResolve(g, piece, r0, c0) {
  const placed = [];
  for (const [dr, dc] of piece.cells) {
    const r = r0 + dr, c = c0 + dc;
    g[r][c] = { ing: piece.ing, kind: piece.special ? 'special' : 'ing' };
    placed.push([r, c]);
  }
  const kill = new Set();
  const { rows, cols } = linesAfter(g, [], 0, 0);
  rows.forEach((r) => { for (let c = 0; c < N; c++) kill.add(r * N + c); });
  cols.forEach((c) => { for (let r = 0; r < N; r++) kill.add(r * N + c); });

  if (piece.special === 'fire') { // clears its row + column
    const [r, c] = placed[0];
    for (let i = 0; i < N; i++) { kill.add(r * N + i); kill.add(i * N + c); }
  } else if (piece.special === 'bomb') { // clears 3x3 (radius 1) → actually 5x5 feels better
    const [r, c] = placed[0];
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < N && cc < N) kill.add(rr * N + cc);
    }
  }

  const cleared = [];
  for (const k of kill) {
    const r = Math.floor(k / N), c = k % N;
    if (g[r][c]) { cleared.push({ r, c, cell: g[r][c] }); g[r][c] = null; }
  }
  return { placed, cleared, lines: rows.length + cols.length };
}

/** Count of filled cells. */
export const fillCount = (g) => g.reduce((a, row) => a + row.filter(Boolean).length, 0);
