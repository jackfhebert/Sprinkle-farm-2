import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../js/jarlab/round.js';

const run = (s, secs, each = () => {}) => {
  const ev = [];
  for (let i = 0; i < secs * 30 && s.phase !== 'done'; i++) { each(s); J.step(s, 1 / 30); ev.push(...J.takeEvents(s)); }
  return ev;
};
const empty = (s) => { for (const row of s.grid) row.fill(null); };
const blob = (c, tough = 0) => ({ c, kind: 'blob', link: null, tough });
const bean = (c, link = null) => ({ c, kind: 'bean', link });

test('a new jar has blobs at the bottom, none three in a line, and a bean coming in', () => {
  for (const [i, lv] of J.LEVELS.entries()) {
    const s = J.newRound(i, 3);
    assert.equal(J.blobsLeft(s.grid), lv.blobs, lv.name);
    assert.ok(s.piece && s.next, lv.name);
    assert.equal(J.findLines(s.grid).length, 0, `${lv.name} starts with a line`);
    for (let y = 0; y < s.rows; y++) for (let x = 0; x < s.cols; x++) {
      const c = s.grid[y][x];
      if (!c) continue;
      assert.ok(y >= Math.floor(s.rows * 0.42), `${lv.name}: blob too high`);
      if (y < s.rows - 1) assert.ok(s.grid[y + 1][x], `${lv.name}: a gap under a blob`);
    }
    assert.ok(lv.name.length <= 16 && lv.say && lv.blurb, lv.name);
  }
});

test('slide, turn (nudging off the wall) and drop', () => {
  const s = J.newRound(0, 1);
  empty(s);
  s.piece = { x: 2, y: 0, rot: 0, a: { c: 0 }, b: { c: 1 } };
  assert.ok(J.move(s, -1));
  assert.ok(J.move(s, -1));
  assert.equal(J.move(s, -1), false, 'the wall');
  assert.ok(J.rotate(s));
  assert.equal(s.piece.rot, 1);
  assert.deepEqual(J.pieceCells(s.piece).map(([x, y]) => [x, y]), [[0, 1], [0, 0]]);
  J.rotate(s); // back across: against the wall it still fits
  s.piece = { ...s.piece, x: s.cols - 1, rot: 1 };
  assert.ok(J.rotate(s), 'nudged left off the right wall');
  assert.equal(s.piece.x, s.cols - 2);
  s.next = { a: { c: 0 }, b: { c: 0 } };
  J.drop(s);
  const bottom = s.grid[s.rows - 1];
  assert.equal(bottom.filter(Boolean).length, 2);
  assert.ok(s.piece, 'the next one comes in');
});

test('four of a flavour clear (beans and blobs together); loose halves then fall', () => {
  const s = J.newRound(1, 1);
  empty(s);
  const R = s.rows - 1;
  s.grid[R][0] = blob(0);
  s.grid[R - 1][0] = bean(0);
  s.grid[R - 2][0] = bean(0);
  s.grid[R][1] = blob(1);
  s.grid[R - 1][1] = bean(2);
  s.grid[R - 2][1] = bean(2);
  // a bean lands with its 0 on column 0 (four down) and its 1 on column 1
  s.piece = { x: 0, y: 0, rot: 0, a: { c: 0 }, b: { c: 1 } };
  J.drop(s);
  const ev = [...J.takeEvents(s), ...run(s, 3)];
  const clear = ev.find((e) => e.type === 'clear');
  assert.ok(clear);
  assert.ok(clear.cells.some((c) => c.kind === 'blob' && c.c === 0));
  assert.equal(s.grid[R][0], null, 'the 0 blob cleared');
  assert.equal(s.grid[R][1]?.c, 1, 'the 1 blob stays');
  // nothing left floating
  for (let y = 0; y < R; y++) for (let x = 0; x < s.cols; x++) if (s.grid[y][x]?.kind === 'bean' && !s.grid[y][x].link) assert.ok(s.grid[y + 1][x], 'a loose half is floating');
});

test('rainbow beans fit any line, sprinkle bombs clear round them, tough blobs take two', () => {
  const g = Array.from({ length: 6 }, () => Array(6).fill(null));
  g[5] = [bean(0), bean(J.WILD), bean(0), blob(0), null, null];
  assert.equal(J.findLines(g).length, 4);
  g[5] = [bean(1), bean(J.WILD), bean(0), blob(0), null, null];
  assert.equal(J.findLines(g).length, 0, 'a rainbow can join only one flavour');
  // a bomb
  const h = Array.from({ length: 6 }, () => Array(6).fill(null));
  h[5] = [bean(2), bean(2), { ...bean(2), bomb: true }, bean(2), null, null];
  h[4][3] = blob(1); h[4][4] = blob(0);
  const got = J.clearLines(h, J.findLines(h));
  assert.equal(got.bombs, 1);
  assert.equal(h[4][3], null, 'the blob next to the bomb went');
  assert.ok(h[4][4], 'two away stays');
  // tough
  const k = Array.from({ length: 6 }, () => Array(6).fill(null));
  k[5] = [bean(1), bean(1), bean(1), blob(1, 1), null, null];
  J.clearLines(k, J.findLines(k));
  assert.ok(k[5][3], 'still there');
  assert.equal(k[5][3].tough, 0);
});

test('linked halves fall together; a lone half falls by itself', () => {
  const g = Array.from({ length: 5 }, () => Array(3).fill(null));
  g[1][0] = bean(0, 'r'); g[1][1] = bean(1, 'l');
  g[2][1] = blob(2); // holds up the pair by one half
  g[0][2] = bean(3, 'd'); g[1][2] = bean(3, 'u'); // an upright pair, loose
  while (J.settleStep(g));
  assert.equal(g[1][0]?.c, 0, 'a pair held by one half stays');
  assert.equal(g[4][2]?.c, 3);
  assert.equal(g[3][2]?.c, 3);
  g[2][1] = null;
  while (J.settleStep(g));
  assert.equal(g[4][0]?.c, 0);
  assert.equal(g[4][1]?.c, 1);
});

test('when the jar fills up it gets a shake: the beans pour out, the blobs stay, and it counts a spill', () => {
  const s = J.newRound(0, 1);
  empty(s);
  s.grid[s.rows - 1][0] = blob(0);
  // the two middle columns full to the top, flavours taking turns (no lines)
  const m = Math.floor(s.cols / 2) - 1;
  for (let y = 0; y < s.rows; y++) { s.grid[y][m] = bean(y % 2); s.grid[y][m + 1] = bean((y + 1) % 2); }
  assert.equal(J.findLines(s.grid).length, 0);
  s.piece = null;
  s.phase = 'settle';
  s.wait = 0;
  const ev = run(s, 0.1);
  assert.ok(ev.some((e) => e.type === 'spill'));
  assert.equal(s.spills, 1);
  assert.equal(J.blobsLeft(s.grid), 1, 'the blob stays');
  assert.equal(s.grid.flat().filter((c) => c?.kind === 'bean').length, 0, 'the beans poured out');
  assert.ok(s.piece, 'and the next bean comes in');
  assert.equal(J.starsFor(0), 3);
  assert.equal(J.starsFor(1), 2);
  assert.equal(J.starsFor(2), 1);
});

test('a robot player can clear every jar', () => {
  for (const [i, lv] of J.LEVELS.entries()) {
    const s = J.newRound(i, 5);
    run(s, 900, J.autoplay);
    assert.equal(s.phase, 'done', `${lv.name} not finished (${J.blobsLeft(s.grid)} left)`);
  }
});

test('the drawing copes with every level, every event and a phone screen', async () => {
  const { createScene, drawBlob, drawBean } = await import('../js/jarlab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (const [i] of J.LEVELS.entries()) {
    const s = J.newRound(i, 2);
    scene.reset();
    for (let k = 0; k < 300; k++) {
      if (k % 20 === 0) J.autoplay(s);
      J.step(s, 1 / 30);
      for (const e of J.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 30);
      if (k % 30 === 0) for (const [W, H] of [[1280, 760], [390, 844]]) scene.draw(ctx, s, W, H, k * 33, { top: 120, bottom: 100 });
    }
    for (const e of [{ type: 'clear', cells: [{ x: 1, y: 2, c: 0, kind: 'blob' }], blobs: 1, bombs: 1, combo: 2 }, { type: 'spill', beans: [{ x: 1, y: 1, c: 2 }] }, { type: 'land', cells: [{ x: 0, y: 0 }] }, { type: 'done' }]) scene.onEvent(e, s);
    scene.update(0.1);
    scene.draw(ctx, s, 800, 600, 1000, { top: 100, bottom: 90 });
    assert.ok(scene.toCell(scene.view.ox + 1, scene.view.oy + 1));
  }
  drawBlob(ctx, 0, 0, 30, 2, 1, { tough: true });
  drawBean(ctx, 0, 0, 30, { c: J.WILD, link: 'r', bomb: true }, 1);
  assert.deepEqual(ctx.__bad, []);
});
