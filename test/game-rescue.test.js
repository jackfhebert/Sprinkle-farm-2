import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS } from '../js/robotlab/round.js';

const T0 = new Date(2026, 0, 5, 9).getTime();

function cropFarm() {
  const s = G.newGame();
  const tiles = {};
  Object.values(s.tiles).forEach((t) => {
    tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 };
  });
  return { ...s, tiles, events: [] };
}
const robotHelpers = (s) => s.helpers.filter((h) => h.robot).length;

test('Robot Rescue has as many puzzles as the farm thinks it has', () => {
  assert.equal(G.RESCUE_LEVELS, LEVELS.length);
});

test('the Gingerbread Robot comes with an offer to program it; other disasters don\'t', () => {
  const s = G.startDisaster(cropFarm(), 'robot', T0, () => 0.5);
  assert.ok(s.events.some((e) => e.type === 'rescue'));
  assert.ok(s.rescue.offer);
  const u = G.startDisaster(cropFarm(), 'bees', T0, () => 0.5);
  assert.ok(!u.events.some((e) => e.type === 'rescue'));
  assert.equal(u.rescue.offer, null);
});

test('yes: the robot stops stomping and leaves; no bonus yet', () => {
  const s = G.startDisaster(cropFarm(), 'robot', T0, () => 0.5);
  const a = G.acceptRescue(s, T0 + 1);
  assert.equal(a.disaster, null);
  assert.equal(a.rescue.offer, null);
  assert.ok(a.rescue.playing);
  assert.equal(a.gold, s.gold);
  assert.equal(G.acceptRescue(a, T0 + 2), a, 'no offer, nothing to accept');
});

test('not now: the robot stomps on as usual; the offer goes when it leaves', () => {
  const s = G.declineRescue(G.startDisaster(cropFarm(), 'robot', T0, () => 0.5));
  assert.equal(s.rescue.offer, null);
  assert.equal(s.disaster.kind, 'robot');
  let t = G.startDisaster(cropFarm(), 'robot', T0, () => 0.5);
  for (let i = 0; i < 20000 && t.disaster; i++) t = G.tick(t, T0 + i * 100, () => 0.5);
  assert.equal(t.disaster, null);
  assert.equal(t.rescue.offer, null);
});

test('a win pays by stars, brings the robot back to help, and opens the next puzzle; giving up costs nothing', () => {
  const s = G.acceptRescue(G.startDisaster(cropFarm(), 'robot', T0, () => 0.5), T0);
  const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
  const w = G.finishRescue(s, { won: true, why: 'home', stars: 3, level: 0 }, T0);
  assert.equal(w.gold - s.gold, per * G.RESCUE_PER_STAR * 3);
  assert.equal(w.disasters.beaten.robot, (s.disasters.beaten.robot || 0) + 1);
  assert.equal(G.rescueLevel(w), 1);
  assert.equal(robotHelpers(w), robotHelpers(s) + 1);
  assert.equal(w.helpers.at(-1).until, T0 + G.ROBOT_DAY_MS);
  assert.deepEqual(((e) => [e.won, e.stars])(w.events.find((e) => e.type === 'rescueReward')), [true, 3]);
  const l = G.finishRescue(s, { won: false, why: 'left', stars: 0, level: 0 }, T0);
  assert.equal(l.gold, s.gold);
  assert.equal(G.rescueLevel(l), 0);
  assert.equal(robotHelpers(l), robotHelpers(s));
  assert.equal(G.finishRescue(s, null, T0).gold, s.gold);
});

test('the puzzle tops out at the last one, and is saved', () => {
  let s = cropFarm();
  for (let i = 0; i < 12; i++) s = G.finishRescue(s, { won: true, stars: 3, level: G.rescueLevel(s) }, T0);
  assert.equal(G.rescueLevel(s), G.RESCUE_LEVELS - 1);
  const back = deserialize(serialize(s, T0));
  assert.equal(G.rescueLevel(back), G.RESCUE_LEVELS - 1);
  assert.equal(back.rescue.played, 12);
  assert.equal(back.rescue.offer, null);
  assert.equal(G.rescueLevel(deserialize(serialize(cropFarm(), T0))), 0);
});
