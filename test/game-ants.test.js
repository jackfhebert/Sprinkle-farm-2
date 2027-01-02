import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { CASTLE_AT, LEVELS, NESTS, PAGES, STORY_PAGES } from '../js/antlab/round.js';

const T0 = new Date(2026, 0, 5, 9).getTime();

function cropFarm() {
  const s = G.newGame();
  const tiles = {};
  Object.values(s.tiles).forEach((t, i) => {
    tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: i % 2 ? T0 - G.GROW_MS : T0 };
  });
  return { ...s, tiles, events: [] };
}
const crops = (s) => Object.values(s.tiles).filter((t) => t.type === G.TILE.PLANTED).length;
/** The ants on the farm, run until some are carrying crops. */
function antsBusy() {
  let s = G.startDisaster(cropFarm(), 'ants', T0, () => 0.5);
  for (let i = 0; i < 5000 && s.disaster && !s.disaster.bugs.some((g) => g.carry); i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  return s;
}

test('Sugar Ants has as many levels as the farm thinks it has', () => {
  assert.equal(G.ANTS_LEVELS, STORY_PAGES); assert.equal(CASTLE_AT, LEVELS.length + NESTS.length); assert.equal(PAGES, CASTLE_AT + 28); /* (and the Dragon Castles) */ assert.deepEqual(G.ANTS_NESTS, NESTS.filter((p) => p < STORY_PAGES)); // (Into the Anthill and the ones under it)
});

test('the Sugar Ants come with an offer to build towers; other disasters don\'t', () => {
  const s = G.startDisaster(cropFarm(), 'ants', T0, () => 0.5);
  assert.ok(s.events.some((e) => e.type === 'ants'));
  assert.ok(s.ants.offer);
  const u = G.startDisaster(cropFarm(), 'bees', T0, () => 0.5);
  assert.ok(!u.events.some((e) => e.type === 'ants'));
  assert.equal(u.ants.offer, null);
});

test('yes: the ants leave the farm and drop the crops they carry; no bonus yet', () => {
  const s = antsBusy();
  assert.equal(s.disaster?.kind, 'ants');
  const carrying = s.disaster.bugs.filter((g) => g.carry).length;
  assert.ok(carrying > 0);
  const a = G.acceptAnts(s, T0 + 1);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), crops(s) + carrying, 'the crops came back');
  assert.equal(a.ants.offer, null);
  assert.ok(a.ants.playing);
  assert.equal(a.gold, s.gold);
});

test('not now: the ants stay and it plays out as usual; the offer goes when they leave', () => {
  let s = G.declineAnts(G.startDisaster(cropFarm(), 'ants', T0, () => 0.5));
  assert.equal(s.ants.offer, null);
  assert.equal(s.disaster.kind, 'ants');
  let t = G.startDisaster(cropFarm(), 'ants', T0, () => 0.5);
  for (let i = 0; i < 20000 && t.disaster; i++) t = G.tick(t, T0 + i * 100, () => 0.5);
  assert.equal(t.disaster, null);
  assert.equal(t.ants.offer, null);
  void s;
});

test('a win pays by stars, counts as beating the ants, and opens the next level; a loss costs nothing', () => {
  const s = G.acceptAnts(G.startDisaster(cropFarm(), 'ants', T0, () => 0.5), T0);
  const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
  const w = G.finishAnts(s, { won: true, why: 'done', stars: 2, kept: 8, level: 0 });
  assert.equal(w.gold - s.gold, per * G.ANTS_PER_STAR * 2);
  assert.equal(w.disasters.beaten.ants, (s.disasters.beaten.ants || 0) + 1);
  assert.equal(G.antsLevel(w), 1);
  assert.deepEqual(((e) => [e.won, e.stars])(w.events.find((e) => e.type === 'antsReward')), [true, 2]);
  for (const why of ['stolen', 'left']) {
    const l = G.finishAnts(s, { won: false, why, stars: 0, level: 0 });
    assert.equal(l.gold, s.gold);
    assert.equal(G.antsLevel(l), 0);
  }
  assert.equal(G.finishAnts(s, null).gold, s.gold);
});

test('the level tops out at the last one, and is saved', () => {
  let s = cropFarm();
  const n = G.ANTS_LEVELS + 3;
  for (let i = 0; i < n; i++) s = G.finishAnts(s, { won: true, stars: 3, level: G.antsLevel(s) });
  assert.equal(G.antsLevel(s), G.ANTS_LEVELS - 1);
  const back = deserialize(serialize(s, T0));
  assert.equal(G.antsLevel(back), G.ANTS_LEVELS - 1);
  assert.equal(back.ants.played, n);
  assert.equal(back.ants.offer, null);
  assert.equal(G.antsLevel(deserialize(serialize(cropFarm(), T0))), 0);
});
