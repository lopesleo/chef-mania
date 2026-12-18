// Greedy bot plays N attempts per level → win rate per level. Used to calibrate TUNE in levels.js.
import { makeLevel, makeTray, TUNE } from '../src/levels.js';
import { canPlace, placeAndResolve, rng, N, linesAfter, fitsAnywhere } from '../src/logic.js';

function clone(g) { return g.map((r) => r.map((c) => (c ? { ...c } : null))); }

function play(levelN, trial) {
  const L = makeLevel(levelN);
  const g = clone(L.grid);
  const r = rng(L.seed + trial * 31);
  const orders = L.orders.map((o) => ({ ...o, left: { ...o.need } }));
  let moves = L.moves;
  const needLeft = () => {
    const nl = {}; orders.slice(0, 3).forEach((o) => { for (const k in o.left) nl[k] = (nl[k] || 0) + o.left[k]; }); return nl;
  };
  let tray = makeTray(r, g, L, needLeft());
  let special = null;
  while (moves > 0) {
    const nl = needLeft();
    let best = null;
    tray.forEach((p, pi) => {
      if (!p) return;
      for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) {
        if (!canPlace(g, p.cells, rr, cc)) continue;
        const { rows, cols } = linesAfter(g, p.cells, rr, cc);
        let score = (rows.length + cols.length) * 20 + (nl[p.ing] ? 3 : 0);
        // prefer edges/compactness
        score += p.cells.reduce((a, [dr, dc]) => { const R = rr + dr, C = cc + dc; return a + (R === 0 || R === N - 1 ? 0.5 : 0) + (C === 0 || C === N - 1 ? 0.5 : 0); }, 0);
        score += Math.random() * 2;
        if (!best || score > best.score) best = { score, pi, rr, cc };
      }
    });
    if (!best) return { win: false, why: 'lock' };
    const p = tray[best.pi]; tray[best.pi] = null;
    const res = placeAndResolve(g, p, best.rr, best.cc);
    moves--;
    for (const { cell } of res.cleared) {
      if (cell.ing < 0) continue;
      const o = orders.slice(0, 3).find((o) => (o.left[cell.ing] || 0) > 0);
      if (o) o.left[cell.ing]--;
    }
    for (let i = orders.length - 1; i >= 0; i--) if (i < 3 && Object.values(orders[i].left).every((v) => v <= 0)) orders.splice(i, 1);
    if (!orders.length) return { win: true, movesLeft: moves };
    if (res.lines >= 3) special = 'bomb'; else if (res.lines === 2) special = 'fire';
    if (tray.every((x) => !x)) { tray = makeTray(r, g, L, needLeft(), special); special = null; }
    else if (!tray.some((x) => x && fitsAnywhere(g, x.cells))) return { win: false, why: 'lock' };
  }
  return { win: false, why: 'moves' };
}

const T = 60;
const out = [];
for (const n of [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 19, 20, 25, 33, 41, 57]) {
  let w = 0, lock = 0, ml = 0;
  for (let t = 0; t < T; t++) { const x = play(n, t); if (x.win) { w++; ml += x.movesLeft; } else if (x.why === 'lock') lock++; }
  const L = makeLevel(n);
  out.push(`L${String(n).padStart(2)} ${L.tag.padEnd(13)} moves=${String(L.moves).padStart(3)} win=${Math.round(w / T * 100)}% lock=${Math.round(lock / T * 100)}% avgLeft=${w ? (ml / w).toFixed(1) : '-'}`);
}
console.log(out.join('\n'));
