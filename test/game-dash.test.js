import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS } from '../js/dinolab/round.js';

const T0 = new Date(2026, 0, 5, 9).getTime();

function cropFarm() {
  const s = G.newGame();
  const tiles = {};
  Object.values(s.tiles).forEach((t) => {
    tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 };
  });
  return { ...s, tiles, events: [] };
}

test('Dino Dash has as many levels as the farm thinks it has', () => {
  assert.equal(G.DASH_LEVELS, LEVELS.length);
});

test('a Dino Egg comes with an offer to race; other disasters don\'t', () => {
  const s = G.startDisaster(cropFarm(), 'dino', T0, () => 0.5);
  assert.ok(s.events.some((e) => e.type === 'dash'));
  assert.ok(s.dash.offer);
  const u = G.startDisaster(cropFarm(), 'robot', T0, () => 0.5);
  assert.ok(!u.events.some((e) => e.type === 'dash'));
  assert.equal(u.dash.offer, null);
});

test('yes: the dino leaves the farm for the race; no bonus yet', () => {
  const s = G.startDisaster(cropFarm(), 'dino', T0, () => 0.5);
  const a = G.acceptDash(s, T0 + 1);
  assert.equal(a.disaster, null);
  assert.equal(a.dash.offer, null);
  assert.ok(a.dash.playing);
  assert.equal(a.gold, s.gold);
  assert.equal(a.pets || 0, s.pets || 0);
});

test('not now: it hatches on the farm as usual; the offer goes when the dino leaves', () => {
  const s = G.declineDash(G.startDisaster(cropFarm(), 'dino', T0, () => 0.5));
  assert.equal(s.dash.offer, null);
  assert.equal(s.disaster.kind, 'dino');
  let t = G.startDisaster(cropFarm(), 'dino', T0, () => 0.5);
  for (let i = 0; i < 40000 && t.disaster; i++) t = G.tick(t, T0 + i * 100, () => 0.5);
  assert.equal(t.disaster, null);
  assert.equal(t.dash.offer, null);
});

test('a win pays by stars, adds a pet dino, and opens the next level; a nap costs nothing', () => {
  const s = G.acceptDash(G.startDisaster(cropFarm(), 'dino', T0, () => 0.5), T0);
  const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
  const w = G.finishDash(s, { won: true, why: 'flag', stars: 2, level: 0 });
  assert.equal(w.gold - s.gold, per * G.DASH_PER_STAR * 2);
  assert.equal(w.pets, (s.pets || 0) + 1);
  assert.equal(w.disasters.beaten.dino, (s.disasters.beaten.dino || 0) + 1);
  assert.equal(G.dashLevel(w), 1);
  assert.deepEqual(((e) => [e.won, e.stars])(w.events.find((e) => e.type === 'dashReward')), [true, 2]);
  for (const why of ['tired', 'left']) {
    const l = G.finishDash(s, { won: false, why, stars: 0, level: 0 });
    assert.equal(l.gold, s.gold);
    assert.equal(l.pets || 0, s.pets || 0);
    assert.equal(G.dashLevel(l), 0);
  }
  assert.equal(G.finishDash(s, null).gold, s.gold);
});

test('the level tops out at the last one, and is saved', () => {
  let s = cropFarm();
  for (let i = 0; i < G.DASH_LEVELS + 2; i++) s = G.finishDash(s, { won: true, stars: 3, level: G.dashLevel(s) });
  assert.equal(G.dashLevel(s), G.DASH_LEVELS - 1);
  const back = deserialize(serialize(s, T0));
  assert.equal(G.dashLevel(back), G.DASH_LEVELS - 1);
  assert.equal(back.dash.played, G.DASH_LEVELS + 2);
  assert.equal(back.dash.offer, null);
  assert.equal(back.pets, G.DASH_LEVELS + 2);
  assert.equal(G.dashLevel(deserialize(serialize(cropFarm(), T0))), 0);
});
