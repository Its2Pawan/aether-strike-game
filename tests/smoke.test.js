import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const PARTS = ['core', 'world', 'audio', 'player', 'bots', 'combat',
  'structures', 'pet', 'multiplayer', 'ws-bridge', 'input', 'loop'];

test('all game modules exist and are non-trivial', () => {
  for (const p of PARTS) {
    const f = new URL(`../src/${p}.js`, import.meta.url);
    assert.ok(existsSync(f), `missing src/${p}.js`);
    assert.ok(readFileSync(f, 'utf8').length > 500, `src/${p}.js too small`);
  }
});

test('index.html is an entry, not the whole game', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('/src/main.js'));
  assert.ok(html.includes('AETHER'));
  assert.ok(html.length < 60000, 'index.html should stay a shell');
});

test('server has rooms, relay and health', () => {
  const s = readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');
  for (const needle of ['__join', '__welcome', '__leave', '/health', 'WebSocketServer'])
    assert.ok(s.includes(needle), `server missing ${needle}`);
});

test('package wires vite, three, ws', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(pkg.dependencies.three && pkg.dependencies.ws && pkg.devDependencies.vite);
});
