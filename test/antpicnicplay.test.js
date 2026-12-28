// The Forever Picnic (js/antlab/arc10.js): a robot plays every tower level. Slow, so it's on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { ARC10 } from '../js/antlab/arc10.js';
import { play } from './picnicrobot.js';

const FIRST = R.LEVELS.findIndex((L) => L.name === 'The Cousins Arrive');
for (const [i, L] of ARC10.entries()) test(`${L.name}: it can be won, and doing nothing loses`, () => {
  assert.equal(play(FIRST + i, 3, false, { idle: true }).s.phase, 'lost');
  const { s, seen } = play(FIRST + i, 3, i % 2 === 1); assert.equal(s.phase, 'won'); assert.ok(s.candies >= 2);
  // Each level really does what it's about.
  for (const e of { 0: ['cupcake'], 1: ['whistle10'], 2: ['home10'], 4: ['cupcake'], 5: ['team', 'captain'], 6: ['tide10', 'doodle'], 7: ['photo'], 8: ['admire', 'dinner'], 9: ['captain', 'dinner'], 10: ['lift10', 'doodle', 'dinner'] }[i] ?? []) assert.ok(seen[e], `${L.name}: ${e}`);
});
