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

test('175 levels, every row 12 bricks wide, all on the board', () => {
  assert.equal(B.LEVELS.length, 175); assert.equal(new Set(B.LEVELS.map((L) => L.name)).size, 175);
  for (const L of B.LEVELS) {
    for (const r of L.rows) assert.equal(r.length, 12, `${L.name}: ${r}`);
    const ks = B.bricksFor(L);
    assert.ok(ks.some((k) => k.kind !== '#'), L.name);
    const O = L.round;
    for (const k of ks) {
      if (O) assert.ok(Math.hypot(k.x - O.x, k.y - O.y) < O.R - 60 && Math.hypot(k.x + k.w - O.x, k.y + k.h - O.y) < O.R - 60, `${L.name} brick ${k.id} in the room`);
      else assert.ok(k.x >= 0 && k.x + k.w <= B.BOARD.w && k.y + k.h < B.PADDLE.y - 150, `${L.name} brick ${k.id}`);
      if (L.moon) assert.ok(Math.hypot(k.x + k.w / 2 - L.moon.x, k.y + k.h / 2 - L.moon.y) > L.moon.r + 20, `${L.name} brick ${k.id} off the moon`);
    }
    assert.ok(ks.length >= 12, `${L.name}: enough bricks`);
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

const byName = (name) => B.LEVELS.findIndex((L) => L.name === name);

test('the gumball moon bends the jawbreaker towards it, and it bounces off', () => {
  const s = B.newRound(byName('Gumball Moon'));
  const M = s.level.moon;
  B.launch(s);
  s.bricks = [];
  s.bricks.push({ id: 99, r: 0, c: 0, kind: '1', x: 0, y: 0, w: 1, h: 1, hp: 1, max: 1 });
  // Flying straight up to the right of the moon: it curves left, towards it.
  const b = s.balls[0];
  Object.assign(b, { x: M.x + 150, y: M.y + 150, vx: 0, vy: -380 });
  B.step(s, 0.2);
  assert.ok(b.vx < -20, `curved towards the moon: vx ${b.vx}`);
  assert.ok(Math.abs(Math.hypot(b.vx, b.vy) - 380) < 30, 'keeps its speed');
  // Straight at it: it bounces back.
  Object.assign(b, { x: M.x, y: M.y + M.r + 30, vx: 0, vy: -380 });
  B.takeEvents(s);
  B.step(s, 0.1);
  assert.ok(b.vy > 0, 'bounced back off the moon');
  assert.ok(B.takeEvents(s).some((e) => e.type === 'bonk' && e.what === 'moon'));
  // Nothing hit for a while: it gets sleepy and pulls less.
  assert.equal(B.sleepy(s), false);
  s.sinceHit = 6;
  assert.equal(B.sleepy(s), true);
});

test('a shy sweet hops somewhere empty the first time it is hit, then breaks', () => {
  const s = B.newRound(byName('Shy Sweets'));
  B.launch(s);
  const k = s.bricks.find((q) => q.kind === 's');
  assert.ok(k.shy);
  const b = s.balls[0];
  const was = { r: k.r, c: k.c };
  Object.assign(b, { x: k.x + k.w / 2, y: k.y + k.h + B.BALL_R + 2, vx: 0, vy: -400 });
  const n = s.bricks.length;
  B.takeEvents(s);
  B.step(s, 1 / 60);
  assert.equal(s.bricks.length, n, 'not broken yet');
  assert.equal(k.shy, false);
  assert.notDeepEqual({ r: k.r, c: k.c }, was, 'it hopped');
  assert.equal(s.bricks.filter((q) => q.r === k.r && q.c === k.c).length, 1, 'to an empty spot');
  assert.ok(Math.hypot(k.x + k.w / 2 - b.x, k.y + k.h / 2 - b.y) > 100, 'away from the jawbreaker');
  assert.ok(B.takeEvents(s).some((e) => e.type === 'hop' && e.id === k.id));
  Object.assign(b, { x: k.x + k.w / 2, y: k.y + k.h + B.BALL_R + 2, vx: 0, vy: -400 });
  B.step(s, 1 / 60);
  assert.ok(!s.bricks.includes(k), 'the second hit breaks it');
});

test('a snowball grows with every smash, up to a giant, and stays big after a miss', () => {
  const s = B.newRound(byName('Snowball'));
  assert.equal(s.size, B.BALL_R);
  run(s, 30);
  assert.ok(s.size > B.BALL_R + 2, `grew to ${s.size}`);
  const big = s.size;
  s.balls = [{ x: 100, y: B.BOARD.h + 200, vx: 0, vy: 400 }];
  B.step(s, 1 / 60);
  assert.equal(s.size, big, 'a miss keeps the size');
  run(s, 600);
  assert.ok(s.size <= B.MAX_R);
  assert.equal(B.newRound(0).level.grow, undefined);
});

test('a round room: the paddle goes round the edge, bounces it back in, and a miss flies off', () => {
  const s = B.newRound(byName('Round Room'));
  const O = s.level.round;
  // Pointing to the left of the room swings the paddle round there.
  B.aim(s, O.x - 200, O.y);
  for (let i = 0; i < 60; i++) B.step(s, 1 / 60);
  assert.ok(Math.abs(Math.abs(s.paddle.a) - Math.PI) < 0.01, `paddle at ${s.paddle.a}`);
  const b = s.balls[0];
  assert.ok(Math.hypot(b.x - O.x, b.y - O.y) > O.R - 40, 'held on the paddle at the edge');
  B.launch(s);
  assert.ok(b.vx > 0, 'launched in towards the middle');
  // Heading out to the paddle: back in.
  Object.assign(b, { x: O.x - O.R + 60, y: O.y, vx: -400, vy: 0 });
  s.bricks = [];
  s.bricks.push({ id: 99, r: 0, c: 0, kind: '#', x: 0, y: 0, w: 1, h: 1, hp: Infinity, max: Infinity });
  s.bricks.push({ id: 98, r: 0, c: 0, kind: '1', x: O.x - 36, y: O.y - 300, w: 72, h: 28, hp: 1, max: 1 });
  B.step(s, 0.2);
  assert.ok(b.vx > 0, 'bounced back in');
  // Heading out where the paddle isn't: it flies off, a try gone.
  Object.assign(b, { x: O.x + O.R - 60, y: O.y, vx: 400, vy: 0 });
  for (let i = 0; i < 30; i++) B.step(s, 1 / 60);
  assert.equal(s.lives, B.LIVES - 1);
  // Treats float outwards.
  const q = B.newRound(byName('Round Room'));
  B.launch(q);
  const star = q.bricks.find((k) => k.kind === '*');
  q.balls[0] = { x: star.x + star.w / 2, y: star.y + star.h + B.BALL_R + 2, vx: 0, vy: -300 };
  B.step(q, 1 / 60);
  const p = q.powers[0];
  assert.ok(p, 'a treat came out');
  const d0 = Math.hypot(p.x - O.x, p.y - O.y);
  B.step(q, 0.2);
  assert.ok(Math.hypot(p.x - O.x, p.y - O.y) > d0 + 20, 'floating outwards');
});

// ---- Holes in the box (levels 27 to 175) ----------------------------------------------------------

/** Send the jawbreaker straight at a wall, at height (or, for the top, across) `at`, with the guards kept out of the way or not. */
function fling(i, wall, at, guard) {
  const s = B.newRound(i, 1); B.launch(s); s.bricks = [{ ...s.bricks[0], x: 444, y: 420 }]; s.level = { ...s.level, moon: null };
  const [x, y, vx, vy] = wall === 'l' ? [200, at, -400, 0] : wall === 'r' ? [B.BOARD.w - 200, at, 400, 0] : [at, 40, 0, -400];
  s.balls = [{ x, y, vx, vy }];
  if (wall === 't') { s.paddle.x = s.paddle.target = guard ? at : 0; } else s.paddle.y = s.paddle.ty = guard ? at : at > 300 ? 0 : 600;
  const ev = []; for (let n = 0; n < 60 && s.balls.length && s.phase === 'play'; n++) { B.step(s, 1 / 60); ev.push(...B.takeEvents(s)); if (ev.some((e) => e.guard || e.type === 'miss')) break; }
  return { s, ev };
}
test('the box is shut up to level 26, and has holes in it from 27 to 175, bigger than the guards', () => {
  B.LEVELS.forEach((L, i) => {
    assert.equal(Boolean(L.gaps), i + 1 >= 27, `level ${i + 1}`);
    if (i >= 15) assert.ok(L.blurb && L.say && L.say.length < 75, L.name);
    for (const [wall, [a, b]] of Object.entries(L.gaps ?? {})) { assert.ok(b - a > L.guard + 30, `${L.name} ${wall}`); assert.ok(a > 20 && b < (wall === 't' ? B.BOARD.w : B.PADDLE.y) - 20, `${L.name} ${wall}`); }
  });
  assert.equal(Object.keys(B.LEVELS[96].gaps).length, 3);
});
test('flying out of a hole costs a try, and a guard in the way sends it back', () => {
  for (const wall of ['l', 'r', 't']) {
    const [a, b] = B.LEVELS[96].gaps[wall], at = wall === 't' ? b - 25 : a + 25;
    const out = fling(96, wall, at, false); assert.equal(out.s.lives, B.LIVES - 1, wall); assert.ok(out.ev.some((e) => e.type === 'out')); assert.ok(out.ev.some((e) => e.type === 'miss' && e.out)); assert.equal(out.s.phase, 'serve');
    const back = fling(96, wall, (a + b) / 2, true); assert.ok(back.ev.some((e) => e.guard === wall), wall); assert.equal(back.s.lives, B.LIVES);
  }
});
test('the rest of the wall still bounces, and a shut box never lets one out', () => {
  const { s, ev } = fling(26, 'r', 300, false); assert.ok(ev.some((e) => e.type === 'bonk')); assert.equal(s.lives, B.LIVES);
  for (const i of [0, 25]) { const q = fling(i, 'l', 300, false); assert.ok(!q.ev.some((e) => e.type === 'out')); assert.equal(q.s.lives, B.LIVES); }
});
test('up and down (keys or pointing) moves the guards, and they stay by their holes', () => {
  const s = B.newRound(60, 1), g = s.level.gaps; B.launch(s);
  for (const [y, end] of [[0, 'top'], [600, 'bottom']]) { B.aim(s, 480, y); for (let n = 0; n < 60; n++) B.step(s, 1 / 60); const at = B.guards(s); for (const w of ['l', 'r']) assert.ok(end === 'top' ? at[w] < g[w][0] + s.level.guard : at[w] > g[w][1] - s.level.guard, `${w} ${end}`); }
  s.keysY = -1; const was = B.guards(s).l; for (let n = 0; n < 20; n++) B.step(s, 1 / 60); assert.ok(B.guards(s).l < was);
});
