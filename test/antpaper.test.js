// The Unfinished Margins' rules (js/antlab/paper.js, arc6.js, paperart.js): colour them in, then candy works.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as P from '../js/antlab/paper.js';
import { ARC6 } from '../js/antlab/arc6.js';
import { createScene, drawAnt, drawTower } from '../js/antlab/scene.js';
import { badger } from '../js/antlab/paperart.js';
import { callOut } from '../js/antlab/names.js';
import { fakeCtx } from './fake-ctx.js';

const FIRST = R.LEVELS.findIndex((L) => L.name === 'The Red Margin Line'), T = R.TILE;
const at = (n, opts = {}) => { const s = R.newRound(FIRST + n - 1, opts); s.sugar = 500; return s; };
/** A wave with nobody in it but who we put there. */
const quiet = (n, opts) => { const s = at(n, opts); R.sendWave(s); s.queue = [{ kind: 'worker', at: 1e9, route: 0 }]; s.events = []; return s; };
const add = (s, kind, d = 0, route = 0) => { s.spare(s, kind, route, d); return s.ants.at(-1); };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && !until(s); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
const types = (ev) => ev.map((e) => e.type);
/** The nearest free square to a point. */
const put = (s, kind, x, y, far = 0) => {
  let best = null; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (R.canBuildHere(s, c, r, kind)) { const g = Math.hypot((c + 0.5) * T - x, (r + 0.5) * T - y); if (g >= far && (!best || g < best.g)) best = { c, r, g }; }
  const t = R.build(s, kind, best.c, best.r); assert.ok(t, kind); return t;
};
const by = (s, kind, a) => { const p = R.antAt(s, a); return put(s, kind, p.x, p.y); };

test('the story\'s ten levels and the big one, in order, after the Bazaar', () => {
  assert.deepEqual(ARC6.map((L) => L.name), ['The Red Margin Line', 'Draw Your Own Shortcut', 'Origami Crosswind', 'Pastel Dust', 'Watercolor Spill', 'Three-Color Scribble', 'The v1 Ruins', 'Pink Rubber Rampage', 'Crease Line', 'Stop the Smudge', 'The Page-Turn Colosseum']);
  assert.equal(R.LEVELS[FIRST - 1].name, 'The Teapot Boil'); assert.equal(R.pageOf(FIRST), 197); assert.ok(ARC6.every((L) => L.paper && L.start && L.outro));
  assert.ok(new Set(ARC6.map((L) => [...L.only].sort().join())).size >= 9, 'different towers');
});
test('candy can\'t touch an outline till somebody paints it', () => {
  const s = quiet(1), a = add(s, 'sketch', 100), hp = a.hp; R.hurtAnt(s, a, 5); assert.equal(a.hp, hp); assert.ok(P.colour(s, a, 'r')); R.hurtAnt(s, a, 0.5); assert.ok(a.hp < hp);
  const b = add(s, 'sketch', 100), t = by(s, 'paint', b); assert.ok(types(run(s, 3)).includes('painted')); assert.ok(b.painted && t.tank < P.TANK);
});
test('left alone, it draws on more legs, and gets quicker', () => {
  const s = quiet(1), a = add(s, 'sketch'); const was = P.paperPace(s, a); assert.ok(types(run(s, 12)).filter((k) => k === 'legs').length >= 2); assert.ok(P.paperPace(s, a) > was); assert.ok(a.legs <= P.LEGS_MOST);
});
test('candy towers won\'t stand on bare paper, but a cannon will', () => {
  for (const tall of [false, true]) { const s = at(1, { tall }), [c, r] = [...s.bare].map((k) => k.split(',').map(Number)).find((q) => R.canBuildHere(s, ...q, 'paint')); assert.ok(!R.canBuildHere(s, c, r, 'lollipop')); assert.ok(R.build(s, 'paint', c, r)); }
});
test('a cannon starts on a new colour each time, and a tap changes it', () => {
  const s = at(1), ts = [0, 1, 2].map(() => put(s, 'paint', 200, 200)); assert.equal(new Set(ts.map((t) => t.hue)).size, 3); const seen = new Set(); for (let i = 0; i < 3; i++) seen.add(P.nextInk(s, ts[0])); assert.equal(seen.size, 3); assert.equal(P.nextInk(s, { kind: 'lollipop' }), false);
});
test('a drawn wall sends everybody the long way round, and tapping it again rubs it out', () => {
  const s = at(2), short = s.path.routes[0], cell = short.cells.find(([c]) => c === 5); assert.equal(P.paperRoute(s, () => 0), 0); assert.equal(P.drawWall(s, ...cell), 'drawn'); assert.notEqual(P.paperRoute(s, () => 0), 0);
  assert.equal(P.drawWall(s, ...cell), 'rubbed'); assert.equal(s.pencil.left, 4); assert.equal(P.drawWall(s, 1, 0), false, 'only on the path');
  const more = short.cells.slice(2, 8); assert.deepEqual(more.map((q) => P.drawWall(s, ...q)), ['drawn', 'drawn', 'drawn', 'drawn', 'noCrayon', 'noCrayon']); R.sendWave(s); assert.equal(P.drawWall(s, ...short.cells[12]), 'later');
});
test('every way shut: they stop and rub a wall out, and on they come', () => {
  const s = at(2); P.drawWall(s, ...s.path.routes[0].cells[1]); R.sendWave(s); s.queue = [{ kind: 'worker', at: 1e9, route: 0 }]; const a = add(s, 'worker'), ev = run(s, 20); assert.ok(types(ev).includes('rubbedOut')); assert.ok(a.d > T * 2 || !s.ants.includes(a));
});
test('a crane pops up at the dotted line and flies straight there. A Fold-Fan knocks it flat for good', () => {
  for (const tall of [false, true]) {
    const s = quiet(3, { tall }), q = s.airways[0]; assert.ok(q); let a = add(s, 'crane', q.d0 - 20); assert.ok(types(run(s, 3)).includes('popUp')); assert.ok(a.up); assert.ok(R.routeLength(s, a) < s.path.routes[0].length, 'it\'s quicker');
    by(s, 'foldfan', a); assert.ok(types(run(s, 3)).includes('flattened6')); assert.ok(!a.up && a.route === 0); run(s, 3); assert.ok(!a.up, 'and it stays flat');
  }
  const s = quiet(3), a = add(s, 'worker', 60); by(s, 'foldfan', a); assert.ok(types(run(s, 6)).includes('poked'), 'paper spikes');
});
test('hedgehogs dust towers white. They come back by themselves, or an inkwell does it', () => {
  const s = quiet(4), a = add(s, 'hedge', 100), t = by(s, 'lollipop', a); a.woozy = 0; for (let i = 0; i < 12 && !(t.white > 0); i++) { a.d = 100; run(s, 0.5); } assert.ok(t.white > 0 && P.blank(t)); s.ants = []; run(s, P.WHITE_SECS + 0.5); assert.ok(!P.blank(t));
  t.white = 9; put(s, 'inkwell', t.x, t.y); assert.ok(types(run(s, 4)).includes('inked')); assert.equal(t.white, 0);
});
test('crayon bees only take their own colour, and a wheel turns the cannon to it', () => {
  const s = quiet(4), a = add(s, 'crayb', 100); assert.equal(P.colour(s, a, 'r'), false); assert.ok(types(R.takeEvents(s)).includes('wrongInk')); const t = by(s, 'paint', a); P.nextInk(s, t, 'r'); put(s, 'wheel', t.x, t.y); run(s, 4); assert.equal(t.hue, 'b'); assert.equal(a.painted, 'b');
});
test('a scribble wants all three colours, once each, and then it falls apart', () => {
  const s = quiet(6), a = add(s, 'scrib', 100); assert.ok(P.colour(s, a, 'r')); assert.ok(!P.colour(s, a, 'r'), 'it\'s got red'); R.hurtAnt(s, a, 99); assert.ok(s.ants.includes(a)); P.colour(s, a, 'y'); P.colour(s, a, 'b'); run(s, 0.2); assert.ok(!s.ants.includes(a)); assert.ok(s.ants.length >= 2 && s.ants.every((q) => q.kind === 'shape'));
});
test('towers slide on a puddle but never off their feet, and a fan dries it up', () => {
  const s = quiet(5), a = add(s, 'inksnail', 160), t = by(s, 'lollipop', a), from = [t.c, t.r].join(); s.ants = []; const wet = () => s.puddles6.push({ x: t.x, y: t.y, dx: 1, dy: 0, r: 50, t: 12, hue: 'b' }); wet();
  const ev = types(run(s, 9)); assert.ok(ev.includes('slipping')); assert.ok(!s.path.keys.has(`${t.c},${t.r}`) && t.c >= 0 && t.c < s.cols); run(s, 6); assert.equal(t.x, (t.c + 0.5) * T); assert.ok(from);
  wet(); put(s, 'fan', t.x, t.y); run(s, 3); assert.equal(s.puddles6.length, 0); add(s, 'inksnail', 60); assert.ok(types(run(s, 5)).includes('dripped'));
});
test('the v1 ruins: a long look, in straight lines only, and a tick-tock walk', () => {
  const s = quiet(7), a = add(s, 'worker'), t = put(s, 'lollipop', 400, 300), same = { ...a }; const spot = (dx, dy) => { let ok = null; for (let d = 0; d < s.path.routes[0].length && ok == null; d += 6) { const p = R.pointAt(s, d, 0); if (Math.abs(p.x - t.x) * dx + Math.abs(p.y - t.y) * dy < T * 0.4) ok = d; } return ok; };
  same.d = spot(1, 0) ?? spot(0, 1); assert.ok(P.paperAim(s, t, same)); assert.ok(!P.paperAim(s, { x: R.antAt(s, same).x + 80, y: R.antAt(s, same).y + 80 }, same)); assert.ok(R.reach(s, t) > R.towerStats('lollipop', 1).range * 2);
  const paces = new Set(); for (let i = 0; i < 40; i++) { s.time = i / 20; paces.add(P.paperPace(s, a) > 0); } assert.equal(paces.size, 2);
});
test('the Badger goes his own way, rubs out walls, and can\'t be hurried past one', () => {
  const s = quiet(8), a = add(s, 'badger', 0, s.burrow), free = add(quiet(8), 'badger', 0, s.burrow); assert.ok(a && free); const p = R.pointAt(s, 160, s.burrow); assert.equal(P.drawWall(s, Math.floor(p.x / T), Math.floor(p.y / T)), 'drawn', 'mid-wave, anywhere');
  assert.ok(types(run(s, 20, () => !s.walls.size)).includes('rubbedOut')); s.pencil.left = 1; run(s, 6); assert.ok(s.pencil.left > 2, 'the crayon grows back');
});
test('folded in half, a tower reaches the other side as well', () => {
  for (const tall of [false, true]) {
    const s = quiet(9, { tall }), a = add(s, 'worker', 200, 0), m = P.mirror(s, R.antAt(s, a)), t = { x: m.x, y: m.y }; assert.ok(P.paperGap(s, R.antAt(s, a), t) > 100); const tap = () => P.tapPage(s, tall ? s.W / 2 : 40, tall ? 40 : s.H / 2);
    assert.equal(tap(), 'fold'); assert.ok(P.paperGap(s, R.antAt(s, a), t) < 1); assert.equal(tap(), 'foldOn'); const ev = types(run(s, P.FOLD_SECS + 0.5)); assert.ok(ev.includes('foldDown')); assert.equal(tap(), 'foldRest'); run(s, P.FOLD_REST); assert.equal(tap(), 'fold');
  }
  const s = at(9); assert.equal(P.tapPage(s, 40, s.H / 2), 'foldLater'); s.wave = 2; R.sendWave(s); assert.ok(s.fold.all, 'every third wave, all the way through');
});
test('a smudge puts towers to sleep, till the Badger scrubs it out', () => {
  const s = quiet(10); assert.equal(s.pal, null); s.wave = 2; s.phase = 'build'; R.sendWave(s); s.queue = [{ kind: 'worker', at: 1e9, route: 0 }]; assert.ok(s.pal, 'he\'s a friend now');
  const p = R.pointAt(s, s.path.routes[0].length - T * 1.5, 0), t = put(s, 'lollipop', p.x, p.y); assert.ok(types(run(s, 20)).includes('blot')); run(s, 14); assert.ok(t.smudged && P.blank(t));
  const a = add(s, 'sketch', s.path.routes[0].length - T * 2); a.painted = 'r'; s.blots[0].x = R.antAt(s, a).x; s.blots[0].y = R.antAt(s, a).y; run(s, 0.1); assert.equal(a.painted, null, 'drained');
  s.ants = []; const b = s.blots[0], n = s.sugar; assert.equal(P.tapPage(s, b.x, b.y), 'fetch'); assert.ok(types(run(s, 12, () => !s.blots.includes(b))).includes('scrubbed')); assert.equal(s.sugar, n + 2); assert.equal(P.tapPage(s, s.pal.x, s.pal.y), s.blots.some((q) => Math.hypot(q.x - s.pal.x, q.y - s.pal.y) < q.r + 26) ? 'fetch' : 'pat');
});
test('the page turns over: other paths, ghosts to build on, and your towers are there when it turns back', () => {
  for (const tall of [false, true]) {
    const s = at(11, { tall }), n = s.towers.length, keys = s.path.keys; assert.ok(n && s.towers.every((t) => t.unfinished)); assert.ok(P.turnPage(s)); assert.notEqual(s.path.keys, keys); assert.equal(s.ghosts.length, n); assert.equal(s.towers.length, 0);
    const g = s.ghosts.find((q) => R.canBuildHere(s, q.c, q.r, 'lollipop')); assert.ok(g, 'room on a ghost'); assert.ok(R.build(s, 'lollipop', g.c, g.r).ghostly); assert.ok(R.reach(s, { x: s.W / 2, y: s.H / 2, kind: 'lollipop', level: 1 }) > 0);
    P.turnPage(s); assert.equal(s.path.keys, keys); assert.equal(s.towers.length, n); assert.equal(s.ghosts.length, 1);
  }
  const s = quiet(11), t = s.towers[0]; put(s, 'paint', t.x, t.y); assert.ok(types(run(s, 5)).includes('cameAlive')); assert.ok(s.towers.some((q) => !q.unfinished && q.kind !== 'paint'));
});
test('everybody gets called out by name, and it\'s all friendly', () => {
  for (const kind of Object.keys(R.ANTS).filter((k) => R.ANTS[k].paper)) for (const first of [true, false]) { const t = callOut(at(1), kind, first).text; assert.ok(t && !/undefined/.test(t), kind); }
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) });
  for (const kind of Object.keys(R.ANTS).filter((k) => R.ANTS[k].paper)) for (const o of [{}, { painted: 'y', had: 'ry', legs: 3, up: true, id: 2, shrug: 1, carry: 2 }, { folding: 0.4, sketching: true, had: 'b', id: 1 }]) for (const a of [0, 3]) drawAnt(ctx, 9, 9, a, R.ANTS[kind].r, kind, 1.2, o);
  for (const kind of P.PAPER_HELPERS) for (const level of [1, 2, 3]) for (const tw of [{}, { hue: 'b', tank: 2, sent: { t: 1 }, spun: 1, poured: 1 }, { white: 3 }]) drawTower(ctx, kind, 9, 9, 56, 1, { level, tw, now: 1.1, aim: 1 }); badger(ctx, 0, 0, 24, 1, { scrub: true, pal: true, face: -1 });
  for (let n = 1; n <= 11; n++) for (const tall of [false, true]) {
    const s = at(n, { tall }), scene = createScene(); s.wave = s.waves - 1; R.autoBuild(s); R.sendWave(s); for (let i = 0; i < 20 * 30; i++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(1 / 30); }
    s.puddles6 = [{ x: 90, y: 90, r: 40, t: 1, hue: 'r' }]; s.blots = [{ x: 60, y: 60, r: 40, id: 1 }]; s.pal ??= { x: 90, y: 90, dir: 1, to: null }; s.spikes = [{ x: 40, y: 40, at: 0, t: 1 }]; s.turnedAt = s.time - 0.4; if (s.sides) P.turnPage(s);
    for (const [i, k] of ['white', 'smudged', 'unfinished', 'sliding'].entries()) if (s.towers[i]) s.towers[i][k] = 1; scene.selected = s.towers[0]; scene.draw(ctx, s, tall ? 400 : 1200, 800, 5000);
    for (const e of [{ type: 'scribbled', hue: 'r', left: 1 }, { type: 'whited', badger: true }, { type: 'scrubbed', sugar: 2 }, { type: 'inkHue', hue: 'b' }, { type: 'dried', fan: true }, { type: 'patted' }]) scene.onEvent({ x: 5, y: 5, ...e }, s); scene.draw(ctx, s, 900, 600, 6000);
  }
  assert.deepEqual(ctx.__bad.slice(0, 3), []);
});
