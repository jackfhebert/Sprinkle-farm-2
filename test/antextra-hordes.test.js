// Sugar Ants: robots play the in-between hordes (extras.js). Kept quick on purpose: only up to the two-star mark.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { EXTRAS } from '../js/antlab/extras.js';
import { mind } from '../js/antlab/bazaar.js';

const HORDES = EXTRAS.filter((L) => L.tag !== 'A');
const start = (name) => R.newRound(R.LEVELS.findIndex((L) => L.name === name), { seed: 3 });
/** Jump straight to the last wave. */
function lastWave(s) { s.wave = s.waves - 1; assert.ok(R.sendWave(s)); return s; }

for (const L of HORDES.filter((o) => o.tag === 'B')) test(`${L.name}: a robot gets through the warm-up and holds out for two stars`, () => {
  const s = start(L.name); let kinds = new Set();
  for (let t = 0, n = 0; t < 900 && s.phase !== 'won' && !(s.endT >= L.endless[0]); t += 1 / 30, n += 1) {
    if (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); } else if (s.endT != null && n % 45 === 0) R.autoBuild(s);
    if (L.drop) mind(s); R.step(s, 1 / 30); for (const a of s.ants) kinds.add(a.kind); R.takeEvents(s);
    assert.notEqual(s.phase, 'lost');
  }
  assert.ok(s.endT >= L.endless[0], `held for ${s.endT}`); assert.ok(kinds.size >= 3, [...kinds].join());
});
test('nobody ever loses a horde: when it\'s all gone, how long you lasted is what counts', () => {
  for (const L of HORDES) {
    const s = lastWave(start(L.name)); s.candies = 1; s.stolen = R.CANDIES - 1;
    for (let t = 0; t < 400 && s.phase === 'wave'; t += 1 / 20) R.step(s, 1 / 20);
    assert.equal(s.phase, 'won', L.name); assert.ok(['allGone', 'held'].includes(s.why), `${L.name}: ${s.why}`);
    const sum = R.summary(s); assert.ok(sum.stars >= 1 && sum.held > 0, L.name);
  }
});
