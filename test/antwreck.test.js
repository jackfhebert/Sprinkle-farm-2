// The Saltwater Postal Service's sneaking levels (js/antlab/seamaps.js, nestwet.js, nestsea.js).
// The Pearl Sorting Room and the Whirlpool Elevator are explored in antpearl.test.js and antwhirl.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import * as W from '../js/antlab/nestwet.js';
import { NESTS, PAGES } from '../js/antlab/round.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';
import { explore } from './nestrobot.js';

const H = 1 / 60, WRECK = 14, WHALE = 15, PEARL = 16, BRIG = 17, WHIRL = 18;
const go = (s, keys, secs) => { const ev = []; for (let i = 0; i < secs * 60; i++) { N.step(s, typeof keys === 'function' ? keys(s) : keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, ...more });
const types = (ev) => ev.map((e) => e.type);
const fresh = (which) => { const s = N.newNest(null, which); s.ants = []; return s; };
const from = (which) => ({ ...N.newNest(null, which).me });
const allOf = (which, doors) => {
  const m = N.MAPS[which], all = explore(from(which), doors, { which });
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.keys.map(([kind]) => kind), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), `${m.name}: ${k}`);
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
};

test('the arc\'s five adventure levels come last, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(WRECK, WRECK + 5).map((m) => m.name), ['Wreck of the S.S. Licorice', 'Inside the Sunk Whale', 'The Pearl Sorting Room', 'The Taffybeard Brig', 'The Whirlpool Elevator']);
  assert.deepEqual(NESTS.slice(WRECK, WRECK + 5), [163, 164, 165, 166, 167]); assert.ok(PAGES >= 168);
  for (const m of N.MAPS.slice(WRECK, WRECK + 5)) { assert.equal(m.candies.length, 10); for (const [, , w] of m.signs) assert.match(w, /^[A-Z ]{3,13}$/); }
});
test('the wreck: everything can be reached, and nowhere is a dead end', () => allOf(WRECK, ['pink', 'blue']));
test('the whale: the same', () => allOf(WHALE, ['pink']));
test('the brig: the same', () => allOf(BRIG, ['pink', 'blue']));
test('every key can be reached before its own door is open', () => {
  for (const which of [WRECK, WHALE, BRIG]) { const none = explore(from(which), [], { which }).got; assert.ok(none.has('pink'), N.MAPS[which].name); if (which !== WHALE && !none.has('blue')) assert.ok(explore(from(which), ['pink'], { which }).got.has('blue'), N.MAPS[which].name); }
});

test('the deck slides you about, unless you duck', () => {
  const slid = (keys) => { const s = fresh(WRECK); put(s, 11, 30); go(s, keys, 2.5); return Math.abs(s.me.x - 11); };
  assert.ok(slid({}) > 1); assert.ok(slid({ down: 1 }) < 0.05);
});
test('barrels: they roll down every deck, knock you over but never catch you, and you can bounce on top', () => {
  const s = fresh(WRECK), seen = new Set(); for (let i = 0; i < 40; i++) { s.clock = i; for (const b of W.rollers(s)) seen.add(Math.round(b.y)); }
  for (const y of [11, 16, 21, 26, 30]) assert.ok(seen.has(y), `deck ${y}`);
  s.clock = 0; const b = W.rollers(s).find((q) => Math.abs(q.dx) > 0.9 && q.y === 16); put(s, b.x + 2, 16, { oof: 0 }); let ev = go(s, {}, 1.5);
  assert.ok(types(ev).includes('tumble') && !types(ev).includes('caught')); assert.equal(s.caught, 0); assert.equal(types(ev).filter((t) => t === 'tumble').length, 1);
  const q = fresh(WRECK), c = W.rollers(q).find((o) => Math.abs(o.dx) > 0.9 && o.y === 16); put(q, c.x + c.dx * 1.2, 14, { ground: false, vy: 3 }); ev = go(q, {}, 0.6); assert.ok(types(ev).includes('hopOn'));
  const l = fresh(WRECK), [x, y] = l.map.lanterns[4]; l.lantern = 4; put(l, x + 0.5, y); l.map = { ...l.map, tilt: null }; assert.ok(!types(go(l, {}, 12)).includes('tumble'), 'safe by your lantern');
});
test('soggy ladders: stop, and you slip down', () => { const s = fresh(WRECK); put(s, 44.5, 28.5, { rope: true, ground: false }); go(s, {}, 1); assert.ok(s.me.y > 29); });

test('the whale\'s breath pushes you about in the air, never through a wall', () => {
  const s = fresh(WHALE); s.clock = 1; put(s, 39.5, 18, { ground: false }); go(s, {}, 0.5); assert.ok(s.me.x > 39.8);
  put(s, 53.6, 24, { ground: false }); s.clock = 1; go(s, {}, 0.3); assert.ok(s.me.x < 54);
});
test('a gramophone makes everybody near it dance, and nobody catches you while they do', () => {
  const s = N.newNest(null, WHALE), [x, y, far] = s.map.gramophones[0], near = s.ants.filter((a) => Math.hypot(a.x - x, a.y - y) < far); put(s, x, y);
  assert.ok(types(go(s, {}, 0.1)).includes('music')); assert.ok(near.length >= 2 && near.every((a) => a.st === 'dance'));
  put(s, near[0].x, near[0].y); assert.ok(!types(go(s, {}, 3)).some((t) => t === 'caught' || t === 'spotted')); go(s, {}, W.RECORD); assert.ok(near.every((a) => a.st !== 'dance'));
});
test('barnacle trampolines, the geyser that comes and goes, and the lost clerk', () => {
  const s = fresh(WHALE), [x, y] = s.map.beetles[0]; put(s, x, y - 4, { ground: false }); let top = 99; go(s, (q) => { top = Math.min(top, q.me.y); return { up: 1 }; }, 2.5); assert.ok(top < y - 7);
  const v = s.map.vents[0]; s.clock = 0; assert.ok(W.blows(s, v)); s.clock = v[3] * 0.8; assert.ok(!W.blows(s, v));
  put(s, s.map.clerk[0] - 1, s.map.clerk[1]); assert.equal(types(go(s, {}, 1)).filter((t) => t === 'clerk').length, 1);
});

test('a water slide whooshes you off the end, and you can jump off half-way', () => {
  N.MAPS[PEARL].slides.forEach((pts, i) => {
    const s = fresh(PEARL), side = Math.sign(pts[1][0] - pts[0][0]); put(s, pts[0][0] - side * 0.2, pts[0][1]);
    const ev = go(s, (q) => (q.me.slide ? {} : side > 0 ? { right: 1 } : { left: 1 }), 6), off = ev.find((e) => e.type === 'whee'); assert.ok(types(ev).includes('slide') && off, `slide ${i}`);
    assert.ok(Math.hypot(off.x - pts.at(-1)[0], off.y - pts.at(-1)[1]) < 0.1); assert.ok(!types(ev).includes('caught'));
  });
  const s = fresh(PEARL); put(s, 10, 27.5, { ground: false, slide: { i: 2, d: 6, v: 8 } }); go(s, { up: 1 }, 0.1); assert.equal(s.me.slide, null); assert.ok(s.me.vy < -5);
});
test('valves turn the tubes round, and send pearls to open the shell doors', () => {
  for (const tube of N.MAPS[PEARL].tubes) for (const on of [0, 1]) { const s = fresh(PEARL); s.levers[tube.lever] = on; const [x, y] = tube.ways[on][0], end = tube.ways[on].at(-1); put(s, x, y); go(s, (q) => (q.me.tube ? {} : { down: q.t < 0.1 ? 1 : 0 }), 6); assert.ok(Math.hypot(s.me.x - end[0], s.me.y - end[1]) < 1, `${tube.lever} ${on}`); }
  for (const q of N.MAPS[PEARL].pearls) {
    const s = fresh(PEARL), l = s.map.levers.find((o) => o.kind === q.lever), d = s.doors.find((o) => o.kind === q.door); assert.ok(!d.open); put(s, l.x, l.y);
    const ev = go(s, {}, N.trackLong(q.pts) / W.PEARL + 0.5); assert.ok(types(ev).includes('pearl') && types(ev).includes('pearlIn') && d.open);
    assert.ok(N.newNest(N.saveOf(s), PEARL).doors.find((o) => o.kind === q.door).open, 'and it stays open');
  }
  const s = fresh(PEARL); put(s, 48.6, 14); assert.ok(types(go(s, {}, 0.2)).includes('locked')); assert.ok(['valve', 'candy'].includes(N.hint(s).what));
});

test('in a barrel, pirates only notice you if you move', () => {
  const meet = (keys, dressed = true) => { const s = N.newNest(null, BRIG), a = s.ants.find((q) => q.kind === 'worker'); s.ants = [a]; Object.assign(a, { x: 40, y: 16, lo: 40, hi: 40, dir: -1, st: 'pause', t: 99 }); put(s, 35.6, 16, { dressed }); return types(go(s, keys, 1.9)); };
  assert.ok(!meet({}).includes('spotted')); assert.ok(meet({}, false).includes('spotted')); assert.ok(meet((q) => (Math.floor(q.t * 2) % 2 ? { left: 1 } : { right: 1 })).includes('spotted'));
});
test('stand on a sleepy nose: it tickles, and up you go', () => {
  const s = fresh(WHIRL), i = s.map.movers.findIndex((m) => m.nose), { x, y } = N.moverAt(s, i); s.map = { ...s.map, rollers: [] }; put(s, x, y, { on: i }); let top = 99;
  const ev = go(s, (q) => { top = Math.min(top, q.me.y); return {}; }, W.TICKLE + 1.2); assert.ok(types(ev).includes('achoo')); assert.ok(y - top > 6);
  assert.equal(s.map.movers.filter((m) => m.nose).length, 6, 'all six of her');
});
test('rafts go round, and carry you with them', () => { const s = fresh(WHIRL); s.map = { ...s.map, rollers: [] }; const { x, y } = N.moverAt(s, 1); put(s, x, y, { on: 1 }); go(s, {}, 4); const m = N.moverAt(s, 1); assert.ok(Math.abs(s.me.x - m.x) < 1.4 && Math.abs(s.me.y - m.y) < 0.05); assert.ok(Math.hypot(m.x - x, m.y - y) > 5); });
test('the last two end with a party, and with the pier at dawn', () => {
  for (const [which, how] of [[BRIG, 'party'], [WHIRL, 'dawn']]) { const s = fresh(which); assert.equal(s.map.ending, how); for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.ok(types(go(s, {}, W.ENDING + 0.5)).includes('win')); assert.equal(s.phase, 'won'); }
});

const ctxOf = () => Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
test('it all draws, wide and tall', () => {
  const draw = (which, me, more = {}) => {
    const scene = createNestScene(), s = N.newNest(null, which), ctx = ctxOf(); Object.assign(s, more); put(s, ...me);
    for (const type of ['tumble', 'achoo', 'pearlIn', 'clerk', 'whee', 'spotted', 'hello', 'hmm']) scene.show({ type, x: me[0], y: me[1], kind: type === 'pearlIn' ? 'pearl' : 'mail' }, s);
    for (const [w, h] of [[1200, 750], [390, 800]]) for (const t of [1, 2.6]) scene.draw(ctx, s, w, h, t, H, { top: 60, bottom: 10 });
    assert.deepEqual(ctx.__bad.slice(0, 3), [], N.MAPS[which].name);
  };
  for (let which = WRECK; which <= WHIRL; which++) for (const [x, y] of N.MAPS[which].lanterns) draw(which, [x + 0.5, y]);
  draw(WRECK, [62, 28, { swim: true }]); draw(WRECK, [20, 30, { hid: true, low: true }]); draw(WHALE, [46, 29], { records: [5, 0] }); draw(PEARL, [36, 26, { slide: { i: 0, d: 14, v: 8 } }], { rolling: { pearl: 4, rosy: 9 } }); draw(BRIG, [30, 16, { dressed: true }]); draw(WHIRL, [14, 46, { on: 4, tickle: 0.7 }]);
  for (const which of [BRIG, WHIRL]) for (const outT of [0.1, 3, 6.5]) draw(which, [20, 28], { phase: 'out', outT }); draw(BRIG, [20, 28], { phase: 'won', outT: 9 });
  for (let which = WRECK; which <= WHIRL; which++) for (const st of ['sleep', 'dizzy', 'dance', 'chase', 'huh', 'walk']) { const s = N.newNest(null, which), a = s.ants[0]; draw(which, [a.x + 1, a.y], { ants: s.ants.map((q) => ({ ...q, st, t: 2 })) }); }
});
test('on the page: tips and things to say, everywhere in all five levels', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play() {} }, onWin() {}, save() {}, extra: { babies: [], letters: false, hexes: false } });
    for (let which = WRECK; which <= WHIRL; which++) {
      const m = N.MAPS[which], ctx = ctxOf(); page.start(null, 164, which); page.state.t = 10; let now = 0;
      const spots = [...m.lanterns, ...m.candies, ...m.keys.map((k) => k.slice(1)), ...m.mushrooms, ...(m.levers ?? []).map((l) => [l.x - 0.4, l.y]), ...(m.gramophones ?? []).map(([x, y]) => [x - 0.4, y]), ...(m.pegs ?? []), ...(m.clerk ? [m.clerk] : []), ...(m.doors.map((d) => [d.x - 1.2, d.y + d.high]))];
      for (const [x, y] of spots) { put(page.state, x + 0.4, y, { bubble: null }); page.state.phase = 'play'; for (let i = 0; i < 3; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); }
      page.state.phase = 'out'; page.state.outT = 0; page.frame(ctx, 900, 600, now += 200, 0.05, false); assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['rocking', 'gramophone', 'DANCE', 'lost postal clerk', 'white pearl', 'You\'re a barrel', 'surprise party', 'Junk mail', 'Rafts', 'Scylla']) assert.ok(said.some((q) => q.toLowerCase().includes(t.toLowerCase())), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
