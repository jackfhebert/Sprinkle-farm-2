import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../js/blockslab/round.js';

const empty = (s) => { s.grid = Array.from({ length: K.ROWS }, () => Array(K.COLS).fill(null)); };
const fill = (s, y, gap) => { s.grid[y] = Array.from({ length: K.COLS }, (_, x) => (x === gap ? null : { c: 0 })); };

test('a robot that plays like a child (a key every few moments, holding down) mends every level with all its tries', () => {
  assert.equal(K.LEVELS.length, 10);
  for (let i = 0; i < K.LEVELS.length; i++) {
    for (const seed of [1, 2, 3]) {
      const s = K.newRound(i, seed);
      for (let n = 0; n < 60 * 600 && s.phase !== 'done'; n++) { if (n % 10 === 0) K.autoplay(s, { slow: true }); K.step(s, 1 / 60); }
      assert.ok(s.result?.won, `${K.LEVELS[i].name} seed ${seed}: ${s.lines} rows`);
      assert.equal(s.result.stars, 3, `${K.LEVELS[i].name} seed ${seed}`);
    }
  }
});

test('the seven pieces each have four cells, and turning four times comes back', () => {
  for (const kind of Object.keys(K.PIECES)) {
    assert.equal(K.shape(kind, 0).length, 4);
    assert.deepEqual(K.shape(kind, 4), K.shape(kind, 0));
  }
});

test('every seven pieces are one of each (so a long one always comes)', () => {
  const s = K.newRound(0);
  const seen = [s.piece.kind];
  for (let i = 0; i < 13; i++) { K.hardDrop(s); empty(s); seen.push(s.piece.kind); }
  assert.equal(new Set(seen.slice(0, 7)).size, 7);
  assert.equal(new Set(seen.slice(7, 14)).size, 7);
});

test('blocks fall by themselves, slide, turn, stop at the walls, and drop', () => {
  const s = K.newRound(0);
  const y0 = s.piece.y;
  K.step(s, 1.05 / s.level.speed);
  assert.equal(s.piece.y, y0 + 1);
  const x0 = s.piece.x;
  assert.equal(K.move(s, -1), true);
  assert.equal(s.piece.x, x0 - 1);
  while (K.move(s, -1));
  assert.ok(K.cellsOf(s.piece.kind, s.piece.r, s.piece.x, s.piece.y).some(([x]) => x === 0));
  const id = s.piece.id;
  K.hardDrop(s);
  assert.notEqual(s.piece.id, id);
  assert.ok(s.grid[K.ROWS - 1].some(Boolean));
});

test('turning next to a wall nudges the piece off it', () => {
  const s = K.newRound(0);
  s.piece = { kind: 'I', r: 1, x: -2, y: 5, id: 99 };
  assert.ok(K.fits(s, 'I', 1, -2, 5));
  assert.equal(K.rotate(s, 1), true);
  assert.ok(K.cellsOf('I', s.piece.r, s.piece.x, s.piece.y).every(([x]) => x >= 0 && x < K.COLS));
});

test('a full row mends and everything above drops down', () => {
  const s = K.newRound(0);
  empty(s);
  fill(s, K.ROWS - 1, 0);
  s.grid[K.ROWS - 2][5] = { c: 2 };
  // A long piece standing up, dropped into the gap.
  s.piece = { kind: 'I', r: 1, x: -2, y: 0, id: 50 };
  K.hardDrop(s);
  const ev = K.takeEvents(s);
  assert.ok(ev.some((e) => e.type === 'lines' && e.n === 1));
  assert.equal(s.lines, 1);
  assert.equal(s.grid[K.ROWS - 1][5]?.c, 2, 'the block above came down');
  assert.ok(s.grid[K.ROWS - 1][0], 'the rest of the long piece came down too');
});

test('rubble starts at the bottom with one gap a row; aftershocks push up more', () => {
  const s = K.newRound(3);
  for (let y = K.ROWS - K.LEVELS[3].rubble; y < K.ROWS; y++) assert.equal(s.grid[y].filter(Boolean).length, K.COLS - 1);
  const a = K.newRound(4);
  const before = a.grid.filter((r) => r.some(Boolean)).length;
  a.piece = null;
  a.shakeT = a.level.shake - 0.01;
  K.step(a, 0.02);
  assert.ok(K.takeEvents(a).some((e) => e.type === 'shake'));
  assert.equal(a.grid.filter((r) => r.some(Boolean)).length, before + 1);
});

test('piled to the top: the ground shakes it off and it costs a try; rows mended still count', () => {
  const s = K.newRound(0);
  s.lines = 3;
  for (let y = 0; y < K.ROWS; y++) fill(s, y, y % K.COLS);
  K.hardDrop(s);
  assert.equal(s.lives, K.LIVES - 1);
  assert.equal(s.phase, 'ouch');
  assert.equal(s.lines, 3);
  K.step(s, K.OUCH_SECS + 0.1);
  assert.equal(s.phase, 'play');
  assert.equal(s.grid.flat().filter(Boolean).length, 0);
  assert.ok(s.piece);
});

test('three times too high and the try is over; mending enough rows wins, stars for tries left', () => {
  const s = K.newRound(0);
  for (let k = 0; k < K.LIVES; k++) {
    for (let y = 0; y < K.ROWS; y++) fill(s, y, y % K.COLS);
    if (s.phase === 'ouch') K.step(s, K.OUCH_SECS + 0.1);
    if (s.piece) K.hardDrop(s);
  }
  assert.equal(s.phase, 'done');
  assert.deepEqual([s.result.won, s.result.stars], [false, 0]);

  const w = K.newRound(0);
  w.lines = w.level.lines - 1;
  empty(w);
  fill(w, K.ROWS - 1, 0);
  w.piece = { kind: 'I', r: 1, x: -2, y: 0, id: 70 };
  K.hardDrop(w);
  assert.equal(w.phase, 'done');
  assert.deepEqual([w.result.won, w.result.stars], [true, 3]);
});

test('the well draws cleanly in every level', async () => {
  const { createScene } = await import('../js/blockslab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  for (let i = 0; i < K.LEVELS.length; i++) {
    const s = K.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 80 });
    for (let n = 0; n < 600 && s.phase !== 'done'; n++) {
      if (n % 6 === 0) K.autoplay(s, { slow: true });
      K.step(s, 1 / 60);
      for (const e of K.takeEvents(s)) scene.onEvent(e);
    }
    scene.onEvent({ type: 'lines', rows: [20, 21], n: 2 });
    scene.onEvent({ type: 'topout', lives: 2 });
    for (let k = 0; k < 5; k++) { scene.update(0.1); scene.draw(ctx, s, 390, 800, 2000 + k * 100, { top: 64, bottom: 80 }); }
  }
  assert.deepEqual(ctx.__bad, []);
});
