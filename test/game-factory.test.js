// The Candy Factory: belts, machines, the harvest share, jams, saving.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import * as F from '../js/game/factory.js';
import * as Save from '../js/game/save.js';

const T0 = new Date(2026, 0, 5, 9).getTime();
const calm = () => 0.99;
const growTo = (s, tiles) => {
  while (G.tileCount(s) < tiles && !G.farmComplete(s)) s = G.buyLand({ ...s, gold: 1e300 });
  return s;
};
const farm = (gold = 1e6) => ({ ...growTo(G.newGame(), F.FACTORY_TILES), gold });
/** A straight line: chute → (0,1) … east, then down to the shop row and out. */
function line(s, machines = {}) {
  for (let x = 0; x < F.FW; x++) s = F.placeBelt(s, x, F.CHUTE_Y, x === F.FW - 1 ? 1 : 0);
  s = F.placeBelt(s, F.FW - 1, F.SHOP_Y, 0);
  for (const [x, kind] of Object.entries(machines)) s = F.placeMachine(s, Number(x), F.CHUTE_Y, kind, 0);
  return s;
}
const candy = (v = 10, golden = false) => ({ kind: 'candy', crop: G.CROP_ORDER[0], v, golden, p: 0 });
/** Run the factory alone for secs; returns { f, gold, events }. */
function runF(f, secs) {
  let gold = 0;
  const events = [];
  for (let t = 0; t < secs; t += 0.1) { const r = F.factoryTick(f, 0.1, events); f = r.f; gold += r.gold; }
  return { f, gold, events };
}

test('the factory opens once the farm is big enough', () => {
  const small = G.newGame();
  assert.equal(F.factoryOpen(small), false);
  assert.equal(F.placeBelt(small, 0, 1, 0), small, 'can\'t build yet');
  assert.equal(F.factoryOpen(farm()), true);
});

test('belts are free and turn; machines cost gold and give it back when taken away', () => {
  let s = farm();
  const g0 = s.gold;
  s = F.placeBelt(s, 2, 2, 0);
  assert.equal(s.gold, g0);
  assert.deepEqual(F.cellAt(s.factory, 2, 2), { k: 'belt', d: 0 });
  s = F.rotateCell(s, 2, 2);
  assert.equal(F.cellAt(s.factory, 2, 2).d, 1);
  const cost = F.machineCost(s);
  assert.ok(cost > 0);
  s = F.placeMachine(s, 3, 2, 'wrap', 0);
  assert.equal(s.gold, g0 - cost);
  s = F.clearCell(s, 3, 2);
  assert.equal(s.gold, g0, 'refunded');
  const poor = { ...farm(cost - 1) };
  assert.equal(F.placeMachine(poor, 1, 1, 'glaze'), poor, 'not enough gold');
  assert.equal(F.placeBelt(s, F.FW, 0, 0), s, 'off the grid');
});

test('only every 4th harvest goes down the chute, and only once a belt is connected', () => {
  let f = F.newFactory();
  for (let i = 0; i < 8; i++) assert.equal(F.offerHarvest(f, 'x', 10).took, false, 'nothing connected');
  let s = line(farm());
  f = s.factory;
  const took = [];
  for (let i = 0; i < 8; i++) { const r = F.offerHarvest(f, G.CROP_ORDER[0], 10, false); f = r.f; took.push(r.took); }
  assert.deepEqual(took, [false, false, false, true, false, false, false, true]);
  assert.equal(f.chute.length, 2);
});

test('a harvest that goes to the factory pays nothing now and says so', () => {
  let s = line(farm(0));
  s = { ...s, factory: { ...s.factory, n: F.SHARE_EVERY - 1 } };
  const k = Object.keys(s.tiles)[0];
  const [x, y] = k.split(',').map(Number);
  s = { ...s, tiles: { ...s.tiles, [k]: { x, y, type: G.TILE.PLANTED, cropType: G.CROP_ORDER[0], plantedAt: T0 - G.GROW_MS } } };
  s = G.clickTile(s, x, y, T0, calm);
  const e = s.events.find((ev) => ev.type === 'harvest');
  assert.equal(e.factory, true);
  assert.equal(s.gold, 0);
  assert.equal(s.factory.chute.length, 1);
  assert.equal(s.factory.chute[0].v, e.worth);
});

test('plain candy rides the belt to the shop and sells for what it was worth', () => {
  const s = line(farm());
  const f = { ...s.factory, chute: [candy(10), candy(10)] };
  const r = runF(f, 12);
  assert.equal(r.gold, 20);
  assert.equal(r.f.shipped, 2);
  assert.ok(r.events.filter((e) => e.type === 'ship').length === 2);
});

test('a Glazer makes candy worth 1.5×; a Wrapper turns 3 into a gift box worth 5/3', () => {
  let s = line(farm(), { 1: 'glaze' });
  let r = runF({ ...s.factory, chute: [candy(10), candy(10)] }, 15);
  assert.equal(r.gold, 30);
  assert.equal(r.f.bonus, 10);
  s = line(farm(), { 2: 'wrap' });
  r = runF({ ...s.factory, chute: [candy(10), candy(10), candy(10)] }, 15);
  assert.equal(r.gold, 50);
  assert.ok(r.events.some((e) => e.type === 'made' && e.kind === 'box'));
  // Glazed, then wrapped: 3 × 10 × 1.5 × 5/3 = 75.
  s = line(farm(), { 1: 'glaze', 3: 'wrap' });
  r = runF({ ...s.factory, chute: [candy(10), candy(10), candy(10)] }, 20);
  assert.equal(r.gold, 75);
});

test('a dead end jams the line: the chute fills, then harvests pay straight into gold', () => {
  let s = farm();
  s = F.placeBelt(s, 0, F.CHUTE_Y, 0);
  s = F.placeBelt(s, 1, F.CHUTE_Y, 3); // points up at nothing
  let f = s.factory;
  for (let i = 0; i < F.SHARE_EVERY * (F.CHUTE_MAX + 5); i++) f = F.offerHarvest(f, G.CROP_ORDER[0], 10).f;
  assert.equal(F.jammed(f), true, 'the chute filled up');
  const r = runF(f, 10);
  assert.equal(r.gold, 0);
  assert.equal(r.f.chute.length, F.CHUTE_MAX - 2, 'two candies made it onto the belts, then it stuck');
  let g = r.f;
  for (let i = 0; i < F.SHARE_EVERY * 4; i++) g = F.offerHarvest(g, G.CROP_ORDER[0], 10).f;
  assert.equal(g.chute.length, F.CHUTE_MAX, 'full again, and no more goes in');
  assert.equal(F.offerHarvest({ ...g, n: F.SHARE_EVERY - 1 }, G.CROP_ORDER[0], 10).took, false);
});

test('belts don\'t pass things backwards, and machines don\'t take things in through their way out', () => {
  let s = farm();
  s = F.placeBelt(s, 0, F.CHUTE_Y, 0);
  s = F.placeBelt(s, 1, F.CHUTE_Y, 2); // facing back at the first belt
  let r = runF({ ...s.factory, chute: [candy()] }, 3);
  assert.ok(F.cellAt(r.f, 0, F.CHUTE_Y).item, 'stuck on the first belt');
  s = farm();
  s = F.placeBelt(s, 0, F.CHUTE_Y, 0);
  s = F.placeMachine(s, 1, F.CHUTE_Y, 'glaze', 2); // its way out faces the belt
  r = runF({ ...s.factory, chute: [candy()] }, 3);
  assert.equal(F.cellAt(r.f, 1, F.CHUTE_Y).inp.length, 0);
});

test('taking away a belt with candy on it sells the candy', () => {
  let s = line(farm(0));
  const r = runF({ ...s.factory, chute: [candy(7)] }, 0.3);
  s = { ...s, factory: r.f };
  const at = [...Array(F.FW).keys()].find((x) => F.cellAt(s.factory, x, F.CHUTE_Y)?.item);
  s = F.clearCell(s, at, F.CHUTE_Y);
  assert.equal(s.gold, 7);
});

test('the game tick runs the factory and adds what the shop sells to gold', () => {
  let s = line(farm(0));
  s = { ...s, factory: { ...s.factory, chute: [candy(10)] } };
  for (let i = 0; i < 100; i++) s = G.tick(s, T0 + i * G.TICK_MS, calm);
  assert.equal(s.gold, 10);
});

test('the factory saves and loads, items and all; broken bits are dropped', () => {
  let s = line(farm(), { 1: 'glaze', 3: 'wrap' });
  s = { ...s, factory: runF({ ...s.factory, chute: [candy(10), candy(10, true), candy(10)] }, 1.2).f };
  const back = Save.deserialize(Save.serialize(s, T0));
  assert.deepEqual(back.factory.cells.map((c) => c && c.k), s.factory.cells.map((c) => c && c.k));
  assert.deepEqual(back.factory.chute.length, s.factory.chute.length);
  assert.equal(back.factory.n, s.factory.n);
  const bad = F.readFactory({ cells: [{ k: 'laser', d: 0 }, { k: 'belt', d: 9 }, { k: 'belt', d: 1, item: { kind: 'box', v: -1 } }], chute: [null, { kind: 'candy', v: 5 }] }, G.CROP_ORDER);
  assert.equal(bad.cells[0], null);
  assert.equal(bad.cells[1], null);
  assert.deepEqual(bad.cells[2], { k: 'belt', d: 1 });
  assert.equal(bad.chute.length, 1);
  // Old saves (no factory) load with an empty one.
  const old = JSON.parse(Save.serialize(G.newGame(), T0));
  delete old.factory;
  assert.deepEqual(Save.deserialize(JSON.stringify(old)).factory, F.newFactory());
});
