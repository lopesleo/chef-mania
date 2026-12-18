// DOM UI: Café (home/meta), HUD, win/lose flow, shop, offers, piggy, daily, lives, stoves.
import { bus } from './bus.js';
import { S, save, grant, tickLives, hasInfiniteLives, fmtTime, today, resetSave, isPayer, addXp, xpForLevel } from './state.js';
import { newIngAt, levelTag } from './pantry.js';
import { pass, tier, tierProgress, reward, addCrowns, claimable, claim, claimAll, seasonEndsAt } from './pass.js';
import { ECON, PRODUCTS, BOOSTERS, priceLabel } from './economy.js';
import { Ads, IAP, Banner } from './monetization.js';
import { pickHomePopup, activeOffers, failOfferId, onPurchased, offerState } from './offers.js';
import { track, eventCounts } from './analytics.js';
import { sfx } from './sfx.js';
import { playMusic, settings, applySettings } from './audio.js';
import { initNative, askNotifications } from './native.js';
import * as Missions from './missions.js';
import * as Rw from './rewards.js';
import { FURN, FLOORS, WALLS, CAFE_RECIPES, MYSTERY } from './cafeCatalog.js';
import { cafe, beauty, servingsLeft, stoveState, stoveReadyAt, cashCapHours, size, nextExpand, stoveSlots, stoveCount, STOVE_SLOT_PRICE, EXPAND } from './cafeModel.js';

let scene;
const ui = () => document.getElementById('ui');
const $ = (sel, el = document) => el.querySelector(sel);
const img = (k, cls = '', style = '') => `<img src="sprites/${k}.svg" class="${cls}" style="${style}" draggable="false">`;
const COIN = img('coin', 'ico'), GEM = img('gem', 'ico'), HEART = img('heart', 'ico'), STAR = img('star', 'ico');

// ------------------------------------------------------------------ helpers
const playerId = () => { if (!S.pid) { S.pid = Math.random().toString(36).slice(2, 8).toUpperCase() + Date.now().toString(36).slice(-4).toUpperCase(); save(); } return S.pid; };
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
function bind(root, handlers) {
  root.querySelectorAll('[data-a]').forEach((b) => {
    const fn = handlers[b.dataset.a];
    if (fn) b.addEventListener('click', (e) => { e.stopPropagation(); fn(b, e); });
  });
}
function modal(inner, { closable = true, onClose, cls = '' } = {}) {
  const bg = el(`<div class="modal-bg"><div class="modal ${cls}">${closable ? `<button class="close" data-a="close">${img('ui_close', 'uico')}</button>` : ''}${inner}</div></div>`);
  ui().appendChild(bg);
  // Ghost-click guard: a dialog opened by a pointerdown (café bubbles) must not receive that same finger's click.
  const opened = performance.now();
  bg.addEventListener('click', (e) => { if (performance.now() - opened < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  sfx.open();
  bg.querySelectorAll('.modal > h2').forEach((h) => { if (h.textContent.length > 15) h.classList.add('long'); }); // long titles stay on one line
  const close = () => { sfx.close(); bg.remove(); onClose?.(); };
  bg.querySelector('[data-a="close"]')?.addEventListener('click', close);
  return { root: bg, close };
}
// ------------------------------------------------------------------ juice helpers (game feel)
/** Count a number up with ticks (ease-out), then a little "bump". */
function rollNumber(el, to, ms = 700) {
  if (!el) return;
  const t0 = performance.now(); let lastV = -1;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms), v = Math.round(to * (1 - (1 - k) ** 3));
    if (v !== lastV) { el.textContent = v.toLocaleString('pt-BR'); if (v % Math.max(1, Math.ceil(to / 12)) === 0) sfx.tick(); lastV = v; }
    if (k < 1) requestAnimationFrame(step); else { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); sfx.coin(); }
  };
  requestAnimationFrame(step);
}
/** Radial sparkle burst centred on an element (DOM, GPU-friendly transforms only). */
function burstAt(target, n = 14) {
  if (!target) return;
  const r = target.getBoundingClientRect(), w = ui().getBoundingClientRect();
  const cx = r.left - w.left + r.width / 2, cy = r.top - w.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.className = 'spark';
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, d = 40 + Math.random() * 70;
    p.style.left = cx + 'px'; p.style.top = cy + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d + 'px');
    p.style.background = ['#ffd34d', '#fff6c0', '#ff9fc1', '#7fe3ff'][i % 4];
    ui().appendChild(p); setTimeout(() => p.remove(), 700);
  }
}
/** Lightweight confetti (one canvas, ~1.8 s, auto-removed). */
function confetti(n = 80) {
  const c = document.createElement('canvas'); c.className = 'confetti';
  const W = (c.width = ui().clientWidth), H = (c.height = ui().clientHeight); ui().appendChild(c);
  const g = c.getContext('2d'), cols = ['#ff5d8f', '#ffd34d', '#5fd36a', '#4fa3ff', '#b77bff', '#ff9a3c'];
  const ps = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * W * 0.022, vy: -Math.random() * H * 0.022 - H * 0.006, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, s: 5 + Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  const step = (t) => {
    const k = (t - t0) / 1800; g.clearRect(0, 0, W, H);
    for (const p of ps) { p.vy += H * 0.0009; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.globalAlpha = Math.max(0, 1 - k * k); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }
    if (k < 1) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

// ------------------------------------------------------------------ TURNO INFINITO (Block Blast-style endless)
// No lives, no levels: serve as many dishes as you can; the record is always on screen. Unlocks after the tutorial.
const ENDLESS_AT = 6;
const endlessNear = (served) => {
  const best = S.bestEndless || 0;
  if (!best) return `${served} pratos servidos!`;
  if (served > best) return `NOVO RECORDE: ${served} pratos!`;
  return `Faltam só ${best - served + 1} pratos para o seu recorde!`;
};
function beginEndless() {
  coachOff();
  playMusic('puzzle');
  $('#home')?.remove(); $('#hud')?.remove(); $('#cafeEdit')?.remove();
  cafeS.hide(); scene.scene.wake('Pantry');
  scene.best = S.bestEndless || 0;
  scene.startLevel(0, true);
  scene.adContinueUsed = false;
  scene.free = { magnet: 0, hint: 0, slot: 0 };
  showHud();
  track('endless_start', { best: scene.best });
}
function endlessOver(d) {
  const best = S.bestEndless || 0, rec = d.served > best;
  if (rec) S.bestEndless = d.served;
  S.endlessRuns = (S.endlessRuns || 0) + 1; save();
  track('endless_end', { served: d.served, best, record: rec });
  const m = modal(`<h2>${rec ? 'NOVO RECORDE!' : 'Fim do turno'}</h2>
    <div class="escore"><b class="roll">0</b><span>pratos servidos</span></div>
    <p class="near">${rec ? (best ? `Recorde anterior: ${best}` : 'Seu primeiro recorde!') : `Recorde: <b>${best}</b> · faltaram ${best - d.served + 1}`}</p>
    <div class="grant"><div>${COIN} +${d.coins || 0}</div></div>
    <div class="col"><button class="btn green playbig wideplay" data-a="again">JOGAR DE NOVO</button><button class="btn gray small" data-a="home">Ir ao café</button></div>`, { closable: false, cls: 'winm' });
  setTimeout(() => rollNumber($('.roll', m.root), d.served, 900), 250);
  if (rec) { setTimeout(() => { sfx.win(); confetti(110); }, 300); } else sfx.lose();
  const next = async (again) => { m.close(); await Ads.interstitial('endless_end'); if (again) beginEndless(); else showHome(); };
  bind(m.root, { again: () => next(true), home: () => next(false) });
}

// ------------------------------------------------------------------ CAMINHO DO CHEF (road + milestone chest)
/** The current 10-level stretch as a road: done / current / future nodes, chest at the end. */
function roadStrip(cur) {
  const sg = Rw.segment(cur), left = sg.last - cur + 1, nodes = [];
  for (let l = sg.first; l <= sg.last; l++) {
    const st = l < cur ? 'done' : l === cur ? 'cur' : '';
    nodes.push(l === sg.last ? `<i class="rn chest ${st}">${ico('chest')}</i>` : `<i class="rn ${st}">${l === cur ? l : ''}</i>`);
  }
  const txt = left <= 1 ? 'Vença esta fase e abra o <b>Baú do Caminho</b>!' : `<b>Baú do Caminho</b> em ${left} fases`;
  return `<div class="road"><div class="rtrack">${nodes.join('')}</div><small>${txt}</small></div>`;
}
let pendingChest = null;
/** Chest reveal: it shakes until tapped, then bursts open with the (already credited) prize. */
function openChest(g) {
  return new Promise((resolve) => {
    const m = modal(`<h2>Baú do Caminho!</h2>
      <div class="chestwrap">${ico('chest', 'chestbig')}</div>
      <p class="chesthint">Toque no baú para abrir</p>
      <div class="chestprize hidden">${grantList(g)}<button class="btn green wideplay" data-a="ok">Pegar</button></div>`, { closable: false, onClose: resolve });
    track('road_chest', { stage: S.stage });
    const chest = $('.chestbig', m.root);
    let opened = false;
    const open = () => {
      if (opened) return; opened = true;
      chest.src = 'sprites/ui_chest_open.svg'; chest.classList.add('open'); sfx.buy(); burstAt(chest, 26); confetti(90);
      $('.chesthint', m.root).classList.add('hidden'); $('.chestprize', m.root).classList.remove('hidden');
      refresh();
    };
    $('.chestwrap', m.root).addEventListener('click', open);
    bind(m.root, { ok: () => { open(); m.close(); } });
  });
}

// ------------------------------------------------------------------ ROLETA DIÁRIA (daily booster wheel)
const wheelLabel = (g) => g.coins ? `${img('coin')}${g.coins}` : g.gems ? `${img('gem')}${g.gems}` : Object.keys(g.boosters).map((k) => `${img(BOOSTERS[k].img)}x${g.boosters[k]}`).join('');
let wheelAuto = false;
function openWheel() {
  const step = 360 / Rw.WHEEL.length;
  const slices = Rw.WHEEL.map((sl, i) => `<div class="wslice" style="transform:rotate(${i * step + step / 2}deg)"><div>${wheelLabel(sl.g)}</div></div>`).join('');
  const m = modal(`<h2>Roleta Diária</h2>
    <div class="wheel"><div class="wdisc">${slices}</div><i class="wptr"></i><b class="whub"></b></div>
    <div class="wbtns"></div>`);
  track('wheel_open');
  const disc = $('.wdisc', m.root), btns = $('.wbtns', m.root);
  let rot = 0, spinning = false;
  const render = () => {
    btns.innerHTML = Rw.freeSpin() ? '<button class="btn green wideplay playbig" data-a="free">GIRAR GRÁTIS</button>'
      : Rw.adSpin() ? '<button class="btn blue wideplay" data-a="ad"><span class="ad-ico"></span>Girar de novo</button>'
      : `<p class="near">Novo giro grátis em <b data-exp="${new Date(new Date().setHours(24, 0, 0, 0)).getTime()}"></b></p>`;
    bind(btns, { free: () => go('free'), ad: () => go('ad') });
    refresh();
  };
  async function go(kind) {
    if (spinning) return;
    if (kind === 'ad' && !(await Ads.rewarded('wheel'))) return;
    const i = Rw.spin(kind); if (i < 0) return render();
    spinning = true; btns.querySelectorAll('button').forEach((b) => (b.disabled = true));
    track('wheel_spin', { kind, slice: i });
    const center = i * step + step / 2;
    rot += 360 * 6 + ((360 - center - (rot % 360)) % 360 + 360) % 360 + (Math.random() * 2 - 1) * step * 0.3;
    disc.style.transform = `rotate(${rot}deg)`;
    // ratchet clicks as each slice passes the pointer, slowing down with the wheel
    const t0 = performance.now(); let last = null;
    const tick = () => {
      const mx = new DOMMatrix(getComputedStyle(disc).transform), a = ((Math.atan2(mx.b, mx.a) * 180) / Math.PI + 360) % 360, seg = Math.floor(a / step);
      if (seg !== last) { if (last !== null) sfx.tick(); last = seg; }
      if (performance.now() - t0 < 4300) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => {
      spinning = false;
      const sl = m.root.querySelectorAll('.wslice')[i];
      sl.classList.add('win'); sfx.levelUp(); burstAt($('.whub', m.root), 20); confetti(70);
      toast(`Você ganhou! ${grantList(Rw.WHEEL[i].g)}`);
      render();
    }, 4400);
  }
  render();
}

const toastGrant = (g) => toast(`Recebido! ${grantList(g)}`);
export function toast(msg) {
  const t = el(`<div class="toast">${msg}</div>`);
  ui().appendChild(t);
  setTimeout(() => t.remove(), 1900);
}
function grantList(g) {
  const out = [];
  if (g.gems) out.push(`${GEM} ${g.gems}`);
  if (g.coins) out.push(`${COIN} ${g.coins}`);
  if (g.boosters) for (const k in g.boosters) out.push(`${img(BOOSTERS[k].img, 'ico')} x${g.boosters[k]}`);
  if (g.infLivesMin) out.push(`${HEART} ∞ ${g.infLivesMin >= 60 ? g.infLivesMin / 60 + 'h' : g.infLivesMin + 'min'}`);
  if (g.noAds) out.push(`${img('ui_noads', 'ico')} Sem anúncios`);
  if (g.cafe?.inv) for (const k in g.cafe.inv) out.push(`${g.cafe.inv[k] > 1 ? g.cafe.inv[k] + 'x ' : ''}${FURN[k]?.name || k}`);
  return `<div class="grant">${out.map((x) => `<div>${x}</div>`).join('')}</div>`;
}
async function buy(id, extra) {
  const ok = await IAP.purchase(id, extra);
  if (ok) { onPurchased(id); toast('Compra concluída!'); refresh(); }
  return ok;
}
function pauseGame() { if (scene.state === 'play') scene.state = 'paused'; }
function resumeGame() { if (scene.state === 'paused') scene.state = 'play'; refresh(); }

// ------------------------------------------------------------------ top bar
const ico = (k, cls = '') => img('ui_' + k, 'uico ' + cls);
const pico = (p, cls = '') => img(p.icon || 'ui_gift', 'uico ' + cls); // product icon
const fimg = (id, cls = '', style = '') => `<img src="${cafeS?.thumb ? cafeS.thumb(id) : `sprites/f_${id}.svg`}" class="${cls}" style="${style}" draggable="false">`;
function topbar(inGame, cafeStats = false) {
  return `<div class="topbar">
    ${inGame ? `<button class="iconbtn" data-a="pause">${ico('pause')}</button>` : `<button class="iconbtn" data-a="settings">${ico('settings')}</button>`}
    ${cafeStats ? `<div class="pill stat">${ico('beauty')}<b data-v="beauty"></b>${ico('pop')}<b data-v="pop"></b></div>` : ''}
    <div class="spacer"></div>
    <div class="pill coins" data-a="shop">${COIN}<span data-v="coins"></span><span class="plus">+</span></div>
    <div class="pill" data-a="shop">${GEM}<span data-v="gems"></span><span class="plus">+</span></div>
  </div>`;
}

// Currency pills react to every change: gain = springy bump + glint, spend = quick dip (players FEEL the economy).
const shown = {};
function bumpPill(k, v) {
  const els = document.querySelectorAll(`[data-v="${k}"]`);
  els.forEach((e) => (e.textContent = v.toLocaleString('pt-BR')));
  if (shown[k] !== undefined && shown[k] !== v) els.forEach((e) => { const pill = e.closest('.pill'); if (!pill) return; const c = v > shown[k] ? 'gain' : 'spend'; pill.classList.remove('gain', 'spend'); void pill.offsetWidth; pill.classList.add(c); });
  shown[k] = v;
}

function refresh() {
  Banner.sync();
  const msLife = tickLives();
  bumpPill('coins', S.coins); bumpPill('gems', S.gems);
  document.querySelectorAll('[data-v="lifetimer"]').forEach((e) => (e.textContent = fmtTime(msLife)));
  document.querySelectorAll('[data-v="lives"]').forEach((e) => {
    e.textContent = hasInfiniteLives() ? `∞ ${fmtTime(S.infiniteLivesUntil - Date.now())}` : S.lives >= ECON.MAX_LIVES ? `${S.lives} Cheio` : `${S.lives} ${fmtTime(msLife)}`;
  });
  document.querySelectorAll('[data-v="piggy"]').forEach((e) => (e.textContent = S.piggy));
  document.querySelectorAll('[data-v="starbank"]').forEach((e) => (e.textContent = S.starBank));
  document.querySelectorAll('[data-exp]').forEach((e) => (e.textContent = fmtTime(+e.dataset.exp - Date.now())));
  renderStoves();
  renderBoosters();
}

// ------------------------------------------------------------------ CAFÉ (isometric home — Café Mania-style meta)
// Everything here is a sink or a sale: furniture/floors/walls (coins → drain, gems → premium Beauty),
// theme bundles (R$), functional stoves (faster), passive-income items, mystery box, cash-register doubling (ad),
// stove speed-up / rescue spoiled food (gems/ad), VIP customers (stars/ad).
let cafeS;
const SCOIN = img('coin', '', 'width:3.6cqw;vertical-align:-0.6cqw');
const fmtMin = (m) => (m >= 60 ? m / 60 + 'h' : m + ' min');
const priceTag = (f) => (f.gems ? `${GEM} ${f.gems}` : f.coins ? `${COIN} ${f.coins.toLocaleString('pt-BR')}` : 'Grátis');
const pay = (f) => {
  if (f.gems) { if (S.gems < f.gems) { openShop(); return false; } S.gems -= f.gems; }
  else if (f.coins) { if (S.coins < f.coins) { toast('Moedas insuficientes — jogue fases para ganhar!'); return false; } S.coins -= f.coins; }
  save(); sfx.cash(); mission('decor'); return true;
};

function renderStoves() { // (kept name: called by refresh) → updates café stats strip
  const c = cafe();
  const set = (k, v) => document.querySelectorAll(`[data-v="${k}"]`).forEach((e) => (e.textContent = v));
  set('beauty', beauty());
  set('pop', Math.round(c.pop ?? 20));
  set('serv', servingsLeft());
  set('cash', Math.floor(c.cash || 0).toLocaleString('pt-BR'));
}

function showHome() {
  playMusic('cafe');
  $('#hud')?.remove(); $('#home')?.remove(); $('#cafeEdit')?.remove();
  scene.scene.sleep('Pantry'); cafeS.show();
  cafeS.setEdit(false);
  fadeCanvas();
  const offers = activeOffers();
  const dailyReady = S.daily.lastDay !== today();
  const h = el(`<div id="home">
    ${topbar(false, true)}
    <div class="rail">
      ${offers.slice(0, 1).map((o) => `<button class="railbtn hot" data-a="offer" data-id="${o.id}">${ico('daily')}<span data-exp="${o.expiresAt}"></span></button>`).join('')}
      ${S.stage >= ENDLESS_AT ? `<button class="railbtn" data-a="endless">${ico('infinite')}<span>${S.bestEndless ? 'Rec ' + S.bestEndless : 'Infinito'}</span></button>` : ''}
      <button class="railbtn" data-a="wheel">${ico('wheel')}<span>Roleta</span>${Rw.freeSpin() ? '<i class="badge">!</i>' : ''}</button>
      <button class="railbtn" data-a="missions">${ico('check')}<span>Missões</span><i class="badge" style="${Missions.claimableCount() ? '' : 'display:none'}">${Missions.claimableCount()}</i></button>
      <button class="railbtn" data-a="pass">${ico('pass')}<span>Passe ${tier()}/${ECON.PASS_TIERS}</span>${claimable() ? `<i class="badge">${claimable()}</i>` : ''}</button>
      <button class="railbtn" data-a="piggy">${ico('piggy')}<span><b data-v="piggy"></b> ${GEM}</span>${S.piggy >= ECON.PIGGY_MAX ? '<i class="badge">CHEIO</i>' : ''}</button>
    </div>
    <div class="dock">
      <button class="dockbtn" data-a="shop">${ico('shop')}<small>Loja</small></button>
      <button class="dockbtn" data-a="edit">${ico('decor')}<small>Decorar</small></button>
      <button class="btn green playbtn" data-a="play">JOGAR<small>Fase ${S.stage}</small></button>
      <button class="dockbtn" data-a="vip">${ico('vip')}<small>VIP</small></button>
      <button class="dockbtn" data-a="daily">${ico('daily')}<small>Diário</small>${dailyReady ? '<i class="badge">!</i>' : ''}</button>
    </div>
  </div>`);
  ui().appendChild(h);
  bind(h, {
    play: () => startLevel(), shop: () => openShop(), piggy: openPiggy, daily: openDaily, settings: openSettings,
    noads: () => openOffer('noAds'), offer: (b) => openOffer(b.dataset.id),
    edit: () => openEdit(), vip: openVip, pass: openPass, missions: openMissions, wheel: openWheel, endless: beginEndless,
  });
  // Candy Crush opens the daily wheel on the first visit of the day: one free, surprising reward to start the session
  if (!wheelAuto && Rw.freeSpin() && S.stage > 3 && !$('.modal-bg')) { wheelAuto = true; setTimeout(() => { if (!$('.modal-bg') && $('#home')) openWheel(); }, 700); }
  refresh();
  setTimeout(ftue, 400);
}
function fadeCanvas() {
  const c = document.querySelector('#cafe3d'); if (!c) return;
  c.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
}
bus.on('coinLanded', () => document.querySelectorAll('.pill.coins').forEach((p) => p.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,1.8,.5,1)' })));

// ------------------------------------------------------------------ FTUE coach (café tutorial)
// Steps (S.ftue): 0 cook on a stove → 1 play a level while it cooks → 2 collect the food → 3 customers pay → 4 done.
let coachEl = null, coachIv = null;
function coach(text, where) { // where: () => {x,y} in #wrap px, or a CSS selector
  if (coachEl?.dataset.t === text) return; // already showing this step
  coachOff();
  coachEl = el(`<div id="coach"><div class="cbub">${text}</div><img class="chand" src="sprites/hand.svg"></div>`);
  coachEl.dataset.t = text;
  ui().appendChild(coachEl);
  const place = () => {
    if ($('.modal-bg')) { coachEl.style.display = 'none'; return; } // never cover a dialog
    let p = null;
    if (typeof where === 'string') { const t = $(where); if (t) { const r = t.getBoundingClientRect(), w = ui().getBoundingClientRect(); p = { x: r.left - w.left + r.width / 2, y: r.top - w.top + r.height / 2 }; } }
    else p = where();
    if (!p) { coachEl.style.display = 'none'; return; }
    coachEl.style.display = ''; coachEl.style.left = p.x + 'px'; coachEl.style.top = p.y + 'px';
    coachEl.classList.toggle('up', p.y > ui().clientHeight * 0.55);
  };
  place(); coachIv = setInterval(place, 250);
}
function coachOff() { clearInterval(coachIv); coachEl?.remove(); coachEl = null; }
const firstStove = () => cafe().items.find((x) => FURN[x.id].type === 'stove');
function ftue() {
  if (S.ftue == null && S.stage > 3) S.ftue = 4; // veterans (saves from before the tutorial existed) skip it
  const step = S.ftue ?? 0;
  if (step >= 4 || !$('#home')) return coachOff();
  const st = firstStove();
  if (step === 0) { if (st && stoveState(st) === 'empty') return coach('Toque no <b>fogão</b> para cozinhar!', () => cafeS.itemScreen(st, 0.9)); S.ftue = 1; }
  if (S.ftue === 1) { if (st && stoveState(st) === 'cooking') return coach('Enquanto cozinha, jogue uma <b>fase</b> e ganhe moedas!', '[data-a=play]'); S.ftue = 2; }
  if (S.ftue === 2) { if (st && stoveState(st) === 'ready') return coach('Pronto! Toque para levar a comida ao <b>balcão</b>.', () => cafeS.itemScreen(st, 0.9)); if (servingsLeft() > 0) S.ftue = 3; else return coachOff(); }
  if (S.ftue === 3) { save(); coach('Os clientes vão chegar, comer e <b>pagar</b>. Toque nas moedas!', () => null); setTimeout(() => { if (S.ftue === 3) { S.ftue = 4; save(); coachOff(); toast('Decore o café para atrair mais clientes!'); } }, 6000); }
  save();
}

// ---- cash register: accrues while away (cap 6h, 24h with "Caixa Gigante"); double it with an ad
function openCash(auto) {
  const c = cafe(), amt = Math.floor(c.cash || 0);
  if (!amt) return auto ? null : toast(`O caixa enche com os clientes — até ${cashCapHours()}h longe!`);
  const m = modal(`${ico('cash', 'hero')}<h2>Caixa do Café</h2>
    <p>${auto ? 'Enquanto você estava fora, seu café vendeu:' : 'Seus clientes pagaram:'}</p>
    <div class="big">${COIN} ${amt.toLocaleString('pt-BR')}</div>
    <div class="col">
      <button class="btn blue" data-a="ad"><span class="ad-ico"></span>Coletar x2 (${(amt * 2).toLocaleString('pt-BR')})</button>
      <button class="btn green" data-a="take">Coletar</button>
      ${offerState('cashCap') === 'bought' ? '' : `<button class="btn gray small capbtn" data-a="cap"><span>Caixa Gigante · guarda 24h</span><b>${priceLabel(PRODUCTS.cashCap.usd, 'cashCap')}</b></button>`}
    </div>`);
  const take = (mult) => { grant({ coins: amt * mult }); c.cash = 0; save(); m.close(); sfx.cash(); toast(`+${(amt * mult).toLocaleString('pt-BR')} ${COIN}`); track('cafe_cash', { amt, mult }); refresh(); };
  bind(m.root, {
    take: () => take(1),
    ad: async () => { if (await Ads.rewarded('cash_double')) take(2); },
    cap: async () => { if (await buy('cashCap')) { m.close(); } },
  });
}

// ---- VIP customer (celebrity/critic pays 3.5×): stars from levels or an ad
function openVip() {
  const m = modal(`${ico('vip', 'hero')}<h2>Cliente VIP</h2><p>Celebridades pagam <b>3,5×</b> mais! Precisa de cadeira livre e comida no balcão.</p>
    <div class="col">
      <button class="btn gold vipbtn" data-a="stars"><span>Chamar por ${STAR} 3</span><small>Você tem ${S.starBank}</small></button>
      <button class="btn blue" data-a="ad"><span class="ad-ico"></span>Chamar grátis</button>
    </div>`);
  const call = () => { if (!cafeS.spawnCustomer(true)) { toast('Sem cadeira livre perto de uma mesa!'); return false; } m.close(); track('vip_call'); return true; };
  bind(m.root, {
    stars: () => { if (S.starBank < 3) return toast(`Ganhe ${STAR} vencendo fases!`); if (call()) { S.starBank -= 3; save(); } },
    ad: async () => { if (await Ads.rewarded('vip')) call(); },
  });
}

// ---- stoves (tap on an isometric stove)
// ------------------------------------------------------------------ Missões diárias
function mission(id, n = 1) {
  if (Missions.progress(id, n)) { sfx.levelUp(); toast('Missão diária concluída! Pegue a recompensa'); }
  const b = $('[data-a=missions] .badge'), c = Missions.claimableCount();
  if (b) { b.textContent = c; b.style.display = c ? '' : 'none'; }
}
function openMissions() {
  const ms = Missions.missions();
  const m = modal(`<h2>Missões do dia</h2><p style="font-size:3.4cqw;margin:0 0 2cqw">Novas missões amanhã. Complete as 3 e abra o baú!</p>
    <div class="col">${ms.list.map((x, i) => { const done = x.got >= x.goal; return `<div class="card wide mis ${x.claimed ? 'locked' : ''}">
      <div style="flex:1"><b>${Missions.label(x)}</b><div class="xpbar"><i style="width:${Math.round((x.got / x.goal) * 100)}%"></i></div><small>${x.got}/${x.goal}</small></div>
      ${x.claimed ? ico('check', 'mini') : done ? `<button class="btn green small" data-a="claim" data-i="${i}">Pegar</button>` : grantList(Missions.rewardOf(x))}</div>`; }).join('')}
    <div class="card wide mis chest"><div style="flex:1"><b>Baú das 3 missões</b>${grantList(Missions.CHEST)}</div>
      ${ms.chest ? ico('check', 'mini') : `<button class="btn gold small" data-a="chest" ${Missions.chestReady() ? '' : 'disabled'}>Abrir</button>`}</div></div>`);
  bind(m.root, {
    claim: (b) => { const r = Missions.claim(+b.dataset.i); if (r) { sfx.cash(); m.close(); toastGrant(r); openMissions(); refresh(); } },
    chest: () => { const r = Missions.claimChest(); if (r) { sfx.cash(); m.close(); toastGrant(r); track('missions_chest'); showHome(); } },
  });
  track('missions_view');
}

/** "Chef nv X: new recipe / new furniture" — the reward reveal that makes leveling feel like progress. */
function unlockNote(lv) {
  const rec = CAFE_RECIPES.filter((R) => R.lv === lv), fur = Object.values(FURN).filter((f) => f.lv === lv);
  if (!rec.length && !fur.length) return '';
  return `<div class="unlock"><b>Novidades liberadas:</b><div>${rec.map((R) => `<span>${img(R.img, '')}${R.name}</span>`).join('')}${fur.map((f) => `<span>${ico('decor', 'mini')}${f.name}</span>`).join('')}</div></div>`;
}

function onStove(it) {
  const st = stoveState(it), f = FURN[it.id].fn || {};
  if (st === 'empty') return openRecipes(it);
  const R = CAFE_RECIPES[it.cook.r];
  if (st === 'ready') {
    const c = cafe();
    const cap = c.items.filter((x) => FURN[x.id].type === 'counter').length * 40;
    if (!cap) return toast('Coloque um balcão para servir a comida!');
    const n = Math.round(R.servings * (1 + (f.extra || 0)));
    if (servingsLeft() + n > cap) return toast(`Balcão cheio (${cap})! Compre mais balcões`);
    c.servings.push({ r: it.cook.r, n, spoilAt: Date.now() + 12 * 3600000 });
    it.cook = null; save(); sfx.cash();
    toast(`+${n} porções de ${R.name} no balcão!`); track('stove_collect', { r: it.cook?.r }); mission('cook');
    refresh(); return ftue();
  }
  if (st === 'spoiled') {
    const m = modal(`<h2>Estragou!</h2>${img('spoiled', '', 'width:26cqw')}<p>${R.name} passou do ponto.</p>
      <div class="col"><button class="btn purple" data-a="save">Salvar a comida ${GEM} 8</button>
      <button class="btn gray" data-a="trash">Jogar fora</button></div>`);
    bind(m.root, {
      save: () => { if (S.gems < 8) { m.close(); return openShop(); } S.gems -= 8; it.cook.start = Date.now() - R.min * 60000 * (f.speed || 1); save(); m.close(); track('stove_rescue'); refresh(); },
      trash: () => { it.cook = null; save(); m.close(); track('stove_spoiled'); refresh(); },
    });
    return;
  }
  const minsLeft = Math.ceil((stoveReadyAt(it) - Date.now()) / 60000);
  const cost = Math.max(3, Math.ceil(minsLeft * ECON.STOVE_SPEEDUP_GEMS_PER_MIN));
  const m = modal(`<h2>${R.name}</h2>${img(R.img, '', 'width:30cqw')}<p>Fica pronto em <b>${minsLeft} min</b></p>
    <div class="col"><button class="btn purple" data-a="gems">Pronto agora ${GEM} ${cost}</button>
    <button class="btn blue" data-a="ad"><span class="ad-ico"></span>Acelerar 15 min</button>
    ${it.id === 'stove_basic' ? `<p style="font-size:3.4cqw;margin-top:2cqw">O <b>Fogão Retrô</b> cozinha 25% mais rápido e rende +25%!</p>` : ''}</div>`);
  bind(m.root, {
    gems: () => { if (S.gems < cost) { m.close(); return openShop(); } S.gems -= cost; it.cook.start -= minsLeft * 60000 + 1000; save(); m.close(); track('stove_speedup', { cost }); refresh(); },
    ad: async () => { if (await Ads.rewarded('stove_speedup')) { it.cook.start -= 15 * 60000; save(); m.close(); refresh(); } },
  });
}

function openRecipes(it) {
  const f = FURN[it.id].fn || {};
  const m = modal(`<h2>O que vamos cozinhar?</h2><div class="col rlist">
    ${CAFE_RECIPES.map((R, k) => [R, k]).sort((a, b) => a[0].min - b[0].min).map(([R, k]) => {
      const lock = S.level < R.lv;
      return `<div class="card wide rcard ${lock ? 'locked' : ''}" data-a="r" data-k="${k}">${img(R.img, '', 'width:13cqw;flex:none')}
      <div class="rinfo"><b>${R.name}</b><span>${ico('clock', 'mini')}${fmtMin(Math.round(R.min * (f.speed || 1)))}</span><span>${Math.round(R.servings * (1 + (f.extra || 0)))} porções · ${SCOIN}${R.coins}</span></div>
      ${lock ? `<span class="lock">${ico('lock', 'mini')} nv ${R.lv}</span>` : '<button class="btn green small">Cozinhar</button>'}</div>`;
    }).join('')}
    </div><p style="font-size:3.2cqw;opacity:.8;margin-top:3cqw">Volte a tempo: a comida estraga se ficar esquecida!</p>`);
  bind(m.root, { r: (b) => {
    const k = +b.dataset.k;
    if (S.level < CAFE_RECIPES[k].lv) return toast(`Libera no Chef nv ${CAFE_RECIPES[k].lv} — jogue fases!`);
    it.cook = { r: k, start: Date.now() }; save(); m.close(); sfx.tap(); track('stove_cook', { r: k }); refresh(); ftue(); askNotifications();
  } });
}

// ---- DECORATE mode: catalog (coins/gems/IAP) + inventory + drag/rotate/store on the iso grid
let editTab = 'furn';
function openEdit(tab = editTab) {
  coachOff();
  editTab = tab;
  $('#home')?.remove(); $('#cafeEdit')?.remove();
  cafeS.setEdit(true);
  const e = el(`<div id="cafeEdit">
    ${topbar(false)}
    <div class="edithead"><button class="btn green donebtn" data-a="done">${ico('check')}Pronto</button><b>${ico('decor')} Decorar</b><span>${ico('beauty')} Beleza <b data-v="beauty"></b> · mais clientes e gorjetas</span></div>
    <div class="seltools hidden"><b class="selname"></b><button class="btn blue small" data-a="rot">${ico('rotate')}Girar</button><button class="btn gray small" data-a="store">${ico('store')}Guardar</button></div>
    <div class="catalog">
      <div class="tabs">${[['grow', 'decor', 'Ampliar'], ['furn', 'chair', 'Móveis'], ['floor', 'floor', 'Piso'], ['wall', 'wall', 'Parede'], ['themes', 'vip', 'Temas'], ['inv', 'store', 'Guardados']].map(([k, i, n]) => `<button class="tab ${k === editTab ? 'on' : ''}" data-a="tab" data-k="${k}">${ico(i)}${n}</button>`).join('')}</div>
      <div class="items"></div>
    </div>
  </div>`);
  ui().appendChild(e);
  bind(e, {
    tab: (b) => { editTab = b.dataset.k; e.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t === b)); renderCatalog(); },
    rot: () => cafeS.rotateSel(), store: () => { cafeS.storeSel(); renderCatalog(); },
    done: () => { track('cafe_edit_done', { beauty: beauty() }); showHome(); },
    shop: () => openShop(), settings: openSettings,
  });
  renderCatalog();
  refresh();
}

function renderCatalog() {
  const box = $('#cafeEdit .items'); if (!box) return;
  const c = cafe();
  let html = '';
  if (editTab === 'furn') {
    html = Object.entries(FURN).map(([id, f]) => {
      const lock = f.lv && S.level < f.lv;
      return `<div class="citem ${f.premium ? 'prem' : ''} ${lock ? 'locked' : ''}" data-a="bfurn" data-id="${id}">
        ${f.premium ? '<i class="ptag">PREMIUM</i>' : ''}${fimg(id, 'fimg')}
        <b>${f.name}</b><small>${ico('beauty', 'mini')}+${f.beauty}${f.desc ? ' · ' + f.desc : ''}</small>
        <span class="price">${lock ? `${ico('lock', 'mini')} nv ${f.lv}` : priceTag(f)}</span></div>`;
    }).join('');
  }
  const surf = (kind, list, cur, owned) => Object.entries(list).map(([id, f]) => {
    const has = owned.includes(id);
    const sw = kind === 'floor'
      ? `<div class="swatch" style="background:repeating-conic-gradient(${f.a} 0 25%, ${f.b} 0 50%) 0 0/50% 50%"></div>`
      : `<div class="swatch" style="background:repeating-linear-gradient(90deg, ${f.base} 0 20%, ${f.stripe} 20% 40%);border-bottom:2cqw solid ${f.trim}"></div>`;
    return `<div class="citem ${f.premium ? 'prem' : ''} ${cur === id ? 'cur' : ''}" data-a="b${kind}" data-id="${id}">
      ${f.premium ? '<i class="ptag">PREMIUM</i>' : ''}${sw}<b>${f.name}</b><small>${ico('beauty', 'mini')}+${f.beauty}</small>
      <span class="price">${cur === id ? 'Em uso' : has ? 'Usar' : priceTag(f)}</span></div>`;
  }).join('');
  if (editTab === 'floor') html = surf('floor', FLOORS, c.floor, c.floors);
  if (editTab === 'wall') html = surf('wall', WALLS, c.wall, c.walls);
  if (editTab === 'themes') {
    html = ['themeRoyal', 'themeTurbo'].map((id) => { const p = PRODUCTS[id]; return `<div class="citem wide prem" data-a="theme" data-id="${id}">
      <i class="ptag">${p.value} DE VALOR</i>${ico(id === 'themeRoyal' ? 'vip' : 'decor', 'big')}<b>${p.title}</b><small>${p.desc}</small><span class="price buyreal">${priceLabel(p.usd, id)}</span></div>`; }).join('') +
      `<div class="citem wide" data-a="mystery">${ico('mystery', 'big')}<b>Caixa Misteriosa</b><small>Um móvel surpresa — pode vir a Fonte de Chocolate!</small>
      <span class="price">${GEM} ${MYSTERY.gems} · ${COIN} ${MYSTERY.coins.toLocaleString('pt-BR')}</span></div>`;
  }
  if (editTab === 'grow') {
    const nx = nextExpand(), lock = nx && S.level < nx.lv, sp = STOVE_SLOT_PRICE();
    html = `<div class="citem wide ${nx?.gems ? 'prem' : ''}" data-a="expand">
        ${nx?.gems ? '<i class="ptag">PREMIUM</i>' : ''}${ico('floor', 'big')}<b>Ampliar salão</b>
        <small>${nx ? `${size()}×${size()} → <b>${nx.to}×${nx.to}</b> · mais mesas = mais clientes` : 'Salão no tamanho máximo!'}</small>
        <span class="price">${!nx ? 'Máximo' : lock ? `${ico('lock', 'mini')} nv ${nx.lv}` : priceTag(nx)}</span></div>
      <div class="citem wide ${sp.gems ? 'prem' : ''}" data-a="slot">
        ${sp.gems ? '<i class="ptag">PREMIUM</i>' : ''}${fimg('stove_basic', 'fimg')}<b>Vaga de fogão</b>
        <small>Fogões: <b>${stoveCount()}/${stoveSlots()}</b> · cada fogão a mais = mais comida no balcão</small>
        <span class="price">${priceTag(sp)}</span></div>`;
  }
  if (editTab === 'inv') {
    const ent = Object.entries(c.inv).filter(([, n]) => n > 0);
    html = ent.length ? ent.map(([id, n]) => `<div class="citem" data-a="place" data-id="${id}">${fimg(id, 'fimg')}<b>${FURN[id].name}</b><span class="price">x${n} · Colocar</span></div>`).join('')
      : '<p class="empty">Nada guardado. Selecione um móvel e toque em Guardar.</p>';
  }
  box.innerHTML = html;
  bind(box, {
    expand: () => {
      const nx = nextExpand(); if (!nx) return toast('Seu salão já está no tamanho máximo!');
      if (S.level < nx.lv) return toast(`Libera no Chef nv ${nx.lv} — jogue fases!`);
      if (!pay(nx)) return;
      c.size = nx.to; save(); cafeS.expanded(); track('cafe_expand', { to: nx.to, gems: nx.gems || 0, coins: nx.coins || 0 });
      toast(`Salão ampliado para ${nx.to}×${nx.to}!`); renderCatalog(); refresh();
    },
    slot: () => { const sp = STOVE_SLOT_PRICE(); if (!pay(sp)) return; c.stoveSlots = stoveSlots() + 1; save(); track('stove_slot', { n: c.stoveSlots }); toast('Nova vaga de fogão liberada!'); editTab = 'furn'; openEdit('furn'); },
    bfurn: (b) => {
      const f = FURN[b.dataset.id];
      if (f.lv && S.level < f.lv) return toast(`Libera no Chef nv ${f.lv} — jogue fases!`);
      if (f.type === 'stove' && stoveCount() >= stoveSlots()) { editTab = 'grow'; openEdit('grow'); return toast(`Limite de ${stoveSlots()} fogões — libere uma vaga!`); }
      if (!pay(f)) return;
      if (!cafeS.placeNew(b.dataset.id)) { c.inv[b.dataset.id] = (c.inv[b.dataset.id] || 0) + 1; save(); toast('Café lotado — guardei em Guardados'); }
      track('cafe_buy', { id: b.dataset.id, gems: f.gems || 0, coins: f.coins || 0 }); refresh();
    },
    bfloor: (b) => applySurface('floor', FLOORS, b.dataset.id),
    bwall: (b) => applySurface('wall', WALLS, b.dataset.id),
    place: (b) => { const id = b.dataset.id; if (cafeS.placeNew(id)) { c.inv[id]--; save(); renderCatalog(); } else toast('Sem espaço livre!'); },
    theme: async (b) => { if (await buy(b.dataset.id)) { cafeS.drawRoom(); toast('Itens do tema em Guardados!'); editTab = 'inv'; openEdit('inv'); } },
    mystery: openMystery,
  });
}

function applySurface(kind, list, id) {
  const c = cafe(), owned = kind === 'floor' ? c.floors : c.walls;
  if (!owned.includes(id)) { if (!pay(list[id])) return; owned.push(id); track('cafe_surface', { kind, id }); }
  c[kind] = id; save(); cafeS.drawRoom(); renderCatalog(); refresh();
}

function openMystery() {
  const tot = MYSTERY.pool.reduce((a, p) => a + p.w, 0);
  const m = modal(`${ico('mystery', 'hero')}<h2>Caixa Misteriosa</h2><p>Ganhe 1 móvel aleatório:</p>
    <div class="odds">${MYSTERY.pool.map((p) => `<div>${fimg(p.id, '', 'height:12cqw')}<small>${FURN[p.id].name}<br><b>${Math.round((p.w / tot) * 1000) / 10}%</b></small></div>`).join('')}</div>
    <div class="row"><button class="btn purple" data-a="gems">${GEM} ${MYSTERY.gems}</button><button class="btn gold" data-a="coins">${COIN} ${MYSTERY.coins.toLocaleString('pt-BR')}</button></div>`);
  const open = (cost) => {
    if (!pay(cost)) return;
    let r = Math.random() * tot, pick = MYSTERY.pool[0];
    for (const p of MYSTERY.pool) { r -= p.w; if (r <= 0) { pick = p; break; } }
    const c = cafe(); c.inv[pick.id] = (c.inv[pick.id] || 0) + 1; save();
    m.close(); track('mystery_open', { id: pick.id });
    const r2 = modal(`<h2>Você ganhou!</h2>${fimg(pick.id, 'popin', 'height:40cqw')}<p><b>${FURN[pick.id].name}</b> ${ico('beauty', 'mini')}+${FURN[pick.id].beauty}</p>
      <button class="btn green" data-a="ok">Colocar no café</button>`);
    bind(r2.root, { ok: () => { r2.close(); if (cafeS.placeNew(pick.id)) { c.inv[pick.id]--; save(); } renderCatalog(); } });
    refresh();
  };
  bind(m.root, { gems: () => open({ gems: MYSTERY.gems }), coins: () => open({ coins: MYSTERY.coins }) });
}

// ------------------------------------------------------------------ LEVEL FLOW (Despensa — infinite procedural levels)
// Pre-level card (Royal Match / Candy Crush): difficulty warning, streak gifts, pass crowns → one more tap to commit.
function startLevel(n = S.stage) {
  tickLives();
  if (S.lives <= 0 && !hasInfiniteLives()) { if (!$('#home')) showHome(); return openLives(); }
  if (n <= 3) return beginLevel(n); // FTUE: first levels start instantly — no meta to explain yet
  const tag = levelTag(n), mult = ECON.HARD_MULT[tag] || 1, st = S.winStreak || 0;
  const m = modal(`<h2 class="${tag ? 'hardtitle' : ''}">Fase ${n}</h2>
    ${tag ? `<div class="hardtag">${img('fire', 'uico mini')} ${tag.toUpperCase()} · recompensa x${mult}</div>` : ''}
    <div class="streakbox">
      <b>Sequência do Chef</b>
      <div class="flames">${[1, 2, 3].map((i) => `<i class="${i <= st ? 'on' : ''}">${img('fire', '')}</i>`).join('')}</div>
      <small>${st ? `Presente ativo: ${grantList({ boosters: ECON.STREAK_BOOSTS[st] })}` : 'Vença fases seguidas para ganhar reforços grátis!'}</small>
    </div>
    ${roadStrip(n)}
    <p class="passline">${ico('pass', 'mini')} Vitória = <b>+${mult}</b> coroa${mult > 1 ? 's' : ''} no Passe do Chef</p>
    <button class="btn green playbig wideplay" data-a="go">JOGAR</button>`, { onClose: () => { if (!$('#hud')) showHome(); } });
  bind(m.root, { go: () => { m.root.remove(); beginLevel(n); } });
}
function beginLevel(n) {
  coachOff();
  playMusic('puzzle');
  $('#home')?.remove(); $('#hud')?.remove(); $('#cafeEdit')?.remove();
  cafeS.hide(); scene.scene.wake('Pantry');
  scene.startLevel(n);
  scene.adContinueUsed = false;
  // streak gifts: free, level-only boosts (shown with a flame on the booster bar)
  const gift = ECON.STREAK_BOOSTS[S.winStreak || 0] || {};
  scene.free = { magnet: gift.magnet || 0, hint: gift.hint || 0, slot: 0 };
  if (gift.slot) scene.time.delayedCall(700, () => { for (let i = 0; i < gift.slot; i++) scene.useBooster('slot'); });
  showHud();
  track('level_start', { n, payer: isPayer(), streak: S.winStreak || 0 });
}
/** Losing a level (fail or quit) costs a life and breaks the streak — Royal Match / Candy Crush rules. */
function loseLevel() {
  if (!hasInfiniteLives()) { tickLives(); if (S.lives >= ECON.MAX_LIVES) S.livesTs = Date.now(); S.lives = Math.max(0, S.lives - 1); }
  if (S.winStreak) track('streak_lost', { was: S.winStreak });
  S.winStreak = 0; save();
}

function showHud() {
  const h = el(`<div id="hud">${topbar(true)}<div class="boosters"></div></div>`);
  ui().appendChild(h);
  bind(h, { pause: openPause, shop: () => openShop() });
  renderBoosters();
  refresh();
}

function renderBoosters() {
  const bar = $('#hud .boosters');
  if (!bar) return;
  const html = Object.entries(BOOSTERS).map(([k, b]) => {
    const n = S.boosters[k] || 0, f = scene.free?.[k] || 0;
    return `<div class="booster ${f ? 'free' : ''}" data-b="${k}">${img(b.img)}${f ? `<span class="cnt freec">${f}</span>` : `<span class="cnt ${n ? '' : 'buy'}">${n || '+'}</span>`}</div>`;
  }).join('');
  if (bar.dataset.html === html) return;
  bar.innerHTML = html; bar.dataset.html = html;
  bar.querySelectorAll('[data-b]').forEach((d) => d.addEventListener('pointerdown', (e) => { e.stopPropagation(); useBooster(d.dataset.b); }));
}

function useBooster(k) {
  if (scene.free?.[k] > 0) { if (scene.useBooster(k)) { scene.free[k]--; track('booster_used', { k, free: true }); renderBoosters(); mission('booster'); } return; }
  if ((S.boosters[k] || 0) <= 0) return openBuyBooster(k);
  if (scene.useBooster(k)) { S.boosters[k]--; save(); track('booster_used', { k, level: scene.L.n }); renderBoosters(); mission('booster'); }
}

function openBuyBooster(k) {
  const b = BOOSTERS[k];
  pauseGame();
  const m = modal(`<h2>${b.name}</h2>${img(b.img, '', 'width:22cqw')}<p>${b.desc}</p>
    <div class="col">
      <button class="btn blue" data-a="ad"><span class="ad-ico"></span>1 grátis</button>
      <button class="btn gold" data-a="coins" ${S.coins < ECON.BOOSTER_COINS ? 'disabled' : ''}>x1 por ${COIN} ${ECON.BOOSTER_COINS}</button>
      <button class="btn purple" data-a="gems">x3 por ${GEM} ${ECON.BOOSTER_GEMS * 2}</button>
    </div>`, { onClose: resumeGame });
  bind(m.root, {
    ad: async () => { if (await Ads.rewarded('booster_' + k)) { grant({ boosters: { [k]: 1 } }); m.close(); } },
    coins: () => { S.coins -= ECON.BOOSTER_COINS; grant({ boosters: { [k]: 1 } }); m.close(); },
    gems: () => {
      if (S.gems < ECON.BOOSTER_GEMS * 2) { m.close(); return openShop(); }
      S.gems -= ECON.BOOSTER_GEMS * 2; grant({ boosters: { [k]: 3 } }); m.close();
    },
  });
}

function openPause() {
  pauseGame();
  const m = modal(`<h2>Pausado</h2><div class="col">
    <button class="btn green" data-a="resume">Continuar</button>
    <button class="btn gray" data-a="quit">Sair da fase</button></div>`, { onClose: resumeGame });
  bind(m.root, {
    resume: () => m.close(),
    quit: () => { m.root.remove(); scene.state = 'over'; if (scene.endless) return endlessOver({ served: scene.served, coins: scene.coins }); loseLevel(); track('level_quit', { n: scene.L.n }); afterLevel(false); },
  });
}

const ingImg = (k, w = 13) => img('I' + k, '', `width:${w}cqw`);

function onLose(d) {
  const cost = ECON.CONTINUE_GEMS[Math.min(d.continues, ECON.CONTINUE_GEMS.length - 1)];
  const enough = S.gems >= cost;
  const fail = PRODUCTS[failOfferId()];
  const needs = [...new Set(d.needs)].map((k) => ingImg(k)).join('');
  let t = 10;
  const m = modal(`<h2>BANCADA CHEIA!</h2>
    ${d.endless ? `<p class="near">${endlessNear(d.served)}</p>` : `<p class="near">Faltam só ${d.left} cliente${d.left > 1 ? 's' : ''}!</p>`}
    ${d.endless ? '' : S.winStreak ? `<div class="streakwarn">${img('fire', '')}<span>Se desistir, você perde a <b>Sequência do Chef (${S.winStreak})</b> e 1 vida!</span></div>` : `<div class="streakwarn">${img('heart', '')}<span>Se desistir, você perde <b>1 vida</b>.</span></div>`}
    ${needs ? `<div class="needs"><span>Os clientes precisam de</span><div>${needs}</div></div>` : ''}
    <div class="cdown"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="arc" cx="20" cy="20" r="17"/></svg><b class="ring" data-t>${t}</b></div>
    <div class="col">
      ${scene.adContinueUsed ? '' : '<button class="btn blue" data-a="ad"><span class="ad-ico"></span>+2 espaços GRÁTIS</button>'}
      <button class="btn purple" data-a="gems">+2 espaços — ${GEM} ${cost}</button>
    </div>
    ${enough ? '' : `<div class="card hot" style="margin-top:3cqw"><span class="value">${fail.value} DE VALOR</span>
      <b style="font-size:5cqw">${pico(fail, 'mini')} ${fail.title}</b>${grantList(fail.grant)}
      <button class="btn green" data-a="fail">Continuar + pacote ${priceLabel(fail.usd, failOfferId())}</button></div>`}
    <div class="row"><button class="btn gray small hidden" data-a="giveup">Desistir</button></div>`, { closable: false });
  if (!enough) track('offer_shown', { id: failOfferId(), trigger: 'fail', level: d.n });
  track('continue_prompt', { level: d.n, cost, gems: S.gems });

  let paused = false;
  const tEl = $('[data-t]', m.root);
  const T = t, arc = $('.arc', m.root);
  const iv = setInterval(() => { if (paused) return; t--; tEl.textContent = t; arc.style.strokeDashoffset = 106.8 * (1 - t / T); if (t <= 3 && t > 0) sfx.tick(); if (t <= 0) giveUp(); }, 1000);
  setTimeout(() => $('[data-a="giveup"]', m.root)?.classList.remove('hidden'), 1500);
  function giveUp() { clearInterval(iv); m.close(); if (d.endless) return endlessOver(d); S.runs++; S.runsSinceOffer++; loseLevel(); track('level_fail', { n: d.n }); failedScreen(d.n); }
  const revive = (how) => { clearInterval(iv); m.close(); track('continue_' + how, { level: d.n }); scene.revive(); refresh(); };
  bind(m.root, {
    ad: async () => { paused = true; const ok = await Ads.rewarded('continue'); paused = false; if (ok) { scene.adContinueUsed = true; revive('ad'); } },
    gems: () => {
      if (S.gems >= cost) { S.gems -= cost; save(); return revive('gems'); }
      paused = true; clearInterval(iv); m.close();
      openShop(() => { if (S.gems >= cost) { S.gems -= cost; save(); revive('gems'); } else onLose(d); });
    },
    fail: async () => { paused = true; const ok = await buy(failOfferId()); paused = false; if (ok) { S.gems -= cost; save(); revive('fail_offer'); } },
    giveup: giveUp,
  });
}

function failedScreen(n) {
  const m = modal(`<h2>Fase ${n} não foi dessa vez</h2><p>Dica: olhe os ingredientes escondidos embaixo antes de tocar!</p>
    <p>${hasInfiniteLives() ? 'Vidas infinitas ativas!' : `Vidas: <b>${S.lives}</b>/${ECON.MAX_LIVES}`}</p>
    <div class="col"><button class="btn green playbig" data-a="retry">TENTAR DE NOVO</button><button class="btn gray small" data-a="home">Ir ao café</button></div>`, { closable: false });
  bind(m.root, {
    retry: () => { m.close(); afterLevel(true); },
    home: () => { m.close(); afterLevel(false); },
  });
}

function onWin(d) {
  const prev = S.stars[d.n] || 0;
  const gained = Math.max(0, d.stars - prev);
  S.stars[d.n] = Math.max(prev, d.stars);
  S.starBank += gained;
  const mult = ECON.HARD_MULT[levelTag(d.n)] || 1;
  const coins = (d.coins + ECON.WIN_BASE_COINS) * mult;
  grant({ coins: coins - d.coins }); // d.coins already credited live during the level
  const tierBefore = tier();
  addCrowns(mult);
  S.winStreak = Math.min(3, (S.winStreak || 0) + 1);
  if (d.n >= S.stage) S.stage = d.n + 1;
  S.runs++; S.runsSinceOffer++;
  const xpBefore = S.xp;
  const ups = addXp(d.served * 4);
  mission('win'); if (d.stars >= 3) mission('stars3');
  if (ups) grant(ECON.LEVEL_REWARD(S.level));
  pendingChest = Rw.roadWin(d.n) || pendingChest; // credited now (safe if the app closes), revealed after this dialog
  save();
  track('level_win', { n: d.n, stars: d.stars, coins, continues: scene.continues, chef: S.level });
  const pctFrom = ups ? 0 : Math.round((xpBefore / xpForLevel(S.level)) * 100);
  const pctTo = Math.round((S.xp / xpForLevel(S.level)) * 100);
  const nextIng = newIngAt(S.stage);
  const stars = [1, 2, 3].map((i) => img(i <= d.stars ? 'star' : 'star_off', `bigstar s${i}`)).join('');
  const m = modal(`<h2>Fase ${d.n} completa!</h2><div class="stars">${stars}</div>
    <div class="grant"><div>${COIN} +<b class="roll" data-to="${coins}">0</b>${mult > 1 ? ` <small>(x${mult})</small>` : ''}</div>${gained ? `<div>${STAR} +${gained}</div>` : ''}<div>${ico('pass', 'mini')} +${mult}</div></div>
    <div class="streakbox mini"><div class="flames">${[1, 2, 3].map((i) => `<i class="${i <= S.winStreak ? 'on' : ''}">${img('fire', '')}</i>`).join('')}</div><small>${S.winStreak >= 3 ? 'Sequência MÁXIMA!' : 'Sequência do Chef'}</small></div>
    ${tier() > tierBefore ? `<p class="near">${ico('pass', 'mini')} Passe do Chef: nível ${tier()} liberado!</p>` : ''}
    ${pendingChest ? `<p class="near">${ico('chest', 'mini')} Você completou o trecho! Seu baú vai abrir agora.</p>` : roadStrip(S.stage)}
    <div class="xpwrap"><span>Chef nv ${S.level}</span><div class="xpbar"><i style="width:${pctFrom}%"></i></div></div>
    ${ups ? `<div class="lvlup">${ico('up', 'mini')}<b>CHEF NÍVEL ${S.level}!</b>${grantList(ECON.LEVEL_REWARD(S.level))}</div>` : ''}
    ${ups ? unlockNote(S.level) : ''}
    ${nextIng ? `<p class="near nxt">Próxima fase: ingrediente novo! ${nextIng.map((k) => ingImg(k, 8)).join('')}</p>` : ''}
    <div class="col">
      <button class="btn blue" data-a="double"><span class="ad-ico"></span>DOBRAR moedas</button>
      <button class="btn green playbig" data-a="next">FASE ${S.stage}<span class="ad-ico" style="margin-left:.4em"></span></button>
      <button class="btn gray small" data-a="home">Ir ao café</button>
    </div>`, { closable: false, cls: 'winm' });
  setTimeout(() => { const b = $('.xpbar i', m.root); if (b) b.style.width = pctTo + '%'; }, 250);
  // juice: fanfare → each star lands with its own rising note + sparkle burst → coins count up → confetti
  sfx.win();
  [1, 2, 3].forEach((i) => setTimeout(() => { if (i > d.stars) return; sfx.star(i); burstAt($(`.bigstar.s${i}`, m.root), i === 3 ? 26 : 14); }, 380 + 300 * (i - 1)));
  setTimeout(() => rollNumber($('.roll', m.root), coins), 1250);
  setTimeout(() => confetti(d.stars >= 3 ? 110 : 60), 500);
  if (ups) setTimeout(() => sfx.levelUp(), 1700);
  bind(m.root, {
    double: async (b) => { if (await Ads.rewarded('double_coins')) { grant({ coins }); b.remove(); toast(`+${coins} moedas`); sfx.coin(); refresh(); } },
    next: () => { m.close(); afterLevel(true); },
    home: () => { m.close(); afterLevel(false); },
  });
}

async function afterLevel(again) {
  if (pendingChest) { // reward moment: open the chest and don't follow it with an ad or a sales popup
    const g = pendingChest; pendingChest = null;
    if (!again) showHome();
    await openChest(g);
    return again ? startLevel() : undefined;
  }
  await Ads.interstitial('level_end');
  const pop = pickHomePopup();
  if (again) {
    if (pop && pop !== 'piggy') return openOffer(pop, () => startLevel());
    return startLevel();
  }
  showHome();
  if (pop === 'piggy') openPiggy(); else if (pop) openOffer(pop);
}


// ------------------------------------------------------------------ PASSE DO CHEF (season pass)
function openPass() {
  const p = pass(), t = tier();
  const days = Math.ceil((seasonEndsAt() - Date.now()) / 86400000);
  const cell = (i, gold) => {
    const got = (gold ? p.gold : p.free).includes(i), open = i <= t && (!gold || p.premium);
    const r = reward(i, gold), big = gold && (i % 10 === 0);
    return `<div class="ptile ${gold ? 'gold' : ''} ${got ? 'got' : ''} ${open && !got ? 'ready' : ''} ${big ? 'big' : ''}" data-a="${open && !got ? 'claim' : 'noop'}" data-i="${i}" data-g="${gold ? 1 : 0}">
      ${r.cafe ? fimg(Object.keys(r.cafe.inv)[0], 'pimg') : ''}${grantList(r.cafe ? { ...r, cafe: null } : r)}${got ? `<i class="pcheck">${ico('check', 'mini')}</i>` : !gold || p.premium ? '' : `<i class="plock">${ico('lock', 'mini')}</i>`}</div>`;
  };
  const cols = Array.from({ length: ECON.PASS_TIERS }, (_, k) => k + 1).map((i) => `<div class="pcol ${i <= t ? 'reached' : ''} ${i % 10 === 0 ? 'mile' : ''}">${cell(i, true)}<div class="pnum">${i}</div>${cell(i, false)}</div>`).join('');
  const m = modal(`${ico('pass', 'hero')}<h2>Passe do Chef</h2>
    <p>Vença fases para ganhar coroas. Termina em <b>${days} dia${days > 1 ? 's' : ''}</b>.</p>
    <div class="pprog"><b>Nível ${t}</b><div class="xpbar"><i style="width:${t >= ECON.PASS_TIERS ? 100 : Math.round(tierProgress() * 100)}%"></i></div></div>
    <div class="plegend"><span class="gold">Trilha dourada</span><span>Trilha grátis</span></div><div class="pscroll">${cols}</div>
    ${p.premium ? '<p class="near">Trilha dourada liberada!</p>' : `<p style="font-size:3.2cqw;margin:0 0 1.5cqw">Móveis exclusivos, gemas e vidas infinitas — e recebe na hora tudo que já alcançou!</p><button class="btn gold" data-a="buy" style="width:100%">Liberar dourada <span style="white-space:nowrap">${priceLabel(PRODUCTS.pass.usd, 'pass')}</span></button>`}`);
  const sc = $('.pscroll', m.root); setTimeout(() => { sc.scrollLeft = Math.max(0, (t - 2) * sc.firstElementChild.offsetWidth); }, 30);
  track('pass_view', { tier: t, premium: p.premium });
  bind(m.root, {
    claim: (b) => { const r = claim(+b.dataset.i, b.dataset.g === '1'); if (r) { sfx.cash(); toast('Recompensa coletada!'); m.close(); openPass(); refresh(); } },
    noop: (b) => { if (b.dataset.g === '1' && !p.premium) toast('Libere a trilha dourada!'); else toast('Vença mais fases para chegar aqui!'); },
    buy: async () => { if (await buy('pass')) { const got = claimAll(); track('pass_buy', { tier: t, claimed: got.length }); m.close(); openPass(); toast(got.length ? `${got.length} recompensas coletadas!` : 'Trilha dourada liberada!'); refresh(); } },
  });
}

// ------------------------------------------------------------------ OFFER popup
function openOffer(id, onDone) {
  const p = PRODUCTS[id];
  if (offerState(id) === 'bought') return toast('Você já comprou!');
  const o = S.offers[id];
  const timer = o?.expiresAt ? `<div class="otimer">${ico('clock', 'mini')}Termina em <b data-exp="${o.expiresAt}"></b></div>` : '';
  const m = modal(`${pico(p, 'hero')}<h2>${p.title}</h2>${timer}
    ${p.value ? `<span class="value">${p.value} DE VALOR</span>` : ''}
    ${grantList(p.grant)}
    ${id === 'starter' ? '<p>Só uma vez por conta. Não volta mais!</p>' : ''}
    <button class="btn green" data-a="buy" style="font-size:7cqw;width:100%">${priceLabel(p.usd, id)}</button>`, { onClose: onDone });
  track('offer_view', { id });
  bind(m.root, { buy: async () => { if (await buy(id)) { m.close(); if (!onDone && !$('#hud')) showHome(); } } });
  refresh();
}

// ------------------------------------------------------------------ SHOP
function openShop(onClose) {
  pauseGame();
  track('shop_open', { from: scene.state });
  const offers = activeOffers();
  const card = (id) => {
    const p = PRODUCTS[id];
    return `<div class="card">${p.tag ? `<i class="tag">${p.tag}</i>` : ''}
      <div class="ico2">${pico(p)}</div><div class="amt">${p.title}</div>
      <button class="btn green small" data-a="buy" data-id="${id}">${priceLabel(p.usd, id)}</button></div>`;
  };
  const m = modal(`<div class="shop"><h2>Loja</h2>
    ${offers.length ? `<h3>Ofertas por tempo limitado</h3><div class="shopgrid">${offers.map((o) => `
      <div class="card wide hot ocard">${PRODUCTS[o.id].value ? `<i class="tag">${PRODUCTS[o.id].value} DE VALOR</i>` : ''}
        <div class="ohead">${pico(PRODUCTS[o.id], 'oico')}<div><div class="amt">${PRODUCTS[o.id].title}</div><span class="otimer sm">${ico('clock', 'mini')}<b data-exp="${o.expiresAt}"></b></span></div></div>
        ${grantList(PRODUCTS[o.id].grant)}
        <button class="btn green" data-a="buy" data-id="${o.id}">${priceLabel(PRODUCTS[o.id].usd, o.id)}</button></div>`).join('')}</div>` : ''}
    ${pass().premium ? '' : `<div class="card wide hot" data-a="pass"><div class="ico2">${ico('pass')}</div><div style="flex:1;text-align:left"><div class="amt">Passe do Chef Dourado</div><small>Móveis exclusivos + gemas + vidas infinitas · nível ${tier()}/${ECON.PASS_TIERS}</small></div><button class="btn gold small" data-a="pass">Ver</button></div>`}
    <h3>${GEM} Gemas</h3><div class="shopgrid">
      <div class="card">${ico('ad', 'card')}<div class="amt">10 Gemas</div><button class="btn blue small" data-a="freegems"><span class="ad-ico"></span>Grátis</button></div>
      ${['gems100', 'gems550', 'gems1200', 'gems2600', 'gems7000'].map(card).join('')}
    </div>
    <h3>Especiais</h3><div class="shopgrid">${S.noAds ? '' : card('noAds')}<div class="card">${ico('piggy', 'card')}<div class="amt">Cofrinho</div><button class="btn gold small" data-a="piggy">Abrir</button></div><div class="card">${ico('vip', 'card')}<div class="amt">Temas do Café</div><button class="btn gold small" data-a="themes">Ver</button></div></div>
    <h3>Boosters</h3><div class="shopgrid">
      ${Object.entries(BOOSTERS).map(([k, b]) => `<div class="card">${img(b.img, '', 'width:14cqw')}<div class="amt">${b.name} (${S.boosters[k] || 0})</div>
        <button class="btn gold small" data-a="bbuy" data-k="${k}">${COIN} ${ECON.BOOSTER_COINS}</button></div>`).join('')}
    </div>
    <div class="row"><button class="btn gray small" data-a="restore">Restaurar compras</button></div>
  </div>`, { onClose: () => { resumeGame(); onClose?.(); } });
  bind(m.root, {
    buy: async (b) => { if (await buy(b.dataset.id)) m.close(); },
    freegems: async () => { if (await Ads.rewarded('shop_gems')) { grant({ gems: 10 }); toast(`+10 ${GEM}`); refresh(); } },
    bbuy: (b) => {
      if (S.coins < ECON.BOOSTER_COINS) return toast('Moedas insuficientes');
      S.coins -= ECON.BOOSTER_COINS; grant({ boosters: { [b.dataset.k]: 1 } }); sfx.coin();
      b.closest('.card').querySelector('.amt').textContent = `${BOOSTERS[b.dataset.k].name} (${S.boosters[b.dataset.k]})`;
      refresh();
    },
    restore: async () => { await IAP.restore(); toast('Compras restauradas'); },
    piggy: () => { m.close(); openPiggy(); },
    themes: () => { m.close(); openEdit('themes'); },
    pass: () => { m.close(); openPass(); },
  });
  refresh();
}

// ------------------------------------------------------------------ PIGGY
function openPiggy() {
  const can = S.piggy >= ECON.PIGGY_MIN_BREAK;
  const pct = Math.round((S.piggy / ECON.PIGGY_MAX) * 100);
  const m = modal(`${ico('piggy', 'hero')}<h2>Cofrinho</h2>
    <p>Cada cliente servido guarda ${ECON.PIGGY_PER_ORDER} ${GEM} aqui. Quebre para pegar tudo!</p>
    <div class="big">${GEM} ${S.piggy}</div>
    <div class="level" style="margin:2cqw auto"><div class="bar"><i style="width:${pct}%"></i></div></div>
    <p>${S.piggy >= ECON.PIGGY_MAX ? '<b class="near">CHEIO! Novas gemas estão sendo perdidas!</b>' : `Máximo: ${ECON.PIGGY_MAX}${GEM}`}</p>
    <button class="btn green" data-a="break" ${can ? '' : 'disabled'} style="width:100%">${can ? 'Quebrar ' + priceLabel(PRODUCTS.piggy.usd, 'piggy') : `Junte ${ECON.PIGGY_MIN_BREAK}${GEM} para quebrar`}</button>`);
  track('piggy_view', { piggy: S.piggy });
  bind(m.root, {
    break: async () => { const gems = S.piggy; if (await buy('piggy', { gems })) { S.piggy = 0; save(); m.close(); toast(`+${gems} ${GEM}`); showHome(); } },
  });
}
bus.on('served', () => { S.piggy = Math.min(ECON.PIGGY_MAX, S.piggy + ECON.PIGGY_PER_ORDER); save(); });

// ------------------------------------------------------------------ DAILY
function openDaily() {
  const ready = S.daily.lastDay !== today();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const streak = ready ? (S.daily.lastDay === yesterday ? S.daily.streak : 0) : S.daily.streak - 1;
  const day = ((streak % 7) + 7) % 7;
  const R = ECON.DAILY_REWARDS;
  const m = modal(`${ico('daily', 'hero')}<h2>Recompensa Diária</h2><p>Volte todo dia — a sequência zera se faltar um dia!</p>
    <div class="shopgrid" style="grid-template-columns:repeat(4,1fr)">
      ${R.map((g, i) => `<div class="card ${i === day ? 'hot' : ''}" style="padding:2cqw;${i < day ? 'opacity:.4' : ''}"><b>Dia ${i + 1}</b>${grantList(g)}</div>`).join('')}
    </div>
    <div class="col">${ready ? `<button class="btn blue" data-a="x2"><span class="ad-ico"></span>Pegar em DOBRO</button><button class="btn green" data-a="claim">Pegar</button>` : `<p>${ico('clock', 'mini')} Volte amanhã!</p>`}</div>`);
  const claim = (mult) => {
    for (let i = 0; i < mult; i++) grant(R[day]);
    S.daily = { lastDay: today(), streak: streak + 1 };
    save(); sfx.cash(); track('daily_claim', { day, mult }); m.close(); showHome();
  };
  bind(m.root, { claim: () => claim(1), x2: async () => { if (await Ads.rewarded('daily_x2')) claim(2); } });
}

// ------------------------------------------------------------------ LIVES
function openLives() {
  tickLives();
  if (S.adLives.day !== today()) S.adLives = { day: today(), n: 0 };
  const adLeft = ECON.AD_LIVES_PER_DAY - S.adLives.n;
  track('lives_view', { lives: S.lives });
  const m = modal(`<h2>${S.lives <= 0 ? `${ico('heartbreak', 'mini')} Sem vidas!` : 'Vidas'}</h2>
    ${img('heart', '', 'width:20cqw')}<div class="big">${hasInfiniteLives() ? '∞' : S.lives}</div><p>${S.lives >= ECON.MAX_LIVES ? 'Vidas cheias!' : 'Próxima vida em <b data-v="lifetimer"></b>'}</p>
    <div class="col">
      <button class="btn blue" data-a="ad" ${adLeft > 0 && S.lives < ECON.MAX_LIVES ? '' : 'disabled'}><span class="ad-ico"></span>+1 vida (${adLeft}/${ECON.AD_LIVES_PER_DAY} hoje)</button>
      <button class="btn purple" data-a="refill" ${S.lives < ECON.MAX_LIVES ? '' : 'disabled'}>Encher vidas ${GEM} ${ECON.REFILL_LIVES_GEMS}</button>
      <button class="btn green capbtn" data-a="inf"><span>Vidas infinitas 2h</span><b>${priceLabel(PRODUCTS.infLives.usd, 'infLives')}</b></button>
    </div>`);
  bind(m.root, {
    ad: async () => { if (await Ads.rewarded('life')) { S.adLives.n++; grant({ lives: 1 }); m.close(); showHome(); } },
    refill: () => { if (S.gems < ECON.REFILL_LIVES_GEMS) { m.close(); return openShop(); } S.gems -= ECON.REFILL_LIVES_GEMS; S.lives = ECON.MAX_LIVES; save(); m.close(); showHome(); },
    inf: async () => { if (await buy('infLives')) { m.close(); showHome(); } },
  });
  refresh();
}

// ------------------------------------------------------------------ SETTINGS / DEBUG
function openSettings() {
  const st = settings();
  const tog = (k, label) => `<button class="tgl ${st[k] ? 'on' : ''}" data-a="tgl" data-k="${k}"><span>${label}</span><i></i></button>`;
  const m = modal(`${ico('settings', 'hero')}<h2>Configurações</h2>
    <div class="col">
      ${tog('music', 'Música')}${tog('sfx', 'Sons')}${tog('vib', 'Vibração')}
      <button class="btn gray small" data-a="restore">Restaurar compras</button>
      <div class="row" style="gap:2cqw"><button class="btn gray small" data-a="privacy">Privacidade</button><button class="btn gray small" data-a="terms">Termos</button><button class="btn gray small" data-a="credits">Créditos</button></div>
      ${import.meta.env.DEV ? `<button class="btn gray small" data-a="reset">Resetar progresso (dev)</button>
      <button class="btn gray small" data-a="cheat">Avançar 25h (dev)</button>
      <button class="btn gray small" data-a="stars">+10 estrelas (dev)</button>` : ''}
    </div>
    <p class="pid">ID do jogador: ${playerId()} · v${__APP_VERSION__}</p>
    ${import.meta.env.DEV ? `<p style="font-size:3cqw;text-align:left">Fase ${S.stage} · Chef nv ${S.level} · Gasto: US$ ${S.spentUsd} · Compras: ${S.purchases.length} · Intersticiais: ${S.interstitialsSeen}<br>${Object.entries(eventCounts()).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>` : ''}`);
  bind(m.root, {
    tgl: (b) => { st[b.dataset.k] = !st[b.dataset.k]; b.classList.toggle('on', st[b.dataset.k]); applySettings(); if (b.dataset.k === 'vib' && st.vib) navigator.vibrate?.(30); },
    restore: async () => { await IAP.restore(); toast('Compras restauradas'); },
    privacy: () => window.open('privacy.html', '_blank'),
    terms: () => window.open('privacy.html#termos', '_blank'),
    credits: () => modal(`<h2>Créditos</h2><p style="font-size:3.4cqw">Jogo: Chef Mania<br><br>Modelos 3D (CC0): KayKit — Kay Lousberg (kaylousberg.com)<br>Personagens (CC0): Mini Characters — Kenney (kenney.nl)<br><br>Música e sons: gerados pelo jogo.</p>`),
    reset: () => resetSave(),
    stars: () => { S.starBank += 10; save(); m.close(); showHome(); },
    cheat: () => {
      const d = 25 * 3600 * 1000;
      S.livesTs -= d; S.daily.lastDay = '';
      for (const k in S.offers) { if (S.offers[k].expiresAt) S.offers[k].expiresAt -= d; S.offers[k].shownAt -= d; }
      save(); m.close(); showHome(); toast('+25h');
    },
  });
}

// ------------------------------------------------------------------ init
export function initUI(gameScene, cafeScene) {
  if (import.meta.env.DEV || import.meta.env.VITE_DEBUG) { window.__S = S; window.__bus = bus; window.__sfx = sfx; } // dev-only handles for automated playtests
  initNative({ onPause: () => { if (!$('.modal-bg')) openPause(); } });
  // every button: click sound panned to where it is + squash/overshoot (CSS .press)
  ui().addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .railbtn, .iconbtn, .dock button, .pill[data-a], .card[data-a]');
    if (!b || b.disabled) return;
    sfx.tap(e.clientX); b.classList.remove('press'); void b.offsetWidth; b.classList.add('press');
  }, true);
  scene = gameScene;
  cafeS = cafeScene;
  bus.on('stoveTap', onStove);
  bus.on('counterTap', () => (Math.floor(cafe().cash || 0) ? openCash() : toast(`Porções no balcão: ${servingsLeft()} — cozinhe nos fogões!`)));
  bus.on('cafeChanged', refresh);
  bus.on('cafeSelect', (it) => { const t = $('#cafeEdit .seltools'); if (!t) return; t.classList.toggle('hidden', !it); if (it) t.querySelector('.selname').textContent = FURN[it.id].name; });
  S.sessions++;
  save();
  track('session_start', { n: S.sessions, payer: isPayer() });
  bus.on('levelLose', onLose);
  bus.on('levelWin', onWin);
  bus.on('earn', (n) => { S.coins += n; save(); refresh(); mission('earn', n); });
  bus.on('cafeServed', () => mission('serve'));
  bus.on('mystery', () => {
    const R = [{ gems: 5 }, { coins: 60 }, { boosters: { magnet: 1 } }, { boosters: { hint: 2 } }, { gems: 10 }, { boosters: { slot: 1 } }];
    const g = R[Math.floor(Math.random() * R.length)];
    grant(g); toast('Cliente misterioso!' + grantList(g)); renderBoosters(); refresh();
  });
  setInterval(() => { refresh(); if ((S.ftue ?? 0) < 3 && $('#home') && !$('.modal-bg')) ftue(); }, 1000);
  if (S.runs === 0) startLevel(1); else { showHome(); openCash(true); }
}

