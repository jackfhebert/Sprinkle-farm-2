import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { antWord, callOut } from '../js/antlab/names.js';

test('every kind of ant is called out by its own name', () => {
  const s = R.newRound(0);
  const words = Object.keys(R.ANTS).map(antWord);
  assert.equal(new Set(words).size, words.length, 'no two kinds share a word');
  for (const kind of Object.keys(R.ANTS)) for (const first of [true, false]) for (const open of [true, false]) {
    const { text, ms } = callOut({ ...s, open }, kind, first);
    assert.ok(ms > 0);
    assert.ok(!/undefined/.test(text), text);
    // The name is in there, and nobody else's name comes first.
    const name = R.ANTS[kind].name.toLowerCase();
    assert.ok(text.toLowerCase().replace(/^the /, '').startsWith(name), `${kind}: ${text}`);
  }
});

test('the next-wave line lists exactly the ants that come out', () => {
  R.LEVELS.forEach((L, i) => {
    if (L.raid) return;
    L.waves.forEach((_, w) => {
      const s = R.newRound(i, { seed: 1 }); s.wave = w;
      const say = Object.fromEntries(R.nextWave(s).map((g) => [g.kind, g.count])), out = {};
      R.sendWave(s);
      for (const q of s.queue) out[q.kind] = (out[q.kind] ?? 0) + 1;
      assert.deepEqual(out, say, `${L.name}, wave ${w + 1}`);
    });
  });
});
