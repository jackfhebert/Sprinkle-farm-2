// The Cloud-Whale Observatory's adventure levels (js/antlab/airmaps.js, nestair.js, nestcloud.js).
// What a robot can reach in them: antairgalleon, antairshear, antairhat and antairmast.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import * as Z from '../js/antlab/nestair.js';
import { NESTS, PAGES } from '../js/antlab/round.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';

const H = 1 / 60, GALLEON = 35, SHEAR = 36, HAT = 37, MAST = 38, ALL = [GALLEON, SHEAR, HAT, MAST];
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 60 && !until(s); i++) { N.step(s, typeof keys === 'function' ? keys(s) : keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, on: null, sink: null, push: 0, was: {}, ...more });
const types = (ev) => ev.map((e) => e.type);
const fresh = (which) => { const s = N.newNest(null, which); s.ants = []; s.map = { ...s.map, rollers: [] }; return s; };

test('the arc\'s four adventure levels, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(35, 39).map((m) => m.name), ['Deck of the Cloud-Galleon', 'The Thunder-Sheep Shearery', 'Inside Grandpa Cumulus\'s Hat', 'The Star-Compass Mast']);
  assert.deepEqual(NESTS.slice(35, 39), [239, 240, 241, 242]); assert.ok(PAGES >= 243);
  for (const w of ALL) { const m = N.MAPS[w]; assert.equal(m.candies.length, 10); assert.ok(m.baby && m.secrets.length); for (const [, , t] of m.signs) assert.match(t, /^[A-Z ]{3,13}$/); }
});
test('a balloon basket sets off with you in it, waits while you jump, and goes home when you\'ve got off', () => {
  const s = fresh(GALLEON), m = s.map.movers[0]; go(s, {}, 2); assert.equal(N.moverAt(s, 0).x, m.from[0], 'not without you'); put(s, m.from[0], m.from[1] - 0.2, { ground: false }); assert.ok(types(go(s, {}, 1.5)).includes('castOff')); assert.ok(s.me.x > m.from[0] + 2); const x = N.moverAt(s, 0).x; assert.ok(Math.abs(s.me.x - x) < 0.6);
  go(s, { up: 1 }, 0.3); assert.ok(!s.me.ground && N.moverAt(s, 0).x >= x, 'it waits for you'); assert.ok(types(go(s, {}, 5)).includes('docked')); assert.ok(s.me.x > 22); put(s, 28, 28, { sink: s.me.sink }); go(s, {}, 0.2); assert.equal(N.moverAt(s, 0).x, m.from[0]);
});
test('run into a sail, and it throws you across', () => {
  for (const [x, y, dir] of N.MAPS[GALLEON].sails) { const s = fresh(GALLEON); put(s, x + 0.5 - dir, y); const way = dir > 0 ? { right: 1 } : { left: 1 }; assert.ok(types(go(s, way, 0.5)).includes('puff')); const from = s.me.x; go(s, way, 0.7); assert.ok((s.me.x - from) * dir > 4, `${x}`); }
  const [x, y] = N.MAPS[GALLEON].sails[0], s = fresh(GALLEON); put(s, x + 1.4, y); assert.ok(!types(go(s, { left: 1 }, 0.4)).includes('puff'), 'not the wrong way');
});
test('bounce on a sheep, and one frizzy jump goes a long, long way', () => {
  const s = fresh(SHEAR), [x, y] = s.map.beetles[0]; put(s, x, y - 2, { ground: false }); go(s, {}, 0.6); assert.ok(s.me.fuzz); const far = (fuzz) => { const o = fresh(SHEAR); put(o, 26, 28, { fuzz, dir: 1 }); let n = 0; go(o, (q) => { n = q.me.x; return { up: 1, right: 1 }; }, 3, (q) => q.t > 0.2 && q.me.y > 28); return n - 26; };
  assert.ok(far(false) < 6, `${far(false)}`); assert.ok(far(true) > 8.5, `${far(true)}`); put(s, 10, 34); go(s, {}, 3); assert.ok(s.me.fuzz, 'it lasts till you use it'); go(s, { up: 1 }, 0.3); assert.ok(!s.me.fuzz);
});
test('with frizzy hair you zip along a woolly rod, either way. Without, nothing', () => {
  for (const which of [SHEAR, MAST]) for (const q of N.MAPS[which].rods) for (const [a, b] of [q, [...q].reverse()]) { const s = fresh(which); put(s, a[0], a[1] + 0.8, { ground: false }); assert.ok(!types(go(s, {}, 0.05)).includes('zip')); put(s, a[0], a[1] + 0.8, { ground: false, fuzz: true }); assert.ok(types(go(s, {}, 3, (o) => !o.me.zap && o.t > 0.2)).includes('zip')); assert.ok(Math.hypot(s.me.x - b[0], s.me.y - 1.2 - b[1]) < 1, `${which} ${b}`); }
});
test('ting a fork, and every cup goes to that note', () => {
  const s = fresh(HAT); for (const [x, y, n] of s.map.forks) { put(s, x + 0.5, y); const ev = go(s, {}, 0.1); assert.equal(types(ev).includes('ting'), n !== (s.map.was ?? 0)); s.map.was = n; assert.equal(s.me.note ?? 0, n); s.map.movers.forEach((m, i) => assert.equal(N.moverAt(s, i).y, m.note[n])); }
  const m = s.map.movers[1]; put(s, m.x, m.note[s.me.note ?? 0] - 0.5, { ground: false }); go(s, {}, 1); assert.ok(s.me.on != null && s.me.ground, 'and you can stand on them');
});
test('the wind carries you when you jump with it', () => {
  for (const [x, y, , h, push] of N.MAPS[MAST].breezes) { const far = (dir) => { const s = fresh(MAST); s.map = { ...s.map, beetles: [], rods: [] }; put(s, x + 18, y + 3, { ground: false }); go(s, dir > 0 ? { right: 1 } : { left: 1 }, 0.5); return Math.abs(s.me.x - x - 18); }; void h; assert.ok(far(Math.sign(push)) > far(-Math.sign(push)) + 1.5); }
});
test('hold down by a lens: it lines up, and there\'s a ladder of starlight', () => {
  for (const q of N.MAPS[MAST].lenses) { const s = fresh(MAST), [x, , bottom] = s.map.spans.find((o) => o.kind === q.kind).rope, climbs = () => { put(s, x + 0.5, bottom); go(s, { up: 1 }, 1); return Boolean(s.me.rope); }; assert.ok(!climbs()); put(s, q.x + 0.5, q.y); go(s, {}, 2); assert.ok(!s.made[q.kind]); go(s, { down: 1 }, 0.6); assert.ok(!s.made[q.kind]); assert.ok(go(s, { down: 1 }, 1).some((e) => e.type === 'made' && e.how === 'lens')); s.me.low = false; assert.ok(climbs()); }
});
test('at the top, you see what the islands really are', () => {
  const s = fresh(MAST); for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.ok(types(go(s, {}, 12)).includes('win'));
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) }), pad = { top: 60, bottom: 10 };
  for (const which of ALL) for (const [w, h] of [[1100, 640], [400, 800]]) {
    const s = N.newNest(null, which), scene = createNestScene(), m = s.map; s.ants.forEach((a, i) => { a.st = ['walk', 'sleep', 'chase', 'dizzy', 'huh'][i % 5]; });
    const look = () => { for (const [x, y] of [...s.candies.map((c) => [c.x, c.y]), ...m.lanterns, ...m.mushrooms, ...m.beetles, ...m.vents, ...m.movers.map((q) => q.from), ...(m.sails ?? []), ...(m.forks ?? []), ...(m.lenses ?? []).map((q) => [q.x, q.y]), ...(m.rods ?? []).flat()]) { put(s, x, y); s.t += 0.4; scene.draw(ctx, s, w, h, s.t, H, pad); } };
    look(); for (const q of m.spans ?? []) { s.made[q.kind] = true; s.madeAt[q.kind] = s.t - 0.2; } s.me.fuzz = true; s.me.note = 1; s.puffs = [s.t]; s.rang = { x: m.forks?.[0][0], y: m.forks?.[0][1], n: 0, t: s.t }; for (const [i] of m.rollers.entries()) { s.t = i; go(s, {}, 2); }
    for (const e of [{ type: 'puff' }, { type: 'zapJump' }, { type: 'ting', n: 2 }, { type: 'made', kind: 'cherry', how: 'lens' }]) scene.show({ x: 5, y: 5, ...e }, s);
    look(); s.phase = 'out'; if (m.ending) for (const t of [0, 1, 3.5, 5.4, 6.5, 8.6]) { s.outT = t; scene.draw(ctx, s, w, h, t, H, pad); }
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
      const m = N.MAPS[which]; page.start(null, 239, which); page.state.t = 10; page.state.ants = []; let now = 0;
      const at = (x, y, more = {}, n = 4) => { put(page.state, x, y, { bubble: null, swim: false, low: false, ...more }); page.state.phase = 'play'; for (let i = 0; i < n; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); };
      if (which === GALLEON) { at(10.5, 28); at(30, 28); at(55.6, 27); at(20, 34); at(64, 24); }
      if (which === SHEAR) { at(16, 34); at(38, 28); at(31, 34); at(10, 34, { fuzz: true }); }
      if (which === HAT) for (const [x, y] of [...m.forks, [14, 10]]) at(x + 0.5, y);
      if (which === MAST) { at(32, 78); page.state.made.cherry = true; page.state.madeAt.cherry = 9; at(6.5, 78); at(10, 65); at(8, 26); at(20, 12); for (const c of page.state.candies) c.got = true; at(m.chute.x + 0.5, m.chute.y); }
      assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['basket', 'sail', 'cargo net', 'warm air', 'lookout', 'sheep', 'FRIZZY', 'woolly rod', 'climb back out', 'tuning fork', 'staircase of cups', 'LOW', 'MIDDLE', 'HIGH', 'bathtub', 'brass lens', 'starlight', 'flags', 'touch the rod', 'telescope', 'look down there']) assert.ok(said.some((q) => q.toLowerCase().includes(t.toLowerCase())), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
