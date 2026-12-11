// M5 rules: helpers candy-blast raiders, blackberry brambles, the crop
// picker, golden crops, the Candy Collection, and UI events.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';

const T0 = new Date(2026, 0, 5, 9).getTime(); // 9 am local: the helpers are awake
const calm = () => 0.99;           // nothing random happens
const seq = (vals, rest = 0.99) => () => (vals.length ? vals.shift() : rest);
const run = (s, n, now = T0, rng = calm) => {
  for (let i = 0; i < n; i++) s = G.tick(s, now + i * G.TICK_MS, rng);
  return s;
};
const growTo = (s, tiles) => {
  while (G.tileCount(s) < tiles && !G.farmComplete(s)) s = G.buyLand({ ...s, gold: 1e300 });
  return { ...s, events: [] };
};
const plantAll = (s, now = T0, crop = 'SPRINKLE_TREE') => {
  const tiles = {};
  for (const [k, t] of Object.entries(s.tiles)) tiles[k] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: crop, plantedAt: now };
  return { ...s, tiles };
};
const types = (s) => Object.values(s.tiles).map((t) => t.type);

// ---- Crop picker -------------------------------------------------------------

test('crop picker: plant the chosen unlocked crop; default is the best', () => {
  let s = { ...G.newGame(), plowLevel: 5 };
  assert.equal(G.activeCrop(s), 'LOLLIPOP_SUNFLOWER');
  s = G.pickCrop(s, 'DONUT_BUSH');
  assert.equal(G.activeCrop(s), 'DONUT_BUSH');
  s = G.clickTile(G.clickTile(s, 0, 0, T0, calm), 0, 0, T0, calm);
  assert.equal(s.tiles['0,0'].cropType, 'DONUT_BUSH');
  assert.equal(G.pickCrop(s, 'GANACHE_GROVE'), s, 'locked crops cannot be picked');
  assert.equal(G.activeCrop(G.pickCrop(s, null)), 'LOLLIPOP_SUNFLOWER', 'null = best again');
});

test('helpers plant the picked crop too', () => {
  let s = { ...G.newGame(), plowLevel: 3, helpers: [G.makeHelper(0, 0)] };
  s = G.pickCrop(s, 'SPRINKLE_TREE');
  s = run(s, 600);
  const crops = Object.values(s.tiles).filter(G.hasCrop);
  assert.ok(crops.length > 0);
  assert.ok(crops.every((t) => t.cropType === 'SPRINKLE_TREE'));
});

// ---- Golden crops ------------------------------------------------------------

test('golden crops: about 5% at planting, worth 5×', () => {
  let s = { ...G.newGame(), plowLevel: 2 };
  s = G.clickTile(s, 0, 0, T0);
  const gold = G.clickTile(s, 0, 0, T0, () => 0.01);
  const plain = G.clickTile(s, 0, 0, T0, () => 0.5);
  assert.equal(gold.tiles['0,0'].golden, true);
  assert.equal(plain.tiles['0,0'].golden, undefined);
  const g = G.clickTile(gold, 0, 0, T0 + G.GROW_MS);
  const p = G.clickTile(plain, 0, 0, T0 + G.GROW_MS);
  assert.equal(p.gold, 25 * 2);
  assert.equal(g.gold, 25 * 2 * 5);
  assert.ok(g.events.some((e) => e.type === 'harvest' && e.golden));
});

// ---- Collection --------------------------------------------------------------

test('the Candy Collection counts harvests and flags first finds', () => {
  let s = G.newGame();
  const harvest = (st, x, y) => {
    st = G.clickTile(G.clickTile(st, x, y, T0, calm), x, y, T0, calm);
    return G.clickTile(st, x, y, T0 + G.GROW_MS, calm);
  };
  s = harvest(s, 0, 0);
  assert.deepEqual(s.collection, { SPRINKLE_TREE: 1 });
  assert.ok(s.events.some((e) => e.type === 'collected' && e.crop === 'SPRINKLE_TREE'));
  s = harvest({ ...s, events: [] }, 1, 0);
  assert.deepEqual(s.collection, { SPRINKLE_TREE: 2 });
  assert.ok(!s.events.some((e) => e.type === 'collected'), 'only the first one is news');
});

test('buying a Plow level that unlocks a crop says so', () => {
  const s = G.buyPlow({ ...G.newGame(), gold: 100 });
  assert.ok(s.events.some((e) => e.type === 'unlock' && e.crop === 'DONUT_BUSH'));
  const four = G.buyPlow({ ...G.newGame(), plowLevel: 3, gold: 100 });
  assert.equal(four.plowLevel, 4);
  assert.ok(!four.events.some((e) => e.type === 'unlock'), '4 is not prime: nothing new');
});

// ---- Helpers candy-blast raiders ---------------------------------------------

test('a helper drops farm work, runs to the nearest fox and candy-blasts it', () => {
  let s = { ...plantAll(G.newGame()), helpers: [G.makeHelper(0, 0)] };
  s = { ...s, foxes: [{ id: 'f', island: 0, x: 1, y: 1, exitX: -4, targetX: null, targetY: null, eaten: 0, isLeaving: false, speed: 0, isBaby: false }] };
  s = run(s, 45); // two tiles at 70% speed
  assert.equal(s.foxes.length, 0, 'blasted');
  assert.equal(s.gold, G.FOX_BOUNTY);
});

test('helpers blast burglars and baby foxes for their bounties', () => {
  const base = { ...plantAll(G.newGame()), helpers: [G.makeHelper(0, 0)] };
  const still = { island: 0, exitX: 9, targetX: null, targetY: null, isLeaving: false, speed: 0 };
  let b = run({ ...base, burglars: [{ id: 'b', x: 0.3, y: 0, cropsTrampled: 0, ...still }] }, 5);
  assert.equal(b.burglars.length, 0);
  assert.equal(b.gold, G.BURGLAR_BOUNTY);
  let f = run({ ...base, foxes: [{ id: 'f', x: 0.3, y: 0, eaten: 0, isBaby: true, ...still }] }, 5);
  assert.equal(f.gold, G.BABY_FOX_BOUNTY);
});

test('a helper finishes the job in hand before chasing', () => {
  let s = { ...G.newGame(), helpers: [{ ...G.makeHelper(0, 0), target: '0,0', workTimer: 3 }] };
  s = { ...s, foxes: [{ id: 'f', island: 0, x: 1, y: 0, exitX: -4, targetX: null, targetY: null, eaten: 0, isLeaving: false, speed: 0, isBaby: false }] };
  s = run(s, 3);
  assert.equal(s.tiles['0,0'].type, G.TILE.PLOWED, 'finished plowing first');
  assert.equal(s.foxes.length, 1);
  s = run(s, 20);
  assert.equal(s.foxes.length, 0, 'then blasted the fox');
});

test('player blasts produce events with the bounty', () => {
  const s = { ...G.newGame(), foxes: [{ id: 'a', x: 1, y: 2 }] };
  const n = G.blast(s, 'a');
  assert.equal(n.gold, 50);
  assert.deepEqual(n.events.at(-1), { type: 'blast', kind: 'fox', baby: false, x: 1, y: 2, gold: 50, by: 'player' });
  assert.equal(G.blast(n, 'zz'), n);
});

// ---- Brambles ------------------------------------------------------------------

test('no brambles on the tiny starting farm', () => {
  const s = run({ ...G.newGame(), brambleTimer: 1 }, 50, T0, () => 0);
  assert.equal(G.brambleCount(s), 0);
});

test('a bramble sprouts at an island edge when the timer runs out', () => {
  let s = { ...growTo(G.newGame(), 20), brambleTimer: 2 };
  s = run(s, 1);
  assert.equal(G.brambleCount(s), 0, 'not yet');
  s = G.tick(s, T0, () => 0);
  assert.equal(G.brambleCount(s), 1);
  const b = Object.values(s.tiles).find(G.isBramble);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  assert.ok(DIRS.some(([dx, dy]) => !s.farm.land.has(G.key(b.x + dx, b.y + dy))), 'on the edge');
  assert.ok(s.events.some((e) => e.type === 'sprout'));
  assert.ok(s.brambleTimer >= G.BRAMBLE_ARRIVAL_TICKS[0] && s.brambleTimer <= G.BRAMBLE_ARRIVAL_TICKS[1], 'next one 2–3 minutes later');
});

test('only one bramble arrives at a time: the timer waits while any are on the farm', () => {
  let s = { ...growTo(G.newGame(), 20), brambleTimer: 1 };
  s = G.tick(s, T0, () => 0);
  const timer = s.brambleTimer;
  s = run(s, 50, T0, () => 0.99);
  assert.equal(s.brambleTimer, timer);
});

test('a grown bramble spreads every 10 s with a 50% chance, over crops too', () => {
  let s = plantAll(growTo(G.newGame(), 20), T0);
  const k = '0,0';
  s = { ...s, tiles: { ...s.tiles, [k]: { x: 0, y: 0, type: G.TILE.BRAMBLE, plantedAt: T0 - G.GROW_MS, under: null } } };
  // Ticks 1–99: no spread. Tick 100: spread when rng < 0.5.
  const later = T0 + 5000;
  let a = { ...s, clock: 0 };
  a = run(a, 99, later, () => 0.1);
  assert.equal(G.brambleCount(a), 1, 'nothing for the first 99 ticks');
  a = G.tick(a, later, () => 0.1);
  assert.equal(G.brambleCount(a), 2, 'spread on the 10 s beat');
  const smothered = Object.values(a.tiles).find((t) => G.isBramble(t) && t.under);
  assert.equal(smothered.under.cropType, 'SPRINKLE_TREE', 'the crop is kept underneath');
  assert.equal(smothered.under.grown, 5000);

  let b = { ...s, clock: 99 };
  b = G.tick(b, later, () => 0.7);
  assert.equal(G.brambleCount(b), 1, 'no spread when the coin says no');
});

test('young brambles (under 60%) do not spread', () => {
  let s = growTo(G.newGame(), 20);
  s = { ...s, clock: 99, tiles: { ...s.tiles, '0,0': { x: 0, y: 0, type: G.TILE.BRAMBLE, plantedAt: T0, under: null } } };
  s = G.tick(s, T0 + G.GROW_MS * 0.5, () => 0);
  assert.equal(G.brambleCount(s), 1);
});

test('left alone, brambles take over the whole island', () => {
  let s = G.newGame();
  s = { ...s, tiles: { ...s.tiles, '0,0': { x: 0, y: 0, type: G.TILE.BRAMBLE, plantedAt: 0, under: null } } };
  s = run(s, 3000, 1e9, () => 0.2);
  assert.ok(types(s).every((t) => t === G.TILE.BRAMBLE));
});

test('brambles do not spread across bridges', () => {
  let s = growTo(G.newGame(), 9 + 10); // square + a bit of heart
  const square = Object.keys(s.tiles).filter((k) => G.ISLAND_OF.get(k) === 0);
  const tiles = { ...s.tiles };
  for (const k of square) tiles[k] = { ...tiles[k], type: G.TILE.BRAMBLE, plantedAt: 0, under: null };
  s = run({ ...s, tiles }, 3000, 1e9, () => 0.2);
  const heart = Object.values(s.tiles).filter((t) => G.ISLAND_OF.get(G.key(t.x, t.y)) === 1);
  assert.ok(heart.some((t) => !G.isBramble(t)), 'the heart is not reached over the bridge');
});

test('ripping out: plowed if empty, the crop comes back where it stopped, ripe berries pay 5 × Plow', () => {
  const s = { ...G.newGame(), plowLevel: 4 };
  const young = { ...s, tiles: { ...s.tiles, '0,0': { x: 0, y: 0, type: G.TILE.BRAMBLE, plantedAt: T0, under: null } } };
  const r1 = G.clickTile(young, 0, 0, T0 + 1000);
  assert.equal(r1.tiles['0,0'].type, G.TILE.PLOWED);
  assert.equal(r1.gold, 0, 'unripe: no berries');
  assert.equal(r1.events.at(-1).type, 'rip');

  const ripe = { ...s, tiles: { ...s.tiles, '0,0': { x: 0, y: 0, type: G.TILE.BRAMBLE, plantedAt: T0 - G.GROW_MS, under: { cropType: 'CAKE_VINE', grown: 15000, golden: true } } } };
  const r2 = G.clickTile(ripe, 0, 0, T0);
  assert.equal(r2.gold, 5 * 4);
  const back = r2.tiles['0,0'];
  assert.equal(back.type, G.TILE.PLANTED);
  assert.equal(back.cropType, 'CAKE_VINE');
  assert.equal(back.golden, true);
  assert.equal(G.growth(back, T0), 0.75, 'resumes from where it stopped');
  assert.equal(G.isReady(back, T0 + 5000), true);
  assert.ok(5 * 4 < G.harvestValue('SPRINKLE_TREE', 4), 'berries are worth less than any crop');
});

test('smothered crops cannot be harvested, eaten or trampled', () => {
  let s = G.newGame();
  s = { ...s, tiles: { ...s.tiles, '0,0': { x: 0, y: 0, type: G.TILE.BRAMBLE, plantedAt: T0, under: { cropType: 'SPRINKLE_TREE', grown: G.GROW_MS, golden: false } } } };
  assert.equal(G.isReady(s.tiles['0,0'], T0 + 1e6), false);
  assert.equal(G.hasCrop(s.tiles['0,0']), false);
});

test('helper priority: ripe crops, then brambles, then grass, then plowed', () => {
  let s = growTo(G.newGame(), 20);
  const set = (k, t) => { s = { ...s, tiles: { ...s.tiles, [k]: { ...s.tiles[k], ...t } } }; };
  const ks = Object.keys(s.tiles);
  set(ks[5], { type: G.TILE.BRAMBLE, plantedAt: T0, under: null });
  set(ks[9], { type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 - G.GROW_MS });
  const h = G.makeHelper(0, 0);
  assert.equal(G.findJob(s, h, T0, new Set()).target, ks[9], 'ripe first');
  assert.equal(G.findJob(s, h, T0, new Set([ks[9]])).target, ks[5], 'then the bramble');
  const job = G.findJob(s, h, T0, new Set([ks[9], ks[5]]));
  assert.equal(s.tiles[job.target].type, G.TILE.GRASS, 'then grass');
});

test('helpers rip out brambles', () => {
  let s = growTo(G.newGame(), 20);
  s = plantAll(s, T0 + 1e9); // nothing ripe for ages
  s = { ...s, helpers: [G.makeHelper(0, 0)], tiles: { ...s.tiles, '1,1': { x: 1, y: 1, type: G.TILE.BRAMBLE, plantedAt: T0, under: null } } };
  s = run(s, 80, T0, () => 0.99);
  assert.equal(G.brambleCount(s), 0);
});

// ---- Saving the new state ---------------------------------------------------------

test('collection, crop pick, sound, golden crops and brambles survive a save', () => {
  let s = { ...G.newGame(), plowLevel: 3, sound: false, collection: { SPRINKLE_TREE: 4, DONUT_BUSH: 1 } };
  s = G.pickCrop(s, 'DONUT_BUSH');
  s = { ...s, tiles: { ...s.tiles,
    '0,0': { x: 0, y: 0, type: G.TILE.PLANTED, cropType: 'CAKE_VINE', plantedAt: T0, golden: true },
    '1,0': { x: 1, y: 0, type: G.TILE.BRAMBLE, plantedAt: T0, under: { cropType: 'DONUT_BUSH', grown: 1234, golden: false } },
    '1,1': { x: 1, y: 1, type: G.TILE.BRAMBLE, plantedAt: T0, under: null },
  } };
  const b = deserialize(serialize(s, T0));
  assert.equal(b.sound, false);
  assert.equal(b.selectedCrop, 'DONUT_BUSH');
  assert.deepEqual(b.collection, { SPRINKLE_TREE: 4, DONUT_BUSH: 1 });
  assert.deepEqual(b.tiles['0,0'], s.tiles['0,0']);
  assert.deepEqual(b.tiles['1,0'], s.tiles['1,0']);
  assert.deepEqual(b.tiles['1,1'], s.tiles['1,1']);
});

test('saves from before M5 still load, with defaults for the new fields', () => {
  const old = JSON.stringify({ v: 1, gold: 5, plowLevel: 2, helperSpeedLevel: 1, harvested: 3,
    tiles: [[0, 0, 'PLANTED', 'SPRINKLE_TREE', T0]], bridges: [], helpers: [] });
  const s = deserialize(old);
  assert.equal(s.sound, true);
  assert.equal(s.selectedCrop, null);
  assert.deepEqual(s.collection, {});
  assert.equal(s.tiles['0,0'].golden, undefined);
});

test('helpers go at 70% of v1 speed: walking, chasing and working', async () => {
  const V1 = await import('../js/v1/rules.js');
  for (const level of [1, 2, 3, 5]) {
    const s = { ...G.newGame(), helperSpeedLevel: level };
    assert.ok(Math.abs(G.helperStep(s) - 0.1 * level * 0.7) < 1e-12);
    // A job takes about 1/0.7 as long as in v1.
    assert.ok(G.workTicks(level) >= V1.workTicks(level) / 0.7 - 0.5, `level ${level}`);
  }
  assert.equal(G.workTicks(1), 29);
  assert.equal(G.workTicks(10), 7, 'fastest helpers still take a moment');
});

test('re-routing mid-step never sends a helper back the way it came', () => {
  // Helper part way from (1,0) to (1,1), fox beyond: it must keep going.
  let s = { ...G.newGame(), helpers: [{ ...G.makeHelper(1, 0.3) }] };
  s = { ...s, foxes: [{ id: 'f', island: 0, x: 1, y: 2.2, exitX: -4, targetX: null, targetY: null, eaten: 0, isLeaving: false, speed: 0, isBaby: false }] };
  let lastY = 0.3, now = 1e6;
  for (let i = 0; i < 40 && s.foxes.length; i++) {
    s = G.tick(s, (now += 100), () => 0.99);
    if (!s.foxes.length) break;
    assert.ok(s.helpers[0].y >= lastY - 1e-9, `moved back at tick ${i}: ${lastY} → ${s.helpers[0].y}`);
    lastY = s.helpers[0].y;
  }
});
