import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/crawllab/round.js';

const tick = (s, secs = 1 / C.LEVELS[s.index].speed) => C.step(s, secs + 1e-9);

test('every garden is the right shape, with room to start and tunnels in pairs', () => {
  assert.equal(C.LEVELS.length, 10);
  for (const L of C.LEVELS) {
    assert.equal(L.map.length, 14, L.name);
    for (const row of L.map) assert.equal(row.length, 22, L.name);
    const starts = L.map.join('').split('S').length - 1;
    assert.equal(starts, 1, `${L.name}: one start`);
    const m = C.parseMap(L);
    for (let i = 1; i < C.START_LEN; i++) assert.equal(m.solid[m.start.y * m.w + m.start.x - i], 0, `${L.name}: room behind the start`);
    for (const ch of new Set(L.map.join('').replace(/[.#oSLV]/g, ''))) assert.equal(L.map.join('').split(ch).length - 1, 2, `${L.name}: tunnel ${ch} has two holes`);
  }
});

test('a robot player finishes every level without losing a life', () => {
  for (let i = 0; i < C.LEVELS.length; i++) {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = C.newRound(i, seed);
      for (let n = 0; n < 60 * 400 && s.phase !== 'done'; n++) { C.autoplay(s); C.step(s, 1 / 60); }
      assert.ok(s.result?.won, `${C.LEVELS[i].name} seed ${seed}: ate ${s.eaten}`);
      assert.equal(s.result.stars, 3);
      assert.equal(s.body.length, C.START_LEN + C.LEVELS[i].goal);
    }
  }
});

test('it waits for the first press, and never turns straight back on itself', () => {
  const s = C.newRound(0);
  const head = { ...s.body[0] };
  C.step(s, 2);
  assert.deepEqual(s.body[0], head);
  assert.equal(C.setDir(s, 'left'), false, 'not back into its own body');
  assert.equal(C.setDir(s, 'up'), true);
  tick(s, 0);
  assert.deepEqual(s.body[0], { x: head.x, y: head.y - 1 });
  assert.equal(C.setDir(s, 'down'), false);
  assert.equal(C.setDir(s, 'left'), true);
  tick(s);
  assert.deepEqual(s.body[0], { x: head.x - 1, y: head.y - 1 });
});

test('a leaf makes it one longer and counts', () => {
  const s = C.newRound(0);
  const h = s.body[0];
  s.leaves = [{ x: h.x + 1, y: h.y }];
  C.setDir(s, 'right');
  tick(s, 0);
  assert.equal(s.eaten, 1);
  assert.equal(s.body.length, C.START_LEN + 1);
  tick(s);
  assert.equal(s.body.length, C.START_LEN + 1);
  assert.ok(C.takeEvents(s).some((e) => e.type === 'leaf'));
  assert.equal(s.leaves.length, 1, 'a new leaf comes out');
});

test('a hedge or the edge just stops it; turning sets it off again', () => {
  const s = C.newRound(0);
  C.setDir(s, 'up');
  for (let i = 0; i < 20; i++) tick(s);
  assert.equal(s.body[0].y, 0);
  assert.equal(s.stopped, true);
  assert.equal(s.lives, C.LIVES);
  assert.equal(s.phase, 'run');
  C.setDir(s, 'right');
  tick(s);
  assert.equal(s.stopped, false);
  assert.equal(s.body[0].y, 0);
});

test('crawling into its own tail costs a life; it comes back short with its leaves still counted', () => {
  const s = C.newRound(0);
  s.leaves = [];
  s.phase = 'run';
  s.eaten = 4;
  // A curl: the head at (5,5) heading down into its own body at (5,6).
  s.body = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }];
  s.dir = 'down';
  tick(s);
  assert.equal(s.lives, C.LIVES - 1);
  assert.equal(s.phase, 'ouch');
  assert.ok(C.takeEvents(s).some((e) => e.type === 'ouch' && e.why === 'tail'));
  C.step(s, C.OUCH_SECS + 0.1);
  assert.equal(s.phase, 'ready');
  assert.equal(s.body.length, C.START_LEN);
  assert.equal(s.eaten, 4);
});

test('the very end of the tail moves out of the way (chasing your tail is fine)', () => {
  const s = C.newRound(0);
  s.leaves = [];
  s.phase = 'run';
  s.body = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }];
  s.dir = 'down';
  tick(s);
  assert.equal(s.lives, C.LIVES);
  assert.deepEqual(s.body[0], { x: 5, y: 6 });
});

test('three bumps and the try is over, with no stars; lives left are the stars', () => {
  const s = C.newRound(0);
  for (let k = 0; k < C.LIVES; k++) {
    s.leaves = [];
    s.phase = 'run';
    s.body = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }];
    s.dir = 'down';
    tick(s);
  }
  assert.equal(s.phase, 'done');
  assert.deepEqual([s.result.won, s.result.stars], [false, 0]);
  assert.deepEqual([C.starsFor(3), C.starsFor(2), C.starsFor(1)], [3, 2, 1]);
});

test('a ladybug costs a life; tunnels take it across; the edges wrap where the garden does', () => {
  const b = C.newRound(6);
  b.leaves = [];
  b.phase = 'run';
  const h = b.body[0];
  b.bugs = [{ x: h.x + 1, y: h.y, dx: 0, dy: 0 }];
  tick(b);
  assert.equal(b.lives, C.LIVES - 1);

  const t = C.newRound(5);
  t.leaves = [];
  t.phase = 'run';
  t.body = [{ x: 3, y: 1 }, { x: 4, y: 1 }, { x: 5, y: 1 }];
  t.dir = 'left';
  tick(t);
  assert.deepEqual(t.body[0], { x: 18, y: 12 }, 'in at A, out at the other A');

  const w = C.newRound(3);
  w.leaves = [];
  w.phase = 'run';
  w.body = [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }];
  w.dir = 'left';
  tick(w);
  assert.deepEqual(w.body[0], { x: 21, y: 1 });
});

test('boxed in nose-first, pressing back turns it round', () => {
  const s = C.newRound(0);
  s.leaves = [];
  s.phase = 'run';
  s.body = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 2, y: 0 }];
  s.dir = 'up';
  tick(s);
  assert.equal(s.stopped, true);
  assert.ok(C.trapped(s));
  assert.ok(C.takeEvents(s).some((e) => e.type === 'stop' && e.stuck));
  assert.equal(C.setDir(s, 'down'), true);
  assert.deepEqual(s.body[0], { x: 2, y: 0 });
  tick(s);
  assert.deepEqual(s.body[0], { x: 3, y: 0 });
  assert.equal(s.lives, C.LIVES);
});

test('the garden draws cleanly in every level: crawling, bumped, and turning into a butterfly', async () => {
  const { createScene } = await import('../js/crawllab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  for (let i = 0; i < C.LEVELS.length; i++) {
    const s = C.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 70, bottom: 16 });
    for (let n = 0; n < 200; n++) { C.autoplay(s); C.step(s, 1 / 60); }
    scene.draw(ctx, s, 390, 800, 2000, { top: 64, bottom: 180 });
    s.phase = 'ouch';
    for (const e of [{ type: 'leaf', x: 3, y: 3 }, { type: 'ouch', x: 3, y: 3, lives: 2 }, { type: 'done', won: true }]) scene.onEvent(e);
    for (let k = 0; k < 12; k++) { scene.update(0.3); scene.draw(ctx, s, 1000, 700, 3000 + k * 300, {}); }
  }
  assert.deepEqual(ctx.__bad, []);
});
