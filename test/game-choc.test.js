import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS } from '../js/choclab/round.js';

const T0 = new Date(2026, 0, 5, 9).getTime();

function cropFarm() {
  const s = G.newGame();
  const tiles = {};
  Object.values(s.tiles).forEach((t) => {
    tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 };
  });
  return { ...s, tiles, events: [] };
}
const chocOn = (s) => Object.values(s.tiles).filter((t) => t.mess === 'flood').length;

test('Choc Drop has as many levels as the farm thinks it has', () => {
  assert.equal(G.CHOC_LEVELS, LEVELS.length);
});

test('a Chocolate Flood comes with an offer to catch it; other disasters don\'t', () => {
  const s = G.startDisaster(cropFarm(), 'flood', T0, () => 0.5);
  assert.ok(s.events.some((e) => e.type === 'choc'));
  assert.ok(s.choc.offer);
  const u = G.startDisaster(cropFarm(), 'dino', T0, () => 0.5);
  assert.ok(!u.events.some((e) => e.type === 'choc'));
  assert.equal(u.choc.offer, null);
});

test('yes: the flood drains off the farm with all its chocolate; no bonus yet', () => {
  let s = G.startDisaster(cropFarm(), 'flood', T0, () => 0.5);
  for (let i = 0; i < 400 && s.disaster; i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  assert.ok(chocOn(s) >= 1, 'it has risen a bit');
  const a = G.acceptChoc(s, T0 + 1);
  assert.equal(a.disaster, null);
  assert.equal(chocOn(a), 0);
  assert.equal(a.choc.offer, null);
  assert.ok(a.choc.playing);
  assert.equal(a.gold, s.gold);
});

test('not now: the flood stays as usual; the offer goes when the flood does', () => {
  const s = G.declineChoc(G.startDisaster(cropFarm(), 'flood', T0, () => 0.5));
  assert.equal(s.choc.offer, null);
  assert.equal(s.disaster.kind, 'flood');
  let t = G.startDisaster(cropFarm(), 'flood', T0, () => 0.5);
  for (let i = 0; i < 40000 && t.disaster; i++) t = G.tick(t, T0 + i * 100, () => 0.5);
  assert.equal(t.disaster, null);
  assert.equal(t.choc.offer, null);
});

test('a win pays by stars, counts as beating the flood, and opens the next level; leaving costs nothing', () => {
  const s = G.acceptChoc(G.startDisaster(cropFarm(), 'flood', T0, () => 0.5), T0);
  const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
  const w = G.finishChoc(s, { won: true, stars: 2, level: 0 });
  assert.equal(w.gold - s.gold, per * G.CHOC_PER_STAR * 2);
  assert.equal(w.disasters.beaten.flood, (s.disasters.beaten.flood || 0) + 1);
  assert.equal(G.chocLevel(w), 1);
  assert.deepEqual(((e) => [e.won, e.stars])(w.events.find((e) => e.type === 'chocReward')), [true, 2]);
  const l = G.finishChoc(s, { won: false, stars: 0, level: 0 });
  assert.equal(l.gold, s.gold);
  assert.equal(G.chocLevel(l), 0);
  assert.equal(G.finishChoc(s, null).gold, s.gold);
});

test('the level tops out at the last one, and is saved', () => {
  let s = cropFarm();
  const n = G.CHOC_LEVELS + 2;
  for (let i = 0; i < n; i++) s = G.finishChoc(s, { won: true, stars: 3, level: G.chocLevel(s) });
  assert.equal(G.chocLevel(s), G.CHOC_LEVELS - 1);
  const back = deserialize(serialize(s, T0));
  assert.equal(G.chocLevel(back), G.CHOC_LEVELS - 1);
  assert.equal(back.choc.played, n);
  assert.equal(back.choc.offer, null);
  assert.equal(G.chocLevel(deserialize(serialize(cropFarm(), T0))), 0);
});
