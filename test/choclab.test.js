import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/choclab/round.js';

test('every level can be solved for 3 stars with its hint, and none is solved with nothing placed', () => {
  assert.equal(C.LEVELS.length, 10);
  for (const [i, L] of C.LEVELS.entries()) {
    assert.ok((L.hint.planks ?? []).length <= L.planks, `${L.name}: hint uses too many planks`);
    assert.ok((L.hint.ink ?? []).reduce((n, st) => n + C.strokeLen(st), 0) <= L.ink, `${L.name}: hint uses too much pen`);
    const s = C.newRound(i);
    C.useHint(s);
    const r = C.runPour(s);
    assert.equal(s.phase, 'done', L.name);
    assert.equal(r.stars, 3, `${L.name}: hint got ${(r.share * 100).toFixed(0)}%`);
    const bare = C.runPour(C.newRound(i));
    assert.equal(bare.stars, 0, `${L.name}: solved with nothing placed (${(bare.share * 100).toFixed(0)}%)`);
    assert.ok(L.say.length < 45);
  }
});

test('a pour is the same every time', () => {
  const a = C.newRound(0), b = C.newRound(0);
  C.useHint(a); C.useHint(b);
  assert.deepEqual(C.runPour(a), C.runPour(b));
});

test('planks: only as many as the level gives, kept on the board, and only while building', () => {
  const s = C.newRound(1); // two planks
  assert.ok(C.placePlank(s, 0, 300, 300, 0.2));
  assert.ok(C.placePlank(s, 1, -500, 9999, 7));
  assert.ok(!C.placePlank(s, 2, 300, 300, 0), 'no third plank');
  assert.equal(s.planks.length, 2);
  assert.ok(s.planks[1].x >= 0 && s.planks[1].y < C.FLOOR);
  assert.ok(Math.abs(s.planks[1].a) <= Math.PI);
  assert.ok(C.removePlank(s, 0));
  assert.equal(s.planks.length, 1);
  C.pour(s);
  assert.ok(!C.placePlank(s, 1, 300, 300, 0), 'no building while it pours');
  assert.ok(!C.removePlank(s, 0));
  C.again(s);
  assert.equal(s.phase, 'build');
  assert.equal(s.planks.length, 1, 'pour again keeps the planks');
});

test('the pen runs out, and a stroke is cut short when it does', () => {
  const s = C.newRound(2); // 220 of pen
  assert.equal(C.inkLeft(s), 220);
  const st = C.addStroke(s, [[100, 100], [250, 100], [400, 100]]);
  assert.ok(st);
  assert.ok(Math.abs(C.strokeLen(st) - 220) < 1e-6);
  assert.equal(C.inkLeft(s), 0);
  assert.equal(C.addStroke(s, [[100, 200], [200, 200]]), null);
  assert.ok(C.removeStroke(s, 0));
  assert.equal(C.inkLeft(s), 220);
  assert.equal(C.addStroke(C.newRound(0), [[0, 0], [100, 0]]), null, 'no pen on level 1');
});

test('white chocolate in the milk mould does not count', () => {
  const s = C.newRound(7); // Milk and White: white mould on the left, milk on the right
  const [white, milk] = s.level.moulds;
  const at = (m, c) => ({ x: m.x + m.w / 2, y: m.y + m.h - 10, vx: 0, vy: 0, c });
  s.drops = [at(white, 'white'), at(white, 'white'), at(milk, 'white'), at(milk, 'milk'), { x: 600, y: 100, vx: 0, vy: 0, c: 'milk' }];
  const r = C.tally(s);
  assert.equal(r.good, 3);
  assert.equal(r.wrong, 1);
  assert.equal(r.total, 260);
});

test('stars by the share saved', () => {
  assert.equal(C.starsFor(0.39), 0);
  assert.equal(C.starsFor(0.4), 1);
  assert.equal(C.starsFor(0.7), 2);
  assert.equal(C.starsFor(0.9), 3);
});

test('the board draws cleanly in every level, building and pouring', async () => {
  const { createScene, fit } = await import('../js/choclab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  for (let i = 0; i < C.LEVELS.length; i++) {
    const s = C.newRound(i);
    C.useHint(s);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 70, bottom: 80 }, { sel: 0, handles: true, stroke: [[10, 10], [60, 40]] });
    C.pour(s);
    for (let k = 0; k < 300; k++) C.step(s);
    for (const e of C.takeEvents(s)) scene.onEvent(e, s);
    scene.update(0.2);
    scene.draw(ctx, s, 390, 800, 2000, { top: 64, bottom: 120 }, {});
  }
  assert.deepEqual(ctx.__bad, []);
  const v = fit(1200, 900, { top: 100, bottom: 100 });
  assert.ok(v.k > 0 && v.k <= 1);
});
