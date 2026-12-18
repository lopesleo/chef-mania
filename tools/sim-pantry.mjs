// Bot win-rate per level for the pantry puzzle: node tools/sim-pantry.mjs
import { makeLevel, playBot as play } from '../src/pantry.js';
const rows = [];
for (let n = 1; n <= 30; n++) {
  const L = makeLevel(n);
  const items = L.crates.flat().length;
  let ws = 0, wg = 0;
  for (let t = 0; t < 200; t++) { if (play(L, true).win) ws++; if (play(L, false).win) wg++; }
  rows.push(`L${n}${L.tag ? '*' : ' '} pedidos ${L.orders.length} itens ${items} caixas ${L.crates.length} tipos ${L.nIng} | esperto ${Math.round(ws / 2)}% casual ${Math.round(wg / 2)}%`);
}
console.log(rows.join('\n'));
