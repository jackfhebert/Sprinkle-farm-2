// The Backwards Harvest's adventure levels (js/antlab/dreammaps.js, nestnap.js, nestdream.js).
// What a robot can reach in them: antnaporchard, antnapfort, antnapchimney and antnapcrater.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import * as Z from '../js/antlab/nestnap.js';
import { NESTS, PAGES } from '../js/antlab/round.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';

const H = 1 / 60, ORCHARD = 31, FORT = 32, CHIMNEY = 33, CRATER = 34, ALL = [ORCHARD, FORT, CHIMNEY, CRATER];
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 60 && !until(s); i++) { N.step(s, typeof keys === 'function' ? keys(s) : keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, on: null, sink: null, ...more });
const types = (ev) => ev.map((e) => e.type);
const fresh = (which) => { const s = N.newNest(null, which); s.ants = []; s.map = { ...s.map, rollers: [] }; return s; };

test('the arc\'s four adventure levels come last, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(31, 35).map((m) => m.name), ['The Rewind Orchard', 'Inside Mama Dino\'s Pillow Fort', 'The Moflin Lullaby Chimney', 'The Singing Crater']);
  assert.deepEqual(NESTS.slice(31, 35), [224, 225, 226, 227]); assert.ok(PAGES >= 228);
  for (const w of ALL) { const m = N.MAPS[w]; assert.equal(m.candies.length, 10); assert.ok(m.baby && m.secrets.length); for (const [, , t] of m.signs) assert.match(t, /^[A-Z ]{3,13}$/); }
});
test('jump on a squashed apple, and up grows a ladder', () => {
  for (const q of N.MAPS[ORCHARD].jars) {
    const s = fresh(ORCHARD), [x, top, bottom] = s.map.spans.find((o) => o.kind === q.kind).rope, climbs = () => { put(s, x + 0.5, bottom); go(s, { up: 1 }, 1); return Boolean(s.me.rope); };
    assert.equal(climbs(), false); put(s, q.x, q.y - 2, { ground: false, rope: null }); assert.ok(go(s, {}, 0.6).some((e) => e.type === 'made' && e.how === 'jar')); assert.equal(climbs(), true, `${top}`);
    assert.ok(N.newNest(JSON.parse(JSON.stringify(N.saveOf(s))), ORCHARD).made[q.kind], 'and it stays grown');
  }
});
test('two buttons, one of you: your echo twin does what you did three seconds ago', () => {
  for (const q of N.MAPS[ORCHARD].twins) {
    const s = fresh(ORCHARD); put(s, ...q.a); const first = go(s, {}, 1); assert.ok(types(first).includes('pad')); assert.ok(!s.made[q.kind], 'one of you isn\'t enough');
    put(s, ...q.b); const ev = go(s, {}, 4, () => s.made[q.kind]); assert.ok(ev.some((e) => e.type === 'made' && e.how === 'twin')); assert.ok(s.t > 2.8, 'you\'ve got to wait for it');
    const alone = fresh(ORCHARD); put(alone, ...q.b); go(alone, {}, 8); assert.ok(!alone.made[q.kind], 'standing on one won\'t do, however long');
  }
  const s = fresh(ORCHARD); put(s, 24, 30); go(s, { right: 1 }, 1); const was = s.me.x; go(s, {}, Z.LATE); assert.ok(Math.abs(Z.twinAt(s).x - was) < 0.6, 'just where you were');
});
test('the gate can really be done on foot: from one button to the other in time', () => {
  const s = fresh(ORCHARD), q = s.map.twins[0]; put(s, ...q.a); go(s, {}, 0.4); go(s, (o) => ({ right: o.me.x < q.b[0] - 0.2 ? 1 : 0 }), 6, () => s.made.gate); assert.ok(s.made.gate);
});
test('marshmallows: stand still and down you go, get off and up it pops', () => {
  N.MAPS[FORT].movers.forEach((m, i) => { if (!m.sink) return; const s = fresh(FORT); put(s, m.from[0], m.from[1] - 0.2, { ground: false }); assert.ok(types(go(s, {}, 1.4)).includes('squish')); assert.ok(s.me.y > m.from[1] + 1.5, `${s.me.y}`); assert.ok(s.dips[i] > 1.5); go(s, {}, 8); assert.ok(s.me.y <= m.from[1] + m.sink + 0.1); put(s, 60, 30); go(s, {}, 2); assert.equal(s.dips[i], 0); assert.equal(Z.marshAt(s, i, m).y, m.from[1]); });
});
test('the music box puts everybody to sleep, and the alarm clock wakes them', () => {
  const s = fresh(CHIMNEY), box = s.map.clocks.find((c) => c[2]), bell = s.map.clocks.find((c) => !c[2]), stands = ([x, y, w], odd) => { const o = fresh(CHIMNEY); put(o, x + w / 2, y - 0.3, { ground: false, odd }); go(o, {}, 0.3); return o.me.y === y; }, lifts = ([x, y], odd) => { const o = fresh(CHIMNEY); put(o, x + 0.5, y - 1, { ground: false, odd }); go(o, {}, 0.5); return o.me.y < y - 1.2; };
  for (const q of s.map.swaps) { assert.equal(stands(q, true), Boolean(q[3])); assert.equal(stands(q, false), !q[3]); }
  for (const v of s.map.vents) { assert.equal(lifts(v, true), true); assert.equal(lifts(v, false), false); }
  put(s, bell[0] + 0.5, bell[1]); assert.ok(!types(go(s, {}, 0.3)).includes('alarm'), 'awake already'); put(s, box[0] + 0.5, box[1]); assert.ok(types(go(s, {}, 0.3)).includes('lullaby')); go(s, { up: 1 }, 0.4); assert.ok(s.me.odd, 'jumping doesn\'t change it');
  put(s, bell[0] + 0.5, bell[1]); assert.ok(types(go(s, {}, 0.3)).includes('alarm')); assert.ok(!s.me.odd);
});
test('three singing stones, low to high, and the acorn opens', () => {
  const [q] = N.MAPS[CRATER].tunes, s = fresh(CRATER), touch = (i) => { put(s, 9, 14); go(s, {}, 0.1); put(s, ...q.stones[i]); return go(s, {}, 0.1); };
  assert.ok(touch(2).some((e) => e.type === 'note' && !e.right)); assert.equal(s.tune.acorn, 0); touch(0); touch(1); assert.ok(!s.made.acorn); assert.ok(touch(2).some((e) => e.type === 'made' && e.how === 'tune')); const [x, y, w] = s.map.spans[0].block; assert.ok(!N.solidAt(s, x + w / 2, y + 0.5));
});
test('no baddie at all: just Grandpa Beekeeper', () => {
  const s = fresh(CRATER); for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.ok(types(go(s, {}, 12)).includes('win')); assert.equal(s.phase, 'won');
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) }), pad = { top: 60, bottom: 10 };
  for (const which of ALL) for (const [w, h] of [[1100, 640], [400, 800]]) {
    const s = N.newNest(null, which), scene = createNestScene(), m = s.map; s.ants.forEach((a, i) => { a.st = ['walk', 'sleep', 'chase', 'dizzy', 'huh'][i % 5]; });
    const look = () => { for (const [x, y] of [...s.candies.map((c) => [c.x, c.y]), ...m.lanterns, ...m.mushrooms, ...m.beetles, ...m.vents, ...(m.jars ?? []).map((q) => [q.x, q.y]), ...(m.movers ?? []).map((q) => q.from), ...(m.clocks ?? []), ...(m.tunes ?? []).flatMap((q) => q.stones), ...(m.twins ?? []).flatMap((q) => [q.a, q.b])]) { put(s, x, y); s.t += 0.4; scene.draw(ctx, s, w, h, s.t, H, pad); } };
    look(); for (const q of m.spans ?? []) { s.made[q.kind] = true; s.madeAt[q.kind] = s.t - 0.2; } s.me.odd = true; s.steps = [{ t: s.t - 3, x: s.candies[0].x + 2, y: s.candies[0].y, dir: 1, ground: true, vx: 3, gait: 1 }];
    s.sang = { kind: 'acorn', i: 1, t: s.t }; s.tune = { acorn: 2 }; for (const [i, q] of m.rollers.entries()) { s.t = i; go(s, {}, 2); }
    for (const e of [{ type: 'made', kind: 'cherry', how: 'jar' }, { type: 'made', kind: 'gate', how: 'twin' }, { type: 'made', kind: 'acorn', how: 'tune' }, { type: 'lullaby' }, { type: 'alarm' }, { type: 'note', i: 1, right: true }, { type: 'note', i: 2, right: false }]) scene.show({ x: 5, y: 5, ...e }, s);
    look(); s.phase = 'out'; if (m.ending) for (const t of [0, 1, 2.5, 4.7, 5.4, 6.5, 8.6]) { s.outT = t; scene.draw(ctx, s, w, h, t, H, pad); }
  }
  assert.deepEqual(ctx.__bad.slice(0, 3), []);
});
test('on the page: tips and things to say, everywhere in all four levels', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play() {} }, onWin() {}, save() {}, extra: { babies: [], letters: false, hexes: false } });
    const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
    for (const which of ALL) {
      const m = N.MAPS[which]; page.start(null, 224, which); page.state.t = 10; let now = 0;
      const at = (x, y, more = {}, n = 4) => { put(page.state, x, y, { bubble: null, swim: false, low: false, ...more }); page.state.phase = 'play'; for (let i = 0; i < n; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); };
      for (const q of m.jars ?? []) { at(q.x - 1, q.y); at(q.x, q.y - 0.6, { ground: false, vy: 5 }); }
      for (const [x, y] of [...m.lanterns, ...m.candies, ...m.mushrooms, ...m.beetles, ...(m.movers ?? []).map((q) => q.from)]) at(x + 0.4, y);
      page.state.ants = []; for (const q of m.twins ?? []) { at(...q.a, {}, 12); at(...q.b, {}, 80); }
      for (const [x, y] of m.clocks ?? []) at(x + 0.5, y);
      if (which === CRATER) { at(23.5, 60); at(...m.tunes[0].stones[2]); for (const q of m.tunes[0].stones) at(...q); at(21, 68); for (const c of page.state.candies) c.got = true; at(m.chute.x + 0.5, m.chute.y); }
      assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['un-squashes', 'going UP', 'ECHO TWIN', 'more buttons', 'marshmallow', 'sinking', 'tummy', 'sock', 'quilt', 'music box', 'alarm clock', 'clouds are on', 'biscuits are on', 'nightcap', 'nightshirt', 'song', 'acorn', 'stone 2', 'stone 1', 'grandpa', 'no baddie', 'gate\'s open']) assert.ok(said.some((q) => q.toLowerCase().includes(t.toLowerCase())), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
