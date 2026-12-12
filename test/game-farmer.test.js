import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walkTo, farmerPos, herdSpots, landTest, ONE_STEP_MS, MAX_WALK_MS } from '../js/game/farmer.js';

// Two 2x2 islands, (0..1, 0..1) and (5..6, 0..1), joined by a bridge along
// y = 1 at x = 2..4. Straight across from (1,0) to (5,0) is over the sky.
const k = (x, y) => `${x},${y}`;
const land = new Set([[0, 0], [1, 0], [0, 1], [1, 1], [5, 0], [6, 0], [5, 1], [6, 1]].map(([x, y]) => k(x, y)));
const game = { farm: { land, bridges: new Set([k(2, 1), k(3, 1), k(4, 1)]) } };
const onFarm = (p) => game.farm.land.has(k(Math.round(p.x), Math.round(p.y))) || game.farm.bridges.has(k(Math.round(p.x), Math.round(p.y)));

test('the farmer appears where he is first sent, standing still', () => {
  const f = walkTo(game, null, 1, 0, 1000);
  assert.deepEqual(farmerPos(f, 1000), { x: 1, y: 0, dir: 1, hop: 0, moving: false });
});

test('a one-tile move is the familiar quick hop', () => {
  let f = walkTo(game, null, 0, 0, 0);
  f = walkTo(game, f, 1, 0, 1000);
  assert.equal(f.stepMs, ONE_STEP_MS);
  const mid = farmerPos(f, 1000 + ONE_STEP_MS / 2);
  assert.equal(mid.x, 0.5);
  assert.ok(mid.hop > 0.99 && mid.moving);
  assert.equal(farmerPos(f, 1000 + ONE_STEP_MS).x, 1);
});

test('crossing to another island walks over the bridge, never the sky', () => {
  let f = walkTo(game, null, 1, 0, 0);
  f = walkTo(game, f, 5, 0, 1000);
  // Route: (1,0) → (1,1) → bridge (2..4,1) → (5,1) → (5,0)
  assert.deepEqual(f.pts, [[1, 0], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [5, 0]]);
  const total = f.stepMs * (f.pts.length - 1);
  assert.ok(total <= MAX_WALK_MS);
  for (let t = 0; t <= total; t += 5) assert.ok(onFarm(farmerPos(f, 1000 + t)), `over the sky at +${t}ms`);
  const end = farmerPos(f, 1000 + total + 1);
  assert.deepEqual([end.x, end.y, end.moving], [5, 0, false]);
  assert.equal(farmerPos(f, 1000 + f.stepMs * 2.5).dir, 1, 'faces the way he walks');
});

test('changing his mind mid-walk continues from where he is, without jumping', () => {
  let f = walkTo(game, null, 1, 0, 0);
  f = walkTo(game, f, 5, 0, 1000);
  const t = 1000 + f.stepMs * 3.4; // partway along the bridge
  const before = farmerPos(f, t);
  const g = walkTo(game, f, 0, 0, t);
  const after = farmerPos(g, t);
  assert.ok(Math.abs(after.x - before.x) < 1e-9 && Math.abs(after.y - before.y) < 1e-9);
  const total = g.stepMs * (g.pts.length - 1);
  for (let dt = 0; dt <= total; dt += 5) assert.ok(onFarm(farmerPos(g, t + dt)), `over the sky at +${dt}ms`);
  assert.equal(farmerPos(g, t + total + 1).x, 0);
  assert.equal(walkTo(game, g, 0, 0, t + 10), g, 'same target: no restart');
});

test('long walks speed up to stay within the cap', () => {
  const big = { farm: { land: new Set(Array.from({ length: 60 }, (_, x) => k(x, 0))), bridges: new Set() } };
  let f = walkTo(big, null, 0, 0, 0);
  f = walkTo(big, f, 59, 0, 0);
  assert.equal(f.pts.length, 60);
  assert.ok(f.stepMs * 59 <= MAX_WALK_MS + 1e-9);
});

test('with no route he still gets there (straight line fallback)', () => {
  let f = walkTo(game, null, 9, 9, 0); // off the farm, e.g. after New Farm
  f = walkTo(game, f, 0, 0, 0);
  assert.deepEqual(f.pts, [[9, 9], [0, 0]]);
});

test('pet dinos: any number trot behind the farmer, and none float off the edge of an island', () => {
  // Wide open land: everyone in formation behind him (he faces right, so they're to his left).
  const open = () => true;
  const few = herdSpots({ x: 10, y: 10, dir: 1 }, 3, open);
  assert.equal(few.length, 3);
  for (const p of few) assert.ok(p.x < 10, 'behind him');
  const herd = herdSpots({ x: 10, y: 10, dir: 1 }, 200, open);
  assert.equal(herd.length, 200);
  const width = Math.max(...herd.map((p) => p.y)) - Math.min(...herd.map((p) => p.y));
  const length = 10 - Math.min(...herd.map((p) => p.x));
  assert.ok(length < 10, `a big herd stays close (${length.toFixed(1)} tiles long, ${width.toFixed(1)} wide)`);
  // A small island (3×3 around 10,10) with the farmer on its left edge facing
  // right: formation spots behind him would be over the sky.
  const tile = (x, y) => Math.abs(x - 10) <= 1 && Math.abs(y - 10) <= 1;
  const island = landTest(tile);
  assert.equal(island(9, 10), true);
  assert.equal(island(8.6, 10), false, 'hanging over the left edge');
  assert.equal(island(9.5, 10), true, 'between two land tiles is fine');
  for (const n of [1, 5, 25, 80]) {
    const spots = herdSpots({ x: 9, y: 10, dir: 1 }, n, island);
    assert.equal(spots.length, n);
    for (const p of spots) assert.ok(island(p.x, p.y), `${n} pets: ${p.x.toFixed(2)},${p.y.toFixed(2)} is on land`);
  }
  // On a roomy enough island they don't pile up on one spot.
  const spots = herdSpots({ x: 9, y: 10, dir: 1 }, 25, island);
  assert.equal(new Set(spots.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)).size, 25);
});
