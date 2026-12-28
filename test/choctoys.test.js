// Choc Drop's toys (levels 16 to 30): each one does its thing. (That every hint gets 3 stars is in choclab.test.js.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/choclab/round.js';
import * as T from '../js/choclab/toys.js';

const at = (name) => { const i = C.LEVELS.findIndex((L) => L.name === name); assert.ok(i >= 15, name); return C.newRound(i); };
/** Pour the hint, looking at every step. */
const pour = (name, look = () => {}) => { const s = at(name), ev = []; C.useHint(s); C.pour(s); while (s.phase === 'pour') { C.step(s); ev.push(...C.takeEvents(s)); look(s); } return { s, ev }; };

test('every toy level has something new, a short blurb, and is quick enough to watch', () => {
  const toys = ['seesaws', 'wheels', 'gates', 'jellies', 'biscuits', 'showers', 'flips', 'mix', 'moons', 'frosts', 'tilts'];
  for (const k of toys) assert.ok(C.LEVELS.slice(15).some((L) => L[k]), k);
  for (const L of C.LEVELS.slice(15)) assert.ok(L.blurb.length < 30 && L.say.length < 45, L.name);
  assert.equal(new Set(C.LEVELS.map((L) => L.name)).size, C.LEVELS.length);
});

test('the wheel turns with the chocolate, and a seesaw tips whichever end it lands on', () => {
  let most = 0; pour('The Big Wheel', (s) => { most = Math.max(most, Math.abs(s.turn[0].a)); }); assert.ok(most > 3, `turned ${most}`);
  const s = at('Seesaw Sam'), q = s.level.seesaws[0]; C.pour(s); s.lost = [200]; assert.equal(s.turn[0].a, q.start);
  const drop = (x) => { for (let n = 0; n < 150; n++) { if (n % 5 === 0) s.drops.push({ x, y: q.y - 170, vx: 0, vy: 500, c: 'milk', src: 0 }); C.step(s); } };
  drop(q.x + 140); assert.ok(s.turn[0].a > 0.2); s.drops = []; drop(q.x - 140); assert.ok(s.turn[0].a < 0, 'and back again');
  C.again(s); assert.equal(s.turn[0].a, q.start, 'back how it was');
});

test('the door opens once its cup has enough in, and not before', () => {
  let early = 0; const { ev } = pour('Open Sesame', (s) => { const g = s.level.gates[0]; if (!s.open[0]) early = Math.max(early, s.drops.filter((d) => d.x > g.x0 + 12 && d.y < g.y1).length); });
  assert.equal(ev.filter((e) => e.type === 'gate').length, 1); assert.equal(early, 0, 'nothing gets by a shut door');
});

test('the train takes its chocolate along; jelly bounces; biscuits crumble', () => {
  const { s } = pour('Choo-Choo Cup'), m = T.mouldsNow(s)[0]; assert.ok(T.rideAt(m, 0) !== T.rideAt(m, 2)); assert.ok(s.drops.filter((d) => C.inMould(m, d)).length > 150);
  let up = 0; pour('Jelly Boing', (r) => { for (const d of r.drops) up = Math.min(up, d.vy); }); assert.ok(up < -300, 'boing');
  const { ev } = pour('Crunchy Floor'); assert.equal(ev.filter((e) => e.type === 'crumble').length, 2);
});

test('the shower turns it pink, the whisk makes swirl, and the frost makes a bridge that stays put', () => {
  const pink = pour('Strawberry Shower').s; assert.ok(pink.drops.some((d) => d.c === 'pink'));
  const plain = at('Strawberry Shower'); C.runPour(plain); assert.ok(plain.drops.every((d) => d.c === 'milk'));
  assert.ok(pour('Swirly Whisk').s.drops.filter((d) => d.c === 'swirl').length > 150);
  const { s } = pour('Frosty Bridge'), ice = s.drops.filter((d) => d.ice); assert.ok(ice.length >= 8 && ice.length <= s.level.frosts[0].max); assert.ok(ice.every((d) => d.x === d.px && d.y === d.py)); assert.ok(C.tally(s).good <= s.drops.length - ice.length);
});

test('the flipper and the table are yours while it pours: "Show me" plays along till you join in', () => {
  const s = at('Flip Flop'); assert.ok(!T.flip(s), 'not before'); C.useHint(s); C.pour(s);
  for (let n = 0; n < 60; n++) C.step(s); assert.equal(s.way, 1, 'it flipped by itself');
  T.takeOver(s); for (let n = 0; n < 400; n++) C.step(s); assert.equal(s.way, 1, 'yours now'); assert.ok(T.flip(s)); assert.ok(!T.flip(s), 'one at a time'); assert.equal(s.way, 0);
  C.again(s); assert.equal(s.auto, null); assert.equal(s.way, 0);
  const t = at('Tilt the Table'); C.pour(t); T.tipTo(t, 1); for (let n = 0; n < 100; n++) C.step(t); assert.equal(t.lean, 1); assert.ok(t.drops.some((d) => d.vx > 200)); T.tipTo(t, 0); for (let n = 0; n < 60; n++) C.step(t); assert.equal(t.lean, 0);
});

test('sharing: a moflin who\'s full doesn\'t count any more; a moon pulls', () => {
  const s = at('Share It Out'), m = s.level.moulds[0]; s.drops = Array.from({ length: 150 }, (_, i) => ({ x: m.x + 20 + (i % 10) * 12, y: m.y + 20 + Math.floor(i / 10) * 8, c: 'milk' })); assert.deepEqual(C.tally(s).got, [m.want, 0, 0]); assert.equal(C.starsFor(C.tally(s).share), 0);
  const o = at('Little Moon'), q = o.level.moons[0], d = { x: q.x - 150, y: q.y, vx: 0, vy: 0, c: 'milk' }; T.pullOn(o, d); assert.ok(d.vx > 0 && d.vy === 0);
});
