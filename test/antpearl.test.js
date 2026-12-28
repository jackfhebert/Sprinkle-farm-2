// The Pearl Sorting Room (js/antlab/seamaps.js): on its own, because there's a lot of it to try.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 16, m = N.MAPS[which], from = () => ({ ...N.newNest(null, which).me });
const at = (all, kind) => { const l = m.levers.find((q) => q.kind === kind); return all.spots.has(`${Math.floor(l.x)},${l.y}`); };

test('the white valve can be reached first, then the pink one, and each opens the way on', () => {
  const none = explore(from(), [], { which }); assert.ok(at(none, 'white') && at(none, 'gold') && !at(none, 'pink')); assert.deepEqual(none.stuck, []);
  const white = explore(from(), ['pearl'], { which }); assert.ok(at(white, 'pink') && at(white, 'green') && !white.got.has('notYet')); assert.deepEqual(white.stuck, []);
});
test('whichever way the valves are, nowhere is a dead end, and between them everything can be reached', () => {
  const got = new Set();
  for (const on of [0, 1]) { const all = explore(from(), ['pearl', 'rosy'], { which, levers: { gold: on, green: on } }); assert.deepEqual(all.stuck, []); assert.deepEqual(all.cubes, []); for (const l of m.levers) assert.ok(at(all, l.kind)); for (const k of all.got.keys()) got.add(k); }
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(got.has(k), k);
  assert.ok(got.has('notYet') || got.has('out'));
});
