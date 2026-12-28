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
test('the banquet never has to end: encore after encore till the candy\'s gone, and you keep your win', () => {
  const i = R.LEVELS.findIndex((L) => L.name === 'The 100-Table Banquet'), { s } = play(i, 3); assert.equal(s.phase, 'won');
  const stars = R.summary(s).stars, names = new Set(); assert.ok(!R.newRound(0).level.encore); assert.ok(R.keepPartying(s)); assert.ok(!R.keepPartying(s), 'once');
  for (let go = 0; go < 60 * 6000 && s.phase !== 'won'; go++) { assert.notEqual(s.phase, 'lost'); names.add(s.encore.name); if (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); } R.step(s, 1 / 60); R.takeEvents(s); }
  const sum = R.summary(s); assert.equal(s.why, 'partyOver'); assert.equal(sum.won, true); assert.equal(sum.stars, stars); assert.ok(sum.encores >= 3, `${sum.encores} encores`); assert.ok(names.size >= 4); console.log(sum.encores, 'encores');
});
