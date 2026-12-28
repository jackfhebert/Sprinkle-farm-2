// The Sugar-Microbe Bazaar's rules (js/antlab/bazaar.js, arc5.js, dropart.js): sort them, don't pop them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as B from '../js/antlab/bazaar.js';
import { ARC5 } from '../js/antlab/arc5.js';
import { createScene, drawAnt, drawTower } from '../js/antlab/scene.js';
import { bear, dragon, mark } from '../js/antlab/dropart.js';
import { callOut } from '../js/antlab/names.js';
import { fakeCtx } from './fake-ctx.js';

const FIRST = R.LEVELS.findIndex((L) => L.name === 'Welcome to the Drop'), T = R.TILE;
const at = (n, opts = {}) => { const s = R.newRound(FIRST + n - 1, opts); s.sugar = 500; return s; };
/** A wave with nobody in it but who we put there. */
const quiet = (n, opts) => { const s = at(n, opts); R.sendWave(s); s.queue = [{ kind: 'dot', at: 1e9, route: 0 }]; s.events = []; return s; };
const add = (s, kind, d = 0, route = 0) => { s.spare(s, kind, route, d); return s.ants.at(-1); };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && !until(s); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
const types = (ev) => ev.map((e) => e.type), whys = (ev) => ev.filter((e) => e.type === 'fuss').map((e) => e.why);
const put = (s, kind, c, r) => { const t = R.build(s, kind, c, r); assert.ok(t, `${kind} at ${c},${r}`); return t; };
const sold = (ev) => ev.filter((e) => e.type === 'sold').length;

test('the story\'s ten levels and the big one, in order, after the Toybox Coup', () => {
  assert.deepEqual(ARC5.map((L) => L.name), ['Welcome to the Drop', 'Stall Number Four', 'Don\'t Pop the Foam!', 'Two Halves Make a Deal', 'Wobbly Gravity', 'Bazaar Rush Hour', 'Lost Tourists', 'Inside the Spout Rim', 'The Tickly Nose', 'Bless You!', 'The Teapot Boil']);
  assert.equal(R.LEVELS[FIRST - 1].name, 'Grandmother\'s Tabletop'); assert.equal(R.pageOf(FIRST), 183);
  assert.ok(ARC5.every((L) => L.drop && L.goods === 'pearls' && L.start && L.outro));
  assert.equal(new Set(ARC5.map((L) => [...L.only].sort().join())).size >= 7, true, 'different towers');
});
test('every stall can be got to, every path ends at one, and every shopper has somewhere right to go', () => {
  for (let n = 1; n <= 11; n++) for (const opts of [{}, { seed: 2 }, { seed: 5, tall: true }]) {
    const s = at(n, opts); assert.ok(s.path.routes.every((rt) => rt.stall >= 0), s.level.name); assert.ok(s.stalls.every((q) => s.path.routes.some((rt) => rt.stall === q.i)));
    for (const [kind] of s.level.waves.flat()) for (const k of R.ANTS[kind].pair ? [...R.ANTS[kind].pair].map((h) => `half${h}`) : [kind]) if (R.ANTS[k].calm && k !== 'spore') assert.ok(s.stalls.some((q) => B.suits(s, q, { kind: k })), `${s.level.name}: ${k}`);
    for (const f of s.forks) assert.ok(f.outs.length > 1 && f.outs.every((o) => Math.abs(o.c - f.c) + Math.abs(o.r - f.r) === 1));
  }
});
test('nothing on a fork: everybody goes the painted way. A gate sorts them by size, and a tap swaps it', () => {
  const s = quiet(1), f = s.forks[0]; for (const k of ['dot', 'bub']) assert.equal(B.way(s, { kind: k }, s.forksOn[0][0]).next.join(), f.outs[0].next.join());
  assert.ok(!R.canBuildHere(s, f.c, f.r, 'lollipop') && !R.canBuildHere(s, 0, 0, 'sieve') && R.canBuildHere(s, f.c, f.r, 'sieve'));
  const g = put(s, 'sieve', f.c, f.r); add(s, 'dot'); add(s, 'bub'); let ev = run(s, 25, () => !s.ants.length); assert.equal(sold(ev), 2); assert.deepEqual(whys(ev), []);
  s.phase = 'wave'; assert.equal(B.tapTower(s, g), 'flipped'); add(s, 'dot'); add(s, 'bub'); ev = run(s, 25, () => !s.ants.length); assert.deepEqual(whys(ev), ['wrong', 'wrong']);
});
test('two mix-ups cost one pearl, a clump costs one by itself, and ten gone is the end of it', () => {
  const s = quiet(1); for (let i = 0; i < 2; i++) add(s, 'bub', 700); run(s, 12, () => !s.ants.length); assert.equal(s.candies, 9); assert.equal(s.stolen, 1);
  add(s, 'clump', 700); run(s, 12, () => !s.ants.length); assert.equal(s.candies, 8);
  for (let i = 0; i < 9; i++) add(s, 'clump', 760); run(s, 12); assert.equal(s.phase, 'lost'); assert.equal(R.summary(s).stars, 0);
});
test('towers leave shoppers alone. A splash bumps them, and a bumped bear pays nothing', () => {
  const s = quiet(3), t = put(s, 'lollipop', 1, 4); add(s, 'dot', 60); add(s, 'spore', 60); assert.ok(!types(run(s, 1.5)).includes('shoot')); add(s, 'clump', 60); assert.ok(types(run(s, 1.5)).includes('shoot'));
  const a = add(s, 'bear', 200); R.hurtAnt(s, a, 5); assert.ok(a.bumped && a.woozy > 0 && s.ants.includes(a)); const d = a.d; run(s, 1); assert.equal(a.d, d, 'seeing stars'); R.hurtAnt(s, a, 5); assert.equal(s.missed, 1, 'only one fuss at a time');
  assert.ok(B.calm(a) && !B.calm({ kind: 'clump' })); assert.ok(t);
});
test('foam swells into a wall if it\'s splashed: nobody gets by, and nobody sees past. Three taps, or a sponge', () => {
  const s = quiet(3), a = add(s, 'spore', 120), p = R.antAt(s, a); R.hurtAnt(s, a, 1, 'fizz'); assert.equal(s.foam.length, 1); assert.ok(!s.ants.includes(a));
  const b = add(s, 'dot', 20); run(s, 4); assert.ok(b.d < 120, 'stuck behind it'); assert.ok(!B.clear(s, { x: p.x - 100, y: p.y }, { x: p.x + 100, y: p.y }) && B.clear(s, { x: p.x - 100, y: p.y - 90 }, { x: p.x + 100, y: p.y - 90 }));
  for (let i = 0; i < 3; i++) assert.equal(B.prod(s, p.x, p.y), 'squeak'); assert.equal(s.foam.length, 0); run(s, 3); assert.ok(b.d > 120);
  const c = add(s, 'spore', 60); put(s, 'sponge', 1, 4); assert.ok(types(run(s, 3)).includes('soaked')); assert.ok(!s.ants.includes(c)); assert.equal(s.foam.length, 0);
});
test('magnets pull their own colour down the nearest way, and a mite turns that back to front', () => {
  const s = quiet(2), f = s.forks[0], up = f.outs[1], m = put(s, 'magpost', f.c - 1, f.r - 1), F = s.forksOn[0][0]; assert.equal(m.hue, 'r', 'it guesses what you want');
  assert.equal(B.way(s, { kind: 'gemr' }, F).next.join(), up.next.join()); assert.equal(B.way(s, { kind: 'gemb' }, F).next.join(), f.outs[0].next.join()); assert.notEqual(B.way(s, { kind: 'gemr', mite: true }, F).next.join(), up.next.join());
  add(s, 'gemr'); assert.equal(sold(run(s, 25, () => !s.ants.length)), 1); s.phase = 'wave';
  const g = add(s, 'gemr', 100), q = add(s, 'mite', 95); const ev = types(run(s, 1)); assert.ok(ev.includes('clung') && g.mite && !s.ants.includes(q)); B.nextHue(s, m, 'b'); assert.ok(types(run(s, 5)).includes('miteOff'), 'a different magnet shoves it off');
  const seen = new Set(); for (let i = 0; i < 4; i++) seen.add(B.nextHue(s, m)); assert.deepEqual([...seen].sort(), ['b', 'g', 'r', 'y']);
});
test('a prism makes two drops out of one jelly. Left too long, it dribbles', () => {
  const s = quiet(4), a = add(s, 'macrorb', 100); a.whole = B.WHOLE + 0.1; run(s, 2); assert.ok(s.goo.length); assert.ok(!B.suits(s, s.stalls[1], a));
  put(s, 'prism', 3, 3); const ev = run(s, 5); assert.ok(types(ev).includes('halved')); assert.deepEqual(s.ants.map((q) => q.kind).sort(), ['halfb', 'halfr']);
});
test('the Heavy-Sugar Blob: two times round, then in it goes. A magnet pulls them off, but not so far in a wobble', () => {
  const s = quiet(5); add(s, 'gemr'); assert.deepEqual(whys(run(s, 90, () => !s.ants.length)), ['plop']); s.phase = 'wave';
  const f = s.forks.find((q) => q.c === 4 && q.r === 2), m = put(s, 'magpost', 3, 1); assert.equal(m.hue, 'r'); add(s, 'gemr', 0); assert.equal(sold(run(s, 40, () => !s.ants.length)), 1);
  s.planet.weak = 0; const far = B.magReach(s, m); s.planet.weak = 2; assert.ok(B.magReach(s, m) < far); assert.ok(f);
});
test('rush hour: the gates are there already, one stall opens at a time, and there\'s fair warning', () => {
  const s = at(6); assert.equal(s.towers.length, 3); assert.ok(s.towers.every((t) => t.points && t.kind === 'sieve')); R.sendWave(s); s.queue = [{ kind: 'dot', at: 1e9, route: 0 }];
  let warned = null, n = 0; for (let i = 0; i < 60 * 30; i++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) { if (e.type === 'nextUp') warned = s.waveT; if (e.type === 'opening') { n++; assert.ok(s.waveT - warned > 3, 'warned'); } } assert.equal(s.stalls.filter((q) => q.open).length, 1); } assert.ok(n >= 3);
  const [root] = s.forks, g = s.towers.find((t) => t.c === root.c && t.r === root.r), was = B.way(s, { kind: 'parcel' }, s.forksOn[0][0]).next.join(); assert.equal(B.tapTower(s, g), 'flipped'); assert.notEqual(B.way(s, { kind: 'parcel' }, s.forksOn[0][0]).next.join(), was);
  assert.equal(R.sellValue(g, s), 0);
});
test('lost tourists wander without a gate, and wild foam pops their helmets', () => {
  const s = quiet(7), F = s.forksOn[0][0], ways = new Set(); for (let id = 0; id < 9; id++) ways.add(B.way(s, { kind: 'tourant', id }, F).next.join()); assert.equal(ways.size, 2);
  const a = add(s, 'tourant', 60); s.wild.push({ ...R.antAt(s, a), id: 99, vx: 0, vy: 0, age: 0 }); assert.ok(whys(run(s, 1)).includes('helmet')); assert.equal(a.helmets, 1); assert.ok(a.woozy > 0);
  const q = quiet(7); add(q, 'tourant').woozy = 99; assert.ok(types(run(q, 30)).includes('drifting'), 'it comes by itself');
  const b = quiet(7), t = put(b, 'sponge', 1, 0), w = { x: t.x + 20, y: t.y, id: 98, vx: 0, vy: 0, age: 0 }; b.wild.push(w); run(b, 5); assert.ok(!b.wild.includes(w), 'soaked up');
});
test('a booth\'s stuck in the way, till there\'s an amoeba to bounce on', () => {
  const s = quiet(8), b = s.booths[0]; add(s, 'gemy'); assert.deepEqual(whys(run(s, 60, () => !s.ants.length)), ['flat']); s.phase = 'wave';
  assert.ok(!R.canBuildHere(s, b.c, b.r, 'amoeba') && !R.canBuildHere(s, s.forks[0].c, s.forks[0].r, 'amoeba')); put(s, 'amoeba', b.c, b.r + 1); add(s, 'gemy'); const ev = run(s, 60, () => !s.ants.length); assert.ok(types(ev).includes('bounceOn')); assert.equal(sold(ev), 1);
});
test('breathing in floats everybody up at a fork, unless the gate\'s held shut, or it\'s a better gate', () => {
  const s = quiet(9), f = s.forks[0], g = put(s, 'sieve', f.c, f.r), F = s.forksOn[0][0], down = B.way(s, { kind: 'bub' }, F).next[1]; assert.ok(down > f.r); s.breathing = 2; assert.ok(B.way(s, { kind: 'bub' }, F).next[1] < f.r);
  assert.equal(B.tapTower(s, g), 'held'); const a = add(s, 'bub', F.d - 30); run(s, 1.5); assert.ok(a.d <= F.d); run(s, 6); assert.ok(a.d > F.d); assert.equal(R.antAt(s, a).y > f.y, true, 'down it went, after all');
  for (const tall of [false, true]) for (let seed = 1; seed < 7; seed++) { const q = at(9, { seed, tall }), f2 = q.forks[1], F2 = q.forksOn.flat().find((o) => o.spot === f2); q.breathing = 2; assert.equal(q.stalls[q.path.routes[B.way(q, { kind: 'dot' }, F2).routes[0]].stall].want, 'small', 'up is always the tiny stall'); }
  R.upgrade(s, g); s.breathing = 2; assert.ok(B.way(s, { kind: 'bub' }, F).next[1] > f.r); assert.ok(types(run(quiet(9), 14)).includes('breathIn'));
});
test('a hiccup bubble gulps them down, and lets them all out again when it pops', () => {
  const s = quiet(9), h = add(s, 'hiccup', 300), a = add(s, 'dot', 300); assert.ok(types(run(s, 0.2)).includes('gulped')); assert.ok(!s.ants.includes(a)); R.hurtAnt(s, h, 9999, 'soft'); assert.ok(s.ants.includes(a)); run(s, 1); assert.ok(a.d >= 0 && !a.slide);
});
test('a tickly nose: ACHOO, unless there are tissues', () => {
  const s = quiet(10), a = add(s, 'pearlp', 260); a.woozy = 60; let ev = run(s, 40, () => s.nose.boom); assert.ok(types(ev).includes('achoo')); assert.ok(a.d < 200, 'blown back'); assert.equal(s.candies, 9);
  const t = quiet(10); add(t, 'pearlp', 260).woozy = 99; for (const r of [3, 4, 5]) assert.equal(put(t, 'blower', 12, r).at, 'nose'); ev = run(t, 45); assert.ok(!types(ev).includes('achoo')); assert.equal(B.turnBlower(t, t.towers[0]), 'path');
});
test('the teapot: warm, fizz, steam. The stalls slide, and still take what\'s on its way for a bit', () => {
  const s = quiet(11), w = () => s.stalls.map((q) => q.want).join(); assert.equal(w(), 'small,big,r,b'); run(s, s.level.boil + 0.5); assert.equal(s.heatIs, 'fizz'); assert.equal(w(), 'big,small,r,b'); assert.ok(B.suits(s, s.stalls[0], { kind: 'dot' }) && !B.suits(s, s.stalls[0], { kind: 'dot' }, true));
  run(s, s.level.boil); assert.equal(s.heatIs, 'steam'); assert.equal(w(), 'small,big,b,r'); run(s, s.level.boil); assert.equal(w(), 'small,big,r,b');
  const c = add(s, 'clump', 300), was = c.d; c.woozy = 99; for (let i = 0; i < B.GIGGLES; i++) { s.dragon.laugh = 0; assert.equal(B.prod(s, s.dragon.x, s.dragon.y), 'giggle'); } assert.ok(c.d < was); assert.equal(B.prod(s, s.dragon.x, s.dragon.y), 'laughing');
});
test('everybody gets called out by name, and there\'s nothing scary about it', () => {
  for (const kind of Object.keys(R.ANTS).filter((k) => R.ANTS[k].drop)) { const s = at(1); for (const first of [true, false]) { const t = callOut(s, kind, first).text; assert.ok(t && !/undefined/.test(t), kind); } }
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) });
  for (const kind of Object.keys(R.ANTS).filter((k) => R.ANTS[k].drop)) for (const o of [{}, { mite: true, woozy: 1, whole: 30, id: 2, face: -1, inside: [{ kind: 'dot' }, { kind: 'gemr' }] }]) drawAnt(ctx, 9, 9, 0, R.ANTS[kind].r, kind, 1.2, o);
  for (const kind of B.DROP_HELPERS) for (const level of [1, 2, 3]) for (const tw of [{}, { hue: 'g', held: 1, points: true, at: 'nose', puffed: 1, wiped: 1, lit: 1, boing: 1 }, { at: 'path', hue: 'w' }]) drawTower(ctx, kind, 9, 9, 56, 1, { level, tw, now: 1.1, aim: 1 });
  for (const w of [...B.HUES, 'small', 'big', 'exit', 'any']) mark(ctx, w, 5, 5, 9); bear(ctx, 0, 0, 16, 1, { dizzy: true, apron: '#ff9fd2', wave: 1 }); dragon(ctx, 0, 0, 1, 1, { sniff: 1, boom: 1 });
  for (let n = 1; n <= 11; n++) for (const tall of [false, true]) {
    const s = at(n, { tall }), scene = createScene(); s.wave = s.waves - 1; R.autoBuild(s); R.sendWave(s); for (let i = 0; i < 24 * 30; i++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(1 / 30); }
    s.foam = [{ x: 90, y: 90, t: 4, taps: 1 }]; s.goo = [{ x: 60, y: 60, t: 3 }]; s.wild = [{ x: 40, y: 40, id: 1 }]; for (const breathing of [0, 2]) { s.breathing = breathing; if (s.nose) Object.assign(s.nose, { tickle: 80, boom: breathing }); if (s.planet) s.planet.weak = breathing; if (s.steam) s.steam.puff = breathing / 2; scene.draw(ctx, s, tall ? 400 : 1200, 800, 5000); }
    for (const e of [...['wrong', 'clump', 'x'].map((why) => ({ type: 'fuss', why, lost: 1 })), { type: 'sold', bear: true, sugar: 8 }, { type: 'boil', heat: 'fizz' }, { type: 'hue', hue: 'p' }, { type: 'turned', at: 'nose' }, { type: 'happySneeze', sugar: 3 }, { type: 'letOut', n: 2 }]) scene.onEvent({ x: 5, y: 5, ...e }, s); scene.draw(ctx, s, 900, 600, 6000);
  }
  assert.deepEqual(ctx.__bad.slice(0, 3), []);
});
