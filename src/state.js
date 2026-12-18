// Persistent player profile (localStorage). In production, mirror to a backend for
// purchase validation / cross-device, but keep this shape.
import { ECON } from './economy.js';
import { DEFAULT_CAFE } from './cafeCatalog.js';

const KEY = 'chef_mania_save_v2';

const defaults = () => ({
  coins: 150,
  gems: 40, // exactly one continue: teaches the loop, then scarcity kicks in
  lives: ECON.MAX_LIVES,
  livesTs: Date.now(),
  infiniteLivesUntil: 0,
  boosters: { magnet: 2, slot: 2, hint: 3 },
  stage: 1, // next level to play
  stars: {}, // level → best stars
  starBank: 0, // spendable stars (decor)
  decor: { counter: true, table1: true, chair1: true },
  stoves: [null, null], // { r: recipeIdx, start: ts }
  tutorialDone: false,
  best: 0,
  recent: [],
  lastRewardedAt: 0,
  runs: 0,
  totalBoxes: 0,
  xp: 0,
  level: 1,
  noAds: false,
  purchases: [], // {id, usd, ts}
  spentUsd: 0,
  piggy: 0,
  offers: {}, // id -> { shownAt, expiresAt, bought }
  ladderStep: 0,
  runsSinceOffer: 0,
  interstitialsSeen: 0,
  lastInterstitialAt: 0,
  daily: { lastDay: '', streak: 0 },
  adLives: { day: '', n: 0 },
  popups: { day: '', n: 0 },
  installTs: Date.now(),
  sessions: 0,
  winStreak: 0, // Sequência do Chef (0..3)
  pass: null, // season pass progress (see pass.js)
});

export const today = () => new Date().toISOString().slice(0, 10);

// Save schema version + ordered migrations (index i upgrades v=i → v=i+1). Never remove entries.
export const SAVE_VERSION = 1;
const MIGRATIONS = [
  (d) => d, // 0 → 1: first versioned save (pre-release saves are already compatible)
];
function parse(raw) {
  const d = JSON.parse(raw);
  if (!d || typeof d !== 'object') throw new Error('bad save');
  for (let v = d.v || 0; v < SAVE_VERSION; v++) MIGRATIONS[v](d);
  d.v = SAVE_VERSION;
  return { ...defaults(), ...d };
}
function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return defaults();
  try { return parse(raw); } catch (e) {
    // Never silently wipe progress (a payer losing purchases = refund + 1-star review):
    // keep the broken copy aside and fall back to the last good backup.
    try { localStorage.setItem(KEY + '_corrupt', raw); } catch {}
    try { const bak = localStorage.getItem(KEY + '_bak'); if (bak) return parse(bak); } catch {}
    return defaults();
  }
}

export const S = load();

let lastBak = 0;
export function save() {
  S.v = SAVE_VERSION;
  const json = JSON.stringify(S);
  try {
    localStorage.setItem(KEY, json);
    if (Date.now() - lastBak > 60000) { localStorage.setItem(KEY + '_bak', json); lastBak = Date.now(); } // rolling backup
  } catch (e) { console.warn('save failed', e); }
}

export function resetSave() {
  localStorage.removeItem(KEY);
  location.reload();
}

export const isPayer = () => S.spentUsd > 0;
export const hasInfiniteLives = () => Date.now() < S.infiniteLivesUntil;

/** Regenerate lives based on wall-clock time. Returns ms until next life (0 if full). */
export function tickLives() {
  if (S.lives >= ECON.MAX_LIVES) { S.livesTs = Date.now(); return 0; }
  const elapsed = Date.now() - S.livesTs;
  const gained = Math.floor(elapsed / ECON.LIFE_REGEN_MS);
  if (gained > 0) {
    S.lives = Math.min(ECON.MAX_LIVES, S.lives + gained);
    S.livesTs += gained * ECON.LIFE_REGEN_MS;
    if (S.lives >= ECON.MAX_LIVES) S.livesTs = Date.now();
    save();
  }
  return S.lives >= ECON.MAX_LIVES ? 0 : ECON.LIFE_REGEN_MS - (Date.now() - S.livesTs);
}

export function addXp(n) {
  S.xp += n;
  let leveled = 0;
  while (S.xp >= xpForLevel(S.level)) {
    S.xp -= xpForLevel(S.level);
    S.level++;
    leveled++;
  }
  return leveled;
}
export const xpForLevel = (lvl) => 20 + lvl * 10;

/** Apply a grant object: {coins, gems, boosters:{}, infLivesMin, noAds, lives} */
export function grant(g) {
  if (g.coins) S.coins += g.coins;
  if (g.gems) S.gems += g.gems;
  if (g.lives) S.lives = Math.min(ECON.MAX_LIVES + 5, S.lives + g.lives);
  if (g.boosters) for (const k in g.boosters) S.boosters[k] = (S.boosters[k] || 0) + g.boosters[k];
  if (g.infLivesMin) S.infiniteLivesUntil = Math.max(Date.now(), S.infiniteLivesUntil) + g.infLivesMin * 60000;
  if (g.noAds) S.noAds = true;
  if (g.pass && S.pass) S.pass.premium = true;
  if (g.cafe) {
    const c = (S.cafe ||= DEFAULT_CAFE());
    for (const k in g.cafe.inv || {}) c.inv[k] = (c.inv[k] || 0) + g.cafe.inv[k];
    if (g.cafe.floor && !c.floors.includes(g.cafe.floor)) c.floors.push(g.cafe.floor);
    if (g.cafe.wall && !c.walls.includes(g.cafe.wall)) c.walls.push(g.cafe.wall);
  }
  save();
}

export function fmtTime(ms) {
  ms = Math.max(0, ms);
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${p(h)}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`;
}

// Android may kill the app while it's in the background: persist the moment it's hidden.
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
