// The Unfinished Margins' adventure levels (js/antlab/inkmaps.js, nestink.js, nestpaper.js).
// What a robot can reach in them: antjars, antfolds, antrubber, antruins and antstairs.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { NESTS, PAGES } from '../js/antlab/round.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';

const H = 1 / 60, MARGIN = 26, ROOFS = 27, CANYON = 28, RUINS = 29, STAIRS = 30, ALL = [MARGIN, ROOFS, CANYON, RUINS, STAIRS];
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 60 && !until(s); i++) { N.step(s, typeof keys === 'function' ? keys(s) : keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, ...more });
const types = (ev) => ev.map((e) => e.type);
const fresh = (which) => { const s = N.newNest(null, which); s.ants = []; return s; };

test('the arc\'s five adventure levels come last, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(26, 31).map((m) => m.name), ['The Margin Scribbles', 'Origami Rooftops', 'The Rubber-Eraser Canyon', 'The v1 Prototype Ruins', 'The Wet-Paint Staircase']);
  assert.deepEqual(NESTS.slice(26, 31), [208, 209, 210, 211, 212]); assert.ok(PAGES >= 213);
  for (const w of ALL) { const m = N.MAPS[w]; assert.equal(m.candies.length, 10); assert.ok(m.baby && m.secrets.length); for (const [, , t] of m.signs) assert.match(t, /^[A-Z0-9 ]{3,13}$/); }
});
test('jump on a paint jar, and its platforms are real', () => {
  for (const q of N.MAPS[MARGIN].jars) {
    const s = fresh(MARGIN), [x, y, w] = s.map.spans.find((o) => o.kind === q.kind).shelf, stands = () => { put(s, x + w / 2, y - 0.3, { ground: false }); go(s, {}, 0.5); return s.me.y === y; };
    assert.equal(stands(), false, 'only an outline'); put(s, q.x, q.y - 2, { ground: false }); const ev = go(s, {}, 0.6); assert.ok(ev.some((e) => e.type === 'made' && e.how === 'jar'));
    assert.equal(stands(), true, 'painted'); assert.ok(N.newNest(JSON.parse(JSON.stringify(N.saveOf(s))), MARGIN).made[q.kind], 'and it stays painted');
  }
});
test('the nearer the end of a ruler, the higher you jump', () => {
  for (const [x, y, w, side] of N.MAPS[MARGIN].rulers) { const top = (at) => { const s = fresh(MARGIN); put(s, at, y); let q = y; go(s, () => { q = Math.min(q, s.me.y); return { up: 1 }; }, 0.9); return y - q; }; const a = top(x + 0.4), b = top(x + w - 0.4); assert.ok(side > 0 ? b > a + 2 : a > b + 2); }
});
test('duck on a dotted line, and walls fold down into bridges', () => {
  const s = fresh(ROOFS), [bx, by] = s.map.spans[0].block; assert.ok(N.solidAt(s, bx + 0.5, by + 1)); put(s, 11, 22); go(s, {}, 0.5); assert.ok(!s.made.bridge, 'only if you duck');
  assert.ok(go(s, { down: 1 }, 0.3).some((e) => e.type === 'made' && e.how === 'crease')); assert.ok(!N.solidAt(s, bx + 0.5, by + 1)); put(s, 15.5, 22); go(s, {}, 0.5); assert.equal(s.me.y, 22, 'over the gap');
});
test('the giant rubber: hang about and it gets you, but a keen runner always gets away', () => {
  N.MAPS[CANYON].chases.forEach((c, i) => {
    const dir = Math.sign(c.to - c.from), way = dir > 0 ? 'right' : 'left', start = () => { const s = fresh(CANYON); s.lantern = s.map.lanterns.findIndex(([x, y]) => y === c.floor && (c.from - x) * dir > 0 && (c.from - x) * dir < 12); put(s, c.from - dir, c.floor); return s; };
    const slow = start(); assert.ok(types(go(slow, { [way]: 1 }, 0.8)).includes('rubber')); const ev = go(slow, {}, 12, () => slow.me.bubble); assert.ok(ev.some((e) => e.type === 'caught' && e.by === 'rubber')); go(slow, {}, 5); assert.ok((c.from - slow.me.x) * dir > 0, 'back before the line'); assert.equal(slow.rubbers[i], null);
    for (const clock of [0, 2.5, 5, 7.7]) { // hold the way to go, and hop whenever something's in the way
      const s = start(); s.clock = clock; let hop = 0; go(s, (o) => { if (o.me.ground && Math.abs(o.me.vx) < 1 && o.t > 0.4) hop = 22; return { [way]: 1, up: hop-- > 0 ? 1 : 0 }; }, 30, () => s.me.bubble || (s.me.x - c.to) * dir > 1);
      assert.ok(!s.me.bubble, `chase ${i}, ${clock}`); assert.ok(types(go(s, {}, 6)).includes('phew'), 'and it rolls away');
    }
  });
});
test('every jump swaps the blocks over', () => {
  const s = fresh(RUINS), a = s.map.swaps.find((q) => !q[3]), b = s.map.swaps.find((q) => q[3]), holds = (q) => { const o = fresh(RUINS); put(o, q[0] + 1.5, q[1] - 0.3, { ground: false, odd: s.me.odd }); go(o, {}, 0.3); return o.me.y === q[1]; }; assert.ok(holds(a) && !holds(b)); put(s, 24, 36); go(s, { up: 1 }, 0.1); assert.ok(!holds(a) && holds(b)); go(s, {}, 1); go(s, { up: 1 }, 0.1); assert.ok(holds(a) && !holds(b));
  go(s, {}, 1); go(s, { up: 1 }, 0.1); N.goBack(s); assert.ok(holds(a), 'a lantern puts them back');
});
test('bump a hair-dryer from underneath, and there are the stairs', () => {
  for (const q of N.MAPS[STAIRS].dryers) { const s = fresh(STAIRS); s.map = { ...s.map, rollers: [] }; put(s, q.x, [80, 66, 52, 40, 26, 14].filter((y) => y > q.y)[0] ?? 0); s.me.y = [14, 26, 40, 52, 66, 80].find((y) => y > q.y); const ev = go(s, { up: 1 }, 0.6); assert.ok(ev.some((e) => e.type === 'made' && e.how === 'dryer'), q.kind); go(s, {}, 1); assert.ok(types(go(s, { up: 1 }, 0.6)).includes('pfft')); }
});
test('wet paint\'s slidy', () => {
  const slide = (x, y) => { const s = fresh(STAIRS); s.map = { ...s.map, rollers: [] }; put(s, x, y, { vx: 5 }); go(s, {}, 1); return s.me.x - x; }; assert.ok(slide(8, 66) > slide(8, 80) + 1);
});
test('up to the last corner, and out come the clock hands', () => {
  const s = fresh(STAIRS); for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.ok(types(go(s, {}, 12)).includes('win')); assert.equal(s.phase, 'won');
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) }), pad = { top: 60, bottom: 10 };
  for (const which of ALL) for (const [w, h] of [[1100, 640], [400, 800]]) {
    const s = N.newNest(null, which), scene = createNestScene(); s.ants.forEach((a, i) => { a.st = ['walk', 'sleep', 'chase', 'dizzy', 'huh'][i % 5]; });
    const look = () => { for (const [x, y] of [...s.candies.map((c) => [c.x, c.y]), ...(s.map.lanterns), ...(s.map.jars ?? []).map((q) => [q.x, q.y]), ...(s.map.rulers ?? []).map((q) => [q[0] + 2, q[1]]), ...(s.map.creases ?? []).map((q) => [q.x, q.y])]) { put(s, x, y); s.t += 1.7; s.clock += 1.7; scene.draw(ctx, s, w, h, s.t, 1 / 60, pad); } };
    look(); for (const q of s.map.spans ?? []) { s.made[q.kind] = true; s.madeAt[q.kind] = s.t - 0.2; } s.me.odd = true;
    for (const [i, c] of (s.map.chases ?? []).entries()) for (const end of [0, 0.7]) { s.rubbers = s.map.chases.map(() => null); s.rubbers[i] = { x: (c.from + c.to) / 2, end }; put(s, (c.from + c.to) / 2 + 3, c.floor); scene.draw(ctx, s, w, h, s.t, 1 / 60, pad); }
    for (const e of [{ type: 'made', kind: 'cherry', how: 'jar' }, { type: 'made', kind: 'hat', how: 'crease' }, { type: 'made', kind: 'sky', how: 'dryer' }, { type: 'phew' }, { type: 'rubber' }]) scene.show({ x: 5, y: 5, ...e }, s);
    scene.draw(ctx, s, w, h, s.t, 1 / 60, pad); look();
    s.phase = 'out'; for (const t of [0, 1, 2.5, 3.6, 5, 6.5, 8.6]) { s.outT = t; scene.draw(ctx, s, w, h, t, 1 / 60, pad); }
  }
  assert.deepEqual(ctx.__bad.slice(0, 3), []);
});
test('on the page: tips and things to say, everywhere in all five levels', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play() {} }, onWin() {}, save() {}, extra: { babies: [], letters: false, hexes: false } });
    const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
    for (const which of ALL) {
      const m = N.MAPS[which]; page.start(null, 210, which); page.state.t = 10; let now = 0;
      const at = (x, y, more = {}) => { put(page.state, x, y, { bubble: null, swim: false, low: false, ...more }); page.state.phase = 'play'; for (let i = 0; i < 4; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); };
      for (const [x, y] of [...m.lanterns, ...m.candies, ...m.mushrooms, ...m.keys.map((k) => k.slice(1))]) at(x + 0.4, y);
      for (const q of m.jars ?? []) at(q.x, q.y - 0.6, { ground: false, vy: 5 });
      for (const [x, y] of m.rulers ?? []) at(x + 2, y);
      for (const q of m.dryers ?? []) at(q.x, q.y + 1.9, { ground: false, vy: -8 });
      for (const [x, y] of m.slick ?? []) at(x + 3, y);
      for (const q of m.chases ?? []) { at(q.from - Math.sign(q.to - q.from) * 0.2, q.floor); at(q.from + Math.sign(q.to - q.from) * 0.4, q.floor); }
      if (which === RUINS) at(21, 36); if (which === CANYON) { at(10, 12); at(54, 12); } if (which === STAIRS) { at(24, 52); at(10, 80); for (const c of page.state.candies) c.got = true; at(m.chute.x + 0.5, m.chute.y); } if (which === MARGIN) { page.state.made = { cherry: true }; at(30, 32); } if (which === ROOFS) { const q = N.moverAt(page.state, 0); at(q.x, q.y, { on: 0 }); }
      page.state.phase = 'out'; page.state.outT = 0; page.frame(ctx, 900, 600, now += 200, 0.05, false); assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['paint jar', 'blue jar', 'ruler', 'dotted line', 'street', 'pink line', 'RUN!', 'JUMP swaps', 'Mumbles', 'first farm', 'hair-dryer', 'VRRRR', 'slidy', 'warm air', 'smudge', 'Tick, tock']) assert.ok(said.some((q) => q.toLowerCase().includes(t.toLowerCase())), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
