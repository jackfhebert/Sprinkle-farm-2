// Sugar Ants in space: round worlds (a ball and a donut).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { delta, gap, makeGlobe, widthAt } from '../js/antlab/globe.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const byName = (n) => R.LEVELS.findIndex((L) => L.name === n);
const MOON = byName('Gumball Moon'), DONUT = byName('The Donut');
const WORLDS = [MOON, DONUT], T = R.TILE;
const mid = (c, r) => ({ x: (c + 0.5) * T, y: (r + 0.5) * T });
const PAD = { top: 70, bottom: 130 };
const run = (s, secs = 400) => { for (let k = 0; k < 30 * secs && s.phase === 'wave'; k++) R.step(s, 1 / 30); };

test('the round worlds come after Lift-Off, and fit any screen the same way', () => {
  assert.deepEqual(WORLDS, [100, 101]);
  for (const i of WORLDS) {
    const a = R.newRound(i, { tall: true, seed: 4 }), b = R.newRound(i);
    assert.deepEqual([a.cols, a.rows, a.tall], [b.cols, b.rows, false]);
    assert.deepEqual(a.rockList, b.rockList);
    assert.equal(a.rockList.length, a.level.things.length);
  }
});

test('the edges join up: sideways on the ball, both ways on the donut', () => {
  const m = R.newRound(MOON), d = R.newRound(DONUT);
  assert.ok(gap(m, mid(0, 3), mid(21, 3)) <= T + 0.01);
  assert.ok(gap(m, mid(5, 0), mid(5, 6)) > T * 5, 'not over the poles');
  assert.ok(gap(d, mid(5, 0), mid(5, 7)) <= T + 0.01, 'through the hole');
  assert.equal(delta(d, mid(21, 7), mid(0, 0)).dx, T);
  assert.ok(widthAt(d, 0) < 0.7 && widthAt(d, d.H / 2) > 1.3, 'narrow in the hole, wide outside');
});

test('a tap lands on the tile you can see, whichever way it is turned', () => {
  for (const i of WORLDS) for (const [W, H] of [[1280, 800], [390, 844]]) for (const yaw of [0, 2, 5]) for (const pitch of [-0.6, 0.35, 0.85]) {
    const s = R.newRound(i), v = makeGlobe(s, W, H, PAD, yaw, pitch);
    let seen = 0;
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
      const p = mid(c, r);
      if (!v.seen(p.x, p.y)) continue;
      const q = v.project(p.x, p.y);
      if (q.n.z < 0.12) continue; // (right on the edge)
      seen++;
      const g = v.unproject(q.x, q.y);
      assert.deepEqual(R.cellAt(g.x, g.y), [c, r]);
    }
    assert.ok(seen > s.cols * s.rows * 0.25, `${seen} tiles in sight`);
    assert.equal(v.unproject(2, 2), null, 'only sky up there');
  }
});

test('ants go both ways round the moon, until one way is longer', () => {
  const sides = (s) => {
    s.level = { ...s.level, tough: 50, waves: [[['worker', 12, 0.1, 0]], []] };
    R.sendWave(s);
    for (let k = 0; k < 30 * 6; k++) R.step(s, 1 / 30);
    return s.ants.map((a) => Math.sign(delta(s, s.hill, a).dx));
  };
  const open = R.newRound(MOON);
  open.rockList = []; open.rocks = new Set();
  assert.equal(R.openTrails(open).length, 2, 'both ways are shown');
  const both = sides(open);
  assert.ok(both.includes(1) && both.includes(-1));
  const s = R.newRound(MOON);
  s.rockList = []; s.rocks = new Set(); s.sugar = 999;
  for (let r = 0; r < 7; r++) assert.ok(R.build(s, 'wafer', 5, r));
  assert.ok(sides(s).every((d) => d === -1), 'all the other way now');
});

test('ants keep the same pace all over, and pop out on the other side of the edge', () => {
  for (const i of WORLDS) {
    const s = R.newRound(i);
    s.level = { ...s.level, tough: 99, waves: [[['worker', 1, 1, 0]], []] };
    R.sendWave(s); R.step(s, 1 / 60);
    const a = s.ants[0];
    let was = { x: a.x, y: a.y };
    while (a.dir > 0 && s.time < 120) {
      R.step(s, 1 / 60);
      assert.ok(a.x >= 0 && a.x < s.W && a.y >= 0 && a.y < s.H);
      assert.ok(gap(s, was, a) < R.ANTS.worker.speed / 60 + 0.8, 'no jumps');
      was = { x: a.x, y: a.y };
    }
    assert.equal(a.dir, -1, 'it got to the basket');
    run(s);
    assert.equal(s.stolen, 1, 'and home');
  }
});

test('towers hit ants across the join', () => {
  const s = R.newRound(DONUT);
  s.rockList = []; s.rocks = new Set(); s.sugar = 999;
  for (const [kind, c, r] of [['lollipop', 21, 0], ['fizzer', 21, 7], ['cannon', 20, 0]]) assert.ok(R.build(s, kind, c, r));
  s.level = { ...s.level, waves: [[['worker', 1, 1, 0]], []], tough: 1 };
  R.sendWave(s); run(s, 30);
  assert.equal(s.stats.popped, 1);
  assert.equal(s.stolen, 0);
});

// (The real levels are tuned for players who spend mid-wave; the simple robot plays gentle ones.)
test('the robot wins gentle versions of both, with stars', () => {
  for (const i of WORLDS) {
    const s = R.newRound(i, { seed: 3 });
    s.level = { ...s.level, tough: 0.9 };
    while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); run(s); R.takeEvents(s); }
    assert.equal(s.phase, 'won', s.level.name);
    assert.ok(R.summary(s).stars >= 2);
  }
});

test('they draw without trouble from every side, and drag round', () => {
  for (const i of WORLDS) for (const [W, H] of [[1280, 800], [390, 844]]) {
    const ctx = fakeCtx(), s = R.newRound(i), scene = createScene();
    scene.reset(); scene.picked = 'lollipop'; scene.hover = { c: 11, r: 2 };
    s.sugar = 400; R.autoBuild(s); s.wave = 8; R.sendWave(s);
    for (let k = 0; k < 24; k++) {
      for (let n = 0; n < 20; n++) R.step(s, 1 / 30);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.selected = s.towers[k % s.towers.length] ?? null;
      scene.update(0.3); scene.draw(ctx, s, W, H, k * 300, PAD);
      const yaw = scene.yaw; scene.drag(-60, k % 2 ? 90 : -40);
      assert.ok(scene.yaw > yaw, 'dragging left turns it left');
    }
    assert.deepEqual(ctx.__bad, []);
  }
});
