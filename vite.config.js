import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Game modules in execution order. They were split from the original
// single-file build and share one game scope (scene, player, bots…),
// so the build concatenates them into one virtual module — the same
// pattern as classic game scripts, but with real files, npm Three.js,
// and Vite dev/build. Future work: migrate parts to ESM exports.
const PARTS = [
  'src/core.js',
  'src/world.js',
  'src/audio.js',
  'src/player.js',
  'src/bots.js',
  'src/combat.js',
  'src/structures.js',
  'src/pet.js',
  'src/multiplayer.js',
  'src/ws-bridge.js',
  'src/input.js',
  'src/loop.js',
];

function aetherGameParts() {
  const virtualId = 'virtual:aether-game';
  const resolved = '\0' + virtualId;
  return {
    name: 'aether-game-parts',
    resolveId(id) { if (id === virtualId) return resolved; },
    load(id) {
      if (id !== resolved) return;
      return PARTS.map((p) => {
        const file = resolve(process.cwd(), p);
        this.addWatchFile(file);
        return `\n/* ===== ${p} ===== */\n` + readFileSync(file, 'utf8');
      }).join('\n');
    },
    handleHotUpdate(ctx) {
      if (PARTS.some((p) => ctx.file.endsWith(p))) {
        ctx.server.ws.send({ type: 'full-reload' });
        return [];
      }
    },
  };
}

export default defineConfig({
  plugins: [aetherGameParts()],
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: { target: 'es2020', chunkSizeWarningLimit: 1600 },
});
