import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/mazelab/round.js';

const CHASES = M.LEVELS.map((L, i) => [L, i]).filter(([L]) => L.chase);
function play(s, move, secs = 600) {
  const ev = [];
  for (let t = 0; t < secs && s.phase !== 'done'; t += 1 / 30) { move(s); M.step(s, 1 / 30); ev.push(...M.takeEvents(s)); }
  return ev;
}

test('fifteen Kitten Chase levels come after the mouse levels, each with its own name', () => {
  assert.equal(CHASES.length, 15);
  assert.equal(CHASES[0][1], 15);
  assert.equal(new Set(M.LEVELS.map((L) => L.name)).size, M.LEVELS.length);
  for (const [L] of CHASES) {
    assert.ok(L.name.length < 18 && L.say, L.name);
    assert.ok(L.paw > L.mouse && L.mouse > 0 && L.cuddles >= 2, `${L.name}: your kitten is a bit quicker than the mouse`);
  }
});

test('nothing moves until you steer; you steer one kitten and can swap', () => {
  const s = M.newRound(CHASES[1][1]);
  M.step(s, 3);
  assert.equal(s.phase, 'ready');
  assert.ok(M.steerKitten(s, 'up'));
  assert.equal(s.phase, 'play');
  assert.equal(M.steer(s, 'up') && s.level.chase, true);
  assert.equal(s.pick, 0);
  assert.ok(M.pickKitten(s));
  assert.equal(s.pick, 1);
  assert.equal(M.pickKitten(s, 1), false, 'already that one');
  assert.ok(M.takeEvents(s).some((e) => e.type === 'pick'));
});

test('a cuddle sends the mouse back to its spot for a moment; enough cuddles wins', () => {
  const s = M.newRound(CHASES[0][1]);
  M.steerKitten(s, 'up');
  M.step(s, 3); // the kitten is out
  const c = s.cats[0];
  c.state = 'chase';
  Object.assign(s.mouse, { x: c.x, y: c.y, dir: null, k: 0 });
  M.step(s, 1 / 30);
  assert.equal(s.cuddles, 1);
  assert.equal(s.mouse.x, s.start.x);
  assert.ok(s.safe > 0);
  // Safe: no cuddle straight away.
  Object.assign(s.mouse, { x: c.x, y: c.y });
  M.step(s, 1 / 30);
  assert.equal(s.cuddles, 1);
  s.safe = 0;
  Object.assign(s.mouse, { x: c.x, y: c.y });
  M.step(s, 1 / 30);
  assert.equal(s.phase, 'done');
  assert.ok(s.result.won && s.result.chase && s.result.stars >= 1);
});

test('the crumbs come back if the mouse eats them all (no losing)', () => {
  const s = M.newRound(CHASES[0][1]);
  M.steerKitten(s, 'up');
  const n = s.food.size;
  for (const [k, f] of [...s.food]) if (f === 'crumb') s.food.delete(k);
  for (const [k] of [...s.food]) s.food.delete(k);
  M.step(s, 1 / 30);
  assert.ok(s.food.size > 0 && s.food.size <= n);
  assert.equal(s.refills, 1);
});

test('the robot kitten player catches the mouse on every chase level', () => {
  for (const [L, i] of CHASES) {
    for (const tries of [1, 2]) {
      const s = M.newRound(i, tries);
      play(s, M.autoKitten);
      assert.equal(s.phase, 'done', `${L.name} (${tries})`);
      assert.ok(s.result.won && s.result.stars >= 1, L.name);
    }
  }
});

test('stars: how many crumbs you saved', () => {
  assert.equal(M.chaseStars(10, 100), 3);
  assert.equal(M.chaseStars(80, 100), 2);
  assert.equal(M.chaseStars(150, 100), 1);
});

test('drawing a chase', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene } = await import('../js/mazelab/scene.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (const [, i] of CHASES) {
    const s = M.newRound(i);
    play(s, M.autoKitten, 8);
    scene.draw(ctx, s, 800, 600, 1000, { top: 60 });
    s.safe = 1; scene.onEvent({ type: 'cuddle', x: 2, y: 2, n: 1, of: 3 });
    scene.update(0.1);
    scene.draw(ctx, s, 390, 844, 2000);
  }
  assert.deepEqual(ctx.__bad, []);
});
