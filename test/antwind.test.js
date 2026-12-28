// The Toybox Coup's adventure levels (js/antlab/windmaps.js, nestwind.js, nesttoy.js).
// What a robot can reach in them: antdoll, antyarn, antbench, antclock and antgears.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import * as W from '../js/antlab/nestwind.js';
import { NESTS, PAGES } from '../js/antlab/round.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';

const H = 1 / 60, DOLL = 19, CLOCK = 20, YARN = 21, BENCH = 22;
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 60 && !until(s); i++) { N.step(s, typeof keys === 'function' ? keys(s) : keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, ...more });
const types = (ev) => ev.map((e) => e.type);
const fresh = (which) => { const s = N.newNest(null, which); s.ants = []; return s; };

test('the arc\'s four adventure levels come last, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(DOLL, DOLL + 4).map((m) => m.name), ['Inside the Dollhouse', 'The Cuckoo Clock Tower', 'The Kitten\'s Yarn Labyrinth', 'The Shrink-Ray Workbench']);
  assert.deepEqual(NESTS.slice(DOLL, DOLL + 4), [179, 180, 181, 182]); assert.ok(PAGES >= 183);
  for (const m of N.MAPS.slice(DOLL, DOLL + 4)) { assert.equal(m.candies.length, 10); for (const [, , w] of m.signs) assert.match(w, /^[A-Z ]{3,13}$/); }
});
test('button lifts go up and down with you, and wait at whichever floor is under you', () => {
  const s = fresh(DOLL), i = 2, m = s.map.movers[i]; assert.deepEqual(m.lift, [19, 39]); put(s, m.x, 39, { on: i });
  let ev = go(s, (q) => ({ up: q.t < 0.1 ? 1 : 0 }), 4); assert.ok(types(ev).includes('liftGo') && types(ev).includes('liftIn')); assert.equal(s.me.y, 19); assert.ok(s.me.ground);
  assert.equal(N.moverAt(s, i).y, 19); ev = go(s, {}, 0.5); assert.equal(s.me.y, 19); const t = s.t; go(s, (q) => ({ down: q.t < t + 0.1 ? 1 : 0 }), 4); assert.equal(s.me.y, 39);
  put(s, m.x, 25, { ground: false }); assert.equal(N.moverAt(s, i).y, 39); go(s, {}, 2); assert.equal(s.me.y, 39);
});
test('a crank wants its key first, then there\'s a ladder, and it stays there', () => {
  const s = fresh(DOLL), c = s.map.cranks[0]; put(s, c.x, c.y); assert.ok(types(go(s, {}, 0.2)).includes('noKey')); assert.ok(!s.made.attic); assert.equal(N.tileAt(s, 47.5, 10.5), '#');
  s.keys.find((k) => k.kind === 'gold').got = true; assert.ok(types(go(s, {}, 0.2)).includes('made')); assert.equal(N.tileAt(s, 47.5, 10.5), '|');
  const b = N.newNest(JSON.parse(JSON.stringify(N.saveOf(s))), DOLL); assert.ok(b.made.attic); assert.equal(N.tileAt(b, 47.5, 9.5), 'T'); assert.deepEqual(N.newNest({ made: ['nope', 7] }, DOLL).made, {});
});
test('push a ball of yarn off the edge, and it\'s a bridge', () => {
  for (const [i, b] of N.MAPS[YARN].balls.entries()) {
    const s = fresh(YARN), way = Math.sign(b.to - b.x), side = way > 0 ? { right: 1 } : { left: 1 }, back = way > 0 ? { left: 1 } : { right: 1 }; put(s, b.x + way * 2, b.y); go(s, back, 1); assert.equal(s.balls[i], b.x, 'it only wants to go one way');
    put(s, b.x - way * 2, b.y); const ev = go(s, side, 9, (q) => q.made[b.kind]); assert.ok(types(ev).includes('made'), b.kind); go(s, side, 2.5); const [x, y, w] = s.map.spans.find((q) => q.kind === b.kind).shelf; assert.ok(s.me.y <= y && (way > 0 ? s.me.x > x + 2 : s.me.x < x + w - 2), `walking over the ${b.kind} bridge`);
  }
});
test('land on a card with your pogo, and up it flips. On foot, nothing', () => {
  for (const c of N.MAPS[BENCH].cards) { const s = fresh(BENCH); put(s, c.x + 2, c.y); go(s, (q) => ({ up: Math.floor(q.t * 2) % 2 }), 3); assert.ok(!s.made[c.kind]); put(s, c.x + 2, c.y); go(s, (q) => ({ pogo: q.t % 1 < 0.1 && !q.me.pogo ? 1 : 0 }), 2); assert.ok(s.made[c.kind], c.kind); }
});
test('wool is bouncy, and belts carry you along', () => {
  const s = fresh(YARN), [x, y] = s.map.wool[0], top = (keys) => { let q = 99; put(s, x + 2, y - 3, { ground: false }); let hit = false; go(s, (o) => { if (o.me.vy < -2) hit = true; if (hit) q = Math.min(q, o.me.y); return keys; }, 2); return y - q; };
  assert.ok(top({ up: 1 }) > 4); const small = top({}); assert.ok(small > 0.3 && small < 2); go(s, {}, 2); assert.equal(s.me.y, y);
  const b = fresh(BENCH), [bx, by, , v] = b.map.belts[0]; put(b, bx + 3, by); go(b, {}, 1); assert.ok(Math.abs(b.me.x - bx - 3 - v) < 0.2);
});
test('cuckoo perches come and go on the chime', () => {
  const s = fresh(CLOCK), i = s.map.movers.findIndex((m) => m.chime === 0), m = s.map.movers[i], [x, y] = m.from; s.map = { ...s.map, birds: [] };
  s.clock = 0.1; put(s, x, y, { on: i }); assert.ok(types(go(s, {}, W.CHIME - 0.3)).includes('chime') === false); assert.equal(s.me.y, y); assert.ok(types(go(s, {}, 0.8)).includes('chime')); assert.ok(s.me.y > y + 0.3);
});
test('duck, or a cuckoo knocks your hat off. Pendulums bonk you too, unless you\'re on top', () => {
  const s = fresh(CLOCK), q = s.map.birds[3], [x, y, dir, phase] = q; const at = (keys) => { s.clock = W.CHIME * 2 - phase; put(s, x + dir * 1.5, y, { oof: 0 }); return types(go(s, keys, 0.8)); };
  assert.ok(at({}).includes('tumble')); assert.ok(!at({ down: 1 }).includes('tumble')); assert.equal(s.caught, 0);
  const p = fresh(CLOCK), i = p.map.movers.findIndex((m) => m.swing); p.map = { ...p.map, birds: [] }; p.clock = 0; const b = N.moverAt(p, i); put(p, b.x + 1, b.y + 1.6, { ground: false }); assert.ok(types(go(p, {}, 0.2)).includes('tumble'));
  p.clock = 1.5; const c = N.moverAt(p, i); put(p, c.x, c.y, { on: i, oof: 0 }); assert.ok(!types(go(p, {}, 3)).includes('tumble')); assert.ok(Math.abs(p.me.x - N.moverAt(p, i).x) < 1.2, 'still riding');
});
test('a marching toy that\'s run down can\'t see you, and doesn\'t move', () => {
  const s = N.newNest(null, DOLL), a = s.ants.find((q) => q.kind === 'worker'); s.ants = [a]; let still = 0; for (let k = 0; k < 600; k++) { const x = a.x; N.step(s, {}, H); if (a.still) { still++; assert.equal(a.x, x); } } assert.ok(still > 90 && still < 300);
  go(s, {}, 20, () => a.still); a.x = 30; a.dir = 1; put(s, 33, 39); assert.ok(!types(go(s, {}, 1.2)).includes('spotted')); go(s, {}, 9, () => !a.still); a.x = 30; a.dir = 1; a.st = 'walk'; put(s, 33, 39); assert.ok(types(go(s, {}, 1.5)).includes('spotted'));
});
test('noise wakes the kitten, and she only pats you back to your lantern', () => {
  const s = fresh(YARN), q = s.queen; put(s, q.x + 7, q.y); const ev = go(s, (o) => ({ pogo: o.t < 0.1 ? 1 : 0, up: 1 }), 12, (o) => o.me.bubble); assert.ok(types(ev).includes('queen') && types(ev).includes('caught')); assert.equal(s.caught, 1);
});
test('the plug: a pink flash, and smaller and smaller you go', () => {
  const s = fresh(BENCH); assert.equal(s.map.ending, 'shrunk'); for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.ok(types(go(s, {}, W.FLASH + 0.2)).includes('win')); assert.equal(s.phase, 'won');
});
test('the arrow points to a crank once you\'ve got its key', () => { const s = fresh(DOLL); for (const c of s.candies) c.got = true; s.candies[9].got = false; for (const k of s.keys) k.got = true; for (const d of s.doors) d.open = true; put(s, 39, 19); assert.equal(N.hint(s).what, 'wind'); });

const ctxOf = () => Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
test('it all draws, wide and tall', () => {
  const draw = (which, me, more = {}) => {
    const scene = createNestScene(), s = N.newNest(null, which), ctx = ctxOf(); Object.assign(s, more); put(s, ...me);
    for (const type of ['tumble', 'made', 'chime', 'soft', 'spotted']) scene.show({ type, x: me[0], y: me[1], kind: 'cuckoo' }, s);
    for (const [w, h] of [[1200, 750], [390, 800]]) for (const clock of [0.4, 3.6, 5]) { s.clock = clock; scene.draw(ctx, s, w, h, clock, H, { top: 60, bottom: 10 }); }
    assert.deepEqual(ctx.__bad.slice(0, 3), [], N.MAPS[which].name);
  };
  for (let which = DOLL; which <= BENCH; which++) {
    const m = N.MAPS[which], made = Object.fromEntries(W.makings(m).map((q) => [q.kind, true])), madeAt = Object.fromEntries(W.makings(m).map((q) => [q.kind, -0.3]));
    for (const [x, y] of m.lanterns) { draw(which, [x + 0.5, y]); draw(which, [x + 0.5, y], { made, madeAt }); } for (const [x, y] of m.mushrooms) draw(which, [x + 0.5, y, { hid: true, low: true }]);
    for (const q of [...(m.cards ?? []), ...(m.cranks ?? [])]) draw(which, [q.x, q.y, { pogo: true, ground: false }]);
    for (const st of ['sleep', 'dizzy', 'dance', 'chase', 'huh', 'walk']) { const s = N.newNest(null, which); for (const a of s.ants) draw(which, [a.x + 1, a.y], { ants: s.ants.map((q) => ({ ...q, st, t: 2, still: st === 'walk' })) }); }
  }
  for (const awake of [0, 1, 4.5]) draw(YARN, [16, 13], { queen: { ...N.newNest(null, YARN).queen, awake, stir: 0.7 } }); draw(DOLL, [38.5, 39, { on: 0 }]); draw(DOLL, [38.5, 34, { lift: { i: 0, y: 34, to: 29 } }]);
  for (const outT of [0.1, 1.9, 3, 5, 6.5, 8.9]) draw(BENCH, [33, 17], { phase: 'out', outT }); draw(BENCH, [33, 17], { phase: 'won', outT: 9 });
});
test('on the page: tips and things to say, everywhere in all four levels', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play() {} }, onWin() {}, save() {}, extra: { babies: [], letters: false, hexes: false } });
    for (let which = DOLL; which <= BENCH; which++) {
      const m = N.MAPS[which], ctx = ctxOf(); page.start(null, 180, which); page.state.t = 10; let now = 0;
      const spots = [...m.lanterns, ...m.candies, ...m.keys.map((k) => k.slice(1)), ...m.mushrooms, ...(m.cranks ?? []).map((c) => [c.x - 0.4, c.y]), ...(m.movers ?? []).filter((q) => q.lift).map((q) => [q.x - 0.4, q.lift[0]]), ...m.folk.map((f) => [f[1] - 1, f[2]]), ...(m.cards ?? []).map((c) => [c.x + 1.6, c.y]), ...(which === DOLL ? [[14, 39]] : []), ...(which === CLOCK ? [[9, 80], [4, 71]] : []), ...(which === YARN ? [[6, 30], [12, 30], [28, 36]] : [])];
      for (const [x, y] of spots) { put(page.state, x + 0.4, y, { bubble: null, lift: null, pogo: (m.cards ?? []).some((c) => c.y === y && x === c.x + 1.6) }); page.state.phase = 'play'; for (let i = 0; i < 4; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); }
      page.state.phase = 'out'; page.state.outT = 0; page.frame(ctx, 900, 600, now += 200, 0.05, false); assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['run', 'spiral', 'button lift', 'bears', 'gold key', 'cuckoo', 'brass weight', 'gears', 'perches', 'floor\'s moving', 'woolly', 'giant ball of yarn', 'milk', 'giant kitten', 'giant card', 'lamp', 'red plug', 'Queen of Hearts']) assert.ok(said.some((q) => q.toLowerCase().includes(t.toLowerCase())), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
