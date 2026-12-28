// The Whirlpool Elevator (js/antlab/seamaps.js): a very tall climb, tried one stretch at a time, from lantern to lantern.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 18, m = N.MAPS[which], got = new Set(), left = new Set(m.cubes.flatMap(([x, y, n]) => Array.from({ length: n }, (_, i) => `${x + i},${y}`)));
const climb = (lantern, within, next) => test(`from lantern ${lantern + 1} up to row ${m.lanterns[next][1]}`, () => {
  const [x, y] = m.lanterns[lantern], all = explore({ ...N.newNest(null, which).me, x: x + 0.5, y }, [], { which, within });
  assert.ok(all.got.has(`lantern${next}`), 'the next lantern'); assert.deepEqual(all.stuck, []);
  assert.equal(all.down, lantern > 0, 'and you can always drop back down for something you missed');
  for (const k of all.got.keys()) got.add(k); const still = new Set(all.cubes.map((c) => `${c.x},${c.y}`)); for (const c of [...left]) if (!still.has(c)) left.delete(c);
});
climb(0, [60, 82], 2); climb(2, [45, 64], 4); climb(4, [29, 49], 6); climb(6, [5, 32], 10);
test('between them, that\'s everything, and the way out', () => {
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(got.has(k), k);
  assert.ok(got.has('notYet') || got.has('out')); assert.deepEqual([...left], []);
});
