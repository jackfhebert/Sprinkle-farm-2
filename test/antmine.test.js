import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const H = 1 / 60, W = 2, m = N.MAPS[W];
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs / H && !until(); i++) { N.step(s, typeof keys === 'function' ? keys() : keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, extra = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, rope: false, low: false, pogo: false, ...extra });
const alone = () => { const s = N.newNest(null, W); s.ants = []; s.me.safe = 0; return s; };
const types = (ev) => ev.map((e) => e.type);
/** Duck whenever a beam on this cart's rails is near. */
const ducking = (s) => () => (s.me.cart != null && m.beams.some(([i, x]) => i === s.me.cart && Math.abs(s.me.x - x) < 1) ? { down: 1 } : {});

test('The Mine Carts: everything can be reached, and nowhere is a dead end', () => {
  const all = explore({ ...N.newNest(null, W).me }, ['pink', 'blue'], { which: W });
  for (let i = 0; i < N.CANDIES; i++) assert.ok(all.got.has(`candy${i}`), `candy ${i}`);
  for (let i = 1; i < m.lanterns.length; i++) assert.ok(all.got.has(`lantern${i}`), `lantern ${i}`);
  assert.ok(all.got.has('pink') && all.got.has('blue'));
  assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
  assert.ok(all.got.has('notYet') || all.got.has('out'));
});

test('no carts, no gems: climbing cannot get you everywhere', () => {
  const walk = explore({ ...N.newNest(null, W).me }, ['pink', 'blue'], { which: W, carts: false });
  for (const k of ['candy4', 'candy8', 'pink', 'blue']) assert.ok(!walk.got.has(k), k);
});

test('a cart takes you there and back, and comes when you are waiting for it', () => {
  const s = alone();
  put(s, 14, 9);
  let ev = go(s, { right: 1 }, 1, () => s.me.cart != null);
  assert.ok(types(ev).includes('aboard'));
  ev = go(s, ducking(s), 12, () => s.me.cart == null);
  assert.ok(types(ev).includes('arrive')); assert.deepEqual([s.me.x, s.me.y], [41.5, 9]);
  go(s, {}, 2); assert.equal(s.me.cart, null, 'you are off: it does not grab you again');
  put(s, 13, 9); go(s, {}, 8);
  assert.equal(s.carts[0].d, 0, 'it came to fetch you');
  s.me.off = null; put(s, 41, 9); go(s, {}, 8);
  assert.ok(s.carts[0].d > 0);
  go(s, { right: 1 }, 1, () => s.me.cart != null);
  go(s, ducking(s), 12, () => s.me.cart == null); assert.deepEqual([s.me.x, s.me.y], [14.5, 9]);
});

test('levers send the carts another way, and are remembered', () => {
  const s = alone();
  put(s, 35.5, 20);
  assert.equal(types(go(s, { right: 1 }, 0.6)).filter((t) => t === 'lever').length, 1);
  assert.deepEqual(N.newNest(JSON.parse(JSON.stringify(N.saveOf(s))), W).levers, { red: 0, green: 1 });
  put(s, 14.5, 9);
  go(s, ducking(s), 12, () => s.me.cart == null && s.t > 4);
  assert.deepEqual([s.me.x, s.me.y], [42, 14], 'the Secret Seam');
});

test('duck under the beams, or it is back to a lantern (and nobody caught you)', () => {
  const s = alone();
  put(s, 14.5, 9);
  const ev = go(s, {}, 12, () => s.me.bubble);
  assert.equal(ev.find((e) => e.type === 'caught')?.by, 'beam'); assert.equal(s.caught, 0);
});

test('the broken bridge: jump into the other cart in time, or float back to try again', () => {
  let s = alone(), jumped = false;
  put(s, 52.5, 28);
  const ev = go(s, () => {
    if (s.me.cart === 2 && s.carts[3].st === 'go' && s.carts[2].d > 14) { jumped = true; return { up: 1 }; }
    if (jumped && s.me.cart == null && s.me.vy < 0) return { up: 1, left: 1 };
    if (jumped && s.me.cart == null) return { left: 1 };
    return ducking(s)();
  }, 14, () => s.me.cart === 3 || s.me.bubble);
  assert.equal(s.me.cart, 3, types(ev).join());
  go(s, ducking(s), 6, () => s.me.cart == null); assert.deepEqual([s.me.x, s.me.y, Boolean(s.me.bubble)], [20.5, 25, false]);
  s = alone(); put(s, 52.5, 28);
  const bump = go(s, {}, 12, () => s.me.bubble);
  assert.equal(bump.find((e) => e.type === 'caught').by, 'crash'); assert.equal(s.caught, 0);
  go(s, {}, 4); put(s, 52.5, 28); s.me.off = null; go(s, {}, 1.5);
  assert.equal(s.carts[2].st, 'go', 'the cart is there again');
});
