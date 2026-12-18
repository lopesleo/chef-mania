// Bot sim for the assembly line: how long do runs last? node tools/sim-assembly.mjs
import { makeRecipe, params, nextIngredient, rng } from '../src/assembly.js';
const BELT = 820, BENCH = 5, DT = 0.05;
function run(seed, level, react) {
  const r = rng(seed);
  let t = 0, served = 0, spawnT = 0, actT = 0;
  const plates = [0, 1, 2].map(() => ({ rec: makeRecipe(r, level, 0), placed: 0 }));
  const belt = [], bench = [];
  const respawn = [];
  while (t < 900) {
    t += DT;
    const P = params(served, t);
    spawnT -= DT;
    if (spawnT <= 0) {
      spawnT = P.every;
      const supply = [...belt.map((b) => b.k), ...bench];
      belt.push({ k: nextIngredient(r, plates, supply, level, served), x: 0 });
    }
    for (const b of belt) b.x += P.speed * DT;
    while (belt.length && belt[0].x >= BELT) {
      const b = belt.shift();
      if (bench.length >= BENCH) return { t, served };
      bench.push(b.k);
    }
    for (const q of respawn) q.t -= DT;
    while (respawn.length && respawn[0].t <= 0) { const q = respawn.shift(); plates[q.i] = { rec: makeRecipe(r, level, served), placed: 0 }; }
    actT -= DT;
    if (actT > 0) continue;
    // greedy: bench first, then belt (oldest first)
    let done = false;
    for (const p of plates) {
      if (!p) continue;
      const need = p.rec[p.placed];
      let i = bench.indexOf(need);
      if (i >= 0) bench.splice(i, 1);
      else { i = belt.findIndex((b) => b.k === need); if (i < 0) continue; belt.splice(i, 1); }
      p.placed++; done = true; actT = react;
      if (p.placed === p.rec.length) { served++; const pi = plates.indexOf(p); plates[pi] = null; respawn.push({ i: pi, t: 0.8 }); }
      break;
    }
  }
  return { t, served };
}
for (const level of [1, 3, 5, 7]) for (const react of [0.5, 0.8, 1.1]) {
  const res = Array.from({ length: 60 }, (_, s) => run(s * 977 + 5, level, react));
  const avgT = res.reduce((a, b) => a + b.t, 0) / res.length, avgS = res.reduce((a, b) => a + b.served, 0) / res.length;
  console.log(`lvl ${level} react ${react}s → ${(avgT / 60).toFixed(1)} min, ${avgS.toFixed(1)} pratos, min ${Math.min(...res.map((x) => x.t)).toFixed(0)}s max ${Math.max(...res.map((x) => x.t)).toFixed(0)}s`);
}
