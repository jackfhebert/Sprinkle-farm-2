// Sugar Ants: Candy Rings (towers ride rings that turn round a planet).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { LANES, RING_HALF, SPAN, heightAt, makeOrbit, seat } from '../js/antlab/orbit.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const RINGS = R.LEVELS.findIndex((L) => L.name === 'Candy Rings');
const PAD = { top: 70, bottom: 130 };
const run = (s, secs = 400) => { for (let k = 0; k < 30 * secs && s.phase === 'wave'; k++) R.step(s, 1 / 30); };

test('Candy Rings comes after The Donut, the same on any screen', () => {
  assert.equal(RINGS, 102);
  const s = R.newRound(RINGS, { tall: true, seed: 5 });
  assert.deepEqual([s.W, s.H], [SPAN * 2, SPAN * 2]);
  assert.equal(s.path.routes.length, 2);
});

test('the lanes keep off the rings, except over the bridges', () => {
  const s = R.newRound(RINGS);
  for (const [i, rt] of s.path.routes.entries()) for (let d = 0; d < rt.length; d += 4) {
    const p = R.pointAt(s, d, i), far = Math.hypot(p.x - s.W / 2, p.y - s.H / 2);
    for (const o of s.rings) if (Math.abs(far - o.r) < RING_HALF - 2) assert.ok(heightAt(s, p.x, p.y) > 10, 'up on a bridge');
    assert.ok(far < LANES[2] + 1);
  }
});

test('towers ride round while the ants walk, and a flip turns a ring back', () => {
  const s = R.newRound(RINGS); s.sugar = 500;
  const t = R.build(s, 'lollipop', 3, 0), u = R.build(s, 'lollipop', 3, 1);
  assert.ok(t && u);
  assert.equal(R.build(s, 'lollipop', 3, 0), false, 'taken');
  assert.equal(R.build(s, 'lollipop', 11, 0), false, 'only 11 places');
  const angle = (o) => Math.atan2(o.y - s.H / 2, o.x - s.W / 2);
  const turned = (o, secs) => { const a = angle(o); for (let k = 0; k < 30 * secs; k++) R.step(s, 1 / 30); return Math.sin(angle(o) - a); };
  assert.equal(turned(t, 1), 0, 'still while you build');
  R.sendWave(s);
  assert.ok(turned(t, 1) > 0.1); assert.ok(turned(u, 1) < -0.05);
  assert.ok(R.flipRing(s, 0));
  turned(t, 1);
  assert.ok(turned(t, 1) < -0.1);
  const p = seat(s, 0, 3);
  assert.ok(Math.hypot(p.x - t.x, p.y - t.y) < 0.01, 'still in its place');
  assert.equal(R.flipRing(s, 2), false);
});

test('a tap finds the place under it, on every screen, wherever the rings are', () => {
  for (const [W, H] of [[1280, 800], [390, 844], [844, 390]]) {
    const s = R.newRound(RINGS), scene = createScene();
    s.rings[0].a = 1; s.rings[1].a = 2.2; scene.picked = 'lollipop';
    scene.draw(fakeCtx(), s, W, H, 0, PAD);
    s.rings.forEach((o, q) => { for (let i = 0; i < o.n; i++) {
      const g = seat(s, q, i), p = makeOrbit(s, W, H, PAD).project(g.x, g.y);
      assert.deepEqual(scene.toCell(p.x, p.y), [i, q]);
    } });
    assert.deepEqual(scene.toCell(3, 3), [-1, -1]);
  }
});

// (The real level is tuned for players who spend mid-wave; the simple robot plays a gentle one.)
test('the robot wins a gentle version with stars; with no towers the ants get the lot', () => {
  const s = R.newRound(RINGS, { seed: 3 });
  s.level = { ...s.level, tough: 4 };
  while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); run(s); R.takeEvents(s); }
  assert.equal(s.phase, 'won');
  assert.ok(R.summary(s).stars >= 2);
  const e = R.newRound(RINGS);
  while (e.phase === 'build') { R.sendWave(e); run(e); }
  assert.equal(e.phase, 'lost');
});

test('it draws without trouble all through a wave', () => {
  for (const [W, H] of [[1280, 800], [390, 844]]) {
    const ctx = fakeCtx(), s = R.newRound(RINGS), scene = createScene();
    scene.reset(); scene.picked = 'fizzer'; scene.hover = { c: 2, r: 1 };
    s.sugar = 300; R.autoBuild(s); s.sugar = 90; s.wave = 8; R.sendWave(s);
    for (let k = 0; k < 40; k++) {
      for (let n = 0; n < 20; n++) R.step(s, 1 / 30);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.selected = s.towers[k % s.towers.length] ?? null;
      scene.update(0.3); scene.draw(ctx, s, W, H, k * 300, PAD);
    }
    assert.deepEqual(ctx.__bad, []);
  }
});
