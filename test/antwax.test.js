import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { ARC1 } from '../js/antlab/arc1.js';
import { castNet, KNIGHT_REST } from '../js/antlab/truce.js';
import { pushStamper, sendDecoy, DECOY_COST, FEE_FAST } from '../js/antlab/tribunal.js';
import { courierAt } from '../js/antlab/pollen.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const level = (name) => R.LEVELS.findIndex((L) => L.name === name);
const DAWN = level('Fine Print at Dawn'), FENCE = level('The Meadow Fence'), OVER = level('Honeycomb Overpass'), AUDIT = level('The Sticky Audit'), WIND = level('Pollen Crosswind'), TWICE = level('Double-Signed Contract'), ALLEY = level('Tether Alley'), STEPS = level('The Wax Courthouse Steps'), NIGHT = level('Night Audit'), GAMBIT = level('Repo-Man\'s Gambit'), TRIAL = level('The Royal Comb Tribunal');
const ALL = [DAWN, FENCE, OVER, AUDIT, WIND, TWICE, ALLEY, STEPS, NIGHT, GAMBIT, TRIAL];
const round = (i) => R.newRound(i, { flipX: false, flipY: false });
const at = (s, a) => R.antAt(s, a);
/** Run until something's true (or give up), collecting events. */
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && s.phase === 'wave' && !until(ev); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
/** Send this wave with just n bees in it. */
const bees = (s, wave, n = 1) => { s.wave = wave - 1; R.sendWave(s); s.queue = Array.from({ length: n }, (_, i) => ({ kind: 'bee', at: i * 0.3 })); R.step(s, 1 / 30); R.takeEvents(s); return s.ants[0]; };
const play = (i, seed, only) => {
  const s = R.newRound(i, { seed, tall: seed % 2 === 0 });
  if (only) s.level = { ...s.level, only: s.level.only.filter(only) };
  // (and, where there are decoys, it sends one when a few bees get close)
  const close = () => { if (s.level.decoys && s.ants.filter((a) => a.dir > 0 && a.d > R.routeLength(s, a) * 0.6).length >= 3) sendDecoy(s); return false; };
  while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); run(s, 900, close); }
  return s;
};

test('The Wax Tax starts right after The Ant King, in the story\'s order, and moves nobody\'s stars', () => {
  assert.deepEqual(ALL.map((i) => R.pageOf(i) + 1), ALL.map((_, k) => 123 + k));
  assert.deepEqual(ARC1.map((L) => L.name), ['Fine Print at Dawn', 'The Meadow Fence', 'Honeycomb Overpass', 'The Sticky Audit', 'Pollen Crosswind', 'Double-Signed Contract', 'Tether Alley', 'The Wax Courthouse Steps', 'Night Audit', 'Repo-Man\'s Gambit', 'The Royal Comb Tribunal']);
  assert.deepEqual(R.NESTS.slice(0, 48), [111, 117, 118, 119, 120, 121, 133, 134, 135, 136, 148, 149, 150, 151, 163, 164, 165, 166, 167, 179, 180, 181, 182, 194, 195, 196, 208, 209, 210, 211, 212, 224, 225, 226, 227, 239, 240, 241, 242, 254, 255, 256, 257, 258, 270, 271, 272, 273], 'The Ant King\'s Throne is still page 122');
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

/** Just this one on the board. */
const lone = (s, kind, wave = 1) => { s.wave = wave - 1; R.sendWave(s); s.queue = [{ kind, at: 0 }, { kind: 'bee', at: 1e9 }]; R.step(s, 1 / 30); R.takeEvents(s); return s.ants[0]; };

test('pollen makes towers sneeze (half speed), drifts with the wind, and a fan clears it', () => {
  const s = round(WIND); s.sugar = 999;
  const t = R.build(s, 'lollipop', 2, 3), a = lone(s, 'bomber'); a.hp = 1e6;
  run(s, 10, () => s.dust.length);
  const d = s.dust[0], y = d.y; assert.ok(d);
  run(s, 1); assert.notEqual(d.y, y);
  const shots = (dust) => { t.cool = 0; let n = 0; for (let i = 0; i < 300; i++) { a.d = 100; a.shake = -99; s.dust = dust ? [{ x: t.x, y: t.y, t: 9, seed: 1 }] : []; R.step(s, 1 / 30); n += R.takeEvents(s).filter((e) => e.type === 'shoot').length; } return n; };
  const clear = shots(false), sneezy = shots(true);
  assert.ok(sneezy >= 4 && sneezy < clear * 0.65, `${sneezy} of ${clear}`);
  assert.ok(R.build(s, 'fan', 2, 2)); s.dust = [{ x: t.x, y: t.y, t: 9, seed: 1 }];
  a.d = 0;
  const ev = run(s, 4, (e) => e.some((x) => x.type === 'swept'));
  assert.ok(ev.some((x) => x.type === 'swept')); assert.equal(s.dust.length, 0);
});

test('wax armour: keeps it on foot and soaks up hits, until fizz or a Sun-Lamp gets it off', () => {
  const s = round(WIND), a = lone(s, 'drone'), wax = a.wax, hp = a.hp;
  assert.ok(wax > 0 && !R.inAir(a));
  R.hurtAnt(s, a, 5);
  assert.equal(a.hp, hp); assert.ok(a.wax > wax - 2);
  s.sugar = 999; assert.ok(R.build(s, 'lamp', 2, 3));
  const ev = run(s, 20, () => !a.wax);
  assert.ok(ev.some((e) => e.type === 'waxOff')); assert.equal(a.hp, hp, 'the lamp only warms the wax');
  assert.ok(R.inAir(a), 'light enough to fly');
  R.hurtAnt(s, a, 5); assert.equal(a.hp, hp - 5);
  // Fizz.
  const s2 = round(WIND); s2.sugar = 999; assert.ok(R.build(s2, 'fizzer', 2, 3));
  const b = lone(s2, 'drone'), ev2 = run(s2, 30, () => !b.wax || b.dir < 0);
  assert.ok(ev2.some((e) => e.type === 'fizz' && e.n)); assert.ok(b.wax < wax * 0.8);
});

test('couriers: the trail is kept clear, a bump sends one back, and a stamp cancels bees', () => {
  for (const [tall, seed] of [[false, 1], [true, 2], [false, 3]]) {
    const s = R.newRound(TWICE, { tall, seed });
    for (const k of s.mail.keys) { const [c, r] = k.split(',').map(Number); assert.ok(!R.canBuildHere(s, c, r, 'net') && !s.rockList.some((p) => p.join() === k) && c >= 0 && r >= 0 && c < s.cols && r < s.rows); }
  }
  const s = round(TWICE), a = lone(s, 'bee'); a.hp = 1e6;
  assert.equal(s.mail.out.length, 2);
  // Out of everybody's way, it gets there.
  const ev = []; for (let i = 0; i < 30 * 40 && !s.mail.posted; i++) { a.d = 0; a.hp = 1e6; R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.equal(s.mail.posted, 1);
  assert.ok(ev.some((e) => e.type === 'cancelled') && !s.ants.includes(a), 'and off goes the bee');
  // In the way, it's bumped back to the door, and tries again.
  const s2 = round(TWICE), b = lone(s2, 'bee'); b.hp = 1e6;
  const hold2 = () => { const [x, y] = [9.5 * R.TILE, 4.5 * R.TILE]; let best = 0; for (let d = 0; d < 900; d += 4) { const p = R.pointAt(s2, d, b.route), q = R.pointAt(s2, best, b.route); if (Math.hypot(p.x - x, p.y - y) < Math.hypot(q.x - x, q.y - y)) best = d; } return best; };
  b.route = 0; const spot = hold2(); let bumped = 0;
  for (let i = 0; i < 30 * 40; i++) { b.d = spot; R.step(s2, 1 / 30); bumped += R.takeEvents(s2).filter((e) => e.type === 'bumpedMail').length; }
  assert.ok(bumped >= 2); assert.equal(s2.mail.posted, 0); assert.equal(s2.mail.out.length, 2, 'nobody is lost');
});

test('tow bees: they keep together and share one chest; pop one and the other wobbles on with it', () => {
  const s = round(ALLEY), a = lone(s, 'tow'), b = s.ants[1];
  assert.equal(s.ants.length, 2); assert.equal(a.tow, b.tow);
  a.hp = b.hp = 1e6;
  run(s, 3, () => { a.nap = 1; return false; }); // one nods off, so the other waits
  assert.ok(Math.abs(a.d - b.d) < 8);
  a.nap = 0;
  run(s, 90, () => a.carry || b.carry); run(s, 0.3);
  assert.equal(a.carry + b.carry, 3); assert.equal(s.candies, R.CANDIES - 3);
  const [full, other] = a.carry ? [a, b] : [b, a];
  R.hurtAnt(s, full, 1e7);
  assert.equal(other.carry, 3); assert.equal(s.loose.length, 0);
  const d = other.d; run(s, 1); const slow = d - other.d;
  assert.ok(slow > 5 && slow < 32, `${slow}`);
  R.hurtAnt(s, other, 1e7);
  assert.equal(s.loose[0].n, 3, 'dropped at last');
});

test('snippers go for the strings: the chest drops, and they are two ordinary bees', () => {
  const s = round(ALLEY); s.sugar = 999;
  assert.ok(R.build(s, 'snipper', 2, 2));
  const a = lone(s, 'tow'), b = s.ants[1]; a.hp = b.hp = 1e6;
  const ev = run(s, 20, () => !a.tow);
  assert.ok(ev.some((e) => e.type === 'snip' && e.string)); assert.ok(!b.tow);
  run(s, 90, () => a.carry && b.carry);
  assert.equal(a.carry + b.carry, 2);
});

test('the courthouse steps: no flying, and a Wax Shield bounces each bee back once each way', () => {
  for (const tall of [false, true]) {
    const s = R.newRound(STEPS, { tall, seed: 3 }); s.sugar = 999;
    const a = lone(s, 'bee'); a.hp = 1e6;
    assert.ok(!R.inAir(a)); assert.equal(s.stairs.size, 5); assert.equal(R.layerAt(s, ...R.cellAt(s.baskets[0].x, s.baskets[0].y)), 3);
    run(s, 6);
    const [c, r] = R.cellAt(a.x, a.y), spot = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([p, q]) => [c + p, r + q]).find(([p, q]) => R.canBuildHere(s, p, q, 'shield'));
    assert.ok(spot && R.build(s, 'shield', ...spot));
    let ev = run(s, 4, (e) => e.some((x) => x.type === 'boing'));
    assert.ok(ev.some((e) => e.type === 'boing')); assert.ok(a.fling);
    ev = run(s, 90, () => a.dir < 0);
    assert.ok(a.dir < 0, 'it still gets there'); assert.ok(!ev.some((e) => e.type === 'boing'), 'just the once on the way up');
  }
});

test('a Receipt Moth is hard to spot without a lantern, takes no candy, and its Late Fee makes bees hurry', () => {
  const shots = (lamp) => {
    const s = round(NIGHT); s.sugar = 999; R.build(s, 'lollipop', 4, 3); if (lamp) R.build(s, 'lantern', 4, 2);
    const a = lone(s, 'moth'); a.hp = 1e6;
    return run(s, 60, (e) => e.some((x) => x.type === 'lateFee')).filter((e) => e.type === 'shoot').length;
  };
  assert.ok(shots(true) > shots(false) + 1);
  const s = round(NIGHT), a = lone(s, 'moth');
  run(s, 90, (e) => e.some((x) => x.type === 'lateFee'));
  assert.ok(s.fee > 0 && !s.ants.includes(a)); assert.equal(s.candies, R.CANDIES);
  const pace = (fee) => { const s2 = round(NIGHT), b = lone(s2, 'bee'); s2.fee = fee; const d = b.d; run(s2, 1); return b.d - d; };
  assert.ok(Math.abs(pace(9) / pace(0) - FEE_FAST) < 0.05);
});

test('ant decoys: they cost sugar, and three bees each go home with nothing', () => {
  const s = round(GAMBIT);
  assert.ok(!sendDecoy(s), 'not between waves');
  s.wave = 0; R.sendWave(s); s.queue = Array.from({ length: 5 }, (_, i) => ({ kind: 'bee', at: i * 0.3, route: 0 }));
  run(s, 6); s.sugar = 50;
  assert.ok(sendDecoy(s)); assert.equal(s.sugar, 50 - DECOY_COST);
  run(s, 20, (e) => e.some((x) => x.type === 'tada'));
  assert.equal(s.ants.filter((a) => a.duped && a.dir < 0 && !a.carry).length, 3);
  assert.equal(s.decoys.length, 0);
  run(s, 200);
  assert.equal(s.stolen, 2, 'only the two it missed got any'); assert.equal(s.phase, 'build');
});

test('the Tribunal: it takes five stamps, a push gets one past the bees, and the last wave waits for them', () => {
  const s = round(TRIAL), a = lone(s, 'bee'); a.hp = 1e6;
  assert.ok(!R.canBuildHere(s, s.throne.c, s.throne.r) && !R.canBuildHere(s, s.bench.c, s.bench.r));
  const c = s.mail.out[0]; run(s, 4);
  const p = courierAt(s, c), d = c.d; assert.equal(pushStamper(s, p.x, p.y), true); assert.equal(pushStamper(s, p.x, p.y), 'tired');
  run(s, 1); assert.ok(c.d - d > 100, 'off it goes');
  // The last wave, with everybody popped and two stamps still to go.
  const s2 = round(TRIAL); s2.wave = s2.waves - 1; s2.mail.posted = 3; R.sendWave(s2); s2.queue = [];
  run(s2, 5); assert.equal(s2.phase, 'wave');
  run(s2, 120); assert.equal(s2.phase, 'won'); assert.equal(s2.mail.posted, 5);
});

test('the Queen Bee hurries her bees, then changes sides when the syrup comes up', () => {
  const s = round(TRIAL), a = lone(s, 'bee'); a.hp = 1e6;
  const ev = run(s, 12); assert.ok(ev.some((e) => e.type === 'royalBuzz') && !ev.some((e) => e.type === 'royalHelp')); assert.equal(a.hp, 1e6);
  const s2 = round(TRIAL), b = lone(s2, 'syrup', TRIAL && 8); b.hp = 1e6;
  assert.ok(s2.royal.ours);
  const ev2 = run(s2, 12); assert.ok(ev2.some((e) => e.type === 'royalHelp') && !ev2.some((e) => e.type === 'royalBuzz')); assert.ok(b.hp < 1e6);
});

test('a Wax Shield by a path: bees (and tow bees, chest and all) bounce back along it, once each way per shield', () => {
  assert.ok(R.LEVELS.filter((L) => L.only?.includes('shield')).length >= 7);
  const put = (s, a) => { const p = R.antAt(s, a), [c, r] = R.cellAt(p.x, p.y), spot = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([u, v]) => [c + u, r + v]).find(([u, v]) => R.canBuildHere(s, u, v, 'shield')); assert.ok(spot && R.build(s, 'shield', ...spot)); };
  for (const [i, kind] of [[OVER, 'bee'], [ALLEY, 'tow'], [GAMBIT, 'bee']]) {
    const s = R.newRound(i, { seed: 3 }); s.sugar = 999; const a = lone(s, kind); a.hp = 1e6; if (a.kind === 'tow') for (const o of s.ants) o.hp = 1e6;
    run(s, 40, () => a.d > 200 && !R.inAir(a)); if (R.inAir(a)) continue;
    put(s, a); const before = a.d, ev = run(s, 0.9, () => false); assert.ok(ev.some((e) => e.type === 'boing'), R.LEVELS[i].name); assert.ok(a.d < before - 40, 'sent back'); assert.equal(a.skip, null);
    if (kind === 'tow') assert.ok(s.ants.length === 2 && Math.abs(s.ants[0].d - s.ants[1].d) < 30, 'both of them');
    const later = run(s, 120, () => a.dir < 0 || !s.ants.includes(a)); assert.ok(a.dir < 0, 'it still gets there'); assert.ok(!later.some((e) => e.type === 'boing'), 'just the once on the way in');
  }
});
