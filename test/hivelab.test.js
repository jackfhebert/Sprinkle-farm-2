import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/hivelab/round.js';
import { createScene, drawBee, drawFlower, drawHive } from '../js/hivelab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const herd = (s, max = 200) => {
  const ev = [];
  while (s.phase === 'play' && s.time < max) { R.autoplay(s); R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); }
  return ev;
};

test('fifteen levels; the robot gets every bee home inside par', () => {
  assert.equal(R.LEVELS.length, 15);
  assert.equal(R.PAR.length, 15);
  R.LEVELS.forEach((L, i) => {
    assert.ok(L.say.length < 50 && L.blurb.length < 30, L.name);
    for (const seed of [1, 7]) {
      const s = R.newRound(i, seed);
      herd(s);
      assert.equal(s.phase, 'done', `${L.name} (seed ${seed}): ${s.home}/${s.total}`);
      assert.ok(s.time > 3 && s.time <= R.PAR[i], `${L.name}: ${s.time.toFixed(1)}s, par ${R.PAR[i]}`);
      assert.equal(s.stars, 3);
    }
  });
});

test('bees follow the flower when it is near, and stay put when it is far', () => {
  const s = R.newRound(0);
  const b = s.bees[0];
  const start = { x: b.x, y: b.y };
  s.flower.x = s.flower.tx = 1100; s.flower.y = s.flower.ty = 100;
  for (let i = 0; i < 120; i++) R.step(s, 1 / 60);
  assert.ok(Math.hypot(b.x - start.x, b.y - start.y) < 80, 'bumbles about home');
  s.flower.x = s.flower.tx = b.x + 120; s.flower.y = s.flower.ty = b.y;
  const d0 = Math.hypot(s.flower.x - b.x, s.flower.y - b.y);
  for (let i = 0; i < 30; i++) R.step(s, 1 / 60);
  assert.ok(Math.hypot(s.flower.x - b.x, s.flower.y - b.y) < d0 - 40, 'comes to the flower');
});

test('bees cannot fly through hedges, and only go into a hive of their colour', () => {
  const s = R.newRound(2); // Hedge Garden
  const [x, y, w, h] = s.hedges[0];
  assert.ok(R.blocked(s.hedges, x - 50, y + h / 2, x + w + 50, y + h / 2));
  assert.ok(!R.blocked(s.hedges, x - 50, y - 50, x + w + 50, y - 50));
  for (let i = 0; i < 600; i++) {
    R.aim(s, x + w + 80, y + h / 2);
    R.step(s, 1 / 60);
    for (const b of s.bees) assert.ok(!(b.x > x && b.x < x + w && b.y > y && b.y < y + h), 'not inside the hedge');
  }
  const t = R.newRound(5); // Two Hives
  const blue = t.bees.find((b) => b.colour === 'blue');
  const pink = t.hives.find((hv) => hv.colour === 'pink');
  blue.x = pink.x - 10; blue.y = pink.y;
  R.step(t, 1 / 60);
  assert.ok(!blue.inHive);
  assert.ok(R.takeEvents(t).some((e) => e.type === 'wrong'));
});

test('sleepy bees wake when the flower comes close; stars by time, never none', () => {
  const s = R.newRound(6);
  const b = s.bees[0];
  assert.equal(b.awake, false);
  s.flower.x = s.flower.tx = b.x + 40; s.flower.y = s.flower.ty = b.y;
  R.step(s, 1 / 60);
  assert.equal(b.awake, true);
  assert.equal(R.starsFor(10, 20), 3);
  assert.equal(R.starsFor(30, 20), 2);
  assert.equal(R.starsFor(500, 20), 1);
});

test('drawing a herd is clean, wide and on its side', () => {
  for (const i of [0, 5, 10, 14]) {
    const ctx = fakeCtx();
    const scene = createScene();
    const s = R.newRound(i);
    for (let f = 0; f < 60 * 15 && s.phase === 'play'; f++) {
      R.autoplay(s); R.step(s, 1 / 60);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (f % 60 === 0) scene.draw(ctx, s, f % 120 ? 1000 : 390, f % 120 ? 700 : 780, 0, { top: 84, bottom: 24 });
    }
    assert.deepEqual(ctx.__bad, [], R.LEVELS[i].name);
  }
  // A tap on a tall screen lands where it should on the turned meadow.
  const scene = createScene();
  scene.draw(fakeCtx(), R.newRound(0), 390, 780, 0, { top: 84, bottom: 24 });
  const p = scene.toField(195, 84 + (780 - 84 - 24) / 2);
  assert.ok(Math.abs(p.x - 600) < 5 && Math.abs(p.y - 400) < 5, JSON.stringify(p));
  const ctx = fakeCtx();
  drawBee(ctx, 50, 50, 12, 2, 'blue', 1, true);
  drawFlower(ctx, 50, 50, 20, 1, true);
  drawHive(ctx, 50, 50, 40, 'lemon', 3, 1);
  assert.deepEqual(ctx.__bad, []);
});
