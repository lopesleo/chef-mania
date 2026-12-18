// Core gameplay: the Assembly Line. Ingredients ride a conveyor; the player drags (or taps item → taps target)
// each one onto the plate that needs it as the NEXT layer, or parks it on the 5-slot bench.
// Belt item reaching the end drops onto the bench; bench full → run over (continue offer).
import * as Phaser from 'phaser';
import { bus } from './bus.js';
import { sfx } from './sfx.js';
import { ING, WILD, rng, makeRecipe, dishName, dishValue, params, nextIngredient } from './assembly.js';

export const W = 720, H = 1280;
const ST_X = [125, 360, 595];
const CUST_Y = 300, PLATE_Y = 790, SY = 1.25;
const BENCH_Y = 920, BENCH_N = 5, slotX = (j) => 360 + (j - 2) * 132;
const BELT_Y = 1068, BELT_END = 668, ITEM_S = 0.74;
const PRAISE = ['', 'Bom!', 'Ótimo!', 'INCRÍVEL!', 'CHEF LENDÁRIO!'];

export class AssemblyScene extends Phaser.Scene {
  constructor() { super('Assembly'); }

  preload() {
    const s = (k, w, h = w) => this.load.svg(k, `sprites/${k}.svg`, { width: w, height: h });
    for (let i = 0; i < 11; i++) { s('L' + i, 200, 100); s('I' + i, 128); }
    s('Lw', 200, 100); s('Iw', 128); s('coin', 64); s('star', 64); s('hand', 96, 112); s('gem', 64);
    for (let k = 0; k < 12; k++) for (const m of ['happy', 'ok', 'angry']) s(`cust${k}_${m}`, 128);
  }

  create() {
    this.drawKitchen();
    this.state = 'idle';
    this.items = [];
    this.bench = new Array(BENCH_N).fill(null);
    this.stations = [null, null, null];
    this.held = null; this.selected = null;
    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.on('pointermove', (p) => this.onMove(p));
    this.input.on('pointerup', (p) => this.onUp(p));
    if (import.meta.env.DEV) window.__scene = this;
    bus.emit('ready', this);
  }

  // ------------------------------------------------------------------ static art
  drawKitchen() {
    const g = this.add.graphics();
    // wall with stripes
    g.fillStyle(0xffe9d2).fillRect(0, 0, W, 700);
    for (let x = 0; x < W; x += 60) g.fillStyle(0xffdcbc).fillRect(x, 0, 30, 700);
    // window frame header (score board)
    g.fillStyle(0x6a3a2a).fillRoundedRect(230, 104, 260, 96, 22);
    g.fillStyle(0x8a4e36).fillRoundedRect(238, 110, 244, 84, 18);
    // counter (customers stand behind)
    g.fillStyle(0xc98a4a).fillRect(0, 690, W, 150);
    g.fillStyle(0xe8a95e).fillRect(0, 690, W, 26);
    g.fillStyle(0x3b1f2b).fillRect(0, 686, W, 6).fillRect(0, 838, W, 6);
    // bench shelf
    g.fillStyle(0xb7bdd0).fillRect(0, 844, W, 150);
    g.fillStyle(0xd7dcea).fillRect(0, 844, W, 18);
    for (let j = 0; j < BENCH_N; j++) {
      g.fillStyle(0x8f96ad).fillRoundedRect(slotX(j) - 58, BENCH_Y - 58, 116, 116, 22);
      g.fillStyle(0xe9ecf5).fillRoundedRect(slotX(j) - 52, BENCH_Y - 54, 104, 106, 18);
    }
    // belt
    g.fillStyle(0x3b1f2b).fillRect(0, 994, W, 150);
    const bg = this.make.graphics({ x: 0, y: 0 }, false);
    bg.fillStyle(0x4a4458).fillRect(0, 0, 64, 120);
    bg.fillStyle(0x5c556c).fillRect(0, 0, 30, 120);
    bg.fillStyle(0x2e2a38).fillRect(0, 0, 64, 6).fillRect(0, 114, 64, 6);
    bg.generateTexture('beltTex', 64, 120); bg.destroy();
    this.belt = this.add.tileSprite(W / 2, BELT_Y, W, 120, 'beltTex');
    this.add.graphics().fillStyle(0xffcf40).fillTriangle(690, BELT_Y - 30, 690, BELT_Y + 30, 716, BELT_Y);
    this.freezeFx = this.add.rectangle(W / 2, BELT_Y, W, 120, 0x9ad8ff, 0.35).setVisible(false);
    // floor
    g.fillStyle(0xf4d1b4).fillRect(0, 1144, W, 136);
    this.add.graphics().fillStyle(0x3b1f2b).fillRect(0, 1140, W, 6);

    // per-station plates
    for (const x of ST_X) {
      const pg = this.add.graphics();
      pg.fillStyle(0x000000, 0.18).fillEllipse(x, PLATE_Y + 16, 220, 34);
      pg.fillStyle(0x3b1f2b).fillEllipse(x, PLATE_Y + 6, 222, 42);
      pg.fillStyle(0xffffff).fillEllipse(x, PLATE_Y + 3, 212, 34);
      pg.fillStyle(0xe6e8f2).fillEllipse(x, PLATE_Y + 3, 150, 20);
    }
    const T = { fontFamily: 'Arial Black, Arial', fontStyle: '900', color: '#fff', stroke: '#3b1f2b', strokeThickness: 8 };
    this.scoreTxt = this.add.text(W / 2, 140, '0', { ...T, fontSize: '54px' }).setOrigin(0.5);
    this.bestTxt = this.add.text(W / 2, 182, '', { ...T, fontSize: '20px', strokeThickness: 5, color: '#ffe27a' }).setOrigin(0.5);
    this.banner = this.add.text(W / 2, 600, '', { ...T, fontSize: '56px', color: '#ffd54a', strokeThickness: 10 }).setOrigin(0.5).setDepth(50).setAlpha(0);
    this.T = T;
  }

  // ------------------------------------------------------------------ run lifecycle
  startRun({ level = 1, best = 0, tutorial = false, dda = 1, seed = Date.now() } = {}) {
    this.clearAll();
    Object.assign(this, { level, best, tutorial, dda });
    this.r = rng(seed);
    this.runT = 0; this.served = 0; this.spawnT = 0.3; this.calmT = 0; this.freezeT = 0; this.wildQ = 0;
    this.combo = 0; this.lastServe = -99; this.streak = 0; this.phase = 'normal';
    this.coins = 0; this.xp = 0; this.maxRec = null; this.continues = 0; this.custCount = 0; this.recordShown = false;
    this.freezeUntil = 0;
    this.scoreTxt.setText('0');
    this.bestTxt.setText(best ? `RECORDE ${best}` : 'PRATOS');
    ST_X.forEach((_, i) => this.time.delayedCall(tutorial && i !== 1 ? 2600 : 250 + i * 500, () => this.newCustomer(i)));
    this.state = 'play';
    if (tutorial) this.time.delayedCall(1800, () => this.showHand());
  }

  clearAll() {
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.items.forEach((it) => it.c.destroy());
    this.items = [];
    this.bench = new Array(BENCH_N).fill(null);
    this.stations.forEach((st) => st && this.destroyStation(st));
    this.stations = [null, null, null];
    this.held = this.selected = null;
    this.hand?.destroy(); this.hand = null;
    this.freezeFx.setVisible(false);
    this.banner.setAlpha(0);
  }

  destroyStation(st) { st.parts.forEach((o) => o.destroy()); }

  // ------------------------------------------------------------------ customers / plates
  newCustomer(i) {
    if (this.state !== 'play' && this.state !== 'paused') return;
    const x = ST_X[i];
    const rec = makeRecipe(this.r, this.level, this.served, this.tutorial);
    const k = Math.floor(this.r() * 12);
    this.custCount++;
    const mystery = !this.tutorial && this.custCount % 9 === 0;
    const patMax = this.tutorial ? 9999 : 16 + rec.length * 4.2;
    const sprite = this.add.image(x, CUST_Y, `cust${k}_happy`).setDisplaySize(170, 170);
    const barBg = this.add.rectangle(x, CUST_Y + 98, 150, 16, 0x3b1f2b).setStrokeStyle(0);
    const bar = this.add.rectangle(x - 72, CUST_Y + 98, 144, 10, 0x5fd36a).setOrigin(0, 0.5);
    const label = this.add.text(x, CUST_Y + 128, mystery ? '??? MISTÉRIO' : dishName(rec), { ...this.T, fontSize: '22px', strokeThickness: 6, color: mystery ? '#ffd54a' : '#fff' }).setOrigin(0.5);
    const stack = this.add.container(x, PLATE_Y);
    const ghosts = [];
    let y = 0;
    rec.forEach((ing) => {
      ghosts.push(this.add.image(0, y, 'L' + ing).setOrigin(0.5, 0.8).setScale(1, SY).setAlpha(0.13).setTint(0x6a5a7a));
      y -= ING[ing].t * SY;
    });
    stack.add(ghosts);
    const parts = [sprite, barBg, bar, label, stack];
    if (mystery) parts.push(this.add.text(x + 58, CUST_Y - 60, '?', { ...this.T, fontSize: '44px', color: '#ffd54a' }).setOrigin(0.5));
    const st = { i, k, rec, placed: 0, layerY: 0, pat: patMax, patMax, mood: 'happy', sprite, bar, label, stack, ghosts, parts, mystery, leaving: false };
    this.stations[i] = st;
    parts.forEach((o) => o.setAlpha(0));
    this.tweens.add({ targets: parts, alpha: 1, duration: 260 });
    sprite.y -= 40;
    this.tweens.add({ targets: sprite, y: CUST_Y, duration: 380, ease: 'Back.Out' });
    this.pulseNext(st);
  }

  pulseNext(st) {
    st.pulse?.stop(); st.bob?.stop();
    const gh = st.ghosts[st.placed];
    if (!gh) { st.next?.setVisible(false); return; }
    gh.setAlpha(0.25).setTint(0xfff3c0);
    st.pulse = this.tweens.add({ targets: gh, alpha: 0.5, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    // "next" bubble beside the stack so the needed ingredient is unmistakable
    const k = st.rec[st.placed];
    if (!st.next) {
      st.next = this.add.container(0, 0);
      st.next.add([this.add.triangle(0, 34, -12, 0, 12, 0, 0, 14, 0x3b1f2b), this.add.circle(0, 0, 32, 0xffffff).setStrokeStyle(5, 0x3b1f2b), this.add.image(0, 0, 'I' + k).setScale(0.4)]);
      st.stack.add(st.next);
    }
    st.next.list[2].setTexture('I' + k);
    st.next.setVisible(true).setPosition(0, st.layerY - 62);
    st.bob = this.tweens.add({ targets: st.next, y: st.layerY - 74, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  needOf(st) { return st && !st.leaving ? st.rec[st.placed] : undefined; }

  // ------------------------------------------------------------------ items
  spawnItem() {
    let k;
    if (this.wildQ > 0) { this.wildQ--; k = WILD; } else {
      const supply = [...this.items.filter((it) => it.src === 'belt').map((it) => it.k), ...this.bench.filter(Boolean).map((it) => it.k)];
      const plates = this.stations.map((st) => st && !st.leaving ? { rec: st.rec, placed: st.placed } : null);
      k = nextIngredient(this.r, plates, supply, this.level, this.served);
    }
    const gold = k !== WILD && !this.tutorial && this.r() < 0.04;
    const c = this.add.container(-60, BELT_Y);
    const sh = this.add.ellipse(0, 40, 90, 18, 0x000000, 0.25);
    const icon = this.add.image(0, 0, k === WILD ? 'Iw' : 'I' + k).setScale(ITEM_S);
    c.add([sh, icon]);
    if (gold) {
      icon.setTint(0xffe27a);
      const sp = this.add.image(32, -32, 'star').setScale(0.5);
      c.add(sp);
      this.tweens.add({ targets: sp, angle: 360, duration: 1600, repeat: -1 });
    }
    const it = { k, c, icon, gold, src: 'belt', bx: -60, slot: -1 };
    this.items.push(it);
    return it;
  }

  itemAt(p) {
    let best = null, bd = 64;
    for (const it of this.items) {
      const d = Phaser.Math.Distance.Between(p.x, p.y, it.c.x, it.c.y);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  targetAt(p) {
    for (let j = 0; j < BENCH_N; j++) if (Math.abs(p.x - slotX(j)) < 64 && Math.abs(p.y - BENCH_Y) < 70) return { type: 'bench', j };
    if (p.y > 160 && p.y < 850) for (let i = 0; i < 3; i++) if (Math.abs(p.x - ST_X[i]) < 118) return { type: 'station', i };
    return null;
  }

  removeItem(it) {
    this.items = this.items.filter((x) => x !== it);
    if (it.src === 'bench') this.bench[it.slot] = null;
    if (this.selected === it) this.selected = null;
  }

  homePos(it) { return it.src === 'bench' ? { x: slotX(it.slot), y: BENCH_Y } : { x: it.bx, y: BELT_Y }; }

  returnItem(it) {
    const h = this.homePos(it);
    this.tweens.add({ targets: it.c, x: h.x, y: h.y, scale: 1, duration: 180, ease: 'Back.Out' });
  }

  // ------------------------------------------------------------------ input
  onDown(p) {
    if (this.state !== 'play') return;
    const it = this.itemAt(p);
    if (it) {
      this.held = it; this.dragging = false; this.downAt = { x: p.x, y: p.y };
      this.tweens.killTweensOf(it.c);
      it.c.setScale(1.15).setDepth(30);
      sfx.tap();
      return;
    }
    if (this.selected) {
      const t = this.targetAt(p);
      const sel = this.selected;
      this.deselect();
      if (t) { if (!this.tryMove(sel, t)) this.returnItem(sel); }
    }
  }

  onMove(p) {
    if (!this.held || this.state !== 'play') return;
    if (!this.dragging && Phaser.Math.Distance.Between(p.x, p.y, this.downAt.x, this.downAt.y) > 14) {
      this.dragging = true;
      if (this.selected && this.selected !== this.held) this.deselect();
      this.glowTargets(this.held);
    }
    if (this.dragging) { this.held.c.x = p.x; this.held.c.y = p.y - 40; }
  }

  onUp(p) {
    const it = this.held;
    if (!it) return;
    this.held = null;
    if (this.state !== 'play') { this.returnItem(it); return; }
    if (this.dragging) {
      this.glowTargets(null);
      const t = this.targetAt(p);
      if (!t || !this.tryMove(it, t)) this.returnItem(it);
      return;
    }
    // tap → select / deselect
    if (this.selected === it) { this.deselect(); return; }
    this.deselect();
    this.selected = it;
    it.c.setScale(1.15);
    this.glowTargets(it);
    this.selRing = this.add.circle(it.c.x, it.c.y, 56).setStrokeStyle(6, 0xffd54a).setDepth(29);
  }

  deselect() {
    const it = this.selected;
    this.selected = null;
    this.selRing?.destroy(); this.selRing = null;
    this.glowTargets(null);
    if (it && it.c.active) this.returnItem(it);
  }

  glowTargets(it) {
    this.glows?.forEach((g) => g.destroy());
    this.glows = [];
    if (!it) return;
    this.stations.forEach((st, i) => {
      if (st && (this.needOf(st) === it.k || (it.k === WILD && this.needOf(st) !== undefined))) {
        const g = this.add.rectangle(ST_X[i], 520, 226, 620, 0x5fd36a, 0.14).setStrokeStyle(5, 0x5fd36a, 0.8).setDepth(1);
        this.glows.push(g);
      }
    });
  }

  // ------------------------------------------------------------------ moves
  tryMove(it, t) {
    if (t.type === 'bench') {
      if (this.bench[t.j]) return false;
      if (it.src === 'bench') this.bench[it.slot] = null;
      it.src = 'bench'; it.slot = t.j; this.bench[t.j] = it;
      it.c.setDepth(5);
      this.tweens.add({ targets: it.c, x: slotX(t.j), y: BENCH_Y, scale: 1, duration: 160, ease: 'Back.Out' });
      sfx.land(0);
      this.hideHand();
      return true;
    }
    const st = this.stations[t.i];
    const need = this.needOf(st);
    if (need === undefined) return false;
    if (it.k !== need && it.k !== WILD) { this.deny(st); return false; }
    this.removeItem(it);
    this.place(st, it, need);
    return true;
  }

  place(st, it, ing) {
    this.hideHand();
    const x = ST_X[st.i];
    const ty = PLATE_Y + st.layerY;
    const sx = it.c.x, sy = it.c.y;
    st.placed++;
    const ly = st.layerY;
    st.layerY -= ING[ing].t * SY;
    st.pulse?.stop(); st.bob?.stop(); st.next?.setVisible(false);
    const ghost = st.ghosts[st.placed - 1];
    ghost.setVisible(false);
    if (st.placed === st.rec.length) st.leaving = true; // lock station while finishing
    else this.pulseNext(st);
    const prog = { t: 0 };
    it.c.setDepth(40);
    this.tweens.add({
      targets: prog, t: 1, duration: 210, ease: 'Quad.In',
      onUpdate: () => {
        const u = prog.t;
        it.c.x = sx + (x - sx) * u;
        it.c.y = sy + (ty - 20 - sy) * u - Math.sin(u * Math.PI) * 120;
        it.c.setScale(1.1 - 0.3 * u);
      },
      onComplete: () => {
        it.c.destroy();
        const layer = this.add.image(0, ly, 'L' + ing).setOrigin(0.5, 0.8).setScale(1.25, SY * 0.55);
        st.stack.add(layer);
        this.tweens.add({ targets: layer, scaleX: 1, scaleY: SY, duration: 230, ease: 'Back.Out' });
        st.stack.setScale(1.06, 0.9);
        this.tweens.add({ targets: st.stack, scaleX: 1, scaleY: 1, duration: 320, ease: 'Elastic.Out', easeParams: [1.2, 0.5] });
        this.streak++;
        sfx.pop(this.streak);
        this.burst(x, PLATE_Y + ly - 8, [0xffe27a, 0xffffff, 0xf5c06a], 7, 70);
        if (it.gold) { this.earn(10, x, PLATE_Y + ly - 40); sfx.coin(); }
        if (st.placed === st.rec.length) this.serve(st);
      },
    });
  }

  deny(st) {
    sfx.deny();
    this.streak = 0;
    const x0 = ST_X[st.i];
    this.tweens.add({ targets: st.stack, x: { from: x0 - 10, to: x0 }, duration: 260, ease: 'Elastic.Out' });
    const gh = st.ghosts[st.placed];
    if (gh) { gh.setTint(0xff6b6b); this.time.delayedCall(260, () => gh.active && gh.setTint(0xffffff)); }
    this.floatText(x0, PLATE_Y + st.layerY - 70, `Agora: ${ING[st.rec[st.placed]].name}!`, '#ffb3b3', 26);
  }

  serve(st) {
    this.served++;
    const now = this.runT;
    this.combo = now - this.lastServe < 4 ? this.combo + 1 : 0;
    this.lastServe = now;
    const tip = st.mood === 'happy' ? 1.5 : st.mood === 'ok' ? 1.2 : 1;
    const rush = this.phase === 'rush' ? 2 : 1;
    const value = Math.round(dishValue(st.rec) * tip * rush * (1 + this.combo * 0.25));
    this.xp += st.rec.length;
    if (!this.maxRec || st.rec.length > this.maxRec.length) this.maxRec = st.rec.slice();
    this.scoreTxt.setText(String(this.served));
    this.tweens.add({ targets: this.scoreTxt, scale: { from: 1.4, to: 1 }, duration: 260, ease: 'Back.Out' });
    // impact: hit-stop + shake + confetti + DING
    this.freezeUntil = this.time.now + 80;
    this.cameras.main.shake(140, 0.004 + Math.min(0.008, this.combo * 0.002));
    sfx.cash();
    const topY = PLATE_Y + st.layerY;
    this.burst(ST_X[st.i], topY, [0xff6f91, 0xffd54a, 0x5fd36a, 0x4fa3ff, 0xb98aff], 22, 180);
    this.earn(value, ST_X[st.i], topY - 30);
    if (this.combo > 0) this.flashPraise(PRAISE[Math.min(4, this.combo)] + (this.combo > 1 ? ` x${this.combo + 1}` : ''));
    if (this.best && this.served === this.best + 1 && !this.recordShown) { this.recordShown = true; this.flashPraise('NOVO RECORDE!'); }
    if (st.mystery) bus.emit('mystery', { x: ST_X[st.i] });
    bus.emit('served', { served: this.served });
    // customer happy hop, takes the dish, leaves
    st.sprite.setTexture(`cust${st.k}_happy`);
    st.pulse?.stop();
    this.tweens.add({ targets: st.sprite, y: CUST_Y - 30, duration: 160, yoyo: true, ease: 'Quad.Out' });
    this.tweens.add({
      targets: st.parts, alpha: 0, delay: 420, duration: 260,
      onComplete: () => { this.destroyStation(st); if (this.stations[st.i] === st) this.stations[st.i] = null; },
    });
    this.tweens.add({ targets: st.stack, y: CUST_Y + 60, scale: 0.6, delay: 260, duration: 300, ease: 'Quad.In' });
    if (this.tutorial && this.served >= 8) { this.time.delayedCall(900, () => this.endShift()); return; }
    this.time.delayedCall(1100, () => this.newCustomer(st.i));
  }

  endShift() {
    if (this.state !== 'play') return;
    this.state = 'over';
    this.flashPraise('FIM DO TURNO!');
    this.time.delayedCall(1200, () => bus.emit('runEnd', this.summary(true)));
  }

  summary(win = false) {
    return { served: this.served, coins: this.coins, xp: this.xp, maxRec: this.maxRec, continues: this.continues, win, best: this.best };
  }

  earn(n, x, y) {
    this.coins += n;
    bus.emit('earn', n);
    this.floatText(x, y, `+${n}`, '#ffe27a', 34);
    for (let k = 0; k < Math.min(6, 2 + Math.floor(n / 15)); k++) {
      const c = this.add.image(x, y, 'coin').setScale(0.6).setDepth(60);
      this.tweens.add({ targets: c, x: 520 + k * 4, y: 40, delay: k * 40, duration: 520, ease: 'Cubic.In', onComplete: () => { c.destroy(); if (k === 0) sfx.coin(); } });
    }
  }

  // ------------------------------------------------------------------ bench overflow / lose
  toBench(it) {
    const j = this.bench.findIndex((b) => !b);
    if (j < 0) return false;
    it.src = 'bench'; it.slot = j; this.bench[j] = it;
    if (this.selected === it) this.deselect();
    this.tweens.add({ targets: it.c, x: slotX(j), y: BENCH_Y, duration: 300, ease: 'Back.Out' });
    sfx.land(-2);
    const used = this.bench.filter(Boolean).length;
    if (used >= BENCH_N - 1) {
      this.floatText(W / 2, BENCH_Y - 80, used === BENCH_N ? 'BANCADA CHEIA!' : 'Cuidado! Bancada quase cheia', '#ff8a8a', 28);
      this.cameras.main.shake(100, 0.003);
    }
    return true;
  }

  lose(it) {
    this.state = 'lost';
    this.hideHand();
    if (this.held) { this.returnItem(this.held); this.held = null; }
    this.deselect();
    sfx.lose();
    this.cameras.main.shake(260, 0.01);
    this.tweens.add({ targets: it.c, angle: { from: -15, to: 15 }, duration: 90, yoyo: true, repeat: 3 });
    this.bench.forEach((b) => b && this.tweens.add({ targets: b.c, scale: 1.12, duration: 120, yoyo: true, repeat: 2 }));
    const needs = this.stations.map((st) => this.needOf(st)).filter((k) => k !== undefined);
    this.lostItem = it;
    this.time.delayedCall(700, () => bus.emit('runLose', { ...this.summary(), needs }));
  }

  /** Continue: clears 3 bench slots + the item that overflowed, then 5s calm. */
  revive() {
    this.continues++;
    const kill = (it) => { this.removeItem(it); this.burst(it.c.x, it.c.y, [0xffffff, 0xb7bdd0], 10, 90); it.c.destroy(); };
    if (this.lostItem?.c.active) kill(this.lostItem);
    this.lostItem = null;
    this.bench.filter(Boolean).slice(0, 3).forEach(kill);
    this.calmT = 5;
    this.state = 'play';
    this.flashPraise('CONTINUE!');
  }

  useBooster(k) {
    if (this.state !== 'play') return false;
    if (k === 'trash') {
      const b = this.bench.filter(Boolean);
      if (!b.length) { this.floatText(W / 2, BENCH_Y - 80, 'Bancada já está vazia', '#fff', 26); return false; }
      b.forEach((it) => { this.removeItem(it); this.burst(it.c.x, it.c.y, [0xffffff, 0x9aa0b8], 10, 90); it.c.destroy(); });
      sfx.box(2);
      return true;
    }
    if (k === 'freeze') { this.freezeT = 8; this.freezeFx.setVisible(true); sfx.rush(); this.flashPraise('ESTEIRA CONGELADA!'); return true; }
    if (k === 'wild') { this.wildQ++; this.spawnT = 0; sfx.rush(); return true; }
    return false;
  }

  // ------------------------------------------------------------------ loop
  update(time, delta) {
    if (this.state !== 'play') return;
    if (time < this.freezeUntil) return; // hit-stop
    const dt = Math.min(0.05, delta / 1000);
    this.runT += dt;
    const P = params(this.served, this.runT, this.dda, this.tutorial);
    if (P.phase !== this.phase) {
      this.phase = P.phase;
      if (P.phase === 'rush') { sfx.rush(); this.flashPraise('HORA DO RUSH! 💰x2'); }
    }
    this.selRing && this.selected && this.selRing.setPosition(this.selected.c.x, this.selected.c.y);

    if (this.freezeT > 0) {
      this.freezeT -= dt;
      if (this.freezeT <= 0) this.freezeFx.setVisible(false);
    } else {
      this.belt.tilePositionX -= P.speed * dt;
      if (this.calmT > 0) this.calmT -= dt;
      else if ((this.spawnT -= dt) <= 0) {
        this.spawnT = P.every;
        // tutorial can't be lost: hold spawns while the bench is filling up
        if (!(this.tutorial && this.bench.filter(Boolean).length >= 3)) this.spawnItem();
      }
      for (const it of this.items.slice()) {
        if (it.src !== 'belt' || it === this.held) continue;
        it.bx += P.speed * dt;
        if (!(this.held === it)) it.c.x = it.bx;
        if (it.bx >= BELT_END && !this.toBench(it)) { this.lose(it); return; }
      }
    }
    // patience → mood (tip only, never a loss)
    for (const st of this.stations) {
      if (!st || st.leaving) continue;
      st.pat = Math.max(0, st.pat - dt);
      const f = st.pat / st.patMax;
      st.bar.width = 144 * f;
      const mood = f > 0.5 ? 'happy' : f > 0.2 ? 'ok' : 'angry';
      st.bar.fillColor = f > 0.5 ? 0x5fd36a : f > 0.2 ? 0xffc928 : 0xff5a5a;
      if (mood !== st.mood) { st.mood = mood; st.sprite.setTexture(`cust${st.k}_${mood}`); }
    }
  }

  // ------------------------------------------------------------------ tutorial hand
  showHand() {
    if (!this.tutorial || this.served > 0 || this.state !== 'play') return;
    const st = this.stations.find((s) => s && !s.leaving);
    const it = st && this.items.find((x) => x.src === 'belt' && x.k === this.needOf(st) && x.bx > 40 && x.bx < 560);
    if (!it) { this.time.delayedCall(500, () => this.showHand()); return; }
    this.hand?.destroy();
    this.hand = this.add.image(it.c.x + 20, it.c.y + 30, 'hand').setOrigin(0.3, 0.05).setDepth(80);
    const label = this.add.text(W / 2, 960 - 130, 'Arraste para o prato certo!', { ...this.T, fontSize: '30px' }).setOrigin(0.5).setDepth(80);
    this.handLabel = label;
    this.tweens.add({ targets: this.hand, x: ST_X[st.i] + 10, y: PLATE_Y - 40, duration: 900, delay: 200, repeat: -1, repeatDelay: 400, ease: 'Sine.InOut',
      onRepeat: () => { if (it.c.active) this.hand.setPosition(it.c.x + 20, it.c.y + 30); } });
  }
  hideHand() { this.hand?.destroy(); this.hand = null; this.handLabel?.destroy(); this.handLabel = null; }

  // ------------------------------------------------------------------ juice helpers
  burst(x, y, colors, n, power) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, d = power * (0.4 + Math.random() * 0.6);
      const s = this.add.rectangle(x, y, 8 + Math.random() * 8, 6 + Math.random() * 6, colors[k % colors.length]).setDepth(70).setAngle(Math.random() * 180);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7 + 40, angle: s.angle + 240, alpha: 0, duration: 500 + Math.random() * 300, ease: 'Cubic.Out', onComplete: () => s.destroy() });
    }
  }
  floatText(x, y, msg, color = '#fff', size = 30) {
    const t = this.add.text(x, y, msg, { ...this.T, fontSize: size + 'px', color, strokeThickness: 6 }).setOrigin(0.5).setDepth(90);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 900, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }
  flashPraise(msg) {
    this.banner.setText(msg).setAlpha(1).setScale(0.4);
    this.tweens.killTweensOf(this.banner);
    this.tweens.add({ targets: this.banner, scale: 1, duration: 280, ease: 'Back.Out' });
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 900, duration: 300 });
  }
}
