import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS as BOUNCE } from '../js/bouncelab/round.js';
import { LEVELS as BLOCKS } from '../js/blockslab/round.js';
import { LEVELS as CROSS } from '../js/crosslab/round.js';
import { LEVELS as SODA } from '../js/sodalab/round.js';
import { LEVELS as MAZE } from '../js/mazelab/round.js';
import { LEVELS as PIPES } from '../js/pipelab/round.js';
import { LEVELS as DRAGON } from '../js/dragonlab/round.js';
import { LEVELS as TOWER } from '../js/towerlab/round.js';
import { LEVELS as CLOUD } from '../js/cloudlab/round.js';
import { LEVELS as PINBALL } from '../js/pinlab/round.js';
import { LEVELS as BALLOON } from '../js/balloonlab/round.js';
import { LEVELS as LANDER } from '../js/landerlab/round.js';
import { LEVELS as JAR } from '../js/jarlab/round.js';
import { LEVELS as LEMON } from '../js/lemonlab/round.js';
import { LEVELS as SHOVE } from '../js/shovelab/round.js';
import { LEVELS as SURF } from '../js/surflab/round.js';
import { LEVELS as FOG } from '../js/foglab/round.js';
import { LEVELS as HIVE } from '../js/hivelab/round.js';
import { LEVELS as RALLY } from '../js/rallylab/round.js';
import { LEVELS as DONUT } from '../js/donutlab/round.js';
import { LEVELS as GLIDE } from '../js/glidelab/round.js';
import { LEVELS as SNACK } from '../js/snacklab/round.js';
import { LEVELS as TOAST } from '../js/toastlab/round.js';
import { LEVELS as LULL } from '../js/lulllab/round.js';
import { LEVELS as MATCH } from '../js/matchlab/round.js';
import { LEVELS as SONG } from '../js/songlab/round.js';
import { LEVELS as WHACK } from '../js/whacklab/round.js';

const T0 = new Date(2026, 0, 5, 9).getTime();

function cropFarm() {
  const s = G.newGame();
  const tiles = {};
  Object.values(s.tiles).forEach((t) => {
    tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 };
  });
  return { ...s, tiles, events: [] };
}

const GAMES = [
  { name: 'Jawbreaker Bounce', key: 'bounce', kind: 'hail', N: G.BOUNCE_LEVELS, levels: BOUNCE, PER: G.BOUNCE_PER_STAR, accept: G.acceptBounce, decline: G.declineBounce, finish: G.finishBounce, level: G.bounceLevel },
  { name: 'Sugar Blocks', key: 'blocks', kind: 'quake', N: G.BLOCKS_LEVELS, levels: BLOCKS, PER: G.BLOCKS_PER_STAR, accept: G.acceptBlocks, decline: G.declineBlocks, finish: G.finishBlocks, level: G.blocksLevel },
  { name: 'Snail Crossing', key: 'cross', kind: 'snail', N: G.CROSS_LEVELS, levels: CROSS, PER: G.CROSS_PER_STAR, accept: G.acceptCross, decline: G.declineCross, finish: G.finishCross, level: G.crossLevel },
  { name: 'Fizz Pop', key: 'soda', kind: 'volcano', N: G.SODA_LEVELS, levels: SODA, PER: G.SODA_PER_STAR, accept: G.acceptSoda, decline: G.declineSoda, finish: G.finishSoda, level: G.sodaLevel },
  { name: 'Mouse Maze', key: 'maze', kind: 'mice', N: G.MAZE_LEVELS, levels: MAZE, PER: G.MAZE_PER_STAR, accept: G.acceptMaze, decline: G.declineMaze, finish: G.finishMaze, level: G.mazeLevel },
  { name: 'Cocoa Pipes', key: 'pipes', kind: 'blizzard', N: G.PIPES_LEVELS, levels: PIPES, PER: G.PIPES_PER_STAR, accept: G.acceptPipes, decline: G.declinePipes, finish: G.finishPipes, level: G.pipesLevel },
  { name: 'Achoo Flight', key: 'dragon', kind: 'sneezer', N: G.DRAGON_LEVELS, levels: DRAGON, PER: G.DRAGON_PER_STAR, accept: G.acceptDragon, decline: G.declineDragon, finish: G.finishDragon, level: G.dragonLevel },
  { name: 'Gumball Tower', key: 'tower', kind: 'gumball', N: G.TOWER_LEVELS, levels: TOWER, PER: G.TOWER_PER_STAR, accept: G.acceptTower, decline: G.declineTower, finish: G.finishTower, level: G.towerLevel },
  { name: 'Cloud Hop', key: 'cloud', kind: 'whale', N: G.CLOUD_LEVELS, levels: CLOUD, PER: G.CLOUD_PER_STAR, accept: G.acceptCloud, decline: G.declineCloud, finish: G.finishCloud, level: G.cloudLevel },
  { name: 'Popcorn Pinball', key: 'pinball', kind: 'popcorn', N: G.PINBALL_LEVELS, levels: PINBALL, PER: G.PINBALL_PER_STAR, accept: G.acceptPinball, decline: G.declinePinball, finish: G.finishPinball, level: G.pinballLevel },
  { name: 'Balloon Pop', key: 'balloon', kind: 'balloons', N: G.BALLOON_LEVELS, levels: BALLOON, PER: G.BALLOON_PER_STAR, accept: G.acceptBalloon, decline: G.declineBalloon, finish: G.finishBalloon, level: G.balloonLevel },
  { name: 'Star Lander', key: 'lander', kind: 'stars', N: G.LANDER_LEVELS, levels: LANDER, PER: G.LANDER_PER_STAR, accept: G.acceptLander, decline: G.declineLander, finish: G.finishLander, level: G.landerLevel },
  { name: 'Donut Defense', key: 'donut', kind: 'donuts', N: G.DONUT_LEVELS, levels: DONUT, PER: G.DONUT_PER_STAR, accept: G.acceptDonut, decline: G.declineDonut, finish: G.finishDonut, level: G.donutLevel },
  { name: 'Cupcake Rally', key: 'rally', kind: 'cupcakes', N: G.RALLY_LEVELS, levels: RALLY, PER: G.RALLY_PER_STAR, accept: G.acceptRally, decline: G.declineRally, finish: G.finishRally, level: G.rallyLevel },
  { name: 'Monster Lemonade', key: 'lemon', kind: 'lemonade', N: G.LEMON_LEVELS, levels: LEMON, PER: G.LEMON_PER_STAR, accept: G.acceptLemon, decline: G.declineLemon, finish: G.finishLemon, level: G.lemonLevel },
  { name: 'Syrup Shove', key: 'shove', kind: 'syrup', N: G.SHOVE_LEVELS, levels: SHOVE, PER: G.SHOVE_PER_STAR, accept: G.acceptShove, decline: G.declineShove, finish: G.finishShove, level: G.shoveLevel },
  { name: 'Cream Surf', key: 'surf', kind: 'cream', N: G.SURF_LEVELS, levels: SURF, PER: G.SURF_PER_STAR, accept: G.acceptSurf, decline: G.declineSurf, finish: G.finishSurf, level: G.surfLevel },
  { name: 'Lighthouse Steer', key: 'fog', kind: 'fog', N: G.FOG_LEVELS, levels: FOG, PER: G.FOG_PER_STAR, accept: G.acceptFog, decline: G.declineFog, finish: G.finishFog, level: G.fogLevel },
  { name: 'Hive Herd', key: 'hive', kind: 'bees', N: G.HIVE_LEVELS, levels: HIVE, PER: G.HIVE_PER_STAR, accept: G.acceptHive, decline: G.declineHive, finish: G.finishHive, level: G.hiveLevel },
  { name: 'Jelly Jar', key: 'jar', kind: 'jelly', N: G.JAR_LEVELS, levels: JAR, PER: G.JAR_PER_STAR, accept: G.acceptJar, decline: G.declineJar, finish: G.finishJar, level: G.jarLevel },
  { name: 'Gust Glider', key: 'glide', kind: 'tornado', N: G.GLIDE_LEVELS, levels: GLIDE, PER: G.GLIDE_PER_STAR, accept: G.acceptGlide, decline: G.declineGlide, finish: G.finishGlide, level: G.glideLevel },
  { name: 'Snack Toss', key: 'snack', kind: 'monster', N: G.SNACK_LEVELS, levels: SNACK, PER: G.SNACK_PER_STAR, accept: G.acceptSnack, decline: G.declineSnack, finish: G.finishSnack, level: G.snackLevel },
  { name: 'Toasty Space', key: 'toast', event: 'toastOffer', kind: 'meteor', N: G.TOAST_LEVELS, levels: TOAST, PER: G.TOAST_PER_STAR, accept: G.acceptToast, decline: G.declineToast, finish: G.finishToast, level: G.toastLevel },
  { name: 'Lullaby Hop', key: 'lull', kind: 'bunny', N: G.LULL_LEVELS, levels: LULL, PER: G.LULL_PER_STAR, accept: G.acceptLull, decline: G.declineLull, finish: G.finishLull, level: G.lullLevel },
  { name: 'Storm Song', key: 'song', kind: 'storm', N: G.SONG_LEVELS, levels: SONG, PER: G.SONG_PER_STAR, accept: G.acceptSong, decline: G.declineSong, finish: G.finishSong, level: G.songLevel },
  { name: 'Piñata Bop', key: 'whack', kind: 'pinata', N: G.WHACK_LEVELS, levels: WHACK, PER: G.WHACK_PER_STAR, accept: G.acceptWhack, decline: G.declineWhack, finish: G.finishWhack, level: G.whackLevel },
];

for (const g of GAMES) {
  test(`${g.name} has as many levels as the farm thinks it has`, () => {
    assert.equal(g.N, g.levels.length);
  });

  test(`${g.name}: its disaster comes with the offer; others don't`, () => {
    const s = G.startDisaster(cropFarm(), g.kind, T0, () => 0.5);
    assert.ok(s.events.some((e) => e.type === (g.event ?? g.key)));
    assert.ok(s[g.key].offer);
    const u = G.startDisaster(cropFarm(), 'dino', T0, () => 0.5);
    assert.ok(!u.events.some((e) => e.type === (g.event ?? g.key)));
    assert.equal(u[g.key].offer, null);
  });

  test(`${g.name}: not now leaves the disaster; the offer goes when it does`, () => {
    const s = g.decline(G.startDisaster(cropFarm(), g.kind, T0, () => 0.5));
    assert.equal(s[g.key].offer, null);
    assert.equal(s.disaster.kind, g.kind);
    let t = G.startDisaster(cropFarm(), g.kind, T0, () => 0.5);
    for (let i = 0; i < 40000 && t.disaster; i++) t = G.tick(t, T0 + i * 100, () => 0.5);
    assert.equal(t.disaster, null);
    assert.equal(t[g.key].offer, null);
  });

  test(`${g.name}: a win pays by stars, counts as beating the disaster, opens the next level; a loss costs nothing; saved`, () => {
    const s = g.accept(G.startDisaster(cropFarm(), g.kind, T0, () => 0.5), T0);
    assert.equal(s.disaster, null);
    assert.ok(s[g.key].playing);
    const per = G.harvestValue(G.activeCrop(s), s.plowLevel);
    const w = g.finish(s, { won: true, stars: 2, level: 0 });
    assert.equal(w.gold - s.gold, per * g.PER * 2);
    assert.equal(w.disasters.beaten[g.kind], (s.disasters.beaten[g.kind] || 0) + 1);
    assert.equal(g.level(w), 1);
    assert.ok(w.events.some((e) => e.type === `${g.key}Reward` && e.won && e.stars === 2));
    const l = g.finish(s, { won: false, stars: 0, level: 0 });
    assert.equal(l.gold, s.gold);
    assert.equal(g.level(l), 0);
    let t = cropFarm();
    const n = g.N + 1;
    for (let i = 0; i < n; i++) t = g.finish(t, { won: true, stars: 3, level: g.level(t) });
    assert.equal(g.level(t), g.N - 1);
    const back = deserialize(serialize(t, T0));
    assert.equal(g.level(back), g.N - 1);
    assert.equal(back[g.key].played, n);
    assert.equal(g.level(deserialize(serialize(cropFarm(), T0))), 0);
  });
}

test('yes to the hail sweeps its crumbs away', () => {
  let s = G.startDisaster(cropFarm(), 'hail', T0, () => 0.5);
  for (let i = 0; i < 3000 && s.disaster && !Object.values(s.tiles).some((t) => t.mess === 'crumbs'); i++) s = G.tick(s, T0 + i * 100, () => 0.5);
  assert.ok(Object.values(s.tiles).some((t) => t.mess === 'crumbs'));
  const a = G.acceptBounce(s, T0);
  assert.equal(Object.values(a.tiles).filter((t) => t.mess === 'crumbs').length, 0);
});

test('yes to the quake closes its cracks', () => {
  const s = G.startDisaster(cropFarm(), 'quake', T0, () => 0.5);
  assert.ok(Object.values(s.tiles).some((t) => t.crack));
  const a = G.acceptBlocks(s, T0);
  assert.equal(Object.values(a.tiles).filter((t) => t.crack).length, 0);
});

test('yes to the sneezy dragon gives back the crops it sneezed away', () => {
  let s = G.startDisaster(cropFarm(), 'sneezer', T0, () => 0.5);
  let n = 0;
  for (; n < 20000 && s.disaster && s.disaster.held.length < 2; n++) s = G.tick(s, T0 + n * 100, () => 0.5);
  const held = s.disaster.held.length;
  assert.ok(held >= 2);
  const crops = (t) => Object.values(t.tiles).filter((x) => x.cropType).length;
  const a = G.acceptDragon(s, T0 + n * 100);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), crops(s) + held);
});
test('yes to the giant gumball gives back the crops it squashed', () => {
  let s = G.startDisaster(cropFarm(), 'gumball', T0, () => 0.5);
  let n = 0;
  for (; n < 20000 && s.disaster && s.disaster.held.length < 2; n++) s = G.tick(s, T0 + n * 100, () => 0.5);
  const held = s.disaster.held.length;
  assert.ok(held >= 2);
  const crops = (t) => Object.values(t.tiles).filter((x) => x.cropType).length;
  const a = G.acceptTower(s, T0 + n * 100);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), crops(s) + held);
});
test('yes to the runaway piñata gives back the crops it bumped', () => {
  let s = G.startDisaster(cropFarm(), 'pinata', T0, () => 0.5);
  let n = 0;
  for (; n < 20000 && s.disaster && s.disaster.held.length < 2; n++) s = G.tick(s, T0 + n * 100, () => 0.5);
  const held = s.disaster.held.length;
  assert.ok(held >= 2);
  const crops = (t) => Object.values(t.tiles).filter((x) => x.cropType).length;
  const a = G.acceptWhack(s, T0 + n * 100);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), crops(s) + held);
});
test('yes to the storm sends it off: no more zaps', () => {
  const s = G.startDisaster(cropFarm(), 'storm', T0, () => 0.5);
  const a = G.acceptSong(s, T0 + 100);
  assert.equal(a.disaster, null);
  assert.equal(a.song.playing.island, s.song.offer.island);
});
test('the storm can be matched instead (Lolly Match): same offer, its own levels, saved', () => {
  assert.equal(G.MATCH_LEVELS, MATCH.length);
  const s = G.startDisaster(cropFarm(), 'storm', T0, () => 0.5);
  const a = G.acceptMatch(s, T0 + 100);
  assert.equal(a.disaster, null);
  assert.equal(a.song.offer, null);
  assert.equal(a.match.playing.island, s.song.offer.island);
  const none = cropFarm();
  assert.equal(G.acceptMatch(none, T0), none, 'no storm, no game');
  const per = G.harvestValue(G.activeCrop(a), a.plowLevel);
  const w = G.finishMatch(a, { won: true, stars: 3, moves: 9, level: 0 });
  assert.equal(w.gold - a.gold, per * G.MATCH_PER_STAR * 3);
  assert.equal(w.disasters.beaten.storm, (a.disasters.beaten.storm || 0) + 1);
  assert.equal(G.matchLevel(w), 1);
  assert.equal(G.songLevel(w), G.songLevel(a), 'Storm Song keeps its own level');
  assert.ok(w.events.some((e) => e.type === 'matchReward' && e.won && e.stars === 3));
  const left = G.finishMatch(a, { won: false, stars: 0, level: 0 });
  assert.equal(left.gold, a.gold);
  assert.equal(G.matchLevel(left), 0);
  let t = cropFarm();
  for (let i = 0; i < G.MATCH_LEVELS + 1; i++) t = G.finishMatch(t, { won: true, stars: 2, level: G.matchLevel(t) });
  const back = deserialize(serialize(t, T0));
  assert.equal(G.matchLevel(back), G.MATCH_LEVELS - 1);
  assert.equal(back.match.played, G.MATCH_LEVELS + 1);
});
test('yes to the giant jelly bunny gives back the crops it took', () => {
  let s = G.startDisaster(cropFarm(), 'bunny', T0, () => 0.5);
  let n = 0;
  for (; n < 20000 && s.disaster && s.disaster.held.length < 2; n++) s = G.tick(s, T0 + n * 100, () => 0.5);
  const held = s.disaster.held.length;
  assert.ok(held >= 2);
  const crops = (t) => Object.values(t.tiles).filter((x) => x.cropType).length;
  const a = G.acceptLull(s, T0 + n * 100);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), crops(s) + held);
});
test('yes to the marshmallow meteors stops them falling', () => {
  const s = G.startDisaster(cropFarm(), 'meteor', T0, () => 0.5);
  const a = G.acceptToast(s, T0 + 100);
  assert.equal(a.disaster, null);
  assert.equal(a.toast.playing.island, s.toast.offer.island);
});
test('yes to the gummy monster sends it off: no more stomping', () => {
  const s = G.startDisaster(cropFarm(), 'monster', T0, () => 0.5);
  const a = G.acceptSnack(s, T0 + 100);
  assert.equal(a.disaster, null);
  assert.equal(a.snack.playing.island, s.snack.offer.island);
});
test('yes to the cotton candy tornado gives back the crops it took', () => {
  let s = G.startDisaster(cropFarm(), 'tornado', T0, () => 0.5);
  let n = 0;
  for (; n < 20000 && s.disaster && s.disaster.held.length < 2; n++) s = G.tick(s, T0 + n * 100, () => 0.5);
  const held = s.disaster.held.length;
  assert.ok(held >= 2);
  const crops = (t) => Object.values(t.tiles).filter((x) => x.cropType).length;
  const a = G.acceptGlide(s, T0 + n * 100);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), crops(s) + held);
});
test('yes to the sky whale gives back the crops it slurped', () => {
  let s = G.startDisaster(cropFarm(), 'whale', T0, () => 0.5);
  let n = 0;
  for (; n < 20000 && s.disaster && s.disaster.held.length < 2; n++) s = G.tick(s, T0 + n * 100, () => 0.5);
  const held = s.disaster.held.length;
  assert.ok(held >= 2);
  const crops = (t) => Object.values(t.tiles).filter((x) => x.cropType).length;
  const a = G.acceptCloud(s, T0 + n * 100);
  assert.equal(a.disaster, null);
  assert.equal(crops(a), crops(s) + held);
});
