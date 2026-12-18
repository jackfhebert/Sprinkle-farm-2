import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS } from '../js/gumlab/round.js';

const T0 = new Date(2026, 0, 5, 9).getTime();

function cropFarm() {
  const s = G.newGame();
  const tiles = {};
  Object.values(s.tiles).forEach((t) => {
    tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 };
  });
  return { ...s, tiles, events: [] };
}
const gumOn = (s) => Object.values(s.tiles).filter((t) => t.mess === 'blob').length;

test('Gum Roll has as many levels as the farm thinks it has', () => {
  assert.equal(G.GUM_LEVELS, LEVELS.length);
});

test('a Bubblegum Blob comes with an offer to roll it up; other disasters don\'t', () => {
  const s = G.startDisaster(cropFarm(), 'blob', T0, () => 0.5);
  assert.ok(s.events.some((e) => e.type === 'gum'));
  assert.ok(s.gum.offer);
  const u = G.startDisaster(cropFarm(), 'dino', T0, () => 0.5);
  assert.ok(!u.events.some((e) => e.type === 'gum'));
  assert.equal(u.gum.offer, null);
});

test('yes: the blob rolls off the farm with all its gum; no bonus yet', () => {
  let s = G.startDisaster(cropFarm(), 'blob', T0, () => 0.5);
  for (let i = 0; i < 400 && s.disaster; i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  assert.ok(gumOn(s) >= 1, 'it has spread a bit');
  const a = G.acceptGum(s, T0 + 1);
  assert.equal(a.disaster, null);
  assert.equal(gumOn(a), 0);
  assert.equal(a.gum.offer, null);
  assert.ok(a.gum.playing);
  assert.equal(a.gold, s.gold);
});

test('not now: the blob stays as usual; the offer goes when the blob does', () => {
  const s = G.declineGum(G.startDisaster(cropFarm(), 'blob', T0, () => 0.5));
  assert.equal(s.gum.offer, null);
  assert.equal(s.disaster.kind, 'blob');
  let t = G.startDisaster(cropFarm(), 'blob', T0, () => 0.5);
  for (let i = 0; i < 40000 && t.disaster; i++) t = G.tick(t, T0 + i * 100, () => 0.5);
  assert.equal(t.disaster, null);
  assert.equal(t.gum.offer, null);
});

test('a win pays by stars, counts as beating the blob, and opens the next level; leaving costs nothing', () => {
  const s = G.acceptGum(G.startDisaster(cropFarm(), 'blob', T0, () => 0.5), T0);
  const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
  const w = G.finishGum(s, { won: true, why: 'goal', stars: 2, level: 0 });
  assert.equal(w.gold - s.gold, per * G.GUM_PER_STAR * 2);
  assert.equal(w.disasters.beaten.blob, (s.disasters.beaten.blob || 0) + 1);
  assert.equal(G.gumLevel(w), 1);
  assert.deepEqual(((e) => [e.won, e.stars])(w.events.find((e) => e.type === 'gumReward')), [true, 2]);
  const l = G.finishGum(s, { won: false, why: 'left', stars: 0, level: 0 });
  assert.equal(l.gold, s.gold);
  assert.equal(G.gumLevel(l), 0);
  assert.equal(G.finishGum(s, null).gold, s.gold);
});

test('the level tops out at the last one, and is saved', () => {
  let s = cropFarm();
  for (let i = 0; i < G.GUM_LEVELS - 1; i++) s = G.finishGum(s, { won: true, stars: 3, level: G.gumLevel(s) });
  assert.equal(G.gumLevel(s), G.GUM_LEVELS - 1);
  const back = deserialize(serialize(s, T0));
  assert.equal(G.gumLevel(back), G.GUM_LEVELS - 1);
  assert.equal(back.gum.played, G.GUM_LEVELS - 1);
  assert.equal(back.gum.offer, null);
  assert.equal(G.gumLevel(deserialize(serialize(cropFarm(), T0))), 0);
});
