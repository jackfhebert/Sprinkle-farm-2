import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { createScene } from '../js/antlab/scene.js';
import { makeTilt } from '../js/antlab/tilt.js';
import { snail, standingAnt, thing, FOLD_SECS, TALL, TIP_SECS } from '../js/antlab/under.js';
import { fakeCtx } from './fake-ctx.js';

const byName = (name) => R.LEVELS.findIndex((L) => L.name === name);
const TIPPING = byName('The Tipping'), OPEN = byName('No Path At All');
const MELT = byName('Melting Rain'), SNAIL = byName('Snail Town'), FALL = byName('The Long Fall');
const SIZE = byName('Big and Small'), CAKE = byName('The Pop-Up Cake');
const ROCKET = byName('The Sugar Rocket'), LIFT = byName('Lift-Off');
function runWave(s, max = 600) {
  const ev = [];
  for (let t = 0; t < max && s.phase === 'wave'; t += 1 / 30) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  return ev;
}
/** An open round with just these ants to send, and no odd things in the way. */
function openRound(kinds, opts) {
  const s = R.newRound(OPEN, opts);
  s.level = { ...s.level, waves: [kinds, kinds], things: [] };
  s.rockList = []; s.rocks = new Set();
  s.sugar = 1000;
  return s;
}
/** Tower tiles down column c, all but the rows left open. */
const wall = (s, c, gaps = []) => { for (let r = 0; r < s.rows; r++) if (!gaps.includes(r)) assert.ok(R.build(s, 'wafer', c, r), `${c},${r}`); };

test('the Underneath comes after the Ant Raid', () => {
  assert.equal(TIPPING, 91);
  assert.equal(OPEN, 92);
  assert.ok(R.LEVELS[TIPPING - 1].raid);
});

test('The Tipping: flat with a path for three waves, then the path goes and the towers stay', () => {
  for (const opts of [{ seed: 3 }, { seed: 4, tall: true }]) {
    const s = R.newRound(TIPPING, opts);
    assert.ok(!s.open);
    assert.ok(!R.towerKinds(s).includes('wafer'), 'nothing odd in the dock yet');
    const onPath = s.path.cells[Math.floor(s.path.cells.length / 2)];
    assert.equal(R.canBuildHere(s, ...onPath), false);
    let before = null;
    for (let k = 0; k < 3; k++) {
      assert.ok(!s.open, `flat before wave ${k + 1}`);
      R.autoBuild(s);
      before = s.towers.map((t) => t.id);
      R.sendWave(s);
      const ev = runWave(s);
      assert.equal(ev.some((e) => e.type === 'tip'), k === 2);
    }
    assert.equal(s.open, true);
    assert.equal(s.phase, 'build', 'time to move things before the next wave');
    assert.deepEqual(s.towers.map((t) => t.id), before, 'every tower is still there');
    assert.ok(R.towerKinds(s).includes('wafer'));
    for (const t of s.towers) assert.ok(!R.isRock(s, t.c, t.r), 'nothing pops up under a tower');
    if (!R.isRock(s, ...onPath)) assert.equal(R.canBuildHere(s, ...onPath), true, 'the old path can be built on');
    // Moving is free between waves, but not during one.
    const t = s.towers[0], sugar = s.sugar;
    assert.equal(R.sellValue(t, s), t.spent);
    R.sell(s, t);
    assert.equal(s.sugar, sugar + t.spent);
    R.sendWave(s);
    assert.ok(R.sellValue(s.towers[0], s) < s.towers[0].spent);
  }
});

test('open ground: ants walk to the basket and home the short way, never through a tower or a tall thing', () => {
  for (const opts of [{}, { seed: 5, tall: true }, { seed: 8 }]) {
    const s = R.newRound(OPEN, opts);
    s.sugar = 1000;
    for (let n = 0; n < 6; n++) R.buildMaze(s, 3);
    s.towers = s.towers.map((t) => ({ ...t, kind: 'wafer' })); // (nothing that shoots)
    R.sendWave(s);
    for (let k = 0; k < 30 * 200 && s.phase === 'wave'; k++) {
      R.step(s, 1 / 30);
      for (const a of s.ants) {
        const p = R.antAt(s, a), [c, r] = R.cellAt(p.x, p.y);
        assert.ok(c >= 0 && r >= 0 && c < s.cols && r < s.rows, 'on the board');
        assert.ok(!R.isRock(s, c, r) && !R.towerOn(s, c, r), 'not inside something');
      }
    }
    assert.ok(s.stolen > 0, 'they get home with candy');
  }
});

test('your towers are the maze: a wall with a gap sends them round it, and the trail shows it', () => {
  const s = openRound([['worker', 1, 1]]);
  const straight = R.trailWith(s);
  assert.equal(straight, 15);
  wall(s, 7, [9]);
  assert.ok(R.trailWith(s) > straight + 3);
  const [trail] = R.openTrails(s);
  assert.equal(trail.shut, false);
  assert.ok(trail.cells.some(([c, r]) => c === 7 && r === 9), 'through the gap');
  R.sendWave(s);
  const ev = runWave(s);
  assert.ok(!ev.some((e) => e.type === 'chew'), 'no chewing while there is a way round');
  assert.equal(s.stolen, 1);
  // Nobody squeezes between two walls that touch at the corners.
  const d = openRound([['worker', 1, 1]]);
  for (let r = 0; r < d.rows; r++) R.build(d, 'wafer', r % 2 ? 7 : 8, r);
  assert.equal(R.trailWith(d), Infinity);
});

test('shut out, they chew one tower through; open a way and they stop', () => {
  const s = openRound([['worker', 3, 0.5]]);
  wall(s, 7);
  assert.equal(R.openTrails(s)[0].shut, true);
  const n = s.towers.length;
  R.sendWave(s);
  const ev = runWave(s);
  assert.ok(ev.some((e) => e.type === 'chew' && e.wall));
  assert.equal(ev.filter((e) => e.type === 'eaten').length, 1, 'one hole is enough');
  assert.equal(s.towers.length, n - 1);
  assert.equal(s.stolen, 3);
  const o = openRound([['worker', 1, 0.5]]);
  wall(o, 3);
  R.sendWave(o);
  for (let k = 0; k < 30 * 60 && !o.ants.some((a) => a.chew); k++) R.step(o, 1 / 30);
  assert.ok(o.ants[0].chew);
  const chewed = o.towers.find((t) => t.chewer);
  R.sell(o, o.towers.find((t) => t !== chewed));
  R.step(o, 1 / 30);
  assert.equal(o.ants[0].chew, null);
  assert.equal(chewed.chewer, null);
});

test('hopper ants jump straight over walls; a fan blows ants back but never into one', () => {
  const s = openRound([['hopper', 2, 0.5]]);
  wall(s, 7);
  R.sendWave(s);
  const ev = runWave(s);
  assert.equal(s.stolen, 2);
  assert.ok(!ev.some((e) => e.type === 'chew'));
  const f = openRound([['worker', 6, 0.6]]);
  R.build(f, 'wafer', 5, 3); R.build(f, 'wafer', 5, 5); R.build(f, 'fan', 7, 5);
  R.sendWave(f);
  let gusts = 0;
  for (let k = 0; k < 30 * 120 && f.phase === 'wave'; k++) {
    R.step(f, 1 / 30);
    gusts += R.takeEvents(f).filter((e) => e.type === 'gust').length;
    for (const a of f.ants) assert.ok(!R.towerOn(f, ...R.cellAt(a.x, a.y)));
  }
  assert.ok(gusts > 0);
});

test('a tower put down right on top of an ant: it steps out and carries on', () => {
  const s = openRound([['worker', 1, 0.5]]);
  R.sendWave(s);
  for (let k = 0; k < 30 * 5; k++) R.step(s, 1 / 30);
  const [c, r] = R.cellAt(s.ants[0].x, s.ants[0].y);
  assert.ok(R.build(s, 'wafer', c, r));
  runWave(s);
  assert.equal(s.stolen, 1);
});

// These are tuned for players who build along the path and spend mid-wave. The simple
// robot doesn't, so it plays them this tough: enough to show each one works and can be won.
const GENTLE = { 'The Tipping': 2.2, 'The Long Fall': 1.8, 'Big and Small': 2.4, 'The Pop-Up Cake': 1.6, 'The Sugar Rocket': 2.2, 'Lift-Off': 2.3 };
test('a fair player wins every level, and doing nothing loses', () => {
  for (const i of [TIPPING, OPEN, MELT, SNAIL, FALL, SIZE, CAKE, ROCKET, LIFT]) {
    for (const opts of [{ seed: 1 }, { seed: 2, tall: true }]) {
      const s = R.newRound(i, opts);
      s.level = { ...s.level, tough: GENTLE[s.level.name] ?? s.level.tough };
      while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); runWave(s); }
      assert.equal(s.phase, 'won', s.level.name);
    }
    const s = R.newRound(i, { seed: 1 });
    while (s.phase === 'build') { R.sendWave(s); runWave(s); }
    assert.equal(s.phase, 'lost');
  }
});

test('the tilt: every tile maps to the screen and back, far tiles are smaller, and flat is flat', () => {
  for (const tall of [false, true]) {
    const s = R.newRound(OPEN, { tall });
    const [W, H] = tall ? [390, 844] : [1280, 800];
    for (const amount of [0, 0.5, 1]) {
      const v = makeTilt(s, W, H, { top: 100, bottom: 110 }, amount);
      for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
        const p = v.project((c + 0.5) * R.TILE, (r + 0.5) * R.TILE), q = v.unproject(p.x, p.y);
        assert.deepEqual(R.cellAt(q.x, q.y), [c, r]);
        assert.ok(p.x > 0 && p.x < W && p.y > 100 && p.y < H - 110);
      }
      const far = v.project(100, 0).f, near = v.project(100, s.H).f;
      if (amount) assert.ok(near > far * 1.05); else assert.ok(Math.abs(near - far) < 1e-9);
    }
  }
});

test('the scene draws the tipping and the Underneath cleanly, and taps land on the right tile', () => {
  const ctx = fakeCtx();
  const scene = createScene();
  for (const tall of [false, true]) {
    const [W, H] = tall ? [390, 844] : [1280, 800];
    const s = R.newRound(TIPPING, { seed: 6, tall });
    scene.reset();
    s.wave = 2; s.sugar = 400;
    R.autoBuild(s); R.sendWave(s);
    for (const e of runWave(s)) scene.onEvent(e, s);
    assert.ok(scene.tipping);
    for (let k = 0; k <= 12; k++) { scene.draw(ctx, s, W, H, k * 400); scene.update(TIP_SECS / 12); }
    assert.ok(!scene.tipping);
    s.sugar = 300; R.autoBuild(s);
    scene.draw(ctx, s, W, H, 9000);
    const t = s.towers[0];
    for (const tw of s.towers) { const p = scene.toScreen(tw.x, tw.y); assert.deepEqual(scene.toCell(p.x, p.y - 6 * p.f), [tw.c, tw.r]); }
    scene.picked = 'fizzer'; scene.hover = { c: 1, r: 1 }; scene.selected = t;
    R.sendWave(s);
    for (let k = 0; k < 500; k++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(1 / 30); if (k % 10 === 0) scene.draw(ctx, s, W, H, k * 33); }
  }
  for (const kind of Object.keys(R.ANTS)) for (const hy of [1, -1]) standingAnt(ctx, R.ANTS[kind].r, kind, 1, { hx: 0.5, hy, carry: 3, id: 1, hit: hy > 0, chew: hy < 0, lift: 10, doodling: true });
  for (const kind of Object.keys(TALL)) thing(ctx, kind, 2, 1);
  for (const hide of [true, false]) snail(ctx, 1, -1, 1, { hide, carry: 2, id: 1 });
  for (const air of [1, -1]) standingAnt(ctx, 11, 'worker', 1, { air, id: 2 });
  assert.deepEqual(ctx.__bad, []);
});

test('Melting Rain: out in a shower a lollipop melts down and washes away; under an umbrella it does not', () => {
  const s = R.newRound(MELT);
  s.level = { ...s.level, waves: [[['worker', 40, 2]], []], things: [], tough: 99 };
  s.rockList = []; s.rocks = new Set(); s.sugar = 1000;
  const wet = R.build(s, 'lollipop', 1, 0), dry = R.build(s, 'lollipop', 14, 9), cannon = R.build(s, 'cannon', 4, 0);
  R.build(s, 'umbrella', 13, 8);
  R.upgrade(s, wet);
  assert.ok(R.dry(s, dry) && !R.dry(s, wet));
  R.sendWave(s);
  const ev = [];
  for (let k = 0; k < 30 * 60 && s.phase === 'wave' && s.towers.includes(wet); k++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.deepEqual(ev.filter((e) => e.type === 'melted').map((e) => e.gone), [false, true], 'down a level, then away');
  assert.ok(ev.some((e) => e.type === 'shower' && e.on));
  assert.ok(s.towers.includes(dry) && s.towers.includes(cannon), 'only bare lollipops melt');
  assert.ok(!dry.melt);
  assert.equal(R.canBuildHere(s, 1, 0), true, 'it leaves a gap');
});

test('Snail Town: snails hide in their shells, and ants hurry along the slime they leave', () => {
  const t = R.newRound(SNAIL);
  t.level = { ...t.level, waves: [[['snail', 1, 1], ['worker', 1, 1]]], tough: 1 };
  R.sendWave(t);
  for (let k = 0; k < 30 * 8; k++) R.step(t, 1 / 30);
  const sn = t.ants.find((a) => a.kind === 'snail');
  assert.ok(t.slime.size >= 3, 'a slimy trail');
  const [x, hp] = [sn.x, sn.hp];
  R.hurtAnt(t, sn, 10);
  assert.equal(hp - sn.hp, 10, 'the first hit counts');
  R.hurtAnt(t, sn, 10);
  assert.ok(hp - sn.hp < 13, 'hits on the shell hardly do');
  R.step(t, 0.5);
  assert.equal(sn.x, x, 'it stays put in there');
  R.step(t, 3);
  assert.notEqual(sn.x, x, 'and peeps out again');
  // Slime counts as a short cut.
  const flat = R.trailWith(t);
  t.slime.clear();
  assert.ok(flat < R.trailWith(t));
});

test('Snail Town: two towers ride the giant snail, and nothing goes in its lane', () => {
  for (const opts of [{}, { seed: 2, tall: true }]) {
    const s = R.newRound(SNAIL, opts);
    s.sugar = 500;
    for (const k of s.laneKeys) assert.equal(R.canBuildHere(s, ...k.split(',').map(Number)), false);
    assert.equal(R.build(s, 'wafer', R.RIDE, 0), false, 'no walls on a snail');
    const a = R.build(s, 'lollipop', R.RIDE, 0), b = R.build(s, 'fizzer', R.RIDE + 1, 0);
    assert.ok(a && b);
    assert.equal(R.canBuildHere(s, R.RIDE, 0), false);
    assert.equal(R.canBuildHere(s, R.RIDE + 2, 0), false);
    const [x, y] = [a.x, a.y];
    R.sendWave(s);
    for (let k = 0; k < 30 * 5; k++) R.step(s, 1 / 30);
    assert.ok(Math.hypot(a.x - x, a.y - y) > 80, 'off they go');
    assert.equal(a.y, s.ride.y);
    const scene = createScene();
    scene.draw(fakeCtx(), s, 1280, 800, 0);
    const p = scene.tiltView.project(a.x, a.y, 90);
    assert.deepEqual(scene.toCell(p.x, p.y), [R.RIDE, 0], 'a tap picks the rider');
  }
});

test('The Long Fall: always downwards, build only on furniture, and the wind carries ants', () => {
  for (const opts of [{}, { seed: 1 }, { seed: 2, tall: true }, { seed: 5, tall: true }]) {
    const s = R.newRound(FALL, opts);
    assert.ok(s.hill.y < s.basket.y && s.hill.x === s.basket.x);
    s.sugar = 1000;
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) assert.equal(R.canBuildHere(s, c, r), s.floatKeys.has(`${c},${r}`));
    assert.ok(![...s.floatKeys].some((k) => s.path.keys.has(k)));
    for (const k of s.floatKeys) { const [c, r] = k.split(',').map(Number); assert.ok(c >= 0 && r >= 0 && c < s.cols && r < s.rows); }
    // Wave 2 blows them one way; the forecast says which before it's sent.
    s.wave = 1;
    const side = Math.sign(R.windOf(s).force);
    assert.ok(side);
    const far = R.openTrails(s)[0].pts.reduce((m, p) => (Math.abs(p.x - s.hill.x) > Math.abs(m) ? p.x - s.hill.x : m), 0);
    assert.equal(Math.sign(far), side, 'the dots lean with the wind');
    R.sendWave(s);
    let lean = 0;
    for (let k = 0; k < 30 * 120 && s.phase === 'wave'; k++) {
      R.step(s, 1 / 30);
      for (const a of s.ants) { lean += a.x - s.hill.x; assert.ok(a.x > 0 && a.x < s.W && a.y >= 0 && a.y <= s.H); }
    }
    assert.equal(Math.sign(lean), side);
    assert.equal(s.stolen, 10, 'and they float home with the candy');
  }
});

test('the scene draws rain, snails and the fall cleanly', () => {
  const ctx = fakeCtx(), scene = createScene();
  for (const i of [MELT, SNAIL, FALL, SIZE, CAKE, ROCKET, LIFT]) for (const tall of [false, true]) {
    const s = R.newRound(i, { seed: 3, tall }), [W, H] = tall ? [390, 844] : [1280, 800];
    scene.reset();
    s.wave = 5; s.sugar = 300; R.autoBuild(s);
    if (i === MELT) { s.sugar = 100; const p = R.bestSpots(s)[0]; R.build(s, 'lollipop', p.c, p.r); }
    scene.picked = 'lollipop'; scene.hover = { c: 1, r: 1 };
    R.sendWave(s);
    for (let k = 0; k < 900; k++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(1 / 30); if (k % 15 === 0) scene.draw(ctx, s, W, H, k * 33); }
  }
  assert.deepEqual(ctx.__bad, []);
});

/** Big and Small with nothing in the way but these patches, and one ant sent along the top row. */
function sizeRound(kind, grow, shrink) {
  const s = R.newRound(SIZE);
  s.level = { ...s.level, waves: [[[kind, 1, 1]], []], tough: 10 };
  s.rockList = []; s.rocks = new Set(); s.sugar = 1000;
  s.grow = new Set(grow); s.shrink = new Set(shrink);
  return s;
}

test('Big and Small: pink patches make an ant big, slow and tough, blue ones tiny, quick and weak', () => {
  const s = sizeRound('worker', ['3,4'], ['7,4']);
  R.sendWave(s);
  const ev = [], pace = {};
  let hp = null;
  for (let k = 0; k < 30 * 12; k++) {
    const a = s.ants[0], x = a?.x, was = a?.size ?? 0;
    hp ??= a?.hp;
    R.step(s, 1 / 30);
    ev.push(...R.takeEvents(s).filter((e) => e.type === 'size'));
    if (a && (a.size ?? 0) === was) pace[was] = Math.max(pace[was] ?? 0, Math.abs(a.x - x));
    if (a?.size === 1) assert.ok(Math.abs(a.max - hp * R.BIG_HP) < 1e-6);
    if (a?.size === -1) assert.ok(Math.abs(a.max - hp * R.SMALL_HP) < 1e-6);
  }
  assert.deepEqual(ev.map((e) => e.size), [1, -1]);
  assert.ok(pace[1] < pace[0] && pace[0] < pace[-1]);
});

test('Big and Small: tiny ants slip between towers that touch at the corners; the others go round', () => {
  // A staircase of walls right across, touching only at the corners.
  const went = (shrink) => {
    const s = sizeRound('worker', [], shrink);
    for (let r = 0; r < s.rows - 1; r++) assert.ok(R.build(s, 'wafer', 6 + (r % 2), r));
    R.sendWave(s);
    let low = 0;
    for (let k = 0; k < 30 * 60 && s.candies === 10; k++) { R.step(s, 1 / 30); for (const a of s.ants) { low = Math.max(low, a.y / R.TILE); if (!shrink.length) assert.equal(R.towerOn(s, ...R.cellAt(a.x, a.y)), null); } }
    assert.equal(s.candies, 9, 'it got there');
    assert.equal(s.stats.eaten, 0);
    return low;
  };
  assert.ok(went([]) > 9, 'an ordinary ant goes round the end');
  assert.ok(went(['0,4']) < 7, 'a tiny one goes straight through');
});

test('Big and Small: a tower on a pink patch reaches further, on a blue one less far but quicker', () => {
  const s = sizeRound('worker', ['3,3'], ['5,3']);
  const [big, small, plain] = [3, 5, 9].map((c) => R.build(s, 'lollipop', c, 3));
  assert.ok(R.reach(s, big) > R.reach(s, plain) && R.reach(s, plain) > R.reach(s, small));
  const [pb, ps] = [3, 5].map((c) => R.build(s, 'caramel', c, 5));
  assert.equal(R.spread(s, pb), R.spread(s, ps), 'plain ground is plain');
  R.sendWave(s); R.step(s, 1);
  Object.assign(s.ants[0], { hp: 1e6, max: 1e6, x: 5.5 * R.TILE, y: 4.5 * R.TILE });
  R.step(s, 0.5);
  assert.ok(small.cool > 0 && small.cool < R.towerStats('lollipop').every * R.SMALL_EVERY + 1e-6);
});

test('The Pop-Up Cake: three layers, up only by the stairs, and hoppers jump', () => {
  for (const opts of [{}, { flipX: true, flipY: true }, { tall: true }, { tall: true, flipX: true }]) {
    const s = R.newRound(CAKE, opts);
    assert.equal(s.hills.length, 4);
    assert.equal(R.layerAt(s, ...R.cellAt(s.basket.x, s.basket.y)), 3, 'the candy is on top');
    assert.ok(s.hills.every((h) => R.layerAt(s, ...R.cellAt(h.x, h.y)) === 0));
    assert.equal(s.stairs.size, 6);
    for (const [k, [dc, dr]] of s.stairs) { // every one leads somewhere
      const [c, r] = k.split(',').map(Number);
      assert.ok(R.joined(s, c, r, c + dc, r + dr) && R.joined(s, c, r, c - dc, r - dr), k);
      assert.ok(!R.joined(s, c, r, c + dr, r + dc), 'not off the side');
    }
    s.sugar = 1000;
    for (const k of s.stairs.keys()) assert.equal(R.canBuildHere(s, ...k.split(',').map(Number)), false);
    for (const kind of ['worker', 'hopper']) {
      const q = R.newRound(CAKE, opts);
      q.level = { ...q.level, waves: [[[kind, 8, 0.5]], []] };
      R.sendWave(q);
      const was = new Map();
      let leaps = 0, steepest = 0;
      for (let k = 0; k < 30 * 200 && q.phase === 'wave'; k++) {
        R.step(q, 1 / 60);
        for (const a of q.ants) {
          const h = R.groundAt(q, a.x, a.y), d = Math.abs(h - (was.get(a.id) ?? h));
          was.set(a.id, h); steepest = Math.max(steepest, d); if (d > 0.4) leaps++;
        }
      }
      assert.equal(q.stolen, 8, 'there and back');
      if (kind === 'worker') assert.ok(steepest < 0.2, `no climbing the sides (${steepest})`); else assert.ok(leaps > 0);
    }
  }
});

test('The Pop-Up Cake: higher towers see further, and the crumbs show which corners are next', () => {
  const s = R.newRound(CAKE);
  s.sugar = 1000;
  const [low, mid, top] = [[1, 5], [4, 6], [8, 5]].map(([c, r]) => R.build(s, 'lollipop', c, r));
  assert.ok(R.reach(s, low) < R.reach(s, mid) && R.reach(s, mid) < R.reach(s, top));
  assert.deepEqual(R.openTrails(s).map((t) => t.cells[0]), [[0, 9]]);
  s.wave = 2;
  assert.equal(R.openTrails(s).length, 2);
  s.wave = 9;
  assert.equal(R.openTrails(s).length, 4);
});

test('The Pop-Up Cake: taps land on the right tile of the right layer', () => {
  const ctx = fakeCtx();
  for (const [opts, W, H] of [[{}, 1280, 800], [{ flipX: true, flipY: true }, 1024, 768], [{ tall: true }, 390, 844]]) {
    const s = R.newRound(CAKE, opts), scene = createScene();
    scene.reset(); for (let k = 0; k < 40; k++) scene.update(0.1);
    scene.draw(ctx, s, W, H, 0);
    scene.picked = 'lollipop';
    let hidden = 0;
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
      if (s.stairs.has(`${c},${r}`)) continue;
      // (its far side: the near side of a tile can be behind the next layer up)
      const p = scene.toScreen((c + 0.5) * R.TILE, (r + 0.1) * R.TILE);
      const got = scene.toCell(p.x, p.y);
      // (right behind a higher layer, all you can tap is the cake in front)
      if (R.layerAt(s, c, r + 1) > R.layerAt(s, c, r) && got[1] === r + 1) { hidden++; continue; }
      assert.deepEqual(got, [c, r], `${c},${r}`);
    }
    assert.ok(hidden < s.cols * s.rows * 0.18, `${hidden} tiles out of sight`);
  }
});

test('the very end: win The Pop-Up Cake and the world folds flat', () => {
  const ctx = fakeCtx(), s = R.newRound(CAKE), scene = createScene();
  scene.reset();
  s.wave = s.waves; s.phase = 'wave';
  R.step(s, 1 / 30);
  assert.equal(s.phase, 'won');
  for (const e of R.takeEvents(s)) scene.onEvent(e, s);
  assert.ok(scene.folding);
  for (let t = 0; t <= FOLD_SECS + 0.2; t += 0.1) { scene.update(0.1); scene.draw(ctx, s, 1280, 800, t * 1000); }
  assert.equal(scene.tip, 0);
  assert.equal(scene.tiltView.amount, 0, 'flat, the way it all began');
  scene.reset();
  assert.ok(!scene.folding && !scene.tipping);
  assert.deepEqual(ctx.__bad, []);
});

test('a top-level Mint Fan slows a snail down, but can never hold it there for ever', () => {
  for (const i of [SNAIL, CAKE]) {
    const s = R.newRound(i);
    s.level = { ...s.level, waves: [[['snail', 1, 1, 0]], []] };
    s.sugar = 1000;
    const [c, r] = s.path.cells[4];
    const spot = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([dc, dr]) => R.canBuildHere(s, c + dc, r + dr));
    const fan = R.build(s, 'fan', c + spot[0], r + spot[1]);
    R.upgrade(s, fan); R.upgrade(s, fan);
    R.sendWave(s);
    while (s.phase === 'wave' && s.waveT < 200) R.step(s, 1 / 30);
    assert.equal(s.phase, 'build', R.LEVELS[i].name);
  }
});

test('levels 99 and 100 are the way to space', () => {
  assert.deepEqual([ROCKET, LIFT], [98, 99]);
});

test('The Sugar Rocket: a test-fire hurries every ant along, out and home', () => {
  const s = R.newRound(ROCKET);
  s.level = { ...s.level, waves: [[['worker', 3, 0.8]], []] };
  R.sendWave(s);
  for (let k = 0; k < 30 * 6; k++) R.step(s, 1 / 30);
  s.ants[1].dir = -1;
  const was = s.ants.map((a) => a.d);
  s.puffT = s.level.puff;
  R.step(s, 1 / 60);
  assert.ok(R.takeEvents(s).some((e) => e.type === 'puff'));
  s.ants.forEach((a, i) => assert.ok((a.d - was[i]) * a.dir > R.PUFF_PUSH * 0.9, `ant ${i}`));
});

test('Lift-Off: with no gravity ants float over a wall, slowly, and hits knock them back', () => {
  const s = R.newRound(LIFT);
  s.level = { ...s.level, waves: [[['worker', 1, 1]], []], tough: 99 };
  s.rockList = []; s.rocks = new Set(); s.sugar = 1000;
  for (let r = 0; r < s.rows; r++) assert.ok(R.build(s, 'wafer', 5, r));
  R.sendWave(s);
  const { every, lasts } = s.level.floaty;
  const until = (t) => { while (s.waveT < t) R.step(s, 1 / 60); };
  until(1.5);
  const a = s.ants[0];
  s.waveT = every - lasts - 0.1; // (skip on, with the ant just this side of the wall)
  a.x = 4.4 * R.TILE; a.to = null;
  assert.ok(!R.floating(s));
  until(every - lasts + 1);
  assert.ok(R.floating(s));
  const x0 = a.x; until(s.waveT + 1);
  assert.ok(a.x > x0 && a.x - x0 < R.ANTS.worker.speed * 0.7, 'on it floats, slowly');
  const x = a.x; R.hurtAnt(s, a, 1);
  assert.ok(x - a.x > 8, 'knocked back');
  until(every - 0.1);
  assert.ok(a.x > 5 * R.TILE, 'over the wall');
  assert.equal(s.stats.eaten, 0, 'nothing got chewed');
  until(every + 2);
  assert.ok(!R.floating(s));
  const y = a.x; R.hurtAnt(s, a, 1);
  assert.equal(a.x, y, 'feet on the ground: no knock');
  assert.deepEqual(R.takeEvents(s).filter((e) => e.type === 'gravity').map((e) => e.on), [false, true]);
});

test('win The Sugar Rocket and it takes off', () => {
  const ctx = fakeCtx(), s = R.newRound(ROCKET), scene = createScene();
  scene.reset();
  s.wave = s.waves; s.phase = 'wave';
  R.step(s, 1 / 30);
  for (const e of R.takeEvents(s)) scene.onEvent(e, s);
  for (let k = 0; k < 40; k++) { scene.update(0.1); scene.draw(ctx, s, 1280, 800, k * 100); }
  assert.ok(scene.launch > 3);
  assert.deepEqual(ctx.__bad, []);
});
