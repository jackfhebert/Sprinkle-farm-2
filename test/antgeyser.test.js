// The middle of Up the Teapot Spout (js/antlab/dropmaps.js): geysers, bubbles and sticky posts. It's slow, so it's on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

test('up the geysers and the sticky posts, and into the hidden room', () => {
  const which = 25, m = N.MAPS[which], [x, y] = m.lanterns[2], all = explore({ ...N.newNest(null, which).me, x: x + 0.5, y }, [], { which, within: [38, 70] });
  for (const k of ['candy4', 'candy5', 'candy6', 'lantern3', 'lantern4', 'lantern5', 'lantern6', 'lantern7', 'baby']) assert.ok(all.got.has(k), k);
  assert.deepEqual(all.cubes.filter((c) => c.y > 39 && c.y < 68), []); assert.deepEqual(all.stuck, []); assert.ok(all.down);
});
