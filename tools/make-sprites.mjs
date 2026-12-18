// Generates all game sprites as detailed vector SVGs → public/sprites/*.svg
// Style: chunky cartoon, dark warm outline, radial gradients, glossy highlight, soft shadow.
import { mkdirSync, writeFileSync } from 'node:fs';
import { FURN } from '../src/cafeCatalog.js';

const OUT = new URL('../public/sprites/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const OL = '#3b1f2b';
const SW = 5;
let gid = 0;
const id = (p) => `${p}${gid++}`;

const svg = (w, h, body, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
const rg = (i, c1, c2, cx = 0.35, cy = 0.3, r = 0.85) =>
  `<radialGradient id="${i}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`;
const lg = (i, c1, c2, x2 = 0, y2 = 1) =>
  `<linearGradient id="${i}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
const shadow = (cx, cy, rx, ry, o = 0.25) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="${o}"/>`;
const shine = (cx, cy, rx, ry, rot = -30, o = 0.55) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${rot} ${cx} ${cy})"/>`;
const save = (name, s) => writeFileSync(new URL(name + '.svg', OUT), s);

// ============================================================ INGREDIENTS (128)
function tomato() {
  const g = id('t'), l = id('l');
  return svg(128, 128, `
    ${shadow(64, 114, 40, 8)}
    <path d="M64 30c26 0 46 16 46 42s-20 42-46 42-46-16-46-42 20-42 46-42z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M40 46c-6 10-8 22-4 34" stroke="#b3132b" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>
    <path d="M88 46c6 10 8 22 4 34" stroke="#b3132b" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>
    ${shine(46, 52, 12, 7)}
    <path d="M64 40l-8-12 8 4 8-6-2 12 14 0-12 7 6 10-14-7-12 8 2-12-14-2z" fill="url(#${l})" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M64 32v-14" stroke="${OL}" stroke-width="9" stroke-linecap="round"/>
    <path d="M64 32v-14" stroke="#3c9a3f" stroke-width="4" stroke-linecap="round"/>`,
    rg(g, '#ff8a80', '#d81b3c') + lg(l, '#7be07f', '#2e8b3a'));
}
function cheese() {
  const g = id('c');
  return svg(128, 128, `
    ${shadow(64, 112, 46, 8)}
    <path d="M14 76L96 30l20 30v34c0 4-3 6-6 6H20c-4 0-6-3-6-6z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M14 76L96 30l20 30z" fill="#ffe680" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M14 76h102" stroke="${OL}" stroke-width="4"/>
    <ellipse cx="40" cy="88" rx="9" ry="6" fill="#e9a91f" stroke="#c98612" stroke-width="2"/>
    <ellipse cx="74" cy="92" rx="6" ry="4" fill="#e9a91f" stroke="#c98612" stroke-width="2"/>
    <ellipse cx="98" cy="84" rx="7" ry="5" fill="#e9a91f" stroke="#c98612" stroke-width="2"/>
    <ellipse cx="78" cy="56" rx="7" ry="3.5" fill="#f2c34a"/>
    <ellipse cx="54" cy="64" rx="5" ry="2.5" fill="#f2c34a"/>
    ${shine(90, 44, 10, 4, -30, 0.6)}`,
    lg(g, '#ffd54a', '#f0a91c'));
}
function lettuce() {
  const g = id('g');
  return svg(128, 128, `
    ${shadow(64, 114, 42, 8)}
    <path d="M64 112c-30 0-48-18-46-44 2-20 12-32 22-36 2-10 12-16 22-12 8-6 22-4 26 6 12 2 22 14 22 30 4 6 4 18-2 26-6 16-22 30-44 30z"
      fill="url(#${g})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M64 108V44M64 70L42 52M64 84L36 72M64 70l22-18M64 86l26-12M64 98l-18-6M64 98l18-6" stroke="#c8f5b0" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M30 60c6-4 12-4 16 0M78 40c6-4 14-2 18 4" stroke="#2f8f3a" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${shine(46, 48, 10, 6)}`,
    rg(g, '#a6f08a', '#2fa043', 0.5, 0.4));
}
function bread() {
  const g = id('b'), t = id('bt');
  return svg(128, 128, `
    ${shadow(64, 112, 48, 8)}
    <path d="M16 70c0-24 22-40 48-40s48 16 48 40v22c0 8-6 14-14 14H30c-8 0-14-6-14-14z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M22 66c0-18 18-30 42-30s42 12 42 30c0 6-6 8-12 8H34c-6 0-12-2-12-8z" fill="url(#${t})"/>
    <path d="M40 46l10 14M60 40l8 18M80 44l6 14" stroke="#8a4a14" stroke-width="5" stroke-linecap="round"/>
    <path d="M40 46l10 14M60 40l8 18M80 44l6 14" stroke="#ffd9a0" stroke-width="2" stroke-linecap="round"/>
    ${shine(44, 46, 12, 5, -20, 0.5)}`,
    lg(g, '#e8a25a', '#b4621f') + lg(t, '#f6c27a', '#d98a3a'));
}
function meat() {
  const g = id('m');
  return svg(128, 128, `
    ${shadow(64, 112, 48, 8)}
    <path d="M22 54c6-20 30-28 52-24 22 4 38 18 36 38-2 22-24 38-50 38-26 0-46-12-42-30 1-8 2-14 4-22z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M30 52c10-14 34-18 52-12 14 4 22 14 22 24" stroke="#fff1ec" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="M42 74c10 4 22 2 30-6M50 90c10 2 22-2 28-10" stroke="#f7c9c0" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
    <circle cx="86" cy="80" r="11" fill="#fff6e8" stroke="${OL}" stroke-width="4"/>
    <circle cx="86" cy="80" r="4" fill="#e8d2b0"/>
    ${shine(44, 46, 10, 5)}`,
    rg(g, '#e86a6a', '#a12a3a', 0.4, 0.35));
}
function fish() {
  const g = id('f');
  return svg(128, 128, `
    ${shadow(60, 112, 44, 7)}
    <path d="M100 64l22-22v44z" fill="#2b7fd1" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M10 64c10-26 44-36 70-26 14 6 22 16 24 26-2 10-10 20-24 26-26 10-60 0-70-26z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M52 40c6-10 18-14 28-10l-6 12z" fill="#2b7fd1" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M14 66c20 12 56 14 86 0" stroke="#d6f0ff" stroke-width="4" fill="none" opacity=".8"/>
    <path d="M56 56c4 4 4 12 0 16M68 54c4 5 4 15 0 20M80 56c4 4 4 12 0 16" stroke="#1d5fa3" stroke-width="3" fill="none" opacity=".6"/>
    <circle cx="32" cy="58" r="8" fill="#fff" stroke="${OL}" stroke-width="3"/><circle cx="34" cy="58" r="4" fill="${OL}"/>
    ${shine(44, 46, 10, 4, -15)}`,
    rg(g, '#8fd6ff', '#2b88d8', 0.4, 0.3));
}

// ============================================================ BLOCK TILE (per color) 96
function tile(c1, c2, edge) {
  const g = id('tile');
  return svg(96, 96, `
    <rect x="4" y="8" width="88" height="84" rx="18" fill="${edge}"/>
    <rect x="4" y="4" width="88" height="82" rx="18" fill="url(#${g})" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
    <rect x="12" y="10" width="72" height="22" rx="10" fill="#fff" opacity=".28"/>`,
    lg(g, c1, c2));
}

// ============================================================ OBSTACLE & SPECIALS
function plate() {
  return svg(96, 96, `
    <rect x="4" y="8" width="88" height="84" rx="18" fill="#7d7a8c"/>
    <rect x="4" y="4" width="88" height="82" rx="18" fill="#bdb9cc"/>
    <ellipse cx="48" cy="46" rx="34" ry="30" fill="#f4f4f8" stroke="${OL}" stroke-width="4"/>
    <ellipse cx="48" cy="46" rx="22" ry="19" fill="#e2e2ea"/>
    <path d="M34 40c4 6 12 8 18 4M52 52c6 2 10 0 12-4" stroke="#9b7a3c" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <circle cx="38" cy="54" r="4" fill="#a8562e" opacity=".8"/><circle cx="60" cy="38" r="3" fill="#6a9a2e" opacity=".8"/>
    <path d="M70 18l6-8M78 24l8-4" stroke="#7a7a90" stroke-width="3" stroke-linecap="round"/>`);
}
function fire() {
  const g = id('fi'), g2 = id('fi2');
  return svg(96, 96, `
    <rect x="4" y="8" width="88" height="84" rx="18" fill="#8a1f0f"/>
    <rect x="4" y="4" width="88" height="82" rx="18" fill="url(#${g2})"/>
    <path d="M48 12c4 14 20 20 20 40 0 14-10 26-20 26s-20-12-20-26c0-10 6-14 8-22 4 6 4 10 8 12 2-10 0-20 4-30z" fill="url(#${g})" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M48 44c2 8 10 10 10 20 0 6-4 12-10 12s-10-6-10-12c0-6 6-10 10-20z" fill="#fff3a0"/>
    <path d="M10 46h14M72 46h14M48 4v4M48 86v4" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>`,
    lg(g, '#ffd23f', '#ff4d1a') + rg(g2, '#ff9a5a', '#d4381a', 0.5, 0.4));
}
function bomb() {
  const g = id('bo'), g2 = id('bo2');
  return svg(96, 96, `
    <rect x="4" y="8" width="88" height="84" rx="18" fill="#2c1f4a"/>
    <rect x="4" y="4" width="88" height="82" rx="18" fill="url(#${g2})"/>
    <circle cx="46" cy="52" r="26" fill="url(#${g})" stroke="${OL}" stroke-width="4"/>
    <rect x="52" y="20" width="14" height="12" rx="3" transform="rotate(35 59 26)" fill="#6b6b80" stroke="${OL}" stroke-width="3"/>
    <path d="M64 22c6-8 12-8 16-4" stroke="#c9a46a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="82" cy="16" r="7" fill="#ffd23f"/><circle cx="82" cy="16" r="3" fill="#fff"/>
    ${shine(36, 42, 8, 5)}`,
    rg(g, '#7a7a9a', '#20202e') + rg(g2, '#b98aff', '#5b2fb5', 0.5, 0.4));
}

// ============================================================ DISHES (128)
function salad() {
  return svg(128, 128, `
    ${shadow(64, 116, 48, 7)}
    <circle cx="44" cy="56" r="18" fill="#58c35a" stroke="${OL}" stroke-width="4"/>
    <circle cx="82" cy="52" r="18" fill="#7ad36a" stroke="${OL}" stroke-width="4"/>
    <circle cx="64" cy="44" r="16" fill="#9be07f" stroke="${OL}" stroke-width="4"/>
    <circle cx="56" cy="62" r="9" fill="#ff5a6a" stroke="${OL}" stroke-width="3"/><circle cx="56" cy="62" r="4" fill="#ffb3b8"/>
    <circle cx="80" cy="64" r="8" fill="#ffd23f" stroke="${OL}" stroke-width="3"/>
    <path d="M14 66h100c0 26-22 44-50 44S14 92 14 66z" fill="#5fc7d9" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M20 74h88" stroke="#fff" stroke-width="5" opacity=".6"/>
    <path d="M30 90c10 6 22 8 34 8" stroke="#2f8fa6" stroke-width="4" fill="none" stroke-linecap="round"/>`);
}
function pizza() {
  const s = id('ps');
  let pep = '';
  [[44, 50], [80, 46], [62, 72], [38, 80], [88, 78]].forEach(([x, y]) => { pep += `<circle cx="${x}" cy="${y}" r="9" fill="#c8323e" stroke="${OL}" stroke-width="3"/><circle cx="${x - 2}" cy="${y - 3}" r="3" fill="#ff8a8a"/>`; });
  return svg(128, 128, `
    ${shadow(64, 116, 50, 7)}
    <circle cx="64" cy="64" r="52" fill="#e3a052" stroke="${OL}" stroke-width="${SW}"/>
    <circle cx="64" cy="64" r="42" fill="url(#${s})"/>
    <path d="M30 50c8-4 14 6 22 2s10-10 20-6 12 10 22 6M28 74c10 4 16-4 24 0s12 10 22 6 10-8 22-4" stroke="#ffe28a" stroke-width="10" fill="none" stroke-linecap="round" opacity=".95"/>
    ${pep}
    <path d="M64 12v104M18 40l92 48M18 88l92-48" stroke="#9a5a22" stroke-width="2" opacity=".5"/>
    <circle cx="50" cy="62" r="2.5" fill="#3e8b3a"/><circle cx="74" cy="60" r="2.5" fill="#3e8b3a"/><circle cx="70" cy="88" r="2.5" fill="#3e8b3a"/>`,
    rg(s, '#ff7a5a', '#d8402a', 0.5, 0.5));
}
function sandwich() {
  return svg(128, 128, `
    ${shadow(64, 116, 48, 7)}
    <path d="M14 96L64 20l50 76z" fill="#f3c27c" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M14 96h100v10H14z" fill="#d89a4e" stroke="${OL}" stroke-width="4"/>
    <path d="M18 92c8-6 12 4 20-2s12 4 20-2 12 4 20-2 12 4 20-2 8 4 12 2" stroke="#4fd16b" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M26 84h76" stroke="#ffc93c" stroke-width="8" stroke-linecap="round"/>
    <path d="M34 76h60" stroke="#ff5a6a" stroke-width="7" stroke-linecap="round"/>
    <path d="M30 70L64 26l34 44z" fill="#fde3b4" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    ${shine(56, 46, 8, 4, -50)}`);
}
function burger() {
  const t = id('bt'), b = id('bb');
  let ses = '';
  [[44, 36], [60, 30], [78, 34], [90, 44], [52, 46], [70, 44]].forEach(([x, y]) => { ses += `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="2" fill="#fff4d6" transform="rotate(-20 ${x} ${y})"/>`; });
  return svg(128, 128, `
    ${shadow(64, 118, 50, 7)}
    <path d="M18 92h92c0 10-8 18-18 18H36c-10 0-18-8-18-18z" fill="url(#${b})" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="16" y="74" width="96" height="16" rx="8" fill="#6b3420" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M18 74l14 12 10-10 14 12 12-12 14 12 12-12 16 10V70H18z" fill="#ffc93c" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M14 66c6-6 10 4 18-2s10 4 18-2 10 4 18-2 10 4 18-2 10 4 18-2 8 4 10 2v8H14z" fill="#4fd16b" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M14 60c0-28 22-44 50-44s50 16 50 44z" fill="url(#${t})" stroke="${OL}" stroke-width="${SW}"/>
    ${ses}
    ${shine(40, 34, 12, 5, -25, 0.45)}`,
    rg(t, '#f8c272', '#cf7a2c', 0.4, 0.3) + lg(b, '#e8a25a', '#b4621f'));
}
function taco() {
  return svg(128, 128, `
    ${shadow(64, 116, 50, 7)}
    <path d="M22 60c4-8 10-4 14-10s12-2 16-8 12 0 18-6 12 2 16-2 10 4 14 4 6 8 8 12z" fill="#4fd16b" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="48" cy="54" r="7" fill="#ff5a6a" stroke="${OL}" stroke-width="3"/><circle cx="76" cy="46" r="7" fill="#ff5a6a" stroke="${OL}" stroke-width="3"/>
    <path d="M34 58c8-4 14 2 22-2s14 2 22-2 14 2 18 0" stroke="#8a3a22" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M10 104c0-34 24-52 54-52s54 18 54 52z" fill="#ffcc4d" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M24 96c4-20 20-32 40-32" stroke="#fff3c4" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
    <circle cx="50" cy="86" r="2.5" fill="#d9952a"/><circle cx="74" cy="80" r="2.5" fill="#d9952a"/><circle cx="90" cy="92" r="2.5" fill="#d9952a"/>`);
}
function sushi() {
  return svg(128, 128, `
    ${shadow(64, 112, 50, 7)}
    <rect x="16" y="56" width="96" height="46" rx="20" fill="#fbfbf4" stroke="${OL}" stroke-width="${SW}"/>
    <circle cx="36" cy="80" r="3" fill="#e6e6d6"/><circle cx="58" cy="90" r="3" fill="#e6e6d6"/><circle cx="84" cy="84" r="3" fill="#e6e6d6"/>
    <path d="M12 60c10-26 94-26 104 0 0 8-6 10-14 10H26c-8 0-14-2-14-10z" fill="#ff8a5a" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M30 48l12 18M52 44l10 22M74 44l8 22M94 48l6 18" stroke="#ffe0cc" stroke-width="5" stroke-linecap="round"/>
    <rect x="54" y="40" width="20" height="64" rx="4" fill="#2a3a2a" stroke="${OL}" stroke-width="4"/>
    ${shine(36, 52, 10, 4, -10)}`);
}
function friedFish() {
  return svg(128, 128, `
    ${shadow(64, 116, 52, 7)}
    <ellipse cx="64" cy="84" rx="58" ry="26" fill="#f4f4f8" stroke="${OL}" stroke-width="${SW}"/>
    <ellipse cx="64" cy="84" rx="44" ry="18" fill="#e2e2ea"/>
    <path d="M92 74l20-14v32z" fill="#d98a2a" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M18 76c8-18 40-24 62-16 10 4 14 10 16 16-2 6-6 12-16 16-22 8-54 2-62-16z" fill="#f0a43a" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M40 66l6 6M52 64l6 6M64 64l6 6M44 80l6 6M58 80l6 6" stroke="#c9741a" stroke-width="3" stroke-linecap="round"/>
    <circle cx="30" cy="72" r="4" fill="${OL}"/>
    <path d="M96 52a14 14 0 0 1 20 16z" fill="#ffe14a" stroke="${OL}" stroke-width="4"/>
    <path d="M100 56l10 8" stroke="#fff6b0" stroke-width="3"/>`);
}

// ============================================================ CUSTOMERS (128, 3 moods)
const SKIN = ['#ffd7b5', '#f1b98a', '#c98b5e', '#8d5a3b', '#ffe0c4', '#e0a370'];
const HAIR = ['#3b2314', '#f0c040', '#1d1d24', '#a0461d', '#d9d9e0', '#5a2a6a'];
const SHIRT = ['#ff6f91', '#4fa3ff', '#7ad36a', '#ffb84d', '#b98aff', '#ff7a5a'];
function hairStyle(k, color) {
  const s = `fill="${color}" stroke="${OL}" stroke-width="4" stroke-linejoin="round"`;
  switch (k) {
    case 0: return `<path d="M30 56c-4-26 14-40 34-40s38 14 34 40c-6-10-18-16-34-16s-28 6-34 16z" ${s}/><circle cx="64" cy="14" r="12" ${s}/>`; // bun
    case 1: return `<path d="M28 60c-2-28 16-42 36-42s38 14 36 42c-4-4-8-14-10-18-14 6-36 8-52 2-4 6-8 12-10 16z" ${s}/>`; // short
    case 2: return `<path d="M30 54c0-22 16-34 34-34s34 12 34 34c-10-8-22-12-34-12s-24 4-34 12z" ${s}/><path d="M38 86c6 16 46 16 52 0-4 22-48 22-52 0z" ${s}/>`; // beard
    case 3: return `<path d="M30 58c-2-26 14-40 34-40s36 14 34 40c-8-8-20-14-34-14s-26 6-34 14z" ${s}/><circle cx="24" cy="66" r="11" ${s}/><circle cx="104" cy="66" r="11" ${s}/>`; // pigtails
    case 4: return `${[30, 42, 54, 66, 78, 90, 98].map((x, i) => `<circle cx="${x}" cy="${30 + (i % 2) * 6}" r="12" ${s}/>`).join('')}`; // curly
    default: return `<path d="M26 50c0-20 16-32 38-32s38 12 38 32z" fill="#e8443a" stroke="${OL}" stroke-width="4"/><path d="M60 50h52c4 0 4 8 0 8H60z" fill="#c22f28" stroke="${OL}" stroke-width="4"/><circle cx="64" cy="20" r="5" fill="#fff" stroke="${OL}" stroke-width="3"/>`; // cap
  }
}
function customer(k, mood) {
  const v = Math.floor(k / 6);
  const skin = SKIN[(k + v * 3) % 6], hair = HAIR[(k + v * 2) % 6], shirt = SHIRT[(k + v * 4) % 6];
  const g = id('sk');
  const mouth = mood === 'happy'
    ? `<path d="M50 82c6 10 22 10 28 0z" fill="#8a2a3a" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="M54 84c4 3 16 3 20 0" stroke="#ff8a9a" stroke-width="3"/>`
    : mood === 'ok' ? `<path d="M52 84h24" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`
      : `<path d="M50 88c6-8 22-8 28 0" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const brows = mood === 'angry'
    ? `<path d="M38 52l16 6M90 52l-16 6" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`
    : `<path d="M40 54c4-4 10-4 14 0M74 54c4-4 10-4 14 0" stroke="${OL}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const extra = mood === 'angry' ? `<path d="M100 30l8-8M104 40l10-2M96 22l2-10" stroke="#ff3b3b" stroke-width="4" stroke-linecap="round"/>` : '';
  return svg(128, 128, `
    <path d="M20 128c0-26 20-36 44-36s44 10 44 36z" fill="${shirt}" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M52 94l12 12 12-12" fill="#fff" stroke="${OL}" stroke-width="3"/>
    <circle cx="64" cy="64" r="36" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <circle cx="28" cy="66" r="7" fill="${skin}" stroke="${OL}" stroke-width="4"/><circle cx="100" cy="66" r="7" fill="${skin}" stroke="${OL}" stroke-width="4"/>
    ${hairStyle(k % 6, hair)}
    ${brows}
    <ellipse cx="48" cy="66" rx="5" ry="6" fill="${OL}"/><ellipse cx="80" cy="66" rx="5" ry="6" fill="${OL}"/>
    <circle cx="50" cy="64" r="2" fill="#fff"/><circle cx="82" cy="64" r="2" fill="#fff"/>
    <ellipse cx="40" cy="78" rx="6" ry="4" fill="#ff8a8a" opacity="${mood === 'angry' ? 0.9 : 0.5}"/><ellipse cx="88" cy="78" rx="6" ry="4" fill="#ff8a8a" opacity="${mood === 'angry' ? 0.9 : 0.5}"/>
    ${mouth}${extra}`,
    rg(g, '#fff', skin, 0.4, 0.3, 0.7));
}

// ============================================================ CAFÉ (stove, recipes, furniture)
function stove() {
  const g = id('st');
  return svg(160, 160, `
    ${shadow(80, 152, 66, 7)}
    <rect x="16" y="40" width="128" height="108" rx="12" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="12" y="30" width="136" height="20" rx="8" fill="#3e3e52" stroke="${OL}" stroke-width="${SW}"/>
    <ellipse cx="52" cy="38" rx="20" ry="5" fill="#222" stroke="#666" stroke-width="2"/><ellipse cx="108" cy="38" rx="20" ry="5" fill="#222" stroke="#666" stroke-width="2"/>
    <rect x="32" y="74" width="96" height="58" rx="8" fill="#2a2a3a" stroke="${OL}" stroke-width="4"/>
    <rect x="40" y="82" width="80" height="40" rx="6" fill="#ff9a4a" opacity=".35"/>
    <rect x="48" y="62" width="64" height="6" rx="3" fill="#ccc" stroke="${OL}" stroke-width="2"/>
    <circle cx="34" cy="58" r="5" fill="#ff5a5a" stroke="${OL}" stroke-width="2"/><circle cx="126" cy="58" r="5" fill="#ff5a5a" stroke="${OL}" stroke-width="2"/>
    ${shine(40, 50, 14, 3, 0, 0.35)}`,
    lg(g, '#e8e8f0', '#a4a4b8'));
}
function pot() {
  return svg(128, 128, `
    <path d="M44 26c-4-10 4-16 0-24M64 24c-4-10 4-16 0-24M84 26c-4-10 4-16 0-24" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
    <rect x="22" y="44" width="84" height="64" rx="14" fill="#c0c4d6" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="14" y="40" width="100" height="14" rx="7" fill="#9aa0b8" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="4" y="58" width="18" height="10" rx="5" fill="#555" stroke="${OL}" stroke-width="3"/><rect x="106" y="58" width="18" height="10" rx="5" fill="#555" stroke="${OL}" stroke-width="3"/>
    ${shine(40, 70, 6, 18, 0, 0.5)}`);
}
function spaghetti() {
  return svg(128, 128, `${shadow(64, 114, 50, 7)}
    <ellipse cx="64" cy="84" rx="56" ry="24" fill="#f4f4f8" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M24 78c10-30 70-30 80 0" fill="#ffe08a" stroke="${OL}" stroke-width="4"/>
    <path d="M30 76c8-10 16 6 24-4s16 6 24-4 16 6 20 0M36 66c8-8 14 4 22-4s14 4 22-4 10 4 12 2" stroke="#f2c34a" stroke-width="4" fill="none"/>
    <path d="M40 60c10-14 38-14 48 0 0 8-48 8-48 0z" fill="#e0442e" stroke="${OL}" stroke-width="4"/>
    <circle cx="54" cy="56" r="7" fill="#7a3a22" stroke="${OL}" stroke-width="3"/><circle cx="74" cy="54" r="7" fill="#7a3a22" stroke="${OL}" stroke-width="3"/>
    <path d="M64 46l4-8 4 6" fill="#4fd16b" stroke="${OL}" stroke-width="2"/>`);
}
function cake() {
  return svg(128, 128, `${shadow(64, 116, 50, 7)}
    <rect x="20" y="58" width="88" height="50" rx="8" fill="#ffd6e7" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="20" y="78" width="88" height="10" fill="#ff8ab8"/>
    <path d="M20 66c8 10 14-4 22 6s14-4 22 6 14-4 22 6 14-4 22 0V58H20z" fill="#fff" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <rect x="58" y="30" width="12" height="28" rx="4" fill="#7ad3ff" stroke="${OL}" stroke-width="4"/>
    <path d="M64 12c6 6 6 12 0 16-6-4-6-10 0-16z" fill="#ffb02e" stroke="${OL}" stroke-width="3"/>
    <circle cx="36" cy="52" r="7" fill="#ff3b5c" stroke="${OL}" stroke-width="3"/><circle cx="92" cy="52" r="7" fill="#ff3b5c" stroke="${OL}" stroke-width="3"/>`);
}
function turkey() {
  return svg(128, 128, `${shadow(64, 116, 54, 7)}
    <ellipse cx="64" cy="94" rx="58" ry="20" fill="#f4f4f8" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M24 84c-4-30 20-50 44-50s42 18 38 46c-2 10-80 14-82 4z" fill="#c46a2a" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M36 64c6-12 20-20 34-18" stroke="#ffb066" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M98 62l16-14M102 70l18-8" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M98 62l16-14M102 70l18-8" stroke="#fff4e0" stroke-width="5" stroke-linecap="round"/>
    <circle cx="116" cy="46" r="6" fill="#fff4e0" stroke="${OL}" stroke-width="3"/><circle cx="122" cy="60" r="6" fill="#fff4e0" stroke="${OL}" stroke-width="3"/>
    <circle cx="20" cy="96" r="7" fill="#4fd16b" stroke="${OL}" stroke-width="3"/><circle cx="108" cy="98" r="7" fill="#ff5a6a" stroke="${OL}" stroke-width="3"/>`);
}
function spoiled() {
  return svg(128, 128, `${shadow(64, 114, 50, 7)}
    <ellipse cx="64" cy="84" rx="56" ry="24" fill="#d4d4cc" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M30 80c10-22 58-22 68 0z" fill="#6b7a3a" stroke="${OL}" stroke-width="4"/>
    <circle cx="50" cy="72" r="5" fill="#4a5a2a"/><circle cx="74" cy="70" r="6" fill="#4a5a2a"/>
    <path d="M44 40c-6-8 6-12 0-20M64 36c-6-8 6-12 0-20M84 40c-6-8 6-12 0-20" stroke="#8aa04a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="96" cy="34" r="3" fill="${OL}"/><path d="M92 30l-6-4M100 30l6-4" stroke="${OL}" stroke-width="2"/>`);
}
function table() {
  return svg(160, 140, `${shadow(80, 130, 60, 8)}
    <rect x="72" y="60" width="16" height="64" fill="#8a5a3a" stroke="${OL}" stroke-width="4"/>
    <ellipse cx="80" cy="124" rx="34" ry="8" fill="#6a3a22" stroke="${OL}" stroke-width="4"/>
    <ellipse cx="80" cy="54" rx="72" ry="26" fill="#fff" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M8 54c4 22 18 34 22 30M152 54c-4 22-18 34-22 30" fill="#fff" stroke="${OL}" stroke-width="4"/>
    <path d="M30 46h100M40 62h80" stroke="#ff6f91" stroke-width="5" opacity=".5"/>
    <path d="M20 54h120" stroke="#ff6f91" stroke-width="4" stroke-dasharray="10 10" opacity=".5"/>
    <rect x="70" y="24" width="20" height="24" rx="6" fill="#bde4ff" stroke="${OL}" stroke-width="3"/>
    <path d="M80 26c-6-8 0-14 6-12-2 6-6 6-6 12z" fill="#ff6f91" stroke="${OL}" stroke-width="2"/>`);
}
function chair() {
  return svg(100, 140, `${shadow(50, 132, 34, 6)}
    <rect x="22" y="12" width="56" height="62" rx="12" fill="#ff8a5a" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="30" y="20" width="40" height="44" rx="8" fill="#ffb08a"/>
    <rect x="14" y="70" width="72" height="18" rx="8" fill="#e66a3a" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M22 88v40M78 88v40" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M22 88v40M78 88v40" stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"/>`);
}
function plant() {
  return svg(100, 150, `${shadow(50, 144, 30, 6)}
    <path d="M50 92C30 70 10 70 6 50c16 0 30 10 44 30M50 90C64 60 70 30 90 22c4 24-14 46-40 68M50 92c-4-30-20-50-14-76 16 10 18 46 14 76" fill="#4fd16b" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M24 92h52l-8 50H32z" fill="#d9744a" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <rect x="20" y="88" width="60" height="12" rx="4" fill="#e8885a" stroke="${OL}" stroke-width="4"/>`);
}
function counter() {
  const g = id('co');
  return svg(260, 150, `${shadow(130, 144, 120, 7)}
    <rect x="10" y="50" width="240" height="92" rx="10" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="4" y="38" width="252" height="20" rx="8" fill="#f4e6d4" stroke="${OL}" stroke-width="${SW}"/>
    ${[40, 100, 160, 220].map((x) => `<rect x="${x - 22}" y="70" width="44" height="58" rx="6" fill="#9a5a34" stroke="${OL}" stroke-width="3"/>`).join('')}
    <rect x="180" y="6" width="54" height="34" rx="6" fill="#4a4a5a" stroke="${OL}" stroke-width="4"/><rect x="186" y="12" width="42" height="14" rx="3" fill="#7ad36a"/>
    <path d="M40 38c0-16 30-16 30 0" fill="#bde4ff" stroke="${OL}" stroke-width="3"/>`,
    lg(g, '#c67a48', '#8a4a26'));
}
function lamp() {
  return svg(100, 120, `
    <path d="M50 0v30" stroke="${OL}" stroke-width="4"/>
    <ellipse cx="50" cy="96" rx="40" ry="16" fill="#fff3a0" opacity=".35"/>
    <path d="M20 66c0-22 14-36 30-36s30 14 30 36z" fill="#ffc93c" stroke="${OL}" stroke-width="${SW}"/>
    <circle cx="50" cy="70" r="10" fill="#fffbe0" stroke="${OL}" stroke-width="3"/>`);
}
function painting() {
  return svg(130, 100, `
    <rect x="6" y="6" width="118" height="88" rx="6" fill="#c9952a" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="18" y="18" width="94" height="64" fill="#8fd6ff"/>
    <path d="M18 70l26-24 18 16 22-26 28 34v12H18z" fill="#4fd16b" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="92" cy="34" r="8" fill="#ffd23f"/>`);
}
function sign() {
  return svg(300, 110, `
    <path d="M60 0v20M240 0v20" stroke="${OL}" stroke-width="5"/>
    <rect x="8" y="16" width="284" height="88" rx="22" fill="#ff6f91" stroke="${OL}" stroke-width="6"/>
    <rect x="18" y="26" width="264" height="68" rx="16" fill="#ff8aa8"/>
    <text x="150" y="74" font-family="Arial Black, Arial" font-size="40" font-weight="900" text-anchor="middle" fill="#fff" stroke="${OL}" stroke-width="3" paint-order="stroke">CAFÉ</text>`);
}

// ============================================================ UI ICONS (64)
function coin() {
  const g = id('co');
  return svg(64, 64, `<circle cx="32" cy="34" r="27" fill="#c9861a"/><circle cx="32" cy="30" r="27" fill="url(#${g})" stroke="${OL}" stroke-width="4"/>
    <circle cx="32" cy="30" r="18" fill="none" stroke="#c9861a" stroke-width="3"/><text x="32" y="40" font-family="Arial Black" font-size="26" text-anchor="middle" fill="#c9861a">$</text>${shine(22, 20, 6, 3)}`,
    rg(g, '#fff1a0', '#ffb51f'));
}
function gem() {
  return svg(64, 64, `<path d="M14 22l10-12h16l10 12-18 34z" fill="#4fd6ff" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M14 22h36M24 10l8 46M40 10l-8 46M24 10l-4 12 12 34 12-34-4-12" stroke="#1d8fc0" stroke-width="2" fill="none"/>
    <path d="M20 22l6-9h6z" fill="#fff" opacity=".7"/>`);
}
function heart() {
  const g = id('h');
  return svg(64, 64, `<path d="M32 56S6 40 6 22c0-10 8-16 16-16 6 0 10 4 10 8 0-4 4-8 10-8 8 0 16 6 16 16 0 18-26 34-26 34z" fill="url(#${g})" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>${shine(20, 20, 6, 4)}`,
    rg(g, '#ff9ab0', '#e8264e'));
}
function star(filled = true) {
  const g = id('s');
  return svg(64, 64, `<path d="M32 4l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z" fill="${filled ? `url(#${g})` : '#5a4a7a'}" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>${filled ? shine(26, 22, 6, 3) : ''}`,
    rg(g, '#fff3a0', '#ffb51f'));
}
function hammer() {
  return svg(64, 64, `<path d="M30 30l-18 22" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M30 30l-18 22" stroke="#c98a4a" stroke-width="6" stroke-linecap="round"/>
    <rect x="22" y="8" width="34" height="18" rx="4" transform="rotate(40 39 17)" fill="#9aa0b8" stroke="${OL}" stroke-width="4"/>`);
}
function shuffle() {
  return svg(64, 64, `<circle cx="32" cy="32" r="26" fill="#7ad36a" stroke="${OL}" stroke-width="4"/>
    <path d="M18 24h20l-6-6M46 40H26l6 6" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
}

// ============================================================ ASSEMBLY LAYERS (side view 200x100, baseline y=80)
const LW = 200, LH = 100;
const layerSvg = (body, defs = '') => svg(LW, LH, body, defs);
function L_bunBot() {
  const g = id('bb');
  return layerSvg(`<path d="M12 52h176q6 0 6 6v4q0 18-22 18H28Q6 80 6 62v-4q0-6 6-6z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="12" y="52" width="176" height="8" rx="4" fill="#ffe4ae"/>${shine(40, 68, 14, 3, 0, 0.35)}`, lg(g, '#f5c06a', '#c97a26'));
}
function L_patty() {
  const g = id('pt');
  return layerSvg(`<rect x="10" y="50" width="180" height="30" rx="15" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    ${[30, 58, 86, 114, 142, 168].map((x, i) => `<circle cx="${x}" cy="${60 + (i % 2) * 9}" r="3" fill="#3a1a0c" opacity=".6"/>`).join('')}
    <path d="M22 58q78-8 156 0" stroke="#b5683e" stroke-width="3" fill="none" opacity=".7"/>`, lg(g, '#9a5532', '#55260f'));
}
function L_cheese() {
  return layerSvg(`<path d="M6 66H194V78L178 78L170 94L160 78H112L102 98L92 78H46L36 92L28 78H6Z" fill="#ffc928" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <rect x="8" y="68" width="184" height="4" fill="#ffe680"/>`);
}
function L_lettuce() {
  let top = 'M4 74', bot = '';
  for (let x = 4; x <= 196; x += 16) top += ` Q${x + 8} ${x % 32 ? 62 : 66} ${x + 16} 70`;
  for (let x = 196; x >= 4; x -= 16) bot += ` Q${x - 8} ${x % 32 ? 90 : 84} ${x - 16} 80`;
  return layerSvg(`<path d="${top} L196 80${bot}Z" fill="#5fcf4f" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M14 74q90-6 172 0" stroke="#c8f5b0" stroke-width="3" fill="none"/>`);
}
function L_tomato() {
  const s = (x) => `<rect x="${x}" y="66" width="84" height="14" rx="7" fill="#e8304a" stroke="${OL}" stroke-width="4"/>
    <rect x="${x + 6}" y="69" width="72" height="5" rx="2.5" fill="#ff8a8a"/>
    ${[16, 34, 52, 68].map((d) => `<ellipse cx="${x + d}" cy="${76}" rx="3" ry="1.6" fill="#ffe27a"/>`).join('')}`;
  return layerSvg(s(12) + s(104));
}
function L_bacon() {
  return layerSvg(`<path d="M6 72q24-10 47 0t47 0 47 0 47 0v10q-24-10-47 0t-47 0-47 0-47 0z" fill="#c8453a" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M10 76q22-8 44 0t46 0 46 0 44 0" stroke="#ffd9c8" stroke-width="3" fill="none"/>`);
}
function L_egg() {
  const y = id('ey');
  return layerSvg(`<path d="M8 80q-4-14 20-16 30-6 50-4 40-6 84 0 32 2 30 20z" fill="#fff" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="100" cy="66" rx="26" ry="16" fill="url(#${y})" stroke="${OL}" stroke-width="4"/>${shine(92, 60, 8, 4, -10, 0.8)}`,
    rg(y, '#ffe27a', '#f59a1f', 0.4, 0.3, 0.8));
}
function L_onion() {
  return layerSvg([18, 58, 100, 142, 178].map((x) => `<ellipse cx="${x}" cy="74" rx="22" ry="7" fill="#f3e3ff" stroke="#8a4fb0" stroke-width="4"/>
    <ellipse cx="${x}" cy="74" rx="12" ry="3.5" fill="none" stroke="#b98ad8" stroke-width="2"/>`).join(''));
}
function L_ham() {
  return layerSvg(`<path d="M6 70q94-6 188 0v10q-10 10-20 0-76 6-150 0-10 10-18 0z" fill="#ff9aa8" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M16 74q84-4 168 0" stroke="#ffd1d8" stroke-width="3" fill="none"/>`);
}
function L_bunTop() {
  const g = id('bt');
  const seeds = [[56, 38, -20], [84, 28, 10], [112, 30, -10], [140, 40, 20], [72, 52, 30], [124, 50, -30], [98, 44, 0]]
    .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" fill="#fff6dc" stroke="#c98a4a" stroke-width="1.2" transform="rotate(${r} ${x} ${y})"/>`).join('');
  return layerSvg(`<path d="M8 80Q8 18 100 18T192 80z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    ${seeds}${shine(60, 34, 22, 8, -18, 0.45)}`, rg(g, '#ffd27a', '#d07a22', 0.4, 0.2, 0.9));
}
function L_bread() {
  return layerSvg(`<rect x="8" y="58" width="184" height="22" rx="7" fill="#c9823a" stroke="${OL}" stroke-width="4"/>
    <rect x="14" y="62" width="172" height="13" rx="4" fill="#fff0cc"/>
    ${[30, 70, 110, 150].map((x) => `<circle cx="${x}" cy="68" r="1.8" fill="#e8c98a"/>`).join('')}`);
}
function L_wild() {
  const g = id('wl');
  return layerSvg(`<rect x="10" y="60" width="180" height="20" rx="10" fill="url(#${g})" stroke="${OL}" stroke-width="4"/>
    <path d="M100 52l5 9 10 1-7 7 2 10-10-5-10 5 2-10-7-7 10-1z" fill="#fff" stroke="${OL}" stroke-width="2.5"/>`,
    `<linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="#ff6f91"/><stop offset=".33" stop-color="#ffd54a"/><stop offset=".66" stop-color="#5fd36a"/><stop offset="1" stop-color="#4fa3ff"/></linearGradient>`);
}

// ============================================================ BELT ICONS (128, top/3-4 view)
function I_bun(top) {
  const g = id('ib');
  const seeds = top ? [[48, 46], [70, 38], [86, 54], [56, 68], [80, 74], [40, 62]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" fill="#fff6dc" stroke="#c98a4a" stroke-width="1.2"/>`).join('') : '';
  return svg(128, 128, `${shadow(64, 112, 44, 8)}
    ${top ? `<path d="M14 84Q14 26 64 26t50 58z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/><path d="M14 84h100v6q0 8-8 8H22q-8 0-8-8z" fill="#ffe4ae" stroke="${OL}" stroke-width="4"/>`
      : `<ellipse cx="64" cy="80" rx="50" ry="22" fill="#c97a26" stroke="${OL}" stroke-width="${SW}"/><ellipse cx="64" cy="70" rx="50" ry="22" fill="#ffe4ae" stroke="${OL}" stroke-width="${SW}"/><ellipse cx="64" cy="70" rx="36" ry="14" fill="#fff0cc"/>`}
    ${seeds}${top ? shine(46, 42, 12, 6) : ''}`, rg(g, '#ffd27a', '#d07a22'));
}
function I_patty() {
  const g = id('ip');
  return svg(128, 128, `${shadow(64, 108, 46, 8)}<ellipse cx="64" cy="76" rx="50" ry="26" fill="#55260f" stroke="${OL}" stroke-width="${SW}"/>
    <ellipse cx="64" cy="66" rx="50" ry="26" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M32 58l20 18M54 50l26 26M80 48l18 18" stroke="#3a1a0c" stroke-width="5" stroke-linecap="round" opacity=".6"/>${shine(46, 56, 10, 4, -15, 0.3)}`,
    rg(g, '#a8613a', '#6a3218'));
}
function I_cheese() {
  return svg(128, 128, `${shadow(64, 110, 44, 8)}<path d="M20 30h88v62l-12 10-8-10-10 14-10-14H36l-8 10-8-10z" fill="#ffc928" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <circle cx="46" cy="52" r="7" fill="#f0a91c"/><circle cx="80" cy="44" r="5" fill="#f0a91c"/><circle cx="76" cy="74" r="8" fill="#f0a91c"/><circle cx="42" cy="80" r="4" fill="#f0a91c"/>${shine(40, 38, 12, 4, 0, 0.6)}`);
}
function I_bacon() {
  return svg(128, 128, `${shadow(64, 110, 44, 8)}${[0, 1].map((k) => `<path d="M${18 + k * 14} ${40 + k * 26}q18-14 30 0t30 0 30 0v14q-15-14-30 0t-30 0-30 0z" fill="#c8453a" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M${20 + k * 14} ${47 + k * 26}q16-12 30 0t30 0 28 0" stroke="#ffd9c8" stroke-width="3.5" fill="none"/>`).join('')}`);
}
function I_egg() {
  const y = id('iy');
  return svg(128, 128, `${shadow(64, 110, 46, 8)}<path d="M20 64c-4-22 16-38 38-34 14-12 40-6 46 12 16 8 14 36-4 44-8 16-38 18-50 8-22 2-34-14-30-30z" fill="#fff" stroke="${OL}" stroke-width="${SW}"/>
    <circle cx="62" cy="62" r="20" fill="url(#${y})" stroke="${OL}" stroke-width="4"/>${shine(55, 54, 7, 4, -20, 0.8)}`, rg(y, '#ffe27a', '#f59a1f'));
}
function I_onion() {
  return svg(128, 128, `${shadow(64, 110, 42, 8)}${[40, 30, 20, 11].map((r, i) => `<circle cx="64" cy="64" r="${r}" fill="${i % 2 ? '#f3e3ff' : '#e6ccf7'}" stroke="#8a4fb0" stroke-width="${i ? 3 : 5}"/>`).join('')}
    <circle cx="64" cy="64" r="42" fill="none" stroke="${OL}" stroke-width="4"/>`);
}
function I_ham() {
  return svg(128, 128, `${shadow(64, 110, 44, 8)}<circle cx="64" cy="62" r="44" fill="#ff9aa8" stroke="${OL}" stroke-width="${SW}"/>
    <circle cx="64" cy="62" r="36" fill="#ffb3be"/><path d="M40 50q12 8 22 0M60 78q14 6 26-4M48 66q6 4 10 0" stroke="#ffe0e6" stroke-width="3" fill="none" stroke-linecap="round"/>${shine(46, 44, 10, 5)}`);
}
function I_bread() {
  return svg(128, 128, `${shadow(64, 112, 44, 8)}<path d="M26 108V56c-12-4-12-32 8-36 14-4 22 4 30 4s16-8 30-4c20 4 20 32 8 36v52z" fill="#c9823a" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M34 100V52c-8-4-6-22 6-24 12-2 18 4 24 4s12-6 24-4c12 2 14 20 6 24v48z" fill="#fff0cc"/>
    ${[[50, 60], [76, 70], [58, 86], [80, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#e8c98a"/>`).join('')}`);
}
function I_wild() {
  const g = id('iw');
  return svg(128, 128, `${shadow(64, 112, 40, 8)}<path d="M64 10l15 33 36 4-27 24 8 36-32-19-32 19 8-36-27-24 36-4z" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"/>${shine(52, 40, 10, 5)}`,
    `<linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6f91"/><stop offset=".35" stop-color="#ffd54a"/><stop offset=".7" stop-color="#5fd36a"/><stop offset="1" stop-color="#4fa3ff"/></linearGradient>`);
}
function trash() {
  return svg(64, 64, `<rect x="14" y="20" width="36" height="38" rx="5" fill="#9aa0b8" stroke="${OL}" stroke-width="4"/>
    <rect x="9" y="12" width="46" height="9" rx="3" fill="#c3c8da" stroke="${OL}" stroke-width="4"/><rect x="25" y="6" width="14" height="7" rx="2" fill="#c3c8da" stroke="${OL}" stroke-width="3"/>
    <path d="M25 28v22M32 28v22M39 28v22" stroke="#5a6078" stroke-width="3" stroke-linecap="round"/>`);
}
function freeze() {
  return svg(64, 64, `<circle cx="32" cy="32" r="27" fill="#bfe9ff" stroke="${OL}" stroke-width="4"/>
    ${[0, 60, 120].map((r) => `<g transform="rotate(${r} 32 32)"><path d="M32 12v40M26 16l6 6 6-6M26 48l6-6 6 6" stroke="#1d8fc0" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')}`);
}
function hand() {
  return svg(96, 112, `<path d="M38 104c-10-8-26-26-30-36-3-7 5-12 11-7l11 11V18c0-7 11-7 11 0v34-12c0-7 11-7 11 0v14-8c0-7 11-7 11 0v10-4c0-7 11-7 11 0v30c0 14-6 22-10 28z"
    fill="#fff" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>`);
}


// ============================================================ PANTRY
function crate() {
  const g = id('cr');
  return svg(160, 100, `<rect x="6" y="14" width="148" height="80" rx="8" fill="url(#${g})" stroke="${OL}" stroke-width="${SW}"/>
    <rect x="6" y="14" width="148" height="16" rx="6" fill="#e6a35a" stroke="${OL}" stroke-width="4"/>
    <path d="M14 46h132M14 66h132" stroke="#8a4e26" stroke-width="3" opacity=".6"/>
    <path d="M20 34l40 54M140 34l-40 54" stroke="#a8652e" stroke-width="6" opacity=".55"/>
    ${[18, 142].map((x) => `<circle cx="${x}" cy="40" r="3" fill="#5a2e14"/><circle cx="${x}" cy="84" r="3" fill="#5a2e14"/>`).join('')}`,
    lg(g, '#d99052', '#a8622a'));
}
function magnet() {
  return svg(64, 64, `<path d="M14 10h12v24a6 6 0 0 0 12 0V10h12v24a18 18 0 0 1-36 0z" fill="#e8304a" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <rect x="14" y="10" width="12" height="10" fill="#d9dce8" stroke="${OL}" stroke-width="4"/><rect x="38" y="10" width="12" height="10" fill="#d9dce8" stroke="${OL}" stroke-width="4"/>
    <path d="M8 50l-4 6M32 58v6M56 50l4 6" stroke="#ffd54a" stroke-width="4" stroke-linecap="round"/>`);
}
function slotPlus() {
  return svg(64, 64, `<rect x="8" y="12" width="48" height="42" rx="8" fill="#e9ecf5" stroke="${OL}" stroke-width="4"/>
    <circle cx="46" cy="18" r="14" fill="#4cd964" stroke="${OL}" stroke-width="4"/><path d="M46 11v14M39 18h14" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`);
}
function bulb() {
  const g = id('bu');
  return svg(64, 64, `<path d="M32 6c-12 0-20 9-20 20 0 8 5 12 8 17v5h24v-5c3-5 8-9 8-17 0-11-8-20-20-20z" fill="url(#${g})" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <rect x="22" y="48" width="20" height="10" rx="3" fill="#9aa0b8" stroke="${OL}" stroke-width="4"/>${shine(24, 20, 5, 8, 20, 0.7)}`, rg(g, '#fff6b0', '#ffc928'));
}


// ============================================================ KITCHEN ART PASS (backdrop, board, ticket, plate, steel slot)
function bgKitchen() {
  const W = 720, H = 1280;
  const wall = id('wl'), tile = id('tp'), beam = id('bm'), glow = id('gw'), marble = id('mb'), steel = id('st'), wood = id('wd'), vig = id('vg'), spot = id('sp');
  const defs = `
    <linearGradient id="${wall}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6ea"/><stop offset="1" stop-color="#f6dcc0"/></linearGradient>
    <pattern id="${tile}" width="80" height="40" patternUnits="userSpaceOnUse">
      <rect width="80" height="40" fill="none"/>
      <rect x="2" y="2" width="76" height="16" rx="5" fill="#ffffff" opacity=".55"/>
      <rect x="-38" y="22" width="76" height="16" rx="5" fill="#ffffff" opacity=".55"/><rect x="42" y="22" width="76" height="16" rx="5" fill="#ffffff" opacity=".55"/>
      <path d="M0 20H80M0 0H80" stroke="#e9cfb2" stroke-width="2"/><path d="M0 0V20M40 20V40" stroke="#e9cfb2" stroke-width="2"/>
    </pattern>
    <linearGradient id="${beam}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3420"/><stop offset="1" stop-color="#3b1f14"/></linearGradient>
    <linearGradient id="${glow}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset=".35" stop-color="#ffe9b8" stop-opacity=".22"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></linearGradient>
    <linearGradient id="${marble}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcdde6"/></linearGradient>
    <linearGradient id="${steel}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8ebf3"/><stop offset=".5" stop-color="#b9bfd0"/><stop offset="1" stop-color="#9aa1b6"/></linearGradient>
    <linearGradient id="${wood}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e3f22"/><stop offset=".5" stop-color="#84502c"/><stop offset="1" stop-color="#6e3f22"/></linearGradient>
    <radialGradient id="${vig}" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a0f05" stop-opacity=".45"/></radialGradient>
    <radialGradient id="${spot}" cx=".5" cy="0" r=".8"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".35"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>`;
  const pans = [[40, 300, 34, '#c8743a'], [682, 290, 30, '#c8743a']].map(([x, y, r, c]) =>
    `<path d="M${x} 112V${y - r - 30}" stroke="#5a3420" stroke-width="3"/><rect x="${x - 4}" y="${y - r - 34}" width="8" height="36" rx="3" fill="#3b1f2b"/>
     <circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${OL}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r - 9}" fill="#e89a5e"/>${shine(x - 10, y - 10, 8, 4)}`).join('');
  // The pass: a stainless heat-lamp hood under the beam lights the whole station from above (light has a visible
  // source and falls DOWN: bright strip -> warm wash on tiles -> highlight on the counter), plus the ticket rail
  // the order tickets hang from (their pin sits on it at y≈163).
  const heat = `
    <rect y="100" width="${W}" height="420" fill="url(#${glow})"/>
    <rect x="-10" y="98" width="${W + 20}" height="30" rx="6" fill="url(#${steel})" stroke="${OL}" stroke-width="4"/>
    <path d="M0 106H${W}" stroke="#ffffff" stroke-width="3" opacity=".7"/>
    <rect y="126" width="${W}" height="8" fill="#ffd77a"/><rect y="126" width="${W}" height="3" fill="#fff6d0"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 60 + 22}" y="124" width="16" height="6" rx="3" fill="#ff9d3a" opacity=".9"/>`).join('')}
    <rect x="-10" y="158" width="${W + 20}" height="9" rx="4" fill="url(#${steel})" stroke="${OL}" stroke-width="3"/>
    ${[18, 702].map((x) => `<rect x="${x - 5}" y="128" width="10" height="34" fill="#9aa1b6" stroke="${OL}" stroke-width="3"/>`).join('')}`;
  const lamp = (x) => `<path d="M${x} 96v40" stroke="#2a1a12" stroke-width="4"/>
    <ellipse cx="${x}" cy="420" rx="190" ry="330" fill="url(#${glow})"/>
    <path d="M${x - 46} 168q46-44 92 0z" fill="#2f6f5e" stroke="${OL}" stroke-width="4"/><ellipse cx="${x}" cy="168" rx="46" ry="7" fill="#fff3c4"/>
    <circle cx="${x}" cy="172" r="9" fill="#fff8dc"/>`;
  const planks = Array.from({ length: 9 }, (_, i) => `<rect x="${i * 80}" y="644" width="80" height="636" fill="url(#${wood})" opacity="${0.85 + (i % 3) * 0.05}"/>
    <path d="M${i * 80 + 2} 644V1280" stroke="#4a2814" stroke-width="3"/>
    <path d="M${i * 80 + 30} 700q8 40 0 80t0 90M${i * 80 + 56} 900q-6 50 0 100" stroke="#5c341c" stroke-width="2" fill="none" opacity=".6"/>`).join('');
  return svg(W, H, `
    <rect width="${W}" height="520" fill="url(#${wall})"/>
    <rect y="96" width="${W}" height="424" fill="url(#${tile})"/>
    <rect width="${W}" height="100" fill="url(#${beam})"/><rect y="92" width="${W}" height="10" fill="#2a140c"/>
    ${heat}
    <rect y="446" width="${W}" height="12" fill="#c9cbd8"/>
    <rect y="452" width="${W}" height="52" fill="url(#${marble})"/>
    <path d="M40 470q60 10 120-4t140 10M420 488q80-14 160 2t120-6" stroke="#c4c6d6" stroke-width="2" fill="none"/>
    <rect y="452" width="${W}" height="10" fill="#fff3d6" opacity=".8"/>
    <rect y="500" width="${W}" height="16" fill="#8a5432"/><rect y="512" width="${W}" height="6" fill="${OL}"/>
    <rect y="518" width="${W}" height="122" fill="url(#${steel})"/>
    <path d="M0 530H${W}" stroke="#ffffff" stroke-width="3" opacity=".7"/>
    ${[20, 700].map((x) => `<circle cx="${x}" cy="580" r="5" fill="#8b91a6" stroke="#5f6579" stroke-width="2"/>`).join('')}
    <rect y="636" width="${W}" height="8" fill="${OL}"/>
    ${planks}
    <rect y="644" width="${W}" height="400" fill="url(#${spot})"/>
    <rect width="${W}" height="${H}" fill="url(#${vig})"/>`, defs);
}
function board() {
  const top = id('bt'), front = id('bf');
  return svg(180, 60, `<ellipse cx="90" cy="52" rx="82" ry="7" fill="#000" opacity=".3"/>
    <path d="M10 18h160v22q0 8-8 8H18q-8 0-8-8z" fill="url(#${front})" stroke="${OL}" stroke-width="4"/>
    <rect x="10" y="8" width="160" height="16" rx="8" fill="url(#${top})" stroke="${OL}" stroke-width="4"/>
    <path d="M24 32h40M90 38h60" stroke="#7a4220" stroke-width="2.5" opacity=".6" stroke-linecap="round"/>`,
    lg(top, '#f2c27e', '#d99a52') + lg(front, '#b06a34', '#86481e'));
}
function ticket() {
  const p = id('tk');
  return svg(204, 118, `<path d="M8 10h188v92l-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-8-6z" fill="#000" opacity=".18" transform="translate(4 5)"/>
    <path d="M8 10h188v92l-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-8-6z" fill="url(#${p})" stroke="${OL}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M100 30H186M100 44H170" stroke="#e8d9c4" stroke-width="2"/>
    <circle cx="102" cy="12" r="9" fill="#e8304a" stroke="${OL}" stroke-width="3"/>${shine(99, 9, 3, 2, 0, .8)}`, lg(p, '#fffdf6', '#f3ead8'));
}
function plateSide() {
  const g = id('pl');
  return svg(200, 44, `<ellipse cx="100" cy="34" rx="96" ry="9" fill="#000" opacity=".22"/>
    <path d="M6 16q94 22 188 0l-12 14q-82 14-164 0z" fill="url(#${g})" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="100" cy="15" rx="94" ry="9" fill="#ffffff" stroke="${OL}" stroke-width="4"/><ellipse cx="100" cy="15" rx="66" ry="5" fill="#eef0f6"/>`,
    lg(g, '#ffffff', '#cfd3e0'));
}
function steelSlot() {
  const g = id('ss');
  return svg(112, 112, `<rect x="4" y="6" width="104" height="104" rx="22" fill="#6b7287"/>
    <rect x="4" y="2" width="104" height="104" rx="22" fill="url(#${g})" stroke="#5f6579" stroke-width="4"/>
    <rect x="14" y="12" width="84" height="84" rx="16" fill="#c9cede" stroke="#8b91a6" stroke-width="3"/>
    <rect x="14" y="12" width="84" height="10" rx="5" fill="#9aa0b5" opacity=".6"/>`, lg(g, '#f2f4fa', '#a9afc2'));
}


// ============================================================ ISOMETRIC CAFÉ FURNITURE (original art)
// Sprite 120x170, ground centre of the tile at (60,145). Tile is 84x42 (2:1). Local grid coords gx,gy ∈ [-0.5,0.5].
const IW = 120, IH = 170, GX = 60, GY = 145, HW = 42, HH = 21;
const P = (gx, gy, z = 0) => [GX + (gx - gy) * HW, GY + (gx + gy) * HH - z];
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(ch).map((v) => v.toString(16).padStart(2, '0')).join('');
}
const poly = (pts, fill, sw = 3) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${fill}" stroke="${OL}" stroke-width="${sw}" stroke-linejoin="round"/>`;
/** Axis-aligned iso box from (x0,y0) to (x1,y1), height z0..z1. Draws the 3 visible faces. */
function ibox(x0, x1, y0, y1, z0, z1, col, sw = 3) {
  return poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], shade(col, -0.12), sw) +
    poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], shade(col, -0.28), sw) +
    poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], col, sw);
}
/** Quad on the left-visible face (y = y1) or right-visible face (x = x1). */
const faceL = (y1, a0, a1, z0, z1, fill, sw = 2) => poly([P(a0, y1, z0), P(a1, y1, z0), P(a1, y1, z1), P(a0, y1, z1)], fill, sw);
const faceR = (x1, a0, a1, z0, z1, fill, sw = 2) => poly([P(x1, a0, z0), P(x1, a1, z0), P(x1, a1, z1), P(x1, a0, z1)], fill, sw);
const isoShadow = (r = 0.42) => `<ellipse cx="${GX}" cy="${GY + 2}" rx="${HW * r * 2}" ry="${HH * r * 2}" fill="#000" opacity=".22"/>`;
const isoSvg = (body) => svg(IW, IH, body);

function isoTable(p) {
  const [cx, cy] = P(0, 0, 44);
  return isoSvg(isoShadow(0.4) + ibox(-0.18, 0.18, -0.18, 0.18, 0, 5, p.wood) + ibox(-0.05, 0.05, -0.05, 0.05, 5, 40, p.wood) +
    `<path d="M${cx - 40} ${cy}a40 20 0 0 0 80 0v10a40 20 0 0 1-80 0z" fill="${shade(p.cloth, -0.15)}" stroke="${OL}" stroke-width="3"/>
     ${[-30, -15, 0, 15, 30].map((dx) => `<path d="M${cx + dx - 7} ${cy + 18 - Math.abs(dx) / 3}q7 9 14 0" fill="${p.cloth}" stroke="${OL}" stroke-width="2"/>`).join('')}
     <ellipse cx="${cx}" cy="${cy}" rx="40" ry="20" fill="${p.cloth}" stroke="${OL}" stroke-width="3"/>
     <ellipse cx="${cx}" cy="${cy}" rx="27" ry="13" fill="${p.top}"/>
     ${shine(cx - 18, cy - 7, 8, 3, -20, 0.6)}`);
}
function isoChair(p, back) {
  const legs = [[-0.22, -0.22], [0.2, -0.22], [-0.22, 0.2], [0.2, 0.2]].map(([x, y]) => ibox(x, x + 0.05, y, y + 0.05, 0, 22, p.wood, 2)).join('');
  const seat = ibox(-0.24, 0.26, -0.24, 0.26, 22, 30, p.seat);
  const rest = back ? ibox(0.18, 0.26, -0.24, 0.26, 30, 66, p.wood) + faceR(0.26, -0.16, 0.18, 40, 60, shade(p.seat, -0.1))
    : ibox(-0.24, -0.16, -0.24, 0.26, 30, 66, p.wood) + faceL(0.26, -0.24, -0.16, 30, 66, shade(p.wood, -0.1));
  return isoSvg(isoShadow(0.3) + legs + (back ? seat + rest : rest + seat));
}
function isoStove(p) {
  const b = ibox(-0.42, 0.42, -0.42, 0.42, 0, 50, p.body);
  const door = faceL(0.42, -0.3, 0.3, 8, 36, p.door) + faceL(0.42, -0.22, 0.22, 14, 30, '#ffb347', 1.5);
  const knobs = [-0.25, -0.05, 0.15, 0.32].map((a) => { const [x, y] = P(0.42, a, 40); return `<circle cx="${x}" cy="${y}" r="3.5" fill="${OL}"/>`; }).join('');
  const burners = [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([gx, gy]) => { const [x, y] = P(gx, gy, 50); return `<ellipse cx="${x}" cy="${y}" rx="11" ry="5.5" fill="#2a2a36" stroke="#5a5a6a" stroke-width="2"/>`; }).join('');
  return isoSvg(isoShadow(0.48) + b + door + knobs + burners + ibox(-0.42, -0.34, -0.42, 0.42, 50, 64, shade(p.body, -0.1)));
}
function isoCounter(p) {
  return isoSvg(isoShadow(0.5) + ibox(-0.44, 0.44, -0.44, 0.44, 0, 44, p.body) +
    faceL(0.44, -0.36, -0.02, 8, 36, shade(p.body, 0.12)) + faceL(0.44, 0.04, 0.38, 8, 36, shade(p.body, 0.12)) +
    ibox(-0.48, 0.48, -0.48, 0.48, 44, 50, p.top));
}
function isoFridge(p) {
  return isoSvg(isoShadow(0.42) + ibox(-0.38, 0.38, -0.38, 0.38, 0, 110, p.body) +
    faceL(0.38, -0.36, 0.36, 72, 74, shade(p.body, -0.3), 1) +
    faceL(0.38, 0.24, 0.29, 30, 62, '#9aa0b5') + faceL(0.38, 0.24, 0.29, 80, 100, '#9aa0b5'));
}
function isoPlant(p, palm) {
  const [cx, cy] = P(0, 0, 30);
  const leaves = palm
    ? [[-34, -40, -30], [30, -44, 30], [-10, -60, -10], [18, -58, 15], [0, -34, 0]].map(([dx, dy, r]) => `<ellipse cx="${cx + dx}" cy="${cy + dy}" rx="30" ry="9" fill="${p.leaf}" stroke="${OL}" stroke-width="2.5" transform="rotate(${r} ${cx + dx} ${cy + dy})"/>`).join('')
    : [[-20, -16, 18], [18, -18, 18], [0, -34, 20], [-12, -44, 14], [14, -42, 14], [0, -14, 16]].map(([dx, dy, r]) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="${r}" fill="${shade(p.leaf, (dx % 3) * 0.05)}" stroke="${OL}" stroke-width="2.5"/>`).join('');
  const stem = palm ? `<path d="M${cx} ${cy}q-4-26 2-40" stroke="#8a5a2e" stroke-width="7" fill="none"/>` : '';
  return isoSvg(isoShadow(0.28) + ibox(-0.2, 0.2, -0.2, 0.2, 0, 30, p.pot) + stem + leaves + shine(cx - 14, cy - 40, 7, 4));
}
function isoLamp(p) {
  const [bx, by] = P(0, 0, 6), [tx, ty] = P(0, 0, 108);
  return isoSvg(isoShadow(0.22) + `<circle cx="${tx}" cy="${ty + 10}" r="38" fill="#fff3a0" opacity=".25"/>` + ibox(-0.14, 0.14, -0.14, 0.14, 0, 6, p.pole) +
    `<path d="M${bx} ${by}V${ty + 14}" stroke="${p.pole}" stroke-width="5"/>
     <path d="M${tx - 26} ${ty + 14}l10-30h32l10 30z" fill="${p.shade}" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
     <ellipse cx="${tx}" cy="${ty + 14}" rx="26" ry="6" fill="${shade(p.shade, 0.5)}" stroke="${OL}" stroke-width="2"/>`);
}
function isoJukebox(p) {
  const [cx, cy] = P(0, 0, 70);
  return isoSvg(isoShadow(0.4) + ibox(-0.34, 0.34, -0.34, 0.34, 0, 70, p.body) +
    faceL(0.34, -0.26, 0.26, 12, 54, '#2a1a3a') + [0, 1, 2].map((i) => faceL(0.34, -0.22 + i * 0.16, -0.12 + i * 0.16, 18, 48, ['#ff6f91', '#ffd54a', '#5fd3ff'][i], 1.5)).join('') +
    faceR(0.34, -0.26, 0.26, 20, 50, p.trim) +
    `<ellipse cx="${cx}" cy="${cy}" rx="29" ry="14.5" fill="${p.trim}" stroke="${OL}" stroke-width="3"/>` +
    `<path d="M${cx - 12} ${cy - 6}l4-12M${cx + 10} ${cy - 6}l-2-12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
}
function isoFountain(p) {
  const [cx, cy] = P(0, 0, 30);
  return isoSvg(isoShadow(0.46) + ibox(-0.4, 0.4, -0.4, 0.4, 0, 16, p.body) +
    `<ellipse cx="${cx}" cy="${cy + 14}" rx="30" ry="15" fill="${p.choc}"/>
     <path d="M${cx - 5} ${cy + 10}V${cy - 50}h10V${cy + 10}" fill="${p.body}" stroke="${OL}" stroke-width="3"/>
     ${[0, 1, 2].map((i) => `<ellipse cx="${cx}" cy="${cy - 4 - i * 20}" rx="${24 - i * 7}" ry="${8 - i * 2}" fill="${p.choc}" stroke="${OL}" stroke-width="2.5"/>`).join('')}
     <path d="M${cx - 18} ${cy - 4}q-4 10-2 18M${cx + 18} ${cy - 4}q4 10 2 18" stroke="${p.choc}" stroke-width="5" fill="none"/>`);
}
function isoServing() { // plate with burger, shown on counter
  return svg(60, 40, `<ellipse cx="30" cy="30" rx="26" ry="8" fill="#fff" stroke="${OL}" stroke-width="2.5"/>
    <path d="M12 26q18-26 36 0z" fill="#e8a33e" stroke="${OL}" stroke-width="2.5"/><rect x="12" y="25" width="36" height="5" rx="2" fill="#6a3218"/>`);
}
function writeFurniture() {
  for (const [id, f] of Object.entries(FURN)) {
    const p = f.pal;
    if (f.type === 'table') save('f_' + id, isoTable(p));
    if (f.type === 'chair') { save('f_' + id, isoChair(p, false)); save('f_' + id + '_b', isoChair(p, true)); }
    if (f.type === 'stove') save('f_' + id, isoStove(p));
    if (f.type === 'counter') save('f_' + id, isoCounter(p));
    if (f.type === 'fridge') save('f_' + id, isoFridge(p));
    if (f.type === 'plant') save('f_' + id, isoPlant(p, id.includes('palm')));
    if (f.type === 'lamp') save('f_' + id, isoLamp(p));
    if (f.type === 'jukebox') save('f_' + id, isoJukebox(p));
    if (f.type === 'fountain') save('f_' + id, isoFountain(p));
  }
  save('serving', isoServing());
}


// ============================================================ UI ICONS (128) — replace emoji everywhere (docs/ART-DIRECTION.md)
const IC = (body, defs = '') => svg(128, 128, shadow(64, 116, 40, 7, 0.22) + body, defs);
const icons = {
  shop() { const g = id('g'), a = id('a'); return IC(`
    <path d="M18 54h92l-10 52c-1 6-5 9-11 9H39c-6 0-10-3-11-9z" fill="url(#${g})" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M14 48h100v12H14z" fill="url(#${a})" stroke="${OL}" stroke-width="5" stroke-linejoin="round" rx="6"/>
    <path d="M40 48L56 16M88 48L72 16" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M40 48L56 16M88 48L72 16" stroke="#c98a4a" stroke-width="3" stroke-linecap="round"/>
    <path d="M44 72v28M64 72v30M84 72v28" stroke="#8a4e26" stroke-width="5" stroke-linecap="round" opacity=".55"/>
    ${shine(38, 66, 8, 4)}`, lg(g, '#ffc06a', '#e07b2a') + lg(a, '#ffe08a', '#f0a91c')); },
  decor() { const g = id('g'); return IC(`
    <path d="M64 20c30 0 50 18 50 40 0 14-10 18-20 16-8-2-14 4-10 12 4 10-4 22-22 22-28 0-46-20-46-46s20-44 48-44z" fill="url(#${g})" stroke="${OL}" stroke-width="5"/>
    <circle cx="40" cy="50" r="9" fill="#ff5d7a" stroke="${OL}" stroke-width="3"/><circle cx="62" cy="36" r="9" fill="#ffd54a" stroke="${OL}" stroke-width="3"/>
    <circle cx="86" cy="46" r="9" fill="#4fbf55" stroke="${OL}" stroke-width="3"/><circle cx="40" cy="76" r="9" fill="#4fa3ff" stroke="${OL}" stroke-width="3"/>
    <path d="M112 14L74 64" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M112 14L74 64" stroke="#c98a4a" stroke-width="6" stroke-linecap="round"/>
    <path d="M72 60c-8 2-12 8-12 16 8 0 14-2 18-10z" fill="#b986ff" stroke="${OL}" stroke-width="3.5" stroke-linejoin="round"/>`, rg(g, '#fff4e0', '#e8c89a')); },
  vip() { const g = id('g'); return IC(`
    <path d="M16 46l22 18 26-40 26 40 22-18-8 54H24z" fill="url(#${g})" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="22" y="92" width="84" height="16" rx="6" fill="#f0a91c" stroke="${OL}" stroke-width="5"/>
    <circle cx="64" cy="70" r="9" fill="#ff5d7a" stroke="${OL}" stroke-width="3.5"/><circle cx="38" cy="78" r="6" fill="#4fa3ff" stroke="${OL}" stroke-width="3"/><circle cx="90" cy="78" r="6" fill="#4fbf55" stroke="${OL}" stroke-width="3"/>
    <circle cx="16" cy="44" r="7" fill="#ffe27a" stroke="${OL}" stroke-width="3.5"/><circle cx="64" cy="22" r="7" fill="#ffe27a" stroke="${OL}" stroke-width="3.5"/><circle cx="112" cy="44" r="7" fill="#ffe27a" stroke="${OL}" stroke-width="3.5"/>
    ${shine(40, 60, 8, 4)}`, lg(g, '#ffe680', '#f0a91c')); },
  daily() { const g = id('g'), r = id('r'); return IC(`
    <rect x="20" y="52" width="88" height="58" rx="8" fill="url(#${g})" stroke="${OL}" stroke-width="5"/>
    <rect x="14" y="38" width="100" height="22" rx="7" fill="url(#${g})" stroke="${OL}" stroke-width="5"/>
    <rect x="54" y="38" width="20" height="72" fill="url(#${r})" stroke="${OL}" stroke-width="4"/>
    <path d="M64 38c-10-22-34-24-34-10 0 10 20 10 34 10zM64 38c10-22 34-24 34-10 0 10-20 10-34 10z" fill="url(#${r})" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    ${shine(32, 66, 7, 4)}`, lg(g, '#7fd0ff', '#3a8ad8') + lg(r, '#ff8aa8', '#e03a62')); },
  cash() { const g = id('g'); return IC(`
    <path d="M24 64h80l8 44H16z" fill="url(#${g})" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="34" y="26" width="60" height="38" rx="6" fill="#3b3f52" stroke="${OL}" stroke-width="5"/>
    <rect x="42" y="34" width="44" height="16" rx="3" fill="#7dffb0"/><text x="64" y="47" font-family="Arial Black" font-size="13" text-anchor="middle" fill="#1e6a3a">$$</text>
    ${[0, 1, 2, 3].map((i) => `<rect x="${30 + i * 18}" y="74" width="12" height="8" rx="2" fill="#fff4e0" stroke="${OL}" stroke-width="2"/>`).join('')}
    <rect x="34" y="92" width="60" height="10" rx="3" fill="#f0a91c" stroke="${OL}" stroke-width="3"/>`, lg(g, '#ff9ab8', '#d9546f')); },
  piggy() { const g = id('g'); return IC(`
    <ellipse cx="62" cy="72" rx="44" ry="34" fill="url(#${g})" stroke="${OL}" stroke-width="5"/>
    <path d="M30 50l-4-18 18 10z" fill="#ff9ab8" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="104" cy="74" rx="12" ry="10" fill="#ff9ab8" stroke="${OL}" stroke-width="4"/><circle cx="101" cy="74" r="2.5" fill="${OL}"/><circle cx="108" cy="74" r="2.5" fill="${OL}"/>
    <circle cx="82" cy="62" r="4.5" fill="${OL}"/><rect x="50" y="38" width="22" height="6" rx="3" fill="${OL}"/>
    <path d="M36 102v8M54 104v8M76 104v8M92 100v8" stroke="${OL}" stroke-width="9" stroke-linecap="round"/>
    ${shine(44, 58, 12, 6)}`, rg(g, '#ffd0e0', '#ff7aa2')); },
  noads() { return IC(`
    <rect x="16" y="28" width="96" height="70" rx="12" fill="#5b5470" stroke="${OL}" stroke-width="5"/>
    <text x="64" y="76" font-family="Arial Black" font-size="34" text-anchor="middle" fill="#fff">AD</text>
    <circle cx="64" cy="63" r="44" fill="none" stroke="#ff3b5c" stroke-width="10"/><path d="M33 32l62 62" stroke="#ff3b5c" stroke-width="10" stroke-linecap="round"/>`); },
  settings() { const g = id('g'); const teeth = [...Array(8)].map((_, i) => `<rect x="56" y="12" width="16" height="22" rx="4" fill="url(#${g})" stroke="${OL}" stroke-width="4" transform="rotate(${i * 45} 64 64)"/>`).join('');
    return IC(`${teeth}<circle cx="64" cy="64" r="36" fill="url(#${g})" stroke="${OL}" stroke-width="5"/><circle cx="64" cy="64" r="13" fill="#3b3f52" stroke="${OL}" stroke-width="4"/>${shine(50, 48, 8, 4)}`, lg(g, '#e8ecf5', '#9aa0b5')); },
  beauty() { const g = id('g'); return IC(`
    <path d="M64 10c6 30 18 42 48 50-30 8-42 20-48 50-6-30-18-42-48-50 30-8 42-20 48-50z" fill="url(#${g})" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M104 14c2 9 5 12 14 14-9 2-12 5-14 14-2-9-5-12-14-14 9-2 12-5 14-14z" fill="#fff4b0" stroke="${OL}" stroke-width="3"/>${shine(54, 44, 6, 3)}`, rg(g, '#fff6c0', '#ff9ad0')); },
  pop() { const g = id('g'); return IC(`<path d="M64 110C20 80 12 56 22 38c10-18 34-18 42 2 8-20 32-20 42-2 10 18 2 42-42 72z" fill="url(#${g})" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>${shine(40, 44, 10, 6)}`, rg(g, '#ff9ab0', '#e0284c')); },
  rotate() { return IC(`<path d="M98 64a34 34 0 1 1-12-26" fill="none" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M98 64a34 34 0 1 1-12-26" fill="none" stroke="#5cc0ff" stroke-width="8" stroke-linecap="round"/>
    <path d="M70 20l26 4-6 26z" fill="#5cc0ff" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>`); },
  store() { const g = id('g'); return IC(`
    <path d="M18 46l46-18 46 18v52l-46 18-46-18z" fill="url(#${g})" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M18 46l46 18 46-18M64 64v52" fill="none" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M40 37l46 18v14" fill="none" stroke="#f2d39a" stroke-width="8"/><path d="M64 64v52l46-18V46z" fill="#000" opacity=".12"/>`, lg(g, '#e8b878', '#c48a48')); },
  mystery() { const g = id('g'); return IC(`
    <path d="M18 46l46-18 46 18v52l-46 18-46-18z" fill="url(#${g})" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M18 46l46 18 46-18M64 64v52" fill="none" stroke="${OL}" stroke-width="5"/><path d="M64 64v52l46-18V46z" fill="#000" opacity=".15"/>
    <path d="M40 37l46 18v61" fill="none" stroke="#ffd54a" stroke-width="9"/>
    <text x="40" y="96" font-family="Arial Black" font-size="34" text-anchor="middle" fill="#fff" stroke="${OL}" stroke-width="3">?</text>`, lg(g, '#b986ff', '#6a35c8')); },
  floor() { return IC(`<path d="M64 26l46 23-46 23-46-23z" fill="#f6e6cf" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M64 26l23 11.5-23 11.5-23-11.5zM64 49l23 11.5-23 11.5-23-11.5z" fill="#c8915a"/><path d="M18 49v10l46 23 46-23V49l-46 23z" fill="#8a5432" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>`); },
  wall() { return IC(`<rect x="18" y="24" width="92" height="82" rx="6" fill="#d9774e" stroke="${OL}" stroke-width="5"/>
    ${[0, 1, 2, 3].map((r) => `<path d="M18 ${44 + r * 18}h92" stroke="#8a3a20" stroke-width="3"/>` + [0, 1, 2].map((c) => `<path d="M${(r % 2 ? 34 : 48) + c * 28} ${26 + r * 18}v18" stroke="#8a3a20" stroke-width="3"/>`).join('')).join('')}
    ${shine(32, 32, 8, 3, 0)}`); },
  chair() { const inner = isoChair({ seat: '#e8823a', wood: '#8a4e26' }, false).replace(/^<svg[^>]*>/, '').replace('</svg>', ''); return svg(128, 128, `<g transform="translate(-14 -92) scale(1.3)">${inner}</g>`); },
  theme() { return icons.vip(); },
  check() { return IC(`<path d="M22 66l26 26 58-58" fill="none" stroke="${OL}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 66l26 26 58-58" fill="none" stroke="#5ee87a" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`); },
  ad() { return IC(`<rect x="14" y="26" width="100" height="70" rx="12" fill="#3a86d8" stroke="${OL}" stroke-width="5"/><path d="M54 44v34l28-17z" fill="#fff" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M48 106h32" stroke="${OL}" stroke-width="8" stroke-linecap="round"/>`); },
  lock() { const g = id('g'); return IC(`<path d="M40 56V40a24 24 0 0 1 48 0v16" fill="none" stroke="${OL}" stroke-width="16"/><path d="M40 56V40a24 24 0 0 1 48 0v16" fill="none" stroke="#9aa0b5" stroke-width="8"/>
    <rect x="26" y="54" width="76" height="56" rx="10" fill="url(#${g})" stroke="${OL}" stroke-width="5"/><circle cx="64" cy="78" r="7" fill="${OL}"/><path d="M64 80v14" stroke="${OL}" stroke-width="6" stroke-linecap="round"/>`, lg(g, '#ffe680', '#f0a91c')); },
};

// ============================================================ CHIBI CUSTOMERS (full body, iso 3/4) 96x128, feet at y=122
// views: f = front 3/4 facing down-right (flipX → down-left), b = back 3/4 facing up-left (flipX → up-right)
const PEOPLE = [
  { skin: '#ffd7b5', hair: '#5a3418', style: 0, shirt: '#ff6f91', pants: '#3b3f52', shoe: '#2a2a36' },
  { skin: '#e8b48a', hair: '#1e1e28', style: 1, shirt: '#4fa3ff', pants: '#5a6a8a', shoe: '#ffffff' },
  { skin: '#a8714a', hair: '#1e1e28', style: 2, shirt: '#ffd54a', pants: '#3b3f52', shoe: '#e0284c' },
  { skin: '#ffd7b5', hair: '#f0c04a', style: 3, shirt: '#7ad36a', pants: '#4a76b0', shoe: '#2a2a36' },
  { skin: '#c98d62', hair: '#7a2f1a', style: 1, shirt: '#b98aff', pants: '#2a2a36', shoe: '#ffd54a' },
  { skin: '#ffe0c8', hair: '#d9542e', style: 0, shirt: '#ff9a3a', pants: '#3b3f52', shoe: '#ffffff' },
  { skin: '#7a4a2e', hair: '#1e1e28', style: 3, shirt: '#2fbfb0', pants: '#5a3418', shoe: '#2a2a36' },
  { skin: '#f2c69e', hair: '#8a8aa0', style: 2, shirt: '#e0284c', pants: '#3b3f52', shoe: '#5a3418' },
];
function chibi(p, view, frame) {
  const f = view === 'f', sit = frame === 'sit';
  const lift = sit ? 0 : [0, 1, 0, -1][frame] ?? 0; // walk: 0 neutral, 1 left fwd, 2 neutral, 3 right fwd
  const by = sit ? 12 : Math.abs(lift) * -2; // body bob
  const sk = id('s'), sh = id('h'), hr = id('r');
  const cap = (x1, y1, x2, y2, w, col) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${OL}" stroke-width="${w + 6}" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  let legs;
  if (sit) {
    const d = f ? 1 : -1;
    legs = cap(40, 104, 40 + 14 * d, 110, 10, p.pants) + cap(54, 104, 54 + 14 * d, 110, 10, p.pants) +
      cap(40 + 14 * d, 110, 40 + 14 * d, 122, 9, p.pants) + cap(54 + 14 * d, 110, 54 + 14 * d, 122, 9, p.pants) +
      `<ellipse cx="${40 + 16 * d}" cy="123" rx="7" ry="4" fill="${p.shoe}" stroke="${OL}" stroke-width="3"/><ellipse cx="${54 + 16 * d}" cy="123" rx="7" ry="4" fill="${p.shoe}" stroke="${OL}" stroke-width="3"/>`;
  } else {
    const l = 4 * lift;
    legs = cap(41, 98 + by, 41 + l * 0.6, 116 - Math.max(0, l), 10, p.pants) + cap(55, 98 + by, 55 - l * 0.6, 116 - Math.max(0, -l), 10, p.pants) +
      `<ellipse cx="${42 + l * 0.6}" cy="${119 - Math.max(0, l)}" rx="7" ry="4.5" fill="${p.shoe}" stroke="${OL}" stroke-width="3"/>` +
      `<ellipse cx="${56 - l * 0.6}" cy="${119 - Math.max(0, -l)}" rx="7" ry="4.5" fill="${p.shoe}" stroke="${OL}" stroke-width="3"/>`;
  }
  const sw = sit ? 0 : lift * 5;
  const armL = cap(33, 78 + by, 29 - sw * 0.4, 94 + by, 8, p.shirt) + `<circle cx="${29 - sw * 0.4}" cy="${96 + by}" r="5" fill="${p.skin}" stroke="${OL}" stroke-width="3"/>`;
  const armR = cap(63, 78 + by, 67 + sw * 0.4, 94 + by, 8, p.shirt) + `<circle cx="${67 + sw * 0.4}" cy="${96 + by}" r="5" fill="${p.skin}" stroke="${OL}" stroke-width="3"/>`;
  const torso = `<path d="M34 ${76 + by}q14-8 28 0l2 24q-16 6-32 0z" fill="url(#${sh})" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>`;
  const hy = 46 + by, hx = 48;
  const head = `<circle cx="${hx}" cy="${hy}" r="25" fill="url(#${sk})" stroke="${OL}" stroke-width="4"/>`;
  let face = '', hair = '';
  const H = (d) => `<path d="${d}" fill="url(#${hr})" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>`;
  if (f) {
    face = `<ellipse cx="${hx + 2}" cy="${hy + 4}" rx="3.6" ry="5" fill="${OL}"/><ellipse cx="${hx + 16}" cy="${hy + 4}" rx="3.2" ry="4.6" fill="${OL}"/>
      <circle cx="${hx + 3}" cy="${hy + 2}" r="1.4" fill="#fff"/><circle cx="${hx + 17}" cy="${hy + 2}" r="1.2" fill="#fff"/>
      <ellipse cx="${hx - 6}" cy="${hy + 12}" rx="5" ry="3" fill="#ff8aa0" opacity=".6"/><ellipse cx="${hx + 22}" cy="${hy + 12}" rx="3.5" ry="2.6" fill="#ff8aa0" opacity=".6"/>
      <path d="M${hx + 6} ${hy + 13}q4 4 8 0" stroke="${OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    hair = [
      H(`M${hx - 26} ${hy + 2}c-2-22 14-34 30-32 16 0 26 10 22 22-8-8-22-8-30-2-6 2-14 4-22 12z`),
      H(`M${hx - 26} ${hy + 4}c-2-24 16-34 30-32 18 2 26 14 20 24-10-6-24-6-34 0-6 4-12 6-16 8z`) + `<circle cx="${hx - 8}" cy="${hy - 28}" r="11" fill="url(#${hr})" stroke="${OL}" stroke-width="4"/>`,
      H(`M${hx - 27} ${hy + 22}c-6-30 6-50 28-50 18 0 28 12 24 26-10-8-24-8-34-2-4 4-8 14-8 26z`),
      H(`M${hx - 26} ${hy}l-2-14 8 4 2-16 10 10 6-14 8 12 10-8 0 14 10 2-8 6c-10-6-24-6-34 0z`),
    ][p.style];
  } else {
    hair = [
      H(`M${hx - 25} ${hy + 8}c-4-26 10-36 26-34 18 2 28 14 24 34-6 6-14 6-24 6-12 0-20-2-26-6z`),
      H(`M${hx - 25} ${hy + 8}c-4-26 10-36 26-34 18 2 28 14 24 34-6 6-14 6-24 6-12 0-20-2-26-6z`) + `<circle cx="${hx + 2}" cy="${hy - 24}" r="12" fill="url(#${hr})" stroke="${OL}" stroke-width="4"/>`,
      H(`M${hx - 27} ${hy + 24}c-6-34 8-52 28-52 20 0 30 18 26 46-6 8-16 10-26 10-12 0-22-2-28-4z`),
      H(`M${hx - 25} ${hy + 8}l-4-18 10 2 0-16 12 8 6-12 8 12 12-6-2 14 10 4c2 6 0 10-2 14-16 6-34 6-50 0z`),
    ][p.style];
  }
  const back = f ? armL : armR, front = f ? armR : armL;
  return svg(96, 128, shadow(48, 122, 22, 6, 0.25) + legs + back + torso + front + head + face + hair,
    rg(sk, '#fff', p.skin, 0.35, 0.3, 0.9) + lg(sh, p.shirt, shade(p.shirt, -0.25)) + lg(hr, shade(p.hair, 0.25), p.hair));
}

function isoRegister() {
  const reg = ibox(-0.22, 0.22, -0.18, 0.18, 50, 70, '#ff9ab8') + ibox(-0.16, 0.16, -0.18, 0.02, 70, 88, '#3b3f52') + faceL(0.02, -0.12, 0.12, 74, 84, '#7dffb0', 1.5);
  return isoSvg(reg);
}

function writeArt2() {
  for (const [k, fn] of Object.entries(icons)) save('ui_' + k, fn());
  PEOPLE.forEach((p, k) => { for (const v of ['f', 'b']) { for (let fr = 0; fr < 4; fr++) save(`ch${k}_${v}${fr}`, chibi(p, v, fr)); save(`ch${k}_${v}s`, chibi(p, v, 'sit')); } });
  save('f_register', isoRegister());
}

// ============================================================ WRITE ALL
[L_bunBot, L_patty, L_cheese, L_lettuce, L_tomato, L_bacon, L_egg, L_onion, L_ham, L_bunTop, L_bread].forEach((f, i) => save(`L${i}`, f()));
save('Lw', L_wild());
[() => I_bun(false), I_patty, I_cheese, lettuce, tomato, I_bacon, I_egg, I_onion, I_ham, () => I_bun(true), I_bread].forEach((f, i) => save(`I${i}`, f()));
save('Iw', I_wild()); save('trash', trash()); save('freeze', freeze()); save('hand', hand());
save('crate', crate()); save('magnet', magnet()); save('slot', slotPlus()); save('hint', bulb());
save('bg_kitchen', bgKitchen()); save('board', board()); save('ticket', ticket()); save('plate_side', plateSide()); save('steel_slot', steelSlot());
const ING_COLORS = [['#ff8a8a', '#e8304a', '#a81a30'], ['#ffe27a', '#f5b51f', '#b57d0a'], ['#9be88a', '#3fbf55', '#24823a'],
  ['#ffc58a', '#e8823a', '#a3521a'], ['#e88a9a', '#b5485a', '#7a2436'], ['#9ad8ff', '#3fa0f0', '#1d63a8']];

[tomato, cheese, lettuce, bread, meat, fish].forEach((f, i) => { save(`ing${i}`, f()); save(`tile${i}`, tile(...ING_COLORS[i])); });
save('plate', plate()); save('fire', fire()); save('bomb', bomb());
[salad, pizza, sandwich, burger, taco, sushi, friedFish].forEach((f, i) => save(`dish${i}`, f()));
for (let k = 0; k < 12; k++) for (const m of ['happy', 'ok', 'angry']) save(`cust${k}_${m}`, customer(k, m));
save('stove', stove()); save('pot', pot());
save('recipe0', spaghetti()); save('recipe1', cake()); save('recipe2', turkey()); save('spoiled', spoiled());
save('table', table()); save('chair', chair()); save('plant', plant()); save('counter', counter());
save('lamp', lamp()); save('painting', painting()); save('sign', sign());
save('coin', coin()); save('gem', gem()); save('heart', heart()); save('star', star(true)); save('star_off', star(false));
save('hammer', hammer()); save('shuffle', shuffle());
writeFurniture();
writeArt2();
console.log('sprites written');
