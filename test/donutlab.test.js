import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/donutlab/round.js';

const run = (s, secs, each = () => {}) => {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase !== 'done'; i++) { each(s); D.step(s, 1 / 60); ev.push(...D.takeEvents(s)); }
  return ev;
};
/** A donut hanging still at (x, y). */
const still = (s, x, y, o = {}) => {
  const d = { id: s.nextId++, x, y, bx: x, vx: 0, vy: 0, r: 20, hp: 1, giant: false, hole: false, part: false, split: 0, zig: 0, phase: 0, safe: 0, t: 0, colour: 0, ...o };
  s.donuts.push(d);
  return d;
};

test('a tap fires a rocket from the nearest tower; it flies there and puffs', () => {
  const s = D.newRound(3, 1); // three towers
  assert.equal(s.towers.length, 3);
  assert.equal(s.patches.length, 6);
  s.next = 99; // no donuts
  assert.ok(D.fire(s, 60, 200));
  assert.equal(s.shots[0].tower, 0, 'the left tower, nearest the tap');
  const ev = run(s, 1.5);
  assert.ok(ev.some((e) => e.type === 'burst' && e.x === 60 && e.y === 200));
  assert.equal(s.shots.length, 0);
  // a tower has room for only so many rockets at once
  const t = D.newRound(0, 1);
  t.next = 99;
  let n = 0;
  for (let i = 0; i < 10; i++) { if (D.fire(t, 400, 60)) n++; t.towers[0].cool = 0; }
  assert.equal(n, D.MAX_SHOTS);
});

test('a puff pops a donut it touches, and the popped donut puffs too (a combo)', () => {
  const s = D.newRound(0, 1);
  s.next = 99;
  still(s, 350, 200); // at the edge of the rocket's puff
  still(s, 394, 200); // out of its reach, but the first donut's own puff gets it
  D.fire(s, 300, 200);
  const ev = run(s, 2);
  const pops = ev.filter((e) => e.type === 'pop');
  assert.equal(pops.length, 2);
  assert.deepEqual(pops.map((e) => e.combo), [1, 2]);
  assert.equal(s.popped, 2);
  assert.equal(s.best, 2);
});

test('a giant donut takes three puffs, shrinking each time', () => {
  const s = D.newRound(10, 1);
  s.next = 99;
  const g = still(s, 400, 200, { giant: true, hp: 3, r: 34 });
  for (let i = 0; i < 3; i++) {
    D.fire(s, 400, 200);
    run(s, 1.5);
  }
  assert.ok(!s.donuts.includes(g));
  assert.equal(s.popped, 1);
});

test('a donut that lands goes thud and squashes a patch, which grows back', () => {
  const s = D.newRound(0, 1);
  s.next = 99;
  const p = s.patches[2];
  still(s, p.x, D.GROUND - 30, { vy: 80 });
  let ev = run(s, 1);
  assert.ok(ev.some((e) => e.type === 'thud' && e.patch === p.id));
  assert.equal(s.thuds, 1);
  assert.ok(p.squashed > 0);
  ev = run(s, D.REGROW + 0.5);
  assert.ok(ev.some((e) => e.type === 'regrow' && e.patch === p.id));
  assert.equal(p.squashed, 0);
  assert.equal(D.starsFor(0), 3);
  assert.equal(D.starsFor(2), 2);
  assert.equal(D.starsFor(3), 1);
});

test('a splitting donut breaks into two donut holes', () => {
  const s = D.newRound(6, 1);
  s.next = 99;
  still(s, 400, 100, { split: 0.3, vy: 60 });
  const ev = run(s, 1.5);
  assert.ok(ev.some((e) => e.type === 'split'));
  assert.equal(s.donuts.filter((d) => d.hole && d.part).length, 2);
});

test('there is no losing: the wave ends once every donut is popped or landed', () => {
  const s = D.newRound(0, 2);
  const ev = run(s, 200); // nobody taps
  const done = ev.find((e) => e.type === 'done');
  assert.ok(done);
  assert.equal(done.won, true);
  assert.equal(done.stars, 1);
  assert.equal(s.thuds, s.total);
});

test('the robot player finishes every level, wide and narrow', () => {
  for (let i = 0; i < D.LEVELS.length; i++) {
    for (const [seed, w] of [[1, 800], [5, 480]]) {
      const s = D.newRound(i, seed, w);
      const ev = run(s, 200, D.autoplay);
      const done = ev.find((e) => e.type === 'done');
      assert.ok(done, `${D.LEVELS[i].name} (seed ${seed}) finished`);
      assert.ok(done.stars >= 2, `${D.LEVELS[i].name}: the robot gets at least 2 stars`);
      assert.equal(s.popped + s.thuds >= s.total, true);
    }
  }
});

test('drawing every level, wide and on a phone, makes no bad canvas calls', async () => {
  const { createScene, drawDonut, drawTower } = await import('../js/donutlab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (let i = 0; i < D.LEVELS.length; i++) {
    const s = D.newRound(i, 3);
    scene.reset();
    for (let k = 0; k < 900 && s.phase !== 'done'; k++) {
      D.autoplay(s);
      D.step(s, 1 / 30);
      for (const e of D.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 30);
      if (k % 40 === 0) for (const [W, H] of [[1280, 760], [390, 844]]) scene.draw(ctx, s, W, H, k * 33, { top: 100, bottom: 0 });
    }
    scene.update(0.1);
  }
  drawDonut(ctx, 50, 50, 30, '#ff6f9c', 1, { squish: true });
  drawTower(ctx, 50, 50, 1, -1, 0);
  assert.deepEqual(ctx.__bad, []);
  const p = scene.toWorld(scene.view.ox + 100 * scene.view.k, scene.view.top + 50 * scene.view.k);
  assert.ok(Math.abs(p.x - 100) < 1e-6 && Math.abs(p.y - 50) < 1e-6);
});
