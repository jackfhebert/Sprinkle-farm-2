import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/invaderslab/round.js';

const seeded = (n = 1) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const LANDS = [...R.LEVELS.entries()].filter(([, L]) => L.land);
const play = (s, move, rng, secs = 400) => {
  for (let t = 0; t < secs && (s.phase === 'play' || s.phase === 'ready'); t += 1 / 60) { move(s); R.step(s, 1 / 60, rng); R.takeEvents(s); }
};

test('fifteen Saucer Landing levels come last, each with its own name and a goal', () => {
  assert.equal(LANDS.length, 15);
  assert.equal(LANDS[0][0], 15);
  assert.equal(new Set(R.LEVELS.map((L) => L.name)).size, R.LEVELS.length);
  for (const [, L] of LANDS) assert.ok(L.goal >= 4 && L.divers >= 1 && L.say && L.par > 0, L.name);
});

test('tap a saucer to dive; only so many at once; steer it down to land', () => {
  const rng = seeded(3);
  const s = R.newRound(rng, LANDS[0][0]);
  R.step(s, 2, rng);
  assert.equal(s.phase, 'play');
  const [a, b] = s.saucers;
  assert.ok(R.dive(s, a));
  assert.equal(s.ctrl, a.id);
  assert.equal(R.dive(s, b), false, 'one diver on level 16');
  const p = R.saucerAt(s, b);
  assert.equal(R.saucerNear(s, p.x, p.y), null);
  R.steerDir(s, 1);
  const x0 = a.x;
  s.shots = []; s.level = { ...s.level, reload: 99 }; s.farmer.cooldown = 99;
  R.step(s, 0.5, rng);
  assert.ok(a.x > x0 + 100 && a.y > p.y, 'steered right and sank');
  R.step(s, 6, rng);
  assert.equal(s.landed, 1);
  assert.ok(!a.dive && a.alive, 'back in the fleet');
});

test('a sprinkle bonk sends a diver back up, dizzy; nothing is ever lost', () => {
  const rng = seeded(5);
  const s = R.newRound(rng, LANDS[0][0]);
  R.step(s, 2, rng);
  const a = s.saucers[0];
  R.dive(s, a);
  s.shots.push({ id: 9999, x: a.x, y: a.y + 10, vx: 0, vy: -R.SHOT_SPEED, d: 0 });
  R.step(s, 1 / 60, rng);
  assert.ok(!a.dive && a.dizzy > 0 && a.alive);
  assert.equal(R.canDive(s, a), false);
  assert.equal(s.ctrl, null);
  assert.equal(R.aliveSaucers(s).length, s.saucers.length);
  // A jelly bean only makes the farmer sticky.
  s.bombs.push({ id: 9998, x: s.farmer.x, y: R.FARMER_TOP + 2, vy: 100, spin: 0 });
  R.step(s, 1 / 60, rng);
  assert.ok(s.farmer.stun > 0 && !R.canFire(s));
  assert.equal(s.phase, 'play');
});

test('the robot gumdrop player lands them all on every level, wide and narrow', () => {
  for (const width of [R.WORLD_W, R.NARROW_W]) {
    for (const [i, L] of LANDS) {
      const rng = seeded(i + 7);
      const s = R.newRound(rng, i, { width });
      play(s, R.autoLand, rng);
      assert.equal(s.phase, 'won', `${L.name} (${width})`);
      const r = R.summary(s);
      assert.ok(r.land && r.landed === L.goal && r.stars >= 1, L.name);
    }
  }
});

test('even a player who never steers lands them all in the end (no fail state)', () => {
  for (const [i, L] of LANDS) {
    const rng = seeded(i);
    const s = R.newRound(rng, i);
    play(s, (o) => { const c = o.saucers.find((sc) => R.canDive(o, sc)); if (c) R.dive(o, c); }, rng, 600);
    assert.equal(s.phase, 'won', L.name);
  }
});

test('drawing a landing', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene } = await import('../js/invaderslab/scene.js');
  const ctx = fakeCtx();
  for (const [i] of LANDS) {
    const scene = createScene();
    const rng = seeded(i);
    const s = R.newRound(rng, i);
    for (let t = 0; t < 6; t += 1 / 30) { R.autoLand(s); R.step(s, 1 / 30, rng); for (const e of R.takeEvents(s)) scene.onEvent(e, s); }
    scene.update(0.1);
    scene.draw(ctx, s, 1280, 800, 1000);
    scene.draw(ctx, s, 390, 844, 2000);
  }
  assert.deepEqual(ctx.__bad, []);
});
