import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

test("The Ant King's Throne: everything can be reached, and nowhere is a dead end", () => {
  const W = 5, m = N.MAPS[W], all = explore({ ...N.newNest(null, W).me }, ['pink', 'blue'], { which: W });
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.keys.map(([kind]) => kind), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), k);
  assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
  assert.ok(all.got.has('notYet') || all.got.has('out'));
});
