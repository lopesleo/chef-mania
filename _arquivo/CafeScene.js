// Isometric café (Café Mania-style meta, 100% original art). The player decorates freely; the café runs by itself:
// stoves cook in real time → servings on counters → customers come (rate from Popularity + Beauty), sit at a
// chair next to a table, eat, and leave coins. Coins also accrue in the cash register while the player is away.
import * as Phaser from 'phaser';
import { bus } from './bus.js';
import { sfx } from './sfx.js';
import { S, save } from './state.js';
import { FURN, FLOORS, WALLS, CAFE_RECIPES, DEFAULT_CAFE } from './cafeCatalog.js';

const W = 720, H = 1280;
export const N = 8;
const HWD = 42, HHT = 21, OX = 360, OY = 455, WH = 150;
const ANCHOR_Y = 145 / 170;
const PEOPLE_N = 8;
const gp = (gx, gy, z = 0) => ({ x: OX + (gx - gy) * HWD, y: OY + (gx + gy) * HHT - z });
const tileC = (tx, ty) => gp(tx + 0.5, ty + 0.5);
const DOOR = { tx: 0, ty: 5 };
const SERVING_CAP_PER_COUNTER = 40;
export const cashCapHours = () => (S.offers?.cashCap?.bought ? 24 : 6);

export function cafe() {
  if (!S.cafe) { S.cafe = DEFAULT_CAFE(); save(); }
  return S.cafe;
}
export function beauty() {
  const c = cafe();
  return c.items.reduce((a, it) => a + (FURN[it.id]?.beauty || 0), 0) + (FLOORS[c.floor]?.beauty || 0) + (WALLS[c.wall]?.beauty || 0);
}
export function servingsLeft() { return cafe().servings.reduce((a, s) => a + s.n, 0); }
export function stoveState(it) {
  if (!it.cook) return 'empty';
  const R = CAFE_RECIPES[it.cook.r], f = FURN[it.id].fn || {};
  const readyAt = it.cook.start + R.min * 60000 * (f.speed || 1);
  const spoilAt = readyAt + Math.max(10, R.min) * 60000;
  const now = Date.now();
  return now < readyAt ? 'cooking' : now < spoilAt ? 'ready' : 'spoiled';
}
export function stoveReadyAt(it) { const R = CAFE_RECIPES[it.cook.r]; return it.cook.start + R.min * 60000 * ((FURN[it.id].fn || {}).speed || 1); }
const popularity = () => cafe().pop ?? 20;
/** Seconds between customers: Popularity + Beauty → busier café (original used a popularity→frequency table). */
export const spawnEvery = () => Math.max(2.5, 16 - popularity() / 9 - beauty() * 0.12);

export class CafeScene extends Phaser.Scene {
  constructor() { super({ key: 'Cafe', active: true }); }

  preload() {
    for (const [id, f] of Object.entries(FURN)) {
      this.load.svg('f_' + id, `sprites/f_${id}.svg`, { width: 120, height: 170 });
      if (f.type === 'chair') this.load.svg('f_' + id + '_b', `sprites/f_${id}_b.svg`, { width: 120, height: 170 });
    }
    const s = (k, w, h = w) => this.textures.exists(k) || this.load.svg(k, `sprites/${k}.svg`, { width: w, height: h });
    s('serving', 60, 40); this.load.svg('c_coin', 'sprites/coin.svg', { width: 64, height: 64 }); s('spoiled', 128);
    CAFE_RECIPES.forEach((r) => s(r.img, 128));
    for (let k = 0; k < PEOPLE_N; k++) for (const v of ['f', 'b']) for (const fr of ['0', '1', '2', '3', 's']) this.load.svg(`ch${k}_${v}${fr}`, `sprites/ch${k}_${v}${fr}.svg`, { width: 96, height: 128 });
    for (const k of ['vip', 'pop', 'cash', 'beauty']) this.load.svg('ui_' + k, `sprites/ui_${k}.svg`, { width: 128, height: 128 });
    this.load.svg('f_register', 'sprites/f_register.svg', { width: 120, height: 170 });
  }

  create() {
    this.bgG = this.add.graphics().setDepth(0);
    this.wallG = this.add.graphics().setDepth(1);
    this.floorG = this.add.graphics().setDepth(2);
    this.gridG = this.add.graphics().setDepth(3);
    this.views = new Map(); // item → { spr, ov }
    this.customers = [];
    this.edit = false; this.sel = null; this.drag = null;
    this.spawnT = 2;
    this.offline();
    this.drawRoom();
    this.syncItems();
    this.cameras.main.setZoom(1.03).centerOn(360, 640 + 30);
    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.on('pointermove', (p) => this.onMove(p));
    this.input.on('pointerup', (p) => this.onUp(p));
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick1s() });
    if (import.meta.env.DEV) window.__cafe = this;
    bus.emit('cafeReady', this);
  }

  // ------------------------------------------------------------------ offline income ("caixa")
  offline() {
    const c = cafe();
    const now = Date.now();
    const secs = Math.min(cashCapHours() * 3600, Math.max(0, (now - (c.lastTs || now)) / 1000));
    c.lastTs = now;
    if (secs < 30) return;
    let earned = 0;
    const seats = this.seats().length;
    let canServe = Math.floor(Math.min(secs / spawnEvery(), (secs / 25) * Math.max(1, seats)) * 0.6);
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

  // ------------------------------------------------------------------ room
  drawRoom() {
    const c = cafe(), F = FLOORS[c.floor], Wl = WALLS[c.wall];
    const g = this.bgG.clear();
    g.fillGradientStyle(0x9fd8ff, 0x9fd8ff, 0xd8f0ff, 0xd8f0ff, 1).fillRect(0, 0, W, 520);
    g.fillStyle(0x8ccf6a).fillRect(0, 520, W, H - 520);
    g.fillStyle(0x7bbf5a);
    for (let i = 0; i < 40; i++) g.fillCircle((i * 97) % W, 560 + ((i * 53) % 640), 10 + (i % 4) * 4);
    this.drawYard();
    // sidewalk in front of the door
    const d0 = gp(0, DOOR.ty), d1 = gp(0, DOOR.ty + 1);
    g.fillStyle(0xd9cdb8).fillPoints([{ x: d0.x - 120, y: d0.y + 60 }, { x: d0.x, y: d0.y }, { x: d1.x, y: d1.y }, { x: d1.x - 120, y: d1.y + 60 }], true);

    const w = this.wallG.clear();
    const hex = (h) => parseInt(h.slice(1), 16);
    const wallQuad = (a, b, col) => w.fillStyle(col).fillPoints([a, b, { x: b.x, y: b.y - WH }, { x: a.x, y: a.y - WH }], true);
    for (let k = 0; k < N; k++) {
      for (let h = 0; h < 2; h++) {
        const col = hex(h ? Wl.stripe : Wl.base);
        wallQuad(gp(0, k + h / 2), gp(0, k + h / 2 + 0.5), Phaser.Display.Color.ValueToColor(col).darken(8).color); // left wall (darker)
        wallQuad(gp(k + h / 2, 0), gp(k + h / 2 + 0.5, 0), col);
      }
    }
    if (Wl.brick) {
      w.lineStyle(2, 0x8a3a20, 0.5);
      for (let z = 10; z < WH; z += 16) {
        w.lineBetween(gp(0, 0, z).x, gp(0, 0, z).y, gp(0, N, z).x, gp(0, N, z).y);
        w.lineBetween(gp(0, 0, z).x, gp(0, 0, z).y, gp(N, 0, z).x, gp(N, 0, z).y);
      }
    }
    const trim = hex(Wl.trim);
    const band = (z0, z1) => {
      w.fillStyle(Phaser.Display.Color.ValueToColor(trim).darken(10).color).fillPoints([gp(0, 0, z0), gp(0, N, z0), gp(0, N, z1), gp(0, 0, z1)], true);
      w.fillStyle(trim).fillPoints([gp(0, 0, z0), gp(N, 0, z0), gp(N, 0, z1), gp(0, 0, z1)], true);
    };
    band(0, 12); band(WH - 10, WH);
    // windows (right wall) and door (left wall)
    for (const k of [2, 5]) {
      const q = [gp(k + 0.15, 0, 55), gp(k + 0.85, 0, 55), gp(k + 0.85, 0, 125), gp(k + 0.15, 0, 125)];
      w.fillStyle(0x3b1f2b).fillPoints(q.map((p, i) => ({ x: p.x + (i === 0 || i === 3 ? -4 : 4), y: p.y + (i < 2 ? 4 : -4) })), true);
      w.fillStyle(0xbfe9ff).fillPoints(q, true);
      const m0 = gp(k + 0.5, 0, 55), m1 = gp(k + 0.5, 0, 125);
      w.lineStyle(4, 0x3b1f2b).lineBetween(m0.x, m0.y, m1.x, m1.y);
      w.fillStyle(0xffffff, 0.5).fillPoints([gp(k + 0.2, 0, 70), gp(k + 0.3, 0, 70), gp(k + 0.3, 0, 115), gp(k + 0.2, 0, 115)], true);
    }
    const dq = [gp(0, DOOR.ty + 0.12, 0), gp(0, DOOR.ty + 0.88, 0), gp(0, DOOR.ty + 0.88, 110), gp(0, DOOR.ty + 0.12, 110)];
    w.fillStyle(0x3b1f2b).fillPoints(dq.map((p, i) => ({ x: p.x + (i === 0 || i === 3 ? 4 : -4), y: p.y })), true);
    w.fillStyle(0x8a4e26).fillPoints(dq, true);
    w.fillStyle(0xbfe9ff).fillPoints([gp(0, DOOR.ty + 0.25, 55), gp(0, DOOR.ty + 0.75, 55), gp(0, DOOR.ty + 0.75, 95), gp(0, DOOR.ty + 0.25, 95)], true);
    // outline of walls
    w.lineStyle(4, 0x3b1f2b);
    w.strokePoints([gp(0, N, 0), gp(0, N, WH), gp(0, 0, WH), gp(N, 0, WH), gp(N, 0, 0)], false);
    w.lineBetween(gp(0, 0, 0).x, gp(0, 0, 0).y, gp(0, 0, WH).x, gp(0, 0, WH).y);

    const f = this.floorG.clear();
    for (let tx = 0; tx < N; tx++) for (let ty = 0; ty < N; ty++) {
      const col = hex((tx + ty) % 2 ? F.b : F.a);
      const pts = [gp(tx, ty), gp(tx + 1, ty), gp(tx + 1, ty + 1), gp(tx, ty + 1)];
      f.fillStyle(col).fillPoints(pts, true);
      if (F.wood) {
        f.lineStyle(1.5, hex(F.b), 0.9);
        for (let s = 1; s < 4; s++) { const a = gp(tx + s / 4, ty), b = gp(tx + s / 4, ty + 1); f.lineBetween(a.x, a.y, b.x, b.y); }
      }
    }
    f.lineStyle(4, 0x3b1f2b).strokePoints([gp(0, N), gp(N, N), gp(N, 0)], false);
    // floor edge thickness
    f.fillStyle(0x8a5432).fillPoints([gp(0, N), gp(N, N), { x: gp(N, N).x, y: gp(N, N).y + 14 }, { x: gp(0, N).x, y: gp(0, N).y + 14 }], true);
    f.fillStyle(0x6a3e24).fillPoints([gp(N, N), gp(N, 0), { x: gp(N, 0).x, y: gp(N, 0).y + 14 }, { x: gp(N, N).x, y: gp(N, N).y + 14 }], true);
    this.drawGrid();
  }

  drawYard() {
    if (this.yard) return;
    this.yard = true;
    const g = this.add.graphics().setDepth(0.5);
    // cobblestone path from the door to the bottom-left
    const d = gp(0, DOOR.ty + 0.5);
    for (let i = 0; i < 9; i++) {
      const x = d.x - 30 - i * 26, y = d.y + 20 + i * 16;
      g.fillStyle(0x3b1f2b).fillEllipse(x, y + 2, 34, 17);
      g.fillStyle(i % 2 ? 0xe8dcc6 : 0xd9cdb8).fillEllipse(x, y, 30, 14);
    }
    // fence along the front edges
    const fence = (a, b) => {
      for (let t = 0.04; t <= 1; t += 0.12) {
        const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t + 34;
        g.fillStyle(0x3b1f2b).fillRoundedRect(x - 5, y - 30, 10, 32, 3);
        g.fillStyle(0xfff4e0).fillRoundedRect(x - 3, y - 28, 6, 28, 2);
      }
      g.lineStyle(9, 0x3b1f2b).lineBetween(a.x, a.y + 18, b.x, b.y + 18);
      g.lineStyle(5, 0xfff4e0).lineBetween(a.x, a.y + 18, b.x, b.y + 18);
    };
    fence(gp(1.2, N + 0.6), gp(N + 0.6, N + 0.6));
    fence(gp(N + 0.6, N + 0.6), gp(N + 0.6, 1));
    // bushes & trees outside (decorative, not furniture)
    const deco = [['f_plant_palm', 50, 980, 1.05], ['f_plant_fern', 680, 820, 0.9], ['f_plant_fern', 610, 960, 0.8], ['f_plant_palm', 690, 1010, 0.95], ['f_lamp_floor', 120, 880, 0.9]];
    for (const [k, x, y, s] of deco) this.add.image(x, y, k).setOrigin(0.5, ANCHOR_Y).setScale(s).setDepth(2000 + y / 100);
    // flowers
    for (let i = 0; i < 26; i++) {
      const x = 30 + ((i * 137) % 660), y = 860 + ((i * 71) % 230);
      if (Math.abs(x - 360) < 120 && y < 1000) continue;
      const col = [0xff6f91, 0xffd54a, 0xffffff, 0xb98aff][i % 4];
      for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; g.fillStyle(col).fillCircle(x + Math.cos(a) * 5, y + Math.sin(a) * 3, 4); }
      g.fillStyle(0xffb84d).fillCircle(x, y, 3);
    }
  }

  drawGrid() {
    const g = this.gridG.clear();
    if (!this.edit) return;
    if (this.sel) {
      const t = this.sel;
      g.fillStyle(0x4cd964, 0.45).fillPoints([gp(t.tx, t.ty), gp(t.tx + 1, t.ty), gp(t.tx + 1, t.ty + 1), gp(t.tx, t.ty + 1)], true);
    }
    g.lineStyle(2, 0x3b1f2b, 0.22);
    for (let k = 0; k <= N; k++) {
      const a = gp(k, 0), b = gp(k, N), c2 = gp(0, k), d = gp(N, k);
      g.lineBetween(a.x, a.y, b.x, b.y); g.lineBetween(c2.x, c2.y, d.x, d.y);
    }
  }

  // ------------------------------------------------------------------ items
  textureFor(it) {
    const f = FURN[it.id];
    if (f.type === 'chair') return 'f_' + it.id + (it.rot >= 2 ? '_b' : '');
    return 'f_' + it.id;
  }

  syncItems() {
    const c = cafe();
    for (const [it, v] of this.views) if (!c.items.includes(it)) { v.spr.destroy(); v.ov?.destroy(); this.views.delete(it); }
    for (const it of c.items) {
      let v = this.views.get(it);
      if (!v) { v = { spr: this.add.image(0, 0, this.textureFor(it)).setOrigin(0.5, ANCHOR_Y) }; this.views.set(it, v); }
      const p = tileC(it.tx, it.ty);
      v.spr.setTexture(this.textureFor(it)).setPosition(p.x, p.y).setFlipX(it.rot % 2 === 1).setDepth(100 + (it.tx + it.ty) * 10 + 5);
      v.spr.clearTint();
      if (this.sel === it) v.spr.setTint(0xc8ffc8);
    }
    const ctr = c.items.find((x) => FURN[x.id].type === 'counter');
    if (!this.register) this.register = this.add.image(0, 0, 'f_register').setOrigin(0.5, ANCHOR_Y);
    this.register.setVisible(!!ctr);
    if (ctr) { const p = tileC(ctr.tx, ctr.ty); this.register.setPosition(p.x, p.y).setDepth(100 + (ctr.tx + ctr.ty) * 10 + 6); }
    this.refreshOverlays();
  }

  occupied(tx, ty, except) { return cafe().items.some((it) => it !== except && it.tx === tx && it.ty === ty); }
  itemAt(tx, ty) { return cafe().items.find((it) => it.tx === tx && it.ty === ty); }
  inRoom(tx, ty) { return tx >= 0 && ty >= 0 && tx < N && ty < N; }

  screenToTile(x, y) {
    const dx = (x - OX) / HWD, dy = (y - OY) / HHT;
    return { tx: Math.floor((dy + dx) / 2), ty: Math.floor((dy - dx) / 2) };
  }

  /** Point chairs toward an adjacent table automatically. */
  autoRotate(it) {
    if (FURN[it.id].type !== 'chair') return;
    const dirs = [[1, 0, 0], [0, 1, 1], [-1, 0, 2], [0, -1, 3]];
    for (const [dx, dy, r] of dirs) { const t = this.itemAt(it.tx + dx, it.ty + dy); if (t && FURN[t.id].type === 'table') { it.rot = r; return; } }
  }

  seats() {
    const out = [];
    for (const it of cafe().items) {
      if (FURN[it.id].type !== 'chair') continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const t = this.itemAt(it.tx + dx, it.ty + dy);
        if (t && FURN[t.id].type === 'table') { out.push({ chair: it, table: t }); break; }
      }
    }
    return out;
  }

  // ------------------------------------------------------------------ overlays (stove timers, counter servings)
  refreshOverlays() {
    const c = cafe();
    let counterShown = false;
    for (const it of c.items) {
      const v = this.views.get(it);
      if (!v) continue;
      const f = FURN[it.id];
      const p = tileC(it.tx, it.ty);
      let want = null;
      if (f.type === 'stove') {
        const st = stoveState(it);
        if (st === 'empty') want = { kind: 'tag', text: 'Cozinhar', color: '#4cd964' };
        else if (st === 'cooking') want = { kind: 'timer', text: fmt(stoveReadyAt(it) - Date.now()), img: CAFE_RECIPES[it.cook.r].img };
        else if (st === 'ready') want = { kind: 'ready', img: CAFE_RECIPES[it.cook.r].img };
        else want = { kind: 'spoiled' };
      } else if (f.type === 'counter' && !counterShown) {
        counterShown = true;
        want = { kind: 'serv', text: String(servingsLeft()), cash: Math.floor(c.cash || 0) };
      }
      const key = want ? JSON.stringify(want) : '';
      if (v.ovKey === key) continue;
      v.ovKey = key;
      v.ov?.destroy(); v.ov = null;
      if (!want || this.edit) continue;
      const o = this.add.container(p.x, p.y - 96 - ((it.tx + it.ty) % 2) * 26).setDepth(900);
      const T = { fontFamily: 'Arial Black, Arial', fontStyle: '900', fontSize: '17px', color: '#fff', stroke: '#3b1f2b', strokeThickness: 5 };
      if (want.kind === 'tag') {
        const g = this.add.graphics();
        g.fillStyle(0x3b1f2b).fillCircle(0, 0, 27).fillTriangle(-8, 22, 8, 22, 0, 36);
        g.fillStyle(0xffffff).fillCircle(0, 0, 23).fillTriangle(-5, 20, 5, 20, 0, 31);
        const plus = this.add.graphics();
        plus.fillStyle(0x3b1f2b).fillCircle(17, -17, 12); plus.fillStyle(0x4cd964).fillCircle(17, -17, 9.5);
        plus.fillStyle(0xffffff).fillRect(12, -18.5, 10, 3).fillRect(15.5, -22, 3, 10);
        o.add([g, this.add.image(0, 0, 'serving').setScale(0.62), plus]);
        this.tweens.add({ targets: o, scale: { from: 1, to: 1.08 }, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
      if (want.kind === 'timer') o.add([this.add.image(0, -18, want.img).setScale(0.32), this.add.rectangle(0, 14, 86, 26, 0x3b1f2b, 0.85), this.add.text(0, 14, want.text, T).setOrigin(0.5)]);
      if (want.kind === 'ready') {
        const im = this.add.image(0, -8, want.img).setScale(0.42);
        o.add([this.add.circle(0, -8, 34, 0xfff3c0).setStrokeStyle(4, 0x3b1f2b), im, this.add.text(0, 30, 'PRONTO!', { ...T, color: '#ffe27a' }).setOrigin(0.5)]);
        this.tweens.add({ targets: o, y: o.y - 8, duration: 420, yoyo: true, repeat: -1 });
      }
      if (want.kind === 'spoiled') o.add([this.add.image(0, -8, 'spoiled').setScale(0.38), this.add.text(0, 28, 'ESTRAGOU', { ...T, color: '#ff8a8a' }).setOrigin(0.5)]);
      if (want.kind === 'serv') {
        o.add([this.add.image(-18, 14, 'serving'), this.add.text(14, 14, '×' + want.text, T).setOrigin(0, 0.5)]);
        if (want.cash > 0) {
          const b = this.add.container(0, -34);
          const g = this.add.graphics();
          g.fillStyle(0x3b1f2b).fillRoundedRect(-52, -22, 104, 44, 22).fillTriangle(-8, 20, 8, 20, 0, 32);
          g.fillStyle(0xfff3c0).fillRoundedRect(-49, -19, 98, 38, 19).fillTriangle(-5, 18, 5, 18, 0, 28);
          b.add([g, this.add.image(-28, 0, 'c_coin').setScale(0.42), this.add.text(-10, 0, want.cash.toLocaleString('pt-BR'), { ...T, fontSize: '19px', color: '#3b1f2b', strokeThickness: 0 }).setOrigin(0, 0.5)]);
          o.add(b);
          this.tweens.add({ targets: b, y: -40, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        }
      }
      v.ov = o;
    }
  }

  tick1s() {
    this.refreshOverlays();
    // food on the counter spoils too (Café Mania pressure)
    const c = cafe();
    const before = c.servings.length;
    c.servings = c.servings.filter((s) => s.spoilAt > Date.now());
    if (c.servings.length !== before) { save(); bus.emit('cafeChanged'); }
    // fountain-type items trickle coins into the register live
    for (const it of c.items) { const fn = FURN[it.id]?.fn; if (fn?.coinsPerHour) c.cash = (c.cash || 0) + fn.coinsPerHour / 3600; }
    c.lastTs = Date.now();
  }

  // ------------------------------------------------------------------ customers
  update(_, delta) {
    if (this.edit) return;
    this.spawnT -= delta / 1000;
    if (this.spawnT <= 0) { this.spawnT = spawnEvery(); this.spawnCustomer(); }
  }

  spawnCustomer(vip = false) {
    const taken = new Set(this.customers.map((cu) => cu.seat.chair));
    const free = this.seats().filter((s) => !taken.has(s.chair));
    if (!free.length) return false;
    const seat = free[Math.floor(Math.random() * free.length)];
    const path = this.findPath({ tx: DOOR.tx, ty: DOOR.ty }, { tx: seat.chair.tx, ty: seat.chair.ty }, seat.chair);
    if (!path) return false;
    const k = Math.floor(Math.random() * PEOPLE_N);
    const ct = this.add.container(0, 0);
    const spr = this.add.image(0, 0, `ch${k}_f0`).setOrigin(0.5, 122 / 128).setScale(0.9);
    ct.add(spr);
    if (vip) {
      const cr = this.add.image(0, -112, 'ui_vip').setScale(0.3);
      const glow = this.add.circle(0, -60, 44, 0xfff3a0, 0.25);
      ct.addAt(glow, 0); ct.add(cr);
      this.tweens.add({ targets: cr, y: -118, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    const cu = { vip, k, ct, spr, seat, path: [{ tx: -1, ty: DOOR.ty }, ...path], i: 0, view: 'f', flip: false };
    this.customers.push(cu);
    this.placeCustomer(cu, -1, DOOR.ty);
    ct.setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: ct, scale: 1, alpha: 1, duration: 260, ease: 'Back.Out' });
    this.walk(cu, () => this.sit(cu));
    return true;
  }

  placeCustomer(cu, fx, fy) {
    const p = tileC(fx, fy);
    cu.ct.setPosition(p.x, p.y).setDepth(100 + (fx + fy) * 10 + 6);
  }

  /** Iso facing from a grid step: +x → front, +y → front mirrored, −x → back, −y → back mirrored. */
  face(cu, dx, dy) {
    if (dx > 0) { cu.view = 'f'; cu.flip = false; } else if (dy > 0) { cu.view = 'f'; cu.flip = true; }
    else if (dx < 0) { cu.view = 'b'; cu.flip = false; } else if (dy < 0) { cu.view = 'b'; cu.flip = true; }
    cu.spr.setFlipX(cu.flip);
  }

  walk(cu, done) {
    if (!cu.ct.active) return;
    if (cu.i >= cu.path.length - 1) return done();
    const a = cu.path[cu.i], b = cu.path[cu.i + 1];
    this.face(cu, b.tx - a.tx, b.ty - a.ty);
    const prog = { t: 0 };
    this.tweens.add({
      targets: prog, t: 1, duration: 440,
      onUpdate: () => {
        if (!cu.ct.active) return;
        const fx = a.tx + (b.tx - a.tx) * prog.t, fy = a.ty + (b.ty - a.ty) * prog.t;
        this.placeCustomer(cu, fx, fy);
        const fr = Math.floor(prog.t * 4) % 4;
        cu.spr.setTexture(`ch${cu.k}_${cu.view}${fr}`);
        cu.spr.y = -Math.abs(Math.sin(prog.t * Math.PI * 2)) * 3;
      },
      onComplete: () => { cu.i++; this.walk(cu, done); },
    });
  }

  sit(cu) {
    if (!cu.ct.active) return;
    const ch = cu.seat.chair;
    this.face(cu, ...[[1, 0], [0, 1], [-1, 0], [0, -1]][ch.rot % 4]);
    cu.spr.setTexture(`ch${cu.k}_${cu.view}s`).setY(-16);
    const base = 100 + (ch.tx + ch.ty) * 10;
    cu.ct.setDepth(cu.view === 'f' ? base + 7 : base + 4); // back-facing → chair backrest is in front of them
    this.tweens.add({ targets: cu.spr, scaleY: { from: 0.8, to: 0.9 }, duration: 180, ease: 'Back.Out' });
    const c = cafe();
    const sv = c.servings.find((s) => s.n > 0);
    const tp = tileC(cu.seat.table.tx, cu.seat.table.ty);
    if (!sv) { // nothing to eat → unhappy, popularity drops (−0.3 in the original, ×3 here for a small café)
      const bub = this.fxAdd(this.add.container(cu.ct.x, cu.ct.y - 118).setDepth(950));
      const g = this.add.graphics();
      g.fillStyle(0x3b1f2b).fillRoundedRect(-30, -24, 60, 46, 14).fillTriangle(-8, 20, 8, 20, 0, 32);
      g.fillStyle(0xffffff).fillRoundedRect(-27, -21, 54, 40, 12).fillTriangle(-5, 18, 5, 18, 0, 27);
      bub.add([g, this.add.image(-6, -1, 'serving').setScale(0.6), this.add.text(18, -2, '!', { fontFamily: 'Arial Black', fontSize: '26px', color: '#e0284c' }).setOrigin(0.5)]);
      bub.setScale(0); this.tweens.add({ targets: bub, scale: 1, duration: 300, ease: 'Back.Out' });
      c.pop = Math.max(5, popularity() - 0.9); save();
      this.time.delayedCall(2600, () => { bub.destroy(); this.leave(cu); });
      return;
    }
    sv.n--; if (!sv.n) c.servings.splice(c.servings.indexOf(sv), 1);
    save(); bus.emit('cafeChanged');
    const R = CAFE_RECIPES[sv.r];
    const dish = this.fxAdd(this.add.image(tp.x, tp.y - 54, R.img).setScale(0).setDepth(100 + (cu.seat.table.tx + cu.seat.table.ty) * 10 + 8));
    this.tweens.add({ targets: dish, scale: 0.3, duration: 320, ease: 'Back.Out' });
    // eating: little nod; dish shrinks bite by bite
    this.tweens.add({ targets: cu.spr, y: -13, duration: 260, yoyo: true, repeat: 8, ease: 'Sine.InOut' });
    this.tweens.add({ targets: dish, scale: 0.16, duration: 4800, ease: 'Linear', delay: 400 });
    this.time.delayedCall(5000, () => {
      dish.destroy();
      c.pop = Math.min(105, popularity() + 0.3); save();
      const pay = Math.round(R.coins * (1 + beauty() / 60) * (cu.vip ? 3.5 : 1));
      bus.emit('cafeServed', { vip: cu.vip });
      this.heart(cu.ct.x, cu.ct.y - 110);
      this.dropCoin(tp.x, tp.y - 60, pay);
      this.leave(cu);
    });
  }

  heart(x, y) {
    const h = this.fxAdd(this.add.image(x, y, 'ui_pop').setScale(0).setDepth(955));
    this.tweens.add({ targets: h, scale: 0.32, duration: 250, ease: 'Back.Out' });
    this.tweens.add({ targets: h, y: y - 40, alpha: 0, delay: 500, duration: 600, onComplete: () => h.destroy() });
  }

  dropCoin(x, y, amount) {
    const coin = this.add.image(x, y, 'c_coin').setScale(0.5).setDepth(960).setInteractive({ useHandCursor: true });
    const txt = this.add.text(x, y - 34, '+' + amount, { fontFamily: 'Arial Black', fontSize: '22px', color: '#ffe27a', stroke: '#3b1f2b', strokeThickness: 6 }).setOrigin(0.5).setDepth(961);
    // pop out in an arc and bounce on the table, then idle-bob
    const tx = x + Phaser.Math.Between(-30, 30);
    this.tweens.add({ targets: coin, x: tx, duration: 520, ease: 'Linear' });
    this.tweens.add({ targets: coin, y: y - 50, duration: 220, ease: 'Quad.Out', yoyo: true, onComplete: () => {
      this.tweens.add({ targets: coin, y: y - 12, duration: 160, ease: 'Quad.Out', yoyo: true });
    } });
    this.tweens.add({ targets: coin, angle: 360, duration: 520 });
    txt.setScale(0); this.tweens.add({ targets: txt, scale: 1, duration: 300, ease: 'Back.Out' });
    let done = false;
    const pend = { amount, coin, txt };
    (this.pending ||= []).push(pend);
    const collect = () => {
      if (done || !coin.active) return; done = true;
      this.pending = this.pending.filter((p) => p !== pend);
      sfx.coin();
      this.tweens.killTweensOf([coin, txt]);
      // fly to the coin counter (top bar) along a curve
      const wp = this.cameras.main.getWorldPoint(470, 36);
      const sx = coin.x, sy = coin.y, ex = wp.x, ey = wp.y, cx = (sx + ex) / 2 + 120, cy = Math.min(sy, ey) - 80;
      const t = { v: 0 };
      this.tweens.add({ targets: t, v: 1, duration: 620, ease: 'Cubic.In',
        onUpdate: () => { const u = t.v; coin.setPosition((1 - u) ** 2 * sx + 2 * (1 - u) * u * cx + u * u * ex, (1 - u) ** 2 * sy + 2 * (1 - u) * u * cy + u * u * ey).setScale(0.5 - u * 0.2); },
        onComplete: () => { coin.destroy(); bus.emit('earn', amount); bus.emit('coinLanded'); } });
      this.tweens.add({ targets: txt, y: txt.y - 30, alpha: 0, duration: 400, onComplete: () => txt.destroy() });
    };
    coin.on('pointerdown', (p, lx, ly, ev) => { ev?.stopPropagation?.(); collect(); });
    this.time.delayedCall(9000, collect); // auto-collect so idle players still earn
  }

  leave(cu) {
    if (!cu.ct.active) return;
    cu.spr.setY(0).setScale(0.9);
    const back = this.findPath({ tx: cu.seat.chair.tx, ty: cu.seat.chair.ty }, { tx: DOOR.tx, ty: DOOR.ty }, cu.seat.chair) || [];
    cu.path = [{ tx: cu.seat.chair.tx, ty: cu.seat.chair.ty }, ...back.slice(1), { tx: -1, ty: DOOR.ty }];
    cu.i = 0;
    this.walk(cu, () => {
      this.tweens.add({ targets: cu.ct, alpha: 0, scale: 0.3, duration: 220, onComplete: () => cu.ct.destroy() });
      this.customers = this.customers.filter((x) => x !== cu);
    });
  }

  /** BFS on the grid; furniture blocks except the destination chair. */
  findPath(from, to, allow) {
    const key = (t) => t.tx + ',' + t.ty;
    const blocked = (tx, ty) => { const it = this.itemAt(tx, ty); return it && it !== allow; };
    const q = [from], prev = new Map([[key(from), null]]);
    while (q.length) {
      const cur = q.shift();
      if (cur.tx === to.tx && cur.ty === to.ty) {
        const path = []; let k = key(cur), t = cur;
        while (t) { path.unshift(t); const pk = prev.get(k); t = pk; k = pk && key(pk); }
        return path;
      }
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const n = { tx: cur.tx + dx, ty: cur.ty + dy };
        if (!this.inRoom(n.tx, n.ty) || prev.has(key(n))) continue;
        if (blocked(n.tx, n.ty) && !(n.tx === to.tx && n.ty === to.ty)) continue;
        prev.set(key(n), cur); q.push(n);
      }
    }
    return null;
  }

  clearCustomers() {
    (this.pending || []).forEach((p) => { bus.emit('earn', p.amount); p.coin.destroy(); p.txt.destroy(); }); this.pending = [];
    this.customers.forEach((cu) => cu.ct.destroy()); this.customers = [];
    (this.fx || []).forEach((o) => o.active && o.destroy()); this.fx = [];
    this.tweens.killAll(); this.time.removeAllEvents();
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick1s() });
  }
  fxAdd(o) { (this.fx ||= []).push(o); return o; }

  // ------------------------------------------------------------------ input: stoves (play) / decorate (edit)
  onDown(p) {
    const it = this.pick(p.worldX, p.worldY);
    if (!this.edit) {
      if (it && FURN[it.id].type === 'stove') bus.emit('stoveTap', it);
      if (it && FURN[it.id].type === 'counter') bus.emit('counterTap', it);
      return;
    }
    if (it) { this.select(it); this.drag = { it, moved: false }; return; }
    this.select(null);
  }

  /** Hit-test furniture by sprite bounds (front-most wins), falling back to the floor tile. */
  pick(x, y) {
    let best = null, bd = -1;
    for (const [it, v] of this.views) {
      const b = v.spr.getBounds();
      const inner = new Phaser.Geom.Rectangle(b.x + b.width * 0.15, b.y + b.height * 0.2, b.width * 0.7, b.height * 0.8);
      if (inner.contains(x, y) && v.spr.depth > bd) { best = it; bd = v.spr.depth; }
      if (v.ov && v.ov.getBounds().contains(x, y) && 5000 > bd) { best = it; bd = 5000; }
    }
    if (best) return best;
    const t = this.screenToTile(x, y);
    return this.itemAt(t.tx, t.ty);
  }

  onMove(p) {
    if (!this.edit || !this.drag || !p.isDown) return;
    const t = this.screenToTile(p.worldX, p.worldY + 20);
    const it = this.drag.it;
    if (!this.inRoom(t.tx, t.ty) || (t.tx === it.tx && t.ty === it.ty)) return;
    this.drag.moved = true;
    const v = this.views.get(it);
    const ok = !this.occupied(t.tx, t.ty, it);
    const c = tileC(t.tx, t.ty);
    v.spr.setPosition(c.x, c.y).setDepth(2000).setTint(ok ? 0xc8ffc8 : 0xff9a9a);
    this.drag.to = { ...t, ok };
  }

  onUp() {
    if (!this.edit || !this.drag) return;
    const { it, to } = this.drag;
    this.drag = null;
    if (to?.ok) { it.tx = to.tx; it.ty = to.ty; this.autoRotate(it); this.neighborsRotate(it); save(); sfx.land(1); bus.emit('cafeChanged'); }
    this.syncItems();
    this.drawGrid();
    if (to?.ok) this.popItem(it);
  }

  popItem(it) {
    const v = this.views.get(it); if (!v) return;
    v.spr.setScale(1.18, 0.78);
    this.tweens.add({ targets: v.spr, scaleX: 1, scaleY: 1, duration: 380, ease: 'Back.Out' });
    for (let i = 0; i < 6; i++) {
      const s = this.add.image(v.spr.x, v.spr.y - 30, 'ui_beauty').setScale(0.12).setDepth(3000);
      const a = (i / 6) * Math.PI * 2;
      this.tweens.add({ targets: s, x: s.x + Math.cos(a) * 60, y: s.y + Math.sin(a) * 34 - 20, scale: 0, angle: 180, duration: 520, ease: 'Quad.Out', onComplete: () => s.destroy() });
    }
  }

  neighborsRotate(it) {
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const n = this.itemAt(it.tx + dx, it.ty + dy); if (n) this.autoRotate(n); }
  }

  select(it) {
    this.sel = it;
    this.syncItems();
    this.drawGrid();
    bus.emit('cafeSelect', it);
  }

  setEdit(on) {
    this.edit = on;
    if (on) this.clearCustomers();
    this.select(null);
    this.drawGrid();
    for (const v of this.views.values()) { v.ovKey = null; }
    this.refreshOverlays();
  }

  /** Put a newly bought / stored item in the first free tile near the middle and select it. */
  placeNew(id) {
    const order = [];
    for (let tx = 0; tx < N; tx++) for (let ty = 0; ty < N; ty++) order.push({ tx, ty, d: Math.abs(tx - 4) + Math.abs(ty - 4) });
    order.sort((a, b) => a.d - b.d);
    const spot = order.find((o) => !this.occupied(o.tx, o.ty) && !(o.tx === DOOR.tx && o.ty === DOOR.ty));
    if (!spot) return false;
    const it = { id, tx: spot.tx, ty: spot.ty, rot: 0 };
    cafe().items.push(it);
    this.autoRotate(it);
    save();
    this.syncItems();
    this.select(it);
    this.popItem(it);
    sfx.cash();
    return true;
  }

  rotateSel() {
    const it = this.sel; if (!it) return;
    it.rot = FURN[it.id].type === 'chair' ? (it.rot + 1) % 4 : (it.rot + 1) % 2;
    save(); this.syncItems(); sfx.tap(); this.popItem(it);
  }

  storeSel() {
    const it = this.sel; if (!it) return;
    const c = cafe();
    c.items = c.items.filter((x) => x !== it);
    c.inv[it.id] = (c.inv[it.id] || 0) + 1;
    save(); this.select(null); this.syncItems(); bus.emit('cafeChanged');
  }
}

function fmt(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`;
}
