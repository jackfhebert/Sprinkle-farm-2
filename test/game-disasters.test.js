import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';

const T0 = new Date(2026, 0, 5, 9).getTime(); // 9 am local: the helpers are awake

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A starting farm with a crop on every tile (half of them ripe). */
function cropFarm() {
  const s = G.newGame();
  const tiles = {};
  Object.values(s.tiles).forEach((t, i) => {
    tiles[G.key(t.x, t.y)] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: i % 2 ? T0 - G.GROW_MS : T0 };
  });
  return { ...s, tiles, events: [] };
}
const crops = (s) => Object.values(s.tiles).filter(G.hasCrop).length;
function run(s, ticks, rng = () => 0.5) {
  const events = [];
  for (let i = 0; i < ticks && (i === 0 || s.disaster); i++) {
    s = G.tick(s, T0 + i * 100, rng);
    const [ev, n] = G.takeEvents(s);
    events.push(...ev);
    s = n;
  }
  return [s, events];
}
const types = (events) => events.map((e) => e.type);

test('disasters are off by default, and the menu sets one off at a time', () => {
  const s = cropFarm();
  assert.equal(s.disasters.random, false);
  assert.equal(s.disaster, null);
  const [, ev] = run(s, 20 * 600);
  assert.ok(!types(ev).includes('disaster'), 'nothing happens on its own');
  const u = G.startDisaster(s, 'ufo', T0);
  assert.equal(u.disaster.kind, 'ufo');
  assert.equal(G.startDisaster(u, 'quake', T0), u, 'one at a time');
  assert.equal(G.startDisaster(s, 'dragon', T0), s);
});

test('the UFO beams up crops, then flies home if nobody stops it', () => {
  const s0 = cropFarm();
  const before = crops(s0);
  const [s, ev] = run(G.startDisaster(s0, 'ufo', T0), 2000);
  assert.equal(s.disaster, null);
  const taken = ev.filter((e) => e.type === 'beamed').length;
  assert.ok(taken > 0 && taken <= G.UFO_TAKE, `took ${taken}`);
  assert.equal(crops(s), before - taken);
  const over = ev.find((e) => e.type === 'disasterOver');
  assert.deepEqual([over.kind, over.beaten, over.lost], ['ufo', false, taken]);
  assert.equal(s.disasters.beaten.ufo, 0);
  assert.equal(s.gold, s0.gold, 'gold is never lost');
  assert.equal(Object.keys(s.tiles).length, Object.keys(s0.tiles).length, 'land is never lost');
});

test('bonking the UFO enough gives the crops back ripe and golden, plus a bonus', () => {
  let [s] = run(G.startDisaster(cropFarm(), 'ufo', T0), 150);
  const taken = s.disaster.taken.length;
  assert.ok(taken > 0);
  for (let i = 0; i < G.UFO_HITS - 1; i++) s = G.bonkUfo(s, T0);
  assert.ok(s.disaster, 'still flying with one bonk to go');
  s = G.bonkUfo(s, T0 + 15000);
  assert.equal(s.disaster, null);
  const [ev] = G.takeEvents(s);
  const over = ev.find((e) => e.type === 'disasterOver');
  assert.equal(over.beaten, true);
  assert.equal(over.back, taken);
  assert.equal(over.gold, G.chestValue(s));
  const golden = Object.values(s.tiles).filter((t) => t.golden && G.isReady(t, T0 + 15000));
  assert.equal(golden.length, taken);
  assert.equal(s.disasters.beaten.ufo, 1);
});

test('a Sugarquake cracks tiles; mending them all (helpers help) beats it and opens the chest', () => {
  const s0 = cropFarm();
  let s = G.startDisaster(s0, 'quake', T0, mulberry32(3));
  const cracks = Object.values(s.tiles).filter((t) => t.crack > 0);
  assert.equal(cracks.length, G.QUAKE_CRACKS);
  assert.equal(cracks.filter((t) => t.chest).length, 1);
  assert.equal(crops(s), crops(s0) - G.QUAKE_CRACKS, 'crops on cracked tiles tumble off');
  const [ev0] = G.takeEvents(s);
  assert.ok(types(ev0).includes('quake'));
  // Helpers go for cracks before anything else.
  s = { ...s, helpers: [G.makeHelper(0, 0)] };
  const job = G.findJob(s, s.helpers[0], T0, new Set());
  assert.ok(s.tiles[job.target].crack > 0, 'a helper heads for a crack first');
  // The player mends them all by tapping.
  let gold = s.gold;
  for (const c of cracks) {
    for (let i = 0; i < G.CRACK_WORK; i++) s = G.clickTile(s, c.x, c.y, T0);
    assert.equal(s.tiles[G.key(c.x, c.y)].crack, undefined);
  }
  assert.equal(s.gold - gold, G.chestValue(s), 'the chest pays out once');
  gold = s.gold;
  const [s2, ev] = run({ ...s, helpers: [] }, 1);
  const over = ev.find((e) => e.type === 'disasterOver');
  assert.deepEqual([over.kind, over.beaten], ['quake', true]);
  assert.equal(s2.disasters.beaten.quake, 1);
});

test('unmended quake cracks close up by themselves in time, and cracks are not saved', () => {
  const s = G.startDisaster(cropFarm(), 'quake', T0, mulberry32(4));
  const back = deserialize(serialize(s, T0));
  assert.equal(Object.values(back.tiles).filter((t) => t.crack).length, 0);
  assert.equal(back.disaster, null);
  const [s2, ev] = run(s, G.QUAKE_HEAL + 5);
  assert.equal(s2.disaster, null);
  assert.equal(Object.values(s2.tiles).filter((t) => t.crack).length, 0);
  assert.equal(ev.find((e) => e.type === 'disasterOver').beaten, false);
});

test('the Gummy Monster squishes crops along one row and wanders off', () => {
  const s0 = cropFarm();
  const s = G.startDisaster(s0, 'monster', T0);
  const [s2, ev] = run(s, 3000);
  assert.equal(s2.disaster, null);
  const squished = ev.filter((e) => e.type === 'squish');
  assert.ok(squished.length > 0 && squished.length <= G.MONSTER_SQUISH);
  assert.ok(squished.every((e) => e.y === s.disaster.y), 'one row only');
  assert.equal(crops(s2), crops(s0) - squished.length);
  assert.equal(ev.find((e) => e.type === 'disasterOver').beaten, false);
});

test('feeding the Gummy Monster puts it to sleep as a statue that stays (and is saved)', () => {
  let s = G.startDisaster(cropFarm(), 'monster', T0);
  [s] = run(s, 60);
  for (let i = 0; i < G.MONSTER_FEED; i++) s = G.feedMonster(s);
  assert.equal(s.disaster, null);
  assert.equal(G.statueCount(s), 1);
  assert.equal(s.disasters.beaten.monster, 1);
  const st = Object.values(s.tiles).find((t) => t.statue);
  // Statues can't be worked, overgrown or cracked; tapping one goes boing.
  const tapped = G.clickTile(s, st.x, st.y, T0);
  assert.equal(tapped.tiles, s.tiles);
  assert.equal(tapped.events.at(-1).type, 'boing');
  const q = G.startDisaster(s, 'quake', T0, mulberry32(1));
  assert.ok(q.tiles[G.key(st.x, st.y)].statue && !q.tiles[G.key(st.x, st.y)].crack);
  const back = deserialize(serialize(s, T0));
  assert.equal(back.tiles[G.key(st.x, st.y)].statue, true);
  assert.equal(back.disasters.beaten.monster, 1);
});

test('no more than MAX_STATUES statues', () => {
  let s = cropFarm();
  for (let n = 0; n < G.MAX_STATUES + 2; n++) {
    s = G.startDisaster(s, 'monster', T0);
    for (let i = 0; i < G.MONSTER_FEED; i++) s = G.feedMonster(s);
  }
  assert.equal(G.statueCount(s), G.MAX_STATUES);
  assert.equal(s.disasters.beaten.monster, G.MAX_STATUES + 2);
});

test('random disasters: switched on, one comes along after the wait; the switch is saved', () => {
  let s = G.toggleRandomDisasters(cropFarm());
  assert.equal(s.disasters.random, true);
  s = { ...s, disasters: { ...s.disasters, wait: 3 } };
  const seen = [];
  for (let i = 0; i < 4; i++) { s = G.tick(s, T0, mulberry32(i)); const [ev, n] = G.takeEvents(s); seen.push(...types(ev)); s = n; }
  assert.ok(seen.includes('disaster'));
  assert.ok(s.disasters.wait >= G.DISASTER_EVERY_TICKS[0]);
  const back = deserialize(serialize(s, T0));
  assert.equal(back.disasters.random, true);
  assert.equal(back.disasters.wait, s.disasters.wait);
  // Older saves have no disasters: off.
  const old = JSON.parse(serialize(G.newGame(), T0));
  delete old.disasters;
  assert.equal(deserialize(JSON.stringify(old)).disasters.random, false);
});

test('fuzz: disasters never lose land, helpers or gold, and always end', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const rng = mulberry32(seed);
    let s = { ...cropFarm(), helpers: [G.makeHelper(0, 0), G.makeHelper(1, 0)] };
    const kind = G.DISASTERS[seed % 3];
    s = G.startDisaster(s, kind, T0, rng);
    let gold = s.gold;
    for (let i = 0; i < 3000 && s.disaster; i++) {
      if (rng() < 0.05) s = kind === 'ufo' ? G.bonkUfo(s, T0) : kind === 'monster' ? G.feedMonster(s) : s;
      s = G.tick(s, T0 + i * 100, rng);
      [, s] = G.takeEvents(s);
      assert.ok(s.gold >= gold, 'gold never drops');
      gold = s.gold;
    }
    assert.equal(s.disaster, null, `${kind} ended (seed ${seed})`);
    assert.equal(s.helpers.length, 2);
    assert.equal(Object.keys(s.tiles).length, s.farm.land.size);
  }
});
