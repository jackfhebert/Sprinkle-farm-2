import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/robotlab/round.js';
import { createScene, drawRobot, drawCookie, drawCardIcon } from '../js/robotlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const S = { op: 'step' }, L = { op: 'left' }, Rt = { op: 'right' }, J = { op: 'jump' };
const rep = (n, ...body) => ({ op: 'repeat', n, body });

test('every level parses: one robot, one charger, cookies on floor', () => {
  for (const lv of R.LEVELS) {
    const b = R.parse(lv);
    assert.ok(b.start, lv.name);
    assert.ok(b.charger, lv.name);
    for (const k of b.cookies) assert.ok(!b.rocks.has(k) && !b.puddles.has(k), lv.name);
    assert.ok(lv.par <= lv.max, lv.name);
    assert.ok(lv.say.length < 50, `${lv.name} says something short`);
  }
});

test('every level\'s solution works, at par', () => {
  for (const lv of R.LEVELS) {
    const res = R.run(lv, lv.solution);
    assert.equal(res.why, 'home', lv.name);
    assert.equal(R.cardCount(lv.solution), lv.par, lv.name);
    assert.equal(R.stars(lv, lv.solution, res), 3, lv.name);
    for (const c of lv.solution) assert.ok(lv.tools.includes(c.op), `${lv.name} uses its own cards`);
  }
});

test('par is the fewest cards that can do it', () => {
  for (const lv of R.LEVELS) {
    const best = R.fewestCards(lv);
    assert.equal(best.n, lv.par, lv.name);
    assert.equal(R.run(lv, best.prog).why, 'home', lv.name);
  }
});

test('how a run can end', () => {
  const [first, corner, cookie, hop] = R.LEVELS;
  assert.equal(R.run(first, [S, S]).why, 'short');
  assert.equal(R.run(first, [S, S, S, S, S]).why, 'home', 'it stops on the charger');
  assert.equal(R.run(first, [L, S, S]).why, 'bump', 'off the top edge');
  assert.equal(R.run(corner, [S, S]).why, 'bump', 'into a rock');
  assert.equal(R.run(cookie, [Rt, Rt, S]).why, 'bump');
  const res = R.run(hop, [S, S]);
  assert.equal(res.why, 'splash');
  assert.equal(res.frames.at(-1).event, 'splash');
  // Missing the cookie: reach the charger, cookies left.
  const skip = { ...cookie, map: ['>c..', '....', 'C...'] };
  const r2 = R.run(skip, [Rt, S, S]);
  assert.equal(r2.why, 'cookies');
  assert.equal(r2.left, 1);
});

test('a bump frame says where it bumped and the robot stays put', () => {
  const res = R.run(R.LEVELS[1], [S, S]);
  const f = res.frames.at(-1);
  assert.equal(f.event, 'bump');
  assert.deepEqual([f.x, f.y], [1, 0]);
  assert.deepEqual(f.to, { x: 2, y: 0 });
});

test('jumps clear puddles but not rocks', () => {
  const lv = { ...R.LEVELS[3], map: ['>#..C'] };
  assert.equal(R.run(lv, [J]).why, 'bump');
  assert.equal(R.run(R.LEVELS[3], [S, J, S]).why, 'home');
});

test('repeats: compile, count and the card each move came from', () => {
  const prog = [S, rep(3, S, Rt), L];
  assert.equal(R.cardCount(prog), 5);
  const moves = R.compile(prog);
  assert.equal(moves.length, 1 + 6 + 1);
  assert.deepEqual(moves[1].at, [1, 0]);
  assert.deepEqual(moves[2].at, [1, 1]);
  assert.deepEqual(moves.at(-1).at, [2]);
  assert.equal(R.compile([rep(6, rep(6, S))]).length <= R.MAX_ACTIONS, true);
});

test('adding, taking and cycling cards', () => {
  const lv = R.LEVELS[4]; // max 3, has repeat
  let p = R.addCard(lv, [], 'repeat');
  assert.deepEqual(p, [{ op: 'repeat', n: 2, body: [] }]);
  p = R.addCard(lv, p, 'step', 0);
  assert.deepEqual(p[0].body, [S]);
  assert.equal(R.addCard(lv, p, 'repeat', 0), p, 'no repeat in a repeat');
  p = R.addCard(lv, p, 'step');
  assert.equal(R.cardCount(p), 3);
  assert.equal(R.addCard(lv, p, 'step'), p, 'full');
  assert.equal(R.addCard(R.LEVELS[0], [], 'jump').length, 0, 'not a card this level has');
  p = R.removeCard(p, [0, 0]);
  assert.deepEqual(p[0].body, []);
  p = R.removeCard(p, [0]);
  assert.deepEqual(p, [S]);
  let q = [rep(2, S)];
  for (let i = 0; i < 4; i++) q = R.cycleRepeat(q, 0);
  assert.equal(q[0].n, R.REPEAT_MAX);
  assert.equal(R.cycleRepeat(q, 0)[0].n, R.REPEAT_MIN);
});

test('stars: 3 at par, 2 a little over, 1 for any win, 0 for no win', () => {
  const lv = R.LEVELS[0];
  const won = { won: true };
  assert.equal(R.stars(lv, [S, S, S], won), 3);
  assert.equal(R.stars(lv, Array(6).fill(S), won), 2);
  assert.equal(R.stars({ ...lv, par: 1 }, Array(6).fill(S), won), 1);
  assert.equal(R.stars(lv, [S], { won: false }), 0);
});

test('the scene plays a whole run and draws cleanly', () => {
  const ctx = fakeCtx();
  const scene = createScene();
  for (const lv of R.LEVELS) {
    scene.reset(lv);
    const res = R.run(lv, lv.solution);
    scene.draw(ctx, lv, 900, 700, 0);
    for (const f of res.frames) {
      scene.play(f);
      for (let i = 0; i < 4; i++) { scene.update(0.15); scene.draw(ctx, lv, 900, 700, i * 100); }
      assert.equal(scene.moving, false);
    }
    assert.deepEqual([scene.pose.x, scene.pose.y], [res.x, res.y]);
  }
  for (const [lv, prog] of [[R.LEVELS[1], [S, S]], [R.LEVELS[3], [S, S]]]) {
    scene.reset(lv);
    for (const f of R.run(lv, prog).frames) { scene.play(f); scene.update(0.3); scene.draw(ctx, lv, 400, 800, 0); scene.update(0.3); scene.draw(ctx, lv, 400, 800, 0); }
  }
  for (const op of R.OPS) drawCardIcon(ctx, op, 20, 20, 2);
  for (let d = 0; d < 4; d++) drawRobot(ctx, 50, 50, 1, d, d, { lift: 10, dizzy: d === 1, sticky: d === 2, happy: d === 3 ? 1 : 0 });
  drawCookie(ctx, 10, 10, 15, 1);
  assert.deepEqual(ctx.__bad, []);
});
