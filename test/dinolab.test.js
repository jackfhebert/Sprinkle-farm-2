import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/dinolab/round.js';
import { createScene, drawRunner, drawObstacle, drawSweet } from '../js/dinolab/scene.js';
import { fakeCtx } from './fake-ctx.js';

/** Play a round with the robot player; returns the events. */
function play(s, { greedy = true, secs = 120, stopAt = Infinity } = {}) {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase === 'run' && s.x < stopAt; i++) {
    D.autoplay(s, greedy);
    D.step(s, 1 / 60);
    ev.push(...D.takeEvents(s));
  }
  return ev;
}

test('every level can be run clean, with 3 stars, by a careful player', () => {
  for (const [i, L] of D.LEVELS.entries()) {
    const s = D.newRound(i);
    const ev = play(s);
    assert.equal(s.phase, 'won', L.name);
    assert.equal(s.bumps, 0, `${L.name}: no bumps`);
    assert.equal(D.stars(s), 3, L.name);
    assert.ok(ev.some((e) => e.type === 'finish'));
    // A good length for a kid: 20 to 45 seconds.
    assert.ok(s.t > 20 && s.t < 45, `${L.name} takes ${s.t.toFixed(1)}s`);
  }
});

test('levels bring in each thing in turn', () => {
  const seen = D.LEVELS.map((L, i) => new Set(D.newRound(i).obstacles.map((o) => o.kind)));
  assert.deepEqual([...seen[0]], ['gumdrop']);
  assert.ok(seen[2].has('lolly'));
  assert.ok(seen[3].has('tall'));
  for (const L of D.LEVELS) assert.ok(L.say.length < 45);
});

test('the same level is the same course every time', () => {
  const a = D.newRound(3), b = D.newRound(3);
  play(a, { secs: 10 }); play(b, { secs: 10 });
  assert.deepEqual(a.obstacles.map((o) => [o.kind, Math.round(o.x)]), b.obstacles.map((o) => [o.kind, Math.round(o.x)]));
});

test('things are spaced so there is time to land and react', () => {
  for (const [i, L] of D.LEVELS.entries()) {
    const s = D.newRound(i);
    D.fill(s, L.length);
    const o = s.obstacles;
    assert.ok(o[0].x >= 900, 'a clear start');
    for (let j = 1; j < o.length; j++) {
      const gap = (o[j].x - (o[j - 1].x + o[j - 1].w)) / D.speedAt(L, o[j].x);
      assert.ok(gap >= L.gap[0] * 0.9, `${L.name}: ${gap.toFixed(2)}s`);
    }
  }
});

test('jump, double jump, land', () => {
  const s = D.newRound(0);
  assert.ok(D.jump(s));
  for (let i = 0; i < 60 && s.vy > 30; i++) D.step(s, 1 / 60);
  assert.ok(D.jump(s), 'a second jump in the air, near the top');
  assert.equal(D.jump(s), false, 'not a third');
  let top = 0;
  for (let i = 0; i < 120 && (s.h > 0 || s.vy > 0); i++) { D.step(s, 1 / 60); top = Math.max(top, s.h); }
  assert.equal(s.h, 0);
  assert.equal(s.jumps, 0);
  assert.ok(top > 250, `double jump reaches the golden eggs (${top.toFixed(0)})`);
  assert.ok(D.takeEvents(s).some((e) => e.type === 'land'));
});

test('a bump costs a heart and slows you; three and the dino is tired', () => {
  const s = D.newRound(0);
  // Run with no jumping at all.
  const ev = [];
  let slowest = 1;
  for (let i = 0; i < 60 * 60 && s.phase === 'run'; i++) {
    D.step(s, 1 / 60);
    ev.push(...D.takeEvents(s));
    slowest = Math.min(slowest, s.speed / D.speedAt(s.level, s.x));
  }
  assert.ok(slowest < 0.6, 'a bump slows the dino down');
  assert.equal(s.phase, 'tired');
  assert.equal(s.hearts, 0);
  assert.equal(ev.filter((e) => e.type === 'bump').length, D.HEARTS);
  assert.equal(D.stars(s), 0);
  assert.equal(D.summary(s).won, false);
});

test('ducking gets under a lollipop; standing doesn\'t', () => {
  const lolly = { kind: 'lolly', x: 200, ...D.KINDS.lolly, hit: false };
  for (const duck of [true, false]) {
    const s = D.newRound(2);
    s.obstacles = [{ ...lolly }]; s.candies = []; s.total = 0; s.nextX = Infinity;
    D.setDuck(s, duck);
    for (let i = 0; i < 60; i++) D.step(s, 1 / 60);
    assert.equal(s.bumps, duck ? 0 : 1);
  }
});

test('stars by candy; endless keeps going and scores', () => {
  const s = D.newRound(0);
  s.phase = 'won';
  s.total = 100;
  for (const [got, st] of [[100, 3], [70, 3], [69, 2], [40, 2], [10, 1]]) { s.got = got; assert.equal(D.stars(s), st); }
  const e = D.newRound('endless', { seed: 3 });
  play(e, { secs: 60, stopAt: 30000 });
  assert.equal(e.phase, 'run');
  assert.ok(e.speed > e.level.speed[0]);
  assert.equal(D.score(e), D.metres(e) + e.got * 5);
  assert.ok(e.obstacles.length < 60, 'old things are tidied away');
});

test('the scene draws cleanly', () => {
  const ctx = fakeCtx();
  const scene = createScene();
  for (const i of [0, 2, 3, 4, 'endless']) {
    const s = D.newRound(i);
    for (let n = 0; n < 900 && s.phase === 'run'; n++) {
      D.autoplay(s); D.step(s, 1 / 60);
      for (const e of D.takeEvents(s)) scene.onEvent(e);
      scene.update(1 / 60);
      if (n % 30 === 0) scene.draw(ctx, s, n % 60 ? 900 : 390, n % 60 ? 600 : 800, n * 16);
    }
  }
  for (const k of Object.keys(D.KINDS)) drawObstacle(ctx, { kind: k, x: 5, ...D.KINDS[k] }, 0, 0, 1);
  drawRunner(ctx, 0, 0, 1, 0, { duck: true, dizzy: true });
  drawRunner(ctx, 0, 0, 1, 0, { air: true, happy: true });
  drawSweet(ctx, 0, 0, 0, true); drawSweet(ctx, 0, 0, 0, false, 3);
  assert.deepEqual(ctx.__bad, []);
});
