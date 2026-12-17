import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/choclab/round.js';

test('every level can be solved for 3 stars with its hint, and none is solved with nothing placed', () => {
  assert.equal(C.LEVELS.length, 15);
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

// ---- The weird levels -----------------------------------------------------------------------

const level = (i) => C.LEVELS.findIndex((L) => L.name === i);

test('bouncy chocolate bounces off a plank; normal chocolate does not', () => {
  const rise = (i) => {
    const s = C.newRound(i);
    C.placePlank(s, 0, s.level.spouts[0].x, 400, 0);
    C.pour(s);
    let fell = false, up = 0;
    for (let n = 0; n < 1.5 / C.DT; n++) {
      C.step(s);
      for (const d of s.drops) { if (d.y > 360) fell = true; if (fell && d.vy < up) up = d.vy; }
    }
    return up;
  };
  assert.ok(rise(level('Bouncy Choc')) < -300, 'it bounced up');
  assert.ok(rise(0) > -150, 'plain chocolate just splats');
});

test('upside down: chocolate falls up, and floats off into the sky if nothing stops it', () => {
  const i = level('Upside Down');
  const s = C.newRound(i);
  C.pour(s);
  for (let n = 0; n < 0.6 / C.DT; n++) C.step(s);
  const sp = s.level.spouts[0];
  assert.ok(Math.min(...s.drops.map((d) => d.y)) < sp.y - 200, 'the first ones are well up');
  assert.ok(s.drops.every((d) => d.y < sp.y + 40), 'none fall down');
  const r = C.runPour(C.newRound(i));
  assert.equal(r.spilled, r.total, 'all floated off');
  const m = s.level.moulds[0];
  assert.equal(C.mouldWalls(m)[2][1], m.y, 'its bottom wall is at the top: open below');
});

test('magic holes: chocolate in one pops out the other, going the same way', () => {
  const i = level('Magic Holes');
  const s = C.newRound(i);
  const h = s.level.holes[0];
  C.pour(s);
  s.drops = [{ x: h.ax - C.HOLE_R - 3, y: h.ay, vx: 600, vy: 0, c: 'milk', src: 0 }];
  s.lost = [s.level.spouts[0].n - 1];
  for (let n = 0; n < 4; n++) C.step(s);
  const d = s.drops[0];
  assert.ok(Math.hypot(d.x - h.bx, d.y - h.by) < C.HOLE_R + 10, 'out at the other hole');
  assert.ok(d.vx > 300, 'still going right');
  assert.ok(C.takeEvents(s).some((e) => e.type === 'whoosh'));
});

test('wobbly gravity swings down, up and down, then settles down; the lid holds it in', () => {
  const L = C.LEVELS[level('Wobbly Gravity')];
  assert.equal(C.gravityAt(L, 0), C.GRAVITY);
  assert.ok(C.gravityAt(L, L.wobble.period / 2) < -C.GRAVITY * 0.9, 'up');
  assert.ok(C.gravityAt(L, L.wobble.period) > C.GRAVITY * 0.9, 'down again');
  assert.equal(C.gravityAt(L, L.wobble.secs + 1), C.GRAVITY, 'then it settles');
  assert.equal(C.gravityAt(C.LEVELS[0], 3), C.GRAVITY, 'normal levels never wobble');
  const s = C.newRound(level('Wobbly Gravity'));
  C.useHint(s);
  C.pour(s);
  let top = Infinity;
  while (s.phase === 'pour') { C.step(s); for (const d of s.drops) top = Math.min(top, d.y); }
  assert.ok(top < 40, 'it went right up to the lid');
  assert.ok(top > 0, 'but not through it');
  assert.ok(s.t > L.wobble.secs, 'the pour waits for the wobbling to stop');
});
