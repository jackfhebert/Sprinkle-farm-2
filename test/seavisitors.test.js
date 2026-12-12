// Sea visitors: a pirate ship, whale or octopus passes by now and then (scenery only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/game/seavisitors.js';

const box = { x0: 0, x1: 20, y0: 0, y1: 10 };
function seeded(n) {
  return () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
}

test('a visitor crosses the view from one side to the other, then is gone', () => {
  for (const [r, dir] of [[0.1, 1], [0.9, -1]]) {
    const v = S.newVisitor(1000, box, () => r);
    assert.equal(v.dir, dir);
    const a = S.visitorAt(v, 1000), b = S.visitorAt(v, 1000 + v.dur - 1);
    assert.ok(dir > 0 ? a.x < box.x0 && b.x > box.x1 : a.x > box.x1 && b.x < box.x0, 'off one side to off the other');
    assert.ok(a.y >= box.y0 && a.y <= box.y1);
    assert.equal(S.visitorAt(v, 1000 + v.dur), null);
    assert.equal(S.visitorAt(v, 999), null);
  }
});

test('visitors come along now and then: one at a time, with a gap between; every kind turns up, the legends more rarely', () => {
  const rng = seeded(3);
  let sch = S.newSchedule(0, rng);
  assert.equal(sch.visitor, null);
  assert.ok(sch.next >= S.FIRST_VISIT[0] * 1000 && sch.next <= S.FIRST_VISIT[1] * 1000);
  const kinds = new Set();
  let visits = 0, prevEnd = -Infinity;
  const count = {};
  for (let now = 0; now < 4 * 3600e3; now += 500) {
    const had = sch.visitor;
    sch = S.stepSchedule(sch, now, box, rng);
    if (sch.visitor && sch.visitor !== had) {
      visits++;
      kinds.add(sch.visitor.kind);
      count[sch.visitor.kind] = (count[sch.visitor.kind] ?? 0) + 1;
      assert.ok(now - prevEnd >= S.VISIT_GAP[0] * 1000 - 500, 'a gap between visitors');
    }
    if (had && !sch.visitor) prevEnd = now;
  }
  assert.ok(visits >= 120 && visits <= 240, `about one a minute or so, for four hours (${visits})`);
  assert.deepEqual([...kinds].sort(), [...S.VISITOR_KINDS].sort(), 'every kind turns up');
  const legends = count.kraken + count.scylla + count.charybdis;
  assert.ok(legends < visits - legends, `the sea legends are rarer (${legends} of ${visits})`);
});
