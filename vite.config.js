import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// Dev-only: tools/render-sprites.html POSTs PNGs rendered from the 3D models here → public/sprites/*.png
const spriteSaver = {
  name: 'sprite-saver',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__save-sprite', (req, res) => {
      const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
      if (req.method !== 'POST' || !/^[\w-]+$/.test(name)) { res.statusCode = 400; return res.end('bad'); }
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => { fs.writeFileSync(path.resolve('public/sprites', name + '.png'), Buffer.concat(chunks)); res.end('ok'); });
    });
  },
};
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    chunkSizeWarningLimit: 1500,
    // Engines in their own chunks: game-code updates don't invalidate the big (cached) vendor files.
    rollupOptions: { output: { manualChunks(id) {
      if (id.includes('node_modules/phaser')) return 'phaser';
      if (id.includes('node_modules/three')) return 'three';
      if (id.includes('node_modules/@capacitor') || id.includes('node_modules/@revenuecat')) return 'native';
    } } },
  },
  plugins: [spriteSaver],
});
