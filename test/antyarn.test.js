// The Kitten's Yarn Labyrinth (js/antlab/windmaps.js): what a robot can reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 21, m = N.MAPS[which], opened = (open) => explore({ ...N.newNest(null, which).me }, open, { which });
const allOf = (open) => {
  const all = opened(open);
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.keys.map(([kind]) => kind), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), k);
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
};
test('everything can be reached, and nowhere is a dead end', () => allOf(['red', 'blue', 'green', 'pink']));
test('you can get behind each ball before its bridge is there, and always climb out of the milk', () => {
  let r = opened([]); assert.ok(!r.got.has('lantern2') && r.spots.has('10,30')); assert.deepEqual(r.stuck, []);
  r = opened(['red']); assert.ok(!r.got.has('lantern4') && r.spots.has('38,30') && r.spots.has('44,13')); assert.deepEqual(r.stuck, []);
  r = opened(['red', 'blue']); assert.ok(r.got.has('pink') && !r.got.has('notYet')); assert.deepEqual(r.stuck, []);
});
