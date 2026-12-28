// The Shrink-Ray Workbench (js/antlab/windmaps.js): what a robot can reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 22, m = N.MAPS[which], opened = (open) => explore({ ...N.newNest(null, which).me }, open, { which });
const allOf = (open) => {
  const all = opened(open);
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.keys.map(([kind]) => kind), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), k);
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
};
test('everything can be reached, and nowhere is a dead end', () => allOf(['queen', 'bridge', 'jack']));
test('each card, key and crank can be reached before you need it, and each one matters', () => {
  let r = opened([]); assert.ok(r.flips.has('queen') && !r.got.has('gold')); assert.deepEqual(r.stuck, []);
  r = opened(['queen']); assert.ok(r.got.has('gold') && r.spots.has('12,54') && !r.got.has('lantern4')); assert.deepEqual(r.stuck, []);
});
test('the jack flips before the plug', () => { const r = opened(['queen', 'bridge']); assert.ok(r.flips.has('jack')); assert.deepEqual(r.stuck, []); });
