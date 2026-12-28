import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { ARC1 } from '../js/antlab/arc1.js';
import { castNet, KNIGHT_REST } from '../js/antlab/truce.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const level = (name) => R.LEVELS.findIndex((L) => L.name === name);
const DAWN = level('Fine Print at Dawn'), FENCE = level('The Meadow Fence'), OVER = level('Honeycomb Overpass'), AUDIT = level('The Sticky Audit');
const ALL = [DAWN, FENCE, OVER, AUDIT];
const round = (i) => R.newRound(i, { flipX: false, flipY: false });
const at = (s, a) => R.antAt(s, a);
/** Run until something's true (or give up), collecting events. */
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && s.phase === 'wave' && !until(ev); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
/** Send this wave with just n bees in it. */
const bees = (s, wave, n = 1) => { s.wave = wave - 1; R.sendWave(s); s.queue = Array.from({ length: n }, (_, i) => ({ kind: 'bee', at: i * 0.3 })); R.step(s, 1 / 30); R.takeEvents(s); return s.ants[0]; };
const play = (i, seed, only) => {
  const s = R.newRound(i, { seed, tall: seed % 2 === 0 });
  if (only) s.level = { ...s.level, only: s.level.only.filter(only) };
  while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); run(s, 900); }
  return s;
};

test('The Wax Tax starts right after The Ant King, in the story\'s order, and moves nobody\'s stars', () => {
  assert.deepEqual(ALL.map((i) => R.pageOf(i) + 1), [123, 124, 125, 126]);
  assert.deepEqual(ARC1.map((L) => L.name), ['Fine Print at Dawn', 'The Meadow Fence', 'Honeycomb Overpass', 'The Sticky Audit']);
  assert.equal(R.NESTS.at(-1), 121, 'The Ant King\'s Throne is still page 122');
});

test('dawn: wet bees walk; dry ones fly in, and walk home with a candy', () => {
  const s = round(DAWN);
  const wet = bees(s, 1);
  assert.ok(!R.inAir(wet) && !R.aloft(wet));
  const s2 = round(DAWN), dry = bees(s2, 3);
  assert.ok(R.inAir(dry) && R.aloft(dry), 'flying');
  run(s2, 60, () => dry.carry);
  assert.equal(dry.carry, 1);
  assert.ok(!R.inAir(dry), 'too heavy to fly');
  const p = at(s2, dry);
  R.step(s2, 1 / 30);
  assert.ok(Math.hypot(at(s2, dry).x - p.x, at(s2, dry).y - p.y) < 8, 'no jumping about');
});

test('a flying bee is over the splashes, spinners and caramel; on foot it is not', () => {
  for (const [wave, slow] of [[1, true], [3, false]]) {
    const s = round(DAWN); s.sugar = 999; s.level = { ...s.level, only: ['caramel', 'spinner'] };
    assert.ok(R.build(s, 'caramel', 5, 5)); assert.ok(R.build(s, 'spinner', 5, 6));
    const a = bees(s, wave); a.hp = a.max = 1e6;
    let slowed = false;
    run(s, 14, () => { slowed ||= a.slow < 1; return a.dir < 0; });
    assert.equal(slowed, slow);
    assert.equal(a.hp < a.max, slow);
  }
});

test('ant knights stop a walking bee and bonk it, then need a rest; the bee still gets past', () => {
  const s = round(DAWN); s.sugar = 999;
  const t = R.build(s, 'guard', 5, 5);
  assert.equal(t.knights.length, 2);
  const a = bees(s, 1); a.hp = a.max = 1e6;
  const ev = run(s, 40, () => a.held);
  assert.ok(a.held);
  const d = a.d;
  run(s, 1); assert.equal(a.d, d, 'it can\'t go anywhere');
  assert.ok(a.hp < a.max);
  run(s, 60, () => a.dir < 0);
  assert.equal(a.dir, -1, 'got to the basket in the end');
  assert.ok(KNIGHT_REST > 0 && ev.length);
  // Sell the guardhouse in the middle of it: the bee's free.
  const s2 = round(DAWN); s2.sugar = 999;
  const g = R.build(s2, 'guard', 5, 5), b = bees(s2, 1); b.hp = b.max = 1e6;
  run(s2, 40, () => b.held); R.sell(s2, g); const d2 = b.d; run(s2, 1);
  assert.ok(b.d > d2);
});

test('knights can\'t reach a bee in the air', () => {
  const s = round(DAWN); s.sugar = 999; R.build(s, 'guard', 5, 5);
  const a = bees(s, 3); a.hp = a.max = 1e6;
  let held = false;
  run(s, 60, () => { held ||= a.held; return a.dir < 0; });
  assert.equal(held, false);
});

test('the garden wall: only the gate is open on the ground, nothing builds on it, and bees go over it', () => {
  for (const [tall, seed] of [[false, 1], [true, 2], [false, 3], [true, 4]]) {
    const s = R.newRound(FENCE, { tall, seed });
    assert.equal(s.wall.length, 9);
    for (const [c, r] of s.wall) {
      assert.ok(!R.canBuildHere(s, c, r, 'net') && !s.path.keys.has(`${c},${r}`));
      assert.ok(!s.rockList.some((p) => p[0] === c && p[1] === r));
    }
    const a = bees(s, 1);
    assert.ok(R.isAir(s, a) && R.inAir(a));
    let over = false;
    run(s, 40, () => { const [c, r] = R.cellAt(at(s, a).x, at(s, a).y); over ||= s.wall.some((p) => p[0] === c && p[1] === r); return a.dir < 0; });
    assert.ok(over, 'right over the top');
    assert.ok(R.inAir(a), 'and home again by air');
  }
});

test('a pollen net pulls bees down to the path for a bit, once each way', () => {
  const s = round(FENCE), a = bees(s, 1, 2); a.hp = a.max = 1e6;
  s.sugar = 999;
  const t = R.build(s, 'net', 5, 3);
  run(s, 20, (ev) => ev.some((e) => e.type === 'net'));
  assert.ok(!R.inAir(a) && !R.isAir(s, a), 'on the ground, on the path');
  assert.equal(a.netted, 1);
  run(s, 1);
  const [c, r] = R.cellAt(at(s, a).x, at(s, a).y);
  assert.ok(s.path.keys.has(`${c},${r}`));
  const ev = run(s, 20, (e) => e.some((x) => x.type === 'takeOff'));
  assert.ok(ev.some((x) => x.type === 'takeOff'));
  assert.ok(R.inAir(a) && R.isAir(s, a), 'off it goes again');
  run(s, 120, () => a.dir < 0);
  assert.equal(a.dir, -1, 'never stuck in nets for ever');
  // Better nets catch more, for longer.
  assert.ok(R.towerStats('net', 3).catch > R.towerStats('net', 1).catch && R.towerStats('net', 3).down > R.towerStats('net', 1).down);
  assert.equal(typeof castNet, 'function');
});

test('a fair player wins them all, with candy to spare; over the wall, nets are what does it', () => {
  for (const i of ALL) for (const seed of [1, 2]) {
    const s = play(i, seed);
    assert.equal(s.phase, 'won', `${R.LEVELS[i].name} seed ${seed}`);
    assert.ok(R.summary(s).stars >= 2, `${R.LEVELS[i].name}: ${s.stolen} lost`);
  }
  assert.ok(play(FENCE, 1, (k) => k !== 'net').stolen > play(FENCE, 1).stolen + 3);
});

test('with no towers the bees take it all, and nothing gets stuck', () => {
  for (const i of ALL) { const s = R.newRound(i, { seed: 5 }); while (s.phase === 'build') { R.sendWave(s); run(s, 400); } assert.equal(s.phase, 'lost'); }
});

test('it all draws cleanly', () => {
  const ctx = fakeCtx(), scene = createScene();
  for (const i of ALL) for (const tall of [false, true]) {
    const s = R.newRound(i, { tall, seed: 7 }); s.sugar = 999;
    R.bestSpots(s).slice(0, 9).forEach((p, k) => { const t = R.build(s, s.level.only[k % s.level.only.length], p.c, p.r); if (k > 4 && t) R.upgrade(s, t); });
    s.wave = 3; R.sendWave(s);
    for (let k = 0; k < 900; k++) {
      R.step(s, 1 / 30);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 30);
      if (k % 6 === 0) scene.draw(ctx, s, tall ? 390 : 1280, tall ? 844 : 760, k * 33);
    }
  }
  assert.deepEqual(ctx.__bad, []);
});

test('the overpass: bees go along the bridges, ants underneath, and a net drops a bee to the path below', () => {
  for (const [tall, seed] of [[false, 1], [true, 2]]) {
    const s = R.newRound(OVER, { tall, seed });
    assert.equal(s.hills.length, 2); assert.equal(s.baskets.length, 1);
    const bridge = s.path.routes.findIndex((rt) => rt.comb), rt = s.path.routes[bridge];
    assert.ok(rt.cells.some((c) => s.path.keys.has(c.join())), 'it crosses over the path');
    const a = bees(s, 2);
    assert.equal(a.route, bridge); assert.ok(R.inAir(a));
    s.queue = [{ kind: 'worker', at: 0 }]; R.step(s, 1 / 30);
    const w = s.ants.find((o) => o.kind === 'worker');
    assert.ok(!R.isAir(s, w), 'ants stay on the ground');
  }
  const s = round(OVER), a = bees(s, 2); a.hp = 1e6; s.sugar = 999;
  assert.ok(R.build(s, 'net', 5, 3));
  run(s, 20, () => !R.inAir(a));
  assert.ok(!R.isAir(s, a));
  const ev = run(s, 20, (e) => e.some((x) => x.type === 'takeOff'));
  assert.ok(ev.some((x) => x.type === 'takeOff') && s.path.routes[a.route].comb, 'back up on the bridge');
});

test('the audit: after wave 4 the candy moves, towers in the way are paid back, and the rest stay', () => {
  for (const [tall, seed] of [[false, 1], [true, 2], [false, 5]]) {
    const s = R.newRound(AUDIT, { tall, seed }); s.sugar = 5000;
    for (const p of R.bestSpots(s)) R.build(s, s.towers.length % 9 ? 'lollipop' : 'guard', p.c, p.r); // (towers all over it)
    const was = s.basket, sugar = s.sugar, n = s.towers.length;
    s.wave = 3; R.sendWave(s); s.queue = [];
    const ev = run(s, 5);
    assert.ok(ev.some((e) => e.type === 'candyMoved'));
    assert.notDeepEqual(s.basket, was); assert.deepEqual(s.baskets, [s.basket]);
    const back = ev.filter((e) => e.type === 'bumped');
    assert.equal(s.towers.length, n - back.length);
    assert.ok(back.length && s.sugar >= sugar + back.reduce((m, e) => m + e.sugar, 0));
    for (const t of s.towers) assert.ok(!s.path.keys.has(`${t.c},${t.r}`));
    for (const [c, r] of s.path.cells) assert.ok(c >= 0 && r >= 0 && c < s.cols && r < s.rows && !R.isRock(s, c, r));
  }
});

test('Judge Hornet stamps grass while everyone waits, and popping him rubs it all off', () => {
  const s = round(AUDIT); s.wave = 3; R.sendWave(s);
  s.queue = [{ kind: 'judge', at: 0 }, { kind: 'bee', at: 1e9 }];
  run(s, 1);
  const j = s.ants[0]; j.hp = 1e6;
  run(s, 20, () => j.stamping);
  assert.equal(s.stamps.length, 1);
  const [c, r] = s.stamps[0], t0 = s.waveT;
  assert.ok(!R.canBuildHere(s, c, r));
  run(s, 0.5); assert.equal(s.waveT, t0, 'nobody else sets off');
  run(s, 60, () => s.stamps.length >= 3);
  assert.ok(s.stamps.length <= 5);
  j.shield = 0; R.hurtAnt(s, j, 1e9);
  assert.deepEqual(s.stamps, []); assert.ok(R.canBuildHere(s, c, r));
});

test('the boombox slows bees (even flying ones) and sends one to sleep, once each way', () => {
  const s = round(AUDIT); s.sugar = 999;
  assert.ok(R.build(s, 'boombox', 4, 3));
  const a = bees(s, 1); a.hp = 1e6;
  let slow = 1;
  const ev = run(s, 30, () => { slow = Math.min(slow, a.lull ?? 1); return a.nap; });
  assert.ok(slow < 0.7 && ev.some((e) => e.type === 'nap'));
  const d = a.d; run(s, 1); assert.equal(a.d, d, 'fast asleep');
  const more = run(s, 60, () => a.dir < 0);
  assert.equal(a.dir, -1); assert.ok(!more.some((e) => e.type === 'nap'));
});
