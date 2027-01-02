import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { standingAnt } from '../js/antlab/under.js';
import { fakeCtx } from './fake-ctx.js';

const level = (name) => R.LEVELS.findIndex((L) => L.name === name);
const round = (name, opts = {}) => R.newRound(level(name), { flipX: false, flipY: false, ...opts });
const mid = (c, r) => ({ x: (c + 0.5) * R.TILE, y: (r + 0.5) * R.TILE });
const NEW = ['Endless Horde', 'Night Horde', 'Double Trouble', 'Moon Horde', 'Ants Everywhere!'];
let id = 9000;
const ant = (s, kind, c, r, extra = {}) => { const a = { id: id++, kind, hp: 20, max: 20, d: 0, dir: 1, route: 0, carry: 0, slow: 1, hit: 0, blown: 0, wob: 0, bites: 0, chew: null, rest: 0, shield: 0, age: 5, hx: 0, hy: 0, ...mid(c, r), ...extra }; s.ants.push(a); return a; };
/** A wave with nobody in it (yet). */
const quiet = (s) => { R.sendWave(s); s.queue = [{ kind: 'worker', at: 1e9 }]; s.scouting = false; R.takeEvents(s); return s; };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && s.phase === 'wave' && !until(); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };

test('Into the Anthill keeps its place, and the new hordes come after it', () => {
  assert.equal(R.levelOf(110), level('The Horde'));
  assert.equal(R.levelOf(R.NEST_AT), -1);
  assert.deepEqual(NEW.map((n) => R.pageOf(level(n)) + 1), [113, 114, 115, 116, 117]);
  assert.ok(R.PAGES >= 122); // (the story goes on after these: antwax.test.js)
  assert.deepEqual(R.NESTS.map((p) => R.levelOf(p)), R.NESTS.map(() => -1));
  for (let p = 0; p < R.PAGES; p++) if (!R.NESTS.includes(p) && p < R.CASTLE_AT) assert.equal(R.pageOf(R.levelOf(p)), p);
});

test('every new horde has a way in from every hill, whichever way round it is', () => {
  for (const name of NEW) for (let seed = 1; seed < 7; seed++) for (const tall of [false, true]) {
    const s = R.newRound(level(name), { seed, tall });
    for (let w = 0; w < s.waves; w++) { s.wave = w; s.flow = null; const tr = R.openTrails(s); assert.ok(tr.length && tr.every((t) => !t.shut), `${name} seed ${seed} wave ${w + 1}`); }
    for (const b of s.baskets) assert.ok(!R.isRock(s, ...R.cellAt(b.x, b.y)));
  }
  assert.deepEqual([round('Ants Everywhere!').hills.length, round('Ants Everywhere!').baskets.length], [3, 4]);
  assert.equal(round('Double Trouble').mounds.length, 2);
});

test('a balloon ant floats over towers until its balloon pops', () => {
  const s = quiet(round('Double Trouble'));
  const a = ant(s, 'balloon', 7, 4, { balloon: 5 });
  s.towers = [8, 9, 10].flatMap((c) => [2, 3, 4, 5, 6, 7, 8].map((r) => ({ id: id++, kind: 'wafer', c, r, ...mid(c, r), level: 1, spent: 3, cool: 0, aim: 0 }))).filter((t) => !R.isRock(s, t.c, t.r));
  let over = false;
  run(s, 6, () => { over ||= Boolean(R.towerOn(s, ...R.cellAt(a.x, a.y))); return over; });
  assert.ok(over && R.upHigh(a), 'right over the wall');
  R.hurtAnt(s, a, 4); assert.ok(R.upHigh(a)); assert.equal(a.hp, 20);
  R.hurtAnt(s, a, 4); assert.ok(!R.upHigh(a)); assert.equal(a.hp, 20, 'only the balloon went');
  assert.ok(R.takeEvents(s).some((e) => e.type === 'balloonPop'));
  R.hurtAnt(s, a, 4); assert.equal(a.hp, 16);
});

test('a trench-coat ant was three ants all along', () => {
  const s = quiet(round('Double Trouble'));
  R.hurtAnt(s, ant(s, 'coat', 8, 5), 99);
  assert.deepEqual(s.ants.map((a) => a.kind), ['worker', 'worker', 'worker']);
});

test('a marching band makes everybody near it quicker', () => {
  const far = (band) => {
    const s = quiet(round('Double Trouble'));
    const a = ant(s, 'worker', 6, 4), x = a.x, y = a.y;
    if (band) ant(s, 'band', 6, 5);
    run(s, 1);
    return Math.hypot(a.x - x, a.y - y);
  };
  assert.ok(far(true) > far(false) * 1.25);
});

test('a snowball rolls up small ants, and they all tumble out when it bursts', () => {
  const s = quiet(round('Double Trouble'));
  const b = ant(s, 'snowball', 6, 5);
  const lot = [0, 1].map((i) => ant(s, 'worker', 6, 5, { x: b.x - i * 6 }));
  const carrier = ant(s, 'worker', 6, 5, { carry: 1, dir: -1 }), big = ant(s, 'soldier', 6, 5);
  run(s, 6, () => b.rolled?.length === 2);
  assert.equal(b.rolled.length, 2); assert.equal(b.hp, 20 + 40);
  assert.ok(lot.every((a) => !s.ants.includes(a)));
  assert.ok(s.ants.includes(big) && !b.rolled.includes('soldier')); assert.ok(!b.rolled.includes(carrier));
  const n = s.ants.length;
  R.hurtAnt(s, b, 1000);
  assert.equal(s.ants.length, n - 1 + 2);
});

test('four baskets: they start on the nearest, and go on to the next when it is empty', () => {
  const s = quiet(round('Ants Everywhere!'));
  const sum = () => s.piles.reduce((a, b) => a + b, 0);
  assert.equal(sum(), R.CANDIES);
  const i = 2, b = s.baskets[i], [c, r] = R.cellAt(b.x, b.y);
  s.piles[i] = 1; s.candies = sum();
  const one = ant(s, 'worker', c + 1, r), two = ant(s, 'worker', c + 3, r, { hp: 5 });
  const ev = run(s, 30, () => two.carry);
  assert.ok(one.carry || !s.ants.includes(one) || s.stolen);
  assert.ok(ev.some((e) => e.type === 'emptied'));
  assert.ok(two.carry, 'the second one found another basket');
  assert.equal(s.piles[i], 0); assert.equal(sum(), s.candies);
  R.hurtAnt(s, two, 99);
  s.loose = []; s.candies += 1; run(s, 0.1);
  assert.equal(sum(), s.candies, 'candy that comes back goes in a basket');
});

test('hold out: when the time is up, whatever candy is left is saved', () => {
  for (const name of NEW.slice(1)) {
    const s = round(name);
    s.wave = s.waves - 1;
    R.sendWave(s);
    assert.ok(R.isEndless(s)); assert.equal(R.holdLeft(s), s.level.hold);
    s.endT = s.level.hold - 0.5; s.stolen = 2; s.candies = 7; if (s.piles) s.piles = [3, 2, 1, 1];
    ant(s, 'worker', 8, 5, { carry: 1, dir: -1 });
    run(s, 3);
    assert.equal(s.phase, 'won'); assert.equal(s.why, 'held');
    const sum = R.summary(s);
    assert.deepEqual([sum.stars, sum.kept, sum.held], [2, 8, undefined], name);
  }
  const s = round('Night Horde');
  assert.ok(R.isNight(s));
  s.wave = s.waves - 1; R.sendWave(s); s.stolen = 9; s.candies = 0;
  ant(s, 'worker', 3, 7, { ...s.hills[0], carry: 1, dir: -1 });
  run(s, 2);
  assert.equal(s.phase, 'lost');
});

test('Endless Horde: new kinds keep turning up, and it always ends with a score', () => {
  const s = R.newRound(level('Endless Horde'), { seed: 4 });
  for (let i = 0; i < 6; i++) { s.sugar += 150; R.autoBuild(s); }
  R.sendWave(s);
  assert.ok(R.isEndless(s));
  for (let i = 0; i < 600 * 20 && s.phase === 'wave'; i++) { R.step(s, 1 / 20); R.takeEvents(s); assert.ok(s.ants.length < 300); }
  assert.equal(s.phase, 'won');
  const sum = R.summary(s);
  assert.ok(sum.met >= 8 && sum.held > 60 && sum.popped > 50, JSON.stringify(sum));
  assert.equal(new Set(s.level.pour.map(([k]) => k)).size, s.level.pour.length);
  for (const L of R.LEVELS) for (const [k] of L.pour ?? []) assert.ok(R.ANTS[k], k);
});

test('records keep the best of each', () => {
  const a = R.bestOf(undefined, { held: 60, popped: 100 });
  assert.deepEqual(a, { secs: 60, popped: 100, longer: true, more: true, first: true });
  assert.deepEqual(R.bestOf(a, { held: 50, popped: 120 }), { secs: 60, popped: 120, longer: false, more: true, first: false });
});

test('the new ants draw, with and without their bits', () => {
  const ctx = fakeCtx();
  for (const kind of ['balloon', 'coat', 'band', 'snowball']) for (let i = 0; i < 3; i++) for (const hx of [-1, 1]) standingAnt(ctx, 13, kind, i, { hx, hy: i - 1, id: i, carry: i, balloon: i, rolled: ['worker', 'tiny'].slice(0, i) });
});
