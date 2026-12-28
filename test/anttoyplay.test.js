// The Toybox Coup (js/antlab/arc4.js): a robot plays every tower level through. Slow, so it's on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { ARC4 } from '../js/antlab/arc4.js';
import { play } from './toyrobot.js';

const FIRST = R.LEVELS.findIndex((L) => L.name === 'Attic Spark');
for (const [i, L] of ARC4.entries()) test(`${L.name}: the robot can win it, but not by doing nothing`, () => {
  assert.equal(play(FIRST + i, { seed: 3, idle: true }).phase, 'lost');
  assert.equal(play(FIRST + i, { seed: 3 }).phase, 'won');
});
