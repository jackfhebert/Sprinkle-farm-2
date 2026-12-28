// The Crystal Lattice Vault (js/antlab/dropmaps.js): what a robot can reach, with everything open.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 24, m = N.MAPS[which], all = explore({ ...N.newNest(null, which).me }, ['ruby', 'mint', 'gold', 'pink'], { which });
test('everything can be reached, and nowhere is a dead end', () => {
  for (const k of [...m.candies.map((_, i) => `candy${i}`), 'pink', ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), k);
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out');
  assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
});
