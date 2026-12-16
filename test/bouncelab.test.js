import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/bouncelab/round.js';

const run = (s, secs, robot = true) => {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase !== 'done'; i++) {
    if (robot) B.autoplay(s);
    B.step(s, 1 / 60);
    ev.push(...B.takeEvents(s));
  }
  return ev;
};

test('ten levels, every row 12 bricks wide, all on the board', () => {
  assert.equal(B.LEVELS.length, 10);
  for (const L of B.LEVELS) {
    for (const r of L.rows) assert.equal(r.length, 12, `${L.name}: ${r}`);
    const ks = B.bricksFor(L);
    assert.ok(ks.some((k) => k.kind !== '#'), L.name);
    for (const k of ks) assert.ok(k.x >= 0 && k.x + k.w <= B.BOARD.w && k.y + k.h < B.PADDLE.y - 150, `${L.name} brick ${k.id}`);
  }
});

test('a robot player clears every level, in a sensible time', () => {
  for (let i = 0; i < B.LEVELS.length; i++) {
    for (const seed of [1, 2, 3]) {
      const s = B.newRound(i, seed);
      run(s, 600);
      assert.ok(s.result?.won, `${B.LEVELS[i].name} seed ${seed}: ${B.left(s)} left`);
      assert.ok(s.result.secs < 400, `${B.LEVELS[i].name} seed ${seed}: ${s.result.secs}s`);
    }
  }
});

test('the jawbreaker waits on the paddle until launched, and keeps its speed', () => {
  const s = B.newRound(0);
  B.aim(s, 200);
  run(s, 1, false);
  assert.equal(s.phase, 'serve');
  assert.equal(s.balls[0].x, s.paddle.x);
  assert.ok(Math.abs(s.paddle.x - 200) < 1);
  assert.equal(B.launch(s), true);
  assert.equal(B.launch(s), false);
  run(s, 0.5, false);
  const b = s.balls[0];
  assert.ok(Math.abs(Math.hypot(b.vx, b.vy) - s.level.speed) < 1);
  assert.ok(b.vy < 0);
});

test('where it hits the paddle sets the angle: the middle sends it straight up', () => {
  for (const [off, side] of [[0, 0], [50, 1], [-50, -1]]) {
    const s = B.newRound(0);
    s.phase = 'play';
    s.paddle.x = s.paddle.target = 480;
    s.balls = [{ x: 480 + off, y: B.PADDLE.y - 60, vx: 0, vy: 300 }];
    run(s, 0.3, false);
    const b = s.balls[0];
    assert.ok(b.vy < 0);
    assert.equal(Math.sign(Math.round(b.vx / 10)), side);
  }
});

test('bricks: one hit, two for wrapped sweets, three for rock candy; licorice never breaks', () => {
  const s = B.newRound(0);
  s.phase = 'play';
  const L = { rows: ['123#........'] };
  s.bricks = B.bricksFor(L);
  const hitIt = (k) => {
    s.balls = [{ x: k.x + k.w / 2, y: k.y + k.h + 14, vx: 0, vy: -300 }];
    for (let i = 0; i < 10 && s.balls[0].vy < 0; i++) B.step(s, 1 / 60);
  };
  const [one, two, three, lic] = s.bricks;
  hitIt(one);
  assert.ok(!s.bricks.includes(one));
  hitIt(two); assert.equal(two.hp, 1);
  hitIt(two); assert.ok(!s.bricks.includes(two));
  for (let i = 0; i < 3; i++) hitIt(three);
  assert.ok(!s.bricks.includes(three));
  for (let i = 0; i < 5; i++) hitIt(lic);
  assert.ok(s.bricks.includes(lic));
  assert.equal(B.left(s), 0, 'licorice doesn\'t count');
});

test('missing costs a try and serves again; three misses and the try is over', () => {
  const s = B.newRound(0);
  B.launch(s);
  s.paddle.x = s.paddle.target = 900;
  s.balls = [{ x: 100, y: 560, vx: 0, vy: 400 }];
  const ev = run(s, 1, false);
  assert.ok(ev.some((e) => e.type === 'miss' && e.lives === 2));
  assert.equal(s.phase, 'serve');
  for (let k = 0; k < 2; k++) {
    B.launch(s);
    s.paddle.x = s.paddle.target = 900;
    s.balls = [{ x: 100, y: 560, vx: 0, vy: 400 }];
    run(s, 1, false);
  }
  assert.equal(s.phase, 'done');
  assert.deepEqual([s.result.won, s.result.stars], [false, 0]);
  assert.deepEqual([B.starsFor(5), B.starsFor(3), B.starsFor(1)], [3, 3, 1]);
});

test('treats: caught by the paddle; three jawbreakers, a wide paddle, an extra try', () => {
  const s = B.newRound(0);
  B.launch(s);
  s.balls = [{ x: 480, y: 300, vx: 0, vy: -300 }];
  s.paddle.x = s.paddle.target = 480;
  s.powers = [{ kind: 'multi', x: 480, y: B.PADDLE.y - 30 }, { kind: 'wide', x: 480, y: B.PADDLE.y - 40 }, { kind: 'life', x: 480, y: B.PADDLE.y - 50 }];
  const ev = run(s, 0.5, false);
  assert.equal(ev.filter((e) => e.type === 'power').length, 3);
  assert.equal(s.balls.length, 3);
  assert.equal(s.paddle.w, B.PADDLE.wide);
  assert.equal(s.lives, B.LIVES + 1);
});

test('stuck on the last bricks for a while, the paddle helps aim', () => {
  const s = B.newRound(0);
  B.launch(s);
  s.bricks = B.bricksFor({ rows: ['...........1'] });
  s.sinceHit = 20;
  s.paddle.x = s.paddle.target = 200;
  s.balls = [{ x: 200, y: B.PADDLE.y - 40, vx: 0, vy: 400 }];
  const ev = run(s, 4, false);
  assert.ok(ev.some((e) => e.type === 'nudge'));
  assert.equal(s.phase, 'done');
  assert.ok(s.result.won);
});

test('the board draws cleanly in every level', async () => {
  const { createScene } = await import('../js/bouncelab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  for (let i = 0; i < B.LEVELS.length; i++) {
    const s = B.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 70 });
    const ev = run(s, 20);
    for (const e of ev) scene.onEvent(e);
    s.powers = ['wide', 'multi', 'slow', 'life'].map((kind, k) => ({ kind, x: 100 + k * 100, y: 300 }));
    for (let k = 0; k < 5; k++) { scene.update(0.1); scene.draw(ctx, s, 390, 800, 2000 + k * 100, { top: 64 }); }
  }
  assert.deepEqual(ctx.__bad, []);
});
