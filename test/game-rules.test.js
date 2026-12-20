// v2 rules: islands, Grow Farm, timestamp growth, helpers on paths, raiders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { ISLANDS } from '../js/farmgrowth.js';

const calm = () => 0.99; // no raiders spawn
const T0 = new Date(2026, 0, 5, 9).getTime(); // 9 am local: the helpers are awake
const run = (s, n, now = T0, rng = calm) => {
  for (let i = 0; i < n; i++) s = G.tick(s, now + i * G.TICK_MS, rng);
  return s;
};
const rich = (gold = 1e30) => ({ ...G.newGame(), gold });
const growTo = (s, tiles) => {
  while (G.tileCount(s) < tiles && !G.farmComplete(s)) s = G.buyLand({ ...s, gold: 1e300 });
  return s;
};

test('a new farm is the 3×3 square island, all grass, no levels', () => {
  const s = G.newGame();
  assert.equal(G.tileCount(s), 9);
  assert.equal(G.islandIndex(s), 1, 'square done, heart is next');
  assert.ok(Object.values(s.tiles).every((t) => t.type === G.TILE.GRASS));
  assert.equal(s.level, undefined);
});

test('crops grow by the clock: ready 20 s after planting, even with no ticks', () => {
  let s = G.newGame();
  s = G.clickTile(s, 0, 0, T0);
  s = G.clickTile(s, 0, 0, T0, () => 0.99); // never golden, so values are exact
  const t = s.tiles['0,0'];
  assert.equal(t.type, G.TILE.PLANTED);
  assert.equal(t.plantedAt, T0);
  assert.equal(G.growth(t, T0 + 10000), 0.5);
  assert.equal(G.isReady(t, T0 + 19999), false);
  assert.equal(G.isReady(t, T0 + 20000), true);
  assert.equal(G.clickTile(s, 0, 0, T0 + 19999), s, 'not ready yet: nothing happens');
  // An hour away (no ticks at all) and it's still just ready, worth the same.
  const h = G.clickTile(s, 0, 0, T0 + 3600e3);
  assert.equal(h.gold, 10);
  assert.equal(h.harvested, 1);
  assert.equal(h.tiles['0,0'].type, G.TILE.PLOWED);
});

test('harvest pays value × Plow level and plants the newest crop', () => {
  let s = { ...G.newGame(), plowLevel: 5 };
  s = G.clickTile(G.clickTile(s, 1, 1, T0), 1, 1, T0, () => 0.99); // not golden
  assert.equal(s.tiles['1,1'].cropType, 'LOLLIPOP_SUNFLOWER');
  s = G.clickTile(s, 1, 1, T0 + G.GROW_MS);
  assert.equal(s.gold, 150 * 5);
});

test('crop unlocks and values match v1', async () => {
  const V1 = await import('../js/v1/rules.js');
  assert.deepEqual(Object.fromEntries(Object.entries(G.CROP_VALUES).slice(0, G.CLASSIC_CROPS)), V1.CROP_VALUES);
  for (const p of [1, 2, 3, 10, 50, 97, 100]) assert.deepEqual(G.unlockedCrops(p), V1.unlockedCrops(p));
  // The newer crops carry on past v1's last one.
  assert.deepEqual(G.unlockedCrops(200).slice(0, 26), V1.unlockedCrops(200));
  assert.equal(G.unlockedCrops(200).length, 36);
  assert.equal(G.bestCrop(100), 'GANACHE_GROVE');
  assert.equal(G.bestCrop(101), 'GUMMY_BEAR_BUSH');
  assert.equal(G.bestCrop(149), 'RAINBOW_CAKE_TOWER');
});

test('Grow Farm adds a few tiles at a time and charges for them', () => {
  let s = { ...G.newGame(), gold: 1000 };
  assert.equal(G.landChunk(s), 3);
  const cost = G.landCost(s);
  assert.equal(cost, Math.floor(G.LAND_CYCLES * 9 * G.parValue(9)));
  s = G.buyLand(s);
  assert.equal(G.tileCount(s), 12);
  assert.equal(s.gold, 1000 - cost);
  assert.equal(s.tiles[s.events.at(-1).keys.at(-1)].type, G.TILE.GRASS);
  assert.ok(s.events.some((e) => e.type === 'bridge' && e.island === 1), 'first purchase lays the bridge');
  assert.equal(s.farm.bridges.size, ISLANDS[1].bridge.length);
  assert.equal(G.buyLand({ ...G.newGame(), gold: 0 }).gold, 0, 'cannot afford: nothing happens');
});

test('land is priced against par: from tens of gold to ~10^16 for the castle', () => {
  assert.deepEqual(G.UNLOCK_PLOW.slice(0, 6), [1, 2, 3, 5, 7, 11]);
  assert.equal(G.UNLOCK_PLOW[G.CLASSIC_CROPS - 1], 97);
  assert.equal(G.UNLOCK_PLOW.at(-1), 149);
  let prev = 0;
  for (let t = 9; t < G.LADDER_TILES; t += 7) {
    const c = G.landCost({ farm: { land: { size: t } } });
    // (it steps down once, where the castle starts: see the next test)
    if (t < G.CASTLE_TILES || t - 7 >= G.CASTLE_TILES) assert.ok(c > prev, `rises at ${t}`);
    assert.ok(Number.isFinite(c));
    prev = c;
  }
  assert.ok(G.landCost(G.newGame()) < 1000, 'first chunk is cheap');
  assert.ok(prev > 1e15 && prev < 1e18, `last chunk ${prev}`);
});

test('the Candy Castle (the last, biggest ladder island) costs CASTLE_PRICE of the curve', () => {
  assert.equal(ISLANDS[11].shape.name, 'Candy Castle');
  assert.equal(G.CASTLE_TILES, G.LADDER_TILES - ISLANDS[11].tiles.length);
  const at = (t) => G.landCost({ farm: { land: { size: t } } });
  const curve = (t) => Math.floor(G.LAND_CYCLES * t * G.parValue(t));
  assert.equal(at(G.CASTLE_TILES - 1), curve(G.CASTLE_TILES - 1), 'the island before is full price');
  for (const t of [G.CASTLE_TILES, G.CASTLE_TILES + 200, G.LADDER_TILES - 1]) {
    assert.equal(at(t), Math.floor(G.LAND_CYCLES * t * G.parValue(t) * G.CASTLE_PRICE), `castle at ${t}`);
  }
});

test('chunk size grows slowly; land cost rises with tiles owned', () => {
  let s = growTo(rich(), 300);
  assert.equal(G.landChunk(s), 3 + Math.floor(G.tileCount(s) / 100));
  assert.ok(G.landCost(s) > G.landCost(G.newGame()));
});

test('finishing an island pays a bonus and the next one starts', () => {
  let s = rich(1e12);
  let events = [];
  while (G.islandIndex(s) === 1) {
    s = G.buyLand(s);
    [events, s] = [[...events, ...s.events], { ...s, events: [] }];
  }
  const done = events.find((e) => e.type === 'island');
  assert.equal(done.island, 1);
  assert.ok(done.bonus > 0);
  assert.equal(G.islandIndex(s), 2, 'the star island is next');
  assert.ok(G.islandProgress(s) < 0.2, 'leftover tiles from that purchase start the star');
});

test('the farm grows all the way to the Candy Castle, then stops', () => {
  const s = growTo(rich(), 1e9);
  assert.ok(G.farmComplete(s));
  assert.equal(G.tileCount(s), ISLANDS.reduce((n, i) => n + i.tiles.length, 0));
  assert.equal(G.canGrow({ ...s, gold: 1e300 }), false);
  assert.equal(G.buyLand({ ...s, gold: 1e300 }).farm, s.farm);
  // Tiles and crops are never removed while growing.
  assert.equal(Object.keys(s.tiles).length, G.tileCount(s));
});

test('growing keeps existing crops', () => {
  let s = rich(1e9);
  s = G.clickTile(G.clickTile(s, 0, 0, T0), 0, 0, T0);
  s = growTo(s, 120);
  assert.equal(s.tiles['0,0'].type, G.TILE.PLANTED);
});

test('helpers: each costs 1.6× the last, capped at 1 per 20 tiles', () => {
  let s = rich(1e9);
  assert.equal(G.helperCost(s), 500);
  assert.equal(G.helperCap(s), 1);
  s = G.buyHelper(s);
  assert.equal(s.helpers.length, 1);
  assert.equal(G.helperCost(s), 800);
  assert.equal(G.buyHelper(s), s, 'at the cap');
  s = growTo(s, 60);
  assert.equal(G.helperCap(s), Math.floor(G.tileCount(s) / 20));
  s = G.buyHelper(s);
  assert.equal(s.helpers.length, 2);
  assert.equal(G.helperCost(s), Math.floor(500 * 1.6 ** 2));
});

test('helpers on a big farm cost at most half a Grow Farm, so the land can be staffed', () => {
  // As if we had 64 helpers on a big farm: the plain 1.6x price is way past the land's.
  const s = growTo(rich(1e30), 900);
  const many = { ...s, helpers: Array.from({ length: 64 }, () => ({ ...s.helpers[0] })) };
  assert.ok(500 * 1.6 ** 64 > G.landCost(many) * 1000);
  assert.equal(G.helperCost(many), Math.floor(G.landCost(many) * G.HELPER_LAND_SHARE));
  // Early on, nothing changes: the first helpers are the plain price.
  for (let n = 0; n <= G.HELPER_PLAIN; n++) {
    const few = { ...s, helpers: Array.from({ length: n }, () => ({ ...s.helpers[0] })) };
    assert.equal(G.helperCost(few), Math.floor(500 * 1.6 ** n));
  }
});

test('no Helper Revolution: lots of helpers and gold are fine', () => {
  let s = growTo(rich(1e15), 400);
  while (G.canHire(s)) s = G.buyHelper(s);
  assert.ok(s.helpers.length > 10);
  const gold = s.gold;
  s = run(s, 5);
  assert.ok(s.gold >= gold);
  assert.ok(s.helpers.length > 10);
  assert.equal(s.message, undefined);
});

test('search finds shortest paths over land and bridges only', () => {
  let s = growTo(rich(), 9 + 38); // square + heart, bridge between them
  const heart = ISLANDS[1];
  const [hx, hy] = heart.center;
  const path = G.search(s, 0, 0, (k) => k === G.key(hx, hy));
  assert.ok(path, 'reachable over the bridge');
  for (const [x, y] of path) assert.ok(G.walkable(s, x, y), `step ${x},${y} is land or bridge`);
  for (let i = 1; i < path.length; i++) {
    assert.equal(Math.abs(path[i][0] - path[i - 1][0]) + Math.abs(path[i][1] - path[i - 1][1]), 1, 'steps are adjacent');
  }
  // Star island not owned yet: unreachable.
  const [sx, sy] = ISLANDS[2].center;
  assert.equal(G.search(s, 0, 0, (k) => k === G.key(sx, sy)), null);
});

test('helpers go to the nearest ready crop first, walking over the bridge', () => {
  let s = growTo(rich(1e9), 9 + 38);
  s = { ...s, helpers: [G.makeHelper(0, 0)] };
  // Plant everything at T0 so all are ready; leave one heart tile ready only.
  const [hx, hy] = ISLANDS[1].center;
  const k = G.key(hx, hy);
  s = { ...s, gold: 0, tiles: { ...s.tiles, [k]: { x: hx, y: hy, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 - G.GROW_MS } } };
  s = run(s, 1);
  assert.equal(s.helpers[0].target, k, 'heads for the only ready crop, on the other island');
  s = run(s, 400);
  assert.equal(s.gold, 10, 'harvested it');
});

test('two helpers never chase the same tile', () => {
  let s = rich(1e9);
  s = { ...s, helpers: [G.makeHelper(0, 0), G.makeHelper(0, 0)] };
  s = run(s, 1);
  assert.notEqual(s.helpers[0].target, s.helpers[1].target);
});

test('a helper plows and plants the whole farm, then keeps harvesting', () => {
  let s = { ...G.newGame(), helpers: [G.makeHelper(0, 0)] };
  s = run(s, 1500);
  assert.ok(Object.values(s.tiles).every((t) => t.type !== G.TILE.GRASS), 'no grass left');
  s = run(s, 1500, T0 + 1500 * G.TICK_MS);
  assert.ok(s.gold > 0);
  assert.ok(s.harvested > 0);
});

test('raider spawn rates and fox groups scale with tiles owned, capped at 8', () => {
  const small = G.newGame();
  const big = growTo(rich(), 900);
  assert.ok(G.foxChance(big) > G.foxChance(small));
  assert.ok(G.burglarChance(big) > G.burglarChance(small));
  const plant = (s) => G.clickTile(G.clickTile(s, 0, 0, T0), 0, 0, T0);
  const fam = G.tick(plant(big), T0, ((v) => () => v.shift() ?? 0.99)([0, 0.1]));
  assert.equal(fam.foxes.length, 8, 'family capped at 8');
  const one = G.tick(plant(small), T0, ((v) => () => v.shift() ?? 0.99)([0, 0.5]));
  assert.equal(one.foxes.length, 1);
});

test('raiders only come when there are crops, from their island\'s sky edge', () => {
  const s = G.newGame();
  assert.equal(G.tick(s, T0, () => 0).foxes.length, 0, 'no crops, no foxes');
  let p = G.clickTile(G.clickTile(s, 0, 0, T0), 0, 0, T0);
  p = G.tick(p, T0, ((v) => () => v.shift() ?? 0.5)([0, 0.5, 0, 0, 0, 0, 0, 0]));
  assert.equal(p.foxes.length, 1);
  assert.equal(p.burglars.length, 1);
  assert.ok(p.foxes[0].x < G.ISLAND_BOUNDS[0].minX, 'fox from the left');
  assert.ok(p.burglars[0].x > G.ISLAND_BOUNDS[0].maxX, 'burglar from the right');
});

test('a fox eats two crops then leaves; a burglar tramples five but takes no gold', () => {
  let s = { ...G.newGame(), gold: 77 };
  for (const t of Object.values(s.tiles)) s = G.clickTile(G.clickTile(s, t.x, t.y, T0), t.x, t.y, T0);
  let f = G.tick(s, T0, ((v) => () => v.shift() ?? 0.5)([0, 0.5]));
  f = run(f, 300, T0, () => 0.5);
  assert.equal(Object.values(f.tiles).filter(G.hasCrop).length, 9 - 2);
  assert.equal(f.foxes.length, 0);

  let b = G.tick(s, T0, ((v) => () => v.shift() ?? 0.5)([0.99, 0]));
  assert.equal(b.burglars.length, 1);
  b = run(b, 600, T0, () => 0.5);
  assert.equal(Object.values(b.tiles).filter(G.hasCrop).length, 9 - 5);
  assert.equal(b.burglars.length, 0);
  assert.equal(b.gold, 77);
});

test('bounties for scaring foxes and catching burglars', () => {
  const s = { ...G.newGame(), foxes: [{ id: 'a' }, { id: 'b', isBaby: true }], burglars: [{ id: 'c' }] };
  assert.equal(G.scareFox(s, 'a').gold, 50);
  assert.equal(G.scareFox(s, 'b').gold, 20);
  assert.equal(G.catchBurglar(s, 'c').gold, 100);
});

test('tick and actions never mutate their input', () => {
  let s = { ...growTo(rich(1e9), 60), helpers: [G.makeHelper(0, 0)] };
  s = G.clickTile(G.clickTile(s, 0, 0, T0), 0, 0, T0);
  const snap = JSON.stringify({ ...s, farm: [...s.farm.land, ...s.farm.bridges] });
  run(s, 50, T0, () => 0);
  G.buyLand(s);
  G.buyHelper(s);
  assert.equal(JSON.stringify({ ...s, farm: [...s.farm.land, ...s.farm.bridges] }), snap);
});

test('100 islands: land climbs over the first 12 islands, drops to a cheaper share, climbs with the newer crops, then levels off', () => {
  const classic = ISLANDS.slice(0, 12).reduce((n, i) => n + i.tiles.length, 0);
  assert.equal(G.LADDER_TILES, classic, 'the price curve still spans the original islands');
  assert.ok(G.TOTAL_TILES > classic * 5);
  const top = G.parValue(classic);
  assert.equal(top, G.CROP_VALUES.GANACHE_GROVE * 97, 'the classic ladder ends at Ganache Grove, Plow 97');
  // Past the castle, par climbs on through the ten newer crops…
  let prev = top;
  for (let k = 1; k <= 10; k++) {
    const v = G.parValue(classic + (k * G.NEW_CROP_TILES) / 10);
    assert.ok(v > prev, `climbs at ${k}`);
    prev = v;
  }
  const end = G.CROP_VALUES.RAINBOW_CAKE_TOWER * 149;
  assert.ok(Math.abs(prev - end) / end < 1e-9, 'reaches the Rainbow Cake Tower at Plow 149');
  // …then levels off.
  assert.equal(G.parValue(classic + G.NEW_CROP_TILES + 500), prev);
  assert.equal(G.parValue(G.TOTAL_TILES), prev);
  // Chunks stop growing past the castle, priced at a share of the curve.
  const s = growTo(G.newGame(), classic + G.NEW_CROP_TILES + 600);
  assert.ok(G.islandIndex(s) > 12, 'past the castle');
  assert.equal(G.landCost(s), Math.floor(G.LAND_CYCLES * classic * end * G.NEW_ISLAND_PRICE));
  assert.equal(G.landChunk(s), 3 + Math.floor(classic / 100));
  assert.equal(G.landCost(growTo(s, G.TOTAL_TILES - 50)), G.landCost(s));
});

test('100 islands: a new island\'s bonus is one chunk, so islands never pay for themselves', () => {
  let s = growTo(G.newGame(), G.LADDER_TILES + 10);
  for (let n = 0; n < 5; n++) {
    const start = G.islandIndex(s);
    let spent = 0, back = 0, bonus = 0;
    while (G.islandIndex(s) === start) {
      const cost = G.landCost(s);
      s = G.buyLand({ ...s, gold: cost, events: [] });
      spent += cost; back += s.gold;
      const won = s.events.find((e) => e.type === 'island');
      if (won) { assert.equal(won.bonus, cost); bonus = won.bonus; }
    }
    // (Land climbs here with the newer crops, so compare with the island's own last chunk.)
    assert.ok(spent - back >= bonus, `island ${start + 1} costs more than its bonus`);
  }
});

test('the Plow: ×1.5 a level early on, capped late at (level + 2) harvests of the best crop', () => {
  assert.equal(G.plowCost({ plowLevel: 1 }), 10);
  assert.equal(G.plowCost({ plowLevel: 2 }), 15);
  assert.equal(G.plowCost({ plowLevel: 10 }), Math.floor(10 * 1.5 ** 9));
  let prev = 0;
  for (let L = 1; L <= 150; L++) {
    const c = G.plowCost({ plowLevel: L });
    assert.ok(c > prev, `rises at ${L}`);
    assert.ok(c <= G.harvestValue(G.bestCrop(L), L) * (L + G.PLOW_CAP_EXTRA), `capped at ${L}`);
    prev = c;
  }
  // Late on, far cheaper than the old runaway price (1.3Q at Plow 81).
  assert.ok(G.plowCost({ plowLevel: 81 }) < 1e14);
});
