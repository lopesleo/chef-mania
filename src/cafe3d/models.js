// Low-poly 2.5D models for the café (original). Every model: origin on the floor at the tile centre, FRONT faces +z,
// 1 unit = 1 tile. Geometries and materials are cached, so a model is assembled once and reused (cheap on phones).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// CARTOON look: toon shading (3 flat light steps) + dark "ink" outline (inverted hull, extruded in world space so
// stretched boxes get the same line width).
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
/** Toon material (accepts MeshStandard-style params; drops the PBR-only ones). */
export function toon(p = {}) { const { flatShading, ...rest } = p; return new THREE.MeshStandardMaterial({ roughness: 0.75, ...rest }); } // polished-cartoon: soft shading (no toon bands)
const matCache = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!matCache.has(key)) matCache.set(key, toon({ color, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.t, opacity: o.t ?? 1 }));
  return matCache.get(key);
}
export const INK = 0x3b1f2b;
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { thick: { value: 0.022 }, color: { value: new THREE.Color(INK) } },
  vertexShader: 'uniform float thick; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vec3 wn = normalize((modelMatrix * vec4(normal, 0.0)).xyz); wp.xyz += wn * thick; gl_Position = projectionMatrix * viewMatrix * wp; }',
  fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }',
  side: THREE.BackSide,
});
/** Adds an ink outline to every solid mesh under obj (skips planes, transparent bits, sprites and existing outlines). */
export function outline(obj) {
  return obj; // ink outlines off for the polished-cartoon look (KayKit style has none)
  const list = [];
  obj.traverse((o) => { if (o.isMesh && !o.userData.ink && !o.userData.noInk && !o.material.transparent && o.geometry.type !== 'PlaneGeometry') list.push(o); });
  for (const o of list) { const l = new THREE.Mesh(o.geometry, outlineMat); l.userData.ink = true; l.raycast = () => {}; o.add(l); }
  return obj;
}
const geoCache = new Map();
const geo = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
const rbox = (w, h, d, r = 0.04) => geo(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) * 0.999));
const cyl = (rt, rb, h, s = 24) => geo(`cy${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const sph = (r, ws = 20, hs = 14) => geo(`sp${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
const tor = (r, t) => geo(`to${r},${t}`, () => new THREE.TorusGeometry(r, t, 8, 20));

/** Mesh helper: geometry, material, position [x,y,z] (y = bottom for boxes/cylinders), optional rotation/scale. */
function m(g, mt, x = 0, y = 0, z = 0, o = {}) {
  const mesh = new THREE.Mesh(g, mt);
  mesh.position.set(x, y, z);
  if (o.rx) mesh.rotation.x = o.rx; if (o.ry) mesh.rotation.y = o.ry; if (o.rz) mesh.rotation.z = o.rz;
  if (o.s) mesh.scale.set(...o.s);
  mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true;
  return mesh;
}
const box = (w, h, d, mt, x, y, z, r, o) => m(rbox(w, h, d, r), mt, x, y + h / 2, z, o); // y = bottom
const col = (rt, rb, h, mt, x, y, z, o) => m(cyl(rt, rb, h), mt, x, y + h / 2, z, o);
const hex = (s) => parseInt(s.slice(1), 16);
const C = {
  ink: 0x2a1622, white: 0xfdfbf6, steel: 0xc9ced8, dark: 0x30333d, glow: 0xffa64a, wood: 0x9a5a32, woodD: 0x6a3a1e,
  bread: 0xe8a33e, meat: 0x6a3218, cheese: 0xffd34d, lettuce: 0x6cc24a, tomato: 0xe8433f, cream: 0xfff1dc, berry: 0xff4d6d,
};

// ------------------------------------------------------------------ furniture
function table(p) {
  const g = new THREE.Group();
  g.add(col(0.18, 0.22, 0.04, mat(hex(p.wood)), 0, 0, 0));
  g.add(col(0.05, 0.05, 0.6, mat(hex(p.wood)), 0, 0.04, 0));
  g.add(col(0.4, 0.4, 0.05, mat(hex(p.wood)), 0, 0.62, 0));
  g.add(col(0.43, 0.46, 0.16, mat(hex(p.cloth)), 0, 0.52, 0)); // tablecloth drape
  g.add(col(0.43, 0.43, 0.03, mat(hex(p.cloth)), 0, 0.665, 0));
  g.add(col(0.3, 0.3, 0.005, mat(hex(p.top)), 0, 0.695, 0, { cast: false }));
  g.add(col(0.035, 0.03, 0.12, mat(0xffffff, { t: 0.55, r: 0.1 }), 0.18, 0.7, -0.14)); // little vase
  g.add(m(sph(0.045), mat(C.berry), 0.18, 0.86, -0.14));
  return g;
}
/** Chair: sitter faces +z; backrest at −z. */
function chair(p) {
  const g = new THREE.Group(), w = mat(hex(p.wood)), s = mat(hex(p.seat));
  for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) g.add(col(0.025, 0.02, 0.42, w, x, 0, z));
  g.add(box(0.44, 0.06, 0.44, w, 0, 0.42, 0, 0.02));
  g.add(box(0.4, 0.05, 0.4, s, 0, 0.48, 0, 0.025));
  g.add(box(0.44, 0.5, 0.05, w, 0, 0.48, -0.2, 0.02));
  g.add(box(0.34, 0.2, 0.03, s, 0, 0.68, -0.175, 0.012));
  return g;
}
/** Stove: back (backsplash) at −z against the wall; oven door + knobs on the +z front. */
function stove(p) {
  const g = new THREE.Group(), body = mat(hex(p.body), { r: 0.35, m: 0.2 }), door = mat(hex(p.door), { r: 0.4 });
  g.add(box(0.86, 0.78, 0.8, body, 0, 0, 0, 0.05));
  g.add(box(0.88, 0.05, 0.82, mat(C.dark, { r: 0.5, m: 0.3 }), 0, 0.78, 0, 0.02)); // cooktop
  for (const [x, z] of [[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.18], [0.2, 0.18]]) {
    g.add(m(tor(0.1, 0.018), mat(0x15161c, { m: 0.6, r: 0.4 }), x, 0.84, z, { rx: -Math.PI / 2 }));
    g.add(col(0.05, 0.05, 0.01, mat(0x15161c), x, 0.83, z));
  }
  g.add(box(0.88, 0.32, 0.08, body, 0, 0.78, -0.38, 0.03)); // backsplash (against the wall)
  g.add(box(0.7, 0.04, 0.04, mat(C.steel, { m: 0.8, r: 0.25 }), 0, 1.02, -0.32, 0.02)); // shelf rail
  g.add(box(0.66, 0.42, 0.04, door, 0, 0.12, 0.4, 0.03)); // oven door
  g.add(box(0.48, 0.2, 0.02, mat(0x3a1a08, { e: C.glow, ei: 0.9 }), 0, 0.22, 0.425, 0.02)); // oven window glow
  g.add(box(0.5, 0.035, 0.05, mat(C.steel, { m: 0.8, r: 0.25 }), 0, 0.58, 0.44, 0.017)); // handle
  for (let i = 0; i < 4; i++) g.add(col(0.035, 0.035, 0.04, mat(C.dark), -0.27 + i * 0.18, 0.66, 0.42, { rx: Math.PI / 2 }));
  return g;
}
function counter(p) {
  const g = new THREE.Group(), body = mat(hex(p.body)), top = mat(hex(p.top), { r: 0.25 });
  g.add(box(0.9, 0.82, 0.86, body, 0, 0, 0, 0.03));
  g.add(box(0.98, 0.07, 0.94, top, 0, 0.82, 0.02, 0.025));
  for (const x of [-0.22, 0.22]) g.add(box(0.36, 0.52, 0.03, mat(new THREE.Color(hex(p.body)).multiplyScalar(1.2).getHex()), x, 0.14, 0.43, 0.02));
  g.add(box(0.9, 0.06, 0.04, mat(C.woodD), 0, 0, 0.42, 0.01));
  return g;
}
function register() {
  const g = new THREE.Group();
  g.add(box(0.34, 0.16, 0.28, mat(0xff8fb0), 0, 0, 0, 0.04));
  g.add(box(0.26, 0.16, 0.05, mat(0x3b3f52), 0, 0.14, -0.06, 0.02, { rx: -0.35 }));
  g.add(box(0.2, 0.08, 0.01, mat(0x7dffb0, { e: 0x2a9a5a, ei: 0.6 }), 0, 0.2, -0.03, 0.005, { rx: -0.35 }));
  return g;
}
function fridge(p) {
  const g = new THREE.Group(), b = mat(hex(p.body), { r: 0.3 });
  g.add(box(0.8, 1.7, 0.74, b, 0, 0, 0, 0.08));
  g.add(box(0.76, 0.02, 0.02, mat(new THREE.Color(hex(p.body)).multiplyScalar(0.7).getHex()), 0, 1.08, 0.38, 0.005));
  for (const [y, h] of [[0.5, 0.42], [1.2, 0.32]]) g.add(box(0.04, h, 0.05, mat(C.steel, { m: 0.8, r: 0.2 }), 0.3, y, 0.39, 0.02));
  return g;
}
function plant(p, palm) {
  const g = new THREE.Group();
  g.add(col(0.2, 0.15, 0.36, mat(hex(p.pot)), 0, 0, 0));
  g.add(col(0.18, 0.18, 0.03, mat(0x4a2e1c), 0, 0.34, 0));
  const leaf = mat(hex(p.leaf)), leaf2 = mat(new THREE.Color(hex(p.leaf)).multiplyScalar(1.25).getHex());
  if (palm) {
    g.add(col(0.04, 0.05, 0.75, mat(0x8a5a2e), 0, 0.35, 0));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const lf = m(geo('palmleaf', () => new THREE.SphereGeometry(0.3, 10, 6)), i % 2 ? leaf : leaf2, Math.cos(a) * 0.26, 1.08, Math.sin(a) * 0.26, { ry: -a, rz: 0.5, s: [1, 0.12, 0.32] });
      g.add(lf);
    }
  } else {
    for (const [x, y, z, r] of [[0, 0.62, 0, 0.26], [0.17, 0.5, 0.08, 0.18], [-0.16, 0.52, 0.06, 0.19], [0.05, 0.82, -0.05, 0.18], [-0.08, 0.5, -0.15, 0.17]])
      g.add(m(geo('bush' + r, () => new THREE.IcosahedronGeometry(r, 1)), r > 0.2 ? leaf : leaf2, x, y, z));
  }
  return g;
}
function lamp(p) {
  const g = new THREE.Group();
  g.add(col(0.16, 0.18, 0.05, mat(hex(p.pole), { m: 0.4 }), 0, 0, 0));
  g.add(col(0.025, 0.025, 1.3, mat(hex(p.pole), { m: 0.4 }), 0, 0.05, 0));
  g.add(col(0.12, 0.24, 0.26, mat(hex(p.shade), { e: hex(p.shade), ei: 0.35 }), 0, 1.25, 0));
  const light = new THREE.PointLight(0xffd49a, 1.2, 3, 2);
  light.position.set(0, 1.2, 0);
  g.add(light);
  return g;
}
function jukebox(p) {
  const g = new THREE.Group(), b = mat(hex(p.body), { r: 0.4 });
  g.add(box(0.7, 0.9, 0.5, b, 0, 0, 0, 0.06));
  g.add(m(geo('jtop', () => new THREE.CylinderGeometry(0.35, 0.35, 0.5, 24, 1, false, 0, Math.PI)), b, 0, 0.9, 0, { rz: Math.PI / 2, ry: Math.PI / 2 }));
  g.add(box(0.5, 0.36, 0.02, mat(0x1a1030, { e: 0x5a2a90, ei: 0.5 }), 0, 0.3, 0.255, 0.02));
  ['#ff6f91', '#ffd54a', '#5fd3ff'].forEach((c, i) => g.add(box(0.08, 0.3, 0.02, mat(hex(c), { e: hex(c), ei: 0.8 }), -0.14 + i * 0.14, 0.33, 0.27, 0.01)));
  g.add(m(tor(0.3, 0.025), mat(hex(p.trim), { e: hex(p.trim), ei: 0.6 }), 0, 0.92, 0.26));
  return g;
}
function fountain(p) {
  const g = new THREE.Group(), b = mat(hex(p.body), { r: 0.3 }), ch = mat(hex(p.choc), { r: 0.25 });
  g.add(col(0.42, 0.45, 0.18, b, 0, 0, 0));
  g.add(col(0.38, 0.38, 0.02, ch, 0, 0.17, 0));
  g.add(col(0.04, 0.04, 0.9, b, 0, 0.18, 0));
  [0.28, 0.2, 0.12].forEach((r, i) => { g.add(col(r, r * 0.8, 0.07, b, 0, 0.45 + i * 0.22, 0)); g.add(col(r + 0.02, r + 0.04, 0.1, ch, 0, 0.42 + i * 0.22, 0)); });
  return g;
}

import { get as getModel } from './assets.js';
/** Furniture backed by CC0 KayKit models: path, scale, extra Y rotation so the FRONT faces +z, optional tint. */
export const KK = {
  table_wood: { p: 'rest/table_round_A_small.gltf', s: 0.56, hue: { h: 28, s: 0.6, l: 0.78 } },
  table_mint: { p: 'rest/table_round_A_small.gltf', s: 0.56, hue: { h: 158, s: 0.55, l: 1.02 } },
  table_gold: { p: 'rest/table_round_A_small.gltf', s: 0.6, hue: { h: 272, s: 0.75, l: 0.9 } },
  chair_wood: { p: 'rest/chair_A.gltf', s: 0.62 },
  chair_mint: { p: 'rest/chair_B.gltf', s: 0.62, hue: { h: 158, s: 0.6, l: 1.05 } },
  chair_royal: { p: 'furn/armchair.gltf', s: 0.42, hue: { h: 272, s: 0.85, l: 0.9 } },
  stove_basic: { p: 'rest/stove_single.gltf', s: 0.44 },
  stove_retro: { p: 'rest/stove_multi.gltf', s: 0.44, hue: { h: 335, s: 0.75, l: 1.15 } },
  counter_wood: { p: 'rest/kitchencounter_straight_A.gltf', s: 0.5 },
  counter_marble: { p: 'rest/kitchencounter_straight_B.gltf', s: 0.5 },
  fridge: { p: 'rest/fridge_A.gltf', s: 0.44 },
  plant_fern: { p: 'furn/cactus_medium_A.gltf', s: 0.75 },
  lamp_floor: { p: 'furn/lamp_standing.gltf', s: 0.6 },
};
const recCache = new Map();
/** Recolour the shared palette texture: every *coloured* pixel takes the target hue (greys/metals untouched).
 *  v = { h: target hue°, s: saturation ×, l: lightness × } — KayKit models share one atlas, so this makes variants. */
function recolored(tex, v) {
  const key = tex.uuid + JSON.stringify(v);
  if (!recCache.has(key)) {
    const img = tex.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data, col = new THREE.Color(), hsl = {};
    for (let i = 0; i < px.length; i += 4) {
      col.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255); col.getHSL(hsl);
      if (hsl.s < 0.18) continue; // keep greys, whites, steel
      col.setHSL(v.h / 360, Math.min(1, hsl.s * (v.s ?? 1)), Math.min(1, hsl.l * (v.l ?? 1)));
      px[i] = col.r * 255; px[i + 1] = col.g * 255; px[i + 2] = col.b * 255;
    }
    g.putImageData(d, 0, 0);
    const t = tex.clone(); t.source = new THREE.Source(c); t.needsUpdate = true; recCache.set(key, t); // own Source: clone() shares the original image
  }
  return recCache.get(key);
}
/** Gold crown for VIP customers (attached to the character's head). */
export function buildCrown() {
  const crown = new THREE.Group(), gold = mat(0xffc93c, { e: 0x6a4a00, ei: 0.5 });
  crown.add(col(0.13, 0.13, 0.08, gold, 0, 0, 0));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; crown.add(m(geo('crownpt', () => new THREE.ConeGeometry(0.03, 0.08, 4)), gold, Math.cos(a) * 0.11, 0.11, Math.sin(a) * 0.11)); }
  return crown;
}
export const KK_PATHS = [...new Set(Object.values(KK).map((k) => k.p))];
export function buildFurniture(f, id) {
  const k = KK[id];
  if (!k) return outline(buildFurniture0(f));
  const g = new THREE.Group(), m = getModel(k.p);
  m.scale.setScalar(k.s); m.rotation.y = k.r || 0;
  if (k.hue) m.traverse((o) => { if (o.isMesh && o.material.map) { o.material = o.material.clone(); o.material.map = recolored(o.material.map, k.hue); } });
  g.add(m); return g;
}
function buildFurniture0(f) {
  const p = f.pal;
  switch (f.type) {
    case 'table': return table(p);
    case 'chair': return chair(p);
    case 'stove': return stove(p);
    case 'counter': return counter(p);
    case 'fridge': return fridge(p);
    case 'plant': return plant(p, f.name.includes('Palm'));
    case 'lamp': return lamp(p);
    case 'jukebox': return jukebox(p);
    case 'fountain': return fountain(p);
  }
  return new THREE.Group();
}
export const buildRegister = () => outline(register());

// ------------------------------------------------------------------ food (on tables / counter)
export function buildDish(kind) { return outline(buildDish0(kind)); }
function buildDish0(kind) {
  const g = new THREE.Group();
  g.add(col(0.16, 0.12, 0.025, mat(C.white, { r: 0.3 }), 0, 0, 0));
  if (kind === 0) { // burger
    g.add(col(0.1, 0.11, 0.04, mat(C.bread), 0, 0.025, 0));
    g.add(col(0.115, 0.115, 0.015, mat(C.lettuce), 0, 0.065, 0));
    g.add(col(0.105, 0.105, 0.035, mat(C.meat), 0, 0.08, 0));
    g.add(col(0.11, 0.11, 0.012, mat(C.cheese), 0, 0.115, 0));
    g.add(m(sph(0.11, 16, 8), mat(C.bread), 0, 0.125, 0, { s: [1, 0.55, 1] }));
  } else if (kind === 1) { // pizza
    g.add(col(0.15, 0.15, 0.02, mat(0xf0b44a), 0, 0.025, 0));
    g.add(col(0.13, 0.13, 0.01, mat(0xe8503a), 0, 0.044, 0));
    for (let i = 0; i < 5; i++) { const a = i * 1.3; g.add(col(0.025, 0.025, 0.012, mat(0x9a1f2a), Math.cos(a) * 0.08, 0.05, Math.sin(a) * 0.08)); }
  } else if (kind === 2) { // cake
    g.add(col(0.11, 0.11, 0.1, mat(0xffc4d6), 0, 0.025, 0));
    g.add(col(0.115, 0.115, 0.03, mat(C.cream), 0, 0.12, 0));
    g.add(m(sph(0.03), mat(C.berry), 0, 0.17, 0));
  } else { // roast
    g.add(m(sph(0.12, 16, 10), mat(0xb8682a, { r: 0.45 }), 0, 0.09, 0, { s: [1.2, 0.75, 0.9] }));
    for (const x of [-0.1, 0.1]) g.add(col(0.02, 0.025, 0.1, mat(C.cream), x * 1.2, 0.1, 0.05, { rz: x > 0 ? -1 : 1 }));
  }
  return g;
}

// ------------------------------------------------------------------ chibi customers
export const PEOPLE = [
  { skin: 0xffd7b5, hair: 0x5a3418, style: 0, shirt: 0xff6f91, pants: 0x3b3f52 },
  { skin: 0xe8b48a, hair: 0x1e1e28, style: 1, shirt: 0x4fa3ff, pants: 0x5a6a8a },
  { skin: 0xa8714a, hair: 0x1e1e28, style: 2, shirt: 0xffd54a, pants: 0x3b3f52 },
  { skin: 0xffd7b5, hair: 0xf0c04a, style: 3, shirt: 0x7ad36a, pants: 0x4a76b0 },
  { skin: 0xc98d62, hair: 0x7a2f1a, style: 1, shirt: 0xb98aff, pants: 0x2a2a36 },
  { skin: 0xffe0c8, hair: 0xd9542e, style: 0, shirt: 0xff9a3a, pants: 0x3b3f52 },
  { skin: 0x7a4a2e, hair: 0x1e1e28, style: 3, shirt: 0x2fbfb0, pants: 0x5a3418 },
  { skin: 0xf2c69e, hair: 0x9a9ab0, style: 2, shirt: 0xe0284c, pants: 0x3b3f52 },
];
/** Returns { root, legL, legR, armL, armR, body } — root faces +z. */
export function buildPerson(k, vip = false) {
  const p = PEOPLE[k % PEOPLE.length];
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const leg = (x) => {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.34, 0);
    pivot.add(m(geo('leg', () => new THREE.CapsuleGeometry(0.055, 0.2, 4, 8)), mat(p.pants), 0, -0.17, 0));
    pivot.add(box(0.11, 0.06, 0.16, mat(0x2a2a36), 0, -0.34, 0.03, 0.025));
    root.add(pivot); return pivot;
  };
  const legL = leg(-0.08), legR = leg(0.08);
  body.add(m(geo('torso', () => new RoundedBoxGeometry(0.32, 0.3, 0.22, 3, 0.09)), mat(p.shirt), 0, 0.5, 0));
  const arm = (x) => {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.6, 0);
    pivot.add(m(geo('arm', () => new THREE.CapsuleGeometry(0.045, 0.14, 4, 8)), mat(p.shirt), 0, -0.1, 0));
    pivot.add(m(sph(0.05, 10, 8), mat(p.skin), 0, -0.21, 0));
    body.add(pivot); return pivot;
  };
  const armL = arm(-0.2), armR = arm(0.2);
  const head = new THREE.Group(); head.position.set(0, 0.86, 0); body.add(head);
  head.add(m(sph(0.24), mat(p.skin, { r: 0.6 }), 0, 0, 0));
  const eye = mat(0x1e1420, { r: 0.2 });
  for (const x of [-0.085, 0.085]) {
    head.add(m(sph(0.032, 10, 8), eye, x, 0.0, 0.215, { s: [1, 1.3, 0.6], cast: false }));
    head.add(m(sph(0.011, 6, 4), mat(0xffffff, { e: 0xffffff, ei: 0.6 }), x + 0.01, 0.02, 0.235, { cast: false }));
    head.add(m(sph(0.035, 10, 6), mat(0xff8aa0, { t: 0.55 }), x * 1.55, -0.07, 0.19, { s: [1, 0.6, 0.4], cast: false }));
  }
  head.add(m(geo('mouth', () => new THREE.TorusGeometry(0.03, 0.009, 6, 10, Math.PI)), eye, 0, -0.07, 0.225, { rz: Math.PI, cast: false }));
  const hair = mat(p.hair, { r: 0.55 });
  head.add(m(sph(0.255, 20, 12), hair, 0, 0.05, -0.03, { s: [1.02, 0.86, 1.02] })); // cap
  if (p.style === 1) head.add(m(sph(0.11), hair, 0, 0.27, -0.08)); // bun
  if (p.style === 2) head.add(m(geo('longhair', () => new RoundedBoxGeometry(0.46, 0.4, 0.2, 3, 0.09)), hair, 0, -0.1, -0.13)); // long hair
  if (p.style === 3) for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; head.add(m(geo('spike', () => new THREE.ConeGeometry(0.06, 0.16, 6)), hair, Math.sin(a) * 0.16, 0.26, Math.cos(a) * 0.05 - 0.03, { rz: -a * 0.6 })); }
  if (vip) {
    const crown = new THREE.Group(); crown.position.set(0, 0.28, 0);
    crown.add(col(0.13, 0.13, 0.08, mat(0xffc93c, { m: 0.6, r: 0.25, e: 0x6a4a00, ei: 0.5 }), 0, 0, 0));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; crown.add(m(geo('crownpt', () => new THREE.ConeGeometry(0.03, 0.08, 4)), mat(0xffc93c, { m: 0.6, r: 0.25 }), Math.cos(a) * 0.11, 0.11, Math.sin(a) * 0.11)); }
    head.add(crown);
  }
  outline(root);
  return { root, body, legL, legR, armL, armR, head };
}
