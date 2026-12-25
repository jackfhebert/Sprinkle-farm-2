import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';

const level = (name) => R.LEVELS.findIndex((L) => L.name === name);
const round = (name, opts = {}) => R.newRound(level(name), { flipX: false, flipY: false, ...opts });
const mid = (c, r) => ({ x: (c + 0.5) * R.TILE, y: (r + 0.5) * R.TILE });
let id = 5000;
const ant = (s, kind, c, r, extra = {}) => { const a = { id: id++, kind, hp: 500, max: 500, d: 0, dir: 1, route: 0, carry: 0, slow: 1, hit: 0, blown: 0, wob: 0, bites: 0, chew: null, rest: 0, shield: 0, age: 0, hx: 0, hy: 0, ...mid(c, r), ...extra }; s.ants.push(a); return a; };
/** A wave with nobody in it (yet). */
const quiet = (s) => { R.sendWave(s); s.queue = [{ kind: 'worker', at: 1e9 }]; s.scouting = false; R.takeEvents(s); return s; };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && s.phase === 'wave' && !until(); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
const force = (s, c, r, kind, extra = {}) => { const t = { id: id++, kind, c, r, ...mid(c, r), level: 1, spent: 0, cool: 1e9, aim: 0, ...extra }; s.towers = [...s.towers, t]; return t; };

test('the big boards are 22 x 14, and turned on their side on a phone', () => {
  for (const name of ['The River', 'Clever Clogs', 'The Siege', 'The Horde']) for (let seed = 1; seed < 9; seed++) for (const tall of [false, true]) {
    const s = R.newRound(level(name), { seed, tall });
    assert.deepEqual([s.cols, s.rows], tall ? [14, 22] : [22, 14]);
    assert.ok(R.openTrails(s).every((t) => !t.shut), `${name}, seed ${seed}: there's a way in`);
    for (const h of s.hills) assert.equal(R.canBuildHere(s, ...R.cellAt(h.x, h.y - R.TILE * 2), 'lollipop'), false, 'nothing right by the anthill');
  }
});

test('The River: only the bridge goes over, and raising it dunks whoever is on it', () => {
  const s = quiet(round('The River'));
  const [b] = s.bridge.tiles;
  assert.ok(R.openTrails(s)[0].cells.some((c) => c.join() === b.join()));
  assert.equal(R.canBuildHere(s, ...b, 'lollipop'), false);
  const on = ant(s, 'worker', ...b, { carry: 1, dir: -1 }); s.candies -= 1;
  const off = ant(s, 'worker', b[0] - 3, b[1]);
  assert.ok(R.raiseBridge(s));
  assert.equal(R.canRaise(s), false);
  assert.ok(on.bath); assert.ok(!off.bath);
  assert.equal(s.candies, R.CANDIES, 'its candy floats back');
  run(s, R.BATH_SECS + 0.2);
  assert.deepEqual(R.cellAt(on.x, on.y), s.wash);
  assert.ok(on.sticky > 0);
  run(s, 2);
  assert.ok(off.x < b[0] * R.TILE, 'the other one waits on the bank');
  run(s, R.BRIDGE_UP + 6);
  assert.ok(off.x > b[0] * R.TILE, 'and crosses once it is down');
  run(s, R.BRIDGE_REST);
  assert.equal(R.canRaise(s), true);
});

test('The River: the ford opens after a few waves, and only some ants dare', () => {
  const s = round('The River');
  s.wave = 2; quiet(s); s.queue = [];
  const ev = run(s, 1);
  assert.ok(ev.some((e) => e.type === 'ford'));
  assert.ok(R.wading(s, ...s.ford.tiles[0]));
  assert.equal(R.openTrails(s).length, 1, 'no reason to get your feet wet yet');
  // Now they remember a hot spot at the bridge.
  s.heat = new Float32Array(s.cols * s.rows); s.mapV += 1;
  for (const [c, r] of s.bridge.tiles) for (let d = -2; d < 3; d++) s.heat[r * s.cols + c + d] = 2.2;
  assert.equal(R.openTrails(s).length, 2, 'both ways are shown');
  const heat = s.heat; quiet(s); s.heat = heat; s.mapV += 1;
  const lot = Array.from({ length: 40 }, () => ant(s, 'worker', 6, 7)), waded = new Set();
  run(s, 40, () => { for (const a of lot) if (R.wading(s, ...R.cellAt(a.x, a.y))) waded.add(a); return false; });
  assert.ok(waded.size > 4 && waded.size < 24, `${waded.size} of 40 waded`);
});

test('The River: builders lay their own bridge, unless you pop them', () => {
  const s = quiet(round('The River'));
  const site = s.planks.site;
  assert.equal(R.canBuildHere(s, ...site, 'lollipop'), false);
  const a = ant(s, 'builder', site[0] - 2, site[1]);
  run(s, 14);
  assert.ok(a.building);
  const k = s.planks.k;
  assert.ok(k > 0.1 && k < 1);
  s.ants = [];
  run(s, 5);
  assert.equal(s.planks.k, k, 'nobody working, nothing happens');
  ant(s, 'builder', ...site); ant(s, 'builder', ...site);
  const ev = run(s, R.PLANK_SECS);
  assert.ok(ev.some((e) => e.type === 'planks'));
  assert.ok(R.openTrails(s)[0].cells.some((c) => c.join() === s.planks.tiles[0].join()), 'and now everybody uses it');
});

test('clever ants remember where they got popped; the scout has to get through first', () => {
  const setup = () => {
    const s = quiet(round('Clever Clogs'));
    for (const [c, r] of R.openTrails(s)[0].cells.filter(([c]) => c > 7 && c < 15)) for (let i = 0; i < 6; i++) R.hurtAnt(s, ant(s, 'worker', c, r), 9999);
    s.queue = []; run(s, 1);
    assert.equal(s.phase, 'build');
    assert.ok(R.scoutNext(s));
    assert.equal(R.nextWave(s)[0].kind, 'scout');
    assert.ok(R.scoutTrails(s).length);
    return s;
  };
  const old = (s) => R.openTrails(s)[0].cells.join(' ');
  let s = setup(), was = old(s);
  R.sendWave(s);
  let ev = run(s, 3);
  assert.deepEqual(s.ants.map((a) => a.kind), ['scout'], 'everybody else waits');
  ev = run(s, 30, () => !s.scouting);
  assert.ok(!s.scouting);
  assert.notEqual(old(s), was, 'a new way');
  s = setup(); was = old(s);
  R.sendWave(s); run(s, 1);
  R.hurtAnt(s, s.ants[0], 9999);
  ev = run(s, 2);
  assert.ok(ev.some((e) => e.type === 'scoutPopped'));
  assert.equal(old(s), was, 'nobody told them');
  assert.ok(s.ants.length > 0, 'and out they come');
});

test('a gate: shut it and they go round, but it only swings so often in a wave', () => {
  const s = round('Clever Clogs');
  s.sugar = 500;
  const [c, r] = R.openTrails(s)[0].cells.find((p) => R.canBuildHere(s, ...p));
  const gate = R.build(s, 'gate', c, r), on = () => R.openTrails(s)[0].cells.some((p) => p[0] === c && p[1] === r);
  assert.ok(on(), 'open: straight through');
  R.swingGate(s, gate); assert.ok(!on());
  R.swingGate(s, gate); assert.ok(on());
  quiet(s);
  for (let i = 0; i < R.GATE_SWINGS; i++) { assert.ok(R.swingGate(s, gate)); assert.ok(R.swingGate(s, gate)); }
  assert.equal(R.swingGate(s, gate), false, 'stuck');
  assert.ok(!gate.shut, 'stuck open, so nobody is shut out for good');
});

test('cookie crumbs lure ants for a snack, and signposts send them the wrong way, once each', () => {
  const s = round('Clever Clogs');
  s.sugar = 500;
  const [c, r] = R.openTrails(s)[0].cells.find(([x, y]) => x > 7 && R.canBuildHere(s, x, y) && R.canBuildHere(s, x, y + 1));
  const crumbs = R.build(s, 'cookie', c, r + 1);
  quiet(s);
  const a = ant(s, 'worker', c, r);
  run(s, 1.5);
  assert.ok(a.lure);
  assert.equal(crumbs.left, R.TOWERS.cookie.uses - 1);
  run(s, 5);
  assert.ok(!a.lure);
  R.sell(s, crumbs);
  const sign = R.build(s, 'sign', c, r + 1) || force(s, c, r + 1, 'sign', { left: 7 });
  const b = ant(s, 'worker', c, r), x = b.x;
  run(s, 1.5);
  assert.ok(b.fooled > 0 && b.x < x, 'back the way it came');
  run(s, 12);
  assert.ok(b.x > x || !s.ants.includes(b), 'it only falls for it once');
  assert.ok(sign.left < 7);
});

test('siege ants: ladders go over walls, rams go through, catapults knock towers down a level', () => {
  const s = round('The Siege');
  s.towers = [];
  for (let r = 0; r < s.rows; r++) if (!R.isRock(s, 11, r)) force(s, 11, r, 'wafer');
  quiet(s);
  const wall = s.towers.length, over = ant(s, 'ladder', 9, 7);
  run(s, 6);
  assert.ok(over.x > 12 * R.TILE); assert.equal(s.towers.length, wall);
  const ram = ant(s, 'ram', 9, 7);
  const ev = run(s, 9);
  assert.ok(ram.x > 12 * R.TILE); assert.equal(s.towers.length, wall - 1);
  assert.ok(ev.some((e) => e.type === 'smash'));
  s.ants = []; s.towers = [];
  const gun = force(s, 14, 5, 'lollipop', { level: 2 });
  const cat = ant(s, 'catapult', 9, 5);
  run(s, 20, () => gun.level === 1);
  assert.equal(gun.level, 1);
  assert.ok(Math.hypot(cat.x - gun.x, cat.y - gun.y) > R.TOWERS.lollipop.range, 'from out of reach');
  run(s, 20, () => gun.dazed > 0);
  assert.ok(gun.dazed > 0); assert.ok(s.towers.includes(gun), 'a level 1 tower is only dazed');
  run(s, 60);
  assert.equal(cat.ammo, 0, 'then it runs out, and comes for the candy');
});

test('The Horde: the last wave never stops until every candy is gone, and that is how the story goes on', () => {
  for (const seed of [1, 2]) {
    const s = R.newRound(level('The Horde'), { seed, tall: seed === 2 });
    assert.equal(s.hills.length, 3); assert.ok(s.mound);
    for (let i = 0; i < 4; i++) { s.sugar += 100; R.autoBuild(s); }
    s.wave = s.waves - 1;
    R.sendWave(s);
    assert.ok(R.isEndless(s));
    const kinds = new Set();
    for (let i = 0; i < 420 * 30 && s.phase === 'wave'; i++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) if (e.type === 'spawn') kinds.add(e.kind); assert.ok(s.ants.length < 260); }
    assert.equal(s.phase, 'won');
    assert.equal(s.stolen, R.CANDIES);
    assert.ok(kinds.size > 6, `${kinds.size} kinds`);
    const sum = R.summary(s);
    assert.ok(sum.stars >= 1 && sum.held > 30);
  }
});

test('with the basket empty, ants go and find candy that got dropped', () => {
  const s = quiet(round('Clever Clogs'));
  s.stolen = 9; s.candies = 0;
  const p = mid(12, 12);
  s.loose = [{ id: 1, ...p, n: 1 }];
  const a = ant(s, 'worker', 9, 7);
  run(s, 25, () => a.carry);
  assert.equal(a.carry, 1);
});
