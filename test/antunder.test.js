import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { createScene } from '../js/antlab/scene.js';
import { makeTilt } from '../js/antlab/tilt.js';
import { standingAnt, thing, TALL, TIP_SECS } from '../js/antlab/under.js';
import { fakeCtx } from './fake-ctx.js';

const byName = (name) => R.LEVELS.findIndex((L) => L.name === name);
const TIPPING = byName('The Tipping'), OPEN = byName('No Path At All');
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

test('a fair player wins both levels, and doing nothing loses', () => {
  for (const i of [TIPPING, OPEN]) {
    for (const opts of [{ seed: 1 }, { seed: 2, tall: true }]) {
      const s = R.newRound(i, opts);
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
  assert.deepEqual(ctx.__bad, []);
});
