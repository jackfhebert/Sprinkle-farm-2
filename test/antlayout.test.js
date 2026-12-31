// Boards that aren't plain squares: swooping paths, rounded corners and honeycombs (js/antlab/layout.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { around, cellIn, mid } from '../js/antlab/layout.js';

const WAYS = [{}, { tall: true }, ...[1, 2, 3, 4, 5, 6].map((seed) => ({ seed, tall: seed % 2 === 0 }))];
const boards = (want) => R.LEVELS.flatMap((L, i) => (want(L) ? WAYS.map((o) => R.newRound(i, o)) : []));
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

test('a honeycomb: the tile under the middle of a tile is that tile, whichever way round it is', () => {
  for (const s of boards((L) => L.hex)) for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    const p = mid(s, c, r); assert.deepEqual(cellIn(s, p.x, p.y), [c, r]); assert.deepEqual(cellIn(s, p.x + 15, p.y - 14), [c, r]);
    assert.ok(p.x > 20 && p.y > 20 && p.x < s.W - 20 && p.y < s.H - 20, 'on the board');
  }
});
test('a honeycomb: six neighbours, all the same distance away, and they agree about it', () => {
  for (const s of boards((L) => L.hex)) for (const [c, r] of [[4, 4], [5, 5], [6, 3]]) {
    const six = around(s, c, r); assert.equal(new Set(six.map(String)).size, 6);
    for (const [x, y] of six) { assert.ok(Math.abs(far(mid(s, c, r), mid(s, x, y)) - R.TILE) < 0.5); assert.ok(around(s, x, y).some((q) => q.join() === `${c},${r}`)); }
  }
});
test('honeycomb paths go from comb to comb', () => {
  for (const s of boards((L) => L.hex)) for (const rt of s.path.routes) for (let i = 1; i < rt.cells.length; i++) assert.ok(around(s, ...rt.cells[i - 1]).some((q) => q.join() === rt.cells[i].join()), `${s.level.name} ${i}`);
});
test('swooping paths: smooth, on the board, and every tile they run over is path', () => {
  for (const s of boards((L) => L.curvy)) for (const [i, rt] of s.path.routes.entries()) {
    if (rt.air) continue; let was = null;
    for (let d = 0; d <= rt.length; d += 6) {
      const p = R.pointAt(s, d, i); assert.ok(p.x > 10 && p.y > 10 && p.x < s.W - 10 && p.y < s.H - 10, `${s.level.name} ${d}`);
      assert.ok(s.path.keys.has(R.cellAt(p.x, p.y).join()), `${s.level.name}: path under ${d}`); assert.ok(Math.abs(Math.hypot(p.dx, p.dy) - 1) < 1e-6);
      if (was) assert.ok(was.dx * p.dx + was.dy * p.dy > 0.55, `${s.level.name}: no sharp corners (${d})`); was = p;
    }
  }
});
test('nothing gets built on a path, and there is room to build beside it', () => {
  for (const s of boards((L) => (L.curvy || L.hex) && !L.cake)) { // (you build on the cake's own seats: antpicnic.test.js)
    s.sugar = 1e4; let n = 0; const kind = R.towerKinds(s)[0];
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const ok = R.canBuildHere(s, c, r, kind); if (s.path.keys.has(`${c},${r}`)) assert.ok(!ok); else if (ok) n += 1; }
    assert.ok(n > (s.level.pads || s.level.land ? 5 : 40), `${s.level.name} ${n}`);
  }
});
test('rounded corners: the same tiles, nearly the same walk', () => {
  const L = R.LEVELS.filter((q) => q.bendy); assert.ok(L.length >= 6);
  for (const s of boards((q) => q.bendy)) for (const rt of s.path.routes) {
    if (rt.air) continue; assert.ok(rt.length > (rt.cells.length - 1) * R.TILE * (s.level.empire ? 0.84 : 0.88) && rt.length <= (rt.cells.length - 1) * R.TILE + 1, s.level.name);
    for (const p of rt.points) assert.ok(s.path.keys.has(R.cellAt(p.x, p.y).join()), s.level.name);
  }
});
