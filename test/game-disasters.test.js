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
  for (let seed = 1; seed <= 65; seed++) {
    const rng = mulberry32(seed);
    let s = { ...cropFarm(), helpers: [G.makeHelper(0, 0), G.makeHelper(1, 0)] };
    const kind = G.DISASTERS[seed % G.DISASTERS.length];
    s = G.startDisaster(s, kind, T0, rng);
    let gold = s.gold;
    for (let i = 0; i < 3000 && s.disaster; i++) {
      if (rng() < 0.05) s = kind === 'ufo' ? G.bonkUfo(s, T0) : kind === 'monster' ? G.feedMonster(s) : s;
      if (rng() < 0.05) { const t = G.disasterTargets(s); if (t.length) s = G.tapDisaster(s, t[0].id, T0 + i * 100, rng); }
      if (rng() < 0.05) { const t = Object.values(s.tiles)[Math.floor(rng() * Object.keys(s.tiles).length)]; s = G.tapDisasterTile(s, t.x, t.y) ?? s; }
      s = G.tick(s, T0 + i * 100, rng);
      [, s] = G.takeEvents(s);
      assert.ok(s.gold >= gold, 'gold never drops');
      gold = s.gold;
    }
    assert.equal(s.disaster, null, `${kind} ended (seed ${seed})`);
    assert.ok(s.helpers.length >= 2);
    assert.equal(Object.keys(s.tiles).length, s.farm.land.size);
  }
});


// ---- The second wave ------------------------------------------------------------------

const NEW = ['tornado', 'flood', 'meteor', 'snail', 'volcano', 'blob', 'robot', 'blizzard', 'storm', 'dino'];

/** Tick a disaster along, calling act(s, i) first each tick. */
function play(s, act, ticks = 2000, rng = () => 0.5) {
  const events = [];
  for (let i = 0; i < ticks && s.disaster; i++) {
    s = act(s, i) ?? s;
    s = G.tick(s, T0 + i * 100, rng);
    const [ev, n] = G.takeEvents(s);
    events.push(...ev);
    s = n;
  }
  return [s, events];
}
const over = (ev) => ev.find((e) => e.type === 'disasterOver');
const tapAll = (s, i) => { for (const t of G.disasterTargets(s)) s = G.tapDisaster(s, t.id, T0 + i * 100); return s; };
const cleanAll = (s, i) => {
  for (const t of Object.values(s.tiles)) if (t.mess) s = G.clickTile(s, t.x, t.y, T0 + i * 100);
  return s;
};

test('all the disasters have names and beaten counts, and the new ones are saved', () => {
  assert.equal(G.DISASTERS.length, 34);
  assert.equal(new Set(G.DISASTERS).size, 34);
  for (const k of NEW) {
    assert.ok(G.DISASTER_NAMES[k], k);
    assert.equal(G.newGame().disasters.beaten[k], 0);
  }
  const s = { ...G.newGame(), disasters: { ...G.newDisasters(), beaten: { ...G.newDisasters().beaten, dino: 2 } }, pets: 1 };
  const back = deserialize(serialize(s, T0));
  assert.equal(back.disasters.beaten.dino, 2);
  assert.equal(back.pets, 1);
  // A big herd saves too (there's no limit); a broken count loads as none.
  assert.equal(deserialize(serialize({ ...s, pets: 300 }, T0)).pets, 300);
  const data = JSON.parse(serialize({ ...s, pets: 25 }, T0));
  data.pets = -4;
  assert.equal(deserialize(JSON.stringify(data)).pets, 0);
});

test('every new disaster ends by itself within a minute, with nothing lost but crops', () => {
  for (const kind of NEW) {
    for (let seed = 1; seed <= 5; seed++) {
      const s0 = { ...cropFarm(), helpers: [] };
      const [s, ev] = play(G.startDisaster(s0, kind, T0, mulberry32(seed)), () => null, 700, mulberry32(seed));
      assert.equal(s.disaster, null, `${kind} ended`);
      assert.equal(over(ev).kind, kind);
      assert.ok(ev.filter((e) => e.type === 'disasterOver').length === 1);
      assert.ok(s.gold >= s0.gold);
      // Only a little goo or soda to tidy up afterwards; floods, snow and gum go away.
      assert.ok(!Object.values(s.tiles).some((t) => t.mess && t.mess !== 'goo' && t.mess !== 'sticky'), `${kind} tidies up`);
    }
  }
});

test('the tornado sucks up crops, and tapping it enough brings them back as candy', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  const [lost, ev] = play(G.startDisaster(s0, 'tornado', T0), () => null);
  assert.ok(ev.some((e) => e.type === 'suck'));
  assert.equal(over(ev).beaten, false);
  assert.ok(crops(lost) < crops(s0));
  let s = G.startDisaster(s0, 'tornado', T0);
  [s] = play(s, () => null, 60);
  const held = s.disaster.held.length;
  for (let i = 0; i < G.TORNADO_HITS; i++) s = G.tapDisaster(s, 'tornado', T0);
  const [ev2] = G.takeEvents(s);
  assert.equal(s.disaster, null);
  assert.equal(over(ev2).beaten, true);
  assert.equal(over(ev2).back, held);
  assert.ok(s.gold > s0.gold);
});

test('the chocolate flood rises; slurping it all up dips the soaked crops golden', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  const [s, ev] = play(G.startDisaster(s0, 'flood', T0), (q, i) => (i > G.FLOOD_RISE * G.FLOOD_ROWS ? cleanAll(q, i) : q));
  assert.ok(ev.some((e) => e.type === 'floodRise'));
  assert.equal(over(ev).beaten, true);
  assert.ok(over(ev).dipped > 0);
  assert.equal(crops(s), crops(s0), 'no crops lost to chocolate');
  assert.ok(Object.values(s.tiles).some((t) => t.golden));
});

test('marshmallow meteors: toast them all for gold; ones that land leave goo', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  const [won, ev] = play(G.startDisaster(s0, 'meteor', T0), tapAll);
  assert.equal(ev.filter((e) => e.type === 'toast').length, G.METEOR_COUNT);
  assert.equal(over(ev).beaten, true);
  assert.equal(crops(won), crops(s0));
  assert.ok(won.gold > s0.gold);
  const [, ev2] = play(G.startDisaster(s0, 'meteor', T0), (q, i) => (i % 400 === 399 ? cleanAll(q, i) : q), 290);
  assert.ok(ev2.some((e) => e.type === 'splat'));
});

test('the snail goes for lettuce, and four lettuces fill it up', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  let s = G.startDisaster(s0, 'snail', T0);
  const t = Object.values(s.tiles)[0];
  s = G.tapDisasterTile(s, t.x, t.y);
  assert.equal(s.disaster.lettuce.length, 1);
  assert.equal(G.tapDisasterTile(s, t.x, t.y), null, 'one lettuce per tile');
  assert.equal(G.tapDisasterTile(G.newGame(), t.x, t.y), null, 'only during the snail');
  const lay = (q) => {
    if (q.disaster?.lettuce?.length) return q;
    const tiles = Object.values(q.tiles);
    const x = tiles[q.disaster.fed % tiles.length];
    return G.tapDisasterTile(q, x.x, x.y) ?? q;
  };
  const [done, ev] = play(s, lay);
  assert.equal(over(ev).beaten, true);
  assert.equal(ev.filter((e) => e.type === 'nibble' && e.lettuce).length, G.SNAIL_FULL);
  assert.equal(crops(done), crops(s0) - ev.filter((e) => e.type === 'nibble' && !e.lettuce).length);
});

test('the soda volcano: pop the bubbles in the air; landed ones make sticky tiles', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  const [, ev] = play(G.startDisaster(s0, 'volcano', T0), tapAll);
  assert.equal(over(ev).beaten, true);
  assert.equal(ev.filter((e) => e.type === 'popBubble').length, G.VOLCANO_SHOTS);
  const [, ev2] = play(G.startDisaster(s0, 'volcano', T0), () => null, 60);
  assert.ok(ev2.some((e) => e.type === 'splash'));
});

test('the bubblegum blob spreads; popping every bit beats it', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  let s = G.startDisaster(s0, 'blob', T0, mulberry32(3));
  assert.equal(Object.values(s.tiles).filter((t) => t.mess === 'blob').length, 1);
  [s] = play(s, () => null, 60, mulberry32(3));
  assert.ok(Object.values(s.tiles).filter((t) => t.mess === 'blob').length > 1, 'it spreads');
  const [, ev] = play(s, cleanAll);
  assert.equal(over(ev).beaten, true);
});

test('the gingerbread robot: press the glowing buttons and it helps for a day', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  let s = G.startDisaster(s0, 'robot', T0);
  // A press when nothing glows just goes bzzt.
  while (s.disaster.t % G.ROBOT_BLINK < 6) s = G.tick(s, T0, () => 0.5);
  s = G.tapDisaster(s, 'robot', T0);
  assert.equal(s.disaster.pressed, 0);
  const [won, ev] = play(s, (q, i) => (q.disaster.t % G.ROBOT_BLINK < 6 ? G.tapDisaster(q, 'robot', T0 + i * 100) : q));
  assert.ok(ev.some((e) => e.type === 'beep'));
  assert.equal(over(ev).beaten, true);
  const bot = won.helpers.find((h) => h.robot);
  assert.ok(bot);
  // It doesn't count against hiring, works at night, and goes home after a day.
  assert.equal(G.helperCost(won), G.helperCost(s0));
  const night = new Date(2026, 0, 5, 23).getTime();
  const late = G.tick(won, night, () => 0.5);
  assert.ok(!late.helpers.find((h) => h.robot).asleep);
  const back = deserialize(serialize(won, T0));
  assert.ok(back.helpers.find((h) => h.robot)?.until > T0);
  const gone = G.tick(won, bot.until + 1, () => 0.5);
  assert.ok(!gone.helpers.some((h) => h.robot));
  assert.ok(G.takeEvents(gone)[0].some((e) => e.type === 'robotBye'));
});

test('the sprinkle blizzard: shovel all the snow for snow-candy gold', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  const [s, ev] = play(G.startDisaster(s0, 'blizzard', T0), cleanAll);
  assert.equal(over(ev).beaten, true);
  assert.ok(ev.some((e) => e.type === 'clean' && e.mess === 'snow' && e.gold > 0));
  assert.equal(crops(s), crops(s0));
});

test('the lollipop storm: zaps sometimes make crops golden; rain clouds ripen crops', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  const [, ev] = play(G.startDisaster(s0, 'storm', T0, mulberry32(2)), () => null, 2000, mulberry32(2));
  assert.ok(ev.some((e) => e.type === 'zap'));
  let s = G.startDisaster(s0, 'storm', T0, mulberry32(2));
  const ids = G.disasterTargets(s).map((t) => t.id);
  assert.equal(ids.length, G.STORM_CLOUDS);
  s = G.tapDisaster(s, ids[0], T0);
  assert.equal(G.disasterTargets(s).length, G.STORM_CLOUDS - 1);
  for (const i of ids.slice(1)) s = G.tapDisaster(s, i, T0);
  s = G.tick(s, T0, () => 0.5);
  const [ev2] = G.takeEvents(s);
  assert.equal(over(ev2).beaten, true);
});

test('the dino egg hatches; catch the baby three times and it becomes a pet', () => {
  const s0 = { ...cropFarm(), helpers: [] };
  let s = G.startDisaster(s0, 'dino', T0);
  assert.deepEqual(G.disasterTargets(s), [], 'nothing to catch until it hatches');
  let ev;
  [s, ev] = play(s, () => null, G.DINO_HATCH + 1);
  assert.ok(ev.some((e) => e.type === 'hatch'));
  s = G.tapDisaster(s, 'dino', T0);
  assert.equal(G.takeEvents(s)[0].at(-1).type, 'boop');
  s = G.tapDisaster(G.tapDisaster(s, 'dino', T0), 'dino', T0);
  [ev, s] = G.takeEvents(s);
  assert.equal(over(ev).beaten, true);
  assert.equal(s.pets, 1);
  // No limit: the 26th (and 101st) pet joins the herd too.
  for (const n of [25, 100]) {
    assert.equal(G.tapDisaster({ ...G.startDisaster(s0, 'dino', T0), pets: n, disaster: { ...G.startDisaster(s0, 'dino', T0).disaster, phase: 'run', catches: 2 } }, 'dino', T0).pets, n + 1);
  }
});


// ---- The third wave -----------------------------------------------------------------------

const WAVE3 = G.WAVE3_KINDS;
/** No foxes or burglars wandering in to muddle the counts. */
const calm = (s) => ({ ...s, foxes: [], burglars: [] });
const kindsOf = (engine) => WAVE3.filter((k) => G.WAVE3[k].engine === engine);

test('twenty-one more disasters: five each of giants, drops, spills and swarms, and the pirates, all named and saved', () => {
  assert.equal(WAVE3.length, 21);
  for (const engine of ['giant', 'drop', 'spill', 'swarm']) assert.equal(kindsOf(engine).length, 5, engine);
  assert.deepEqual(kindsOf('pirates'), ['pirates']);
  for (const k of WAVE3) {
    const c = G.WAVE3[k];
    assert.ok(G.DISASTERS.includes(k));
    assert.equal(G.DISASTER_NAMES[k], c.name);
    assert.ok(c.icon && c.say.length === 2 && c.tap, k);
    assert.ok(c.name.length <= 22, `${k}: short name`);
    assert.equal(G.newGame().disasters.beaten[k], 0);
  }
  const s = { ...G.newGame(), disasters: { ...G.newDisasters(), beaten: { ...G.newDisasters().beaten, whale: 3, ants: 1 } } };
  const back = deserialize(serialize(s, T0));
  assert.equal(back.disasters.beaten.whale, 3);
  assert.equal(back.disasters.beaten.ants, 1);
});

test('every third-wave disaster ends by itself within a minute, losing nothing but crops', () => {
  for (const kind of WAVE3) {
    for (let seed = 1; seed <= 4; seed++) {
      const s0 = { ...cropFarm(), helpers: [] };
      const [s, ev] = play(G.startDisaster(s0, kind, T0, mulberry32(seed)), calm, 700, mulberry32(seed));
      assert.equal(s.disaster, null, `${kind} ended`);
      assert.equal(ev.filter((e) => e.type === 'disasterOver').length, 1);
      assert.equal(over(ev).beaten, false, `${kind} isn't beaten by doing nothing`);
      assert.ok(s.gold >= s0.gold);
      assert.equal(Object.keys(s.tiles).length, s0.farm.land.size);
      // Only things that fell leave a mess behind to tidy.
      const mess = ['drop', 'pirates'].includes(G.WAVE3[kind].engine) ? G.WAVE3[kind].mess : null;
      assert.ok(Object.values(s.tiles).every((t) => !t.mess || t.mess === mess), `${kind} tidies up`);
    }
  }
});

test('third-wave disasters can be beaten, and pay a bonus', () => {
  for (const kind of WAVE3) {
    const s0 = { ...cropFarm(), helpers: [] };
    const [s, ev] = play(G.startDisaster(s0, kind, T0, mulberry32(7)), (x, i) => cleanAll(tapAll(calm(x), i), i), 700, mulberry32(7));
    const o = over(ev);
    assert.equal(o.beaten, true, kind);
    assert.ok(s.gold >= s0.gold + G.chestValue(s0), `${kind} paid a bonus`);
    assert.equal(s.disasters.beaten[kind], 1);
    assert.ok(!Object.values(s.tiles).some((t) => t.mess), `${kind}: all tidy`);
  }
});

test('the candy pirates sail off the shore firing gumballs: catch them, or tap the ship to chase them off', () => {
  const c = G.WAVE3.pirates;
  const s0 = { ...cropFarm(), helpers: [] };
  let s = G.startDisaster(s0, 'pirates', T0, mulberry32(3));
  const b = G.ISLAND_BOUNDS[s.disaster.island];
  assert.ok(s.disaster.y > b.maxY, 'out on the sea, off the shore');
  // Left alone: it fires them all, they land (crops squashed, gumballs to tidy) and it sails off.
  const [left, ev] = play(s, calm, 700, mulberry32(3));
  assert.equal(ev.filter((e) => e.type === 'fire3').length, c.count);
  const landed = ev.filter((e) => e.type === 'land3');
  assert.equal(landed.length, c.count);
  assert.ok(Object.values(left.tiles).some((t) => t.mess === 'gumballs'));
  assert.ok(crops(left) < crops(s0) && crops(left) >= crops(s0) - c.count, 'only some crops squashed');
  assert.equal(over(ev).beaten, false);
  // A gumball in the air arcs from the ship to its tile, and can be caught.
  [s] = play(s, calm, 200, mulberry32(3));
  const ball = G.disasterTargets(s).find((x) => x.kind === 'cannonball');
  assert.ok(ball && ball.arc > 0 && ball.p >= 0 && ball.p <= 1);
  const gold = s.gold;
  s = G.tapDisaster(s, ball.id, T0);
  assert.ok(s.gold > gold && s.disaster.caught === 1);
  assert.ok(!G.disasterTargets(s).some((x) => x.id === ball.id));
  // Tap the ship enough and they sail away for good, with a chest of candy.
  for (let i = 0; i < c.hits; i++) s = G.tapDisaster(s, 'ship', T0);
  assert.equal(s.disaster, null);
  const done = s.events.find((e) => e.type === 'disasterOver');
  assert.equal(done.beaten, true);
  assert.equal(done.chased, true);
});

test('a giant takes crops, and tapping it enough gives them back as candy', () => {
  for (const kind of kindsOf('giant')) {
    const s0 = { ...cropFarm(), helpers: [] };
    const [lost, ev] = play(G.startDisaster(s0, kind, T0), calm);
    const took = ev.filter((e) => e.type === 'take3').length;
    assert.ok(took > 0 && took <= G.WAVE3[kind].most, `${kind} took ${took}`);
    assert.equal(over(ev).lost, took);
    assert.equal(crops(lost), crops(s0) - took);
    // Let it take some, then tap it all the way.
    let s = G.startDisaster(s0, kind, T0);
    [s] = play(s, calm, 200);
    const held = s.disaster.held.length;
    for (let i = 0; i < G.WAVE3[kind].hits; i++) s = G.tapDisaster(s, kind, T0);
    assert.equal(s.disaster, null);
    const done = s.events.find((e) => e.type === 'disasterOver');
    assert.deepEqual([done.beaten, done.back], [true, held]);
    assert.ok(s.gold >= s0.gold + G.chestValue(s0) + held * G.harvestValue('SPRINKLE_TREE', s0.plowLevel));
  }
});

test('falling things: catch them for gold; ones that land leave their own mess (and some squash a crop)', () => {
  for (const kind of kindsOf('drop')) {
    const c = G.WAVE3[kind];
    const s0 = { ...cropFarm(), helpers: [] };
    const [s, ev] = play(G.startDisaster(s0, kind, T0, mulberry32(3)), calm, 700, mulberry32(3));
    assert.equal(ev.filter((e) => e.type === 'land3').length, c.count);
    assert.ok(Object.values(s.tiles).some((t) => t.mess === c.mess), `${kind} left ${c.mess}`);
    if (c.squash) assert.ok(crops(s) < crops(s0), `${kind} squashed some`);
    else assert.equal(crops(s), crops(s0));
    // Each catch pays straight away.
    let s2 = G.startDisaster(s0, kind, T0, mulberry32(3));
    [s2] = play(s2, calm, 3, mulberry32(3));
    const [tg] = G.disasterTargets(s2);
    assert.ok(tg.fall > 0 && tg.fall <= 1);
    const after = G.tapDisaster(s2, tg.id, T0);
    assert.ok(after.gold > s2.gold);
    assert.equal(G.disasterTargets(after).length, G.disasterTargets(s2).length - 1);
  }
});

test('spills spread over the tiles until every bit is cleaned up (helpers help)', () => {
  for (const kind of kindsOf('spill')) {
    const c = G.WAVE3[kind];
    const s0 = { ...cropFarm(), helpers: [] };
    const [mid] = play(G.startDisaster(s0, kind, T0, mulberry32(2)), calm, 120, mulberry32(2));
    const bits = Object.values(mid.tiles).filter((t) => t.mess === c.mess);
    assert.ok(bits.length >= 2, `${kind} spread to ${bits.length}`);
    assert.equal(crops(mid), crops(s0), 'spills never take crops');
    assert.ok(G.blocked(bits[0]));
    // Helpers rush over to clean.
    const s1 = { ...mid, helpers: [G.makeHelper(0, 0), G.makeHelper(1, 0), G.makeHelper(-1, 0)] };
    const [, ev] = play(s1, calm, 150, mulberry32(2));
    assert.ok(ev.some((e) => e.type === 'clean' && e.mess === c.mess), `${kind}: helpers clean`);
  }
});

test('swarms run off with crops; shooing one drops its crop back, ripe and golden', () => {
  for (const kind of kindsOf('swarm')) {
    const s0 = { ...cropFarm(), helpers: [] };
    const [lost, ev] = play(G.startDisaster(s0, kind, T0, mulberry32(4)), calm, 700, mulberry32(4));
    assert.ok(over(ev).lost > 0, `${kind} took some`);
    assert.equal(crops(lost), crops(s0) - over(ev).lost);
    // Wait for one to grab a crop, then shoo it.
    let s = G.startDisaster(s0, kind, T0, mulberry32(4));
    for (let i = 0; i < 400 && !G.disasterTargets(s).some((t) => t.carry); i++) [s] = play(s, calm, 1, mulberry32(4));
    const tg = G.disasterTargets(s).find((t) => t.carry);
    assert.ok(tg, `${kind} grabbed one`);
    const before = crops(s);
    const golden = Object.values(s.tiles).filter((t) => t.golden).length;
    s = G.tapDisaster(s, tg.id, T0);
    const e = s.events.find((x) => x.type === 'shoo3');
    assert.equal(e.back, true);
    assert.equal(crops(s), before + 1);
    assert.equal(Object.values(s.tiles).filter((t) => t.golden).length, golden + 1);
    assert.ok(!G.disasterTargets(s).some((t) => t.id === tg.id));
  }
});
