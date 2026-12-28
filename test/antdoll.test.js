// Inside the Dollhouse (js/antlab/windmaps.js): what a robot can reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 19, m = N.MAPS[which], opened = (open) => explore({ ...N.newNest(null, which).me }, open, { which });
const allOf = (open) => {
  const all = opened(open);
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.keys.map(([kind]) => kind), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), k);
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
};
test('everything can be reached, and nowhere is a dead end', () => allOf(['pink', 'blue', 'attic']));
test('each key can be reached before its own door, and each one matters', () => {
  let r = opened([]); assert.ok(r.got.has('pink') && !r.got.has('blue') && !r.got.has('gold')); assert.deepEqual(r.stuck, []);
  r = opened(['pink']); assert.ok(r.got.has('blue') && !r.got.has('gold')); assert.deepEqual(r.stuck, []);
  r = opened(['pink', 'blue']); assert.ok(r.got.has('gold') && !r.got.has('notYet')); assert.ok(r.spots.has('41,19'), 'the crank'); assert.deepEqual(r.stuck, []);
});
