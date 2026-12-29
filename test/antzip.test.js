// The Patchwork Clothesline (js/antlab/nightmaps.js): on its own, because the robot has a lot of sky to try.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { canGet, explore } from './nestrobot.js';

const H = 1 / 60, W = 11, m = N.MAPS[W];
const go = (s, keys, secs) => { const ev = []; for (let i = 0; i < secs * 60; i++) { N.step(s, keys(s), H); ev.push(...N.takeEvents(s)); } return ev; };
const ride = (i, keys) => { const s = N.newNest(null, W); s.ants = []; const [x, y] = m.tracks[i].ways[0][0]; Object.assign(s.me, { x, y, ground: true, safe: 0 }); return [go(s, keys, 6), s]; };

test('the clothesline: everything can be reached, and nowhere is a dead end', () => {
  const all = explore({ ...N.newNest(null, W).me }, ['pink'], { which: W });
  for (const k of [...m.candies.map((_, i) => `candy${i}`), 'pink', ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), k);
  assert.ok(all.got.has('notYet') || all.got.has('out')); assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
  assert.ok(all.bumps.has('beam'), 'it found an apron');
});
test('the key isn\'t behind its own door', () => {
  const [x, y] = m.lanterns[6]; assert.ok(canGet(['pink'], { ...N.newNest(null, W).me, x: x + 0.5, y }, [], { which: W })); // (the tall pole is up the zip-ropes)
});
test('zip-ropes: hold on and whoosh, tucked up under the aprons, to the far end', () => {
  m.tracks.forEach((tr, i) => {
    const [ev, s] = ride(i, () => ({ down: 1 })), [x, y] = tr.ways[0].at(-1); assert.ok(ev.some((e) => e.type === 'arrive'), `line ${i}`); assert.ok(Math.abs(s.me.x - x) < 0.5 && Math.abs(s.me.y - y) < 0.2);
    const [hit] = ride(i, () => ({})); assert.deepEqual(hit.filter((e) => e.type === 'caught').map((e) => e.by).slice(0, 1), ['beam']);
  });
});
test('jump off half-way and float down on the parachute', () => {
  const [, s] = ride(0, (q) => (q.carts[0].d > 5 ? { up: 1 } : {})); assert.equal(s.me.cart, null); assert.equal(s.caught, 0);
  const g = N.newNest(null, W); g.ants = []; Object.assign(g.me, { x: 57, y: 14, ground: false, safe: 0 }); go(g, () => ({ up: 1 }), 0.8); assert.ok(g.me.glide && g.me.vy <= N.GLIDE + 0.01);
});
