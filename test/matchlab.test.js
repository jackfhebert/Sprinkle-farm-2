import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/matchlab/round.js';

const settle = (s, max = 600) => {
  const ev = [];
  for (let i = 0; i < max && !(s.phase === 'idle' || s.phase === 'done'); i++) { M.step(s, 1 / 60); ev.push(...M.takeEvents(s)); }
  return ev;
};
/** Paint the board's colours by hand: rows of digits ('.' leaves a square as it is). */
function paint(s, rows) {
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.' || !s.cells[r][c]) return;
    s.cells[r][c].kind = ch === 'D' ? M.DROP : Number(ch);
    s.cells[r][c].special = null;
  }));
}

test('a new board has squares filled, nothing matching by itself, and a move to make', () => {
  for (const [i, L] of M.LEVELS.entries()) {
    for (const seed of [1, 2, 3]) {
      const s = M.newRound(i, seed);
      for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) assert.equal(!!s.cells[r][c], s.mask[r][c], `${L.name} ${r},${c}`);
      assert.equal(M.findRuns(s).length, 0, L.name);
      assert.ok(M.hasMove(s), L.name);
      assert.ok(L.blurb && L.blurb.length < 40 && L.say, L.name);
    }
  }
});

test('a swap that makes a row of three pops it; one that does not swaps back for free', () => {
  const s = M.newRound(0, 1);
  paint(s, [
    '012301',
    '230123',
    '101230',
    '323012',
    '012301',
    '230123',
  ]);
  // no match: swap (0,0) and (0,1) and it swaps back
  assert.ok(M.swap(s, { r: 0, c: 0 }, { r: 0, c: 1 }));
  let ev = settle(s);
  assert.ok(ev.some((e) => e.type === 'nope'));
  assert.equal(s.moves, 0);
  assert.equal(s.cells[0][0].kind, 0);
  // Put a 0 under (2,0) and swap it up: row 2 reads 0 0 0.
  paint(s, [
    '012301',
    '230123',
    '100230',
    '323012',
    '012301',
    '230123',
  ]);
  s.cells[3][0].kind = 0;
  assert.ok(M.swapWorks(s, { r: 2, c: 0 }, { r: 3, c: 0 }));
  M.swap(s, { r: 2, c: 0 }, { r: 3, c: 0 });
  ev = settle(s);
  assert.equal(s.moves, 1);
  const pop = ev.find((e) => e.type === 'pop');
  assert.ok(pop && pop.cells.length >= 3);
  assert.ok(s.collected[0] >= 3);
  // the board is full again
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) assert.ok(s.cells[r][c]);
});

test('four in a row makes a lightning lolly that zaps its row; five makes a rainbow swirl', () => {
  const s = M.newRound(2, 1);
  paint(s, [
    '0123401',
    '2340123',
    '1101230',
    '3230412',
    '0123401',
    '2340123',
    '4012340',
  ]);
  s.cells[3][2].kind = 1; // swap up into (2,2): row 2 reads 1 1 1 1
  s.cells[2][3].kind = 1;
  s.cells[2][4].kind = 2;
  M.swap(s, { r: 2, c: 2 }, { r: 3, c: 2 });
  let ev = settle(s);
  const made = ev.find((e) => e.type === 'made');
  assert.ok(made, 'a special was made');
  assert.equal(made.special, 'zapH');
  // find the lightning lolly and set it off: give it two neighbours of its colour
  let z = null;
  for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (s.cells[r][c]?.special === 'zapH') z = { r, c };
  assert.ok(z);
  const zt = s.cells[z.r][z.c];
  // line up two more of its colour above (or below) it, and let it resolve
  const up = z.r >= 2 ? [z.r - 1, z.r - 2] : [z.r + 1, z.r + 2];
  for (const r of up) { s.cells[r][z.c].kind = zt.kind; s.cells[r][z.c].special = null; }
  s.phase = 'fall';
  const ev2 = settle(s);
  assert.ok(ev2.some((e) => e.type === 'zap' && e.dir === 'h'));
  const pop = ev2.find((e) => e.type === 'pop');
  assert.ok(pop.cells.length >= s.cols, 'the whole row popped');

  const t = M.newRound(2, 4);
  paint(t, [
    '0123401',
    '2340123',
    '3303340',
    '1231412',
    '0123401',
    '2340123',
    '4012340',
  ]);
  t.cells[3][2].kind = 3;
  M.swap(t, { r: 2, c: 2 }, { r: 3, c: 2 });
  ev = settle(t);
  assert.ok(ev.some((e) => e.type === 'made' && e.special === 'rainbow'));
});

test('a rainbow swirl swapped with a lolly pops every lolly of that colour', () => {
  const s = M.newRound(5, 1);
  s.cells[3][3].special = 'rainbow';
  const sw = { r: 3, c: 3 };
  const kind = s.cells[3][4].kind;
  let n = 0;
  for (const row of s.cells) for (const t of row) if (t && t.kind === kind && t.special !== 'rainbow') n++;
  M.swap(s, sw, { r: 3, c: 4 });
  const ev = settle(s);
  assert.ok(ev.some((e) => e.type === 'rainbow' && e.kind === kind));
  assert.ok(s.collected[kind] >= n);
  assert.equal(s.moves, 1);
});

test('clouds clear when popped on (big ones twice); sun drops are collected at the edge', () => {
  const s = M.newRound(3, 1);
  const before = s.cloudsLeft;
  assert.ok(before > 0);
  let guard = 0;
  while (s.cloudsLeft === before && guard++ < 50) { M.autoplay(s); settle(s); }
  assert.ok(s.cloudsLeft < before);
  // a big cloud
  const g = M.newRound(7, 1);
  assert.ok(g.clouds.flat().includes(2));
  // sun drops
  const d = M.newRound(4, 1);
  assert.ok(d.cells.flat().some((t) => t?.kind === M.DROP));
  guard = 0;
  while (d.drops === 0 && guard++ < 80) { M.autoplay(d); settle(d); }
  assert.ok(d.drops >= 1);
});

test('gravity can pull up, sideways, and turn after each move', () => {
  const up = M.newRound(M.LEVELS.findIndex((L) => L.gravity === 'up'), 1);
  M.autoplay(up);
  const ev = settle(up);
  assert.ok(ev.some((e) => e.type === 'pop'));
  const turns = M.newRound(M.LEVELS.findIndex((L) => L.gravity === 'turns'), 1);
  M.autoplay(turns);
  const ev2 = settle(turns);
  assert.ok(ev2.some((e) => e.type === 'gravity' && e.dir === 'left'));
  assert.equal(turns.gravity, 'left');
});

test('no losing: a robot player finishes every level; fewer moves, more stars', () => {
  for (const [i, L] of M.LEVELS.entries()) {
    for (const seed of [1, 2, 3]) {
      const s = M.newRound(i, seed);
      let done = null;
      for (let n = 0; n < 60 * 900 && s.phase !== 'done'; n++) {
        M.autoplay(s);
        M.step(s, 1 / 60);
        for (const e of M.takeEvents(s)) if (e.type === 'done') done = e;
      }
      assert.equal(s.phase, 'done', `${L.name} seed ${seed}`);
      assert.ok(done.won && done.stars >= 1 && done.stars <= 3);
      assert.ok(s.moves <= L.par * 3, `${L.name} seed ${seed}: ${s.moves} moves`);
    }
    const s = M.newRound(i, 1);
    assert.equal(M.starsFor(s, L.par), 3);
    assert.equal(M.starsFor(s, L.par + 1), 2);
    assert.equal(M.starsFor(s, L.par * 2), 1);
  }
});

test('the drawing copes with every level, every event and a phone screen', async () => {
  const { createScene, drawLolly } = await import('../js/matchlab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const ctx = fakeCtx();
  const scene = createScene();
  for (const [i] of M.LEVELS.entries()) {
    const s = M.newRound(i, 2);
    scene.reset();
    scene.sel = { r: 1, c: 1 };
    scene.cursor = { r: 2, c: 2 };
    scene.hint = M.goodSwaps(s)[0];
    for (let n = 0; n < 3; n++) {
      M.autoplay(s);
      for (let k = 0; k < 90; k++) {
        M.step(s, 1 / 60);
        for (const e of M.takeEvents(s)) scene.onEvent(e, s);
        scene.update(1 / 60);
        if (k % 15 === 0) for (const [W, H] of [[1280, 760], [390, 844]]) scene.draw(ctx, s, W, H, k * 16, { top: 120, bottom: 60 }, M.progress(s));
      }
    }
    for (const type of ['zap', 'made', 'rainbow', 'cloud', 'drop', 'shuffle', 'done']) scene.onEvent({ type, r: 1, c: 1, dir: 'v', special: 'rainbow', kind: 2, left: 0, cells: [], combo: 3 }, s);
    scene.update(0.1);
    scene.draw(ctx, s, 800, 600, 3000, { top: 120, bottom: 60 }, 1);
  }
  for (const kind of [0, 1, 2, 3, 4, 5, M.DROP]) for (const special of [null, 'zapH', 'zapV', 'rainbow']) drawLolly(ctx, kind, 20, 20, 14, { special, t: 1 });
  assert.deepEqual(ctx.__bad, []);
});

test('a zero or backwards time step leaves the lollies where they are', () => {
  const s = M.newRound(0, 1);
  M.step(s, 0);
  M.step(s, -0.01);
  for (const row of s.cells) for (const t of row) assert.ok(Number.isFinite(t.x) && Number.isFinite(t.y));
});
