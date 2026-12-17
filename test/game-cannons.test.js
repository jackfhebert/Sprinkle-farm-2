import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS } from '../js/cannonlab/round.js';

const T0 = new Date(2026, 0, 5, 9).getTime();

function cropFarm() {
  const s = G.newGame();
  const tiles = {};
  Object.values(s.tiles).forEach((t, i) => {
    tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: i % 2 ? T0 - G.GROW_MS : T0 };
  });
  return { ...s, tiles, events: [] };
}
/** Pirates on the farm, run long enough for a few gumballs to land. */
function piratesAfloat(ticks = 200) {
  let s = G.startDisaster(cropFarm(), 'pirates', T0, () => 0.5);
  for (let i = 0; i < ticks && s.disaster; i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  return s;
}
const messes = (s) => Object.values(s.tiles).filter((t) => t.mess).length;

test('Candy Cannons has as many levels as the farm thinks it has', () => {
  assert.equal(G.CANNONS_LEVELS, LEVELS.length);
});

test('the Candy Pirates come with an offer to fire the cannons; other disasters don\'t', () => {
  const s = G.startDisaster(cropFarm(), 'pirates', T0, () => 0.5);
  assert.ok(s.events.some((e) => e.type === 'cannons'));
  assert.ok(s.cannons.offer);
  const u = G.startDisaster(cropFarm(), 'ufo', T0, () => 0.5);
  assert.ok(!u.events.some((e) => e.type === 'cannons'));
  assert.equal(u.cannons.offer, null);
});

test('yes: the pirates leave the farm and their gumballs are tidied; no bonus yet', () => {
  const s = piratesAfloat();
  assert.equal(s.disaster?.kind, 'pirates');
  assert.ok(messes(s) > 0, 'some gumballs landed');
  const gold = s.gold;
  const a = G.acceptCannons(s, T0 + 1);
  assert.equal(a.disaster, null);
  assert.equal(messes(a), 0);
  assert.equal(a.cannons.offer, null);
  assert.ok(a.cannons.playing);
  assert.equal(a.gold, gold);
});

test('not now: the pirates stay and it plays out as usual', () => {
  const s = G.startDisaster(cropFarm(), 'pirates', T0, () => 0.5);
  const d = G.declineCannons(s);
  assert.equal(d.cannons.offer, null);
  assert.equal(d.disaster.kind, 'pirates');
});

test('the offer goes if the pirates leave before anyone answers', () => {
  let s = G.startDisaster(cropFarm(), 'pirates', T0, () => 0.5);
  for (let i = 0; i < 5000 && s.disaster; i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  assert.equal(s.disaster, null);
  assert.equal(s.cannons.offer, null);
});

test('a win pays by stars, counts as beating the pirates, and opens the next level', () => {
  const s = G.acceptCannons(G.startDisaster(cropFarm(), 'pirates', T0, () => 0.5), T0);
  const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
  const w = G.finishCannons(s, { won: true, why: 'sunk', stars: 3, level: 0 }, T0);
  assert.equal(w.gold - s.gold, per * G.CANNONS_PER_STAR * 3);
  assert.equal(w.disasters.beaten.pirates, (s.disasters.beaten.pirates || 0) + 1);
  assert.equal(G.cannonsLevel(w), 1);
  assert.equal(w.cannons.played, 1);
  const ev = w.events.find((e) => e.type === 'cannonsReward');
  assert.deepEqual([ev.won, ev.stars, ev.why], [true, 3, 'sunk']);
  // One star pays a third as much.
  const one = G.finishCannons(s, { won: true, why: 'tide', stars: 1, level: 0 }, T0);
  assert.equal(one.gold - s.gold, per * G.CANNONS_PER_STAR);
});

test('a loss (or leaving early) costs nothing and keeps the level', () => {
  const s = G.acceptCannons(G.startDisaster(cropFarm(), 'pirates', T0, () => 0.5), T0);
  for (const why of ['landed', 'cheer', 'left']) {
    const l = G.finishCannons(s, { won: false, why, stars: 0, level: 0 }, T0);
    assert.equal(l.gold, s.gold);
    assert.equal(G.cannonsLevel(l), 0);
    assert.equal(l.disasters.beaten.pirates || 0, s.disasters.beaten.pirates || 0);
    assert.equal(l.events.find((e) => e.type === 'cannonsReward').won, false);
  }
  // Nonsense from the frame is treated as a loss.
  assert.equal(G.finishCannons(s, null, T0).gold, s.gold);
});

test('the level tops out at the boss, and is saved', () => {
  let s = cropFarm();
  for (let i = 0; i < G.CANNONS_LEVELS + 2; i++) s = G.finishCannons(s, { won: true, stars: 2, level: G.cannonsLevel(s) }, T0);
  assert.equal(G.cannonsLevel(s), G.CANNONS_LEVELS - 1);
  const back = deserialize(serialize(s, T0));
  assert.equal(G.cannonsLevel(back), G.CANNONS_LEVELS - 1);
  assert.equal(back.cannons.played, G.CANNONS_LEVELS + 2);
  assert.equal(back.cannons.offer, null);
  // A fresh farm saves nothing for it, and loads at level 0.
  assert.equal(G.cannonsLevel(deserialize(serialize(cropFarm(), T0))), 0);
});
