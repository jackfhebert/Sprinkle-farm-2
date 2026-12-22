// Saving, loading and number formatting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize, migrate, load, save, clear, saveIfMine, savedElsewhere, SAVE_KEY, SAVE_VERSION } from '../js/game/save.js';
import { fmt } from '../js/game/format.js';

const T0 = new Date(2026, 0, 5, 9).getTime(); // 9 am local: the helpers are awake

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

function playedGame() {
  let s = { ...G.newGame(), gold: 1e6 };
  for (let i = 0; i < 12; i++) s = G.buyLand(s);
  s = { ...G.buyHelper(s), events: [] };
  const plain = () => 0.99; // never a golden crop, so values are exact
  s = G.clickTile(G.clickTile(s, 0, 0, T0, plain), 0, 0, T0, plain); // planted
  s = G.clickTile(s, 1, 0, T0);                          // plowed
  return { ...s, plowLevel: 7, helperSpeedLevel: 3, harvested: 42 };
}

test('save → load round-trips the farm, crops, upgrades and helpers', () => {
  const s = playedGame();
  const back = deserialize(serialize(s, T0));
  assert.equal(back.gold, s.gold);
  assert.equal(back.plowLevel, 7);
  assert.equal(back.helperSpeedLevel, 3);
  assert.equal(back.harvested, 42);
  assert.deepEqual([...back.farm.land].sort(), [...s.farm.land].sort());
  assert.deepEqual([...back.farm.bridges].sort(), [...s.farm.bridges].sort());
  assert.deepEqual(back.tiles['0,0'], s.tiles['0,0']);
  assert.equal(back.tiles['1,0'].type, G.TILE.PLOWED);
  assert.equal(back.helpers.length, 1);
  assert.equal(G.islandIndex(back), G.islandIndex(s));
});

test('crops keep growing while the game is closed', () => {
  const back = deserialize(serialize(playedGame(), T0));
  assert.equal(G.isReady(back.tiles['0,0'], T0 + 60_000), true);
  assert.equal(G.clickTile(back, 0, 0, T0 + 60_000).gold, back.gold + G.harvestValue(back.tiles['0,0'].cropType, 7));
});

test('raiders are not saved; helpers restart their jobs', () => {
  const s = { ...playedGame(), foxes: [{ id: 'f', x: 1, y: 1 }], burglars: [{ id: 'b', x: 2, y: 2 }] };
  const back = deserialize(serialize(s, T0));
  assert.deepEqual([back.foxes, back.burglars], [[], []]);
  assert.equal(back.helpers[0].target, null);
});

test('broken or unknown saves load as nothing, never crash', () => {
  for (const text of ['', 'not json', 'null', '[]', '{}', '{"v":99,"tiles":[]}', '{"v":1}', '{"v":1,"tiles":"x"}']) {
    assert.equal(deserialize(text), null, text);
  }
  assert.equal(migrate({ v: SAVE_VERSION }).v, SAVE_VERSION);
  assert.equal(migrate({ v: 0 }), null);
});

test('junk values inside a save are cleaned up', () => {
  const text = JSON.stringify({
    v: 1, gold: -5, plowLevel: 'x', helperSpeedLevel: Infinity,
    tiles: [[0, 0, 'PLANTED', 'SPRINKLE_TREE', 'soon'], [999, 999, 'GRASS'], 'bad', [1, 1, 'LAVA']],
    bridges: ['999,999'], helpers: [[0, 0], 'x'],
  });
  const s = deserialize(text);
  assert.equal(s.gold, 0);
  assert.equal(s.plowLevel, 1);
  assert.equal(s.helperSpeedLevel, 1);
  assert.equal(s.tiles['0,0'].type, G.TILE.GRASS, 'crop without a time becomes grass');
  assert.equal(s.tiles['999,999'], undefined, 'tiles off the map are dropped');
  assert.equal(s.tiles['1,1'].type, G.TILE.GRASS);
  assert.equal(G.tileCount(s), 9, 'starting square always present');
  assert.equal(s.farm.bridges.size, 0);
  assert.equal(s.helpers.length, 1);
});

test('localStorage wrapper saves, loads and clears; survives storage errors', () => {
  const st = memoryStorage();
  assert.equal(load(st), null);
  assert.equal(save(playedGame(), T0, st), true);
  assert.ok(st.m.has(SAVE_KEY));
  assert.equal(load(st).plowLevel, 7);
  clear(st);
  assert.equal(load(st), null);
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('no'); } };
  assert.equal(load(broken), null);
  assert.equal(save(playedGame(), T0, broken), false);
  clear(broken);
});

test('short number format', () => {
  const cases = [[0, '0'], [7.9, '7'], [999, '999'], [1000, '1K'], [1234, '1.2K'], [12345, '12.3K'],
    [123456, '123K'], [3.4e6, '3.4M'], [5.67e9, '5.6B'], [7.8e12, '7.8T'], [2e15, '2Q'], [2.3e18, '2.3Qi'], [4e22, '40Sx'], [5e25, '5.0e25'], [-1500, '-1.5K']];
  for (const [n, s] of cases) assert.equal(fmt(n), s, String(n));
});

test('the same farm open in two tabs: an old tab cannot save over the newer farm', () => {
  const store = memoryStorage();
  const key = `${SAVE_KEY}:pfrancis`;
  // Tab A opens the farm and saves as it plays.
  const a0 = { ...G.newGame(), gold: 100 };
  let a = saveIfMine(a0, T0, store.getItem(key), store, key);
  assert.ok(a.ok);
  // Tab B opens the same farm later, claims it and plays on.
  let bMine = store.getItem(key);
  const b = saveIfMine({ ...a0, gold: 5000 }, T0 + 60e3, bMine, store, key);
  assert.ok(b.ok);
  bMine = b.text;
  // Tab A, left open, tries to auto-save its old farm: refused, nothing changes.
  const stale = saveIfMine({ ...a0, gold: 120 }, T0 + 120e3, a.text, store, key);
  assert.equal(stale.ok, false);
  assert.equal(stale.elsewhere, true);
  assert.equal(load(store, key).gold, 5000);
  // Tab B keeps saving.
  const b2 = saveIfMine({ ...a0, gold: 6000 }, T0 + 180e3, bMine, store, key);
  assert.ok(b2.ok);
  assert.equal(load(store, key).gold, 6000);
});

test('saving your own farm: a first save, saves after starting over, and a full storage', () => {
  assert.equal(savedElsewhere(null, null), false);
  assert.equal(savedElsewhere('x', null), false, 'a tab that never saw a save may claim it');
  assert.equal(savedElsewhere(null, 'x'), false, 'started over somewhere: saving again is fine');
  assert.equal(savedElsewhere('x', 'x'), false);
  assert.equal(savedElsewhere('y', 'x'), true);
  const full = { getItem: () => null, setItem() { throw new Error('full'); } };
  const r = saveIfMine(G.newGame(), T0, null, full);
  assert.deepEqual([r.ok, r.elsewhere], [false, false]);
});
