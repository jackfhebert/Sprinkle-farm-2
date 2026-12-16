import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldCount, deviceEvents, track, countDevice } from '../js/analytics.js';

function memory() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}
const at = (href) => new URL(href);

test('counted on the real site, not at home or inside the farm', () => {
  assert.equal(shouldCount(at('https://sprinkle.farm/play.html')), true);
  assert.equal(shouldCount(at('https://jackfhebert.github.io/Sprinkle-farm-2/')), true);
  assert.equal(shouldCount(at('http://localhost:8080/play.html')), false);
  assert.equal(shouldCount(at('http://127.0.0.1:5500/play.html')), false);
  assert.equal(shouldCount(at('file:///home/me/play.html')), false);
  assert.equal(shouldCount(at('https://sprinkle.farm/cross-lab.html?embed=1&level=2')), false, 'the farm counts its bonus games itself');
  assert.equal(shouldCount(undefined), false);
});

test('a device is counted new once ever, and once a day', () => {
  const st = memory();
  assert.deepEqual(deviceEvents(st, '2026-12-16'), ['device/new', 'device/day']);
  assert.deepEqual(deviceEvents(st, '2026-12-16'), [], 'same day: nothing');
  assert.deepEqual(deviceEvents(st, '2026-12-17'), ['device/day'], 'next day: just the day');
  assert.deepEqual(deviceEvents(st, '2026-12-17'), []);
});

test('broken or blocked storage never breaks anything', () => {
  const junk = memory();
  junk.setItem('sprinkle-counted', '{not json');
  assert.deepEqual(deviceEvents(junk, '2026-12-16'), ['device/new', 'device/day']);
  const blocked = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
  assert.deepEqual(deviceEvents(blocked, '2026-12-16'), [], "can't note it, so don't send it (it would count again every visit)");
  assert.doesNotThrow(() => { track('game/cross/won'); countDevice(memory()); }, 'off outside a browser');
});
