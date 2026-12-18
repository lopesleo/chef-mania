// Café rules (no rendering): save data, Beauty, Popularity, stoves, offline cash register.
import { S, save } from './state.js';
import { FURN, FLOORS, WALLS, CAFE_RECIPES, DEFAULT_CAFE } from './cafeCatalog.js';

// Room is size()×size() tiles (back walls at x = 0 and z = 0); it grows toward the open front sides when expanded.
export const BASE_SIZE = 8;
export const size = () => cafe().size || BASE_SIZE;
/** Hall expansions (Café Mania's main coin sink + a gem shortcut at the top end). */
export const EXPAND = [
  { to: 9, coins: 3000, lv: 3 }, { to: 10, coins: 8000, lv: 5 }, { to: 11, gems: 120, lv: 7 },
  { to: 12, coins: 30000, lv: 9 }, { to: 13, gems: 250, lv: 12 }, { to: 14, gems: 400, lv: 15 },
];
export const nextExpand = () => EXPAND.find((e) => e.to === size() + 1) || null;
/** Stove slots: 3 to start; each extra slot costs more (coins early, gems later). */
export const BASE_STOVES = 3;
export const stoveSlots = () => cafe().stoveSlots || BASE_STOVES;
export const stoveCount = () => cafe().items.filter((it) => FURN[it.id]?.type === 'stove').length + Object.entries(cafe().inv || {}).filter(([id, n]) => FURN[id]?.type === 'stove' && n > 0).reduce((a, [, n]) => a + n, 0);
export const STOVE_SLOT_PRICE = (n = stoveSlots()) => (n < 5 ? { coins: 2000 * (n - 2) } : { gems: 40 + (n - 5) * 30 });

export function cafe() {
  if (!S.cafe) { S.cafe = DEFAULT_CAFE(); save(); }
  return S.cafe;
}
export function beauty() {
  const c = cafe();
  return c.items.reduce((a, it) => a + (FURN[it.id]?.beauty || 0), 0) + (FLOORS[c.floor]?.beauty || 0) + (WALLS[c.wall]?.beauty || 0);
}
export const popularity = () => cafe().pop ?? 20;
export function servingsLeft() { return cafe().servings.reduce((a, s) => a + s.n, 0); }
export const cashCapHours = () => (S.offers?.cashCap?.bought ? 24 : 6);
/** Seconds between customers: Popularity + Beauty → busier café (original used a popularity→frequency table). */
export const spawnEvery = () => Math.max(2.5, 14 - popularity() / 9 - beauty() * 0.12);

export function stoveReadyAt(it) { const R = CAFE_RECIPES[it.cook.r]; return it.cook.start + R.min * 60000 * ((FURN[it.id].fn || {}).speed || 1); }
export function stoveState(it) {
  if (!it.cook) return 'empty';
  const R = CAFE_RECIPES[it.cook.r];
  const readyAt = stoveReadyAt(it);
  const spoilAt = readyAt + Math.max(10, R.min) * 60000;
  const now = Date.now();
  return now < readyAt ? 'cooking' : now < spoilAt ? 'ready' : 'spoiled';
}

export const itemAt = (tx, ty, except) => cafe().items.find((it) => it !== except && it.tx === tx && it.ty === ty);
export const inRoom = (tx, ty) => tx >= 0 && ty >= 0 && tx < size() && ty < size();
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Chair rot = index into DIRS of the direction the sitter faces. */
export function seats() {
  const out = [];
  for (const it of cafe().items) {
    if (FURN[it.id].type !== 'chair') continue;
    const t = facingTable(it); // the customer eats at the table the chair FACES (never one beside/behind it)
    if (t) out.push({ chair: it, table: t });
  }
  return out;
}
const isTable = (it) => it && FURN[it.id].type === 'table';
export function facingTable(ch) { const [dx, dy] = DIRS[(ch.rot || 0) % 4]; const t = itemAt(ch.tx + dx, ch.ty + dy); return isTable(t) ? t : null; }
const chairsFacing = (table) => cafe().items.filter((c) => FURN[c.id].type === 'chair' && facingTable(c) === table).length;
export const CHAIR_DIRS = DIRS;
/** Non-chair items: rot 0 faces +z (back against the right wall z=0), 1 faces +x (against the left wall x=0), 2 −z, 3 −x. */
export const OBJ_DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const WALL_TYPES = new Set(['stove', 'counter', 'fridge', 'jukebox']);
/** Auto-orient: chairs face an adjacent table; wall appliances turn their back to the wall they touch. */
export function autoRotate(it, prefer) {
  const t = FURN[it.id].type;
  if (t === 'chair') {
    // turn to the table just placed (prefer); else keep facing a table; else the adjacent table with the fewest chairs
    const opts = DIRS.map(([dx, dy], r) => ({ r, n: itemAt(it.tx + dx, it.ty + dy) })).filter((o) => isTable(o.n));
    if (!opts.length) return;
    const pick = opts.find((o) => o.n === prefer) || (facingTable(it) ? null : opts.sort((a, b) => chairsFacing(a.n) - chairsFacing(b.n))[0]);
    if (pick) it.rot = pick.r;
  } else if (WALL_TYPES.has(t)) {
    if (it.ty === 0) it.rot = 0; else if (it.tx === 0) it.rot = 1;
  }
}

/** Income while away: limited by servings, seats and the register cap. */
export function offlineIncome() {
  const c = cafe();
  const now = Date.now();
  const secs = Math.min(cashCapHours() * 3600, Math.max(0, (now - (c.lastTs || now)) / 1000));
  c.lastTs = now;
  if (secs < 30) return;
  let earned = 0;
  let canServe = Math.floor(Math.min(secs / spawnEvery(), (secs / 25) * Math.max(1, seats().length)) * 0.6);
  for (const sv of c.servings) {
    const n = Math.min(sv.n, canServe);
    if (!n) continue;
    sv.n -= n; canServe -= n;
    earned += n * Math.round(CAFE_RECIPES[sv.r].coins * (1 + beauty() / 60));
  }
  c.servings = c.servings.filter((s) => s.n > 0);
  for (const it of c.items) { const fn = FURN[it.id]?.fn; if (fn?.coinsPerHour) earned += Math.round(fn.coinsPerHour * secs / 3600); }
  c.cash = (c.cash || 0) + earned;
  save();
}
