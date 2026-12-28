// The big gears in the Cuckoo Clock Tower (js/antlab/windmaps.js): the slow stretch, on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

test('round the gears, from row 62 up to row 45, with both candies and all the cubes', () => {
  const which = 20, m = N.MAPS[which], [x, y] = m.lanterns[2], all = explore({ ...N.newNest(null, which).me, x: x + 0.5, y }, [], { which, within: [44, 63] });
  for (const [i, [, r]] of m.candies.entries()) if (r > 45 && r < 62) assert.ok(all.got.has(`candy${i}`), `candy ${i}`);
  for (const [i, [, r]] of m.lanterns.entries()) if (r === 45) assert.ok(all.got.has(`lantern${i}`), `lantern ${i}`);
  assert.deepEqual(all.cubes.filter((c) => c.y === 45 || c.y === 62), []); assert.deepEqual(all.stuck, []); assert.ok(all.down);
});
