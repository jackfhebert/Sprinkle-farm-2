import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rallylab/round.js';

const run = (s, secs, each = () => {}) => {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase !== 'done'; i++) { each(s); R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); }
  return ev;
};
/** A cupcake already in play at (x, y), heading (vx, vy). */
const going = (s, x, y, vx, vy) => Object.assign(s.balls[0], { x, y, vx, vy, wait: 0, speed: Math.hypot(vx, vy) });

test('the cupcake is served toward the bear after a short wait', () => {
  const s = R.newRound(0, 1);
  const b = s.balls[0];
  assert.equal(b.vy, 0);
  const ev = run(s, R.SERVE + 0.1);
  assert.ok(ev.some((e) => e.type === 'serve'));
  assert.ok(b.vy < 0, 'up the table, toward the bear');
});

test('your tray bats it back; the ends send it off to the side, and it speeds up', () => {
  const s = R.newRound(1, 1);
  s.you.x = 200;
  going(s, 200, R.YOU_Y - 60, 0, 240);
  let ev = run(s, 0.4);
  assert.ok(ev.some((e) => e.type === 'hit' && e.who === 'you'));
  const b = s.balls[0];
  assert.ok(b.vy < 0 && Math.abs(b.vx) < 5, 'the middle sends it straight back');
  assert.ok(b.speed > 240);
  // the right end of the tray sends it to the right
  const t = R.newRound(1, 1);
  t.you.x = 200;
  going(t, 200 + t.you.w * 0.9, R.YOU_Y - 60, 0, 240);
  ev = run(t, 0.4);
  assert.ok(t.balls[0].vx > 100);
});

test('past the bear is a point; past you is a miss, and it comes back', () => {
  const s = R.newRound(0, 1);
  s.bear.err = 300; // the bear goes the wrong way
  going(s, 60, 200, 0, -300);
  let ev = run(s, 1.2);
  assert.ok(ev.some((e) => e.type === 'score'));
  assert.equal(s.score, 1);
  assert.ok(s.balls[0].wait > 0, 'a new one waits to be served');
  const t = R.newRound(0, 1);
  t.you.x = 380;
  going(t, 40, R.YOU_Y - 80, 0, 300);
  ev = run(t, 1);
  assert.ok(ev.some((e) => e.type === 'miss'));
  assert.equal(t.misses, 1);
  assert.equal(t.phase, 'play', 'no losing');
  assert.equal(R.starsFor(1), 3);
  assert.equal(R.starsFor(3), 2);
  assert.equal(R.starsFor(4), 1);
});

test('reaching the level\'s points finishes it', () => {
  const s = R.newRound(0, 1);
  s.score = s.goal - 1;
  s.bear.err = 300;
  going(s, 60, 120, 0, -300);
  const ev = run(s, 1);
  const done = ev.find((e) => e.type === 'done');
  assert.ok(done);
  assert.equal(done.won, true);
  assert.equal(done.stars, 3);
});

test('bumpers bounce it, sprinkle bricks pop, and the gate turns back only your cupcakes', () => {
  const s = R.newRound(3, 1);
  const q = s.bumpers[0];
  going(s, q.x, q.y + 60, 0, -250);
  let ev = run(s, 0.5);
  assert.ok(ev.some((e) => e.type === 'boing'));
  assert.ok(s.balls[0].vy > 0);
  const b = R.newRound(5, 1);
  const n = b.bricks.length;
  going(b, 30, R.H / 2 + 80, 0, -250);
  ev = run(b, 0.6);
  assert.ok(ev.some((e) => e.type === 'brick'));
  assert.equal(b.bricks.length, n - 1);
  const g = R.newRound(8, 1);
  const gap = R.gateGap(g);
  const wall = gap > R.W / 2 ? 30 : R.W - 30;
  going(g, wall, R.GATE_Y + 40, 0, -250);
  ev = run(g, 0.3);
  assert.ok(ev.some((e) => e.type === 'gate'));
  assert.ok(g.balls[0].vy > 0);
  const g2 = R.newRound(8, 1);
  going(g2, wall, R.GATE_Y - 40, 0, 250);
  ev = run(g2, 0.3);
  assert.ok(!ev.some((e) => e.type === 'gate'), 'the bear\'s come straight through');
});

test('the robot player wins every level', () => {
  for (let i = 0; i < R.LEVELS.length; i++) {
    for (const seed of [1, 2]) {
      const s = R.newRound(i, seed);
      const ev = run(s, 400, R.autoplay);
      const done = ev.find((e) => e.type === 'done');
      assert.ok(done, `${R.LEVELS[i].name} (seed ${seed}) finished`);
      assert.ok(done.stars >= 2, `${R.LEVELS[i].name}: at least 2 stars`);
    }
  }
});

test('drawing every level, wide and on a phone, makes no bad canvas calls', async () => {
  const { createScene, drawCupcake, drawBear, drawTray } = await import('../js/rallylab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (let i = 0; i < R.LEVELS.length; i++) {
    const s = R.newRound(i, 3);
    scene.reset();
    for (let k = 0; k < 600 && s.phase !== 'done'; k++) {
      R.autoplay(s);
      R.step(s, 1 / 30);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 30);
      if (k % 40 === 0) for (const [W, H] of [[1280, 760], [390, 844]]) scene.draw(ctx, s, W, H, k * 33, { top: 90, bottom: 8 });
    }
    scene.onEvent({ type: 'done' }, s);
    scene.update(0.1);
    scene.draw(ctx, s, 800, 600, 1000, { top: 90, bottom: 8 });
  }
  drawCupcake(ctx, 40, 40, 16, 1, { i: 2 });
  drawBear(ctx, 60, 60, 1, 46, 0, { cheer: true });
  drawTray(ctx, 60, 60, 40, 8, '#6fe0b4', true);
  assert.deepEqual(ctx.__bad, []);
});
