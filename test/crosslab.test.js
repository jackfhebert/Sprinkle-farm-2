import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/crosslab/round.js';

const run = (s, secs, robot = false) => {
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) { if (robot && n % 3 === 0) C.autoplay(s); C.step(s, 1 / 60); }
};
const finishHop = (s) => C.step(s, C.HOP_SECS + 1e-6);
/** A bare level for poking at: the given lanes, homes at 2, 6 and 10. */
const custom = (lanes, homes = [2, 6, 10]) => {
  const s = C.newRound(0);
  s.level = { ...s.level, lanes, homes };
  s.rows = C.rowsOf(s.level);
  s.homes = homes.map((x, i) => ({ x, veg: C.VEGGIES[i], eaten: false }));
  s.treats = [];
  s.x = 6; s.y = s.rows.length - 1;
  return s;
};

test('fifteen levels, each with a garden at the top, a bank under it and a start at the bottom', () => {
  assert.equal(C.LEVELS.length, 15);
  for (const L of C.LEVELS) {
    const rows = C.rowsOf(L);
    assert.equal(rows[0].t, 'garden', L.name);
    assert.equal(rows[1].t, 'grass', `${L.name}: a bank to line up on`);
    assert.ok(rows.at(-1).start, L.name);
    for (const h of L.homes) assert.ok(h >= 0 && h < C.W, L.name);
    for (const r of L.lanes) if (r.t !== 'grass') assert.ok(r.len > 0 && r.gap > 0 && (r.v !== 0 || r.wob > 0), L.name);
  }
});

test('a robot player gets the snail to every veggie on every level', () => {
  for (let i = 0; i < C.LEVELS.length; i++) {
    for (const wait of [0, 1.1, 2.3]) {
      const s = C.newRound(i);
      run(s, wait);
      run(s, 600, true);
      assert.ok(s.result?.won, `${C.LEVELS[i].name} (wait ${wait}): ${s.homes.filter((h) => h.eaten).length} eaten`);
      assert.ok(s.result.lives >= 2, `${C.LEVELS[i].name} (wait ${wait}): ${s.result.lives} tries left`);
      assert.equal(s.result.eaten, C.LEVELS[i].homes.length);
    }
  }
});

test('hops are one square, and a press mid-hop waits its turn', () => {
  const s = custom([{ t: 'grass' }, { t: 'grass' }]);
  const y0 = s.y;
  assert.ok(C.hop(s, 'up'));
  assert.equal(s.y, y0 - 1);
  C.hop(s, 'left');
  assert.equal(s.x, 6, 'still mid-hop');
  finishHop(s);
  assert.equal(s.x, 5);
  finishHop(s);
  assert.ok(!C.hop(s, 'down') || s.y === y0, 'can hop back down');
  // Not off the bottom or the sides.
  const b = custom([{ t: 'grass' }]);
  assert.equal(C.hop(b, 'down'), false);
  b.x = 0;
  assert.equal(C.hop(b, 'left'), false);
});

test('wobbly lanes speed up, slow down and can swing back and forth; riders go with them', () => {
  const lane = { t: 'syrup', v: 0, len: 3, gap: 3, kind: 'cookie', wob: 2, per: 4 };
  assert.equal(C.shift(lane, 0), 0);
  assert.ok(Math.abs(C.shift(lane, 1) - 2) < 1e-9, 'a quarter swing: 2 cells along');
  assert.ok(C.speedAt(lane, 0) > 0 && C.speedAt(lane, 2) < 0, 'there and back');
  // The speed is how fast things really move.
  const a = C.objectsAt(lane, 0.5)[0].x, b = C.objectsAt(lane, 0.5001)[0].x;
  assert.ok(Math.abs((b - a) / 0.0001 - C.speedAt(lane, 0.5)) < 1e-3);
  // A snail riding a swinging cookie moves with it.
  const s = custom([lane]);
  const o = C.objectsAt(lane, s.t).find((q) => q.x > 1 && q.x < 8);
  s.y = 2; s.x = o.x + 1;
  const x0 = s.x;
  for (let k = 0; k < 30; k++) C.step(s, 0.5 / 30);
  assert.equal(s.phase, 'play');
  assert.ok(Math.abs(s.x - x0 - (C.shift(lane, 0.5) - C.shift(lane, 0))) < 0.05);
  // Plain lanes keep their steady speed.
  assert.equal(C.speedAt({ v: 1.5 }, 3), 1.5);
});

test('jelly trampolines bounce the snail up two rows', () => {
  const i = C.LEVELS.findIndex((L) => L.name === 'Boing Boing');
  const s = C.newRound(i);
  const y = s.rows.findIndex((r, k) => r.pads && k > 0 && s.rows[k - 2]?.t === 'grass');
  assert.ok(y > 0, 'pads with grass two rows up');
  const px = s.rows[y].pads[0];
  s.x = px; s.y = y + 1; // grass? put him just below and hop up onto it
  s.rows = s.rows.map((r, k) => (k === y + 1 ? { t: 'grass' } : r));
  assert.ok(C.hop(s, 'up'));
  const ev = [];
  for (let k = 0; k < 30; k++) { C.step(s, 1 / 60); ev.push(...C.takeEvents(s)); }
  const b = ev.find((e) => e.type === 'boing');
  assert.ok(b, 'boing');
  assert.equal(b.to, y - 2);
  assert.equal(s.y, y - 2);
  assert.equal(s.phase, 'play');
  // He doesn't bounce again on landing on plain grass.
  for (let k = 0; k < 30; k++) { C.step(s, 1 / 60); ev.push(...C.takeEvents(s)); }
  assert.equal(ev.filter((e) => e.type === 'boing').length, 1);
});

test('dancing veggies slide along the garden; hop up when one is right above', () => {
  const i = C.LEVELS.findIndex((L) => L.garden);
  const s = C.newRound(i);
  const h = s.homes[0];
  assert.equal(C.homeX(s, h, 0), h.x);
  assert.ok(Math.abs(C.homeX(s, h, 2) - (h.x + 2 * s.level.garden)) < 1e-9);
  assert.ok(C.homeX(s, h, 1000) >= 0 && C.homeX(s, h, 1000) < C.W, 'wraps round');
  // On the bank: a bump where there's no veggie, a yum where there is.
  s.y = 1;
  s.t = 0.01;
  const empty = [...Array(C.W).keys()].find((x) => !s.homes.some((q) => Math.round(C.homeX(s, q)) % C.W === x));
  s.x = empty;
  assert.equal(C.hop(s, 'up'), false);
  s.x = Math.round(C.homeX(s, h)) % C.W;
  assert.ok(C.hop(s, 'up'));
  assert.equal(h.eaten, true);
});

test('the garden only lets him into a veggie he has not eaten', () => {
  const s = custom([{ t: 'grass' }]);
  s.y = 1; s.x = 5;
  assert.equal(C.hop(s, 'up'), false, 'a hedge');
  assert.ok(C.takeEvents(s).some((e) => e.type === 'bump'));
  s.x = 6;
  assert.ok(C.hop(s, 'up'));
  assert.equal(s.homes[1].eaten, true);
  assert.equal(s.phase, 'yum');
  run(s, 1.2);
  assert.equal(s.phase, 'play');
  assert.equal(s.y, s.rows.length - 1, 'back to the start');
  s.y = 1; s.x = 6;
  assert.equal(C.hop(s, 'up'), false, 'already eaten');
});

test('eating every veggie wins, with stars for tries left', () => {
  const s = custom([{ t: 'grass' }]);
  for (const x of [2, 6, 10]) {
    s.phase = 'play'; s.y = 1; s.x = x; s.hopT = 0;
    C.hop(s, 'up');
  }
  assert.equal(s.phase, 'done');
  assert.deepEqual({ won: s.result.won, stars: s.result.stars }, { won: true, stars: 3 });
  assert.equal(C.starsFor(1), 1);
});

test('a cart costs a try and sends him back, keeping the veggies he ate', () => {
  const s = custom([{ t: 'grass' }, { t: 'road', v: 1, len: 2, gap: 4, kind: 'cart' }]);
  s.homes[0].eaten = true;
  // Stand in the road right where a cart is.
  const cart = C.objectsAt(s.rows[2], s.t).find((o) => o.x > 0 && o.x < C.W - 2);
  s.y = 2; s.x = Math.round(cart.x);
  C.step(s, 1 / 60);
  assert.equal(s.lives, C.LIVES - 1);
  assert.equal(s.phase, 'ouch');
  assert.ok(C.takeEvents(s).some((e) => e.type === 'ouch' && e.why === 'cart'));
  run(s, C.OUCH_SECS + 0.1);
  assert.equal(s.phase, 'play');
  assert.equal(s.y, s.rows.length - 1);
  assert.equal(s.homes[0].eaten, true);
});

test('the syrup: ride a cookie, fall in without one, off the edge costs a try', () => {
  const lane = { t: 'syrup', v: 1, len: 4, gap: 3, kind: 'cookie', dive: 0 };
  const s = custom([{ t: 'grass' }, lane]);
  const o = C.objectsAt(lane, s.t).find((c) => c.x > 0 && c.x < 6);
  s.y = 2; s.x = o.x + 1;
  const x0 = s.x;
  C.step(s, 0.5);
  assert.equal(s.phase, 'play');
  assert.ok(Math.abs(s.x - (x0 + 0.5)) < 1e-6, 'carried along');
  // Ride on to the edge.
  run(s, 12);
  assert.equal(s.lives, C.LIVES - 1);
  // In the gap between cookies.
  const g = custom([{ t: 'grass' }, lane]);
  const c = C.objectsAt(lane, g.t).find((c) => c.x > 0 && c.x < 6);
  g.y = 2; g.x = c.x + c.len + 1;
  C.step(g, 1 / 60);
  assert.equal(g.lives, C.LIVES - 1);
  assert.ok(C.takeEvents(g).some((e) => e.why === 'syrup'));
});

test('gummy turtles dip under now and then', () => {
  const lane = { t: 'syrup', v: 1, len: 3, gap: 3, kind: 'turtle', dive: 5 };
  let under = 0, sinking = 0;
  for (let t = 0; t < 10; t += 0.05) for (const o of C.objectsAt(lane, t)) { if (o.under) under++; else if (o.sinking > 0) sinking++; }
  assert.ok(under > 0 && sinking > 0, 'they sink (with a warning) and go under');
});

test('three bumps and the try is over (nothing lost, just try again)', () => {
  const s = custom([{ t: 'grass' }, { t: 'road', v: 1, len: 12, gap: 1, kind: 'truck' }]);
  for (let i = 0; i < 3; i++) {
    s.phase = 'play';
    s.y = 2;
    s.x = [...Array(C.W).keys()].find((x) => C.check(s, x, 2, s.t + 1 / 60).bad);
    C.step(s, 1 / 60);
  }
  assert.equal(s.phase, 'done');
  assert.equal(s.result.won, false);
  assert.equal(s.result.stars, 0);
});

test('standing still next to candy, he nibbles it up', () => {
  const s = custom([{ t: 'grass' }]);
  s.treats = [{ x: 7, y: s.y, kind: 1, bite: 0 }];
  assert.ok(C.treatNear(s), 'candy in reach');
  run(s, C.MUNCH_AFTER - 0.5);
  assert.equal(s.treats[0].bite, 0, 'not yet');
  run(s, 1.5);
  assert.ok(s.treats[0].bite > 0, 'nibbling');
  run(s, C.NIBBLE_SECS + 0.5);
  assert.equal(s.treats.length, 0, 'all gone');
  assert.ok(C.takeEvents(s).some((e) => e.type === 'nibbled'));
  // Hopping stops it.
  const m = custom([{ t: 'grass' }]);
  m.treats = [{ x: 9, y: 1, kind: 0, bite: 0 }];
  assert.equal(C.treatNear(m), null, 'too far away');
});

test('the drawing copes with every level, mid-hop, bumped and munching', async () => {
  const { createScene } = await import('../js/crosslab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  for (let i = 0; i < C.LEVELS.length; i++) {
    const s = C.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 70, bottom: 16 });
    for (let n = 0; n < 400 && s.phase !== 'done'; n++) {
      if (n > 240 && n % 3 === 0) C.autoplay(s);
      C.step(s, 1 / 60);
      for (const e of C.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60, s);
      if (n % 20 === 0) scene.draw(ctx, s, n % 40 ? 390 : 1280, 800, 1000 + n * 16, { top: 64, bottom: 180 });
    }
    s.phase = 'ouch';
    scene.onEvent({ type: 'ouch', why: 'cart', x: s.x, y: s.y, lives: 2 }, s);
    scene.draw(ctx, s, 1280, 800, 9000, {});
    s.phase = 'done';
    scene.onEvent({ type: 'done', won: true }, s);
    scene.update(0.5, s);
    scene.draw(ctx, s, 1280, 800, 9500, {});
  }
  assert.deepEqual(ctx.__bad, []);
});
