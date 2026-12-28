// The Grand Orchestra of the Cracked Moon (js/antlab/arc9.js): a robot plays every tower level. Slow, so it's on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { ARC9 } from '../js/antlab/arc9.js';
import { play } from './songrobot.js';

const FIRST = R.LEVELS.findIndex((L) => L.name === 'The Tuning-Fork Reveal');
for (const [i, L] of ARC9.entries()) test(`${L.name}: it can be won, and doing nothing loses`, () => {
  assert.equal(play(FIRST + i, 3, false, { idle: true }).s.phase, 'lost');
  const { s, seen } = play(FIRST + i, 3, i % 2 === 1); assert.equal(s.phase, 'won'); assert.ok(s.candies >= 2);
  // Each level really does what it's about.
  for (const e of { 4: ['hush', 'bong'], 5: ['plucked'], 6: ['chord', 'soak'], 7: ['humming', 'startled'], 8: ['clap'], 10: ['layer', 'conducted'] }[i] ?? []) assert.ok(seen[e], `${L.name}: ${e}`);
});
