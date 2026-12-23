import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/surflab/round.js';
import { createScene, drawCherry, drawSurfer } from '../js/surflab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const ride = (i, holdFn, max = 200) => {
  const s = R.newRound(i);
  const ev = [];
  while (s.phase === 'play' && s.time < max) { holdFn(s); R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); }
  return { s, ev };
};

test('fifteen levels; the robot rides each in good time and grabs every cherry', () => {
  assert.equal(R.LEVELS.length, 15);
  R.LEVELS.forEach((L, i) => {
    assert.ok(L.say.length < 45 && L.blurb.length < 30, L.name);
    const { s, ev } = ride(i, R.autoplay);
    assert.equal(s.phase, 'done', L.name);
    assert.ok(s.time > 8 && s.time < 45, `${L.name}: ${s.time.toFixed(1)}s`);
    assert.ok(s.total >= 8, `${L.name} has ${s.total} cherries`);
    assert.equal(s.got, s.total, L.name);
    assert.equal(s.stars, 3);
    assert.ok(ev.some((e) => e.type === 'jump' || e.type === 'bounce'), `${L.name} has jumps`);
  });
});

test('you never get stuck: never pressing, or always pressing, still reaches the end (with fewer cherries)', () => {
  for (const i of [0, 4, 9, 14]) {
    for (const f of [(s) => R.hold(s, false), (s) => R.hold(s, true)]) {
      const { s } = ride(i, f, 120);
      assert.equal(s.phase, 'done', R.LEVELS[i].name);
      assert.ok(s.stars >= 1);
    }
    assert.ok(ride(i, (s) => R.hold(s, false)).s.got < R.newRound(i).total || i === 0);
  }
});

test('pressing down a hill goes faster than not', () => {
  const L = R.LEVELS[1];
  const go = (hold) => {
    const s = R.newRound(1);
    // Start at the top of a downhill.
    let x = 1200;
    while (R.slope(L, x) > -0.3) x += 5;
    Object.assign(s.me, { x, y: R.height(L, x), speed: 300, ground: true });
    for (let i = 0; i < 20; i++) { R.hold(s, hold); R.step(s, 1 / 60); }
    return s.me.speed;
  };
  assert.ok(go(true) > go(false) + 20);
});

test('stars: most cherries for three, about half for two, and one for finishing', () => {
  assert.equal(R.starsFor(8, 10), 3);
  assert.equal(R.starsFor(5, 10), 2);
  assert.equal(R.starsFor(0, 10), 1);
});

test('drawing a ride is clean', () => {
  for (const i of [0, 4, 7, 10, 14]) {
    const ctx = fakeCtx();
    const scene = createScene();
    const s = R.newRound(i);
    for (let f = 0; f < 60 * 40 && s.phase === 'play'; f++) {
      R.autoplay(s); R.step(s, 1 / 60);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (f % 20 === 0) scene.draw(ctx, s, f % 40 ? 1000 : 380, f % 40 ? 700 : 760, 0, { top: 84, bottom: 24 });
    }
    assert.deepEqual(ctx.__bad, [], R.LEVELS[i].name);
  }
  const ctx = fakeCtx();
  drawSurfer(ctx, 50, 50, 30, 0.3, 1, 2, true);
  drawCherry(ctx, 50, 50, 12, 1, true);
  assert.deepEqual(ctx.__bad, []);
});
