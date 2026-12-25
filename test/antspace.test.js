// Sugar Ants: Moon Hop and the Hungry Black Hole.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const byName = (n) => R.LEVELS.findIndex((L) => L.name === n);
const HOP = byName('Moon Hop'), GULP = byName('Hungry Black Hole');
const LAYOUTS = [{}, { tall: true }, { flipX: true, seed: 1 }, { flipY: true, tall: true, seed: 2 }];
const run = (s, secs = 400) => { for (let k = 0; k < 30 * secs && s.phase === 'wave'; k++) R.step(s, 1 / 30); };
const only = (s, waves, tough = 1) => { s.level = { ...s.level, waves: [waves, []], tough }; return s; };

test('they are levels 105 and 106', () => assert.deepEqual([HOP, GULP], [104, 105]));

test('Moon Hop: every leap is short enough, and goes from crater to crater', () => {
  for (const o of LAYOUTS) {
    const s = R.newRound(HOP, o), { cells, shut } = R.openTrails(s)[0];
    assert.equal(shut, false);
    for (let i = 1; i < cells.length; i++) {
      assert.ok(Math.hypot(cells[i][0] - cells[i - 1][0], cells[i][1] - cells[i - 1][1]) <= R.LEAP);
      if (i < cells.length - 1) assert.ok(R.isCrater(s, ...cells[i]));
    }
  }
});

test('Moon Hop: plug a crater and they go another way, but never plug the last way', () => {
  for (const o of LAYOUTS) {
    const s = R.newRound(HOP, o); s.sugar = 9999;
    const first = R.openTrails(s)[0].cells[2].join();
    assert.ok(R.build(s, 'wafer', ...first.split(',').map(Number)));
    assert.ok(!R.openTrails(s)[0].cells.some((c) => c.join() === first));
    for (const c of s.craters) R.build(s, 'wafer', ...c);
    assert.ok(s.towers.length < s.craters.length, 'some were refused');
    assert.equal(R.openTrails(s)[0].shut, false);
    only(s, [['worker', 2, 1]], 99);
    R.sendWave(s); run(s, 200);
    assert.equal(s.stolen, 2, 'they still get there and home');
  }
});

test('Moon Hop: plugging craters in the middle of a wave never leaves an ant stuck', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const s = only(R.newRound(HOP, { seed }), [['worker', 12, 0.6], ['snail', 1, 1]], 99); s.sugar = 9999;
    R.sendWave(s);
    for (const c of s.craters) { for (let k = 0; k < 40 + seed * 9; k++) R.step(s, 1 / 30); R.build(s, 'wafer', ...c); }
    run(s, 400);
    assert.notEqual(s.phase, 'wave');
  }
});

test('Moon Hop: a fan blows an ant back in mid-leap, and it still gets there in the end', () => {
  const s = only(R.newRound(HOP), [['worker', 1, 1]], 999); s.sugar = 9999;
  for (const [c, r] of R.openTrails(s)[0].cells.slice(1, -1)) for (const [x, y] of [[c + 1, r], [c, r + 1], [c, r - 1]]) if (!R.isCrater(s, x, y)) R.build(s, 'fan', x, y);
  assert.ok(s.towers.length > 4);
  R.sendWave(s);
  let back = 0;
  for (let k = 0; k < 30 * 300 && s.phase === 'wave'; k++) {
    const a = s.ants[0], from = a?.leap;
    R.step(s, 1 / 30);
    if (from && a.leap && a.leap.to === from.from) back++;
  }
  assert.ok(back > 0, 'blown back');
  assert.notEqual(s.phase, 'wave', 'but not for ever');
});

test('Black Hole: it swallows an ant once each way, and burps it out at the marked spot', () => {
  for (const o of LAYOUTS) {
    const s = only(R.newRound(GULP, o), [['worker', 1, 1]], 99);
    assert.equal(R.tickle(s), false, 'asleep');
    R.sendWave(s);
    let gulps = 0, burps = 0;
    for (let k = 0; k < 30 * 200 && s.phase === 'wave'; k++) {
      R.step(s, 1 / 30);
      if (s.ants[0] && R.slings(s.ants[0])) s.ants[0].id += 1; // (not one of the slingshot ones)
      for (const e of R.takeEvents(s)) { if (e.type === 'gulp') gulps++; if (e.type === 'burp') burps++; }
    }
    assert.ok(gulps >= 1 && gulps <= 2); assert.equal(burps, gulps);
    assert.equal(s.stolen, 1);
  }
});

test('Black Hole: tap it to burp now, wherever the arrow points; nobody inside can be hit', () => {
  const s = only(R.newRound(GULP), [['worker', 4, 0.3]], 1);
  R.sendWave(s);
  for (let k = 0; k < 30 * 60 && R.inTummy(s) < 3; k++) R.step(s, 1 / 30);
  assert.equal(R.inTummy(s), 3);
  const inside = s.ants.filter((a) => a.tummy); // (the fourth one slingshots)
  assert.ok(inside.every((a) => R.isUnder(s, a)));
  const [c, r] = s.gulps[0].spots[s.gulps[0].i];
  assert.ok(R.tickle(s));
  for (let k = 0; k < 30 * 1.1; k++) R.step(s, 1 / 30);
  for (const a of inside) assert.ok(Math.hypot(a.x - (c + 0.5) * R.TILE, a.y - (r + 0.5) * R.TILE) < R.TILE);
  assert.equal(R.canBuildHere(s, c, r), false, 'landing spots stay clear');
});

// (The real levels are tuned for players who build along the path, tap burps and
// spend mid-wave. The robot does none of that last part, so it plays a gentle one.)
const gentle = (s) => { s.level = { ...s.level, tough: 1.2 }; return s; };
test('the robot wins gentle versions of both with stars, either way up', () => {
  for (const i of [HOP, GULP]) for (const tall of [false, true]) {
    const s = gentle(R.newRound(i, { seed: 3, tall }));
    while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); run(s); R.takeEvents(s); }
    assert.equal(s.phase, 'won', s.level.name);
    assert.ok(R.summary(s).stars >= 2, s.level.name);
  }
});

test('they draw without trouble', () => {
  for (const i of [HOP, GULP, byName('Black Hole Waltz')]) for (const [W, H, tall] of [[1280, 800, false], [390, 844, true]]) {
    const ctx = fakeCtx(), s = R.newRound(i, { tall }), scene = createScene();
    scene.reset(); scene.picked = 'lollipop'; scene.hover = { c: 5, r: 5 };
    s.sugar = 200; R.autoBuild(s); s.wave = 6; R.sendWave(s);
    for (let k = 0; k < 40; k++) {
      for (let n = 0; n < 16; n++) R.step(s, 1 / 30);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(0.3); scene.draw(ctx, s, W, H, k * 300, { top: 70, bottom: 130 });
    }
    assert.deepEqual(ctx.__bad, []);
  }
});

test('Black Hole: some ants slingshot right round it, and land somewhere they can walk on from', () => {
  for (const o of LAYOUTS) {
    const s = only(R.newRound(GULP, o), [['worker', 12, 0.5]], 99), slung = new Set(), eaten = new Set();
    R.sendWave(s);
    for (let k = 0; k < 30 * 300 && s.phase === 'wave'; k++) {
      R.step(s, 1 / 30);
      for (const a of s.ants) {
        if (a.sling) { slung.add(a.id); assert.ok(R.slings(a)); assert.ok(a.sling.turn >= Math.PI * 2, 'a whole turn'); }
        if (a.tummy) eaten.add(a.id);
        if (a.fling?.whee) assert.ok(!R.isRock(s, ...R.cellAt(a.fling.x, a.fling.y)));
        assert.ok(Number.isFinite(a.x) && Number.isFinite(a.y));
      }
    }
    assert.equal(slung.size, 3, 'one in four');
    assert.ok(eaten.size >= 9);
    assert.ok([...slung].every((id) => !eaten.has(id)));
    assert.equal(s.phase, 'lost', 'ten candies, twelve tough ants: nobody got stuck');
  }
});

test('Black Hole: towers put up under a slingshot in mid-air do not trap it', () => {
  const s = only(R.newRound(GULP), [['worker', 8, 0.5]], 99); s.sugar = 9999;
  R.sendWave(s);
  let built = 0;
  for (let k = 0; k < 30 * 400 && s.phase === 'wave'; k++) {
    R.step(s, 1 / 30);
    const f = s.ants.find((a) => a.fling?.whee)?.fling;
    if (f && R.build(s, 'wafer', ...R.cellAt(f.x, f.y))) built++;
  }
  assert.ok(built > 0);
  assert.notEqual(s.phase, 'wave');
});

const WALTZ = byName('Black Hole Waltz');
const play = (s, each) => { while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); for (let k = 0; k < 30 * 400 && s.phase === 'wave'; k++) { R.step(s, 1 / 30); each?.(); } } };

test('Black Hole Waltz: three drift slowly together and end as one, with nobody lost inside', () => {
  assert.equal(WALTZ, 106);
  for (const o of LAYOUTS) {
    const s = gentle(R.newRound(WALTZ, o)), at = [];
    assert.equal(s.gulps.length, 3);
    let last = s.gulps.map((g) => [g.id, g.x, g.y]);
    play(s, () => {
      for (const e of R.takeEvents(s)) if (e.type === 'merge') at.push(s.wave);
      for (const [id, x, y] of last) { const g = s.gulps.find((q) => q.id === id); if (g && !at.length) assert.ok(Math.hypot(g.x - x, g.y - y) < 2, 'slowly'); }
      last = s.gulps.map((g) => [g.id, g.x, g.y]);
      for (const g of s.gulps) assert.ok(g.x > 0 && g.x < s.W && g.y > 0 && g.y < s.H);
      for (const a of s.ants) if (a.tummy) assert.ok(s.gulps.includes(a.tummy));
    });
    assert.equal(s.phase, 'won');
    assert.equal(at.length, 2, 'two merges');
    assert.equal(s.gulps.length, 1);
    assert.ok(at[0] >= 2, `not straight away (${at})`);
  }
});

test('Black Hole Waltz: they wait while you build, and the fullest one stays put most', () => {
  const s = only(R.newRound(WALTZ), [['worker', 1, 1]], 999), before = JSON.stringify(s.gulps);
  for (let k = 0; k < 300; k++) R.step(s, 1 / 30);
  assert.equal(JSON.stringify(s.gulps), before);
  s.gulps[0].mass = 20;
  const from = s.gulps.map((g) => ({ x: g.x, y: g.y }));
  R.sendWave(s);
  for (let k = 0; k < 300; k++) R.step(s, 1 / 30);
  const moved = s.gulps.map((g, i) => Math.hypot(g.x - from[i].x, g.y - from[i].y));
  assert.ok(moved[0] < moved[1] && moved[0] < moved[2]);
});
