import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, ISLANDS, DEPTH, CLASSIC_ISLANDS, newFarm, grow, currentIsland, progressOf, fullGrowthOrder } from '../js/farmgrowth.js';
import { DEPTH as ART_DEPTH } from '../js/art/tiles.js';

const key = (x, y) => `${x},${y}`;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

test('growth uses the same ground foreshortening as the art', () => {
  assert.equal(DEPTH, ART_DEPTH);
});

test('there is one island per shape, starting with the 3x3 square', () => {
  assert.equal(ISLANDS.length, SHAPES.length);
  assert.equal(ISLANDS[0].tiles.length, 9);
  assert.equal(ISLANDS[CLASSIC_ISLANDS - 1].shape.id, 'castle');
  assert.equal(ISLANDS.length, 100, 'a hundred islands');
  assert.equal(ISLANDS.at(-1).shape.name, '100');
  assert.equal(new Set(ISLANDS.map((i) => i.shape.id)).size, 100, 'every island is different');
});

test('the new islands are a sensible size and keep their whole shape', () => {
  for (const isl of ISLANDS.slice(CLASSIC_ISLANDS)) {
    assert.ok(isl.tiles.length >= 50 && isl.tiles.length <= 260, `${isl.shape.name}: ${isl.tiles.length} tiles`);
  }
});

test('bridges cross water only, and are short', () => {
  const land = new Set(ISLANDS.flatMap((i) => i.tiles.map(([x, y]) => key(x, y))));
  for (const isl of ISLANDS) {
    assert.ok(isl.bridge.length <= 8, `${isl.shape.name} bridge is ${isl.bridge.length} long`);
    for (const b of isl.bridge) assert.ok(!land.has(key(b.x, b.y)), `${isl.shape.name}'s bridge crosses land`);
  }
});

test('each island is one connected piece and islands never touch', () => {
  const owner = new Map();
  ISLANDS.forEach((isl, i) => {
    const set = new Set(isl.tiles.map(([x, y]) => key(x, y)));
    // Connected: flood fill reaches every tile.
    const seen = new Set([key(...isl.tiles[0])]);
    const queue = [isl.tiles[0]];
    while (queue.length) {
      const [x, y] = queue.pop();
      for (const [dx, dy] of DIRS) {
        const k = key(x + dx, y + dy);
        if (set.has(k) && !seen.has(k)) { seen.add(k); queue.push([x + dx, y + dy]); }
      }
    }
    assert.equal(seen.size, set.size, `${isl.shape.name} is connected`);
    for (const k of set) {
      assert.ok(!owner.has(k), `${isl.shape.name} overlaps another island`);
      owner.set(k, i);
    }
  });
  for (const [k, i] of owner) {
    const [x, y] = k.split(',').map(Number);
    for (const [dx, dy] of DIRS) {
      const j = owner.get(key(x + dx, y + dy));
      assert.ok(j === undefined || j === i, 'islands are separated by water');
    }
  }
});

test('full growth: deterministic, connected, every tile once, sensible size', () => {
  const a = fullGrowthOrder(), b = fullGrowthOrder();
  assert.deepEqual(a, b);
  const land = new Set(), walk = new Set();
  let lastIsland = 0;
  for (const step of a) {
    assert.ok(step.island >= lastIsland, 'islands complete in order');
    lastIsland = step.island;
    if (land.size >= 9) {
      const touches = DIRS.some(([dx, dy]) => walk.has(key(step.x + dx, step.y + dy)));
      assert.ok(touches, `${step.kind} ${step.key} connects to the farm`);
    }
    if (step.kind === 'land') {
      assert.ok(!land.has(step.key), 'no tile added twice');
      land.add(step.key);
    }
    walk.add(step.key);
  }
  const total = ISLANDS.reduce((n, i) => n + i.tiles.length, 0);
  assert.equal(land.size, total);
  assert.ok(total > 10000 && total < 18000, `total ${total} tiles is in budget`);
});

test('grow adds at most n tiles, lays a bridge when an island starts, tracks progress', () => {
  const farm = newFarm();
  assert.equal(currentIsland(farm), 1);
  const first = grow(farm, 3);
  assert.equal(first.filter((s) => s.kind === 'land').length, 3);
  assert.equal(first.filter((s) => s.kind === 'bridge').length, ISLANDS[1].bridge.length);
  assert.ok(progressOf(farm, 1) > 0 && progressOf(farm, 1) < 1);
  const second = grow(farm, 3);
  assert.equal(second.filter((s) => s.kind === 'bridge').length, 0, 'bridge only laid once');
  grow(farm, Infinity);
  assert.equal(currentIsland(farm), ISLANDS.length);
  assert.deepEqual(grow(farm, 5), [], 'nothing left to grow');
});
