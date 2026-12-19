import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/pinlab/round.js';

const DT = 1 / 60;
const run = (s, secs, robot = false, opts) => {
  const seen = [];
  for (let n = 0; n < secs * 60 && s.phase === 'play'; n++) {
    if (robot) P.autoplay(s, DT, opts);
    P.step(s, DT);
    seen.push(...P.takeEvents(s));
  }
  return seen;
};
const level = (name) => P.LEVELS.findIndex((L) => L.name === name);
/** A round with the ball put somewhere by hand (off the plunger). */
function ballAt(i, x, y, vx = 0, vy = 0) {
  const s = P.newRound(i);
  s.balls = [{ id: 99, x, y, vx, vy, r: P.BALL_R, lane: false }];
  s.launchedAt = -99;
  return s;
}

test('fifteen levels: ten plain, then five strange ones', () => {
  assert.equal(P.LEVELS.length, 15);
  const odd = P.LEVELS.slice(10);
  assert.ok(odd[0].grav < P.GRAV && odd[1].flipView && odd[2].grow && odd[3].tiny && odd[4].grow);
  for (const k of ['flipView', 'grow', 'tiny']) assert.ok(P.LEVELS.slice(0, 10).every((L) => !L[k]), k);
  for (const L of P.LEVELS) { assert.ok(L.say.length < 60, L.name); assert.ok(L.name.length < 18, L.name); }
});

test('the robot fills the bucket on every level, even when it misses flips', () => {
  for (let i = 0; i < P.LEVELS.length; i++) {
    for (const [tries, slip] of [[1, 0], [2, 0.2], [3, 0.35]]) {
      const s = P.newRound(i, tries);
      const done = run(s, 400, true, { slip }).find((e) => e.type === 'done');
      assert.ok(done?.won, `${P.LEVELS[i].name} try ${tries}`);
      assert.ok(s.popcorn >= s.goal);
      if (!slip) assert.ok(done.stars >= 2, P.LEVELS[i].name);
    }
  }
});

test('the ball waits on the plunger; pull back and let go to launch it up the lane', () => {
  const s = P.newRound(0);
  assert.ok(P.ready(s));
  run(s, 1);
  assert.ok(P.ready(s), 'still waiting');
  P.setPlunge(s, true);
  run(s, 0.5);
  assert.ok(s.pull > 0.5);
  P.setPlunge(s, false);
  const ev = run(s, 0.05);
  assert.ok(ev.some((e) => e.type === 'launch'));
  assert.ok(s.balls[0].vy < -10);
  // It comes round the top into the table.
  run(s, 1.5);
  assert.ok(s.balls.every((b) => !b.lane));
});

test('left on the plunger a long while, the ball goes by itself', () => {
  const s = P.newRound(0);
  const ev = run(s, 7);
  assert.ok(ev.some((e) => e.type === 'launch'));
});

test('a flipper knocks the ball back up the table', () => {
  const s = ballAt(0, 3.6, 13.6, 0, 2);
  run(s, 0.12);
  P.setFlip(s, 'L', true);
  const ev = run(s, 0.15);
  assert.ok(ev.some((e) => e.type === 'flip' && e.side === 'L'));
  assert.ok(s.balls[0].vy < -6, `vy ${s.balls[0].vy}`);
  // Resting, it's lower than raised.
  const f = s.flips[0];
  assert.ok(P.flipTip(f)[1] < f.py);
  P.setFlip(s, 'L', false);
  run(s, 0.3);
  assert.ok(P.flipTip(f)[1] > f.py);
});

test('corn pots kick the ball away and pop popcorn into the bucket', () => {
  const s = P.newRound(0);
  const p = s.pots[0];
  s.balls = [{ id: 99, x: p.x, y: p.y - p.r - 0.6, vx: 0, vy: 4, r: P.BALL_R, lane: false }];
  let bump = null;
  for (let n = 0; n < 60 && !bump; n++) { P.step(s, 1 / 240); bump = P.takeEvents(s).find((e) => e.type === 'bump'); }
  assert.ok(bump);
  assert.equal(s.popcorn, 1);
  assert.ok(Math.hypot(s.balls[0].vx, s.balls[0].vy) >= P.KICK * 0.95);
  assert.ok(s.balls[0].vy < 0, 'sent back up');
});

test('a drain brings the ball back to the plunger and keeps the popcorn; a quick one after a launch is free', () => {
  const s = ballAt(0, 4.6, 16.5, 0, 8);
  s.popcorn = 7;
  let ev = run(s, 0.4);
  assert.ok(ev.some((e) => e.type === 'drain'));
  assert.equal(s.drains, 1);
  assert.equal(s.popcorn, 7);
  assert.ok(P.ready(s));
  assert.equal(P.starsNow(s), 2);
  // Straight after a launch: saved.
  s.launchedAt = s.t;
  s.balls = [{ id: 98, x: 4.6, y: 16.5, vx: 0, vy: 8, r: P.BALL_R, lane: false }];
  ev = run(s, 0.4);
  assert.ok(ev.some((e) => e.type === 'saved'));
  assert.equal(s.drains, 1);
  // Stars: 3 for none, 2 for up to two, then 1.
  s.drains = 3;
  assert.equal(P.starsNow(s), 1);
});

test('top lanes, drop targets and the spinner all add popcorn', () => {
  const s = P.newRound(level('Spinner'));
  const ln = s.lanes[1];
  s.balls = [{ id: 1, x: ln.x, y: ln.y + 1, vx: 0, vy: -6, r: P.BALL_R, lane: false }];
  let ev = run(s, 0.3);
  assert.ok(ev.some((e) => e.type === 'lane'));
  assert.ok(ln.on);
  // All three lit: a bonus, and they go out again.
  for (const l of s.lanes) l.on = true;
  s.lanes[0].on = false;
  s.balls = [{ id: 2, x: s.lanes[0].x, y: s.lanes[0].y + 1, vx: 0, vy: -6, r: P.BALL_R, lane: false }];
  ev = run(s, 0.3);
  assert.ok(ev.some((e) => e.type === 'lanes'));
  assert.ok(s.lanes.every((l) => !l.on));
  // A target drops when hit.
  const tg = s.targets[1];
  s.balls = [{ id: 3, x: 1.2, y: tg.y + tg.h / 2, vx: -8, vy: 0, r: P.BALL_R, lane: false }];
  ev = run(s, 0.2);
  assert.ok(ev.some((e) => e.type === 'target'));
  assert.ok(tg.down);
  // The spinner spins when the ball goes through.
  const sp = s.spinner;
  s.balls = [{ id: 4, x: (sp.a[0] + sp.b[0]) / 2, y: sp.a[1] + 0.8, vx: 0, vy: -10, r: P.BALL_R, lane: false }];
  ev = run(s, 0.2);
  assert.ok(ev.some((e) => e.type === 'spin'));
  assert.ok(sp.spin > 0);
});

test('two balls: the second drops in after the launch, and only losing both is a drain', () => {
  const s = P.newRound(level('Two Balls'));
  assert.equal(s.balls.length, 1);
  assert.equal(s.waiting, 1);
  P.setPlunge(s, true); run(s, 0.4); P.setPlunge(s, false);
  const ev = run(s, 1.6);
  assert.ok(ev.some((e) => e.type === 'more'));
  assert.equal(s.balls.length, 2);
  s.launchedAt = -99;
  s.balls[0].x = 4.6; s.balls[0].y = 17; s.balls[0].vy = 5;
  run(s, 0.2);
  assert.equal(s.drains, 0, 'one still going');
  assert.equal(s.balls.length, 1);
});

test('strange ones: moon gravity, a growing ball, tiny triplets', () => {
  assert.ok(P.newRound(level('Moon Bounce')).grav < P.GRAV / 2);
  const g = P.newRound(level('Growing Ball'));
  const p = g.pots[0];
  g.balls = [{ id: 1, x: p.x, y: p.y - p.r - 0.5, vx: 0, vy: 4, r: P.BALL_R, lane: false }];
  run(g, 0.3);
  assert.ok(g.balls[0].r > P.BALL_R);
  for (let k = 0; k < 60; k++) { g.balls[0].x = p.x; g.balls[0].y = p.y - p.r - 0.6; g.balls[0].vx = 0; g.balls[0].vy = 4; p.lit = 0; run(g, 0.3); }
  assert.ok(g.balls[0].r <= P.GROW_MAX + 1e-9, 'it stops growing');
  const t = P.newRound(level('Tiny Triplets'));
  assert.ok(t.balls[0].r < P.BALL_R);
  assert.equal(t.waiting, 2);
});

test('a ball stuck still gets a nudge', () => {
  const s = ballAt(0, 4.6, 8, 0, 0);
  s.grav = 0;
  const ev = run(s, 3.5);
  assert.ok(ev.some((e) => e.type === 'nudge'));
});

test('the scene draws every level cleanly, upright and upside down', async () => {
  const { createScene, drawBucket, drawCornPot, drawPopcornBall } = await import('../js/pinlab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  drawBucket(ctx, 50, 50, 60, 0.7, 1); drawCornPot(ctx, 50, 50, 30, 1, 1); drawPopcornBall(ctx, 50, 50, 20, 1);
  for (let i = 0; i < P.LEVELS.length; i++) {
    const s = P.newRound(i);
    const scene = createScene();
    for (let n = 0; n < 60 * 6; n++) {
      P.autoplay(s, DT);
      P.step(s, DT);
      for (const e of P.takeEvents(s)) scene.onEvent(e, s);
      scene.update(DT);
      if (n % 45 === 0) scene.draw(ctx, s, 1280, 760, n * 16, { top: 84, bottom: 8 });
    }
    scene.draw(ctx, s, 390, 844, 5, { top: 76, bottom: 8 });
    assert.equal(typeof scene.leftHalf(10), 'boolean');
  }
  assert.deepEqual(ctx.__bad, []);
});
