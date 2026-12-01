/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

function folderManifest(name: string, folder: string, listFiles: (dir: string) => string[]): Plugin {
  const id = `virtual:${name}`;
  const resolvedId = '\0' + id;
  const dir = resolve(fileURLToPath(new URL(folder, import.meta.url)));
  const list = () => (existsSync(dir) ? listFiles(dir) : []);
  return {
    name,
    resolveId: (source) => (source === id ? resolvedId : undefined),
    load: (loadId) => (loadId === resolvedId ? `export default ${JSON.stringify(list())};` : undefined),
    configureServer(server) {
      server.watcher.add(dir);
      const onChange = (file: string) => {
        if (resolve(dirname(file)) !== dir) return;
        const mod = server.moduleGraph.getModuleById(resolvedId);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
      server.watcher.on('change', onChange);
    },
  };
}

const listAtlases = (dir: string) =>
  readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -'.json'.length))
    .filter((name) => existsSync(join(dir, `${name}.png`)))
    .sort();

const listMusic = (dir: string) =>
  readdirSync(dir)
    .filter((file) => file.toLowerCase().endsWith('.ogg'))
    .sort();

// GDD 15.1 / 15.7: base './' para funcionar dentro do iframe do itch.io e no GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [
    folderManifest('atlas-manifest', './public/assets/atlases', listAtlases),
    folderManifest('music-manifest', './public/assets/audio/music', listMusic),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, open: false },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1600, // Phaser sozinho tem ~1 MB minificado
    rollupOptions: {
      // Phaser em chunk próprio: muda pouco entre builds e fica em cache no itch.io.
      output: { manualChunks: (id: string) => (id.includes('node_modules/phaser') ? 'phaser' : undefined) },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/setup/portugueseLocale.ts'],
  },
});
