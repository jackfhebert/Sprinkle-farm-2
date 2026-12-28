// Choc Drop, levels 31 to 40: toys you place, a sleepy moflin, scales and spoons. (Hints: choclab.test.js.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/choclab/round.js';
import * as K from '../js/choclab/tricks.js';
import * as T from '../js/choclab/toys.js';

const at = (name) => { const i = C.LEVELS.findIndex((L) => L.name === name); assert.ok(i >= 30, name); return C.newRound(i); };
const pour = (name, look = () => {}) => { const s = at(name), ev = []; C.useHint(s); C.pour(s); while (s.phase === 'pour') { C.step(s); ev.push(...C.takeEvents(s)); look(s); } return { s, ev }; };

test('your own toys: only what\'s in the kit, only so many, and they stay what they are when moved', () => {
  const s = at('Toy Box'); assert.ok(C.placePlank(s, 0, 300, 300, 0, 'fan')); assert.ok(!C.placePlank(s, 1, 300, 300, 0, 'fan'), 'just the one fan');
  assert.ok(C.placePlank(s, 0, 400, 300, 1)); assert.equal(s.planks[0].kind, 'fan'); assert.ok(C.placePlank(s, 1, 600, 300, 0, 'magnet')); assert.ok(!C.placePlank(s, 2, 600, 300, 0, 'jelly'), 'any two');
  C.removePlank(s, 0); assert.equal(K.kitLeft(s, 'fan'), 1); assert.ok(!C.placePlank(at('Fan Club'), 0, 300, 300, 0, 'plank'), 'no planks here'); assert.ok(!C.placePlank(C.newRound(0), 0, 300, 300, 0, 'jelly'));
  for (const L of C.LEVELS) if (L.kit) { const n = {}; for (const p of L.hint.planks) n[K.kindOf(p)] = (n[K.kindOf(p)] ?? 0) + 1; for (const k in n) assert.ok(n[k] <= (L.kit[k] ?? 0), `${L.name}: ${k}`); }
});

test('a fan blows the way it points, and a magnet pulls but lets go', () => {
  const s = at('Toy Box'), d = (x, y) => ({ x, y, vx: 0, vy: 0, c: 'milk' }); C.placePlank(s, 0, 400, 300, 0, 'fan');
  const front = d(500, 300), back = d(300, 300); K.kitPull(s, front); K.kitPull(s, back); assert.ok(front.vx > 0); assert.equal(back.vx, 0);
  C.placePlank(s, 0, 400, 300, Math.PI, 'fan'); const now = d(300, 300); K.kitPull(s, now); assert.ok(now.vx < 0, 'turned round');
  C.removePlank(s, 0); C.placePlank(s, 0, 400, 300, 0, 'magnet'); const n = d(500, 300), stuck = d(400, 332); K.kitPull(s, n); K.kitPull(s, stuck); assert.ok(n.vx < 0); assert.ok(-stuck.vy < C.GRAVITY * C.DT, 'nothing sticks underneath');
});

test('the sleepy moflin: left alone he sleeps, dripped on he rolls over, once', () => {
  assert.equal(pour('Shh!').s.naps[0].roll, 0); const { s, ev } = pour('Rollover'); assert.equal(ev.filter((e) => e.type === 'rollover').length, 1); assert.equal(s.naps[0].roll, 1);
  const q = s.level.sleepers[0]; assert.deepEqual([K.sleeperNow(q, s.naps[0]).x, K.sleeperNow(q, s.naps[0]).y], [q.to.x, q.to.y]); C.again(s); assert.equal(s.naps[0].roll, 0, 'back to bed');
});

test('scales: the heavy cup sinks and the other rises; the lift goes up with the weight', () => {
  const s = at('Fair Scales'); C.pour(s); s.lost = [s.level.spouts[0].n]; const [a, b] = T.mouldsNow(s); s.drops = Array.from({ length: 60 }, (_, i) => ({ x: a.x + 20 + (i % 10) * 13, y: a.y + 30 + Math.floor(i / 10) * 13, vx: 0, vy: 0, c: 'milk', src: 0 }));
  for (let n = 0; n < 60; n++) C.step(s); const [a2, b2] = T.mouldsNow(s); assert.ok(a2.y > a.y + 20 && b2.y < b.y - 20); assert.ok(s.drops.filter((d) => C.inMould(a2, d)).length > 50, 'and it keeps its chocolate');
  let last = 0; const { s: u, ev } = pour('Up You Go', (r) => { last = Math.max(last, r.lifted[0]); }); assert.ok(last > 0.3); assert.equal(ev.filter((e) => e.type === 'lift').length, 1); assert.ok(u.result.stars === 3);
});

test('the spoon fills, flings, and comes back for more', () => {
  const { s, ev } = pour('Spoonful'); assert.ok(ev.filter((e) => e.type === 'twang').length >= 3); assert.equal(s.spoon[0].n, 0, 'none left behind');
  const p = pour('Pass It On').s; assert.ok(p.spoon.every((q) => q.shots >= 2));
});
