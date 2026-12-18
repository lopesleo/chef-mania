import * as Phaser from 'phaser';
import { PantryScene, W, H } from './PantryScene.js';
import { Cafe3D } from './cafe3d/Cafe3D.js';
import { initUI } from './ui.js';
import { bus } from './bus.js';
import { progress } from './cafe3d/assets.js';
import { initMonetization } from './monetization.js';

initMonetization(); // consent + AdMob + store (native only), in parallel with asset loading

// ---- boot screen: real progress of the 3D models, then fade out once the UI is up
const TIPS = ['Preparando a cozinha…', 'Arrumando as mesas…', 'Acendendo os fogões…', 'Chamando os clientes…'];
const fill = document.getElementById('bootFill'), tip = document.getElementById('bootTip');
let bootDone = false;
(function bootTick(t) {
  if (bootDone) return;
  const pct = progress.total ? progress.done / progress.total : 0;
  fill.style.width = Math.round(8 + pct * 88) + '%';
  tip.textContent = TIPS[Math.min(TIPS.length - 1, Math.floor(pct * TIPS.length))];
  requestAnimationFrame(bootTick);
})();
function bootEnd() {
  bootDone = true; fill.style.width = '100%';
  const b = document.getElementById('boot'); b.classList.add('out'); setTimeout(() => b.remove(), 450);
}

// The café (home/meta) is a 2.5D three.js view layered over the Phaser canvas; Phaser runs the puzzle levels.
const host = document.createElement('div');
host.id = 'cafe3d';
host.style.display = 'none';
document.getElementById('wrap').insertBefore(host, document.getElementById('ui'));
const cafeView = new Cafe3D(host);

let started = false;
bus.on('ready', (s) => {
  if (started) return;
  started = true;
  cafeView.ready.catch((e) => console.error('café failed to load', e)).then(() => { initUI(s, cafeView); bootEnd(); });
});

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#ffe3c2',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [PantryScene],
});
