import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/balloonlab/round.js';

const run = (s, secs, each = () => {}) => {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase !== 'done'; i++) { each(s); B.step(s, 1 / 60); ev.push(...B.takeEvents(s)); }
  return ev;
};

test('a lace pops a balloon, which splits in two smaller ones; the smallest drop candy', () => {
  const s = B.newRound(1, 1); // one size-2 balloon
  const b = s.balloons[0];
  b.x = s.farmer.x; b.y = 200; b.vy = 0; b.vx = 0;
  s.farmer.safe = 99;
  assert.ok(B.fire(s));
  assert.ok(!B.fire(s), 'one lace at a time');
  const ev = run(s, 1);
  const pop = ev.find((e) => e.type === 'pop');
  assert.equal(pop.size, 2);
  assert.equal(s.balloons.length, 2);
  assert.ok(s.balloons.every((x) => x.size === 1));
  assert.ok(s.balloons[0].vx * s.balloons[1].vx < 0, 'they fly apart');
  // pop a smallest one: candy falls and the farmer can catch it
  const t = B.newRound(0, 1);
  t.balloons[0].size = 0; t.total = 1;
  Object.assign(t.balloons[0], { x: t.farmer.x, y: 150, vx: 0, vy: 0 });
  t.farmer.safe = 99;
  B.fire(t);
  const ev2 = run(t, 3);
  assert.ok(ev2.some((e) => e.type === 'pop' && e.size === 0));
  assert.ok(ev2.some((e) => e.type === 'catch'));
  assert.equal(t.phase, 'done');
});

test('a bump makes the farmer dizzy, not lose; then safe for a moment', () => {
  const s = B.newRound(0, 1);
  s.farmer.safe = 0;
  Object.assign(s.balloons[0], { x: s.farmer.x, y: 30, vx: 0, vy: -10 });
  const ev = run(s, 0.1);
  assert.ok(ev.some((e) => e.type === 'bump'));
  assert.equal(s.bumps, 1);
  assert.equal(s.phase, 'play');
  assert.ok(!B.fire(s), 'too dizzy to fire');
  Object.assign(s.balloons[0], { x: s.farmer.x, y: 30, vx: 0, vy: -10 });
  run(s, 0.1);
  assert.equal(s.bumps, 1, 'safe right after a bump');
  assert.equal(B.starsFor(0), 3);
  assert.equal(B.starsFor(3), 2);
  assert.equal(B.starsFor(4), 1);
});

test('tap to walk: the farmer walks to the spot and fires there', () => {
  const s = B.newRound(0, 1);
  s.balloons[0].y = 400;
  s.input.target = 120;
  s.input.fire = true;
  const ev = run(s, 2);
  assert.equal(s.farmer.x, 120);
  assert.ok(ev.some((e) => e.type === 'fire' && e.x === 120));
});

test('shelves stop laces; sticky laces hang; a rainbow balloon freezes the rest', () => {
  const sh = B.newRound(4, 1);
  const shelf = sh.shelves[0];
  Object.assign(sh.balloons[0], { x: 40, y: 450, vx: 0 });
  sh.farmer.x = shelf.x + shelf.w / 2;
  sh.farmer.safe = 99;
  B.fire(sh);
  for (let i = 0; i < 60; i++) B.step(sh, 1 / 60);
  assert.equal(sh.laces.length, 0, 'the lace stopped at the shelf');
  const st = B.newRound(10, 1);
  st.balloons.forEach((b) => { b.x = 50; b.y = 450; });
  st.farmer.x = 700;
  B.fire(st);
  for (let i = 0; i < 50; i++) B.step(st, 1 / 60);
  assert.equal(st.laces.length, 1);
  assert.ok(st.laces[0].stuck > 0, 'it hangs from the sky');
  const rb = B.newRound(13, 1);
  const r = rb.balloons.find((b) => b.rainbow);
  Object.assign(r, { x: rb.farmer.x, y: 160, vx: 0, vy: 0 });
  rb.farmer.safe = 99;
  B.fire(rb);
  const ev = run(rb, 0.5);
  assert.ok(ev.some((e) => e.type === 'freeze'));
  assert.ok(rb.freeze > 0);
  const where = rb.balloons.map((b) => [b.x, b.y]);
  B.step(rb, 1 / 60);
  assert.deepEqual(rb.balloons.map((b) => [b.x, b.y]), where, 'frozen balloons stay put');
});

test('every level: a robot player pops them all, nearly unbumped', () => {
  assert.equal(B.LEVELS.length, 15);
  for (const [i, L] of B.LEVELS.entries()) {
    assert.ok(L.blurb.length < 30 && L.say, L.name);
    for (const seed of [1, 2, 3]) {
      const s = B.newRound(i, seed);
      let done = null;
      const ev = run(s, 180, B.autoplay);
      done = ev.find((e) => e.type === 'done');
      assert.ok(done, `${L.name} seed ${seed}: ${s.popped}/${s.total}`);
      assert.equal(s.popped, s.total);
      assert.ok(done.stars >= 2, `${L.name} seed ${seed}: ${s.bumps} bumps`);
    }
    // a phone held upright: a narrower field, still everything in it and still clearable
    const p = B.newRound(i, 1, 560);
    assert.equal(p.w, 560);
    assert.ok(p.balloons.every((b) => b.x > 0 && b.x < 560) && p.shelves.every((sh) => sh.x >= 0 && sh.x + sh.w <= 560));
    run(p, 180, B.autoplay);
    assert.equal(p.phase, 'done', `${L.name} on a phone`);
  }
});

test('the drawing copes with every level, every event and a phone screen', async () => {
  const { createScene, drawBalloon, drawCandy } = await import('../js/balloonlab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (const [i] of B.LEVELS.entries()) {
    const s = B.newRound(i, 2);
    scene.reset();
    s.input.target = 300;
    for (let k = 0; k < 400; k++) {
      B.autoplay(s);
      B.step(s, 1 / 60);
      for (const e of B.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (k % 40 === 0) for (const [W, H] of [[1280, 760], [390, 844]]) scene.draw(ctx, s, W, H, k * 16, { top: 120, bottom: 10 });
    }
    s.farmer.dizzy = 1; s.freeze = 1;
    for (const type of ['catch', 'tidy', 'bump', 'done']) scene.onEvent({ type, x: 100, y: 50, kind: 2, bumps: 1 }, s);
    scene.update(0.1);
    scene.draw(ctx, s, 800, 600, 3000, { top: 110, bottom: 10 });
  }
  for (const opts of [{}, { drift: true }, { rainbow: true, frozen: true, candy: 3 }]) drawBalloon(ctx, 50, 50, 30, opts);
  drawCandy(ctx, 4, 10, 10, 8);
  assert.deepEqual(ctx.__bad, []);
});
