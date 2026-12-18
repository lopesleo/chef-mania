// The café in 2.5D (three.js, orthographic isometric camera). Same public API the UI used with the old Phaser scene:
// setEdit, spawnCustomer, placeNew, rotateSel, storeSel, drawRoom, show/hide. Rules live in ../cafeModel.js.
// World: 1 unit = 1 tile; tile (tx,ty) → x = tx+0.5, z = ty+0.5. Back walls at x = 0 (left) and z = 0 (right).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { bus } from '../bus.js';
import { sfx } from '../sfx.js';
import { save, S } from '../state.js';
import { FURN, FLOORS, WALLS, CAFE_RECIPES } from '../cafeCatalog.js';
import { size, cafe, beauty, popularity, servingsLeft, spawnEvery, stoveState, stoveReadyAt, seats, itemAt, inRoom, autoRotate, offlineIncome, CHAIR_DIRS, OBJ_DIRS } from '../cafeModel.js';
import { buildFurniture, buildRegister, buildDish, buildCrown, mat, toon, outline, KK_PATHS } from './models.js';
import * as A from './assets.js';

const WALL_H = 2.5, WT = 0.22, SLAB = 0.32;
const DOOR = { tx: 0, ty: 5 };
const ROAD_RX = 0;
const CH_SCALE = 1.2, SIT_Y = 0.27, SIT_FWD = -0.06, TABLE_H = 0.57;
const TOWN_PATHS = ['road_straight', 'road_straight_crossing', 'road_junction', 'building_A', 'building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H', 'streetlight', 'bench', 'firehydrant', 'trash_A', 'bush', 'car_sedan', 'car_taxi', 'car_hatchback'].map((n) => `city/${n}.gltf`);
const ROOM_PATHS = ['rest/pot_A.gltf', 'rest/pot_A_stew.gltf'];
const SPEED = 2.3; // tiles / s
const tileC = (tx, ty) => new THREE.Vector3(tx + 0.5, 0, ty + 0.5);
const angleOf = ([dx, dz]) => Math.atan2(dx, dz);
const itemDir = (it) => (FURN[it.id].type === 'chair' ? CHAIR_DIRS : OBJ_DIRS)[(it.rot || 0) % 4];
const hex = (s) => parseInt(s.slice(1), 16);
const E = {
  outBack: (t) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
  outQuad: (t) => 1 - (1 - t) * (1 - t), inCubic: (t) => t * t * t, lin: (t) => t, sine: (t) => 0.5 - Math.cos(t * Math.PI) / 2,
};

// ------------------------------------------------------------------ canvas textures
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const noise = (g, w, h, a = 0.05, n = 1400) => { for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const shadeHex = (h, k) => { const c = new THREE.Color(hex(h)); c.multiplyScalar(k); return '#' + c.getHexString(); };

function floorTexture(F, N) {
  const T = 128;
  return canvasTex(T * N, T * N, (g) => {
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      const px = x * T, py = y * T;
      if (F.wood) {
        for (let k = 0; k < 4; k++) {
          g.fillStyle = shadeHex(k % 2 ? F.a : F.b, 0.94 + ((x * 7 + y * 3 + k * 5) % 5) * 0.03);
          g.fillRect(px, py + k * 32, T, 32);
          g.fillStyle = 'rgba(60,30,10,.35)'; g.fillRect(px, py + k * 32, T, 2);
          g.fillRect(px + (((y + k) * 53) % T), py + k * 32, 2, 32);
          g.strokeStyle = 'rgba(90,50,20,.12)';
          for (let l = 0; l < 3; l++) { g.beginPath(); g.moveTo(px, py + k * 32 + 8 + l * 8); g.bezierCurveTo(px + 40, py + k * 32 + 4 + l * 8, px + 80, py + k * 32 + 12 + l * 8, px + T, py + k * 32 + 8 + l * 8); g.stroke(); }
        }
      } else {
        g.fillStyle = (x + y) % 2 ? F.b : F.a; g.fillRect(px, py, T, T);
        const hl = g.createLinearGradient(px, py, px + T, py + T);
        hl.addColorStop(0, 'rgba(255,255,255,.22)'); hl.addColorStop(1, 'rgba(0,0,0,.08)');
        g.fillStyle = hl; g.fillRect(px + 4, py + 4, T - 8, T - 8);
        if (F === FLOORS.royal) { g.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.25)' : 'rgba(120,60,180,.35)'; g.beginPath(); g.moveTo(px + T / 2, py + 30); g.lineTo(px + T - 30, py + T / 2); g.lineTo(px + T / 2, py + T - 30); g.lineTo(px + 30, py + T / 2); g.fill(); }
        g.fillStyle = 'rgba(80,50,40,.28)'; g.fillRect(px, py, T, 3); g.fillRect(px, py, 3, T);
      }
    }
    noise(g, T * N, T * N, 0.04, 6000);
  });
}
function wallTexture(Wl) {
  return canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = Wl.base; g.fillRect(0, 0, w, h);
    if (Wl.brick) {
      for (let r = 0; r < 14; r++) for (let c = -1; c < 4; c++) {
        const bx = c * 80 + (r % 2) * 40, by = r * 24;
        g.fillStyle = shadeHex(Wl.base, 0.9 + ((r * 7 + c * 13) % 5) * 0.045); g.fillRect(bx + 2, by + 2, 76, 20);
        g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(bx + 2, by + 2, 76, 4);
      }
    } else if (Wl === WALLS.royal) {
      g.fillStyle = Wl.stripe;
      for (let y = -1; y < 6; y++) for (let x = 0; x < 3; x++) { const cx = x * 128 + (y % 2) * 64, cy = y * 64 + 32; g.beginPath(); g.ellipse(cx, cy, 22, 30, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,211,106,.35)'; g.beginPath(); g.ellipse(cx, cy, 8, 12, 0, 0, 7); g.fill(); g.fillStyle = Wl.stripe; }
    } else if (Wl.stripe !== Wl.base) {
      g.fillStyle = Wl.stripe; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 32, h);
      g.fillStyle = 'rgba(255,255,255,.35)'; for (let x = 0; x < w; x += 64) for (let y = 12; y < h; y += 26) { g.beginPath(); g.arc(x + 48, y, 3, 0, 7); g.fill(); }
    } else {
      g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 9; i++) { const x = (i * 97) % w, y = (i * 61) % h; g.beginPath(); g.ellipse(x, y, 26, 9, 0, 0, 7); g.ellipse(x + 16, y - 6, 16, 9, 0, 0, 7); g.fill(); }
    }
    noise(g, w, h, 0.035, 1500);
  }, [1, 1]);
}
const blobTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(0.6, 'rgba(0,0,0,.25)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const puffTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const paverTex = canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#e9dcc6'; g.fillRect(0, 0, w, w);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = shadeHex('#e9dcc6', 0.93 + ((x * 5 + y * 3) % 4) * 0.03); g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  noise(g, w, w, 0.04, 1200);
}, [40, 40]);
const asphaltTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#6b6f7c'; g.fillRect(0, 0, w, w); noise(g, w, w, 0.06, 3000); }, [1, 1]);
const grassTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#8fd16a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() < 0.5 ? '#7cc45a' : '#a3dc7c'; g.fillRect(Math.random() * w, Math.random() * w, 3, 7); } }, [1, 1]);
const chalkTex = canvasTex(256, 192, (g, w, h) => {
  g.fillStyle = '#2f4a3e'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.05, 900);
  g.fillStyle = '#fdf6e3'; g.font = 'bold 34px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('MENU', w / 2, 42);
  g.font = 'bold 20px Arial'; ['Hambúrguer', 'Pizza', 'Bolo', 'Peru'].forEach((s, i) => { g.textAlign = 'left'; g.fillText('• ' + s, 26, 78 + i * 28); g.textAlign = 'right'; g.fillStyle = '#ffd34d'; g.fillText('$' + CAFE_RECIPES[i].coins, w - 22, 78 + i * 28); g.fillStyle = '#fdf6e3'; });
});
const skyTex = canvasTex(4, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, '#7cc8ff'); r.addColorStop(0.55, '#bfe6ff'); r.addColorStop(1, '#ffe9c9'); g.fillStyle = r; g.fillRect(0, 0, 4, 256); });

// ------------------------------------------------------------------ small mesh helpers
const BOXG = new THREE.BoxGeometry(1, 1, 1);
function blk(mt, x0, x1, y0, y1, z0, z1, cast = true) {
  const m = new THREE.Mesh(BOXG, mt);
  m.scale.set(x1 - x0, y1 - y0, z1 - z0); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = cast; m.receiveShadow = true; return m;
}
function plane(mt, w, d, x, y, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mt); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; return m; }
function blob(size, op = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: op }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.raycast = () => {}; m.renderOrder = 1; return m;
}
function tree(x, z, s = 1, col = 0x5cb85c) {
  const g = new THREE.Group();
  g.add(blk(mat(0x8a5a2e), -0.08, 0.08, 0, 0.9, -0.08, 0.08));
  const lm = toon({ color: col, flatShading: true, roughness: 0.8 });
  const lm2 = toon({ color: new THREE.Color(col).multiplyScalar(1.18), flatShading: true, roughness: 0.8 });
  for (const [px, py, pz, r, m] of [[0, 1.2, 0, 0.62, lm], [0.3, 1.0, 0.2, 0.42, lm2], [-0.28, 1.05, 0.15, 0.4, lm2], [0.05, 1.62, -0.05, 0.42, lm2]]) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m); b.position.set(px, py, pz); b.castShadow = true; g.add(b);
  }
  g.add(blob(1.8, 0.4));
  g.position.set(x, -0.3, z); g.scale.setScalar(s); return g;
}

export class Cafe3D {
  constructor(host) {
    this.host = host;
    this.views = new Map(); // item → { g, blob }
    this.customers = []; this.tweens = []; this.fx = []; this.pending = [];
    this.edit = false; this.sel = null; this.drag = null; this.visible = false;
    this.spawnT = 2; this.secT = 0;
    cafe().items.forEach(autoRotate);
    offlineIncome();

    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true }));
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    r.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(r.domElement);
    this.ov = document.createElement('div'); this.ov.className = 'c3ov'; host.appendChild(this.ov);

    const s = (this.scene = new THREE.Scene());
    s.background = skyTex;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    s.add(new THREE.HemisphereLight(0xfff6e8, 0xc9a27a, 1.6));
    const sun = new THREE.DirectionalLight(0xffe7c4, 2.4);
    sun.position.set(4 + 6, 14, 4 + 9); sun.target.position.set(4, 0, 4);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 });
    s.add(sun, sun.target);
    const warm = new THREE.PointLight(0xffc98a, 6, 9, 1.6); warm.position.set(3, 2.6, 3); s.add(warm);

    this.world = new THREE.Group(); s.add(this.world);
    this.itemsRoot = new THREE.Group(); s.add(this.itemsRoot);
    this.fxRoot = new THREE.Group(); s.add(this.fxRoot);
    this.ready = A.load([...KK_PATHS, ...TOWN_PATHS, ...ROOM_PATHS, ...A.CHARS.map((c) => `chars/character-${c}.glb`)]).then(() => {
      this.buildTown();
      this.drawRoom();
      this.buildEditAids();
      this.syncItems();
      this.loaded = true;
    });

    this.ray = new THREE.Raycaster(); this.ndc = new THREE.Vector2();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const el = r.domElement;
    el.addEventListener('pointerdown', (e) => this.onDown(e));
    el.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    this.buildPost();
    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
    this.last = performance.now();
    const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (this.visible) this.frame(dt); };
    requestAnimationFrame(loop);
    if (import.meta.env.DEV || import.meta.env.VITE_DEBUG) window.__cafe = this;
  }

  // ------------------------------------------------------------------ view
  show() { this.visible = true; this.host.style.display = ''; this.resize(); this.refreshOverlays(true); }
  hide() { this.visible = false; this.host.style.display = 'none'; this.clearCustomers(); }
  resize() {
    const w = this.host.clientWidth || 360, h = this.host.clientHeight || 640;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    const L = size(), viewW = 10.5 * (0.35 + 0.65 * L / 8), viewH = viewW * (h / w);
    Object.assign(this.cam, { left: -viewW / 2, right: viewW / 2, top: viewH / 2, bottom: -viewH / 2 });
    const target = new THREE.Vector3(L * 0.57, 0.5, L * 0.57);
    const az = Math.PI / 4, el = THREE.MathUtils.degToRad(34);
    this.cam.position.copy(target).add(new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(60));
    this.cam.lookAt(target);
    this.cam.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ "film finish": AO (contact shadows in every corner), soft glow on lights,
  // warm colour grade + vignette. MSAA on the composer target keeps edges clean. Low-end phones get a lighter chain.
  buildPost() {
    const r = this.renderer;
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || /Android [4-8]/.test(navigator.userAgent);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    const c = (this.composer = new EffectComposer(r, rt));
    c.addPass(new RenderPass(this.scene, this.cam));
    if (!lowEnd) {
      const ao = new GTAOPass(this.scene, this.cam, 4, 4);
      ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      ao.blendIntensity = 0.85;
      c.addPass(ao);
    }
    c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.22, 0.35, 2.2));
    c.addPass(new OutputPass());
    c.addPass(new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
        void main(){
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          c = mix(vec3(l), c, 1.18);                       // a bit more saturated (cartoon pop)
          c *= vec3(1.03, 1.0, 0.95);                       // warm afternoon
          c = mix(c, c * c * (3.0 - 2.0 * c), 0.25);        // gentle S-curve contrast
          vec2 d = vUv - 0.5; c *= 1.0 - dot(d, d) * 0.55;  // soft vignette
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
  }
  /** Screen position (px in the café host) of a placed item, h units above the floor — used by the tutorial hand. */
  itemScreen(it, h = 1) { const v = this.views?.get(it); if (!v) return null; return this.toScreen(new THREE.Vector3(v.g.position.x, h, v.g.position.z)); }
  toScreen(v) { const p = v.clone().project(this.cam); return { x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.h }; }

  // ------------------------------------------------------------------ town around the café (so it isn't "in the middle of nowhere")
  buildTown() {
    const w = this.world, Y = -SLAB, S = 2, d = size() - 8; // d: how much the hall grew // KayKit city tiles are 2u → 4 world tiles
    const put = (name, x, z, ry = 0, sc = S, y = Y) => { const m = A.get(`city/${name}.gltf`); m.scale.setScalar(sc); m.position.set(x > 7.5 ? x + d : x, y, z > 7.5 ? z + d : z); m.rotation.y = ry; w.add(m); return m; };
    w.add(plane(toon({ map: paverTex }), 90, 90, 4, Y - 0.01, 4));
    // two streets meeting at the corner in front of the café (+ zebra crossings)
    const raw = (name, x, z, ry = 0) => { const m = A.get(`city/${name}.gltf`); m.scale.setScalar(S); m.position.set(x, Y, z); m.rotation.y = ry; w.add(m); };
    const R = 12 + d; // street lines sit 4 tiles in front of the hall's open sides
    for (let k = -8; k <= 6; k++) if (k) { raw(k === -1 ? 'road_straight_crossing' : 'road_straight', R + 4 * k, R, ROAD_RX); raw(k === -1 ? 'road_straight_crossing' : 'road_straight', R, R + 4 * k, ROAD_RX + Math.PI / 2); }
    raw('road_junction', R, R);
    // neighbourhood: buildings behind the café and across the streets
    const B = ['building_A', 'building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H'];
    [[-3, 0.6, 1], [-3, 4.6, 2], [-3, 8.6, 4], [0.6, -3, 3], [4.6, -3, 6], [8.6, -3, 5], [-3, -3, 7]].forEach(([x, z, i]) => put(B[i], x, z, x < 0 && z >= 0 ? Math.PI / 2 : 0));
    [[-1.4, 17, 0], [2.6, 17, 3], [6.6, 17, 5], [17, -1.4, 6], [17, 2.6, 1], [17, 6.6, 2], [17, 17, 4]].forEach(([x, z, i]) => put(B[i], x, z, x > 16 && z < 16 ? -Math.PI / 2 : Math.PI));
    // sidewalk life
    put('streetlight', 9.7, 1.2, -Math.PI / 2); put('streetlight', 1.2, 9.7, Math.PI); put('streetlight', 9.7, 6.8, -Math.PI / 2);
    put('bench', 5.2, 9.75, Math.PI, 2.4); put('bench', 9.75, 4.2, -Math.PI / 2, 2.4);
    put('firehydrant', 9.7, 9.0, 0); put('trash_A', 7.6, 9.7, 0);
    for (let i = 0; i < 3; i++) { put('bush', 8.9, 1.0 + i * 2.6 + (i ? d : 0), 0, 3.2); put('bush', 1.0 + i * 2.6 + (i ? d : 0), 8.9, 0, 3.2); }
    w.add(tree(9.3 + d, 3.0, 1.05), tree(3.2, 9.3 + d, 1.0, 0x66c060), tree(9.3 + d, 8.6 + d, 0.9, 0x4fae5a));
    w.add(this.sign(8.6 + d, 8.6 + d));
    // cars driving by
    this.cars = ['car_sedan', 'car_taxi', 'car_hatchback'].map((n, i) => { const c = put(n, -30 - i * 25, 12.9 - (i % 2) * 1.8, 0, S, Y + 0.2 + 0.13); c.position.z += d; c.userData.v = (i % 2 ? -1 : 1) * (4 + i); c.rotation.y = c.userData.v > 0 ? Math.PI / 2 : -Math.PI / 2; return c; });
  }
  house(cx, cz, sx, sz, h, wc, rc) {
    const g = new THREE.Group();
    g.add(blk(mat(wc), -sx / 2, sx / 2, 0, h, -sz / 2, sz / 2));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(sx, sz) * 0.78, 1.3, 4), toon({ color: rc, flatShading: true, roughness: 0.7 }));
    roof.rotation.y = Math.PI / 4; roof.scale.set(sx / Math.max(sx, sz), 1, sz / Math.max(sx, sz)); roof.position.y = h + 0.65; roof.castShadow = true; g.add(roof);
    const win = mat(0xbfe9ff, { e: 0x6ab0ff, ei: 0.25, r: 0.2 }), fr = mat(0xffffff);
    for (let i = 0; i < Math.floor(sx / 1.1); i++) for (let j = 0; j < Math.floor((h - 0.6) / 1.2); j++) {
      const x = -sx / 2 + 0.75 + i * 1.1, y = 0.8 + j * 1.2;
      g.add(blk(fr, x - 0.3, x + 0.3, y - 0.05, y + 0.65, sz / 2, sz / 2 + 0.04), blk(win, x - 0.24, x + 0.24, y, y + 0.6, sz / 2 + 0.02, sz / 2 + 0.06));
    }
    for (let i = 0; i < Math.floor(sz / 1.1); i++) for (let j = 0; j < Math.floor((h - 0.6) / 1.2); j++) {
      const z = -sz / 2 + 0.75 + i * 1.1, y = 0.8 + j * 1.2;
      g.add(blk(fr, sx / 2, sx / 2 + 0.04, y - 0.05, y + 0.65, z - 0.3, z + 0.3), blk(win, sx / 2 + 0.02, sx / 2 + 0.06, y, y + 0.6, z - 0.24, z + 0.24));
    }
    g.position.set(cx, -SLAB, cz); return g;
  }
  flowerBed(x, z) {
    const g = new THREE.Group();
    g.add(blk(mat(0xb5703a), -0.45, 0.45, 0, 0.3, -0.45, 0.45), blk(mat(0x5a3a22), -0.4, 0.4, 0.3, 0.32, -0.4, 0.4, false));
    const cols = [0xff6f91, 0xffd54a, 0xffffff, 0xb98aff];
    for (let i = 0; i < 9; i++) {
      const fx = -0.28 + (i % 3) * 0.28, fz = -0.28 + Math.floor(i / 3) * 0.28;
      g.add(blk(mat(0x4f9f45), fx - 0.015, fx + 0.015, 0.3, 0.46, fz - 0.015, fz + 0.015, false));
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), mat(cols[i % 4])); f.position.set(fx, 0.5, fz); f.castShadow = true; g.add(f);
    }
    g.add(blob(1.3, 0.3)); g.position.set(x, -SLAB, z); return g;
  }
  lampPost(x, z) {
    const g = new THREE.Group(), m = mat(0x3b3f52, { m: 0.5, r: 0.4 });
    g.add(blk(m, -0.1, 0.1, 0, 0.12, -0.1, 0.1), blk(m, -0.035, 0.035, 0, 2.2, -0.035, 0.035));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mat(0xfff3c0, { e: 0xffd27a, ei: 1.2 })); b.position.y = 2.3; g.add(b);
    g.add(blk(m, -0.18, 0.18, 2.42, 2.47, -0.18, 0.18)); g.add(blob(0.8, 0.35)); g.position.set(x, -SLAB, z); return g;
  }
  bench(x, z, ry) {
    const g = new THREE.Group(), wd = mat(0xb5703a), ir = mat(0x3b3f52, { m: 0.5 });
    for (const sx of [-0.5, 0.5]) g.add(blk(ir, sx - 0.04, sx + 0.04, 0, 0.42, -0.2, 0.2));
    for (let i = 0; i < 3; i++) g.add(blk(wd, -0.65, 0.65, 0.38, 0.43, -0.2 + i * 0.14, -0.1 + i * 0.14));
    for (let i = 0; i < 2; i++) g.add(blk(wd, -0.65, 0.65, 0.55 + i * 0.16, 0.65 + i * 0.16, -0.23, -0.19));
    g.add(blob(1.6, 0.3)); g.position.set(x, -SLAB, z); g.rotation.y = ry; return g;
  }
  sign(x, z) { // sidewalk A-frame board with the café's name
    const g = new THREE.Group();
    const t = canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#2f4a3e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd34d'; c.font = 'bold 54px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('CHEF', w / 2, 110); c.fillText('MANIA', w / 2, 175); c.fillStyle = '#fdf6e3'; c.font = 'bold 30px Arial'; c.fillText('ABERTO', w / 2, 250); });
    const face = toon({ map: t, roughness: 0.9 }), wd = mat(0x8a4e26);
    const board = new THREE.Group();
    board.add(blk(wd, -0.36, 0.36, 0, 0.95, -0.03, 0.03), blk(face, -0.3, 0.3, 0.08, 0.88, 0.03, 0.035, false));
    board.rotation.x = -0.18; g.add(board);
    const back = blk(wd, -0.36, 0.36, 0, 0.95, -0.03, 0.03); back.rotation.x = 0.18; back.position.z = -0.32; g.add(back);
    g.add(blob(1, 0.3)); g.position.set(x, -SLAB, z); g.rotation.y = Math.PI / 4; return g;
  }
  makeCar() {
    const g = new THREE.Group(), body = mat(0xff6f91, { r: 0.35, m: 0.1 }), glass = mat(0xbfe9ff, { r: 0.1, e: 0x3a6a9a, ei: 0.2 }), tire = mat(0x2a2a36);
    g.add(blk(body, -0.75, 0.75, 0.15, 0.55, -0.4, 0.4), blk(body, -0.35, 0.45, 0.55, 0.88, -0.36, 0.36), blk(glass, -0.32, 0.42, 0.58, 0.84, -0.37, 0.37, false), blk(glass, 0.43, 0.47, 0.58, 0.84, -0.32, 0.32, false));
    for (const [x, z] of [[-0.45, -0.38], [0.45, -0.38], [-0.45, 0.38], [0.45, 0.38]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), tire); w.rotation.x = Math.PI / 2; w.position.set(x, 0.16, z); g.add(w); }
    g.add(blk(mat(0xfff3c0, { e: 0xffe08a, ei: 1 }), 0.74, 0.78, 0.32, 0.42, -0.3, -0.18, false), blk(mat(0xfff3c0, { e: 0xffe08a, ei: 1 }), 0.74, 0.78, 0.32, 0.42, 0.18, 0.3, false));
    g.add(blob(2, 0.35)); g.scale.setScalar(0.9); return g;
  }

  // ------------------------------------------------------------------ room (floor, walls, door, windows) — rebuilt when floor/wall skin changes
  drawRoom() {
    if (this.room) { this.scene.remove(this.room); }
    const c = cafe(), F = FLOORS[c.floor] || FLOORS.cream, Wl = WALLS[c.wall] || WALLS.peach;
    const g = (this.room = new THREE.Group()), N = size();
    this.scene.add(g);
    const fm = toon({ map: floorTexture(F, N), roughness: 0.55 });
    const slab = mat(0x9a5a32, { r: 0.8 }), slabTop = mat(0x7a4426);
    const floor = new THREE.Mesh(BOXG, [slab, slab, fm, slab, slab, slab]);
    floor.scale.set(N, SLAB, N); floor.position.set(N / 2, -SLAB / 2, N / 2); floor.receiveShadow = true; g.add(floor);
    g.add(blk(slabTop, 0, N + 0.04, -0.06, 0, N, N + 0.04, false), blk(slabTop, N, N + 0.04, -0.06, 0, 0, N + 0.04, false)); // floor edge trim
    // walls
    const tex = wallTexture(Wl), trim = mat(hex(Wl.trim), { r: 0.5 }), trimL = mat(new THREE.Color(hex(Wl.trim)).lerp(new THREE.Color(0xffffff), 0.55).getHex(), { r: 0.5 });
    const paper = (len) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(len, 1); return toon({ map: t, roughness: 0.85 }); };
    const wallX = (z0, z1, y0 = 0, y1 = WALL_H) => { const m = new THREE.Mesh(BOXG, [paper(z1 - z0), trim, trim, trim, trim, trim]); m.scale.set(WT, y1 - y0, z1 - z0); m.position.set(-WT / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; m.material[0].map.repeat.set(z1 - z0, (y1 - y0) / WALL_H); m.material[0].map.offset.set(0, y0 / WALL_H); return m; };
    const wallZ = (x0, x1) => { const m = new THREE.Mesh(BOXG, [trim, trim, trim, trim, paper(x1 - x0), trim]); m.scale.set(x1 - x0, WALL_H, WT); m.position.set((x0 + x1) / 2, WALL_H / 2, -WT / 2); m.castShadow = m.receiveShadow = true; return m; };
    const d0 = DOOR.ty + 0.08, d1 = DOOR.ty + 0.92, DH = 1.9;
    g.add(wallX(-WT, d0), wallX(d1, N), wallX(d0, d1, DH, WALL_H), wallZ(0, N));
    // wainscot + chair rail + baseboard + top cap (the "dollhouse cut")
    const wain = mat(new THREE.Color(hex(Wl.trim)).lerp(new THREE.Color(0xffffff), 0.7).getHex(), { r: 0.6 });
    for (const [a, b] of [[0, d0], [d1, N]]) g.add(blk(wain, 0, 0.05, 0, 0.85, a, b), blk(trimL, 0, 0.08, 0.85, 0.92, a, b, false), blk(trim, 0, 0.07, 0, 0.12, a, b, false));
    g.add(blk(wain, 0, N, 0, 0.85, 0, 0.05), blk(trimL, 0, N, 0.85, 0.92, 0, 0.08, false), blk(trim, 0, N, 0, 0.12, 0, 0.07, false));
    g.add(blk(trimL, -WT - 0.04, 0.03, WALL_H, WALL_H + 0.08, -WT - 0.04, N + 0.03, false), blk(trimL, -WT - 0.04, N + 0.03, WALL_H, WALL_H + 0.08, -WT - 0.04, 0.03, false));
    // door: frame + hinged panel (opens when a customer passes)
    const fr = mat(0xfdfbf6, { r: 0.5 }), dm = mat(0x9a5a32, { r: 0.6 });
    g.add(blk(fr, -WT - 0.02, 0.06, 0, DH + 0.1, d0 - 0.1, d0, false), blk(fr, -WT - 0.02, 0.06, 0, DH + 0.1, d1, d1 + 0.1, false), blk(fr, -WT - 0.02, 0.06, DH, DH + 0.1, d0 - 0.1, d1 + 0.1, false));
    g.add(plane(mat(0xd9cdb8), 0.9, 0.84, -0.45, -SLAB + 0.014, DOOR.ty + 0.5)); // doormat outside
    g.add(plane(mat(0xc0504a, { r: 0.9 }), 0.55, 0.7, 0.32, 0.004, DOOR.ty + 0.5)); // rug inside
    const hinge = (this.doorHinge = new THREE.Group()); hinge.position.set(-0.06, 0, d0);
    const panel = blk(dm, -0.04, 0.04, 0, DH - 0.02, 0, d1 - d0); hinge.add(panel);
    hinge.add(blk(mat(0xbfe9ff, { e: 0x6ab0ff, ei: 0.3 }), -0.05, 0.05, 1.05, 1.65, 0.18, d1 - d0 - 0.18, false));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mat(0xffc93c, { m: 0.7, r: 0.3 })); knob.position.set(0.07, 0.95, d1 - d0 - 0.1); hinge.add(knob);
    g.add(hinge); this.doorOpen = 0;
    // windows (glass glows a little; frame + mullions + sill + curtains)
    const glass = mat(0xcdeeff, { e: 0x8fd0ff, ei: 0.55, r: 0.1 });
    const winZ = (cx, w) => { g.add(blk(fr, cx - w / 2 - 0.08, cx + w / 2 + 0.08, 1.12, 2.12, 0, 0.06), blk(glass, cx - w / 2, cx + w / 2, 1.2, 2.04, 0, 0.07, false), blk(fr, cx - 0.025, cx + 0.025, 1.2, 2.04, 0, 0.09, false), blk(fr, cx - w / 2, cx + w / 2, 1.6, 1.65, 0, 0.09, false), blk(fr, cx - w / 2 - 0.14, cx + w / 2 + 0.14, 1.08, 1.14, 0, 0.16)); };
    const winX = (cz, w) => { g.add(blk(fr, 0, 0.06, 1.12, 2.12, cz - w / 2 - 0.08, cz + w / 2 + 0.08), blk(glass, 0, 0.07, 1.2, 2.04, cz - w / 2, cz + w / 2, false), blk(fr, 0, 0.09, 1.2, 2.04, cz - 0.025, cz + 0.025, false), blk(fr, 0, 0.09, 1.6, 1.65, cz - w / 2, cz + w / 2, false), blk(fr, 0, 0.16, 1.08, 1.14, cz - w / 2 - 0.14, cz + w / 2 + 0.14)); };
    winZ(5.0, 1.3); winZ(7.1, 0.9); winX(2.6, 1.3);
    const curtain = mat(0xff8aa8, { r: 0.9 });
    for (const x of [4.25, 5.75]) g.add(blk(curtain, x - 0.13, x + 0.13, 1.05, 2.2, 0.06, 0.13));
    for (const z of [1.85, 3.35]) g.add(blk(curtain, 0.06, 0.13, 1.05, 2.2, z - 0.13, z + 0.13));
    g.add(blk(mat(0x8a4e26), 4.05, 5.95, 2.18, 2.22, 0.04, 0.14, false), blk(mat(0x8a4e26), 0.04, 0.14, 2.18, 2.22, 1.65, 3.55, false));
    // menu chalkboard + a shelf with jars over the kitchen + a framed picture
    g.add(blk(mat(0x8a4e26), 0, 0.05, 1.08, 2.08, 6.38, 7.62), blk(toon({ map: chalkTex, roughness: 0.95 }), 0.04, 0.06, 1.14, 2.02, 6.44, 7.56, false));
    g.add(blk(mat(0xfdfbf6), 0.7, 3.3, 1.72, 1.77, 0, 0.26));
    [[0.95, 0xffd34d], [1.35, 0xff6f91], [1.8, 0x7ad36a], [2.3, 0x4fa3ff], [2.75, 0xffb36b], [3.1, 0xffffff]].forEach(([x, cl], i) => {
      const j = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2 + (i % 2) * 0.06, 14), mat(cl, { r: 0.35 })); j.position.set(x, 1.88 + (i % 2) * 0.03, 0.13); j.castShadow = true; g.add(j);
    });
    g.add(blk(mat(0xffc93c, { m: 0.4, r: 0.4 }), 0, 0.05, 1.2, 1.95, 0.6, 1.4), blk(mat(0x7cc8ff), 0.04, 0.06, 1.28, 1.87, 0.68, 1.32, false), blk(mat(0x5cb85c), 0.05, 0.07, 1.28, 1.5, 0.68, 1.32, false));
    // wall sconces (warm glow)
    for (const [x, z] of [[0.04, 4.5], [3.7, 0.04], [6.3, 0.04]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), mat(0xfff3c0, { e: 0xffc06a, ei: 1.4 })); b.position.set(x + (x < 0.1 ? 0.1 : 0), 2.05, z + (z < 0.1 ? 0.1 : 0)); g.add(b);
    }
    outline(g);
    bus.emit('cafeChanged');
  }

  buildEditAids() {
    if (this.grid) { this.scene.remove(this.grid, this.selTile); }
    const pts = [], N = size();
    for (let i = 0; i <= N; i++) pts.push(i, 0.012, 0, i, 0.012, N, 0, 0.012, i, N, 0.012, i);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.grid = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
    this.grid.visible = false; this.scene.add(this.grid);
    this.selTile = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), new THREE.MeshBasicMaterial({ color: 0x4cd964, transparent: true, opacity: 0.45, depthWrite: false }));
    this.selTile.rotation.x = -Math.PI / 2; this.selTile.position.y = 0.014; this.selTile.visible = false; this.selTile.raycast = () => {}; this.scene.add(this.selTile);
  }

  // ------------------------------------------------------------------ furniture
  syncItems() {
    const items = cafe().items;
    for (const [it, v] of this.views) if (!items.includes(it) || v.id !== it.id) { this.itemsRoot.remove(v.g); this.views.delete(it); }
    let regDone = false;
    for (const it of items) {
      let v = this.views.get(it);
      if (!v) {
        const g = new THREE.Group(), model = buildFurniture(FURN[it.id], it.id);
        g.add(model);
        const big = { table: 1.3, counter: 1.4, stove: 1.4, fridge: 1.3 }[FURN[it.id].type] || 1;
        g.add(blob(big, 0.45));
        g.traverse((o) => (o.userData.item = it));
        v = { g, model, id: it.id, extras: new THREE.Group(), topY: new THREE.Box3().setFromObject(model).max.y };
        g.add(v.extras);
        this.itemsRoot.add(g); this.views.set(it, v);
      }
      const p = tileC(it.tx, it.ty);
      v.g.position.set(p.x, v.g.position.y, p.z);
      v.model.rotation.y = angleOf(itemDir(it));
      // register on the first counter
      const isCounter = FURN[it.id].type === 'counter';
      if (isCounter && !regDone) { regDone = true; if (!v.reg) { v.reg = buildRegister(); v.reg.position.set(0, 0.89, 0.05); v.reg.rotation.y = v.model.rotation.y; v.g.add(v.reg); } else v.reg.rotation.y = v.model.rotation.y; }
      else if (v.reg) { v.g.remove(v.reg); v.reg = null; }
    }
    this.syncCounterFood();
  }
  /** Dishes on display on the counters (the "servings" stock you cooked). */
  syncCounterFood() {
    const c = cafe(), counters = c.items.filter((it) => FURN[it.id].type === 'counter');
    const sv = c.servings.find((s) => s.n > 0);
    const want = sv ? Math.min(3, Math.ceil(servingsLeft() / 8)) : 0;
    const key = (sv ? sv.r : -1) + ':' + want;
    counters.forEach((it, i) => {
      const v = this.views.get(it); if (!v) return;
      const k = i === 0 ? key + 'r' : key;
      if (v.foodKey === k) return; v.foodKey = k;
      v.extras.clear();
      const slots = i === 0 ? [[-0.24, 0.15]] : [[-0.22, 0.12], [0.22, 0.12], [0, -0.16]];
      for (let n = 0; n < Math.min(want, slots.length); n++) { const d = buildDish(sv.r); d.position.set(slots[n][0], 0.89, slots[n][1]); v.extras.add(d); }
    });
  }

  // ------------------------------------------------------------------ overlays (DOM bubbles over the 3D world)
  bubble(key, html, cls, onTap) {
    const b = document.createElement('div'); b.className = 'c3b ' + (cls || ''); b.dataset.key = key; b.innerHTML = html;
    if (onTap) b.addEventListener('pointerdown', (e) => { e.stopPropagation(); onTap(); });
    this.ov.appendChild(b); return b;
  }
  refreshOverlays(force) {
    const c = cafe();
    let counterShown = false;
    for (const [it, v] of this.views) {
      const f = FURN[it.id];
      let want = null;
      if (!this.edit && f.type === 'stove') {
        const st = stoveState(it);
        if (st === 'empty') want = { k: 'empty' };
        else if (st === 'cooking') want = { k: 'timer', t: fmt(stoveReadyAt(it) - Date.now()), img: CAFE_RECIPES[it.cook.r].img };
        else if (st === 'ready') want = { k: 'ready', img: CAFE_RECIPES[it.cook.r].img };
        else want = { k: 'spoiled' };
        this.cookFx(v, st);
      } else if (!this.edit && f.type === 'counter' && !counterShown) {
        counterShown = true;
        want = { k: 'serv', n: servingsLeft(), cash: Math.floor(c.cash || 0) };
      }
      const key = want ? JSON.stringify(want) : '';
      if (!force && v.ovKey === key) continue;
      v.ovKey = key;
      if (want?.k === 'timer' && v.ov?.dataset.kind === 'timer') { v.ov.querySelector('b').textContent = want.t; continue; } // no rebuild every second
      v.ov?.remove(); v.ov = null;
      if (!want) continue;
      const tap = f.type === 'stove' ? () => bus.emit('stoveTap', it) : () => bus.emit('counterTap', it);
      if (want.k === 'empty') v.ov = this.bubble('s', `<div class="c3bub pulse"><img src="sprites/serving.svg"><i class="c3plus">+</i></div>`, '', tap);
      if (want.k === 'timer') v.ov = this.bubble('s', `<div class="c3timer"><img src="sprites/${want.img}.svg"><b>${want.t}</b></div>`, '', tap);
      if (want.k === 'ready') v.ov = this.bubble('s', `<div class="c3bub gold bob"><img src="sprites/${want.img}.svg"><i class="c3ok"></i></div>`, '', tap);
      if (want.k === 'spoiled') v.ov = this.bubble('s', `<div class="c3bub bad"><img src="sprites/spoiled.svg"><i class="c3no"></i></div>`, '', tap);
      if (want.k === 'serv') v.ov = this.bubble('c', `${want.cash > 0 ? `<div class="c3cash bob"><img src="sprites/coin.svg"><b>${want.cash.toLocaleString('pt-BR')}</b></div>` : ''}<div class="c3serv"><img src="sprites/serving.svg"><b>×${want.n}</b></div>`, '', tap);
      if (v.ov) v.ov.dataset.kind = want.k;
    }
  }
  /** Pot + steam on a cooking stove; sparkles when ready; green smoke when spoiled. */
  cookFx(v, st) {
    if (v.cookSt === st) return; v.cookSt = st;
    v.extras.clear();
    if (st === 'empty') return;
    const pot = new THREE.Group(), body = A.get(st === 'spoiled' ? 'rest/pot_A.gltf' : 'rest/pot_A_stew.gltf');
    body.scale.setScalar(0.42); pot.add(body);
    const lid = new THREE.Group(); // (steam vents from the pot; kept as an anchor for the bubbling bob)
    pot.add(lid);
    pot.position.set(0, v.topY ?? 0.53, 0);
    v.extras.add(pot); v.pot = pot; v.lid = lid;
  }
  puff(pos, color = 0xffffff, size = 0.35, rise = 0.9, dur = 1.4) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color, transparent: true, depthWrite: false, opacity: 0.8 }));
    sp.position.copy(pos); sp.scale.setScalar(size * 0.4); this.fxRoot.add(sp);
    const y0 = pos.y, dx = (Math.random() - 0.5) * 0.3;
    this.tween({ dur, update: (t) => { sp.position.y = y0 + rise * t; sp.position.x = pos.x + dx * t; sp.scale.setScalar(size * (0.4 + t)); sp.material.opacity = 0.75 * (1 - t); }, done: () => { this.fxRoot.remove(sp); sp.material.dispose(); } });
  }

  placeOverlays() {
    for (const [it, v] of this.views) {
      if (!v.ov) continue;
      const h = FURN[it.id].type === 'stove' ? 1.55 : 1.45;
      const p = this.toScreen(new THREE.Vector3(v.g.position.x, h, v.g.position.z));
      v.ov.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`;
    }
    for (const f of this.fx) if (f.anchor) { const p = this.toScreen(f.anchor()); f.el.style.left = p.x + 'px'; f.el.style.top = p.y + 'px'; }
  }

  // ------------------------------------------------------------------ main loop
  tween(o) { o.t = -(o.delay || 0); o.ease ||= E.lin; this.tweens.push(o); return o; }
  frame(dt) {
    for (const tw of this.tweens.slice()) {
      tw.t += dt; if (tw.t < 0) continue;
      const p = Math.min(1, tw.t / tw.dur);
      tw.update?.(tw.ease(p));
      if (p >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.done?.(); }
    }
    const now = performance.now() / 1000;
    if (!this.edit) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnT = spawnEvery(); if (servingsLeft() > 0 || (S.ftue ?? (S.stage > 3 ? 4 : 0)) >= 4) this.spawnCustomer(); } // tutorial: no hungry customers (and no popularity loss) before the first dish
    }
    this.secT += dt;
    if (this.secT >= 1) { this.secT = 0; this.tick1s(); }
    // customers
    for (const cu of this.customers.slice()) this.stepCustomer(cu, dt);
    // door swings open when someone is near it
    const near = this.customers.some((cu) => cu.g.position.distanceTo(new THREE.Vector3(0, 0, DOOR.ty + 0.5)) < 1.15);
    this.doorOpen += ((near ? 1 : 0) - this.doorOpen) * Math.min(1, dt * 8);
    if (this.doorHinge) this.doorHinge.rotation.y = -this.doorOpen * 1.5;
    // steam from cooking pots
    for (const v of this.views.values()) {
      if (!v.pot) continue;
      if (v.cookSt === 'cooking') { v.pot.position.y = (v.topY ?? 0.53) + Math.abs(Math.sin(now * 9)) * 0.012; if (Math.random() < dt * 3) this.puff(v.pot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.2, 0))); }
      if (v.cookSt === 'ready' && Math.random() < dt * 2) this.puff(v.pot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.25, 0)), 0xffe27a, 0.22, 0.6, 0.9);
      if (v.cookSt === 'spoiled' && Math.random() < dt * 2.5) this.puff(v.pot.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.2, 0)), 0x8acb5a, 0.4, 0.7, 1.6);
    }
    // selected item bobs in edit mode
    if (this.sel && this.views.get(this.sel)) { const v = this.views.get(this.sel); v.g.position.y = this.drag?.moved ? 0.18 : 0.05 + Math.abs(Math.sin(now * 4)) * 0.06; this.selTile.material.opacity = 0.35 + Math.sin(now * 6) * 0.12; }
    // cars
    for (const c of this.cars || []) { c.position.x += c.userData.v * dt; if (c.position.x > 34) c.position.x = -34; if (c.position.x < -34) c.position.x = 34; }
    this.placeOverlays();
    if (this.composer) this.composer.render(dt); else this.renderer.render(this.scene, this.cam);
  }

  tick1s() {
    this.refreshOverlays();
    const c = cafe();
    const before = c.servings.length;
    c.servings = c.servings.filter((s) => s.spoilAt > Date.now());
    if (c.servings.length !== before) { save(); bus.emit('cafeChanged'); }
    for (const it of c.items) { const fn = FURN[it.id]?.fn; if (fn?.coinsPerHour) c.cash = (c.cash || 0) + fn.coinsPerHour / 3600; }
    c.lastTs = Date.now();
    this.syncCounterFood();
  }

  // ------------------------------------------------------------------ customers
  spawnCustomer(vip = false) {
    const door = new THREE.Vector3(0.5, 0, DOOR.ty + 0.5);
    if (this.customers.some((cu) => cu.state === 'walk' && cu.g.position.distanceTo(door) < 1.6)) return false; // doorway busy
    const taken = new Set(this.customers.map((cu) => cu.seat.chair));
    const free = seats().filter((s) => !taken.has(s.chair));
    const reach = free.map((st) => ({ st, path: this.findPath({ tx: DOOR.tx, ty: DOOR.ty }, { tx: st.chair.tx, ty: st.chair.ty }, st.chair) })).filter((o) => o.path);
    if (!reach.length) return false;
    const { st: seat, path } = reach[Math.floor(Math.random() * reach.length)];
    // Kenney Mini Characters (CC0): rigged, with idle / walk / sit / emote clips
    const name = A.CHARS[Math.floor(Math.random() * A.CHARS.length)];
    const { root, clips } = A.getChar(name);
    root.scale.setScalar(CH_SCALE);
    const g = new THREE.Group(); g.add(root);
    const shadow = blob(0.55, 0.45); g.add(shadow);
    const mixer = new THREE.AnimationMixer(root);
    if (vip) {
      const head = root.getObjectByName('head') || root;
      const crown = buildCrown(); crown.position.set(0, 0.28 / CH_SCALE, 0); crown.scale.setScalar(0.9 / CH_SCALE); head.add(crown);
      const glow = new THREE.PointLight(0xffe27a, 2.5, 1.6); glow.position.y = 1.0; g.add(glow);
    }
    this.scene.add(g);
    const pts = [new THREE.Vector3(-0.9, 0, DOOR.ty + 0.5), ...path.map((t) => tileC(t.tx, t.ty))];
    const cu = { vip, g, root, mixer, clips, shadow, seat, pts, i: 0, state: 'walk', then: () => this.sit(cu) };
    g.position.copy(pts[0]);
    this.customers.push(cu);
    this.anim(cu, 'walk');
    return true;
  }
  /** Cross-fade to a clip (loop unless once). */
  anim(cu, name, once = false) {
    const clip = cu.clips[name]; if (!clip) return;
    const next = cu.mixer.clipAction(clip);
    next.reset(); next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); next.clampWhenFinished = once;
    if (cu.act && cu.act !== next) next.crossFadeFrom(cu.act, 0.18, false);
    next.play(); cu.act = next;
  }
  stepCustomer(cu, dt) {
    cu.mixer.update(dt);
    if (cu.state !== 'walk') return;
    const target = cu.pts[cu.i + 1];
    if (!target) { cu.state = 'idle'; cu.then(); return; }
    const d = target.clone().sub(cu.g.position); d.y = 0;
    const dist = d.length(), step = SPEED * dt;
    const ahead = d.clone().normalize();
    const blocked = this.customers.some((o) => o !== cu && o.state !== 'gone' && (() => { const v = o.g.position.clone().sub(cu.g.position); v.y = 0; const l = v.length(); return l < 0.55 && v.dot(ahead) > l * 0.3 && !(o.state === 'walk' && o.waiting); })());
    if (blocked) { if (!cu.waiting) { cu.waiting = true; this.anim(cu, 'idle'); } return; }
    if (cu.waiting) { cu.waiting = false; this.anim(cu, 'walk'); }
    cu.g.rotation.y += wrapAngle(Math.atan2(d.x, d.z) - cu.g.rotation.y) * Math.min(1, dt * 14);
    if (dist <= step) { cu.g.position.copy(target); cu.i++; } else cu.g.position.addScaledVector(d.normalize(), step);
  }
  sit(cu) {
    const ch = cu.seat.chair;
    const dir = CHAIR_DIRS[ch.rot % 4];
    cu.g.rotation.y = angleOf(dir);
    const c0 = tileC(ch.tx, ch.ty);
    cu.g.position.set(c0.x + dir[0] * SIT_FWD, SIT_Y, c0.z + dir[1] * SIT_FWD);
    cu.shadow.visible = false;
    this.anim(cu, 'sit');
    const c = cafe();
    const sv = c.servings.find((s) => s.n > 0);
    const tp = tileC(cu.seat.table.tx, cu.seat.table.ty);
    if (!sv) { // nothing to eat → unhappy, popularity drops
      this.floatFx(`<div class="c3bub sm"><img src="sprites/serving.svg"><i class="c3bang">!</i></div>`, () => cu.g.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 2600);
      c.pop = Math.max(5, popularity() - 0.9); save();
      this.later(0.6, () => this.anim(cu, 'emote-no', true));
      this.later(2.6, () => this.leave(cu));
      return;
    }
    sv.n--; if (!sv.n) c.servings.splice(c.servings.indexOf(sv), 1);
    save(); bus.emit('cafeChanged'); this.syncCounterFood();
    const R = CAFE_RECIPES[sv.r];
    const dish = buildDish(sv.r);
    dish.position.set(tp.x - dir[0] * 0.16, TABLE_H, tp.z - dir[1] * 0.16); dish.scale.setScalar(0.01);
    this.fxRoot.add(dish);
    this.tween({ dur: 0.35, ease: E.outBack, update: (t) => dish.scale.setScalar(Math.max(0.01, t)) });
    cu.state = 'eat';
    this.tween({ dur: 4.6, delay: 0.4, update: (t) => dish.scale.setScalar(1 - t * 0.6) });
    this.later(5, () => {
      this.fxRoot.remove(dish);
      c.pop = Math.min(105, popularity() + 0.3); save();
      const pay = Math.round(R.coins * (1 + beauty() / 60) * (cu.vip ? 3.5 : 1));
      bus.emit('cafeServed', { vip: cu.vip });
      this.floatFx(`<img class="c3heart" src="sprites/ui_pop.svg">`, () => cu.g.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 1100, 'rise');
      this.dropCoin(new THREE.Vector3(tp.x, TABLE_H + 0.1, tp.z), pay);
      this.leave(cu, true);
    });
  }
  leave(cu, happy = false) {
    if (!this.customers.includes(cu)) return;
    const ch = cu.seat.chair;
    const go = () => {
      if (!this.customers.includes(cu)) return;
      const start = tileC(ch.tx, ch.ty);
      cu.g.position.copy(start); cu.shadow.visible = true;
      const back = this.findPath({ tx: ch.tx, ty: ch.ty }, { tx: DOOR.tx, ty: DOOR.ty }, ch) || [];
      cu.pts = [start, ...back.slice(1).map((t) => tileC(t.tx, t.ty)), new THREE.Vector3(-0.9, 0, DOOR.ty + 0.5)];
      cu.i = 0; cu.state = 'walk'; this.anim(cu, 'walk');
      cu.then = () => { this.scene.remove(cu.g); this.customers = this.customers.filter((x) => x !== cu); };
    };
    if (happy) { // stand up, little "yes!" cheer, then go
      const c0 = tileC(ch.tx, ch.ty); cu.g.position.set(c0.x, 0, c0.z); cu.shadow.visible = true;
      this.anim(cu, 'emote-yes', true); this.later(1.1, go);
    } else go();
  }
  later(s, fn) { this.tween({ dur: s, done: fn }); }

  /** DOM effect pinned to a 3D point. */
  floatFx(html, anchor, ms, cls = 'pop') {
    const el = document.createElement('div'); el.className = 'c3fx ' + cls; el.innerHTML = html; this.ov.appendChild(el);
    const f = { el, anchor }; this.fx.push(f);
    setTimeout(() => { el.remove(); this.fx = this.fx.filter((x) => x !== f); }, ms);
    return f;
  }
  dropCoin(pos, amount) {
    const el = document.createElement('div'); el.className = 'c3coin'; el.innerHTML = `<img src="sprites/coin.svg"><b>+${amount}</b>`;
    this.ov.appendChild(el);
    const f = { el, anchor: () => pos }; this.fx.push(f);
    el.animate([{ transform: 'translate(-50%,-50%) translateY(0) scale(.3)' }, { transform: 'translate(-50%,-50%) translateY(-7cqw) scale(1.1)', offset: 0.45 }, { transform: 'translate(-50%,-50%) translateY(0) scale(1)' }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
    let done = false;
    const pend = { amount, collect: null };
    const collect = () => {
      if (done) return; done = true;
      this.pending = this.pending.filter((p) => p !== pend);
      this.fx = this.fx.filter((x) => x !== f);
      sfx.coin();
      const r0 = el.getBoundingClientRect(), pill = document.querySelector('.pill.coins')?.getBoundingClientRect();
      const dx = pill ? pill.left + 20 - (r0.left + r0.width / 2) : 0, dy = pill ? pill.top + pill.height / 2 - (r0.top + r0.height / 2) : -400;
      el.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(-50%,-50%) translate(${dx * 0.35 + 60}px,${dy * 0.25}px) scale(1.15)`, offset: 0.35 }, { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.5)`, opacity: 0.9 }], { duration: 640, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' })
        .onfinish = () => { el.remove(); bus.emit('earn', amount); bus.emit('coinLanded'); };
    };
    pend.collect = collect; this.pending.push(pend);
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); collect(); });
    setTimeout(collect, 9000);
  }

  /** Weighted grid search (Dijkstra): walks the open aisles — tiles hugging furniture/walls cost more, so
   *  customers don't brush past table corners or scrape along the edge squares. */
  findPath(from, to, allow) {
    const N = size(), key = (x, y) => x + ',' + y;
    const blocked = (tx, ty) => { const it = itemAt(tx, ty); return it && it !== allow; };
    const cost = (x, y) => {
      if (x === to.tx && y === to.ty) return 1;
      let c = 1;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if ((dx || dy) && inRoom(x + dx, y + dy) && blocked(x + dx, y + dy)) c += dx && dy ? 0.35 : 0.8;
      if (x === 0 || y === 0 || x === N - 1 || y === N - 1) c += 0.6;
      return c;
    };
    const dist = new Map([[key(from.tx, from.ty), 0]]), prev = new Map(), open = [{ tx: from.tx, ty: from.ty, d: 0 }];
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].d < open[bi].d) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur.d > dist.get(key(cur.tx, cur.ty))) continue;
      if (cur.tx === to.tx && cur.ty === to.ty) {
        const path = []; let k = key(cur.tx, cur.ty), t = { tx: cur.tx, ty: cur.ty };
        while (t) { path.unshift(t); t = prev.get(k); if (t) k = key(t.tx, t.ty); }
        return path;
      }
      for (const [dx, dy] of CHAIR_DIRS) {
        const nx = cur.tx + dx, ny = cur.ty + dy;
        if (!inRoom(nx, ny) || (blocked(nx, ny) && !(nx === to.tx && ny === to.ty))) continue;
        const nd = cur.d + cost(nx, ny), k = key(nx, ny);
        if (nd < (dist.get(k) ?? Infinity)) { dist.set(k, nd); prev.set(k, { tx: cur.tx, ty: cur.ty }); open.push({ tx: nx, ty: ny, d: nd }); }
      }
    }
    return null;
  }
  clearCustomers() {
    this.pending.slice().forEach((p) => p.collect());
    this.customers.forEach((cu) => this.scene.remove(cu.g)); this.customers = [];
    this.fx.forEach((f) => f.el.remove()); this.fx = [];
    this.fxRoot.clear(); this.tweens = [];
  }

  // ------------------------------------------------------------------ input
  pointer(e) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.cam);
  }
  pickItem() {
    const hit = this.ray.intersectObjects(this.itemsRoot.children, true).find((h) => h.object.userData.item);
    if (hit) return hit.object.userData.item;
    const t = this.floorTile(); return t && itemAt(t.tx, t.ty);
  }
  floorTile() { const p = new THREE.Vector3(); if (!this.ray.ray.intersectPlane(this.floorPlane, p)) return null; return { tx: Math.floor(p.x), ty: Math.floor(p.z) }; }
  onDown(e) {
    this.pointer(e);
    const it = this.pickItem();
    if (!this.edit) {
      if (it && FURN[it.id].type === 'stove') bus.emit('stoveTap', it);
      if (it && FURN[it.id].type === 'counter') bus.emit('counterTap', it);
      return;
    }
    if (it) { this.select(it); this.drag = { it, moved: false }; this.renderer.domElement.setPointerCapture?.(e.pointerId); return; }
    this.select(null);
  }
  onMove(e) {
    if (!this.edit || !this.drag) return;
    this.pointer(e);
    const t = this.floorTile(); const it = this.drag.it;
    if (!t || !inRoom(t.tx, t.ty)) return;
    if (!this.drag.moved && t.tx === it.tx && t.ty === it.ty) return;
    this.drag.moved = true;
    const ok = !itemAt(t.tx, t.ty, it) && !(t.tx === DOOR.tx && t.ty === DOOR.ty);
    const v = this.views.get(it), c = tileC(t.tx, t.ty);
    v.g.position.x = c.x; v.g.position.z = c.z;
    this.selTile.position.set(c.x, 0.014, c.z); this.selTile.material.color.set(ok ? 0x4cd964 : 0xff4d4d);
    this.drag.to = { ...t, ok };
  }
  onUp() {
    if (!this.edit || !this.drag) return;
    const { it, to } = this.drag; this.drag = null;
    if (to?.ok) {
      it.tx = to.tx; it.ty = to.ty; autoRotate(it);
      for (const [dx, dy] of CHAIR_DIRS) { const n = itemAt(it.tx + dx, it.ty + dy); if (n) autoRotate(n, it); }
      save(); sfx.place(); this.popItem(it); bus.emit('cafeChanged');
    }
    this.syncItems(); this.select(it);
    if (to?.ok) this.popItem(it);
  }
  popItem(it) {
    const v = this.views.get(it); if (!v) return;
    this.tween({ dur: 0.45, ease: E.outBack, update: (t) => v.model.scale.set(1.25 - 0.25 * t, 0.7 + 0.3 * t, 1.25 - 0.25 * t) });
    for (let i = 0; i < 7; i++) this.puff(v.g.position.clone().add(new THREE.Vector3(Math.cos(i) * 0.4, 0.2, Math.sin(i) * 0.4)), 0xfff3a0, 0.25, 0.5, 0.6);
  }
  select(it) {
    if (this.sel && this.sel !== it) { const v = this.views.get(this.sel); if (v) v.g.position.y = 0; }
    this.sel = it;
    this.selTile.visible = !!it && this.edit;
    if (it) { const c = tileC(it.tx, it.ty); this.selTile.position.set(c.x, 0.014, c.z); this.selTile.material.color.set(0x4cd964); }
    bus.emit('cafeSelect', it);
  }
  setEdit(on) {
    this.edit = on;
    if (on) this.clearCustomers();
    this.grid.visible = on;
    this.select(null);
    for (const v of this.views.values()) { v.cookSt = null; v.extras.clear(); v.pot = null; v.foodKey = null; }
    this.syncItems();
    this.refreshOverlays(true);
  }
  /** Catalog thumbnail = a studio shot of the real 3D model (cached data URL). */
  thumb(id) {
    this.thumbs ||= new Map();
    if (this.thumbs.has(id)) return this.thumbs.get(id);
    if (!this.loaded || !FURN[id]) return `sprites/f_${id}.svg`;
    if (!this.thumbR) {
      const r = (this.thumbR = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }));
      r.setSize(192, 192, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
      const sc = (this.thumbScene = new THREE.Scene());
      sc.add(new THREE.HemisphereLight(0xffffff, 0xc9a27a, 2.2));
      const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(3, 6, 5); sc.add(d);
      this.thumbCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
    }
    const m = buildFurniture(FURN[id], id); this.thumbScene.add(m);
    const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), R = box.getBoundingSphere(new THREE.Sphere()).radius * 0.92;
    const cam = this.thumbCam; Object.assign(cam, { left: -R, right: R, top: R, bottom: -R }); cam.updateProjectionMatrix();
    cam.position.copy(c).add(new THREE.Vector3(1, 0.85, 1.25).normalize().multiplyScalar(20)); cam.lookAt(c);
    this.thumbR.render(this.thumbScene, cam);
    const url = this.thumbR.domElement.toDataURL('image/png');
    this.thumbScene.remove(m); this.thumbs.set(id, url); return url;
  }
  /** Hall grew: rebuild floor/walls/grid/town and reframe. */
  expanded() {
    this.world.clear(); this.buildTown(); this.drawRoom(); this.buildEditAids(); this.grid.visible = this.edit; this.syncItems(); this.resize();
    for (let i = 0; i < 24; i++) { const N = size(); this.puff(new THREE.Vector3(i % 2 ? N - 0.5 : Math.random() * N, 0.2, i % 2 ? Math.random() * N : N - 0.5), 0xfff3a0, 0.5, 0.9, 0.9); }
  }
  placeNew(id) {
    const order = [];
    const N = size(); for (let tx = 0; tx < N; tx++) for (let ty = 0; ty < N; ty++) order.push({ tx, ty, d: Math.abs(tx - N / 2) + Math.abs(ty - N / 2) });
    order.sort((a, b) => a.d - b.d);
    const spot = order.find((o) => !itemAt(o.tx, o.ty) && !(o.tx === DOOR.tx && o.ty === DOOR.ty));
    if (!spot) return false;
    const it = { id, tx: spot.tx, ty: spot.ty, rot: 0 };
    cafe().items.push(it); autoRotate(it);
    save(); this.syncItems(); this.select(it); this.popItem(it); sfx.place(); sfx.buy();
    return true;
  }
  rotateSel() {
    const it = this.sel; if (!it) return;
    it.rot = ((it.rot || 0) + 1) % 4;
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

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function fmt(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`;
}
