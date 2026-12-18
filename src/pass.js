// "Passe do Chef" — season pass (Royal Match's Royal Pass / Candy Crush's Golden Pass / Clash Royale Pass Royale).
// 28-day season. Every level win gives crowns (more on hard levels); every 3 crowns = 1 tier.
// Free track: small rewards for everyone (engagement). Golden track: one purchase unlocks big rewards for every
// tier already reached AND future ones — buying late still pays out everything at once (strong "claim all" moment).
import { S, save, grant } from './state.js';
import { ECON } from './economy.js';

const DAY = 86400000;
export const seasonId = () => Math.floor(Date.now() / (ECON.PASS_DAYS * DAY));
export const seasonEndsAt = () => (seasonId() + 1) * ECON.PASS_DAYS * DAY;

export function pass() {
  if (!S.pass || S.pass.season !== seasonId()) S.pass = { season: seasonId(), pts: 0, free: [], gold: [], premium: false };
  return S.pass;
}
export const tier = () => Math.min(ECON.PASS_TIERS, Math.floor(pass().pts / ECON.PASS_PTS_PER_TIER));
export const tierProgress = () => (pass().pts % ECON.PASS_PTS_PER_TIER) / ECON.PASS_PTS_PER_TIER;

/** Rewards of tier i (1-based). Café exclusives sit on the golden milestones (Royal Pass "exclusive decoration"). */
export function reward(i, gold) {
  if (!gold) {
    if (i % 10 === 0) return { gems: 30, boosters: { magnet: 1, slot: 1, hint: 1 } };
    if (i % 5 === 0) return { gems: 10 };
    if (i % 3 === 0) return { boosters: { [['hint', 'magnet', 'slot'][(i / 3) % 3]]: 1 } };
    return { coins: 60 + i * 10 };
  }
  if (i === 10) return { cafe: { inv: { jukebox: 1 } }, gems: 40 };
  if (i === 20) return { cafe: { inv: { fountain: 1 } }, gems: 60 };
  if (i === ECON.PASS_TIERS) return { cafe: { inv: { chair_royal: 2, table_gold: 1 } }, gems: 150, infLivesMin: 120 };
  if (i % 5 === 0) return { infLivesMin: 30, boosters: { magnet: 2, slot: 2 } };
  if (i % 2 === 0) return { gems: 15, boosters: { hint: 1 } };
  return { coins: 250 + i * 25, boosters: { slot: 1 } };
}

export function addCrowns(n) { const p = pass(); p.pts = Math.min(p.pts + n, ECON.PASS_TIERS * ECON.PASS_PTS_PER_TIER); save(); }

export const claimable = () => {
  const p = pass(), t = tier(); let n = 0;
  for (let i = 1; i <= t; i++) { if (!p.free.includes(i)) n++; if (p.premium && !p.gold.includes(i)) n++; }
  return n;
};
export function claim(i, gold) {
  const p = pass(), list = gold ? p.gold : p.free;
  if (i > tier() || list.includes(i) || (gold && !p.premium)) return null;
  const r = reward(i, gold); list.push(i); grant(r); save(); return r;
}
/** Everything claimable right now (used right after buying the golden pass). */
export function claimAll() { const out = []; for (let i = 1; i <= tier(); i++) for (const g of [false, true]) { const r = claim(i, g); if (r) out.push(r); } return out; }
