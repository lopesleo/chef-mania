// Dev tool: renders the puzzle's ingredient sprites from the same CC0 3D models the café uses
// (KayKit Restaurant Bits), so both fronts of the game share one look. Open /tools/render-sprites.html
// with `npm run dev`, check the previews, press "Salvar". Output: public/sprites/I{k}.png + L{k}.png
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const R = (p) => loader.loadAsync('/models/rest/' + p + '.gltf').then((g) => g.scene);

// ingredient index (src/assembly.js ING) → model
const SRC = {
  0: 'food_ingredient_bun_bottom', 1: 'food_ingredient_burger_cooked', 2: 'food_ingredient_cheese_slice',
  3: 'food_ingredient_lettuce_slice', 4: 'food_ingredient_tomato_slice', 5: 'bacon',
  6: 'egg', 7: 'food_ingredient_onion_rings', 8: 'hamslice', 9: 'food_ingredient_bun_top', 10: 'bread',
};
const std = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
function egg() {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); const N = 14;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = 0.42 + Math.sin(a * 3) * 0.05 + Math.cos(a * 5) * 0.03; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const white = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 24 }), std(0xfffaf0, 0.4));
  white.rotation.x = -Math.PI / 2; g.add(white);
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), std(0xffb21e, 0.3)); yolk.scale.y = 0.55; yolk.position.set(0.04, 0.1, 0.03); g.add(yolk);
  return g;
}
function bacon() {
  const g = new THREE.Group();
  for (const [z, ph] of [[-0.13, 0], [0.13, 1.3]]) {
    const pos = [], N = 24;
    const geo = new THREE.BoxGeometry(0.95, 0.05, 0.2, N, 1, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 11 + ph) * 0.045);
    geo.computeVertexNormals();
    const meat = new THREE.Mesh(geo, std(0xc4443a, 0.55)); meat.position.z = z; g.add(meat);
    const fat = new THREE.Mesh(geo, std(0xf6d7c4, 0.5)); fat.scale.set(0.99, 1.15, 0.32); fat.position.set(0, 0.002, z); g.add(fat);
  }
  return g;
}
function hamslice() {
  const g = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 40), std(0xf29aa6, 0.5)); g.add(d);
  const rimM = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.022, 8, 40), std(0xe07685, 0.5)); rimM.rotation.x = Math.PI / 2; g.add(rimM);
  for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.045, 10), std(0xf8c3c9, 0.5)); sp.position.set(Math.cos(i * 1.9) * 0.22, 0, Math.sin(i * 1.9) * 0.2); g.add(sp); }
  return g;
}
function bread() {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.moveTo(-0.4, -0.38); sh.lineTo(0.4, -0.38); sh.lineTo(0.4, 0.18); sh.bezierCurveTo(0.56, 0.24, 0.5, 0.5, 0.26, 0.48); sh.bezierCurveTo(0.12, 0.6, -0.12, 0.6, -0.26, 0.48); sh.bezierCurveTo(-0.5, 0.5, -0.56, 0.24, -0.4, 0.18); sh.closePath();
  const crust = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 16 }), [std(0xf6dca5, 0.8), std(0xc98a3e, 0.7)]);
  crust.rotation.x = -Math.PI / 2; g.add(crust);
  return g;
}

const W = 256; // render at 2× and downscale for clean edges
const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0xd2a77a, 2.1));
const sun = new THREE.DirectionalLight(0xfff2dc, 2.6); sun.position.set(2, 5, 4); scene.add(sun);
const rim = new THREE.DirectionalLight(0xffe0f0, 1.0); rim.position.set(-4, 2, -3); scene.add(rim);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);

/** Snapshot of obj from (elevation°, azimuth°), fitted into a w×h canvas. fit: 'icon' (centred, padded) | 'layer' (width 180/200, bottom at 80%) */
function shot(obj, w, h, elev, azim, fit) {
  scene.add(obj);
  const dir = new THREE.Vector3(Math.sin(azim * Math.PI / 180) * Math.cos(elev * Math.PI / 180), Math.sin(elev * Math.PI / 180), Math.cos(azim * Math.PI / 180) * Math.cos(elev * Math.PI / 180));
  const c = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
  cam.position.copy(c).addScaledVector(dir, 20); cam.lookAt(c); cam.updateMatrixWorld();
  // projected extents in camera space
  const box = new THREE.Box3().setFromObject(obj), pts = [];
  for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(cam.matrixWorldInverse));
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const aspect = w / h;
  let halfW, cx, cy;
  if (fit === 'icon') { const span = Math.max(maxX - minX, (maxY - minY) * aspect) * 0.98; halfW = span / 2; cx = (minX + maxX) / 2; cy = (minY + maxY) / 2; }
  else { halfW = (REF_W / 2) * (200 / 180); cx = (minX + maxX) / 2; const halfH = halfW / aspect; cy = minY + halfH * 0.6; /* bottom → 80% down (y=128 of 160) */ }
  const halfH = halfW / aspect;
  Object.assign(cam, { left: cx - halfW, right: cx + halfW, top: cy + halfH, bottom: cy - halfH }); cam.updateProjectionMatrix();
  r.setSize(w * 2, h * 2, false); r.render(scene, cam);
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  out.getContext('2d').drawImage(r.domElement, 0, 0, w, h);
  scene.remove(obj);
  // how tall the layer is on the sprite (px) → ING.t stacking thickness
  const pxPerWorld = h / (2 * halfH);
  const thick = (box.max.y - box.min.y) * Math.cos((elev * Math.PI) / 180) * pxPerWorld; // stacking step = side height
  return { canvas: out, thick };
}

const FLAT = { 0: 0.42, 9: 0.62, 1: 0.5, 6: 0.8, 10: 0.6, 5: 0.8, 8: 1, 2: 0.8, 3: 0.7, 4: 0.6, 7: 0.7 }; // squash chunky slices for a tidy stack
const out = document.getElementById('out'), results = [];
// shared world width for layers: the bun's diameter → 180 px, so every slice keeps its true size
const bunBox = new THREE.Box3().setFromObject(await R('food_ingredient_bun_bottom'));
let REF_W = Math.max(bunBox.max.x - bunBox.min.x, bunBox.max.z - bunBox.min.z);
const norm = (o) => { // custom meshes are ~0.9 wide; KayKit ones use REF_W → bring custom ones to bun size
  const b = new THREE.Box3().setFromObject(o), w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
  o.scale.multiplyScalar((REF_W * 0.97) / w);
  return o;
};
for (const [k, src] of Object.entries(SRC)) {
  const custom = { egg, bread, bacon, hamslice }[src];
  const make = async () => (custom ? norm(custom()) : R(src));
  const icon = shot(await make(), 128, 128, 38, 30, 'icon');
  const lo = await make(); lo.scale.y *= FLAT[k] ?? 0.55; const layer = shot(lo, 200, 160, 16, 0, 'layer');
  results.push({ name: 'I' + k, c: icon.canvas }, { name: 'L' + k, c: layer.canvas });
  const d = document.createElement('div');
  d.append(icon.canvas, layer.canvas, Object.assign(document.createElement('span'), { textContent: `${k} ${src} · L h=${layer.thick.toFixed(0)}px` }));
  out.append(d);
  window.__thick = { ...(window.__thick || {}), [k]: Math.round(layer.thick) };
}
document.getElementById('save').onclick = async () => {
  for (const { name, c } of results) {
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    await fetch('/__save-sprite?name=' + name, { method: 'POST', body: blob });
  }
  document.getElementById('st').textContent = `salvo ${results.length} PNGs`;
};

// ---- app icon (Play Store 512 + launcher 192): burger hero on a warm radial background
{
  const burger = await R('food_burger');
  const shotC = shot(burger, 512, 512, 28, 25, 'icon').canvas;
  for (const size of [512, 192]) {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    const bg = g.createRadialGradient(size * 0.5, size * 0.38, size * 0.05, size * 0.5, size * 0.5, size * 0.75);
    bg.addColorStop(0, '#ffe3a3'); bg.addColorStop(0.55, '#ff9f5b'); bg.addColorStop(1, '#c9457a'); g.fillStyle = bg; g.fillRect(0, 0, size, size);
    // sun rays
    g.save(); g.translate(size / 2, size * 0.46); g.globalAlpha = 0.16; g.fillStyle = '#fff';
    for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-size * 0.07, -size); g.lineTo(size * 0.07, -size); g.fill(); }
    g.restore();
    g.shadowColor = 'rgba(59,31,43,.45)'; g.shadowBlur = size * 0.04; g.shadowOffsetY = size * 0.03;
    g.drawImage(shotC, size * 0.13, size * 0.1, size * 0.74, size * 0.74);
    results.push({ name: `app_icon_${size}`, c });
    if (size === 512) out.append(c);
  }
}
window.__ready = true;
