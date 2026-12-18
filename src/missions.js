// Missões diárias (Royal Match "Daily Tasks", Candy Crush "Daily Quests", Township "Daily Tasks"):
// 3 small goals per day that pull the player through BOTH fronts (levels + café), each with a reward,
// plus a bonus chest for finishing all 3. Resets at local midnight. Progress is fed by game events.
import { S, save, grant, today } from './state.js';
import { rng } from './assembly.js';

const POOL = [
  { id: 'win', text: (n) => `Vença ${n} fases`, n: [2, 3, 4], reward: { coins: 120 } },
  { id: 'stars3', text: (n) => (n > 1 ? `Faça 3 estrelas em ${n} fases` : 'Faça 3 estrelas em uma fase'), n: [1, 2], reward: { boosters: { hint: 1 } } },
  { id: 'serve', text: (n) => `Sirva ${n} clientes no café`, n: [10, 20, 30], reward: { coins: 150 } },
  { id: 'cook', text: (n) => (n > 1 ? `Tire ${n} pratos do fogão` : 'Tire 1 prato do fogão'), n: [1, 2, 3], reward: { boosters: { slot: 1 } } },
  { id: 'booster', text: (n) => `Use ${n} reforço${n > 1 ? 's' : ''}`, n: [1, 2], reward: { coins: 100 } },
  { id: 'earn', text: (n) => `Ganhe ${n} moedas`, n: [300, 600], reward: { boosters: { magnet: 1 } } },
  { id: 'decor', text: () => 'Compre 1 item para o café', n: [1], reward: { coins: 150 } },
];
export const CHEST = { gems: 15, boosters: { magnet: 1, slot: 1 } };

export function missions() {
  if (!S.missions || S.missions.day !== today()) {
    // deterministic per day; always one level task + one café task + one other → both fronts every day
    const r = rng([...today()].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
    const pick = (ids) => { const opts = POOL.filter((m) => ids.includes(m.id)); return opts[Math.floor(r() * opts.length)]; };
    const chosen = [pick(['win', 'stars3']), pick(['serve', 'cook']), pick(['booster', 'earn', 'decor'])];
    S.missions = { day: today(), list: chosen.map((m) => ({ id: m.id, goal: m.n[Math.floor(r() * m.n.length)], got: 0, claimed: false })), chest: false };
    save();
  }
  return S.missions;
}
export const def = (id) => POOL.find((m) => m.id === id);
export const label = (m) => def(m.id).text(m.goal);
export const rewardOf = (m) => def(m.id).reward;

/** Count progress for mission type `id`. Returns true if a mission just got completed (for a toast). */
export function progress(id, n = 1) {
  const ms = missions(); let done = false;
  for (const m of ms.list) if (m.id === id && m.got < m.goal) { m.got = Math.min(m.goal, m.got + n); if (m.got >= m.goal) done = true; }
  save();
  return done;
}
export const claimableCount = () => { const ms = missions(); return ms.list.filter((m) => m.got >= m.goal && !m.claimed).length + (chestReady() ? 1 : 0); };
export const chestReady = () => { const ms = missions(); return !ms.chest && ms.list.every((m) => m.claimed); };
export function claim(i) { const m = missions().list[i]; if (!m || m.claimed || m.got < m.goal) return null; m.claimed = true; const r = rewardOf(m); grant(r); save(); return r; }
export function claimChest() { if (!chestReady()) return null; S.missions.chest = true; grant(CHEST); save(); return CHEST; }
