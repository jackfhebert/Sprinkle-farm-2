// The v1 flat renderer and its layout/hit-testing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/v1/rules.js';
import { tileSize, layout, cellAt, centerOf, raiderAt } from '../js/v1/view.js';
import { drawFarm } from '../js/v1/render.js';
import { drawV1Crop } from '../js/v1/crop-art.js';
import { fakeCtx } from './fake-ctx.js';

test('tile size shrinks with the grid as in v1', () => {
  assert.deepEqual([3, 15, 16, 30, 31, 50, 51].map(tileSize), [48, 48, 24, 24, 16, 16, 12]);
});

test('the farm is centred and cellAt inverts centerOf', () => {
  const v = layout(3, 800, 600);
  assert.deepEqual(v, { b: 48, ox: 328, oy: 228, farmSize: 3 });
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      const { cx, cy } = centerOf(v, x, y);
      assert.deepEqual(cellAt(v, cx, cy), { x, y });
    }
  }
  assert.equal(cellAt(v, 10, 10), null);
  assert.equal(cellAt(v, v.ox + 3 * 48 + 1, v.oy + 1), null);
});

test('raiders are hit within 30 px (20 px for babies), foxes before burglars', () => {
  const v = layout(3, 800, 600);
  const s = {
    ...R.newGame(),
    foxes: [{ id: 'baby', x: 0, y: 0, isBaby: true }],
    burglars: [{ id: 'b', x: 0, y: 0 }],
  };
  const { cx, cy } = centerOf(v, 0, 0);
  assert.equal(raiderAt(s, v, cx + 15, cy).kind, 'fox');
  assert.equal(raiderAt(s, v, cx + 25, cy).kind, 'burglar', 'outside the baby, inside the burglar');
  assert.equal(raiderAt(s, v, cx + 31, cy), null);
});

test('every crop draws cleanly at every growth stage, ready or not', () => {
  for (const id of R.CROP_ORDER) {
    for (let i = 0; i <= 20; i++) {
      for (const ready of [false, true]) {
        const ctx = fakeCtx();
        drawV1Crop(ctx, id, i / 20, ready, 123456);
        assert.deepEqual(ctx.__bad, [], `${id} at ${i / 20}`);
      }
    }
  }
});

test('a busy farm draws cleanly at every tile size', () => {
  for (const level of [1, 6, 13, 30, 50]) {
    let s = { ...R.startLevel(R.newGame(), level), plowLevel: 97, gold: 1e6 };
    s.tiles = s.tiles.map((t, i) => {
      const crop = R.CROP_ORDER[i % 26];
      const kind = i % 5;
      if (kind === 0) return t;
      if (kind === 1) return { ...t, type: R.TILE.PLOWED };
      if (kind === 2) return { ...t, type: R.TILE.PLANTED, cropType: crop, growthProgress: 0 };
      if (kind === 3) return { ...t, type: R.TILE.GROWING, cropType: crop, growthProgress: 55 };
      return { ...t, type: R.TILE.READY, cropType: crop, growthProgress: 100 };
    });
    s = R.buyHelper(s);
    s.helpers[0].workTimer = 3;
    s.foxes = [{ id: 'f', x: -0.5, y: 1, isBaby: false }, { id: 'g', x: 1.2, y: 1, isBaby: true }];
    s.burglars = [{ id: 'b', x: 2, y: 0.5 }];
    const ctx = fakeCtx();
    const v = layout(s.farmSize, 1024, 768);
    const hover = { x: s.tiles[0].x, y: s.tiles[0].y };
    drawFarm(ctx, s, v, hover, { x: 100, y: 100, time: 1000 }, 1200);
    assert.deepEqual(ctx.__bad, [], `level ${level}`);
  }
});
