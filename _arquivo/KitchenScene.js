// Chef Blocos — core puzzle scene.
// Drag ingredient pieces onto the 8x8 counter (block puzzle), full rows/cols get COOKED,
// cooked ingredients fly to customer order tickets (kitchen rush), multi-line clears grant
// special pieces (match-3 specials), levels have move limits (saga structure).
import * as Phaser from 'phaser';
import { bus } from './bus.js';
import { N, ING, canPlace, linesAfter, placeAndResolve, fitsAnywhere, shapeSize, rng } from './logic.js';
import { makeLevel, makeTray } from './levels.js';
import { sfx } from './sfx.js';

export const W = 720, H = 1280;
const CELL = 72;
const BX = (W - CELL * N) / 2, BY = 430;
const TRAY_Y = 1106, TRAY_X = [138, 360, 582], TRAY_SCALE = 0.52;
const TICKET_Y = 308, TICKET_X = [124, 360, 596], TICKET_W = 218, TICKET_H = 196;
const LIFT = 150; // dragged piece floats above the finger

const PRAISE = ['', '', 'Delícia!', 'Divino!', 'MASTER CHEF!'];

export class KitchenScene extends Phaser.Scene {
  constructor() { super('Kitchen'); }

  preload() {
    const s = (k, w, h = w) => this.load.svg(k, `sprites/${k}.svg`, { width: w, height: h });
    for (let i = 0; i < 6; i++) { s('ing' + i, 128); s('tile' + i, 96); }
    ['plate', 'fire', 'bomb'].forEach((k) => s(k, 96));
    for (let i = 0; i < 7; i++) s('dish' + i, 128);
    for (let k = 0; k < 12; k++) for (const m of ['happy', 'ok', 'angry']) s(`cust${k}_${m}`, 128);
    ['coin', 'star', 'heart'].forEach((k) => s(k, 64));
  }

  create() {
    this.state = 'idle';
    this.drawKitchen();
    this.boardLayer = this.add.container(0, 0).setDepth(5);
    this.ghostG = this.add.graphics().setDepth(6);
    this.hiliteG = this.add.graphics().setDepth(7);
    this.fxLayer = this.add.container(0, 0).setDepth(50);

    const T = (x, y, size, color = '#fff', stroke = 8) => this.add.text(x, y, '', {
      fontFamily: 'Arial Black, Arial', fontSize: size + 'px', color, stroke: '#3b1f2b', strokeThickness: stroke,
    }).setOrigin(0.5).setDepth(40);
    this.levelText = T(150, 128, 34, '#fff');
    this.tagText = T(150, 166, 20, '#ff5a7a', 6);
    this.movesText = T(W - 112, 136, 54, '#ffd34d');
    this.add.text(W - 112, 180, 'JOGADAS', { fontFamily: 'Arial Black', fontSize: '18px', color: '#fff' }).setOrigin(0.5).setDepth(40);
    this.queueText = T(W / 2, 140, 24, '#fff', 6);
    this.praise = T(W / 2, BY + CELL * 4, 72, '#ffd34d', 12).setAlpha(0);

    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.on('pointermove', (p) => this.onMove(p));
    this.input.on('pointerup', (p) => this.onUp(p));

    if (import.meta.env.DEV) window.__scene = this;
    bus.emit('ready', this);
  }

  // ------------------------------------------------------------------ static art
  drawKitchen() {
    const g = this.add.graphics().setDepth(0);
    // wall: warm wallpaper stripes
    g.fillStyle(0xffe3c2, 1).fillRect(0, 0, W, 410);
    for (let x = 0; x < W; x += 48) g.fillStyle(0xffd2a8, 1).fillRect(x, 0, 24, 410);
    // hanging header board
    g.fillStyle(0x3b1f2b, 1).fillRoundedRect(14, 88, W - 28, 108, 24);
    g.fillStyle(0x6b3a8a, 1).fillRoundedRect(20, 92, W - 40, 98, 20);
    g.fillStyle(0xffffff, 0.12).fillRoundedRect(30, 98, W - 60, 30, 14);
    // moves badge
    g.fillStyle(0x3b1f2b, 1).fillCircle(W - 112, 146, 58);
    g.fillStyle(0xff6f91, 1).fillCircle(W - 112, 142, 52);
    g.fillStyle(0xffffff, 0.2).fillEllipse(W - 124, 118, 50, 20);
    // checkered kitchen floor
    for (let y = 410; y < H; y += 60) for (let x = 0; x < W; x += 60) {
      g.fillStyle(((x + y) / 60) % 2 ? 0x8a5ab8 : 0x7a4aa8, 1).fillRect(x, y, 60, 60);
    }
    // counter (board frame)
    const fx = BX - 18, fy = BY - 18, fw = CELL * N + 36, fh = CELL * N + 36;
    g.fillStyle(0x000000, 0.3).fillRoundedRect(fx, fy + 12, fw, fh, 30);
    g.fillStyle(0x3b1f2b, 1).fillRoundedRect(fx - 4, fy - 4, fw + 8, fh + 8, 32);
    g.fillStyle(0xc67a48, 1).fillRoundedRect(fx, fy, fw, fh, 28);
    g.fillStyle(0xe3a070, 1).fillRoundedRect(fx + 6, fy + 4, fw - 12, 12, 6);
    // cells
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      g.fillStyle((r + c) % 2 ? 0x8a4a26 : 0x7d4220, 1).fillRoundedRect(BX + c * CELL + 3, BY + r * CELL + 3, CELL - 6, CELL - 6, 12);
    }
    // tray shelf
    g.fillStyle(0x3b1f2b, 1).fillRoundedRect(20, TRAY_Y - 82, W - 40, 164, 30);
    g.fillStyle(0x5b3a8a, 1).fillRoundedRect(24, TRAY_Y - 78, W - 48, 156, 26);
    TRAY_X.forEach((x) => g.fillStyle(0x000000, 0.18).fillCircle(x, TRAY_Y, 66));
  }

  // ------------------------------------------------------------------ level lifecycle
  startLevel(n) {
    this.clearAll();
    this.L = makeLevel(n);
    this.r = rng(this.L.seed + Math.floor(Math.random() * 1e6));
    this.grid = this.L.grid.map((row) => row.map((c) => (c ? { ...c } : null)));
    this.cellGO = Array.from({ length: N }, () => Array(N).fill(null));
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (this.grid[r][c]) this.cellGO[r][c] = this.makeBlock(this.grid[r][c], r, c, 0);
    this.moves = this.L.moves;
    this.queue = this.L.orders.map((o, i) => ({ ...o, left: { ...o.need }, shown: { ...o.need }, id: i, arrivedAt: 0, skin: (n * 3 + i * 5) % 12 }));
    this.tickets = [null, null, null];
    this.combo = 0;
    this.movesUsed = 0;
    this.continues = 0;
    this.coinsRun = 0;
    this.pendingSpecial = null;
    this.hammerMode = false;
    for (let i = 0; i < 3; i++) this.fillTicket(i, true);
    this.tray = makeTray(this.r, this.grid, this.L, this.needLeft());
    this.renderTray();
    this.levelText.setText(`FASE ${n}`);
    this.tagText.setText(this.L.tag === 'dificil' ? '🔥 DIFÍCIL' : this.L.tag === 'muito-dificil' ? '💀 MUITO DIFÍCIL' : '');
    this.updateHud();
    this.hint?.destroy();
    if (n === 1) {
      this.hint = this.add.text(W / 2, BY + CELL * 4, 'Arraste as peças para o balcão 👇\nComplete uma LINHA ou COLUNA\npara COZINHAR!', {
        fontFamily: 'Arial Black', fontSize: '30px', color: '#fff', align: 'center', stroke: '#3b1f2b', strokeThickness: 8,
      }).setOrigin(0.5).setDepth(45);
      this.tweens.add({ targets: this.hint, scale: 1.05, duration: 600, yoyo: true, repeat: -1 });
    }
    this.state = 'play';
    sfx.rush();
  }

  clearAll() {
    this.tweens.killAll();
    this.boardLayer.removeAll(true);
    this.fxLayer.removeAll(true);
    this.trayGO?.forEach((t) => t?.destroy());
    this.ticketGO?.forEach((t) => t?.destroy());
    this.ghostG.clear(); this.hiliteG.clear();
    this.trayGO = [null, null, null];
    this.ticketGO = [null, null, null];
    this.drag = null;
  }

  needLeft() {
    const nl = {};
    this.tickets.forEach((o) => { if (o) for (const k in o.left) nl[k] = (nl[k] || 0) + Math.max(0, o.left[k]); });
    return nl;
  }

  // ------------------------------------------------------------------ blocks
  makeBlock(cell, r, c, delay = 0) {
    const x = BX + c * CELL + CELL / 2, y = BY + r * CELL + CELL / 2;
    const go = this.add.container(x, y);
    if (cell.kind === 'plate') {
      go.add(this.add.image(0, 0, 'plate').setDisplaySize(CELL - 2, CELL - 2));
    } else if (cell.kind === 'special') {
      go.add(this.add.image(0, 0, cell.special || 'fire').setDisplaySize(CELL - 2, CELL - 2));
    } else {
      go.add(this.add.image(0, 0, 'tile' + cell.ing).setDisplaySize(CELL - 2, CELL - 2));
      go.add(this.add.image(0, -2, 'ing' + cell.ing).setDisplaySize(CELL * 0.72, CELL * 0.72));
    }
    this.boardLayer.add(go);
    go.setScale(0);
    this.tweens.add({ targets: go, scale: 1, duration: 180, delay, ease: 'Back.easeOut' });
    return go;
  }

  pieceGO(piece, cell) {
    const go = this.add.container(0, 0);
    const { rows, cols } = shapeSize(piece.cells);
    for (const [dr, dc] of piece.cells) {
      const x = dc * cell + cell / 2 - (cols * cell) / 2, y = dr * cell + cell / 2 - (rows * cell) / 2;
      if (piece.special) go.add(this.add.image(x, y, piece.special).setDisplaySize(cell - 2, cell - 2));
      else {
        go.add(this.add.image(x, y, 'tile' + piece.ing).setDisplaySize(cell - 2, cell - 2));
        go.add(this.add.image(x, y - 1, 'ing' + piece.ing).setDisplaySize(cell * 0.72, cell * 0.72));
      }
    }
    return go;
  }

  renderTray() {
    this.trayGO.forEach((t) => t?.destroy());
    this.trayGO = this.tray.map((p, i) => {
      if (!p) return null;
      const go = this.pieceGO(p, CELL).setPosition(TRAY_X[i], TRAY_Y).setDepth(20).setScale(0);
      const fits = fitsAnywhere(this.grid, p.cells);
      go.setAlpha(fits ? 1 : 0.4);
      this.tweens.add({ targets: go, scale: TRAY_SCALE, duration: 220, delay: i * 70, ease: 'Back.easeOut' });
      return go;
    });
  }

  refreshTrayFit() {
    this.tray.forEach((p, i) => { if (p && this.trayGO[i]) this.trayGO[i].setAlpha(fitsAnywhere(this.grid, p.cells) ? 1 : 0.4); });
  }

  // ------------------------------------------------------------------ tickets (orders)
  fillTicket(i, instant = false) {
    this.ticketGO[i]?.destroy();
    this.ticketGO[i] = null;
    this.tickets[i] = this.queue.shift() || null;
    const o = this.tickets[i];
    if (!o) { this.updateHud(); return; }
    o.arrivedAt = this.movesUsed;
    const go = this.add.container(TICKET_X[i], TICKET_Y).setDepth(10);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.25).fillRoundedRect(-TICKET_W / 2, -TICKET_H / 2 + 8, TICKET_W, TICKET_H, 22);
    g.fillStyle(0x3b1f2b, 1).fillRoundedRect(-TICKET_W / 2 - 3, -TICKET_H / 2 - 3, TICKET_W + 6, TICKET_H + 6, 24);
    g.fillStyle(0xfffaf0, 1).fillRoundedRect(-TICKET_W / 2, -TICKET_H / 2, TICKET_W, TICKET_H, 22);
    g.fillStyle(0xffe3c2, 1).fillRoundedRect(-TICKET_W / 2, -TICKET_H / 2, TICKET_W, 84, { tl: 22, tr: 22, bl: 0, br: 0 });
    // zig-zag paper edge
    for (let x = -TICKET_W / 2 + 8; x < TICKET_W / 2 - 8; x += 16) g.fillStyle(0xe8d8c0, 1).fillTriangle(x, -TICKET_H / 2 + 84, x + 16, -TICKET_H / 2 + 84, x + 8, -TICKET_H / 2 + 92);
    const face = this.add.image(-44, -TICKET_H / 2 + 44, `cust${o.skin}_happy`).setDisplaySize(88, 88);
    const dish = this.add.image(52, -TICKET_H / 2 + 44, 'dish' + Math.max(0, ['🥗', '🍕', '🥪', '🍔', '🌮', '🍣', '🐟'].indexOf(o.dish))).setDisplaySize(76, 76);
    const bubble = this.add.graphics();
    bubble.fillStyle(0xffffff, 1).fillCircle(52, -TICKET_H / 2 + 44, 42);
    bubble.lineStyle(4, 0x3b1f2b, 1).strokeCircle(52, -TICKET_H / 2 + 44, 42);
    go.add([g, bubble, dish, face]);
    o.faceImg = face;
    o.rowsGO = {};
    const keys = Object.keys(o.need);
    keys.forEach((k, j) => {
      const y = -TICKET_H / 2 + 116 + j * 38 - (keys.length - 1) * 6;
      const icon = this.add.image(-50, y, 'ing' + k).setDisplaySize(40, 40);
      const txt = this.add.text(14, y, '', { fontFamily: 'Arial Black', fontSize: '30px', color: '#3b1f2b' }).setOrigin(0.5);
      go.add([icon, txt]);
      o.rowsGO[k] = { icon, txt };
    });
    o.go = go;
    this.ticketGO[i] = go;
    this.refreshTicket(o);
    if (!instant) {
      go.x = W + 200;
      this.tweens.add({ targets: go, x: TICKET_X[i], duration: 420, ease: 'Back.easeOut' });
    } else {
      go.setScale(0);
      this.tweens.add({ targets: go, scale: 1, duration: 300, delay: i * 90, ease: 'Back.easeOut' });
    }
    this.updateHud();
  }

  refreshTicket(o) {
    for (const k in o.rowsGO) {
      const left = Math.max(0, o.shown[k]);
      o.rowsGO[k].txt.setText(left > 0 ? `x${left}` : '✔').setColor(left > 0 ? '#3b1f2b' : '#2fa043');
      o.rowsGO[k].icon.setAlpha(left > 0 ? 1 : 0.45);
    }
  }

  mood(o) {
    const waited = this.movesUsed - o.arrivedAt;
    return waited < 7 ? 'happy' : waited < 13 ? 'ok' : 'angry';
  }

  updateMoods() {
    this.tickets.forEach((o) => { if (o && !o.done) o.faceImg.setTexture(`cust${o.skin}_${this.mood(o)}`); });
  }

  // ------------------------------------------------------------------ input / drag
  slotAt(x, y) {
    for (let i = 0; i < 3; i++) if (this.tray[i] && Math.abs(x - TRAY_X[i]) < 110 && Math.abs(y - TRAY_Y) < 90) return i;
    return -1;
  }

  onDown(p) {
    if (this.state !== 'play') return;
    if (this.hammerMode) return this.useHammerAt(p.worldX, p.worldY);
    const i = this.slotAt(p.worldX, p.worldY);
    if (i < 0) return;
    const go = this.trayGO[i];
    this.tweens.killTweensOf(go);
    go.setDepth(60);
    this.tweens.add({ targets: go, scale: 1, duration: 120, ease: 'Quad.easeOut' });
    this.drag = { i, go, piece: this.tray[i] };
    sfx.tap();
    this.onMove(p);
  }

  dragCell(p) {
    const { rows, cols } = shapeSize(this.drag.piece.cells);
    const cx = p.worldX, cy = p.worldY - LIFT;
    const c0 = Math.round((cx - BX) / CELL - cols / 2);
    const r0 = Math.round((cy - BY) / CELL - rows / 2);
    return { r0, c0, cx, cy };
  }

  onMove(p) {
    if (!this.drag) return;
    const { r0, c0, cx, cy } = this.dragCell(p);
    this.drag.go.setPosition(cx, cy);
    this.ghostG.clear(); this.hiliteG.clear();
    const piece = this.drag.piece;
    if (canPlace(this.grid, piece.cells, r0, c0)) {
      this.drag.target = { r0, c0 };
      const col = piece.special ? 0xffd34d : ING[piece.ing].c;
      for (const [dr, dc] of piece.cells) this.ghostG.fillStyle(col, 0.45).fillRoundedRect(BX + (c0 + dc) * CELL + 4, BY + (r0 + dr) * CELL + 4, CELL - 8, CELL - 8, 12);
      const { rows, cols } = linesAfter(this.grid, piece.cells, r0, c0);
      this.hiliteG.fillStyle(0xffffff, 0.35);
      rows.forEach((r) => this.hiliteG.fillRoundedRect(BX, BY + r * CELL, CELL * N, CELL, 14));
      cols.forEach((c) => this.hiliteG.fillRoundedRect(BX + c * CELL, BY, CELL, CELL * N, 14));
    } else this.drag.target = null;
  }

  onUp() {
    if (!this.drag) return;
    const { i, go, piece, target } = this.drag;
    this.drag = null;
    this.ghostG.clear(); this.hiliteG.clear();
    if (!target) {
      go.setDepth(20);
      this.tweens.add({ targets: go, x: TRAY_X[i], y: TRAY_Y, scale: TRAY_SCALE, duration: 200, ease: 'Quad.easeOut' });
      return;
    }
    go.destroy();
    this.trayGO[i] = null;
    this.tray[i] = null;
    this.placePiece(piece, target.r0, target.c0);
  }

  // ------------------------------------------------------------------ core move
  placePiece(piece, r0, c0) {
    const res = placeAndResolve(this.grid, piece, r0, c0);
    sfx.land(0);
    // spawn visuals for placed cells (the ones still on the grid after resolve are real blocks)
    for (const [r, c] of res.placed) this.cellGO[r][c] = this.makeBlock({ ing: piece.ing, kind: piece.special ? 'special' : 'ing', special: piece.special }, r, c);
    this.moves--;
    this.movesUsed++;

    if (res.cleared.length) this.cook(res.cleared, res.lines, piece.special);
    else this.combo = 0;

    if (res.lines >= 3 || (piece.special && res.cleared.length >= 12)) this.pendingSpecial = 'bomb';
    else if (res.lines === 2 && this.pendingSpecial !== 'bomb') this.pendingSpecial = 'fire';

    if (this.tray.every((t) => !t)) {
      this.tray = makeTray(this.r, this.grid, this.L, this.needLeft(), this.pendingSpecial);
      if (this.pendingSpecial) this.flashPraise(this.pendingSpecial === 'bomb' ? '💥 BOMBA!' : '🔥 PIMENTA!', '#ff9a4a');
      this.pendingSpecial = null;
      this.time.delayedCall(160, () => this.renderTray());
    } else this.refreshTrayFit();

    this.updateMoods();
    this.updateHud();
    this.time.delayedCall(700, () => this.checkEnd());
  }

  cook(cleared, lines, special) {
    if (this.hint) { this.hint.destroy(); this.hint = null; }
    this.combo++;
    const shake = Math.min(0.02, 0.004 * (lines + (special ? 2 : 0)));
    this.cameras.main.shake(140 + lines * 40, shake);
    sfx.box(this.combo);
    if (lines >= 2 || special) this.flashPraise(PRAISE[Math.min(4, lines)] || '🔥 PEGOU FOGO!', '#ffd34d');
    if (this.combo >= 2) this.floatText(W / 2, BY - 30, `COMBO x${this.combo}`, '#ff6f91', 40);

    cleared.forEach(({ r, c, cell }, idx) => {
      const go = this.cellGO[r][c];
      this.cellGO[r][c] = null;
      if (!go) return;
      const delay = idx * 18;
      // flash + pop
      this.tweens.add({ targets: go, scale: 1.25, duration: 90, delay, yoyo: true });
      if (cell.kind !== 'ing') {
        this.tweens.add({ targets: go, alpha: 0, scale: 0, delay: delay + 180, duration: 200, onComplete: () => go.destroy() });
        return;
      }
      const target = this.assign(cell.ing);
      if (target) {
        // ingredient flies to the order ticket
        const tgt = target.rowsGO[cell.ing].icon;
        const tx = target.go.x + tgt.x, ty = target.go.y + tgt.y;
        this.tweens.add({
          targets: go, x: tx, y: ty, scale: 0.45, delay: delay + 180, duration: 420, ease: 'Cubic.easeIn',
          onComplete: () => {
            go.destroy();
            target.shown[cell.ing]--;
            this.refreshTicket(target);
            this.tweens.add({ targets: target.go, scaleX: 1.05, scaleY: 0.96, duration: 60, yoyo: true });
            sfx.land(2);
            if (!target.done && Object.values(target.shown).every((v) => v <= 0)) this.serve(target);
          },
        });
      } else {
        // not needed → becomes a coin
        this.coinsRun += 1;
        this.tweens.add({ targets: go, y: go.y - 60, alpha: 0, scale: 0.4, delay: delay + 180, duration: 400, onComplete: () => go.destroy() });
      }
    });
  }

  /** Data-side: reserve this ingredient for the first visible order that needs it. */
  assign(ing) {
    for (const o of this.tickets) if (o && !o.done && (o.left[ing] || 0) > 0) { o.left[ing]--; return o; }
    return null;
  }

  serve(o) {
    o.done = true;
    const i = this.tickets.indexOf(o);
    const m = this.mood(o);
    const tip = m === 'happy' ? 15 : m === 'ok' ? 8 : 3;
    this.coinsRun += tip;
    o.faceImg.setTexture(`cust${o.skin}_happy`);
    sfx.cash();
    this.floatText(o.go.x, o.go.y - 120, `+${tip} gorjeta`, '#ffd34d', 30);
    this.burst(o.go.x, o.go.y, 0xffd34d);
    const stamp = this.add.text(0, 10, 'SERVIDO!', { fontFamily: 'Arial Black', fontSize: '34px', color: '#2fa043', stroke: '#fff', strokeThickness: 8 }).setOrigin(0.5).setAngle(-14).setScale(2).setAlpha(0);
    o.go.add(stamp);
    this.tweens.add({ targets: stamp, scale: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' });
    bus.emit('served', { tip });
    this.tweens.add({
      targets: o.go, x: -260, delay: 650, duration: 380, ease: 'Back.easeIn',
      onComplete: () => { if (this.tickets[i] === o) this.fillTicket(i); this.time.delayedCall(50, () => this.checkEnd()); },
    });
  }

  // ------------------------------------------------------------------ end conditions
  remainingOrders() { return this.queue.length + this.tickets.filter((o) => o && !o.done).length; }

  checkEnd() {
    if (this.state !== 'play') return;
    if (this.remainingOrders() === 0) return this.win();
    const anyFit = this.tray.some((p) => p && fitsAnywhere(this.grid, p.cells));
    if (this.moves <= 0) return this.lose('moves');
    if (!anyFit && this.tray.some(Boolean)) return this.lose('lock');
  }

  win() {
    this.state = 'won';
    const ratio = this.moves / this.L.moves;
    const stars = ratio >= 0.3 ? 3 : ratio >= 0.12 ? 2 : 1;
    this.flashPraise('FASE COMPLETA!', '#7ad36a');
    sfx.cash();
    // leftover moves → final tips (sugar-crush style payoff)
    const left = this.moves;
    for (let k = 0; k < left; k++) {
      this.time.delayedCall(300 + k * 90, () => {
        this.moves--; this.coinsRun += 5; this.updateHud(); sfx.coin();
        this.burst(W - 112, 140, 0xffd34d);
      });
    }
    this.time.delayedCall(900 + left * 90, () => bus.emit('levelWin', { n: this.L.n, stars, coins: this.coinsRun }));
  }

  lose(reason) {
    this.state = 'lost';
    sfx.lose();
    const missing = {};
    [...this.tickets, ...this.queue].forEach((o) => { if (o && !o.done) for (const k in o.left) if (o.left[k] > 0) missing[k] = (missing[k] || 0) + o.left[k]; });
    bus.emit('levelLose', { n: this.L.n, reason, orders: this.remainingOrders(), missing, continues: this.continues });
  }

  /** Continue after fail-offer / ad / gems. */
  revive(reason) {
    this.continues++;
    if (reason === 'moves') { this.moves += 5; this.floatText(W - 112, 220, '+5', '#7ad36a', 44); }
    else { this.clearArea(3, 3, 2); this.tray = makeTray(this.r, this.grid, this.L, this.needLeft()); this.renderTray(); this.moves += 2; }
    this.state = 'play';
    this.updateHud();
  }

  // ------------------------------------------------------------------ boosters
  useBooster(k) {
    if (this.state !== 'play' || this.drag) return false;
    if (k === 'hammer') { this.hammerMode = true; this.flashPraise('Toque no balcão 🔨', '#fff'); return 'pending'; }
    if (k === 'shuffle') { this.tray = makeTray(this.r, this.grid, this.L, this.needLeft()); this.renderTray(); return true; }
    if (k === 'fire') {
      const i = this.tray.findIndex((t) => !t);
      const slot = i >= 0 ? i : 0;
      this.tray[slot] = { cells: [[0, 0]], shape: '1', ing: 0, special: 'fire' };
      this.renderTray(); return true;
    }
    return false;
  }

  useHammerAt(x, y) {
    const c = Math.floor((x - BX) / CELL), r = Math.floor((y - BY) / CELL);
    if (r < 0 || c < 0 || r >= N || c >= N) { this.hammerMode = false; bus.emit('hammer', false); return; }
    this.hammerMode = false;
    this.clearArea(r, c, 1);
    bus.emit('hammer', true);
  }

  clearArea(r0, c0, rad) {
    const cleared = [];
    for (let r = r0 - rad; r <= r0 + rad + (rad === 2 ? 1 : 0); r++) for (let c = c0 - rad; c <= c0 + rad + (rad === 2 ? 1 : 0); c++) {
      if (r < 0 || c < 0 || r >= N || c >= N || !this.grid[r][c]) continue;
      cleared.push({ r, c, cell: this.grid[r][c] });
      this.grid[r][c] = null;
    }
    if (cleared.length) this.cook(cleared, 0, 'hammer');
    this.refreshTrayFit();
    this.time.delayedCall(700, () => this.checkEnd());
  }

  // ------------------------------------------------------------------ fx / hud
  updateHud() {
    this.movesText.setText(String(Math.max(0, this.moves)));
    this.movesText.setColor(this.moves <= 5 ? '#ff5a7a' : '#ffd34d');
    const q = this.queue?.length || 0;
    this.queueText.setText(q ? `+${q} na fila` : '');
  }

  flashPraise(str, color) {
    this.praise.setText(str).setColor(color).setAlpha(1).setScale(0.3).setAngle(-6);
    this.tweens.killTweensOf(this.praise);
    this.tweens.add({ targets: this.praise, scale: 1, angle: 0, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: this.praise, alpha: 0, y: { from: BY + CELL * 4, to: BY + CELL * 3 }, delay: 700, duration: 400 });
  }

  floatText(x, y, str, color, size = 32) {
    const t = this.add.text(x, y, str, { fontFamily: 'Arial Black', fontSize: size + 'px', color, stroke: '#3b1f2b', strokeThickness: 7 }).setOrigin(0.5).setDepth(70);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  burst(x, y, color) {
    for (let i = 0; i < 16; i++) {
      const c = this.add.circle(x, y, 5 + Math.random() * 7, i % 3 ? color : 0xffffff).setDepth(65);
      const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 100;
      this.tweens.add({ targets: c, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, scale: 0.2, duration: 500 + Math.random() * 300, ease: 'Quad.easeOut', onComplete: () => c.destroy() });
    }
  }
}
