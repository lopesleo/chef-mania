// Loads the CC0 model packs (KayKit by Kay Lousberg, Mini Characters by Kenney — see public/models/LICENSES.txt).
// Each file is fetched once; get() returns a cheap clone (shared geometry/material). Characters are cloned with
// their skeleton (SkeletonUtils) so every customer animates independently.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const cache = new Map(); // path → gltf

export const CHARS = ['female-a', 'female-b', 'female-c', 'female-d', 'female-e', 'female-f', 'male-a', 'male-b', 'male-c', 'male-d', 'male-e', 'male-f', 'male-g'];

/** Load progress for the boot screen. */
export const progress = { done: 0, total: 0 };
export function load(paths) {
  progress.total += paths.length;
  return Promise.all(paths.map((p) => (cache.get(p) ? Promise.resolve(cache.get(p)) : loader.loadAsync('models/' + p).then((g) => {
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    cache.set(p, g); return g;
  }).catch((e) => { console.warn('model failed', p, e); return null; })).finally(() => { progress.done++; })));
}
export const has = (p) => cache.has(p);

/** Clone of a static model. */
export function get(p) {
  const g = cache.get(p);
  if (!g) { console.warn('model not loaded: ' + p); return new THREE.Group(); } // never crash the game over one asset
  return g.scene.clone(true);
}
/** Clone of a rigged character + its animation clips by name. */
export function getChar(name) {
  const g = cache.get(`chars/character-${name}.glb`) || [...cache.entries()].find(([k]) => k.startsWith('chars/'))?.[1];
  const root = cloneSkinned(g.scene);
  const clips = Object.fromEntries(g.animations.map((a) => [a.name, a]));
  return { root, clips };
}
/** World-space size of a model (for fitting to a tile). */
export function sizeOf(obj) { return new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()); }
