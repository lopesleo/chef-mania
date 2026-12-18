// "Despensa" — pantry sort puzzle. Tap the top ingredient of a crate: it flies to the order whose NEXT layer it is,
// otherwise to the bench. Bench items jump into orders when they become the next layer. Bench full = fail.
// Game logic is resolved instantly; visuals animate behind it (so fast tapping never desyncs).
import * as Phaser from 'phaser';
import { bus } from './bus.js';
import { sfx } from './sfx.js';
import { ING, rng, makeLevel, routeTo, ACTIVE_ORDERS, BENCH, playBot, endlessChunk } from './pantry.js';
import { dishName, dishValue } from './assembly.js';

export const W = 720, H = 1280;
let CARD_X = [125, 360, 595];
const CARD_TOP = 158, CARD_H = 350, PLATE_Y = 478;
const LS = 0.84, SY = 1; // layer scale in order cards
const BENCH_Y = 578;
const ITEM_S = 0.64, PEEK = 40, BASE = 84; // item center = boardY - BASE - i*PEEK

export class PantryScene extends Phaser.Scene {
  constructor() { super('Pantry'); }

  preload() {
    const s = (k, w, h = w) => this.load.svg(k, `sprites/${k}.svg`, { width: w, height: h });
    for (let i = 0; i < 11; i++) { this.load.image('L' + i, `sprites/L${i}.png`); this.load.image('I' + i, `sprites/I${i}.png`); } // rendered from the café's 3D models
    s('board', 180, 60); s('ticket', 204, 118); s('plate_side', 200, 44); s('steel_slot', 112); this.load.svg('bg', 'sprites/bg_kitchen.svg', { width: 720, height: 1280 }); s('coin', 64); s('star', 64); s('hand', 96, 112);
    for (let k = 0; k < 12; k++) for (const m of ['happy', 'ok']) s(`cust${k}_${m}`, 128);
  }

  create() {
    this.drawBackdrop();
    this.state = 'idle';
    this.input.on('pointerdown', (p) => this.onTap(p));
    if (import.meta.env.DEV || import.meta.env.VITE_DEBUG) window.__scene = this;
    bus.emit('ready', this);
  }

  drawBackdrop() {
    this.add.image(W / 2, H / 2, 'bg');
    const T = { fontFamily: 'Arial Black, Arial', fontStyle: '900', color: '#fff', stroke: '#3b1f2b', strokeThickness: 7 };
    this.T = T;
    this.title = this.add.text(W / 2, 113, '', { ...T, fontSize: '26px', strokeThickness: 6 }).setOrigin(0.5); // sits on the heat-lamp hood
    this.banner = this.add.text(W / 2, 420, '', { ...T, fontSize: '54px', color: '#ffd54a', strokeThickness: 10 }).setOrigin(0.5).setDepth(90).setAlpha(0);
    this.benchSlots = [];
    this.shelfG = this.add.graphics();
  }

  // ------------------------------------------------------------------ level lifecycle
  startLevel(n, endless = false) {
    this.clearAll();
    this.endless = endless;
    // Turno Infinito: no fixed level; orders + crate contents are streamed in chunks (see topUp)
    const L = endless ? { n: 0, tag: '', orders: [], crates: Array.from({ length: 6 }, () => []), bench: BENCH } : makeLevel(n);
    this.L = L;
    this.r = rng(n * 31 + 7);
    this.crates = L.crates.map((c) => c.slice());
    this.queue = L.orders.map((rec, i) => ({ id: i, rec, got: rec.map(() => false), arrived: rec.map(() => false), k: Math.floor(this.r() * 12) }));
    this.nextId = this.queue.length;
    if (endless) { this.chunk = 0; this.seed = Date.now() % 100000; this.recordShown = false; this.topUp(); this.topUp(); }
    this.total = endless ? Infinity : this.queue.length;
    CARD_X = this.total >= 3 ? [125, 360, 595] : this.total === 2 ? [240, 480] : [360];
    this.active = [];
    for (let s = 0; s < ACTIVE_ORDERS; s++) this.active[s] = this.queue.shift() || null;
    this.cap = L.bench;
    this.bench = []; // logical: ingredient ids
    this.benchV = []; // visual sprites aligned by index
    this.maxBench = 0; this.served = 0; this.coins = 0; this.continues = 0; this.streak = 0;
    if (endless) this.endlessTitle();
    else this.title.setText(`FASE ${n}${L.tag ? ' · ' + L.tag.toUpperCase() : ''}`).setColor(L.tag ? '#ff8a8a' : '#ffffff');
    this.layoutCrates();
    this.drawBench();
    this.cards = [null, null, null];
    for (let s = 0; s < ACTIVE_ORDERS; s++) this.time.delayedCall(150 + s * 160, () => this.buildCard(s));
    this.crates.forEach((_, ci) => this.drawCrate(ci));
    this.state = 'play';
    if (L.tag) this.time.delayedCall(300, () => this.flashPraise(L.tag === 'difícil' ? 'FASE DIFÍCIL!' : 'MUITO DIFÍCIL!', '#ff8a8a'));
    if (n === 1) this.time.delayedCall(900, () => this.showHand());
  }

  /** Endless: append the next chunk — new customers to the queue, their ingredients dealt UNDER the current piles
   *  (what is on top now is still needed first, so every chunk stays solvable on its own). */
  topUp() {
    const ch = endlessChunk(this.chunk++, this.seed);
    ch.orders.forEach((rec) => this.queue.push({ id: this.nextId++, rec, got: rec.map(() => false), arrived: rec.map(() => false), k: Math.floor(this.r() * 12) }));
    for (const k of ch.seq) {
      const minH = Math.min(...this.crates.map((c) => c.length));
      const cands = this.crates.map((c, ci) => ci).filter((ci) => this.crates[ci].length === minH);
      this.crates[cands[Math.floor(this.r() * cands.length)]].unshift(k);
    }
  }
  endlessTitle() {
    const best = this.best || 0;
    this.title.setText(`TURNO INFINITO · ${this.served || 0}${best ? `  (recorde ${best})` : ''}`).setColor(this.served > best && best ? '#ffe27a' : '#ffffff');
  }

  clearAll() {
    this.tweens.killAll();
    this.time.removeAllEvents();
    (this.crateV || []).forEach((v) => v.forEach((o) => o.destroy()));
    (this.cards || []).forEach((c) => c && c.parts.forEach((o) => o.destroy()));
    (this.benchV || []).forEach((o) => o?.destroy());
    this.flying?.forEach((o) => o.destroy());
    this.flying = new Set();
    this.crateV = []; this.cards = []; this.benchV = [];
    this.hideHand();
    this.banner.setAlpha(0);
  }

  // ------------------------------------------------------------------ layout
  layoutCrates() {
    const n = this.crates.length;
    const rows = n > 4 ? 2 : 1;
    const perRow = Math.ceil(n / rows);
    this.cratePos = [];
    for (let i = 0; i < n; i++) {
      const row = rows === 2 ? Math.floor(i / perRow) : 0;
      const col = i - row * perRow;
      const cnt = row === 0 ? perRow : n - perRow;
      const gap = Math.min(176, 680 / cnt);
      const x = W / 2 + (col - (cnt - 1) / 2) * gap;
      const y = rows === 2 ? (row === 0 ? 900 : 1150) : 1060; // box bottom
      this.cratePos.push({ x, y });
    }
    this.shelfG.clear();
    const ys = [...new Set(this.cratePos.map((p) => p.y))];
    ys.forEach((y) => {
      this.shelfG.fillStyle(0x000000, 0.25).fillRect(0, y + 12, W, 14);
      this.shelfG.fillStyle(0x3b1f2b).fillRect(0, y - 6, W, 20);
      this.shelfG.fillStyle(0xd9a066).fillRect(0, y - 6, W, 9);
      this.shelfG.fillStyle(0xb07440).fillRect(0, y + 3, W, 7);
    });
  }

  benchX(j) { return W / 2 + (j - (this.cap - 1) / 2) * Math.min(122, 690 / this.cap); }

  drawBench() {
    this.benchSlots.forEach((o) => o.destroy());
    const sc = Math.min(1, (690 / this.cap - 10) / 112);
    this.benchSlots = Array.from({ length: this.cap }, (_, j) => this.add.image(this.benchX(j), BENCH_Y, 'steel_slot').setScale(sc).setDepth(2));
  }

  itemY(ci, i) { return this.cratePos[ci].y - BASE - i * PEEK; }

  drawCrate(ci) {
    (this.crateV[ci] || []).forEach((o) => { this.tweens.killTweensOf(o); o.destroy(); });
    const v = [];
    const { x, y } = this.cratePos[ci];
    const pile = this.crates[ci];
    const shown = pile.slice(-5);
    const depth = 10 + ci;
    v.push(this.add.image(x, y - 26, 'board').setDepth(depth));
    shown.forEach((k, i) => {
      const top = i === shown.length - 1;
      const iy = this.itemY(ci, i);
      v.push(this.add.ellipse(x, iy + 34, 70, 14, 0x000000, 0.22).setDepth(depth + 0.1 + i * 0.01));
      const img = this.add.image(x, iy, 'I' + k).setScale(top ? ITEM_S + 0.08 : ITEM_S).setDepth(depth + 0.2 + i * 0.01);
      if (!top) img.setTint(shown.length - 1 - i === 1 ? 0xd0c8d6 : 0x9a92a6);
      // the pickable item "breathes" (small idle bob, staggered per crate) instead of sitting on a glowing disc
      else this.tweens.add({ targets: img, y: iy - 5, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: ci * 130 });
      v.push(img);
    });
    if (pile.length > 1) v.push(this.add.text(x, y - 20, `${pile.length}`, { ...this.T, fontSize: '22px', strokeThickness: 5 }).setOrigin(0.5).setDepth(depth + 0.5));
    if (pile.length > 5) v.push(this.add.text(x + 48, this.itemY(ci, 4) - 30, `+${pile.length - 5}`, { ...this.T, fontSize: '20px', strokeThickness: 5, color: '#ffe27a' }).setOrigin(0.5).setDepth(depth + 0.5));
    this.crateV[ci] = v;
  }

  topPos(ci) {
    const n = Math.min(5, this.crates[ci].length + 1); // position the item had before being popped
    return { x: this.cratePos[ci].x, y: this.itemY(ci, n - 1) };
  }

  // ------------------------------------------------------------------ order cards
  layerY(o, idx) { let y = 0; for (let i = 0; i < idx; i++) y -= ING[o.rec[i]].t * SY * LS; return y; }

  buildCard(s) {
    const old = this.cards[s];
    old?.parts.forEach((p) => p.destroy());
    const o = this.active[s];
    if (!o) { this.cards[s] = null; return; }
    const x = CARD_X[s];
    const parts = [];
    const ticket = this.add.image(x, CARD_TOP + 52, 'ticket');
    const plate = this.add.image(x, PLATE_Y + 10, 'plate_side');
    const face = this.add.image(x - 54, CARD_TOP + 56, `cust${o.k}_happy`).setDisplaySize(84, 84);
    const name = this.add.text(x + 40, CARD_TOP + 60, dishName(o.rec).replace(' ', '\n'), { fontFamily: 'Arial Black, Arial', fontStyle: '900', fontSize: '19px', color: '#3b1f2b', align: 'center', lineSpacing: -4 }).setOrigin(0.5);
    if (name.width > 104) name.setScale(104 / name.width); // keep long names inside the ticket
    parts.push(ticket, plate, face, name);
    const stack = this.add.container(x, PLATE_Y);
    const ghosts = o.rec.map((k, i) => this.add.image(0, this.layerY(o, i), 'L' + k).setOrigin(0.5, 0.8).setScale(LS, SY * LS)); // styled by markNext (silhouette / next-ingredient preview)
    stack.add(ghosts);
    const layers = [];
    o.rec.forEach((k, i) => { if (o.arrived[i]) layers[i] = this.addLayer(stack, o, i, false); });
    parts.push(stack);
    const card = { o, s, parts, stack, ghosts, layers, face };
    this.cards[s] = card;
    parts.forEach((p) => p.setAlpha(0));
    this.tweens.add({ targets: parts, alpha: 1, duration: 220 });
    stack.setScale(0.6); this.tweens.add({ targets: stack, scale: 1, duration: 300, ease: 'Back.Out' });
    this.markNext(card);
  }

  addLayer(stack, o, i, juicy) {
    const img = this.add.image(0, this.layerY(o, i), 'L' + o.rec[i]).setOrigin(0.5, 0.8).setScale(LS, SY * LS);
    stack.add(img);
    if (juicy) {
      img.setScale(LS * 1.25, SY * LS * 0.5);
      this.tweens.add({ targets: img, scaleX: LS, scaleY: SY * LS, duration: 220, ease: 'Back.Out' });
      stack.setScale(1.06, 0.9);
      this.tweens.add({ targets: stack, scaleX: 1, scaleY: 1, duration: 320, ease: 'Elastic.Out', easeParams: [1.2, 0.5] });
    }
    return img;
  }

  markNext(card) {
    card.pulse?.stop();
    // missing layers = clean white silhouettes ("slots to fill"); the NEXT one shows its real colours, pulsing,
    // so the player reads the recipe at a glance instead of a grey smudge.
    card.ghosts.forEach((g, i) => { if (!card.layers[i]) g.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL).setAlpha(0.22); });
    const nx = card.o.arrived.indexOf(false);
    const g = card.ghosts[nx];
    if (!g || card.o.got[nx]) return;
    g.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    card.pulse = this.tweens.add({ targets: g, alpha: { from: 0.45, to: 0.9 }, duration: 520, yoyo: true, repeat: -1 });
  }

  layerWorld(s, o, idx) { return { x: CARD_X[s], y: PLATE_Y + this.layerY(o, idx) - 18 }; }

  // ------------------------------------------------------------------ input & moves
  onTap(p) {
    if (this.state !== 'play') return;
    let ci = -1, bd = 90;
    this.cratePos.forEach((c, i) => {
      if (!this.crates[i].length) return;
      const dx = Math.abs(p.x - c.x), top = this.itemY(i, Math.min(5, this.crates[i].length) - 1) - 55;
      if (dx < bd && p.y > top && p.y < c.y + 10) { bd = dx; ci = i; }
    });
    if (ci < 0) return;
    this.take(ci);
  }

  take(ci, viaMagnet = null) {
    this.hideHand();
    const pile = this.crates[ci];
    let k, from;
    if (viaMagnet !== null) { // pull from inside the pile
      k = pile.splice(viaMagnet, 1)[0];
      from = { x: this.cratePos[ci].x, y: this.cratePos[ci].y - 80 };
    } else {
      k = pile.pop();
      from = this.topPos(ci);
    }
    this.drawCrate(ci);
    sfx.tap();
    const t = routeTo(this.active, k);
    if (t) {
      const o = this.active[t.slot];
      o.got[t.idx] = true;
      this.fly(k, from, t.slot, o, t.idx);
      this.streak++;
    } else {
      this.toBench(k, from);
      this.streak = 0;
    }
    this.settle();
    this.checkEnd();
  }

  fly(k, from, s, o, idx) {
    const spr = this.add.image(from.x, from.y, 'I' + k).setScale(ITEM_S + 0.06).setDepth(60);
    this.flying.add(spr);
    const to = () => this.layerWorld(s, o, idx);
    const prog = { t: 0 };
    const sx = from.x, sy = from.y;
    this.tweens.add({
      targets: prog, t: 1, duration: 300, ease: 'Quad.InOut',
      onUpdate: () => {
        const d = to(), u = prog.t;
        spr.x = sx + (d.x - sx) * u;
        spr.y = sy + (d.y - sy) * u - Math.sin(u * Math.PI) * 110;
        spr.setScale((ITEM_S + 0.06) * (1 - 0.35 * u));
      },
      onComplete: () => { spr.destroy(); this.flying.delete(spr); this.arrive(o, idx); },
    });
  }

  arrive(o, idx) {
    o.arrived[idx] = true;
    const card = this.cards.find((c) => c && c.o === o);
    if (card) {
      card.layers[idx] = this.addLayer(card.stack, o, idx, true);
      this.markNext(card);
      const w = this.layerWorld(card.s, o, idx);
      this.burst(w.x, w.y + 14, [0xffe27a, 0xffffff, 0xf5c06a], 7, 60);
      sfx.pop(Math.max(1, this.streak));
    }
    if (o.arrived.every(Boolean)) this.serveVisual(o, card);
  }

  /** Delivery "impact": 60 ms hit-stop (real-time restore, so it can never get stuck) + zoom punch + light shake. */
  impact() {
    this.tweens.timeScale = 0.08;
    setTimeout(() => { if (this.sys?.isActive()) this.tweens.timeScale = 1; }, 60);
    const cam = this.cameras.main;
    this.tweens.killTweensOf(cam); cam.setZoom(1);
    this.tweens.add({ targets: cam, zoom: 1.03, duration: 70, ease: 'Quad.Out', yoyo: true, hold: 20 }); // (camera.zoomTo rejects named eases in Phaser 4)
    cam.shake(120, 0.004);
  }

  serveVisual(o, card) {
    const value = dishValue(o.rec);
    this.coins += value;
    this.served++;
    sfx.box(Math.max(1, this.streak)); sfx.cash();
    this.impact();
    if (card) {
      const top = PLATE_Y + this.layerY(o, o.rec.length) - 10;
      this.burst(CARD_X[card.s], top, [0xff6f91, 0xffd54a, 0x5fd36a, 0x4fa3ff, 0xb98aff], 20, 150);
      this.floatText(CARD_X[card.s], top - 20, `+${value}`, '#ffe27a', 34);
      this.coinsFly(CARD_X[card.s], top, Math.min(5, 2 + Math.floor(value / 10)));
      card.face.setTexture(`cust${o.k}_happy`);
      this.tweens.add({ targets: card.face, y: card.face.y - 24, duration: 150, yoyo: true });
      this.tweens.add({ targets: card.parts, alpha: 0, delay: 380, duration: 220, onComplete: () => {
        card.parts.forEach((p) => p.destroy());
        if (this.cards[card.s] === card) { this.cards[card.s] = null; this.buildCard(card.s); }
      } });
    }
    bus.emit('earn', value);
    bus.emit('served', { served: this.served });
    if (this.endless) {
      this.endlessTitle();
      if (this.best && this.served === this.best + 1 && !this.recordShown) { this.recordShown = true; this.flashPraise('NOVO RECORDE!', '#ffe27a'); sfx.levelUp(); bus.emit('endlessRecord', this.served); }
    }
    if (this.state === 'wonPending' && this.served === this.total) this.time.delayedCall(700, () => this.win());
  }

  toBench(k, from) {
    this.bench.push(k);
    const j = this.bench.length - 1;
    const spr = this.add.image(from.x, from.y, 'I' + k).setScale(ITEM_S + 0.06).setDepth(50);
    this.benchV[j] = spr;
    this.tweens.add({ targets: spr, x: this.benchX(j), y: BENCH_Y, scale: 0.66, duration: 240, ease: 'Back.Out' });
    sfx.land(-2);
    this.maxBench = Math.max(this.maxBench, this.bench.length);
    if (this.bench.length === this.cap - 1) this.floatText(W / 2, BENCH_Y - 76, 'Cuidado! Bancada quase cheia', '#ff8a8a', 26);
  }

  /** Resolve cascades: completed orders → next customer; bench items that are now someone's next layer jump in. */
  settle() {
    let moved = true;
    while (moved) {
      moved = false;
      for (let s = 0; s < ACTIVE_ORDERS; s++) {
        const o = this.active[s];
        if (o && o.got.every(Boolean)) {
          if (this.endless && this.queue.length < 3) { this.topUp(); this.crates.forEach((_, ci) => this.drawCrate(ci)); }
          this.active[s] = this.queue.shift() || null;
          const card = this.cards[s];
          // the new card is built when the old one finishes its serve animation; if no card, build now
          if (!card) this.time.delayedCall(250, () => { if (!this.cards[s]) this.buildCard(s); });
          moved = true;
        }
      }
      for (let b = 0; b < this.bench.length; b++) {
        const t = routeTo(this.active, this.bench[b]);
        if (!t) continue;
        const o = this.active[t.slot];
        o.got[t.idx] = true;
        const [k] = this.bench.splice(b, 1);
        const [spr] = this.benchV.splice(b, 1);
        const from = { x: spr.x, y: spr.y };
        spr.destroy();
        this.relayoutBench();
        this.fly(k, from, t.slot, o, t.idx);
        moved = true;
        break;
      }
    }
  }

  relayoutBench() {
    this.benchV.forEach((spr, j) => this.tweens.add({ targets: spr, x: this.benchX(j), y: BENCH_Y, duration: 160 }));
  }

  checkEnd() {
    if (!this.endless && !this.active.some(Boolean) && !this.queue.length) { this.state = 'wonPending'; if (this.served === this.total) this.time.delayedCall(700, () => this.win()); return; }
    if (this.bench.length >= this.cap) {
      this.state = 'lost';
      this.time.delayedCall(450, () => {
        sfx.lose();
        this.cameras.main.shake(240, 0.009);
        this.benchV.forEach((b) => this.tweens.add({ targets: b, scale: 0.78, duration: 110, yoyo: true, repeat: 2 }));
        const needs = this.active.filter(Boolean).map((o) => o.rec[o.got.indexOf(false)]);
        const left = this.active.filter(Boolean).length + this.queue.length;
        this.time.delayedCall(600, () => bus.emit('levelLose', { n: this.L.n, left, needs, continues: this.continues, endless: this.endless, served: this.served, coins: this.coins }));
      });
    }
  }

  win() {
    if (this.state === 'won') return;
    this.state = 'won';
    const stars = this.maxBench <= 2 ? 3 : this.maxBench <= 3 ? 2 : 1;
    this.flashPraise('PEDIDOS ENTREGUES!', '#5fd36a');
    sfx.box(3);
    this.time.delayedCall(900, () => bus.emit('levelWin', { n: this.L.n, stars, coins: this.coins, served: this.served }));
  }

  /** Continue: +2 bench slots for the rest of the level. */
  revive() {
    this.continues++;
    this.cap += 2;
    this.drawBench();
    this.relayoutBench();
    this.state = 'play';
    this.flashPraise('+2 ESPAÇOS!', '#5fd36a');
    this.settle();
  }

  // ------------------------------------------------------------------ boosters
  useBooster(k) {
    if (this.state !== 'play') return false;
    if (k === 'slot') { this.cap += 1; this.drawBench(); this.relayoutBench(); sfx.rush(); this.flashPraise('+1 ESPAÇO', '#5fd36a'); return true; }
    if (k === 'magnet') {
      // pull the next layer of the leftmost order straight out of the pantry, wherever it is
      for (const o of this.active) {
        if (!o) continue;
        const need = o.rec[o.got.indexOf(false)];
        let best = null;
        this.crates.forEach((c, ci) => { const i = c.lastIndexOf(need); if (i >= 0 && (!best || c.length - i < best.d)) best = { ci, i, d: c.length - i }; });
        if (best) { sfx.rush(); this.take(best.ci, best.i); return true; }
      }
      this.floatText(W / 2, 760, 'Nada para puxar agora', '#fff', 26);
      return false;
    }
    if (k === 'hint') {
      if (this.hintRing?.active) return false; // already showing: don't consume another
      const ci = this.bestCrate();
      if (ci < 0) return false;
      const ring = this.hintRing = this.add.circle(this.cratePos[ci].x, this.itemY(ci, Math.min(5, this.crates[ci].length) - 1), 54).setStrokeStyle(8, 0xffd54a).setDepth(80);
      this.tweens.add({ targets: ring, scale: 1.25, alpha: 0, duration: 600, repeat: 3, onComplete: () => ring.destroy() });
      return true;
    }
    return false;
  }

  bestCrate() {
    const tops = this.crates.map((c, i) => (c.length ? i : -1)).filter((i) => i >= 0);
    const fit = tops.find((i) => routeTo(this.active, this.crates[i][this.crates[i].length - 1]));
    if (fit !== undefined) return fit;
    let pick = -1, best = 1e9;
    for (const i of tops) {
      const c = this.crates[i];
      for (let d = 1; d < c.length; d++) if (routeTo(this.active, c[c.length - 1 - d])) { if (d < best) { best = d; pick = i; } break; }
    }
    return pick >= 0 ? pick : tops[0] ?? -1;
  }

  // ------------------------------------------------------------------ tutorial
  showHand() {
    if (this.state !== 'play') return;
    const ci = this.bestCrate();
    if (ci < 0) return;
    const x = this.cratePos[ci].x, y = this.itemY(ci, Math.min(5, this.crates[ci].length) - 1);
    this.hand = this.add.image(x + 10, y + 20, 'hand').setOrigin(0.3, 0.05).setDepth(95);
    this.handTxt = this.add.text(W / 2, 700, 'Toque no ingrediente de cima!', { ...this.T, fontSize: '30px' }).setOrigin(0.5).setDepth(95);
    this.tweens.add({ targets: this.hand, y: y + 40, scale: 0.9, duration: 420, yoyo: true, repeat: -1 });
  }
  hideHand() { this.hand?.destroy(); this.handTxt?.destroy(); this.hand = this.handTxt = null; }

  // ------------------------------------------------------------------ juice
  coinsFly(x, y, n) {
    for (let k = 0; k < n; k++) {
      const c = this.add.image(x, y, 'coin').setScale(0.55).setDepth(70);
      this.tweens.add({ targets: c, x: 520, y: 40, delay: k * 50, duration: 520, ease: 'Cubic.In', onComplete: () => { c.destroy(); if (k === 0) sfx.coin(); } });
    }
  }
  burst(x, y, colors, n, power) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, d = power * (0.4 + Math.random() * 0.6);
      const s = this.add.rectangle(x, y, 8 + Math.random() * 8, 6 + Math.random() * 6, colors[k % colors.length]).setDepth(70).setAngle(Math.random() * 180);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7 + 30, angle: s.angle + 240, alpha: 0, duration: 500 + Math.random() * 300, ease: 'Cubic.Out', onComplete: () => s.destroy() });
    }
  }
  floatText(x, y, msg, color = '#fff', size = 30) {
    const t = this.add.text(x, y, msg, { ...this.T, fontSize: size + 'px', color, strokeThickness: 6 }).setOrigin(0.5).setDepth(92);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 900, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }
  flashPraise(msg, color = '#ffd54a') {
    this.banner.setText(msg).setColor(color).setAlpha(1).setScale(0.4);
    this.tweens.killTweensOf(this.banner);
    this.tweens.add({ targets: this.banner, scale: 1, duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 900, duration: 300 });
  }
}

export { playBot };
