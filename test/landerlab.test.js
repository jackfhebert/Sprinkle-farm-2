import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/landerlab/round.js';

const run = (s, secs, each = () => {}) => {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase !== 'done'; i++) { each(s); L.step(s, 1 / 60); ev.push(...L.takeEvents(s)); }
  return ev;
};
/** Put the rocket just over a pad, still. */
const over = (s, p, up = 30) => Object.assign(s.rocket, { x: p.x, y: p.h + L.ROCKET.hh + up, vx: 0, vy: 0, on: null });

test('it starts on the home pad; a puff lifts it off, and letting go it falls back', () => {
  const s = L.newRound(0, 1);
  const home = s.pads.find((p) => p.home);
  assert.equal(s.rocket.on, home);
  assert.equal(s.total, 1);
  run(s, 0.5); // no puff: stays put
  assert.equal(s.rocket.on, home);
  s.input.thrust = true;
  const ev = run(s, 0.8);
  assert.ok(ev.some((e) => e.type === 'liftoff'));
  assert.ok(s.rocket.y > home.h + L.ROCKET.hh + 20, 'it went up');
  s.input.thrust = false;
  const before = s.rocket.y;
  run(s, 5);
  assert.ok(s.rocket.on || s.rocket.y < before, 'gravity brings it down');
});

test('a gentle landing on a star pad scoops the star; a hard one is a bonk that bounces, and safe for a moment', () => {
  const s = L.newRound(0, 1);
  const star = s.pads.find((p) => p.star);
  over(s, star, 10);
  s.rocket.vy = -40;
  let ev = run(s, 1);
  assert.ok(ev.some((e) => e.type === 'land' && e.pad === star.id));
  assert.ok(ev.some((e) => e.type === 'star' && e.left === 0));
  assert.equal(star.star, false);
  assert.equal(s.got, 1);
  assert.equal(s.bonks, 0);
  // too fast
  const t = L.newRound(1, 1);
  const p = t.pads.find((q) => q.star);
  over(t, p, 4);
  t.rocket.vy = -200;
  ev = run(t, 0.1);
  assert.equal(t.bonks, 1);
  assert.ok(t.rocket.vy > 0, 'bounced up');
  assert.ok(p.star, 'no star from a bonk');
  // a second bump right away isn't counted
  over(t, p, 4);
  t.rocket.vy = -200;
  run(t, 0.1);
  assert.equal(t.bonks, 1);
  assert.equal(L.starsFor(0), 3);
  assert.equal(L.starsFor(3), 2);
  assert.equal(L.starsFor(4), 1);
});

test('with every star aboard, landing home finishes; landing home early does not', () => {
  const s = L.newRound(1, 1); // two stars
  const home = s.pads.find((p) => p.home);
  s.input.thrust = true;
  run(s, 0.3);
  s.input.thrust = false;
  over(s, home, 6);
  run(s, 1);
  assert.equal(s.phase, 'play');
  for (const p of s.pads) if (p.star) { over(s, p, 4); run(s, 0.5); }
  assert.equal(s.got, 2);
  assert.ok(L.allGot(s));
  over(s, home, 6);
  const ev = run(s, 1);
  assert.equal(s.phase, 'done');
  const done = ev.find((e) => e.type === 'done');
  assert.deepEqual([done.won, done.stars, done.got], [true, 3, 2]);
  assert.equal(L.progress(s), 1);
});

test('floating stars, rocks, the cave roof, jelly ground and sliding pads', () => {
  // floating star: fly through it
  const f = L.newRound(4, 1);
  const fs = f.floats[0];
  Object.assign(f.rocket, { x: fs.x, y: fs.h, vx: 0, vy: 0, on: null });
  f.input.thrust = true;
  run(f, 0.05);
  assert.ok(fs.got);
  // a rock bonks and pushes away
  const r = L.newRound(5, 1);
  const k = r.rocks[0];
  Object.assign(r.rocket, { x: k.x - k.r - 10, y: k.h, vx: 0, vy: 0, on: null });
  run(r, 0.05);
  assert.equal(r.bonks, 1);
  // the cave roof
  const c = L.newRound(7, 1);
  Object.assign(c.rocket, { x: 400, y: L.roofAt(c, 400) - L.ROCKET.hh - 2, vx: 0, vy: 100, on: null });
  c.input.thrust = true;
  run(c, 0.1);
  assert.equal(c.bonks, 1);
  assert.ok(c.rocket.vy < 0);
  // jelly: a hard landing just boings
  const j = L.newRound(11, 1);
  Object.assign(j.rocket, { x: 200, y: L.groundAt(j, 200) + L.ROCKET.hh + 4, vx: 0, vy: -200, on: null });
  const ev = run(j, 0.1);
  assert.ok(ev.some((e) => e.type === 'boing'));
  assert.equal(j.bonks, 0);
  // a sliding pad carries the rocket along
  const m = L.newRound(10, 1);
  const pad = m.pads.find((p) => p.move);
  run(m, 0.5);
  over(m, pad, 3);
  m.rocket.vx = pad.vx;
  run(m, 0.5);
  assert.equal(m.rocket.on, pad);
  const gap = m.rocket.x - pad.x;
  run(m, 1);
  assert.ok(Math.abs(m.rocket.x - pad.x - gap) < 2, 'rides along');
  // and lets you through from below
  const n = L.newRound(10, 1);
  const q = n.pads.find((p) => p.move);
  Object.assign(n.rocket, { x: q.x, y: q.h - 40, vx: 0, vy: 120, on: null });
  n.input.thrust = true;
  run(n, 0.6);
  assert.ok(n.rocket.y > q.h, 'came up through it');
  assert.equal(n.bonks, 0);
});

test('a robot pilot can finish every level with 2 stars or more, on a wide screen and an upright phone', () => {
  for (const w of [L.W, 560]) {
    for (const [i, lv] of L.LEVELS.entries()) {
      const s = L.newRound(i, 3, w);
      run(s, 120, L.autoplay);
      assert.equal(s.phase, 'done', `${lv.name} at ${w} not finished`);
      assert.ok(s.stars >= 2, `${lv.name} at ${w}: ${s.bonks} bonks`);
    }
  }
});

test('every level is sensible: one home pad, pads over the ground, stars to fetch', () => {
  for (const [i, lv] of L.LEVELS.entries()) {
    const s = L.newRound(i, 1);
    assert.equal(s.pads.filter((p) => p.home).length, 1, lv.name);
    assert.ok(s.total >= 1, lv.name);
    assert.ok(lv.name.length <= 16 && lv.blurb && lv.say, lv.name);
    for (const p of s.pads) {
      assert.ok(p.h >= L.groundAt(s, p.x) - 0.5, `${lv.name}: pad ${p.id} under the ground`);
      assert.ok(p.h + 60 < L.roofAt(s, p.x), `${lv.name}: pad ${p.id} too near the roof`);
      assert.ok(p.x - p.w / 2 >= 0 && p.x + p.w / 2 <= s.w, `${lv.name}: pad ${p.id} off the edge`);
    }
  }
});

test('the drawing copes with every level, every event and a phone screen', async () => {
  const { createScene, drawLander, drawStar } = await import('../js/landerlab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (const [i] of L.LEVELS.entries()) {
    const s = L.newRound(i, 2);
    scene.reset();
    for (let k = 0; k < 400; k++) {
      L.autoplay(s);
      L.step(s, 1 / 60);
      for (const e of L.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (k % 40 === 0) for (const [W, H] of [[1280, 760], [390, 844]]) scene.draw(ctx, s, W, H, k * 16, { top: 120, bottom: 100 });
    }
    s.rocket.safe = 1;
    for (const type of ['star', 'bonk', 'boing', 'land', 'liftoff', 'done']) scene.onEvent({ type, x: 100, y: 50, left: 0, bonks: 1 }, s);
    scene.update(0.1);
    scene.draw(ctx, s, 800, 600, 1000, { top: 100, bottom: 90 });
  }
  drawLander(ctx, 50, 50, 2, { puff: true, side: -1, soft: true, t: 1 });
  drawStar(ctx, 50, 50, 20, 1);
  assert.deepEqual(ctx.__bad, []);
});
