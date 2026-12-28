// The Unfinished Margins (js/antlab/arc6.js): a robot plays every tower level. Slow, so it's on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { ARC6 } from '../js/antlab/arc6.js';
import { play } from './paperrobot.js';

const FIRST = R.LEVELS.findIndex((L) => L.name === 'The Red Margin Line');
for (const [i, L] of ARC6.entries()) test(`${L.name}: it can be won, and doing nothing loses`, () => {
  assert.equal(play(FIRST + i, 3, false, { idle: true }).s.phase, 'lost');
  const { s } = play(FIRST + i, 3, i % 2 === 1); assert.equal(s.phase, 'won'); assert.ok(s.candies >= 2);
});
