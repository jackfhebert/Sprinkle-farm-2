// Choc Drop, levels 41 to 50: hot and cold chocolate, soda, bubbles and belts. (Hints: choclab.test.js.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/choclab/round.js';
import * as F from '../js/choclab/fizz.js';
import * as T from '../js/choclab/toys.js';

const at = (name) => { const i = C.LEVELS.findIndex((L) => L.name === name); assert.ok(i >= 40, name); return C.newRound(i); };
const pour = (name, look = () => {}) => { const s = at(name), ev = []; C.useHint(s); C.pour(s); while (s.phase === 'pour') { C.step(s); ev.push(...C.takeEvents(s)); look(s); } return { s, ev }; };

test('cold chocolate is slow, a candle warms it, and ice you place cools it', () => {
  const { s, ev } = pour('Melt Down'), m = s.level.moulds[0]; assert.ok(ev.some((e) => e.type === 'melt')); assert.ok(s.drops.filter((d) => C.inMould(m, d)).every((d) => !d.cold));
  const fall = (cold) => { const q = at('Melt Down'); C.pour(q); q.lost = [200]; q.drops = [{ x: 1000, y: 80, vx: 0, vy: 0, c: 'milk', src: 0, cold }]; for (let n = 0; n < 60; n++) C.step(q); return q.drops[0].y; };
  assert.ok(fall(true) < fall(false) - 60); assert.ok(pour('Slowcoach').s.drops.some((d) => d.cold)); const bare = at('Slowcoach'); C.runPour(bare); assert.ok(bare.drops.every((d) => !d.cold));
});

test('a fan blows the boat along, and it sinks a bit as it fills', () => {
  const s = at('Bob the Cup'), x = T.mouldsNow(s, 0)[0].x; let low = 0; C.useHint(s); C.pour(s); while (s.phase === 'pour') { C.step(s); low = Math.max(low, s.boats[0].low); }
  const m = T.mouldsNow(s)[0]; assert.ok(m.x > x + 300); assert.ok(m.x + m.w <= s.level.moulds[0].float.x1 + 1); assert.ok(low > 20); C.again(s); assert.equal(s.boats[0].dx, 0, 'back to the start');
});

test('chocolate in the soda lifts the raft, which only then reaches the cup', () => {
  let first = null; const { s } = pour('Fizzy Lift', (r) => { if (first == null && r.drops.some((d) => C.inMould(r.level.moulds[0], d))) first = r.up; });
  assert.ok(first > 60, `up ${first} when the first drop got in`); assert.ok(Math.abs(s.up - s.level.soda.rise) < 2);
});

test('bubbles carry chocolate up and over; popping lets it go; with no pops it sails past', () => {
  const { ev } = pour('Bubble Trouble'); assert.ok(ev.filter((e) => e.type === 'burst' && e.n > 5).length >= 3);
  const s = at('Bubble Trouble'); C.useHint(s); s.auto = null; C.pour(s); assert.ok(!F.pop(s, 0, 0), 'nothing there to pop'); let most = 0; while (s.phase === 'pour') { C.step(s); for (const b of s.bubbles) most = Math.max(most, b.n); } assert.ok(most > 5 && most <= s.level.bubbles[0].hold); assert.ok(s.result.stars < 3, 'you have to pop them');
});

test('a belt carries chocolate its way, and turns round when tapped', () => {
  const s = at('Sorting Office'), b = s.level.belts[0]; C.pour(s); s.lost = [s.level.spouts[0].n]; s.drops = [{ x: 600, y: b.y0 - 20, vx: 0, vy: 0, c: 'milk', src: 0 }];
  for (let n = 0; n < 60; n++) C.step(s); const x = s.drops[0].x; assert.ok(x > 660); assert.ok(T.flip(s)); for (let n = 0; n < 60; n++) C.step(s); assert.ok(s.drops[0].x < x);
  const bare = C.runPour(at('Sorting Office')); assert.ok(bare.wrong > 80, 'all one way without you');
});
