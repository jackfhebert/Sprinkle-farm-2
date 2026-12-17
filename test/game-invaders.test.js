import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS } from '../js/invaderslab/round.js';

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
/** The UFO on the farm, run until it has beamed up a crop or two. */
function ufoBusy() {
  let s = G.startDisaster(cropFarm(), 'ufo', T0, () => 0.5);
  for (let i = 0; i < 3000 && s.disaster && s.disaster.taken.length < 2; i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  return s;
}

test('Gumdrop Invaders has as many levels as the farm thinks it has', () => {
  assert.equal(G.INVADERS_LEVELS, LEVELS.length);
});

test('the Gumdrop UFO comes with an offer to pop the fleet; other disasters don\'t', () => {
  const s = G.startDisaster(cropFarm(), 'ufo', T0, () => 0.5);
  assert.ok(s.events.some((e) => e.type === 'invaders'));
  assert.ok(s.invaders.offer);
  const p = G.startDisaster(cropFarm(), 'pirates', T0, () => 0.5);
  assert.ok(!p.events.some((e) => e.type === 'invaders'));
  assert.equal(p.invaders.offer, null);
});

test('yes: the UFO leaves the farm and drops the crops it took; no bonus yet', () => {
  const s = ufoBusy();
  assert.equal(s.disaster?.kind, 'ufo');
  assert.ok(s.disaster.taken.length > 0, 'it took some');
  const before = crops(s);
  const a = G.acceptInvaders(s, T0 + 1);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), before + s.disaster.taken.length, 'the crops came back');
  assert.equal(a.invaders.offer, null);
  assert.ok(a.invaders.playing);
  assert.equal(a.gold, s.gold);
});

test('not now: the UFO stays and it plays out as usual', () => {
  const s = G.startDisaster(cropFarm(), 'ufo', T0, () => 0.5);
  const d = G.declineInvaders(s);
  assert.equal(d.invaders.offer, null);
  assert.equal(d.disaster.kind, 'ufo');
  // And bonking it still works.
  let b = d;
  for (let i = 0; i < 50 && b.disaster; i++) b = G.bonkUfo(b, T0);
  assert.equal(b.disaster, null);
});

test('the offer goes if the UFO leaves before anyone answers', () => {
  let s = G.startDisaster(cropFarm(), 'ufo', T0, () => 0.5);
  for (let i = 0; i < 20000 && s.disaster; i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  assert.equal(s.disaster, null);
  assert.equal(s.invaders.offer, null);
});

test('a win pays by stars, counts as beating the UFO, and opens the next level', () => {
  const s = G.acceptInvaders(G.startDisaster(cropFarm(), 'ufo', T0, () => 0.5), T0);
  const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
  const w = G.finishInvaders(s, { won: true, why: 'cleared', stars: 3, score: 900, level: 0 });
  assert.equal(w.gold - s.gold, per * G.INVADERS_PER_STAR * 3);
  assert.equal(w.disasters.beaten.ufo, (s.disasters.beaten.ufo || 0) + 1);
  assert.equal(G.invadersLevel(w), 1);
  assert.equal(w.invaders.played, 1);
  const ev = w.events.find((e) => e.type === 'invadersReward');
  assert.deepEqual([ev.won, ev.stars, ev.why], [true, 3, 'cleared']);
});

test('a loss (or leaving early) costs nothing and keeps the level', () => {
  const s = G.acceptInvaders(G.startDisaster(cropFarm(), 'ufo', T0, () => 0.5), T0);
  for (const why of ['landed', 'hearts', 'left']) {
    const l = G.finishInvaders(s, { won: false, why, stars: 0, level: 0 });
    assert.equal(l.gold, s.gold);
    assert.equal(G.invadersLevel(l), 0);
    assert.equal(l.events.find((e) => e.type === 'invadersReward').won, false);
  }
  assert.equal(G.finishInvaders(s, null).gold, s.gold);
});

test('the level tops out at the last one, and is saved', () => {
  let s = cropFarm();
  for (let i = 0; i < G.INVADERS_LEVELS + 2; i++) s = G.finishInvaders(s, { won: true, stars: 2, level: G.invadersLevel(s) });
  assert.equal(G.invadersLevel(s), G.INVADERS_LEVELS - 1);
  const back = deserialize(serialize(s, T0));
  assert.equal(G.invadersLevel(back), G.INVADERS_LEVELS - 1);
  assert.equal(back.invaders.played, G.INVADERS_LEVELS + 2);
  assert.equal(back.invaders.offer, null);
  assert.equal(G.invadersLevel(deserialize(serialize(cropFarm(), T0))), 0);
});
