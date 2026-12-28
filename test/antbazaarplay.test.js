// The Sugar-Microbe Bazaar (js/antlab/arc5.js): a robot sorts its way through every tower level. Slow, so it's on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { ARC5 } from '../js/antlab/arc5.js';
import { play } from './bazaarrobot.js';

const FIRST = R.LEVELS.findIndex((L) => L.name === 'Welcome to the Drop');
for (const [i, L] of ARC5.entries()) test(`${L.name}: sorting wins it, and doing nothing doesn't`, () => {
  assert.equal(play(FIRST + i, { seed: 3, idle: true }).phase, 'lost');
  const r = play(FIRST + i, { seed: 3, tall: i % 2 === 1 }); assert.equal(r.phase, 'won'); assert.ok(r.left >= 2, `${r.left} pearls left`);
});
test('the railway can\'t be won without switching the gates', () => assert.equal(play(FIRST + 5, { taps: false }).phase, 'lost'));
