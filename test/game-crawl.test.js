import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS } from '../js/crawllab/round.js';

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
/** The caterpillars on the farm, run until some are carrying crops. */
function catsBusy() {
  let s = G.startDisaster(cropFarm(), 'caterpillars', T0, () => 0.5);
  for (let i = 0; i < 5000 && s.disaster && !s.disaster.bugs.some((g) => g.carry); i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  return s;
}

test('Caterpillar Crawl has as many levels as the farm thinks it has', () => {
  assert.equal(G.CRAWL_LEVELS, LEVELS.length);
});

test('Hungry Caterpillars come with an offer to crawl; other disasters don\'t', () => {
  const s = G.startDisaster(cropFarm(), 'caterpillars', T0, () => 0.5);
  assert.ok(s.events.some((e) => e.type === 'crawl'));
  assert.ok(s.crawl.offer);
  const u = G.startDisaster(cropFarm(), 'bees', T0, () => 0.5);
  assert.ok(!u.events.some((e) => e.type === 'crawl'));
  assert.equal(u.crawl.offer, null);
});

test('yes: the caterpillars leave the farm and drop the crops they carry; no bonus yet', () => {
  const s = catsBusy();
  assert.equal(s.disaster?.kind, 'caterpillars');
  const carrying = s.disaster.bugs.filter((g) => g.carry).length;
  assert.ok(carrying > 0);
  const a = G.acceptCrawl(s, T0 + 1);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), crops(s) + carrying, 'the crops came back');
  assert.equal(a.crawl.offer, null);
  assert.ok(a.crawl.playing);
  assert.equal(a.gold, s.gold);
});

test('not now: the caterpillars stay and it plays out as usual; the offer goes when they leave', () => {
  let s = G.declineCrawl(G.startDisaster(cropFarm(), 'caterpillars', T0, () => 0.5));
  assert.equal(s.crawl.offer, null);
  assert.equal(s.disaster.kind, 'caterpillars');
  let t = G.startDisaster(cropFarm(), 'caterpillars', T0, () => 0.5);
  for (let i = 0; i < 20000 && t.disaster; i++) t = G.tick(t, T0 + i * 100, () => 0.5);
  assert.equal(t.disaster, null);
  assert.equal(t.crawl.offer, null);
  void s;
});

test('a win pays by stars, counts as beating the caterpillars, and opens the next level; a loss costs nothing', () => {
  const s = G.acceptCrawl(G.startDisaster(cropFarm(), 'caterpillars', T0, () => 0.5), T0);
  const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
  const w = G.finishCrawl(s, { won: true, stars: 2, level: 0 });
  assert.equal(w.gold - s.gold, per * G.CRAWL_PER_STAR * 2);
  assert.equal(w.disasters.beaten.caterpillars, (s.disasters.beaten.caterpillars || 0) + 1);
  assert.equal(G.crawlLevel(w), 1);
  assert.deepEqual(((e) => [e.won, e.stars])(w.events.find((e) => e.type === 'crawlReward')), [true, 2]);
  for (const why of ['lives', 'left']) {
    const l = G.finishCrawl(s, { won: false, why, stars: 0, level: 0 });
    assert.equal(l.gold, s.gold);
    assert.equal(G.crawlLevel(l), 0);
  }
  assert.equal(G.finishCrawl(s, null).gold, s.gold);
});

test('the level tops out at the last one, and is saved', () => {
  let s = cropFarm();
  for (let i = 0; i < G.CRAWL_LEVELS + 1; i++) s = G.finishCrawl(s, { won: true, stars: 3, level: G.crawlLevel(s) });
  assert.equal(G.crawlLevel(s), G.CRAWL_LEVELS - 1);
  const back = deserialize(serialize(s, T0));
  assert.equal(G.crawlLevel(back), G.CRAWL_LEVELS - 1);
  assert.equal(back.crawl.played, G.CRAWL_LEVELS + 1);
  assert.equal(back.crawl.offer, null);
  assert.equal(G.crawlLevel(deserialize(serialize(cropFarm(), T0))), 0);
});
