// Lights On!: catching sneaky burglars by switching on the farmyard lamps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/lightson/round.js';

function seeded(n) {
  return () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
}
const DT = 1 / 30;
const run = (s, secs, rng) => { for (let i = 0; i < secs / DT; i++) R.step(s, DT, rng); return s; };
const playing = (rng, opts) => run(R.newRound(rng, opts), R.INTRO_SECS + 0.05, rng);
const untilHiding = (s, rng, max = 30) => {
  for (let i = 0; i < max / DT; i++) {
    const b = s.burglars.find((x) => x.state === 'hide');
    if (b) return b;
    R.step(s, DT, rng);
  }
  return null;
};

test('a night starts with the swoop in, then a burglar tiptoes in from the side to a hiding spot', () => {
  const rng = seeded(5);
  const s = R.newRound(rng);
  assert.equal(s.phase, 'intro');
  assert.equal(s.total, R.SACKS);
  run(s, R.INTRO_SECS + 0.05, rng);
  assert.equal(s.phase, 'play');
  run(s, 1, rng);
  assert.equal(s.burglars.length, 1);
  const b = s.burglars[0];
  assert.equal(b.state, 'enter');
  assert.ok(Math.abs(b.x) > R.YARD_W, 'starts off the yard');
  const hid = untilHiding(s, rng);
  assert.ok(hid, 'gets to a spot');
  const p = R.SPOTS[hid.spot];
  assert.deepEqual([hid.x, hid.z], [...p.hide]);
});

test('lighting his spot catches him: he drops the sack, freezes, then runs off; the lamp goes off and recharges', () => {
  const rng = seeded(9);
  const s = playing(rng);
  const b = untilHiding(s, rng);
  R.takeEvents(s);
  R.tapSpot(s, b.spot);
  const ev = R.takeEvents(s);
  assert.ok(ev.some((e) => e.type === 'light' && e.i === b.spot));
  assert.ok(ev.some((e) => e.type === 'catch' && e.id === b.id && e.got === 1));
  assert.equal(b.state, 'caught');
  assert.equal(s.got, 1);
  assert.equal(R.summary(s).caught, 1);
  run(s, R.CAUGHT_SECS + 0.1, rng);
  assert.equal(b.state, 'flee');
  run(s, 6, rng);
  assert.equal(b.state, 'gone');
  // Lamp: on, then a short rest, then ready again.
  const lamp = s.lamps[b.spot];
  assert.equal(lamp.on, 0);
  R.tapSpot(s, b.spot);
  assert.equal(lamp.on, R.LIGHT_SECS, 'ready again after its rest');
  R.tapSpot(s, b.spot);
  assert.ok(R.takeEvents(s).some((e) => e.type === 'fizz'), 'tapping a lit lamp just fizzes');
});

test('an empty spot: nobody there (or a cat, owl or frog); burglars hiding nearby hear the click and move', () => {
  let surprises = 0, empties = 0, heard = 0;
  for (let seed = 1; seed < 40; seed++) {
    const rng = seeded(seed);
    const s = playing(rng);
    const b = untilHiding(s, rng);
    const here = R.SPOTS[b.spot];
    const near = R.SPOTS.find((p) => p.i !== b.spot && Math.hypot(p.x - here.x, p.z - here.z) < R.HEAR_DIST);
    if (!near) continue;
    R.takeEvents(s);
    R.tapSpot(s, near.i);
    const ev = R.takeEvents(s);
    assert.ok(!ev.some((e) => e.type === 'catch'));
    const sur = ev.find((e) => e.type === 'surprise');
    if (sur) { surprises++; assert.ok(R.SURPRISES.includes(sur.who)); } else { empties++; assert.ok(ev.some((e) => e.type === 'empty')); }
    run(s, 0.6, rng);
    if (b.state === 'sneak') heard++;
  }
  assert.ok(surprises > 0 && empties > 0, `surprises ${surprises}, empties ${empties}`);
  assert.ok(heard > 5, `burglars that heard the lamp: ${heard}`);
});

test('tapping a burglar out in the open catches him with the torch; a sprinkle trail shows where he went', () => {
  const rng = seeded(21);
  const s = playing(rng);
  run(s, 1, rng);
  const b = s.burglars[0];
  assert.ok(R.inTheOpen(b));
  run(s, 0.8, rng);
  assert.ok(s.trail.length > 2, 'sprinkles dropped');
  R.takeEvents(s);
  R.tapBurglar(s, b.id);
  const ev = R.takeEvents(s);
  assert.ok(ev.some((e) => e.type === 'torch'));
  assert.ok(ev.some((e) => e.type === 'catch'));
  assert.equal(b.state, 'caught');
  run(s, R.TRAIL_LIFE + 1, rng);
  assert.ok(s.trail.every((p) => s.t - p.t < R.TRAIL_LIFE), 'old sprinkles fade away');
});

test('hiding burglars give themselves away now and then, and move about', () => {
  const rng = seeded(33);
  const s = playing(rng, { guide: false });
  const kinds = new Set();
  let moves = 0;
  for (let i = 0; i < 60 / DT; i++) {
    R.step(s, DT, rng);
    for (const e of R.takeEvents(s)) {
      if (e.type === 'tell') kinds.add(e.kind);
      if (e.type === 'sneak') moves++;
    }
  }
  assert.ok(kinds.size >= 2, [...kinds].join());
  assert.ok(moves >= 2, `moved ${moves} times`);
  for (const b of s.burglars) if (b.state === 'hide') assert.ok(R.SPOTS[b.spot]);
  // Never two burglars in one spot.
  const spots = s.burglars.filter((b) => b.state === 'hide').map((b) => b.spot);
  assert.equal(new Set(spots).size, spots.length);
});

test('catch them all and the night ends early: all the candy is back', () => {
  const rng = seeded(44);
  const s = playing(rng, { sacks: 3 });
  assert.equal(s.total, 3);
  let ends = null;
  for (let i = 0; i < 200 / DT && !ends; i++) {
    R.step(s, DT, rng);
    for (const b of s.burglars) if (b.state === 'hide') R.tapSpot(s, b.spot);
    ends = R.takeEvents(s).find((e) => e.type === 'end') ?? null;
  }
  assert.ok(ends, 'ended');
  assert.equal(ends.caught, 3);
  assert.equal(ends.total, 3);
  assert.ok(s.t < R.ROUND_SECS, 'before dawn');
  assert.equal(s.phase, 'end');
});

test('at dawn anyone still about runs off home; nothing else is lost', () => {
  const rng = seeded(55);
  const s = playing(rng);
  let end = null, escaped = 0;
  for (let i = 0; i < (R.ROUND_SECS + 20) / DT && !end; i++) {
    R.step(s, DT, rng);
    for (const e of R.takeEvents(s)) {
      if (e.type === 'escape') escaped++;
      if (e.type === 'end') end = e;
    }
  }
  assert.ok(end);
  assert.equal(end.caught, 0);
  assert.ok(escaped >= 1);
  assert.ok(s.burglars.every((b) => b.state === 'gone'));
  assert.equal(R.nightLeft(s), 0);
  // Taps after the night are ignored.
  R.tapSpot(s, 0);
  assert.equal(s.lamps[0].on, 0);
});

test('every spot sits on the yard, with its hiding place just behind or beside it', () => {
  assert.equal(new Set(R.SPOTS.map((p) => p.kind)).size, R.SPOTS.length);
  for (const p of R.SPOTS) {
    assert.ok(Math.abs(p.x) < R.YARD_W && Math.abs(p.z) < R.YARD_D);
    assert.ok(p.hide[1] <= p.z && Math.hypot(p.hide[0] - p.x, p.hide[1] - p.z) < 3, `${p.kind}: hides close by`);
    assert.ok(Math.abs(p.out[0]) < R.YARD_W && Math.abs(p.out[1]) < R.YARD_D && p.out[1] > p.hide[1], `${p.kind}: leaps out in front, on the yard`);
  }
});

// ---- On the farm: the offer, the reward, saving --------------------------------------

import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';

const T0 = new Date(2026, 0, 5, 9).getTime();
function farm(islands = 2) {
  let s = { ...G.newGame(), gold: 1e30 };
  while (islands >= 2 && s.farm.bridges.size === 0) s = { ...G.buyLand(s), gold: 1e30 };
  const tiles = {};
  for (const [k, t] of Object.entries(s.tiles)) tiles[k] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 };
  // Keep Round-Up offers out of the way.
  return { ...s, tiles, events: [], roundup: { ...s.roundup, restUntil: Infinity } };
}
/** One burglar sneaks in (the farm is cleared first so one can come). */
function burglar(s, now) {
  const next = G.tick({ ...s, burglars: [], foxes: [] }, now, () => 0.001);
  return G.takeEvents(next);
}

test('farm: no Lights On! before the second island; after it, every 2nd or 3rd burglar asks', () => {
  let s = farm(1);
  for (let i = 0; i < 5; i++) {
    const [ev, n] = burglar(s, T0 + i * 1000);
    s = n;
    assert.ok(ev.some((e) => e.type === 'arrive' && e.kind === 'burglar'));
    assert.ok(!ev.some((e) => e.type === 'lightson'));
  }
  s = farm();
  const offersAt = [];
  let now = T0;
  for (let i = 1; i <= 12; i++) {
    const [ev, n] = burglar(s, (now += 1000));
    s = n;
    if (ev.some((e) => e.type === 'lightson')) {
      offersAt.push(i);
      s = G.declineLightsOn(s, now);
      s = { ...s, lightson: { ...s.lightson, restUntil: 0 } };
    }
  }
  const gaps = offersAt.map((n, i) => n - (offersAt[i - 1] ?? 0));
  assert.ok(gaps.length >= 4, gaps.join());
  for (const g of gaps) assert.ok(g === 2 || g === 3, `gap ${g}`);
});

test('farm: yes takes that burglar off the farm; coming back pays per sack, and the next night waits', () => {
  let s = farm();
  let now = T0, offer = null;
  for (let i = 0; !offer; i++) {
    assert.ok(i < 20);
    const [ev, n] = burglar(s, (now += 1000));
    s = n;
    offer = ev.find((e) => e.type === 'lightson');
  }
  assert.equal(s.burglars.length, 1);
  assert.equal(G.lightsOnSacks(s), G.FIRST_LIGHTSON_SACKS, 'a first night has fewer sacks');
  s = G.acceptLightsOn(s, now);
  assert.equal(s.burglars.length, 0, 'he went to Lights On!');
  s = { ...s, gold: 0 };
  const gold0 = s.gold;
  s = G.finishLightsOn({ ...s, events: [] }, { caught: 2, total: 3 }, now + 60e3);
  const paid = s.gold - gold0;
  assert.equal(paid, G.lightsOnReward(s, { caught: 2 }));
  assert.ok(paid > 0);
  assert.equal(G.lightsOnReward(s, { caught: 0 }), 0);
  assert.ok(s.events.some((e) => e.type === 'lightsonReward' && e.caught === 2));
  assert.equal(s.lightson.played, 1);
  assert.equal(G.lightsOnSacks(s), null, 'the full night next time');
  // The rest: no offer for 3 minutes.
  const [ev] = burglar(s, now + 61e3);
  assert.ok(!ev.some((e) => e.type === 'lightson'));
  // Saved and loaded.
  const back = deserialize(serialize(s, now));
  assert.equal(back.lightson.played, 1);
  assert.equal(back.lightson.restUntil, s.lightson.restUntil);
});

test('farm: no Lights On! offer while a Round-Up offer is waiting', () => {
  let s = farm();
  s = { ...s, roundup: { ...s.roundup, offer: { at: T0, island: 1, foxIds: [] } } };
  for (let i = 0; i < 6; i++) {
    const [ev, n] = burglar(s, T0 + i * 1000);
    s = n;
    assert.ok(!ev.some((e) => e.type === 'lightson'));
  }
});

test('gentle: no hearing on easy nights, and a lamp catches a burglar walking close by', () => {
  const tryNight = (easy) => {
    const rng = seeded(62);
    const s = playing(rng, { easy, guide: false });
    const b = untilHiding(s, rng);
    const me = R.SPOTS[b.spot];
    let near = -1, best = Infinity;
    R.SPOTS.forEach((p, i) => { const d = Math.hypot(p.x - me.x, p.z - me.z); if (i !== b.spot && d < best) { best = d; near = i; } });
    assert.ok(best < R.HEAR_DIST);
    const before = b.hideFor;
    R.tapSpot(s, near);
    return { b, before };
  };
  const hard = tryNight(false);
  assert.ok(hard.b.heard);
  const easy = tryNight(true);
  assert.ok(!easy.b.heard);
  assert.equal(easy.b.hideFor, easy.before);
  assert.ok(R.TORCH_DIST >= 2.5);
});

test('first night: the guide points at the hiding burglar after a few seconds, keeps him there, and goes on a catch', () => {
  const rng = seeded(72);
  const s = playing(rng, { firstNight: true });
  const b = untilHiding(s, rng);
  assert.ok(b);
  assert.equal(s.guide, null);
  let ev = [];
  for (let i = 0; i < (R.GUIDE_FIRST + 0.2) / DT; i++) { R.step(s, DT, rng); ev.push(...R.takeEvents(s)); }
  assert.equal(b.state, 'hide');
  assert.equal(s.guide, b.spot);
  const g = ev.find((e) => e.type === 'guide');
  assert.equal(g.spot, b.spot);
  assert.match(g.where, /barn|haystack|shed|cart|bush|well|crates|tractor/);
  // He stays put while the arrow shows him.
  run(s, 10, rng);
  assert.equal(b.state, 'hide');
  assert.equal(s.guide, b.spot);
  R.tapSpot(s, b.spot);
  assert.equal(s.guide, null);
  assert.ok(R.takeEvents(s).some((e) => e.type === 'guideOff'));
});

test('any night: the guide only comes when nobody has been caught for a while', () => {
  const rng = seeded(73);
  const s = playing(rng);
  const b = untilHiding(s, rng);
  assert.ok(b);
  run(s, R.GUIDE_FIRST + 1, rng);
  assert.equal(s.guide, null);
  run(s, R.GUIDE_STUCK, rng);
  assert.notEqual(s.guide, null);
  const h = s.burglars.find((x) => x.state === 'hide' && x.spot === s.guide);
  assert.ok(h, 'points at someone hiding');
});

test('level 2, the big farm: spots along both sides of a loop path, facing it; a longer night, 5 sacks, two at once', () => {
  const L = R.LEVELS[2];
  assert.equal(L.spots.length, 22);
  assert.ok(R.PATH_LEN > 150, 'a long walk round');
  const B = R.BIG_BOUNDS;
  let inside = 0;
  for (const p of L.spots) {
    const at = R.nearestOnPath(p.x, p.z).dist;
    assert.ok(at > 3.5, `${p.i} ${p.kind}: off the path`);
    assert.ok(R.nearestOnPath(...p.hide).dist > at, `${p.i} ${p.kind}: hides on the far side from the path`);
    assert.ok(R.nearestOnPath(...p.out).dist < at, `${p.i} ${p.kind}: leaps out towards the path`);
    for (const q of [[p.x, p.z], p.hide, p.out]) assert.ok(q[0] > B.x0 + 1 && q[0] < B.x1 - 1 && q[1] > B.z0 + 1 && q[1] < B.z1 - 1, `${p.i}: inside the fence`);
    if (Math.hypot(p.x, p.z + 1.5) < Math.hypot(R.pathAt(p.pathD).x, R.pathAt(p.pathD).z + 1.5)) inside++;
  }
  assert.ok(inside >= 8 && inside <= 14, `both sides of the path (${inside} inside)`);
  for (const a of L.spots) for (const b of L.spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 5, `${a.i} and ${b.i}`);
  const rng = seeded(81);
  const s = playing(rng, { level: 2 });
  assert.equal(s.level, 2);
  assert.equal(s.total, 5);
  assert.equal(s.lamps.length, 22);
  run(s, 12, rng);
  assert.equal(s.burglars.length, 2, 'two about at once');
  assert.equal(R.newRound(rng, { level: 7 }).level, 1, 'an unknown level is the little yard');
});

test('level 2: we walk on round the loop, steadily, along the path; the little yard stays put', () => {
  const rng = seeded(1);
  const s = playing(rng, { level: 2, guide: false });
  let prev = R.walkerPos(s), walked = 0;
  for (let i = 0; i < 100 / DT; i++) {
    R.step(s, DT, rng);
    const w = R.walkerPos(s);
    const stepLen = Math.hypot(w.x - prev.x, w.z - prev.z);
    assert.ok(stepLen <= R.WALK_SPEED * 1.5 * DT + 1e-6, 'a gentle walk');
    assert.ok(R.nearestOnPath(w.x, w.z).dist < 0.3, 'on the path');
    walked += stepLen;
    prev = w;
  }
  assert.ok(walked > 100 * R.WALK_SPEED * 0.9, `kept walking (${walked.toFixed(1)})`);
  const small = run(R.newRound(rng), 30, rng);
  assert.equal(R.walkerX(small), 0);
});

test('level 2: when the guide shows a spot, the walk goes there (the short way) and waits', () => {
  const rng = seeded(84);
  const s = playing(rng, { level: 2 });
  for (let i = 0; i < 60 / DT && s.guide === null; i++) R.step(s, DT, rng);
  assert.notEqual(s.guide, null);
  run(s, 40, rng);
  const w = R.walkerPos(s), want = R.pathAt(s.spots[s.guide].pathD);
  assert.ok(Math.hypot(w.x - want.x, w.z - want.z) < 0.8, `by the spot`);
});

test('level 2: catching them all ends the night; at dawn the rest run off over the fence', () => {
  const rng = seeded(82);
  const s = playing(rng, { level: 2 });
  let end = null;
  for (let i = 0; i < 300 / DT && !end; i++) {
    R.step(s, DT, rng);
    for (const b of s.burglars) if (b.state === 'hide') R.tapSpot(s, b.spot);
    end = R.takeEvents(s).find((e) => e.type === 'end') ?? null;
  }
  assert.deepEqual([end.caught, end.total], [5, 5]);
  const s2 = playing(seeded(83), { level: 2 });
  let end2 = null;
  for (let i = 0; i < 200 / DT && !end2; i++) {
    R.step(s2, DT, rng);
    end2 = R.takeEvents(s2).find((e) => e.type === 'end') ?? null;
  }
  assert.equal(end2.caught, 0);
  assert.ok(s2.t >= R.LEVELS[2].secs - 1e-6, 'a longer night');
  const B = R.BIG_BOUNDS;
  for (const b of s2.burglars) assert.ok(b.x <= B.x0 || b.x >= B.x1 || b.z <= B.z0 || b.z >= B.z1, 'ran off over the fence');
});

test('burglars are not daft: they never walk into the light, and never head for a lit spot', () => {
  for (const level of [1, 2]) {
    for (const seed of [101, 102, 103]) {
      const rng = seeded(seed);
      const s = playing(rng, { level, guide: false });
      for (let i = 0; i < 70 / DT; i++) {
        // Keep switching on the lamp just ahead of whoever is walking (but not on top of him).
        const b = s.burglars.find((x) => x.state === 'sneak' && x.goal !== null);
        if (b && i % 20 === 0) {
          const g = s.spots[b.goal];
          if (Math.hypot(b.x - g.hide[0], b.z - g.hide[1]) > R.TORCH_DIST + 1.5 && !(s.lamps[g.i].on > 0)) R.tapSpot(s, g.i);
        }
        const before = s.burglars.map((x) => [x.state, R.lightAt(s, x.x, x.z)]);
        R.step(s, DT, rng);
        s.burglars.forEach((x, k) => {
          if (!before[k] || (x.state !== 'sneak' && x.state !== 'enter')) return;
          const now = R.lightAt(s, x.x, x.z);
          assert.ok(now <= 0 || now < before[k][1] + 1e-9, `level ${level}: stepped into the light`);
          if (x.goal !== null && x.goal !== undefined) assert.ok(!(s.lamps[x.goal].on > 0) || s.lamps[x.goal].on > R.LIGHT_SECS - DT * 1.5, 'heading for a lit spot');
        });
        R.takeEvents(s);
      }
    }
  }
});

test('farm: a night with every sack back opens the big farm (level 2) for good, and it is saved', async () => {
  const G = await import('../js/game/rules.js');
  const { serialize, deserialize } = await import('../js/game/save.js');
  const T = new Date(2026, 0, 5, 9).getTime();
  let s = { ...G.newGame(), gold: 0, events: [] };
  assert.equal(G.lightsOnLevel(s), 1);
  s = G.finishLightsOn(s, { caught: 2, total: 3 }, T);
  assert.equal(G.lightsOnLevel(s), 1, 'not all back yet');
  s = G.finishLightsOn(s, { caught: 0, total: 0 }, T);
  assert.equal(G.lightsOnLevel(s), 1, 'an empty night is no clear');
  s = G.finishLightsOn(s, { caught: 3, total: 3 }, T);
  assert.equal(G.lightsOnLevel(s), 2);
  s = G.finishLightsOn(s, { caught: 1, total: 5 }, T);
  assert.equal(G.lightsOnLevel(s), 2, 'stays open');
  assert.equal(G.lightsOnLevel(deserialize(serialize(s, T))), 2, 'saved');
});

test('level 2: banks of thick fog along the walk, a little mist between, none on the little yard', () => {
  for (const [c] of R.FOG_BANKS) assert.equal(R.fogAt(2, c), 1);
  const between = (R.FOG_BANKS[0][0] + R.FOG_BANKS[1][0]) / 2;
  assert.ok(R.fogAt(2, between) < 0.5 && R.fogAt(2, between) > 0);
  assert.equal(R.fogAt(1, R.FOG_BANKS[0][0]), 0);
  // The walk goes through every bank.
  for (const [c] of R.FOG_BANKS) assert.ok(R.PATH.some((p) => Math.abs(p.x - c) < 1));
});

test('one lamp at a time: switching one on switches the others off, ready to tap again', () => {
  const rng = seeded(91);
  const s = playing(rng, { guide: false });
  R.tapSpot(s, 0);
  assert.ok(s.lamps[0].on > 0);
  R.tapSpot(s, 3);
  assert.ok(s.lamps[3].on > 0);
  assert.equal(s.lamps[0].on, 0, 'the first one went off');
  assert.equal(s.lamps[0].cool, 0);
  R.takeEvents(s);
  R.tapSpot(s, 0);
  assert.ok(s.lamps[0].on > 0, 'and can go straight back on');
  assert.equal(s.lamps[3].on, 0);
  assert.equal(s.lamps.filter((l) => l.on > 0).length, 1);
});

test('night creatures: only on the big farm; sheep, a raccoon and bunnies wander about, and tapping one costs nothing', () => {
  assert.equal(R.newRound(seeded(1)).critters, null, 'none on the little yard');
  const rng = seeded(120);
  const s = playing(rng, { level: 2, guide: false });
  const B = R.BIG_BOUNDS;
  const seen = new Set();
  let bunnyNearPath = false;
  for (let i = 0; i < 60 / DT; i++) {
    R.step(s, DT, rng);
    for (const c of R.crittersAbout(s)) {
      seen.add(c.kind);
      if (c.kind === 'sheep') assert.ok(Math.abs(c.x) < 30 && c.z > -6 && c.z < 2, 'sheep stay in the field');
      if (c.kind === 'bunny' && R.nearestOnPath(c.x, c.z).dist < 1) {
        const w = R.walkerPos(s);
        if (Math.hypot(c.x - w.x, c.z - w.z) < 16) bunnyNearPath = true;
      }
      if (c.kind === 'raccoon' && c.state === 'roam' && c.wait > 0) assert.ok(c.x > B.x0 && c.x < B.x1 && c.z > B.z0 && c.z < B.z1);
    }
    R.takeEvents(s);
  }
  assert.deepEqual([...seen].sort(), ['bunny', 'raccoon', 'sheep']);
  assert.ok(bunnyNearPath, 'a bunny hopped across the path in front of us');
  // Tap the raccoon: "Not me!", nothing caught, and off he goes.
  const r = R.crittersAbout(s).find((c) => c.kind === 'raccoon') ?? (() => { run(s, 20, rng); return R.crittersAbout(s).find((c) => c.kind === 'raccoon'); })();
  assert.ok(r);
  R.takeEvents(s);
  const got = s.got;
  R.tapCritter(s, r.id);
  const ev = R.takeEvents(s).find((e) => e.type === 'critter');
  assert.deepEqual([ev.kind, ev.say], ['raccoon', 'Not me!']);
  assert.equal(s.got, got);
  assert.equal(r.state, 'leave');
});

test('night creatures: a hedgehog makes a free spot rustle like a burglar; the lamp finds him, and burglars keep out', () => {
  const rng = seeded(121);
  const s = playing(rng, { level: 2, guide: false });
  let h = null, rustles = 0;
  for (let i = 0; i < 60 / DT && rustles < 2; i++) {
    R.step(s, DT, rng);
    h = s.critters.hedgehog ?? h;
    for (const e of R.takeEvents(s)) if (e.type === 'tell' && e.hedgehog) rustles++;
    if (s.critters.hedgehog) for (const b of s.burglars) assert.ok(b.spot !== s.critters.hedgehog.spot && b.goal !== s.critters.hedgehog.spot || b.state === 'gone', 'burglars keep out');
  }
  assert.ok(rustles >= 2, 'rustled');
  const spot = s.critters.hedgehog.spot;
  R.tapSpot(s, spot);
  const ev = R.takeEvents(s).find((e) => e.type === 'surprise');
  assert.deepEqual([ev.i, ev.who], [spot, 'hedgehog']);
  assert.equal(s.lamps[spot].found, 'hedgehog');
  assert.equal(s.critters.hedgehog, null);
});
