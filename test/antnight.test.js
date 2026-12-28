// The Midnight Tailors' sneaking levels (js/antlab/nightmaps.js, nestnight.js). The Clothesline has its own file.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { NESTS, PAGES } from '../js/antlab/round.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';
import { explore } from './nestrobot.js';

const H = 1 / 60, HEDGES = 10, LINES = 11, STAGE = 12, ATTIC = 13;
const go = (s, keys, secs) => { const ev = []; for (let i = 0; i < secs * 60; i++) { N.step(s, keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, ...more });
const types = (ev) => ev.map((e) => e.type);
const from = (which) => ({ ...N.newNest(null, which).me });
const allOf = (which) => {
  const m = N.MAPS[which], all = explore(from(which), ['pink', 'blue'], { which });
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.keys.map(([kind]) => kind), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), `${m.name}: ${k}`);
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out'); assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
};

test('the arc\'s four sneaking levels come last, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(HEDGES, HEDGES + 4).map((m) => m.name), ['The Moonlit Hedges', 'The Patchwork Clothesline', 'The Opossum Theater', 'The Burglar\'s Attic']);
  assert.deepEqual(NESTS.slice(HEDGES, HEDGES + 4), [148, 149, 150, 151]); assert.ok(PAGES >= 152);
});
test('the hedges: everything can be reached, and nowhere is a dead end', () => allOf(HEDGES));
test('the theater: the same', () => allOf(STAGE));
test('the attic: the same', () => allOf(ATTIC));
test('every key can be reached before its own door is open', () => {
  for (const which of [HEDGES, STAGE, ATTIC]) {
    const none = explore(from(which), [], { which }).got; assert.ok(none.has('pink'), N.MAPS[which].name);
    if (!none.has('blue')) assert.ok(explore(from(which), ['pink'], { which }).got.has('blue'), N.MAPS[which].name);
  }
});

const meet = (st) => { const s = N.newNest(null, HEDGES), a = s.ants.find((q) => q.kind === 'worker'); s.ants = [a]; Object.assign(a, { x: 36, y: 18, lo: 36, hi: 36, dir: -1, st, t: 99 }); put(s, 33, 18); return s; };
test('the Play-Dead Cloak: duck, press Faint, and owls look right past you, until you get up', () => {
  const s = meet('pause'); let ev = go(s, { gum: 1 }, 0.05); assert.ok(types(ev).includes('duckFirst') && !s.me.faint, 'standing up it does nothing');
  go(s, {}, 0.05); ev = [...go(s, { down: 1 }, 0.05), ...go(s, { down: 1, gum: 1 }, 0.05)]; assert.ok(types(ev).includes('faint') && s.me.faint);
  ev = go(s, {}, 4); assert.ok(!types(ev).includes('spotted') && s.me.faint, 'and you stay down without holding anything');
  Object.assign(s.ants[0], { x: 33.2, lo: 33.2, hi: 33.2 }); ev = go(s, {}, 1); assert.ok(!types(ev).includes('caught'), 'it steps right over you');
  Object.assign(s.ants[0], { x: 36, lo: 36, hi: 36 }); ev = go(s, { left: 1 }, 0.1); assert.ok(types(ev).includes('getUp') && !s.me.faint);
  const awake = meet('pause'); assert.ok(types(go(awake, {}, 2)).includes('spotted'), 'without it, they see you');
});
test('playing dead doesn\'t fool an owl that\'s already after you', () => {
  const s = meet('chase'); s.ants[0].lo = 30; s.ants[0].t = 2; s.me.faint = true; s.me.low = true; assert.ok(types(go(s, {}, 2)).includes('caught'));
});
test('an owl on a perch looks one way and then the other', () => {
  const s = N.newNest(null, HEDGES), a = s.ants.find((q) => q.kind === 'perch'); s.ants = [a]; const x = a.x, seen = new Set();
  for (let i = 0; i < 8; i++) { go(s, {}, 1); seen.add(a.dir); } assert.equal(seen.size, 2); assert.equal(a.x, x);
});
test('an applause lever drops a chandelier on the crows, even the ones in buckets, and it goes back up', () => {
  N.MAPS[STAGE].chandeliers.forEach((c, i) => {
    const s = N.newNest(null, STAGE), l = s.map.levers.find((q) => q.kind === c.kind); put(s, l.x, l.y);
    const ev = go(s, {}, 1); assert.ok(types(ev).includes('chandelier'));
    const under = s.ants.filter((a) => a.y === c.y && Math.abs(a.x - c.x) < 4.5); assert.ok(under.length >= 2 && under.every((a) => a.st === 'dizzy') && under.some((a) => a.kind === 'guard'), c.kind);
    go(s, {}, N.STARS + 2); assert.equal(s.drops[i], 0); assert.ok(under.every((a) => a.st !== 'dizzy'));
  });
});
test('lamplight finds you if you stay in it, but not when the lever\'s the other way, or you\'re hiding or playing dead', () => {
  const l = N.MAPS[ATTIC].lamps[0], stand = (more = {}, on = l.on) => { const s = N.newNest(null, ATTIC); s.ants = []; s.levers[l.kind] = on; put(s, (l.x0 + l.x1) / 2, l.y, more); return go(s, {}, 2).filter((e) => e.type === 'caught'); };
  assert.deepEqual(stand().map((e) => e.by), ['lamp']); assert.deepEqual(stand({}, 1 - l.on), []); assert.deepEqual(stand({ faint: true, low: true }), []);
  const s = N.newNest(null, ATTIC); s.ants = []; put(s, l.x0 - 0.5, l.y); assert.ok(!types(go(s, { right: 1 }, 1.4)).includes('caught') || (l.x1 - l.x0) / N.LAMP > 5, 'a quick dash');
});
test('no lantern stands in lamplight, and each lamp can be switched off', () => {
  const m = N.MAPS[ATTIC]; for (const l of m.lamps) { assert.ok(m.levers.some((q) => q.kind === l.kind)); for (const [x, y] of m.lanterns) assert.ok(!(y === l.y && x + 0.5 > l.x0 && x + 0.5 < l.x1), `${x},${y}`); }
});
test('with all the candy, the Burglar shows you what\'s out of the window', () => {
  const s = N.newNest(null, ATTIC); s.ants = []; for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y);
  assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.equal(s.phase, 'out'); assert.ok(types(go(s, {}, N.LOOKOUT + 0.5)).includes('win')); assert.equal(s.phase, 'won');
});

test('it all draws: owls, crows, washing lines, chandeliers, lamps, playing dead and the six in the fog', () => {
  const draw = (which, me, more = {}) => {
    const scene = createNestScene(), s = N.newNest(null, which), ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) }); Object.assign(s, more); put(s, ...me);
    for (const type of ['chandelier', 'faint', 'getUp']) scene.show({ type, x: me[0], y: me[1] }, s);
    for (const [W, Hi] of [[1200, 750], [390, 800]]) for (const t of [1, 2.6]) scene.draw(ctx, s, W, Hi, t, H, { top: 60, bottom: 10 });
    assert.deepEqual(ctx.__bad.slice(0, 3), [], N.MAPS[which].name);
  };
  draw(HEDGES, [40, 18, { faint: true, low: true }]); draw(HEDGES, [28.5, 18, { hid: true, low: true }]); draw(HEDGES, [55, 28]);
  draw(LINES, [47, 26, { glide: true, ground: false }]); draw(LINES, [25, 24, { cart: 0 }]); draw(STAGE, [32, 18], { drops: [0.2, 3, 9.9] }); draw(STAGE, [52, 28]);
  draw(ATTIC, [36, 30, { glare: 0.5 }]); for (const outT of [0.1, 3, 6.5]) draw(ATTIC, [55.5, 16], { phase: 'out', outT }); draw(ATTIC, [55.5, 16], { phase: 'won', outT: 7 });
});
test('on the page: tips, levers and the Faint button, everywhere in all four levels', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play() {} }, onWin() {}, save() {}, extra: { babies: [], letters: false, hexes: false } });
    for (const which of [HEDGES, LINES, STAGE, ATTIC]) {
      const m = N.MAPS[which], ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) }); page.start(null, 149, which); page.state.t = 10; let now = 0;
      assert.equal(els.gumBtn.hidden, !m.cloak);
      for (const [x, y] of [...m.lanterns, ...m.candies, ...m.keys.map((k) => k.slice(1)), ...m.mushrooms, ...(m.levers ?? []).map((l) => [l.x - 0.4, l.y]), ...(m.lamps ?? []).map((l) => [l.x0 + 2, l.y])]) { put(page.state, x + 0.4, y, { bubble: null }); page.state.phase = 'play'; for (let i = 0; i < 4; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); }
      page.key({ key: 'ArrowDown', code: 'D' }, true); page.key({ key: 'f', code: 'F' }, true); put(page.state, m.lanterns[0][0] + 0.5, m.lanterns[0][1], { bubble: null }); page.state.phase = 'play'; for (let i = 0; i < 4; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false);
      assert.equal(Boolean(page.state.me.faint), Boolean(m.cloak), m.name); page.key({ code: 'D' }, false); page.key({ code: 'F' }, false);
      assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['Play-Dead Cloak', 'playing dead', 'CRASH', 'Lamp off by the sock pile', 'lamplight']) assert.ok(said.some((q) => q.toLowerCase().includes(t.toLowerCase())), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
