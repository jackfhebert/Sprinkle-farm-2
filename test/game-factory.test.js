// The Candy Factory: belts, machines, rocks, orders, the harvest share, saving.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import * as F from '../js/game/factory.js';
import * as Save from '../js/game/save.js';
import { guidePath } from '../js/game/factoryui.js';
import { hasFactory } from '../js/game/strikefarm.js';

const T0 = new Date(2026, 0, 5, 9).getTime();
const calm = () => 0.99;
/** A farm with the factory switched on, and plenty of gold. */
const farm = (gold = 1e9, extra = {}) => {
  const s = G.newGame();
  return { ...s, gold, factory: { ...s.factory, on: true, ...extra } };
};
const all = { unlocked: [...F.TOOLS] };
/** The guide route, chute to shop, as belts; machines replace belts at given steps. */
function line(s, machines = {}) {
  for (const g of guidePath()) s = F.placeBelt(s, g.x, g.y, g.d);
  for (const [i, kind] of Object.entries(machines)) {
    const g = guidePath()[i];
    s = F.placeMachine(s, g.x, g.y, kind, g.d);
  }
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
/** Play the factory inside the game state for secs. */
function play(s, secs) {
  const events = [];
  for (let t = 0; t < secs; t += 0.1) {
    const r = F.factoryTick(s.factory, 0.1, events);
    s = { ...s, factory: r.f, gold: s.gold + r.gold };
  }
  return { s, events };
}

test('the factory is only on the farm it belongs to', () => {
  assert.equal(hasFactory('someone else'), false);
  const s = G.newGame();
  assert.equal(F.factoryOpen(s), false);
  assert.equal(F.placeBelt(s, 0, 1, 0), s, 'can\'t build');
  assert.equal(F.offerHarvest(s.factory, 'x', 10).took, false);
  assert.equal(F.factoryTick(s.factory, 0.1, []).f, s.factory);
  assert.equal(F.startOrder(s), s);
  assert.equal(F.factoryOpen(farm()), true);
});

test('rock-candy boulders can\'t be built on or erased, and a route goes round them', () => {
  let s = farm(1e9, all);
  const [rx, ry] = F.ROCKS[0];
  assert.equal(F.placeBelt(s, rx, ry, 0), s);
  assert.equal(F.placeMachine(s, rx, ry, 'glaze'), s);
  assert.equal(F.clearCell(s, rx, ry), s);
  assert.equal(F.rotateCell(s, rx, ry), s);
  const path = guidePath();
  assert.deepEqual([path[0].x, path[0].y], [0, F.CHUTE_Y]);
  assert.deepEqual(path.at(-1), { x: F.FW - 1, y: F.SHOP_Y, d: 0 });
  for (const g of path) assert.ok(!F.ROCKS.some(([x, y]) => x === g.x && y === g.y));
});

test('belts are free and turn; machines are locked until orders unlock them, cost gold, and are refunded', () => {
  let s = farm();
  const g0 = s.gold;
  s = F.placeBelt(s, 1, 4, 0);
  assert.equal(s.gold, g0);
  s = F.rotateCell(s, 1, 4);
  assert.equal(F.cellAt(s.factory, 1, 4).d, 1);
  assert.equal(F.placeMachine(s, 2, 4, 'glaze'), s, 'locked');
  s = { ...s, factory: { ...s.factory, ...all } };
  const cost = F.machineCost(s);
  s = F.placeMachine(s, 2, 4, 'wrap', 0);
  assert.equal(s.gold, g0 - cost);
  s = F.clearCell(s, 2, 4);
  assert.equal(s.gold, g0, 'refunded');
  const poor = farm(cost - 1, all);
  assert.equal(F.placeMachine(poor, 1, 1, 'glaze'), poor, 'not enough gold');
});

test('every 4th harvest goes down the chute, only once a belt is connected', () => {
  let f = farm().factory;
  for (let i = 0; i < 8; i++) assert.equal(F.offerHarvest(f, 'x', 10).took, false, 'nothing connected');
  f = line(farm()).factory;
  const took = [];
  for (let i = 0; i < 8; i++) { const r = F.offerHarvest(f, G.CROP_ORDER[0], 10, false); f = r.f; took.push(r.took); }
  assert.deepEqual(took, [false, false, false, true, false, false, false, true]);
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
});

test('candy rides to the shop; a Glazer makes it worth 1.5×, a Wrapper makes boxes (fancy from glazed)', () => {
  let r = runF({ ...line(farm()).factory, chute: [candy(), candy()] }, 15);
  assert.equal(r.gold, 20);
  r = runF({ ...line(farm(1e9, all), { 1: 'glaze' }).factory, chute: [candy(), candy()] }, 15);
  assert.equal(r.gold, 30);
  r = runF({ ...line(farm(1e9, all), { 4: 'wrap' }).factory, chute: [candy(), candy(), candy()] }, 15);
  assert.equal(r.gold, 50);
  assert.ok(r.events.some((e) => e.type === 'ship' && e.kind === 'box' && !e.fancy));
  r = runF({ ...line(farm(1e9, all), { 1: 'glaze', 4: 'wrap' }).factory, chute: [candy(), candy(), candy()] }, 25);
  assert.equal(r.gold, 75);
  assert.ok(r.events.some((e) => e.type === 'ship' && e.fancy));
});

test('a splitter sends things left, right, left, right', () => {
  let s = farm(1e9, all);
  s = F.placeBelt(s, 0, 1, 0);
  s = F.placeMachine(s, 1, 1, 'split', 0); // travelling east: left is north, right is south
  s = F.placeBelt(s, 1, 0, 3);
  s = F.placeBelt(s, 1, 2, 1);
  const r = runF({ ...s.factory, chute: [candy(1), candy(2)] }, 1.6);
  assert.equal(F.cellAt(r.f, 1, 0).item?.v, 1);
  assert.equal(F.cellAt(r.f, 1, 2).item?.v, 2);
});

test('a dead end jams; the chute fills up and then harvests pay gold as usual', () => {
  let s = farm();
  s = F.placeBelt(s, 0, F.CHUTE_Y, 0);
  s = F.placeBelt(s, 1, F.CHUTE_Y, 3); // points up at nothing
  let f = s.factory;
  for (let i = 0; i < F.SHARE_EVERY * (F.CHUTE_MAX + 5); i++) f = F.offerHarvest(f, G.CROP_ORDER[0], 10).f;
  assert.equal(F.jammed(f), true);
  assert.equal(F.offerHarvest({ ...f, n: F.SHARE_EVERY - 1 }, G.CROP_ORDER[0], 10).took, false);
  const r = runF(f, 10);
  assert.equal(r.gold, 0);
  assert.equal(r.f.chute.length, F.CHUTE_MAX - 2);
});

test('belts don\'t pass things backwards; machines don\'t take things in through their way out', () => {
  let s = farm(1e9, all);
  s = F.placeBelt(s, 0, F.CHUTE_Y, 0);
  s = F.placeBelt(s, 1, F.CHUTE_Y, 2);
  let r = runF({ ...s.factory, chute: [candy()] }, 3);
  assert.ok(F.cellAt(r.f, 0, F.CHUTE_Y).item, 'stuck on the first belt');
  s = farm(1e9, all);
  s = F.placeBelt(s, 0, F.CHUTE_Y, 0);
  s = F.placeMachine(s, 1, F.CHUTE_Y, 'glaze', 2);
  r = runF({ ...s.factory, chute: [candy()] }, 3);
  assert.equal(F.cellAt(r.f, 1, F.CHUTE_Y).inp.length, 0);
});

test('orders: the first one brings its own candy, pays a reward and unlocks the Glazer', () => {
  let s = line(farm(0));
  assert.equal(F.nextOrder(s.factory).id, 'first');
  s = F.startOrder(s);
  assert.ok(s.factory.order);
  assert.equal(F.startOrder(s), s, 'one at a time');
  const { s: after, events } = play(s, 20);
  const done = events.find((e) => e.type === 'orderDone');
  assert.ok(done);
  assert.equal(done.unlock, 'glaze');
  assert.equal(after.factory.done, 1);
  assert.equal(after.factory.order, null);
  assert.ok(after.factory.unlocked.includes('glaze'));
  assert.ok(after.gold >= done.gold);
  assert.equal(F.nextOrder(after.factory).id, 'shiny');
});

/** The Double Trouble / Rush layout: chute → splitter → two Glazers → merged belt → (Wrapper) → shop. */
function twinGlazers(s, wrap) {
  const B = (x, y, d) => { s = F.placeBelt(s, x, y, d); };
  const M = (x, y, k, d) => { s = F.placeMachine(s, x, y, k, d); };
  B(0, 1, 0);
  M(1, 1, 'split', 0);
  M(1, 0, 'glaze', 0); B(2, 0, 1); B(2, 1, 1); B(2, 2, 1);
  M(1, 2, 'glaze', 1); B(1, 3, 0);
  B(2, 3, 0); B(3, 3, 0);
  if (wrap) M(4, 3, 'wrap', 0); else B(4, 3, 0);
  B(5, 3, 3); B(5, 2, 0); B(6, 2, 0); B(7, 2, 1); B(7, 3, 0);
  return s;
}
/** The same with only one Glazer (no splitter). */
function oneGlazer(s, wrap) {
  s = line(s, { 1: 'glaze' });
  if (wrap) { const g = guidePath()[6]; s = F.placeMachine(s, g.x, g.y, 'wrap', g.d); }
  return s;
}

for (const [i, wrap] of [[4, false], [5, true]]) {
  const o = F.ORDERS[i];
  test(`"${o.title}" can't be done with one Glazer, but can with a Splitter and two`, () => {
    const at = (s0) => ({ ...s0, factory: { ...s0.factory, done: i, unlocked: [...F.TOOLS] } });
    let s = F.startOrder(oneGlazer(at(farm()), wrap));
    let r = play(s, o.secs + 2);
    assert.ok(r.events.some((e) => e.type === 'orderFail'), 'one Glazer runs out of time');
    assert.equal(r.s.factory.done, i);
    s = F.startOrder(twinGlazers(at(farm()), wrap));
    r = play(s, o.secs + 2);
    const done = r.events.find((e) => e.type === 'orderDone');
    assert.ok(done, `two Glazers make it (got ${r.s.factory.order?.got})`);
    assert.equal(r.s.factory.done, i + 1);
  });
}

test('the game tick runs the factory and adds what the shop sells to gold', () => {
  let s = line(farm(0));
  s = { ...s, factory: { ...s.factory, chute: [candy(10)] } };
  for (let i = 0; i < 100; i++) s = G.tick(s, T0 + i * G.TICK_MS, calm);
  assert.equal(s.gold, 10);
});

test('the factory saves and loads (rocks stay put, tools follow orders done); broken bits are dropped', () => {
  let s = line(farm(1e9, { ...all, done: 4 }), { 1: 'glaze', 6: 'wrap' });
  s = F.placeMachine(s, 1, 4, 'split', 0);
  s = { ...s, factory: runF({ ...s.factory, chute: [candy(10), candy(10, true), candy(10)] }, 1.2).f };
  s = F.startOrder(s);
  const back = Save.deserialize(Save.serialize(s, T0));
  assert.deepEqual(back.factory.cells.map((c) => c && c.k), s.factory.cells.map((c) => c && c.k));
  assert.equal(back.factory.on, true);
  assert.equal(back.factory.done, 4);
  assert.deepEqual(back.factory.unlocked, ['belt', 'erase', 'glaze', 'wrap', 'split']);
  assert.equal(back.factory.order, null, 'an order in progress starts over');
  const bad = F.readFactory({ cells: [{ k: 'laser', d: 0 }, { k: 'belt', d: 9 }, { k: 'belt', d: 1, item: { kind: 'box', v: -1 } }, { k: 'belt', d: 0 }], chute: [null, { kind: 'candy', v: 5 }], done: 99 }, G.CROP_ORDER);
  assert.equal(bad.cells[0], null);
  assert.equal(bad.cells[1], null);
  assert.deepEqual(bad.cells[2], { k: 'belt', d: 1 });
  assert.deepEqual(bad.cells[3], { k: 'rock' }, 'a rock square stays a rock');
  assert.equal(bad.chute.length, 1);
  assert.equal(bad.done, F.ORDERS.length);
  // Farms without a factory don't save one; old saves load with a fresh one.
  assert.equal(JSON.parse(Save.serialize(G.newGame(), T0)).factory, undefined);
  assert.deepEqual(Save.deserialize(Save.serialize(G.newGame(), T0)).factory, F.newFactory());
});
