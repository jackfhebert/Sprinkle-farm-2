// The Forever Picnic: the cousins, the All-Stars, and a different picnic game on every level (js/antlab/picnic.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as P from '../js/antlab/picnic.js';
import { mid } from '../js/antlab/layout.js';
import { ARC10 } from '../js/antlab/arc10.js';
import { fakeCtx } from './fake-ctx.js';
import { createScene } from '../js/antlab/scene.js';

const at = (name) => R.LEVELS.findIndex((L) => L.name === name), H = 1 / 60;
const open = (name, o = {}) => { const s = R.newRound(at(name), { flipX: false, flipY: false, ...o }); s.sugar = 1e4; return s; };
/** A quiet wave: nobody comes unless we say so. */
const quiet = (s, wave = 1) => { s.wave = wave - 1; R.sendWave(s); s.queue = [{ kind: 'bear10', at: 1e9, route: 0 }]; R.takeEvents(s); return s; };
const send = (s, kind, d = 200) => { s.spare(s, kind, 0, d); const a = s.ants.at(-1); a.hp = a.max = 1e5; return a; };
const run = (s, secs) => { const out = []; for (let t = 0; t < secs; t += H) { R.step(s, H); out.push(...R.takeEvents(s)); } return out; };
const types = (es) => es.map((e) => e.type);
/** Build this as near as we can to a point on the path. */
const by = (s, kind, d) => { const p = R.pointAt(s, d); let best = null, g = 1e9; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const m = mid(s, c, r), n = Math.hypot(m.x - p.x, m.y - p.y); if (n < g && R.canBuildHere(s, c, r, kind)) { g = n; best = [c, r]; } } R.build(s, kind, ...best); return s.towers.at(-1); };

test('the eleven levels, in the plan\'s order, each with a game of its own', () => {
  assert.deepEqual(ARC10.map((L) => L.name), ['The Cousins Arrive', 'Musical Chairs', 'Buffet Tug-of-War', 'Blind-Taste-Test Fog', 'The Three-Tier Bake-Off', 'Relay Race', 'Grand Relay Remix', 'Smile for the Camera', 'Goggles on the Horizon', 'The Great Picnic Showdown', 'The 100-Table Banquet']);
  for (const L of ARC10) { assert.ok(L.start.length < 170, `${L.name}: ${L.start.length}`); assert.ok(L.outro); }
  assert.equal(new Set(ARC10.map((L) => L.look)).size, 11);
});
test('musical chairs: only chairs, and the whistle moves everybody round one', () => {
  const s = open('Musical Chairs'); assert.equal(R.canBuildHere(s, 7, 4, 'guard10'), false); const [a, b] = s.feast.chairs; assert.ok(R.build(s, 'guard10', ...a)); quiet(s);
  const seen = types(run(s, s.level.whistle + 0.2)); assert.ok(seen.includes('ready10') && seen.includes('whistle10')); assert.deepEqual([s.towers[0].c, s.towers[0].r], b);
});
test('the blanket whisks one tower a wave, and only to somewhere it could go', () => {
  const s = open('Musical Chairs'), F = s.feast; R.build(s, 'guard10', ...F.chairs[0]); const t = s.towers[0]; assert.equal(P.hop(s, t, 7, 4), false); assert.ok(P.hop(s, t, ...F.chairs[5])); assert.equal(P.hop(s, t, ...F.chairs[7]), false, 'once'); quiet(s); assert.ok(P.hop(s, t, ...F.chairs[7]), 'and again next wave');
});
test('the cake spins, both ways, and towers go round with their seats', () => {
  const s = open('The Three-Tier Bake-Off'); assert.equal(s.feast.seats.length, 21); assert.equal(R.canBuildHere(s, 1, 1, 'guard10'), false); assert.ok(R.build(s, 'guard10', P.PAD, 0)); assert.equal(R.canBuildHere(s, P.PAD, 0, 'net10'), false, 'taken');
  const t = s.towers[0], was = { x: t.x, y: t.y }; run(s, 5); assert.ok(Math.hypot(t.x - was.x, t.y - was.y) > 40); const p = P.seatAt(s, 0); assert.equal(P.seatNear(s, p.x + 5, p.y), 0); assert.equal(P.seatNear(s, 3, 3), -1);
});
test('your runners fetch sandwiches nobody else can have, and share them out after', () => {
  const s = open('Buffet Tug-of-War'); assert.equal(P.sendRunner(s), 'wait'); quiet(s); const had = s.candies; assert.equal(P.sendRunner(s), 'go'); P.sendRunner(s); P.sendRunner(s); assert.equal(P.sendRunner(s), 'full');
  const seen = types(run(s, 25)); assert.ok(seen.includes('grab10') && seen.includes('home10')); assert.equal(s.feast.home, 3); assert.equal(s.candies, had - 3); P.clearCourse(s); assert.equal(s.candies, had);
});
test('in the fog nobody gets much till somebody has seen them', () => {
  const s = quiet(open('Blind-Taste-Test Fog')), a = send(s, 'bear10', 200); assert.ok(P.feastHit(s, a, 10) < 4); by(s, 'lamp10', 200); a.stun = 1e9; run(s, 0.3); assert.ok(a.seen > 0); assert.ok(P.feastHit(s, a, 10) >= 10);
});
test('a relay: a new team, with new towers and a new special move, every two waves', () => {
  const s = open('Relay Race'), got = []; for (let w = 1; w <= 10; w++) { s.wave = w; s.phase = 'wave'; got.push(P.teamOf(s)); s.feast.captain.rest = 0; const a = send(s, 'snail10', 300); assert.equal(P.captain(s), 'go'); assert.equal(P.captain(s), 'resting'); assert.ok(R.towerKinds(s).length === 3); s.ants = []; }
  assert.deepEqual([...new Set(got)], ['bees', 'ants', 'whales', 'tardis', 'sketch']);
});
test('when the tide is in, only buoys work on the sand', () => {
  const s = quiet(open('Grand Relay Remix')), f = s.feast.flats, t = { kind: 'guard10', c: f[0] + 1, r: f[1] + 1 }; assert.equal(P.resting(s, t), false); s.feast.tide = P.TIDE + 1; assert.ok(P.highTide(s)); assert.equal(P.resting(s, t), true); assert.equal(P.resting(s, { ...t, kind: 'buoy10' }), false); assert.equal(P.resting(s, { ...t, c: f[0] - 1 }), false);
});
test('the crayon sends everybody the long way round', () => {
  const s = quiet(open('Grand Relay Remix')), a = send(s, 'bear10', 10), q = s.feast.doodle; assert.equal(P.tapFeast(s, q.x, q.y), 'doodle'); assert.equal(P.tapFeast(s, q.x, q.y), 'crayonRest'); run(s, 0.1); assert.equal(a.route, 1); assert.ok(R.routeLength(s, { route: 1 }) > R.routeLength(s, { route: 0 }));
});
test('photos only count when they\'re posing, and too few means another wave', () => {
  const s = quiet(open('Smile for the Camera')), a = send(s, 'bear10', 300), n = s.waves; let p = R.antAt(s, a); assert.equal(P.tapFeast(s, p.x, p.y), false); a.pose = 1; assert.equal(P.tapFeast(s, p.x, p.y), 'photo'); assert.equal(s.feast.photos, 1);
  assert.ok(P.oneMore(s)); assert.equal(s.waves, n + 1); s.feast.photos = 99; assert.equal(P.oneMore(s), false);
});
test('the Royal Platypus: never full, fond of pickles, and off when the bell goes', () => {
  const s = quiet(open('Goggles on the Horizon'), 2), a = send(s, 'platypus', 200); assert.equal(P.feastHit(s, a, 1000), 0); by(s, 'pickle', 210); assert.ok(types(run(s, 0.5)).includes('admire')); assert.ok(a.stun > 3);
  s.queue = []; s.waveT = s.level.bell - 0.5; const seen = types(run(s, 1.5)); assert.ok(seen.includes('dinner')); assert.ok(!s.ants.length);
});
test('he helps himself to two, and never to the last of your levels', () => {
  const s = quiet(open('Goggles on the Horizon'), 2), a = send(s, 'platypus', 200), had = s.candies; assert.ok(P.feastThere(s, a)); assert.equal(s.candies, had - 2); assert.equal(a.dir, -1);
});
test('an oven bakes for a hungry tower, and a cupcake makes it work harder', () => {
  const s = quiet(open('The Cousins Arrive')), o = by(s, 'oven', 300), t = by(s, 'guard10', 300); for (let i = 0; i < P.BAKE; i++) P.sitDown(s, { kind: 'bear10', id: i }, o); assert.ok(t.sweet > 0); assert.ok(P.verve(s, t).hard > 1); run(s, P.CUPCAKE + 1); assert.equal(P.verve(s, t).hard, 1);
});
test('two trays, and a bridge that lifts', () => {
  const s = quiet(open('The 100-Table Banquet')), one = R.towerKinds(s).join(); P.turnTray(s); assert.notEqual(R.towerKinds(s).join(), one); for (const t of s.level.trays) assert.ok(t.length <= 7);
  const b = s.feast.bridge, a = send(s, 'bear10', b.d - 20); assert.equal(P.tapFeast(s, b.x, b.y), 'lift'); run(s, 2); assert.ok(a.d <= b.d, 'it waits');
});
test('all of it draws, both ways up', () => {
  for (const [i, L] of ARC10.entries()) for (const tall of [false, true]) {
    const s = R.newRound(at(ARC10[0].name) + i, { tall }), scene = createScene(), ctx = fakeCtx(); s.sugar = 300; R.autoBuild(s); R.sendWave(s); for (const kind of ['kraken10', 'tardi10', 'bee10', 'snail10', 'bear10', 'sheep10', 'platypus']) { const a = send(s, kind, 260); a.pose = L.photos ? 1 : 0; }
    s.feast.fx.push(...['knight', 'net', 'splash', 'zap', 'shove', 'sieve', 'paint', 'crow', 'chime', 'flash', 'cupcake', 'charge', 'whoosh'].map((kind) => ({ kind, hue: 'sky', x: 90, y: 90, tx: 190, ty: 130, r: 60, t: 0.1, of: 0.5 }))); s.feast.guests.push({ kind: 'bee10', id: 1, x: 80, y: 80, t: 1 }, { kind: 'platypus', id: 2, x: 80, y: 80, t: 1 }); s.feast.cloud = 2; s.feast.album.push({ kind: 'bear10', id: 1, at: 0 });
    if (s.feast.captain) P.captain(s); if (s.feast.lane) P.sendRunner(s); if (s.feast.doodle) P.tapFeast(s, s.feast.doodle.x, s.feast.doodle.y);
    for (let k = 0; k < 20; k++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(1 / 30); } if (s.feast.seats) { scene.picked = 'guard10'; scene.hover = { c: P.PAD, r: 0 }; }
    scene.draw(ctx, s, tall ? 620 : 960, tall ? 940 : 620, 4000, { top: 10, bottom: 10 }); assert.deepEqual(ctx.__bad, [], L.name);
  }
});
test('musical chairs: whichever tower ends up on whichever chair, it can still reach the path', () => {
  for (const tall of [false, true]) {
    const s = R.newRound(R.LEVELS.findIndex((L) => L.name === 'Musical Chairs'), { tall });
    for (const [c, r] of s.feast.chairs) { const far = Math.min(...s.path.cells.map(([a, b]) => Math.hypot(a - c, b - r) * R.TILE)); for (const k of s.level.only) { assert.ok(R.canBuildHere(s, c, r, k), `${c},${r}`); assert.ok(far <= R.TOWERS[k].range * 0.8, `${k} on ${c},${r}`); } }
  }
});
