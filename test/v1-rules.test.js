// Locks in the v1 rules (docs/PRD-v1.md) so the port plays like the
// original, and so later v2 changes to them are deliberate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/v1/rules.js';
import { CROPS } from '../js/art/crops.js';

/** An rng that returns the given values in turn, then `rest` forever. */
const seq = (values, rest = 0.99) => {
  let i = 0;
  return () => (i < values.length ? values[i++] : rest);
};
/** An rng that never spawns raiders. */
const calm = () => 0.99;

const ticks = (s, n, rng = calm) => {
  for (let i = 0; i < n; i++) s = R.tick(s, rng);
  return s;
};

test('starting state matches v1', () => {
  const s = R.newGame();
  assert.equal(s.gold, 0);
  assert.equal(s.level, 1);
  assert.equal(s.plowLevel, 1);
  assert.equal(s.helperSpeedLevel, 1);
  assert.equal(s.farmSize, 3);
  assert.equal(s.tiles.length, 9);
  assert.ok(s.tiles.every((t) => t.type === R.TILE.GRASS));
  assert.deepEqual([s.foxes, s.burglars, s.helpers], [[], [], []]);
});

test('crop table: 26 crops, same order and values as the art', () => {
  assert.equal(R.CROP_ORDER.length, 26);
  // (v2 adds ten more after these; the v1 rules stay at 26.)
  assert.deepEqual(R.CROP_ORDER, CROPS.slice(0, 26).map((c) => c.id));
  for (const c of CROPS.slice(0, 26)) assert.equal(R.CROP_VALUES[c.id], c.value, c.id);
  assert.equal(R.cropName('COTTON_CANDY_CLOUD'), 'cotton candy cloud');
});

test('a new crop unlocks at every prime Plow level', () => {
  assert.deepEqual(R.unlockedCrops(1), ['SPRINKLE_TREE']);
  assert.equal(R.activeCrop(2), 'DONUT_BUSH');
  assert.equal(R.activeCrop(4), 'CAKE_VINE');
  assert.equal(R.activeCrop(5), 'LOLLIPOP_SUNFLOWER');
  assert.equal(R.unlockedCrops(96).length, 25);
  assert.equal(R.activeCrop(97), 'GANACHE_GROVE');
  assert.equal(R.unlockedCrops(500).length, 26, 'no crop past the 26th');
  // Unlock levels agree with the art table.
  for (const c of CROPS.slice(0, 26)) {
    assert.equal(R.activeCrop(c.unlockPlow), c.id);
    if (c.unlockPlow > 1) assert.notEqual(R.activeCrop(c.unlockPlow - 1), c.id);
  }
});

test('upgrade costs follow the v1 formulas', () => {
  const at = (o) => ({ ...R.newGame(), ...o });
  assert.equal(R.plowCost(at({ plowLevel: 1 })), 10);
  assert.equal(R.plowCost(at({ plowLevel: 2 })), 15);
  assert.equal(R.plowCost(at({ plowLevel: 3 })), 22); // floor(22.5)
  assert.equal(R.levelCost(at({ unlockedLevel: 1 })), 50);
  assert.equal(R.levelCost(at({ unlockedLevel: 4 })), 400);
  assert.equal(R.helperCost(at({})), 500);
  assert.equal(R.speedCost(at({ helperSpeedLevel: 1 })), 200);
  assert.equal(R.speedCost(at({ helperSpeedLevel: 3 })), 800);
});

test('plow → plant → grow 20 s → harvest for value × Plow level', () => {
  let s = { ...R.newGame(), plowLevel: 3 };
  s = R.clickTile(s, 1, 1);
  assert.equal(R.tileAt(s.tiles, 1, 1).type, R.TILE.PLOWED);
  s = R.clickTile(s, 1, 1);
  const planted = R.tileAt(s.tiles, 1, 1);
  assert.equal(planted.type, R.TILE.PLANTED);
  assert.equal(planted.cropType, 'CAKE_VINE', 'plants the newest crop');

  assert.equal(R.clickTile(s, 1, 1), s, 'clicking a growing crop does nothing');
  s = ticks(s, 199);
  assert.equal(R.tileAt(s.tiles, 1, 1).type, R.TILE.GROWING);
  assert.equal(R.tileAt(s.tiles, 1, 1).growthProgress, 99.5);
  s = ticks(s, 1);
  assert.equal(R.tileAt(s.tiles, 1, 1).type, R.TILE.READY, 'ready after 200 ticks = 20 s');

  s = R.clickTile(s, 1, 1);
  assert.equal(s.gold, 60 * 3);
  assert.equal(R.tileAt(s.tiles, 1, 1).type, R.TILE.PLOWED);
});

test('clicking off the farm does nothing', () => {
  const s = R.startLevel(R.newGame(), 3); // star: corners are empty
  assert.equal(R.tileAt(s.tiles, 0, 0), undefined);
  assert.equal(R.clickTile(s, 0, 0), s);
});

test('shop buttons charge and do nothing when you cannot afford them', () => {
  const s0 = R.newGame();
  assert.equal(R.buyPlow(s0), s0);
  assert.equal(R.buyLevel(s0), s0);
  assert.equal(R.buyHelper(s0), s0);
  assert.equal(R.buySpeed(s0), s0);

  const rich = { ...s0, gold: 10000 };
  assert.deepEqual([R.buyPlow(rich).gold, R.buyPlow(rich).plowLevel], [9990, 2]);
  assert.deepEqual([R.buySpeed(rich).gold, R.buySpeed(rich).helperSpeedLevel], [9800, 2]);
  const lv = R.buyLevel(rich);
  assert.deepEqual([lv.gold, lv.unlockedLevel, lv.level], [9950, 2, 1], 'unlocks but does not switch');
  const h = R.buyHelper(rich);
  assert.equal(h.gold, 9500);
  assert.equal(h.helpers.length, 1);
  assert.deepEqual([h.helpers[0].x, h.helpers[0].y], [1, 1], 'spawns at the farm centre');
});

test('levels: shapes cycle every 6, sizes grow, USA and Globe are fixed', () => {
  const expected = [
    [1, 'SQUARE', 3, 9], [2, 'CIRCLE', 4, 14], [3, 'STAR', 5, 16], [4, 'TRIANGLE', 6, 18],
    [5, 'USA', 15, 49], [6, 'GLOBE', 45, 183], [7, 'SQUARE', 9, 81], [8, 'CIRCLE', 10, 85],
    [11, 'USA', 15, 49], [12, 'GLOBE', 45, 183], [13, 'SQUARE', 15, 219],
  ];
  for (const [level, shape, size, count] of expected) {
    const l = R.levelLayout(level);
    assert.equal(l.shape, shape, `level ${level}`);
    assert.equal(l.size, size, `level ${level}`);
    assert.equal(R.makeTiles(size, shape).length, count, `level ${level} tiles`);
  }
});

test('starting a level resets the farm and removes helpers and raiders (v1 behaviour)', () => {
  let s = { ...R.newGame(), gold: 5000, plowLevel: 4, unlockedLevel: 3 };
  s = R.buyHelper(s);
  s = R.clickTile(s, 0, 0);
  s = { ...s, foxes: [{ id: 'f' }], burglars: [{ id: 'b' }] };
  const n = R.startLevel(s, 2);
  assert.equal(n.level, 2);
  assert.equal(R.shapeOf(n), 'CIRCLE');
  assert.equal(n.farmSize, 4);
  assert.ok(n.tiles.every((t) => t.type === R.TILE.GRASS));
  assert.deepEqual([n.helpers, n.foxes, n.burglars], [[], [], []]);
  assert.deepEqual([n.gold, n.plowLevel, n.unlockedLevel], [4500, 4, 3], 'gold and upgrades carry over');
});

test('spawn chances match v1', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} ≈ ${b}`);
  near(R.foxChance(1), 0.0055);  // ≈5% a second at 10 ticks/s
  near(R.burglarChance(1), 0.0018);
  near(R.foxChance(10), 0.01);
});

test('a single fox walks in from the left, eats two crops, then leaves', () => {
  let s = R.newGame();
  for (const [x, y] of [[0, 0], [1, 0], [2, 0]]) s = R.clickTile(R.clickTile(s, x, y), x, y);
  // rng: fox spawns (0), not a family (0.5), row 1 (0.4 → floor(1.2)), speed, then targets.
  s = R.tick(s, seq([0, 0.5, 0.4, 0]));
  assert.equal(s.foxes.length, 1);
  const fox = s.foxes[0];
  assert.equal(fox.isBaby, false);
  assert.ok(fox.x < 0, 'enters from the left');

  s = ticks(s, 200, () => 0.5); // 0.5: no new raiders spawn
  const crops = s.tiles.filter((t) => t.cropType && t.type !== R.TILE.PLOWED);
  assert.equal(crops.length, 1, 'ate exactly two crops');
  assert.equal(s.foxes.length, 0, 'ran off');
});

test('fox families: 1 adult + 5 babies; babies eat one crop each', () => {
  let s = R.newGame();
  s = R.tick(s, seq([0, 0.1, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5, 0]));
  assert.equal(s.foxes.length, 6);
  assert.equal(s.foxes.filter((f) => f.isBaby).length, 5);
  assert.equal(s.foxes[0].isBaby, false);
});

test('bigger fox groups above level 5', () => {
  const s = { ...R.startLevel(R.newGame(), 7) };
  const single = R.tick(s, seq([0, 0.5]));
  assert.equal(single.foxes.length, 1 + 2);
  const family = R.tick(s, seq([0, 0.1]));
  assert.equal(family.foxes.length, 6 + 2 * 3);
});

test('only one fox group at a time', () => {
  let s = R.tick(R.newGame(), seq([0, 0.5]));
  assert.equal(s.foxes.length, 1);
  s = R.tick(s, () => 0);
  assert.equal(s.foxes.length, 1);
});

test('foxes leave straight away when there are no crops', () => {
  let s = R.tick(R.newGame(), seq([0, 0.5]));
  s = ticks(s, 30);
  assert.equal(s.foxes.length, 0);
});

test('a burglar enters from the right and wrecks five crops but takes no gold', () => {
  let s = { ...R.startLevel(R.newGame(), 7), gold: 123 }; // 9×9 square
  for (let x = 0; x < 9; x++) s = R.clickTile(R.clickTile(s, x, 4), x, 4);
  // rng: no fox (0.99), burglar spawns (0), row 4.
  s = R.tick(s, seq([0.99, 0, 4.5 / 9]));
  assert.equal(s.burglars.length, 1);
  assert.ok(s.burglars[0].x > 9, 'starts past the right edge');
  s = ticks(s, 1500, () => 0.999);
  const left = s.tiles.filter((t) => t.y === 4 && t.type !== R.TILE.PLOWED).length;
  assert.equal(left, 9 - 5, 'five crops destroyed');
  assert.equal(s.burglars.length, 0, 'left');
  assert.equal(s.gold, 123, 'gold untouched');
});

test('scaring foxes and catching burglars pays bounties', () => {
  const s = {
    ...R.newGame(),
    foxes: [{ id: 'a', isBaby: false }, { id: 'b', isBaby: true }],
    burglars: [{ id: 'c' }],
  };
  assert.equal(R.scareFox(s, 'a').gold, 50);
  assert.equal(R.scareFox(s, 'b').gold, 20);
  assert.equal(R.scareFox(s, 'a').foxes.length, 1);
  assert.equal(R.catchBurglar(s, 'c').gold, 100);
  assert.equal(R.catchBurglar(s, 'c').burglars.length, 0);
  assert.equal(R.scareFox(s, 'zzz'), s);
});

test('helpers harvest first, then plow, then plant', () => {
  let s = { ...R.newGame(), gold: 500 };
  // One ready crop at (2,2); the rest grass.
  s = R.clickTile(R.clickTile(s, 2, 2), 2, 2);
  s = ticks(s, 200);
  s = R.buyHelper(s);
  s = R.tick(s, calm);
  assert.deepEqual([s.helpers[0].targetX, s.helpers[0].targetY], [2, 2], 'heads for the ready crop');

  s = ticks(s, 100);
  assert.equal(s.gold, 10, 'harvested it');
  const grass = s.tiles.filter((t) => t.type === R.TILE.GRASS).length;
  assert.ok(grass < 8, 'then started plowing grass');
});

test('helper work time is max(5, floor(20 / speed)) ticks', () => {
  assert.equal(R.workTicks(1), 20);
  assert.equal(R.workTicks(2), 10);
  assert.equal(R.workTicks(3), 6);
  assert.equal(R.workTicks(4), 5);
  assert.equal(R.workTicks(10), 5);
});

test('a lone helper eventually plants the whole farm', () => {
  let s = R.buyHelper({ ...R.newGame(), gold: 500 });
  s = ticks(s, 2000);
  assert.ok(s.tiles.every((t) => t.type !== R.TILE.GRASS));
  assert.ok(s.gold > 0, 'and harvests');
});

test('the Helper Revolution: 11+ helpers and over 1,000,000 gold wipes the farm', () => {
  let s = { ...R.newGame(), gold: 1e7, plowLevel: 9, unlockedLevel: 4 };
  for (let i = 0; i < 11; i++) s = R.buyHelper(s);
  s = R.clickTile(s, 0, 0);
  assert.ok(s.gold > 1e6);
  s = R.tick(s, calm);
  assert.equal(s.gold, 0);
  assert.deepEqual([s.helpers, s.foxes, s.burglars], [[], [], []]);
  assert.ok(s.tiles.every((t) => t.type === R.TILE.GRASS));
  assert.equal(s.message, R.REVOLT_MESSAGE);
  assert.deepEqual([s.plowLevel, s.unlockedLevel], [9, 4], 'upgrades kept');
  assert.equal(R.dismissMessage(s).message, null);
});

test('no revolution with 10 helpers, or with 11 helpers and a million or less', () => {
  let ten = { ...R.newGame(), gold: 1e7 };
  for (let i = 0; i < 10; i++) ten = R.buyHelper(ten);
  assert.equal(R.tick(ten, calm).message, null);

  let eleven = { ...R.newGame(), gold: 5500 + 1e6 };
  for (let i = 0; i < 11; i++) eleven = R.buyHelper(eleven);
  assert.equal(eleven.gold, 1e6);
  assert.equal(R.tick(eleven, calm).message, null);
});

test('tick never mutates the state it was given', () => {
  let s = R.buyHelper({ ...R.newGame(), gold: 600 });
  s = R.clickTile(R.clickTile(s, 0, 0), 0, 0);
  const snapshot = JSON.stringify(s);
  ticks(s, 50, () => 0);
  assert.equal(JSON.stringify(s), snapshot);
});
