import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { layoutFor } from '../js/game/strikefarm.js';
import { LAYOUTS, ISLANDS } from '../js/farmgrowth.js';
import { fakeCtx } from './fake-ctx.js';
import { drawHelper } from '../js/art/characters.js';

const at = (h, m = 0) => new Date(2026, 0, 5, h, m).getTime(); // local time
const rng = () => 0.5;

function farmWithHelpers() {
  let s = { ...G.newGame(), gold: 1e9 };
  for (let i = 0; i < 3; i++) s = { ...G.buyLand(s), gold: 1e9 };
  return { ...s, helpers: [G.makeHelper(0, 0), G.makeHelper(1, 0)], events: [] };
}
function run(s, from, ticks) {
  const events = [];
  for (let i = 0; i < ticks; i++) { s = G.tick(s, from + i * 100, rng); const [ev, n] = G.takeEvents(s); events.push(...ev); s = n; }
  return [s, events];
}
const worked = (s) => Object.values(s.tiles).filter((t) => t.type !== G.TILE.GRASS).length;

test('helpers sleep from 8 pm to 6 am (local time) and work the rest of the day', () => {
  for (const [h, m, asleep] of [[19, 59, false], [20, 0, true], [23, 30, true], [2, 0, true], [5, 59, true], [6, 0, false], [12, 0, false]]) {
    assert.equal(G.helpersAsleep(at(h, m)), asleep, `${h}:${m}`);
  }
  const s0 = farmWithHelpers();
  const [night, ev] = run(s0, at(21), 300);
  assert.equal(worked(night), 0, 'no farm work at night');
  assert.ok(night.helpers.every((h) => h.asleep && !h.target));
  assert.deepEqual(night.helpers.map((h) => [h.x, h.y]), s0.helpers.map((h) => [h.x, h.y]), 'they nap where they stand');
  assert.equal(ev.filter((e) => e.type === 'helpersSleep').length, 1, 'one goodnight');
  // The farmer's own taps still work.
  const t = Object.values(night.tiles)[0];
  assert.equal(G.clickTile(night, t.x, t.y, at(21)).tiles[G.key(t.x, t.y)].type, G.TILE.PLOWED);
  // Morning: up and working again.
  const [day, ev2] = run(night, at(6), 300);
  assert.ok(worked(day) > 0);
  assert.ok(day.helpers.every((h) => !h.asleep));
  assert.equal(ev2.filter((e) => e.type === 'helpersWake').length, 1, 'one good morning');
});

test('asleep, helpers don\'t chase foxes, get paid or go on strike', () => {
  let s = farmWithHelpers();
  s = { ...s, helpers: [0, 1, 2, 3, 4].map((i) => ({ ...G.makeHelper(0, 0), wage: 2 })), strikes: { ...G.newStrikes(true), wait: 2, payIn: 2 } };
  s = { ...s, foxes: [{ id: 'f1', x: 1, y: 1, dir: 1, eaten: 0, isLeaving: false }] };
  const gold = s.gold;
  const [night, ev] = run(s, at(22), 50);
  assert.equal(night.gold, gold, 'no wages, no bounties');
  assert.ok(!ev.some((e) => e.type === 'strike' || e.type === 'payday' || (e.type === 'blast' && e.by === 'helper')));
  assert.ok(!night.helpers.some((h) => h.striking));
  const [, day] = run(night, at(9), 10);
  assert.ok(day.some((e) => e.type === 'strike'), 'the strike timer picks up again in the day');
});

test('a sleeping helper draws cleanly', () => {
  const ctx = fakeCtx();
  for (let t = 0; t < 5; t += 0.3) drawHelper(ctx, 100, 100, 1.2, t, { sleep: true, dir: t > 2 ? -1 : 1, phase: 3 });
  assert.deepEqual(ctx.__bad, []);
});

test('the grown-ups\' farms are a big Coffee Cup island and a Donut', () => {
  const kids = ['Zoe', ['Fr', 'ancis'].join(''), 'My farm', 'Jacky', 'Momo'];
  for (const n of kids) assert.equal(layoutFor(n), 'candy', n);
  // (Spelled in pieces so the names don't show up in a search of the code.)
  for (const n of [['Ma', 'ma'], ['pa', 'pa'], [' M', 'OM '], ['Da', 'd!'], ['ja', 'ck'], ['No', 'ri']].map((p) => p.join(''))) assert.equal(layoutFor(n), 'coffee', n);
  const coffee = LAYOUTS.coffee;
  assert.deepEqual(coffee.map((i) => i.shape.id), ['square', 'coffee', 'donut']);
  assert.deepEqual(coffee[0].tiles, LAYOUTS.candy[0].tiles, 'same 3×3 start');
  assert.ok(coffee[1].tiles.length > 1000, 'a big cup');
  // The donut has a hole in the middle: its centre tile isn't land.
  const d = coffee[2];
  const has = new Set(d.tiles.map(([x, y]) => G.key(x, y)));
  assert.equal(has.has(G.key(...d.center)), false);
});

test('a coffee farm grows, saves and loads on its own islands; a farm that switches keeps its size, gold and helpers', () => {
  try {
    G.useLayout('coffee');
    assert.equal(ISLANDS[1].shape.name, 'Coffee Cup');
    let s = { ...G.newGame(), gold: 1e12 };
    for (let i = 0; i < 25; i++) s = { ...G.buyLand(s), gold: 1e12 };
    assert.ok([...s.farm.land].every((k) => G.ISLAND_OF.has(k)));
    assert.equal(G.ISLAND_OF.get([...s.farm.land].at(-1)), 1, 'growing the cup');
    const back = deserialize(serialize(s, at(9)));
    assert.equal(back.farm.land.size, s.farm.land.size);
    assert.deepEqual(back.events, []);
    // An older farm from the candy islands, opened as a coffee farm.
    G.useLayout('candy');
    let old = { ...G.newGame(), gold: 1e12 };
    for (let i = 0; i < 25; i++) old = { ...G.buyLand(old), gold: 1e12 };
    old = { ...old, gold: 12345, plowLevel: 7, helpers: [G.makeHelper(5, 5)], collection: { SPRINKLE_TREE: 3 } };
    const text = serialize(old, at(9));
    G.useLayout('coffee');
    const moved = deserialize(text);
    assert.equal(moved.farm.land.size, old.farm.land.size, 'same size');
    assert.ok([...moved.farm.land].every((k) => G.ISLAND_OF.has(k)), 'all on the coffee islands');
    assert.deepEqual([moved.gold, moved.plowLevel, moved.helpers.length, moved.collection.SPRINKLE_TREE], [12345, 7, 1, 3]);
    assert.ok(G.walkable(moved, moved.helpers[0].x, moved.helpers[0].y));
    assert.equal(moved.events[0].type, 'moved');
    assert.equal(moved.events[0].island, 'Coffee Cup');
  } finally {
    G.useLayout('candy');
  }
});

test('coffee farms grow coffee beans, tea and biscotti: same crops underneath, every one draws cleanly', async () => {
  const C = await import('../js/art/crops.js');
  const candyName = C.CROP_BY_ID.SPRINKLE_TREE.name;
  try {
    C.setCropSkin('coffee');
    const names = new Set();
    for (const crop of C.CROPS) {
      const c = C.CROP_BY_ID[crop.id];
      assert.ok(c.coffee, crop.id);
      assert.deepEqual([c.id, c.value, c.tier, c.unlockPlow], [crop.id, crop.value, crop.tier, crop.unlockPlow]);
      assert.match(c.name, /Bean|Cherry|Tea|Biscotti|Matcha|Rooibos|Chai|Oolong/, c.name);
      names.add(c.name);
      const ctx = fakeCtx();
      for (const p of [0, 0.05, 0.2, 0.4, 0.6, 0.8, 0.95, 1]) C.drawCrop(ctx, c, 50, 80, 1.2, p, p * 3, { readyAge: 0.3 });
      assert.deepEqual(ctx.__bad, [], c.name);
    }
    assert.equal(names.size, C.CROPS.length, 'every crop has its own name');
  } finally {
    C.setCropSkin('candy');
  }
  assert.equal(C.CROP_BY_ID.SPRINKLE_TREE.name, candyName, 'back to candy');
});
