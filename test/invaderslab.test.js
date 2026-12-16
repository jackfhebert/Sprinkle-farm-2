import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/invaderslab/round.js';
import { createScene, drawSaucer, drawMother, drawPower } from '../js/invaderslab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Step a round for some seconds (at 60fps), collecting events. bot runs each frame. */
function run(s, secs, rng, bot = () => {}) {
  const ev = [];
  for (let t = 0; t < secs && s.phase !== 'won' && s.phase !== 'lost'; t += 1 / 60) {
    bot(s);
    R.step(s, 1 / 60, rng);
    ev.push(...R.takeEvents(s));
  }
  return ev;
}
const playing = (li = 0, rng = seeded()) => { const s = R.newRound(rng, li); run(s, R.READY_SECS + 0.05, rng); return s; };
/** No jelly beans, no mothership: for testing one thing at a time. */
const calm = (s) => { s.bombTimer = 1e9; s.motherTimer = 1e9; return s; };

test('a new round: a full fleet in rows, three hearts and four clouds', () => {
  for (const [i, L] of R.LEVELS.entries()) {
    const s = R.newRound(seeded(), i);
    assert.equal(s.saucers.length, L.rows * L.cols);
    assert.equal(s.farmer.lives, R.START_LIVES);
    assert.equal(s.shields.length, 4);
    assert.equal(s.phase, 'ready');
    // The fleet starts on screen.
    for (const sc of s.saucers) {
      const p = R.saucerAt(s, sc);
      assert.ok(p.x > R.MARGIN && p.x < s.W - R.MARGIN && p.y < R.SHIELD_Y - 60, `${L.name} saucer at ${p.x},${p.y}`);
    }
  }
  // Only the last level has tough (two-hit) saucers, on the top row.
  assert.ok(R.newRound(seeded(), 0).saucers.every((sc) => sc.hp === 1));
  assert.ok(R.newRound(seeded(), 3).saucers.filter((sc) => sc.row === 0).every((sc) => sc.hp === 2));
});

test('no firing during "get ready", then go', () => {
  const rng = seeded();
  const s = R.newRound(rng, 0);
  assert.equal(R.fire(s), false);
  const ev = run(s, R.READY_SECS + 0.1, rng);
  assert.ok(ev.some((e) => e.type === 'go'));
  assert.equal(R.fire(s), true);
});

test('one shot on screen at a time (unless rapid fire)', () => {
  const s = calm(playing());
  assert.ok(R.fire(s));
  run(s, 0.4, seeded());
  assert.equal(R.fire(s), s.shots.length === 0, 'can only fire again once the first shot is gone');
  s.shots = [];
  s.farmer.cooldown = 0;
  s.power = { kind: 'rapid', left: 5 };
  let n = 0;
  for (let i = 0; i < 60; i++) { if (R.fire(s)) n++; R.step(s, 1 / 60); }
  assert.ok(n >= 3, `rapid fire got ${n} shots off in a second`);
});

test('a sprinkle shot pops the saucer above it and scores', () => {
  const rng = seeded();
  const s = calm(playing(0, rng));
  const target = s.saucers.find((sc) => sc.row === s.level.rows - 1 && sc.col === 3);
  // Stand right under it (the fleet moves, so aim at where it is now).
  s.farmer.x = R.saucerAt(s, target).x;
  s.fleet.timer = -10; // hold the fleet still
  // Clear the clouds out of the way.
  for (const sh of s.shields) for (const b of sh.blobs) b.hp = 0;
  R.fire(s);
  const ev = run(s, 1.5, rng);
  const pop = ev.find((e) => e.type === 'pop');
  assert.ok(pop, 'popped one');
  assert.equal(pop.id, target.id, 'the lowest one in that column');
  assert.equal(s.score, R.KINDS[target.kind].points);
  assert.equal(target.alive, false);
});

test('clouds block shots and jelly beans, and get nibbled away', () => {
  const rng = seeded();
  const s = calm(playing(0, rng));
  s.fleet.timer = -10;
  const cloud = s.shields[1];
  const before = cloud.blobs.reduce((a, b) => a + b.hp, 0);
  s.farmer.x = cloud.x;
  R.fire(s);
  const ev = run(s, 0.5, rng);
  assert.ok(ev.some((e) => e.type === 'chomp'), 'the shot hit the cloud');
  assert.equal(s.shots.length, 0);
  // A jelly bean falling onto it.
  s.bombs.push({ id: 999, x: cloud.x + 22, y: R.SHIELD_Y - 80, vy: 200, spin: 0 });
  run(s, 0.6, rng);
  assert.equal(s.bombs.length, 0);
  assert.ok(cloud.blobs.reduce((a, b) => a + b.hp, 0) <= before - 2);
});

test('the fleet marches, turns at the edge and steps down, faster as it thins', () => {
  const rng = seeded();
  const s = calm(playing(0, rng));
  const y0 = s.fleet.y;
  const ev = run(s, 30, rng);
  assert.ok(ev.some((e) => e.type === 'march'));
  assert.ok(ev.some((e) => e.type === 'descend'));
  assert.ok(s.fleet.y > y0);
  for (const sc of R.aliveSaucers(s)) {
    const p = R.saucerAt(s, sc);
    assert.ok(p.x >= R.MARGIN - 1 && p.x <= s.W - R.MARGIN + 1, 'stays on screen');
  }
  const full = R.stepInterval(s);
  for (const sc of s.saucers.slice(0, -2)) sc.alive = false;
  assert.ok(R.stepInterval(s) < full / 3, 'the last few rush');
});

test('if the fleet lands, you lose (and they beam up clouds on the way)', () => {
  const rng = seeded();
  const s = calm(playing(0, rng));
  const ev = run(s, 400, rng);
  assert.equal(s.phase, 'lost');
  assert.equal(s.why, 'landed');
  assert.ok(ev.some((e) => e.type === 'beam'), 'low saucers beam up the clouds');
  assert.equal(R.summary(s).stars, 0);
});

test('three jelly beans and you are out; a bubble blocks one; flashing means safe', () => {
  const rng = seeded();
  const s = calm(playing(0, rng));
  s.fleet.timer = -1e9;
  const drop = () => { s.bombs.push({ id: Math.random(), x: s.farmer.x, y: R.FARMER_TOP - 20, vy: 300, spin: 0 }); return run(s, 0.3, rng); };
  s.power = { kind: 'bubble', left: 10 };
  let ev = drop();
  assert.ok(ev.some((e) => e.type === 'bubblePop'));
  assert.equal(s.farmer.lives, 3);
  run(s, 1, rng);
  ev = drop();
  assert.equal(s.farmer.lives, 2);
  ev = drop(); // still flashing: no harm
  assert.equal(s.farmer.lives, 2);
  run(s, R.INVULN, rng);
  drop(); run(s, R.INVULN, rng);
  ev = drop();
  assert.equal(s.farmer.lives, 0);
  assert.equal(s.phase, 'lost');
  assert.equal(s.why, 'hearts');
});

test('the mothership crosses the top; hit it for points and a power-up to catch', () => {
  const rng = seeded(5);
  const s = playing(0, rng);
  s.bombTimer = 1e9;
  s.fleet.timer = -1e9;
  s.motherTimer = 0.01;
  let ev = run(s, 0.1, rng);
  assert.ok(ev.some((e) => e.type === 'mother'));
  assert.ok(s.mother);
  // Put a shot right in its path.
  s.shots.push({ id: 1, x: s.mother.x + s.mother.dir * 30, y: R.MOTHER_Y + 10, vx: 0, vy: -1 });
  ev = run(s, 0.3, rng);
  const hit = ev.find((e) => e.type === 'motherHit');
  assert.ok(hit);
  assert.ok(hit.points >= 100);
  assert.equal(s.mother, null);
  assert.equal(s.drops.length, 1);
  // Catch it.
  s.farmer.x = s.drops[0].x;
  ev = run(s, 5, rng);
  assert.ok(ev.some((e) => e.type === 'powerUp'));
  assert.ok(s.power && R.POWERS.includes(s.power.kind));
});

test('triple spray fires three sprinkles', () => {
  const s = calm(playing());
  s.power = { kind: 'triple', left: 5 };
  R.fire(s);
  assert.equal(s.shots.length, 3);
  assert.deepEqual(s.shots.map((sh) => Math.sign(sh.vx)), [-1, 0, 1]);
});

test('pop them all to win; stars for no splats and the mothership', () => {
  const rng = seeded();
  const s = calm(playing(0, rng));
  for (const sc of s.saucers.slice(1)) sc.alive = false;
  const last = s.saucers[0];
  s.fleet.timer = -1e9;
  for (const sh of s.shields) for (const b of sh.blobs) b.hp = 0;
  s.farmer.x = R.saucerAt(s, last).x;
  R.fire(s);
  const ev = run(s, 2, rng);
  assert.ok(ev.some((e) => e.type === 'win'));
  assert.equal(s.phase, 'won');
  assert.equal(R.summary(s).stars, 2, 'won with no splats, but no mothership');
});

test('steering: walk to a target, or run with the keys', () => {
  const s = calm(playing());
  s.fleet.timer = -1e9;
  R.setTarget(s, 100);
  run(s, 2, seeded());
  assert.ok(Math.abs(s.farmer.x - 100) < 3);
  R.setDir(s, 1);
  run(s, 0.5, seeded());
  assert.ok(s.farmer.x > 250);
  R.setDir(s, 1);
  run(s, 5, seeded());
  assert.ok(s.farmer.x <= s.W - R.FARMER_HALF, 'stops at the edge');
});

test('a player who tries wins the first level; standing still does not', () => {
  // A simple bot: dodge beans overhead, else chase the lowest saucer, and keep firing.
  const bot = (s) => {
    const f = s.farmer;
    const danger = s.bombs.find((b) => b.y > R.SHIELD_Y - 30 && Math.abs(b.x - f.x) < 40);
    if (danger) R.setTarget(s, f.x + (f.x > danger.x ? 70 : -70));
    else {
      const al = R.aliveSaucers(s);
      if (al.length) R.setTarget(s, R.saucerAt(s, al.reduce((a, c) => (c.row > a.row ? c : a))).x);
    }
    R.fire(s);
  };
  let wins = 0;
  for (let k = 1; k <= 5; k++) {
    const rng = seeded(k * 101);
    const s = R.newRound(rng, 0);
    run(s, 300, rng, bot);
    if (s.phase === 'won') wins++;
  }
  assert.ok(wins >= 4, `the bot won ${wins} of 5`);
  const rng = seeded(3);
  const idle = R.newRound(rng, 0);
  run(idle, 300, rng);
  assert.equal(idle.phase, 'lost');
});

test('the scene draws everything cleanly', () => {
  const rng = seeded();
  const scene = createScene();
  const ctx = fakeCtx();
  for (const li of [0, 3]) {
    const s = R.newRound(rng, li);
    for (const [W, H] of [[1280, 760], [390, 844], [2400, 900]]) scene.draw(ctx, s, W, H, 1000);
    run(s, 2, rng);
    s.mother = { x: 300, y: R.MOTHER_Y, dir: 1 };
    s.drops.push({ id: 5, x: 300, y: 300, kind: 'triple' });
    s.power = { kind: 'bubble', left: 3 };
    s.saucers[0].hp = 1;
    for (let k = 0; k < 240; k++) {
      R.fire(s);
      R.step(s, 1 / 60, rng);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      scene.draw(ctx, s, 1280, 760, k * 16);
    }
    for (const e of [{ type: 'farmerHit', x: 300, lives: 1 }, { type: 'motherHit', x: 300, y: 40, points: 100, kind: 'rapid' }, { type: 'win' }, { type: 'splat', x: 10 }, { type: 'beam', x: 50, y: 400 }]) scene.onEvent(e, s);
    for (let k = 0; k < 90; k++) { scene.update(1 / 60); scene.draw(ctx, s, 1280, 760, 5000 + k * 16); }
  }
  for (const kind of ['grape', 'lime', 'strawberry']) drawSaucer(ctx, 0, 0, 20, kind, 1, 1, { hit: 0.5, hurt: true });
  drawMother(ctx, 0, 0, 2, 1);
  for (const kind of R.POWERS) drawPower(ctx, 0, 0, 10, kind, 1);
  assert.deepEqual(ctx.__bad, []);
});

test('hitting the mothership right at the edge still scores and drops on screen', () => {
  for (const x of [-15, R.WORLD_W + 15]) {
    const s = calm(playing());
    s.fleet.timer = -1e9;
    s.mother = { x, y: R.MOTHER_Y, dir: x < 0 ? 1 : -1 };
    s.shots.push({ id: 1, x: x < 0 ? 2 : R.WORLD_W - 2, y: R.MOTHER_Y, vx: 0, vy: -1 });
    R.step(s, 1 / 60);
    assert.ok(Number.isFinite(s.score) && s.score >= 100, `scored ${s.score}`);
    assert.ok(s.drops[0].x > R.FARMER_HALF && s.drops[0].x < s.W - R.FARMER_HALF);
  }
});

test('a narrow world (phone held upright): fewer columns, three clouds, all on screen', () => {
  assert.ok(R.colsFor(R.WORLD_W) >= Math.max(...R.LEVELS.map((L) => L.cols)), 'the wide world fits every level');
  for (const [i, L] of R.LEVELS.entries()) {
    const rng = seeded();
    const s = R.newRound(rng, i, { width: R.NARROW_W });
    assert.equal(s.W, R.NARROW_W);
    assert.equal(s.shields.length, 3);
    assert.ok(s.level.cols >= 5 && s.level.cols < L.cols);
    assert.equal(s.saucers.length, L.rows * s.level.cols);
    calm(s);
    const ev = run(s, 20, rng);
    assert.ok(ev.some((e) => e.type === 'descend'), 'it still marches and turns');
    for (const sc of R.aliveSaucers(s)) {
      const p = R.saucerAt(s, sc);
      assert.ok(p.x >= R.MARGIN - 1 && p.x <= s.W - R.MARGIN + 1);
    }
    for (const sh of s.shields) for (const b of sh.blobs) assert.ok(b.x - R.BLOB_R > 0 && b.x + R.BLOB_R < s.W);
  }
  const ctx = fakeCtx();
  createScene().draw(ctx, R.newRound(seeded(), 3, { width: R.NARROW_W }), 390, 844, 1000);
  assert.deepEqual(ctx.__bad, []);
});
