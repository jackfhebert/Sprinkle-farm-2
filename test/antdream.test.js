// The Backwards Harvest's rules (js/antlab/dream.js, arc7.js, dreamart.js): nobody gets popped, only woken up.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as D from '../js/antlab/dream.js';
import { ARC7 } from '../js/antlab/arc7.js';
import { createScene, drawAnt, drawTower } from '../js/antlab/scene.js';
import { callOut } from '../js/antlab/names.js';
import { fakeCtx } from './fake-ctx.js';

const FIRST = R.LEVELS.findIndex((L) => L.name === 'The Lavender Moon'), T = R.TILE;
const at = (n, opts = {}) => { const s = R.newRound(FIRST + n - 1, opts); s.sugar = 900; return s; };
/** A wave with nobody in it but who we put there. */
const quiet = (n, opts) => { const s = at(n, opts); R.sendWave(s); s.queue = [{ kind: 'pal', at: 1e9, route: 0 }]; s.events = []; return s; };
const add = (s, kind, d = 0, route = 0) => { s.spare(s, kind, route, d); return s.ants.at(-1); };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && !until(s); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
const types = (ev) => ev.map((e) => e.type);
const put = (s, kind, x, y) => {
  let best = null; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (R.canBuildHere(s, c, r, kind)) { const g = Math.hypot((c + 0.5) * T - x, (r + 0.5) * T - y); if (!best || g < best.g) best = { c, r, g }; }
  const t = R.build(s, kind, best.c, best.r); assert.ok(t, kind); return t;
};
const by = (s, kind, a) => { const p = R.antAt(s, a); return put(s, kind, p.x, p.y); };

test('the story\'s ten levels and the big one, in order, after the Margins', () => {
  assert.deepEqual(ARC7.map((L) => L.name), ['The Lavender Moon', 'Don\'t Let Them Un-Pick It', 'Fluffy Trouble', 'Snore Clouds', 'Echoes of Thirty Seconds Ago', 'Mama\'s Shortcut', 'Mirror Dawn', 'Backwards Basket', 'The Double-Switch Night', 'Down to the Crater Rim', 'The Eclipse Conga']);
  assert.equal(R.LEVELS[FIRST - 1].name, 'The Page-Turn Colosseum'); assert.equal(R.pageOf(FIRST), 213); assert.ok(ARC7.every((L) => L.dream && L.start && L.outro));
});
test('candy doesn\'t do a thing. Waking up does, and then they go home', () => {
  const s = quiet(1), a = add(s, 'pal', 100); assert.equal(D.dreamHit(s, a, 0, 'x'), 0); D.rouse(s, a, 999); assert.ok(!D.asleep(a)); assert.ok(s.ants.includes(a), 'a good stretch first'); const d = a.d; run(s, 1); assert.equal(a.d, d);
  const ev = types(run(s, D.YAWN + 0.5)); assert.ok(!s.ants.includes(a)); assert.ok(ev.includes('pop')); assert.ok(s.home.length);
});
test('a rooster wakes everybody its ring rolls over', () => {
  const s = quiet(1), a = add(s, 'jamfox', 100), b = add(s, 'jamfox', 130), hp = [a.hp, b.hp]; by(s, 'rooster', a); assert.ok(types(run(s, 1.5)).includes('cockadoodle')); assert.ok(a.hp < hp[0] && b.hp < hp[1]);
});
test('foxes slip under the first pillow, and want five more minutes', () => {
  const s = quiet(1), a = add(s, 'jamfox', 110); by(s, 'pillow', a); a.d = 40; const ev = types(run(s, 8, () => a.hug > 0)); assert.ok(ev.includes('slipped')); assert.ok(ev.includes('caughtSoft')); const d = a.d; run(s, 0.5); assert.equal(a.d, d, 'comfy');
  const b = add(s, 'jamfox', 0); D.rouse(s, b, 999); assert.ok(D.asleep(b) && b.five > 0); assert.equal(D.rouse(s, b, 999), false); run(s, D.FIVE + 0.2); D.rouse(s, b, 999); assert.ok(!D.asleep(b));
});
test('holding hands makes them harder to wake', () => {
  const s = quiet(1), a = add(s, 'pal', 100), b = add(s, 'pal', 120), c = add(s, 'pal', 400); run(s, 0.1); assert.ok(a.links && b.links && !c.links); const hp = [a.hp, c.hp]; D.rouse(s, a, 1); D.rouse(s, c, 1); assert.ok(hp[0] - a.hp < hp[1] - c.hp);
});
test('a sloth takes a candy and walks backwards. Wake it, and the candy\'s back', () => {
  for (const tall of [false, true]) { const s = quiet(2, { tall }), n = s.candies; const a = add(s, 'sloth'); D.bedtime(s, Object.assign(a, { carry: 0 })); const c = s.candies; assert.ok(c < n && a.carry && a.dir === -1); const d = a.d; run(s, 1); assert.ok(a.d < d); D.rouse(s, a, 999); run(s, 3); assert.ok(s.candies > c); }
});
test('a moflin hums them back to sleep, but not in the sun', () => {
  const s = quiet(3), a = add(s, 'pal', 420), m = add(s, 'moflin', 440); m.max = m.hp = 1e6; D.rouse(s, a, 999); assert.ok(types(run(s, 1)).includes('nodded')); assert.ok(D.asleep(a) && a.humming);
  const ray = D.rayOf(s); assert.equal(ray.cells.length, s.rows); const cell = s.path.cells.findIndex((q) => ray.cells.some((k) => k.join() === q.join())); assert.ok(cell >= 0); a.d = m.d = cell * T; run(s, 0.05); assert.ok(m.sunny && !a.humming); const hp = m.hp; run(s, 0.2); assert.ok(m.hp < hp);
});
test('mirrors turn the sunbeam, and point themselves somewhere good', () => {
  for (const tall of [false, true]) {
    const s = at(3, { tall }), ray = D.rayOf(s), was = D.lit(s), spot = ray.cells.filter((q) => R.canBuildHere(s, ...q, 'sunmirror')).map(([c, r]) => ({ c, r, n: Math.max(...[0, 1].map((turn) => D.lit(s, { c, r, turn }))) })).sort((a, b) => b.n - a.n)[0], t = R.build(s, 'sunmirror', spot.c, spot.r); { assert.ok(D.lit(s) >= was); assert.equal(D.lit(s), spot.n); const end = D.rayOf(s).points.at(-1); D.turnMirror(s, t); assert.notDeepEqual(D.rayOf(s).points.at(-1), end); }
    const h = at(7, { tall }), q = h.hedges[0], turn = q.turn; assert.equal(D.tapNight(h, q.x, q.y), 'hedge'); assert.notEqual(q.turn, turn); assert.ok(!R.canBuildHere(h, q.c, q.r, 'rooster')); let most = 0; for (let m = 0; m < 16; m++) { h.hedges.forEach((o, i) => { o.turn = (m >> i) & 1; }); most = Math.max(most, D.lit(h)); } assert.ok(most >= 8, `${most} squares lit`);
  }
});
test('mirrors can send the beam in a ring without getting stuck', () => {
  const s = at(7); for (let m = 0; m < 16; m++) { s.hedges.forEach((o, i) => { o.turn = (m >> i) & 1; }); assert.ok(D.rayOf(s).cells.length < 200); }
});
test('a Zzz bubble sends a tower to sleep. A tap pops it, a tap wakes the tower, and toast sees it off', () => {
  const s = quiet(4), a = add(s, 'snorebee', 100); a.hp = a.max = 1e6; const t = by(s, 'rooster', a); run(s, 6, () => s.zzz.length); const n = s.sugar; assert.equal(D.tapNight(s, s.zzz[0].x, s.zzz[0].y), 'zzz'); assert.equal(s.sugar, n + 1);
  a.d = 100; assert.ok(types(run(s, 14, () => t.lull > 0)).includes('lulled')); s.zzz = []; const c = types(run(s, 1.5)); assert.ok(!c.includes('cockadoodle')); s.zzz = []; assert.equal(D.tapNight(s, t.x, t.y), 'woke'); assert.equal(t.lull, 0);
  put(s, 'toast', t.x, t.y); s.zzz = [{ id: 99, x: t.x + 30, y: t.y, to: t.id, t: 0 }]; assert.ok(run(s, 0.1).some((e) => e.type === 'zzzPop' && e.toast)); assert.equal(D.tapNight(s, -500, -500), false);
});
test('toast: slower going by, and breakfast for anybody who wakes up there', () => {
  const s = quiet(4), a = add(s, 'pal', 100), t = by(s, 'toast', a); run(s, 0.1); assert.ok(a.sniff && D.drift(s, a) < 1); const n = s.sugar; D.rouse(s, a, 999); assert.ok(types(run(s, 1)).includes('breakfast')); assert.ok(s.sugar >= n + D.TOASTY); assert.ok(t);
});
test('build a tower, and two waves on its Echo Dino turns up, hardly bothered by that sort', () => {
  const s = at(5); put(s, 'pillow', 300, 300); const seen = []; for (let w = 0; w < 4; w++) { R.sendWave(s); seen.push(s.queue.filter((q) => q.kind === 'echodino').length); s.queue = []; s.ants = []; s.phase = 'build'; } assert.equal(seen.reduce((a, b) => a + b), 1, seen.join()); assert.equal(seen[0], 0);
  const q = quiet(5), a = add(q, 'echodino', 100); a.echo = 'rooster'; const hp = a.hp; D.rouse(q, a, 1, 'rooster'); const shy = hp - a.hp; D.rouse(q, a, 1, 'pillow'); assert.ok(hp - a.hp - shy > shy * 3);
});
test('Mama Dino rumbles first, and then stomps everybody in her lane', () => {
  for (const tall of [false, true]) {
    const s = quiet(6, { tall }), m = s.mama, k = s.path.cells.findIndex(([c, r]) => Math.abs(((c + 0.5) * T - m.from.x) * (m.to.y - m.from.y) - ((r + 0.5) * T - m.from.y) * (m.to.x - m.from.x)) / m.long < 5); assert.ok(k > 0); const a = add(s, 'pal', k * T), hp = a.hp; a.hug = 99;
    const ev = types(run(s, 22, () => a.hp < hp)); assert.ok(ev.indexOf('rumble') < ev.indexOf('mama') && ev.includes('stomp')); assert.ok(a.hp < hp);
  }
  const s = at(6); for (let c = 0; c < s.cols; c++) assert.ok(!R.canBuildHere(s, c, 4, 'rooster'), 'keep her lane clear');
});
test('the basket starts empty, the sloths have ten between them, and you can get them all', () => {
  const s = at(8), n = ARC7[7].waves.flat().filter(([k]) => k === 'sloth').reduce((t, q) => t + q[1], 0); assert.equal(s.candies, 0); assert.equal(s.held, 10); assert.ok(n >= 10); R.sendWave(s); run(s, 1); assert.notEqual(s.phase, 'lost', 'an empty basket isn\'t losing yet');
});
test('every other wave goes home backwards', () => {
  const s = at(9); assert.ok(!D.backwards(s)); R.sendWave(s); assert.ok(!D.backwards(s)); s.queue = []; s.ants = []; s.phase = 'build'; R.sendWave(s); assert.ok(D.backwards(s)); run(s, 1.5); assert.ok(s.ants.length && s.ants.every((a) => a.dir === -1 && a.rewind));
});
test('a pedestal does what it heard, two seconds later', () => {
  const s = quiet(8), a = add(s, 'pal', 100); a.hp = a.max = 1e6; const t = by(s, 'rooster', a); put(s, 'pedestal', t.x, t.y); a.hug = 99; const ev = run(s, 4); assert.ok(ev.some((e) => e.type === 'listening')); assert.ok(ev.some((e) => e.type === 'cockadoodle' && e.echo));
});
test('wake enough of them, and the dawn bell rings right across the board', () => {
  for (const tall of [false, true]) { const s = quiet(10, { tall }); assert.equal(D.tapNight(s, s.bell.x, s.bell.y), 'bellSoon'); s.bell.n = s.bell.need; const a = add(s, 'pal', 30), b = add(s, 'pal', 900), hp = b.hp; b.hug = a.hug = 99; assert.equal(D.tapNight(s, s.bell.x, s.bell.y), 'bell'); run(s, 5); assert.ok(b.hp < hp && !D.asleep(a) || a.hp < a.max); assert.equal(s.ripples.length, 0); }
});
test('in the eclipse there\'s no sunbeam, and then it comes back', () => {
  const s = quiet(11), e = s.level.eclipse; assert.ok(!D.eclipsed(s)); assert.ok(types(run(s, e.on + 0.5)).includes('eclipse')); assert.ok(D.eclipsed(s)); run(s, e.off); assert.ok(!D.eclipsed(s));
});
test('everybody gets called out by name, and it\'s all friendly', () => {
  for (const kind of Object.keys(R.ANTS).filter((k) => R.ANTS[k].dream)) for (const first of [true, false]) { const t = callOut(at(1), kind, first).text; assert.ok(t && !/undefined/.test(t), kind); }
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) });
  for (const kind of Object.keys(R.ANTS).filter((k) => R.ANTS[k].dream)) for (let id = 0; id < 8; id++) for (const o of [{}, { awake: true, still: true, carry: 2 }]) for (const a of [0, 3]) drawAnt(ctx, 9, 9, a, R.ANTS[kind].r, kind, 1.2, { id, ...o });
  for (const kind of D.DREAM_HELPERS) for (const level of [1, 2, 3]) for (const tw of [{}, { rang: 1, turn: 0, turnedAt: 1, busy: 2 }]) drawTower(ctx, kind, 9, 9, 56, 1, { level, tw, now: 1.1, aim: 1 });
  for (let n = 1; n <= 11; n++) for (const tall of [false, true]) {
    const s = at(n, { tall }), scene = createScene(); s.wave = s.waves - 1; R.autoBuild(s); R.sendWave(s); for (let i = 0; i < 20 * 30; i++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(1 / 30); if (i % 60 === 0) scene.draw(ctx, s, tall ? 400 : 1200, 800, i * 33); }
    s.zzz = [{ id: 1, x: 50, y: 50, to: 1, t: 1 }]; if (s.towers[0]) s.towers[0].lull = 3; if (s.bell) s.bell.n = s.bell.need; if (s.mama) s.mama.d = s.mama.long / 2; if (s.level.eclipse) s.nightT = s.level.eclipse.on + 1; if (s.ants[0]) Object.assign(s.ants[0], { woke: 0.4, five: 1, humming: true }); scene.selected = s.towers[0]; scene.draw(ctx, s, 900, 600, 5000);
  }
  assert.deepEqual(ctx.__bad.slice(0, 3), []);
});
