// A robot plays every tower level of The Cloud-Whale Observatory (the right way up, and turned on its side).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { play } from './podrobot.js';

const FIRST = R.LEVELS.findIndex((L) => L.pod);
for (let n = 0; n < 11; n++) test(`${R.LEVELS[FIRST + n].name}: can be won, but not by doing nothing`, () => {
  let won = 0; for (let seed = 1; seed <= 4; seed++) { const { s } = play(FIRST + n, seed, seed % 2 === 0); if (s.phase === 'won') won += 1; } assert.ok(won >= 2, `${won} of 4`);
  assert.equal(play(FIRST + n, 1, false, { idle: true }).s.phase, 'lost');
});
