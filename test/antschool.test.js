import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const H = 1 / 60, W = 1;
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs / H && !until(); i++) { N.step(s, keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, extra = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, rope: false, low: false, pogo: false, ...extra });
const alone = () => { const s = N.newNest(null, W); s.ants = []; s.me.safe = 0; return s; };
const types = (ev) => ev.map((e) => e.type);

test('The Ant School: everything can be reached, and nowhere is a dead end', () => {
  const start = { ...N.newNest(null, W).me }, m = N.MAPS[W];
  const shut = explore(start, [], { which: W });
  assert.ok(shut.got.has('pink') && !shut.got.has('blue'));
  assert.deepEqual([...shut.got.keys()].filter((k) => k.startsWith('candy')).sort(), ['candy0', 'candy1', 'candy4', 'candy5'], 'the rest are behind doors');
  const pink = explore(start, ['pink'], { which: W });
  assert.ok(pink.got.has('blue')); assert.ok(!pink.got.has('candy9'));
  const all = explore(start, ['pink', 'blue'], { which: W });
  for (let i = 0; i < N.CANDIES; i++) assert.ok(all.got.has(`candy${i}`), `candy ${i}`);
  for (let i = 1; i < m.lanterns.length; i++) assert.ok(all.got.has(`lantern${i}`), `lantern ${i}`);
  assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
  assert.ok(all.got.has('notYet') || all.got.has('out'));
});

test('a costume from the peg: ants think you are one of them, till you jump', () => {
  const s = N.newNest(null, W), a = s.ants[0];
  s.ants = [a];
  put(s, 7, 8); a.lo = 12; a.hi = 13; a.x = 12.5; a.dir = -1;
  const ev = go(s, { right: 1 }, 6, () => s.me.x > 15);
  assert.ok(types(ev).includes('dressed')); assert.ok(types(ev).includes('hello')); assert.ok(!types(ev).includes('spotted'));
  assert.equal(s.caught, 0); assert.ok(s.me.dressed);
  assert.ok(types(go(s, { up: 1 }, 0.2)).includes('undressed')); assert.equal(s.me.dressed, false);
});

test('only ants get in through a gate, and anybody can come out', () => {
  const s = alone();
  put(s, 16.5, 8);
  assert.ok(types(go(s, { right: 1 }, 1)).includes('antsOnly')); assert.ok(s.me.x < 18);
  s.me.dressed = true;
  go(s, { right: 1 }, 1.5); assert.ok(s.me.x > 19, 'in costume');
  s.me.dressed = false;
  go(s, { left: 1 }, 1.5); assert.ok(s.me.x < 17, 'and out again without');
});

test('a teacher sees through a costume that stands still, but not one that marches', () => {
  const near = () => { const s = N.newNest(null, W), a = s.ants.find((q) => q.kind === 'teacher'); s.ants = [a]; Object.assign(a, { x: 41, lo: 41, hi: 41, dir: -1, st: 'pause', t: 99 }); put(s, 37.8, 8, { dressed: true }); return s; };
  let s = near();
  const ev = go(s, {}, 4, () => s.me.bubble);
  assert.ok(types(ev).includes('hmm')); assert.ok(types(ev).includes('spotted'));
  assert.ok(types(ev).indexOf('hmm') < types(ev).indexOf('spotted'), 'a warning first');
  s = near();
  assert.ok(!types(go(s, { right: 1 }, 2)).includes('spotted')); assert.ok(s.me.x > 42);
});

test('a costume does not fit through the tiny tunnel', () => {
  const s = alone();
  put(s, 19.5, 20, { dressed: true });
  go(s, { left: 1 }, 2); assert.ok(s.me.x > 18 && s.me.dressed);
  go(s, { left: 1, down: 1 }, 3); assert.ok(s.me.x < 15); assert.equal(s.me.dressed, false);
});

test('every place has lanterns to be safe at, no first save breaks, and it can be finished', () => {
  for (let which = 1; which < N.MAPS.length; which++) N.MAPS[which].lanterns.forEach((_, i) => {
    const s = N.newNest({ lantern: i }, which);
    N.goBack(s);
    for (let n = 0; n < 60 * 60; n++) N.step(s, { up: n % 200 < 60 }, H);
    assert.equal(s.caught, 0, `${s.map.name} lantern ${i}`);
    assert.ok(Math.abs(s.me.x - s.map.lanterns[i][0] - 0.5) < 0.1 && s.me.y > s.map.lanterns[i][1] - (s.map.den && s.map.movers ? 9 : 5), `${s.map.name} lantern ${i}: stays put`); // (a friendly dinosaur might lift him up a bit)
  });
  const s = alone();
  for (const c of s.candies) c.got = true;
  const s2 = N.newNest(JSON.parse(JSON.stringify(N.saveOf(s))), W);
  s2.ants = []; put(s2, s2.map.chute.x + 0.5, s2.map.chute.y);
  assert.ok(types(go(s2, {}, 4)).includes('win'));
});
