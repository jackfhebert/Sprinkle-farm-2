// The Cuckoo Clock Tower (js/antlab/windmaps.js): a tall climb, tried one stretch at a time. (The gears are in antgears.test.js.)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 20, m = N.MAPS[which], got = new Set(), left = new Set(m.cubes.flatMap(([x, y, n]) => Array.from({ length: n }, (_, i) => `${x + i},${y}`)).filter((k) => ![45, 62].includes(Number(k.split(',')[1]))));
const climb = (lantern, within, next) => test(`from lantern ${lantern + 1} up to row ${m.lanterns[next][1]}`, () => {
  const [x, y] = m.lanterns[lantern], all = explore({ ...N.newNest(null, which).me, x: x + 0.5, y }, [], { which, within });
  assert.ok(all.got.has(`lantern${next}`), 'the next lantern'); assert.deepEqual(all.stuck, []); assert.equal(all.down, lantern > 0, 'you can always drop back down');
  for (const k of all.got.keys()) got.add(k); const still = new Set(all.cubes.map((c) => `${c.x},${c.y}`)); for (const c of [...left]) if (!still.has(c)) left.delete(c);
});
climb(0, [60, 84], 2); climb(4, [26, 47], 7); climb(6, [5, 30], 10);
test('between them, that\'s everything but the gears, and the way out', () => {
  for (const [i, [, y]] of m.candies.entries()) if (y < 45 || y > 62) assert.ok(got.has(`candy${i}`), `candy ${i}`);
  for (const [i, [, y]] of m.lanterns.entries()) if (i && y !== 45) assert.ok(got.has(`lantern${i}`), `lantern ${i}`);
  assert.ok(got.has('notYet') || got.has('out')); assert.ok(got.has('baby')); assert.deepEqual([...left], []);
});
