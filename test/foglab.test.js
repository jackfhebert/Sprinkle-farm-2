import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/foglab/round.js';
import { createScene, drawBoat, drawLighthouse, drawRock } from '../js/foglab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const sail = (s, max = 120) => {
  const ev = [];
  while (s.phase === 'play' && s.time < max) { R.autoplay(s); R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); }
  return ev;
};

test('fifteen seas, each the same every time, with a way round the rocks to the dock', () => {
  assert.equal(R.LEVELS.length, 15);
  R.LEVELS.forEach((L, i) => {
    assert.ok(L.say.length < 45 && L.blurb.length < 30, L.name);
    const a = R.sea(i);
    assert.ok(R.route(a, a.start, a.dock), `${L.name} has a way through`);
    assert.equal(a.houses.length, L.houses, `${L.name} lighthouses`);
    assert.deepEqual(R.newRound(i, 1).sea, R.newRound(i, 99).sea, 'same sea each try');
  });
});

test('the robot captain gets every boat to the dock', () => {
  R.LEVELS.forEach((L, i) => {
    const s = R.newRound(i);
    const ev = sail(s);
    assert.equal(s.phase, 'done', L.name);
    assert.ok(s.time > 4 && s.time < 60, `${L.name}: ${s.time.toFixed(1)}s`);
    assert.ok(s.stars >= 1);
    assert.ok(ev.some((e) => e.type === 'done'));
    if (!L.bergs) assert.ok(s.bonks <= 1, `${L.name}: ${s.bonks} bonks`);
  });
});

test('the lantern clears the fog round the boat; a lighthouse clears it for good', () => {
  const s = R.newRound(8); // Rolling Fog
  assert.ok(R.fogAt(s, s.boat.x, s.boat.y) < 0.05);
  assert.ok(R.fogAt(s, s.sea.w / 2, s.sea.h / 2) > 0.95);
  const lh = s.houses[0];
  s.boat.x = lh.x + lh.r + R.BOAT_R + 30; s.boat.y = lh.y;
  R.step(s, 1 / 60);
  assert.ok(R.takeEvents(s).some((e) => e.type === 'lit'));
  // Sail off: the fog rolls back in where the boat was, but not round the lighthouse.
  const spot = { x: s.boat.x, y: s.boat.y };
  s.boat.x = 40; s.boat.y = 40;
  for (let i = 0; i < 60 * 30; i++) R.step(s, 1 / 60);
  assert.ok(R.fogAt(s, lh.x, lh.y) < 0.05, 'kept clear');
  assert.ok(R.fogAt(s, spot.x + 200, spot.y + 120) > 0.5 || R.fogAt(s, lh.x - 400, lh.y) > 0.5, 'rolled back in');
});

test('rocks bonk the boat back without harm, and only count once per bump', () => {
  const s = R.newRound(1);
  const r = s.sea.rocks[0];
  s.boat.x = r.x - r.r - R.BOAT_R - 30; s.boat.y = r.y;
  R.steerWay(s, 1, 0);
  for (let i = 0; i < 60; i++) R.step(s, 1 / 60);
  assert.equal(s.bonks, 1);
  assert.ok(Math.hypot(s.boat.x - r.x, s.boat.y - r.y) >= r.r + R.BOAT_R - 0.5, 'not inside the rock');
  assert.equal(R.starsFor(0), 3);
  assert.equal(R.starsFor(2), 2);
  assert.equal(R.starsFor(9), 1);
});

test('drawing a voyage is clean', () => {
  for (const i of [0, 5, 7, 14]) {
    const ctx = fakeCtx();
    const scene = createScene();
    const s = R.newRound(i);
    for (let f = 0; f < 60 * 20 && s.phase === 'play'; f++) {
      R.autoplay(s); R.step(s, 1 / 60);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (f % 120 === 0) scene.draw(ctx, s, f % 240 ? 1000 : 380, f % 240 ? 700 : 760, 0, { top: 84, bottom: 24 });
    }
    assert.deepEqual(ctx.__bad, [], R.LEVELS[i].name);
  }
  const ctx = fakeCtx();
  drawBoat(ctx, 50, 50, 20, 1, 2);
  drawLighthouse(ctx, 50, 50, 34, true, 1);
  drawRock(ctx, 50, 50, 30, 3);
  assert.deepEqual(ctx.__bad, []);
});
