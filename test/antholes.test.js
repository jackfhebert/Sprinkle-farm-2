// Sugar Ants: Wormholes (islands in space, joined by swirls).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const WORM = R.LEVELS.findIndex((L) => L.name === 'Wormholes');
const run = (s, secs = 400) => { for (let k = 0; k < 30 * secs && s.phase === 'wave'; k++) R.step(s, 1 / 30); };
const LAYOUTS = [{}, { tall: true }, { flipX: true, seed: 1 }, { flipY: true, tall: true, seed: 2 }];

test('Wormholes: the only way across is through the swirls', () => {
  assert.equal(WORM, 103);
  for (const o of LAYOUTS) {
    const s = R.newRound(WORM, o), [tr] = R.openTrails(s);
    assert.equal(tr.shut, false);
    let jumps = 0;
    for (let i = 1; i < tr.cells.length; i++) {
      const [a, b] = [tr.cells[i - 1], tr.cells[i]];
      if (Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 1) { jumps++; assert.deepEqual(R.farEnd(s, ...a), b); }
      assert.ok(!s.voids.has(b.join()), 'never out in space');
    }
    assert.equal(jumps, 2);
  }
});

test('an ant goes there and back through the swirls with a candy', () => {
  for (const o of LAYOUTS) {
    const s = R.newRound(WORM, o);
    s.level = { ...s.level, waves: [[['worker', 1, 1]], []] };
    R.sendWave(s);
    let warps = 0;
    for (let k = 0; k < 30 * 300 && s.phase === 'wave'; k++) {
      R.step(s, 1 / 30);
      warps += R.takeEvents(s).filter((e) => e.type === 'warp').length;
      for (const a of s.ants) assert.ok(!s.voids.has(R.cellAt(a.x, a.y).join()), 'not in space');
    }
    assert.equal(warps, 4);
    assert.equal(s.stolen, 1);
  }
});

test('you move the blue swirl between waves, on the middle island only, and the way changes', () => {
  const s = R.newRound(WORM), was = R.trailWith(s);
  assert.equal(R.moveHole(s, 14, 5), false, 'not by the basket');
  assert.equal(R.moveHole(s, 3, 5), false, 'not in space');
  assert.equal(R.moveHole(s, 7, 3), false, 'not on a thing');
  assert.equal(R.moveHole(s, 10, 8), false, 'not where the pink one lands');
  assert.ok(R.moveHole(s, 11, 9));
  assert.ok(R.trailWith(s) > was);
  assert.equal(R.canBuildHere(s, 11, 9), false);
  assert.ok(R.canBuildHere(s, 10, 5), 'the old place is free again');
  R.sendWave(s);
  assert.equal(R.moveHole(s, 4, 4), false, 'not during a wave');
});

test('the pink swirl hops after each wave, never onto a tower', () => {
  const s = R.newRound(WORM), seen = new Set();
  s.level = { ...s.level, waves: s.level.waves.map(() => [['worker', 1, 1]]), tough: 0.01 };
  for (const h of s.hops) assert.equal(R.canBuildHere(s, ...h), false);
  R.build(s, 'lollipop', 5, 2);
  while (s.phase === 'build') { seen.add(s.holes[0].b.join()); R.sendWave(s); run(s); }
  assert.equal(seen.size, 4);
});

test('the robot wins with stars, on both layouts', () => {
  for (const tall of [false, true]) {
    const s = R.newRound(WORM, { seed: 3, tall });
    while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); run(s); R.takeEvents(s); }
    assert.equal(s.phase, 'won');
    assert.ok(R.summary(s).stars >= 2);
  }
});

test('it draws without trouble, building, moving and fighting', () => {
  for (const [W, H, tall] of [[1280, 800, false], [390, 844, true]]) {
    const ctx = fakeCtx(), s = R.newRound(WORM, { tall }), scene = createScene(), pad = { top: 70, bottom: 130 };
    scene.reset(); scene.moving = true;
    scene.draw(ctx, s, W, H, 0, pad);
    scene.moving = false; scene.picked = 'wafer'; scene.hover = { c: 5, r: 5 };
    s.sugar = 300; R.autoBuild(s); s.wave = 8; R.sendWave(s);
    for (let k = 0; k < 30; k++) {
      for (let n = 0; n < 20; n++) R.step(s, 1 / 30);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(0.3); scene.draw(ctx, s, W, H, k * 300, pad);
    }
    assert.deepEqual(ctx.__bad, []);
  }
});

test('wall a swirl right in, and the ants chew through (nobody is stuck going round and round)', () => {
  for (const end of ['pink', 'blue']) {
    const s = R.newRound(WORM);
    s.level = { ...s.level, waves: [[['worker', 2, 1]], []] };
    s.sugar = 999;
    const [c, r] = end === 'pink' ? s.holes[0].b : s.holes[1].a;
    for (let x = c - 1; x <= c + 1; x++) for (let y = r - 1; y <= r + 1; y++) R.build(s, 'wafer', x, y);
    assert.equal(R.openTrails(s)[0].shut, true);
    R.sendWave(s); run(s, 240);
    assert.equal(s.phase, 'build', `${end}: the wave ends`);
    assert.ok(s.stats.eaten > 0);
  }
});
