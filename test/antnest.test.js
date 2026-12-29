import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { canGet, explore } from './nestrobot.js';

const H = 1 / 60;
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs / H && !until(); i++) { N.step(s, keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, extra = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, rope: false, low: false, pogo: false, ...extra });
const alone = () => { const s = N.newNest(); s.ants = []; s.me.safe = 0; return s; };

test('every candy, key and sugar cube can be reached, and there is no getting stuck', () => {
  const start = { ...N.newNest().me };
  const shut = explore(start, []);
  assert.ok(shut.got.has('pink') && shut.got.has('blue'), 'both keys, with both doors shut');
  assert.deepEqual([...shut.got.keys()].filter((k) => k.startsWith('candy')).sort(), ['candy0', 'candy1', 'candy4', 'candy5', 'candy6', 'candy7'], 'the rest are behind doors');
  const all = explore(start, ['pink', 'blue']);
  for (let i = 0; i < N.CANDIES; i++) assert.ok(all.got.has(`candy${i}`), `candy ${i}`);
  assert.deepEqual(all.cubes, [], 'every sugar cube');
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'and the way out');
  // From the far corners (the Queen's Hall, the tiny tunnel, the pantry), you can get back to the front door.
  for (const from of ['candy8', 'candy5', 'candy3']) assert.ok(canGet(['candy0'], all.got.get(from), ['pink', 'blue']), `back from ${from}`);
});

test('jump, duck, climb and pogo', () => {
  let s = alone();
  put(s, 7, 8);
  let top = 8;
  go(s, { up: 1 }, 1, () => { top = Math.min(top, s.me.y); return false; });
  assert.ok(8 - top > 2.1 && 8 - top < 3, `jumps ${8 - top}`);
  s = alone(); put(s, 32, 12); top = 12;
  go(s, { up: 1, pogo: 1 }, 2, () => { top = Math.min(top, s.me.y); return false; });
  assert.ok(12 - top > 4 && 12 - top < 5, `pogoes ${12 - top}`);
  s = alone(); put(s, 18.5, 20);
  go(s, { left: 1 }, 2);
  assert.ok(s.me.x > 18, 'too tall for the tiny tunnel');
  go(s, { left: 1, down: 1 }, 5);
  assert.ok(s.me.x < 12, 'tiptoes through');
  s = alone(); put(s, 33.5, 12);
  go(s, { pogo: 1 }, 0.4);
  assert.ok(s.me.pogo);
  go(s, { down: 1 }, 4);
  assert.equal(s.me.y, 20);
  go(s, { up: 1 }, 4, () => s.me.y === 12 && s.me.ground);
  assert.equal(s.me.y, 12);
});

test('an ant that sees you gives chase, and touching you is only a bubble ride', () => {
  const s = N.newNest();
  s.ants = s.ants.slice(0, 1);
  const a = s.ants[0];
  s.candies[0].got = true;
  s.lantern = 0;
  Object.assign(a, { x: 14, lo: 10, dir: -1 }); put(s, 11.5, 8);
  const ev = go(s, {}, 4, () => s.me.bubble);
  assert.ok(ev.some((e) => e.type === 'spotted')); assert.ok(ev.some((e) => e.type === 'caught'));
  assert.equal(s.caught, 1);
  go(s, {}, 3);
  assert.deepEqual([s.me.x, s.me.y], [N.MAPS[0].lanterns[0][0] + 0.5, 8]);
  assert.equal(N.found(s), 1, 'and you keep your candy');
});

test('behind its back, behind a wall or behind a mushroom, it does not see you', () => {
  const s = N.newNest();
  s.ants = s.ants.slice(0, 1);
  const a = s.ants[0];
  Object.assign(a, { x: 14, lo: 14, hi: 14, dir: 1, st: 'pause', t: 99 }); put(s, 11.5, 8);
  go(s, {}, 2); assert.equal(a.see, 0, 'behind it');
  a.dir = -1; put(s, 13.5, 8);
  go(s, { down: 1 }, 2);
  assert.ok(s.me.hid); assert.equal(s.caught, 0); assert.equal(a.see, 0);
});

test('bop an ant and it goes dizzy, but not a guard with a helmet', () => {
  for (const [i, dizzy] of [[0, true], [3, false]]) {
    const s = N.newNest(), a = s.ants[i];
    s.ants = [a];
    put(s, a.x, a.y - 2.2, { ground: false, vy: 3 });
    go(s, {}, 0.25);
    assert.equal(a.st === 'dizzy', dizzy); assert.ok(s.me.vy < 0 || s.me.y < a.y - 1.4, 'boing');
    assert.equal(s.caught, 0);
  }
});

test('on the pogo, a quick tap of jump always gives a big bounce, whenever it comes', () => {
  // Tap for a moment, at every point of a little bounce (they take about half a second).
  for (let wait = 0; wait < 0.7; wait += 0.05) {
    const s = N.newNest(null); s.ants = []; put(s, 33, 12, { pogo: true });
    go(s, {}, 0.05 + wait);
    let top = 99; const low = () => { top = Math.min(top, s.me.y); return false; };
    go(s, { up: 1 }, 0.05, low); go(s, {}, 1.3, low);
    assert.ok(12 - top > 3 && 12 - top < 5, `tapped after ${wait.toFixed(2)}: ${12 - top}`);
    top = 99; go(s, {}, 0.8); go(s, {}, 1, low);
    assert.ok(12 - top < 2, 'and then back to little ones');
  }
});

test('sleepers: tiptoe past, walk into them and they wake; the pogo wakes them too', () => {
  const near = () => { const s = N.newNest(); s.ants = [s.ants[1]]; put(s, 21, 8); return s; };
  let s = near();
  go(s, { right: 1, down: 1 }, 3); assert.ok(s.me.x > 24); assert.equal(s.ants[0].st, 'sleep');
  s = near();
  assert.ok(go(s, { right: 1 }, 1).some((e) => e.type === 'woke'));
  s = near();
  assert.ok(go(s, { pogo: 1 }, 1).some((e) => e.type === 'woke'));
});

test('the Queen: crunching wakes her, tiptoeing does not, and a mushroom hides you', () => {
  let s = alone();
  put(s, 16, 34);
  assert.ok(!go(s, { right: 1, down: 1 }, 4).some((e) => e.type === 'stir'));
  s = alone(); put(s, 27, 34);
  const ev = go(s, { left: 1 }, 3, () => s.queen.awake);
  assert.ok(ev.some((e) => e.type === 'crunch')); assert.ok(s.queen.awake > 0);
  const twin = alone(); put(twin, 13.5, 34); twin.queen.awake = s.queen.awake;
  go(s, {}, 6); assert.equal(s.caught, 1);
  go(twin, { down: 1 }, 6); assert.equal(twin.caught, 0); assert.equal(twin.queen.awake, 0);
});

test('keys open doors, the chute waits for all ten, and a save brings everything back', () => {
  const s = alone();
  put(s, 42.5, 12);
  assert.ok(go(s, { right: 1 }, 1).some((e) => e.type === 'locked')); assert.ok(s.me.x < 44);
  s.keys[0].got = true;
  assert.ok(go(s, { right: 1 }, 1).some((e) => e.type === 'door')); assert.ok(s.me.x > 44);
  put(s, 10.5, 34);
  assert.ok(go(s, {}, 0.1).some((e) => e.type === 'notYet'));
  for (const c of s.candies.slice(1)) c.got = true;
  const s2 = N.newNest(JSON.parse(JSON.stringify(N.saveOf(s))));
  assert.equal(N.found(s2), 9); assert.ok(s2.doors[0].open); assert.ok(s2.keys[0].got);
  assert.doesNotThrow(() => N.newNest({ candies: 'x', lantern: 99, caught: NaN }));
  s2.candies[0].got = true; s2.ants = []; put(s2, 10.5, 34);
  const ev = go(s2, {}, 4);
  assert.ok(ev.some((e) => e.type === 'win')); assert.equal(N.summary(s2).stars, 3);
});

test('the arrow always knows somewhere to go, and never through a locked door', () => {
  const s = alone(), order = [];
  for (let i = 0; i < 20 && N.found(s) < N.CANDIES; i++) {
    const h = N.hint(s, 1e9);
    assert.ok(h, `after ${order}`);
    order.push(h.what); put(s, h.x, h.y); N.pickUp(s);
  }
  assert.equal(N.found(s), N.CANDIES);
  assert.equal(N.hint(s, 1e9).what, 'out');
});

test('floating back to a lantern is never a trap: nobody catches you in its glow', () => {
  N.MAPS[0].lanterns.forEach((_, i) => {
    const s = N.newNest({ lantern: i });
    N.goBack(s);
    for (let n = 0; n < 60 * 90; n++) N.step(s, { up: n % 200 < 60 }, 1 / 60);
    assert.equal(s.caught, 0, `lantern ${i}`);
  });
  const s = N.newNest({ lantern: 1 });
  s.me.x += N.HOME + 0.2;
  assert.equal(N.atHome(s), false, 'a step away, you are on your own again');
});

test('jumping past a lantern lights it', () => {
  const s = alone();
  put(s, 31.5, 9.8, { ground: false });
  N.step(s, {}, 1 / 60);
  assert.equal(s.lantern, 1);
});
