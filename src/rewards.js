// Two retention hooks borrowed from the top of the genre:
//  • Caminho do Chef (Candy Crush map / Royal Match area chests): the next 10 levels are always visible as a road
//    with a chest at the end. A visible, near goal ("Baú em 2 fases") is the goal-gradient effect.
//  • Roleta diária (Candy Crush "Daily Booster Wheel"): a free spin a day + one more for a rewarded ad. An
//    unpredictable reward is the strongest reason to open the app tomorrow.
// Pure logic (no DOM): the UI lives in ui.js.
import { S, save, grant, today } from './state.js';

export const ROAD = 10; // levels per road segment (one chest each)

/** The road segment containing level n: [first..last], last = chest level. */
export function segment(n) {
  const first = Math.floor((Math.max(1, n) - 1) / ROAD) * ROAD + 1;
  return { first, last: first + ROAD - 1, index: Math.floor((first - 1) / ROAD) }; // index 0 = levels 1-10
}
export const levelsToChest = (stage) => segment(stage).last - stage + 1;

/** Chest for finishing road segment `index`: a fixed core that grows each segment + one random surprise. */
export function rollChest(index, rnd = Math.random) {
  const k = Math.min(index, 20);
  const g = { coins: 150 + k * 40, boosters: {} };
  const surprises = [
    [30, () => { g.coins += 200 + k * 30; }],
    [25, () => { g.boosters.magnet = (g.boosters.magnet || 0) + 1; }],
    [25, () => { g.boosters.hint = (g.boosters.hint || 0) + 1; }],
    [20, () => { g.boosters.slot = (g.boosters.slot || 0) + 1; }],
    [15, () => { g.gems = (g.gems || 0) + 10 + Math.floor(k / 2) * 5; }],
    [5, () => { g.infLivesMin = 30; }], // rare
  ];
  const picks = index >= 2 ? 2 : 1; // later chests feel bigger
  for (let p = 0; p < picks; p++) {
    let r = rnd() * surprises.reduce((a, s) => a + s[0], 0);
    for (const [w, f] of surprises) { if ((r -= w) <= 0) { f(); break; } }
  }
  if (!Object.keys(g.boosters).length) delete g.boosters;
  return g;
}

/** Call after winning level n. Returns the chest grant if n closed a road segment for the first time. */
export function roadWin(n) {
  const sg = segment(n);
  if (n !== sg.last || n <= (S.roadClaimed || 0)) return null;
  S.roadClaimed = n;
  const g = rollChest(sg.index);
  grant(g); save();
  return g;
}

// ------------------------------------------------------------------ daily wheel
// weights sum to 100; the rarest slice is the one players remember.
export const WHEEL = [
  { w: 22, g: { coins: 60 } },
  { w: 14, g: { boosters: { hint: 1 } } },
  { w: 16, g: { coins: 120 } },
  { w: 12, g: { boosters: { magnet: 1 } } },
  { w: 10, g: { gems: 5 } },
  { w: 12, g: { boosters: { slot: 1 } } },
  { w: 10, g: { coins: 250 } },
  { w: 4, g: { gems: 30 } },
];
function wheelState() {
  if (!S.wheel || S.wheel.day !== today()) S.wheel = { day: today(), free: true, ad: true };
  return S.wheel;
}
export const freeSpin = () => wheelState().free;
export const adSpin = () => !wheelState().free && wheelState().ad;
/** Spend a spin (kind 'free' | 'ad'), credit the prize IMMEDIATELY (closing the app mid-animation can't lose it)
 *  and return the winning slice index for the UI to animate to. -1 = no spin of that kind left today. */
export function spin(kind, rnd = Math.random) {
  const st = wheelState();
  if (!st[kind]) return -1;
  st[kind] = false;
  let r = rnd() * WHEEL.reduce((a, s) => a + s.w, 0), i = 0;
  for (; i < WHEEL.length - 1; i++) if ((r -= WHEEL[i].w) <= 0) break;
  grant(WHEEL[i].g); save();
  return i;
}
