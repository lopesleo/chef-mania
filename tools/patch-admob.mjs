// Fix in @capacitor-community/admob (8.x): in fullscreen it centres the adaptive banner using the PHYSICAL display
// width. When the app window is narrower than the display (tablets, split-screen, ChromeOS, PC emulators) the side
// margins become larger than the window and the banner collapses to zero width (loads, but is never visible).
// The adaptive banner is already sized to the window, so it needs no side margin. Runs on postinstall.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const f = 'node_modules/@capacitor-community/admob/android/src/main/java/com/getcapacitor/community/admob/banner/BannerExecutor.java';
if (!existsSync(f)) process.exit(0);
const s = readFileSync(f, 'utf8');
const from = 'margin = (realWidthPixels - defaultWidthPixels) / 2;';
const to = 'margin = 0; // chefmania patch: window-sized adaptive banner needs no side margin';
if (s.includes(to)) { console.log('admob patch: already applied'); process.exit(0); }
if (!s.includes(from)) { console.warn('admob patch: target not found (plugin changed?)'); process.exit(0); }
writeFileSync(f, s.replace(from, to));
console.log('admob patch: applied');
