// The Sugar-Microbe Bazaar's adventure levels (js/antlab/dropmaps.js, nestdrop.js, nestfizz.js).
// What a robot can reach in them: antglobs, antlattice, antprism and antspout.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import * as D from '../js/antlab/nestdrop.js';
import { NESTS, PAGES } from '../js/antlab/round.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';

const H = 1 / 60, GLOBS = 23, VAULT = 24, SPOUT = 25;
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 60 && !until(s); i++) { N.step(s, typeof keys === 'function' ? keys(s) : keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, ...more });
const types = (ev) => ev.map((e) => e.type);
const fresh = (which) => { const s = N.newNest(null, which); s.ants = []; return s; };

test('the arc\'s three adventure levels come last, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(GLOBS, GLOBS + 3).map((m) => m.name), ['The Blood-Orange Globules', 'The Crystal Lattice Vault', 'Up the Teapot Spout']);
  assert.deepEqual(NESTS.slice(GLOBS, GLOBS + 3), [194, 195, 196]); assert.ok(PAGES >= 197);
  for (const m of N.MAPS.slice(GLOBS, GLOBS + 3)) { assert.equal(m.candies.length, 10); for (const [, , w] of m.signs) assert.match(w, /^[A-Z ]{3,13}$/); }
});
test('you jump much higher where it\'s floaty', () => {
  const top = (which, x, y) => { const s = fresh(which); put(s, x, y); let q = y; go(s, (o) => { q = Math.min(q, o.me.y); return { up: 1 }; }, 1.4); return y - q; };
  assert.ok(top(GLOBS, 12, 29) > 4); assert.ok(top(VAULT, 13, 40) < 3);
});
test('sticky walls: hold on, slip down slowly, TWANG across, or let go', () => {
  const s = fresh(GLOBS), at = () => put(s, 12.6, 18, { ground: false, cling: 0 }); at(); let ev = types(go(s, { right: 1 }, 1)); assert.ok(ev.includes('cling')); assert.equal(s.me.cling, 1); assert.ok(s.me.y > 18 && s.me.y < 18.8);
  const y = s.me.y; ev = types(go(s, { up: 1 }, 0.35)); assert.ok(ev.includes('sling')); assert.ok(s.me.x < 11 && s.me.y < y);
  at(); go(s, { right: 1 }, 0.3); go(s, { down: 1 }, 0.5); assert.equal(s.me.cling, 0); assert.ok(s.me.y > 18.5);
  const [x, top] = s.map.membranes[0]; put(s, x + 1.4, top + 3, { ground: false, vx: -1 }); let k = 0; go(s, () => { const side = s.me.cling || (s.me.vx < 0 ? -1 : 1); return { left: side < 0, right: side > 0, up: s.me.cling ? ++k > 6 : (k = 0, true) }; }, 8, () => s.me.y < 14.5); assert.ok(s.me.y < 14.5, 'all the way up the chimney');
});
test('bubbles carry you up, and pop at the top', () => {
  const s = fresh(GLOBS), i = 0, m = s.map.movers[i]; s.map = { ...s.map, rollers: [] }; s.clock = 1; const b = N.moverAt(s, i); put(s, b.x, b.y, { on: i }); go(s, {}, 4); assert.ok(s.me.y < b.y - 7); assert.equal(s.me.on, i);
  assert.ok(types(go(s, {}, 6)).includes('popped')); assert.ok(s.me.y > m.rise[2] && !s.me.bubble);
});
test('dewdrops: tiny goes through the bars, heavy pushes the button, and a lantern puts you right', () => {
  const s = fresh(VAULT); put(s, 17, 40); go(s, { right: 1 }, 2); assert.ok(s.me.x < 19, 'too big');
  put(s, 14.5, 40); const ev = types(go(s, { right: 1 }, 2)); assert.ok(ev.includes('size')); assert.equal(s.me.size, -1); assert.ok(s.me.x > 22, 'squeezed through');
  put(s, 25, 40); go(s, { right: 1 }, 1); assert.equal(s.me.size, 0, 'the lantern'); go(s, { right: 1 }, 1); assert.ok(!s.made.ruby && s.me.x > 30);
  put(s, 37, 40); go(s, { left: 1 }, 2, () => s.made.ruby); assert.ok(s.made.ruby && s.me.size === 1); assert.equal(N.solidAt(s, 43.5, 38.5), false); assert.equal(N.solidAt(fresh(VAULT), 43.5, 38.5), true);
  assert.ok(N.newNest(JSON.parse(JSON.stringify(N.saveOf(s))), VAULT).made.ruby);
  N.goBack(s); assert.equal(s.me.size, 0);
});
test('a big lad can\'t jump far', () => {
  const top = (size) => { const s = fresh(VAULT); put(s, 13, 40, { size }); let q = 40; go(s, () => { q = Math.min(q, s.me.y); return { up: 1 }; }, 1); return 40 - q; };
  assert.ok(top(1) < top(0) * 0.65);
});
test('through a fizz ring, and off you fly', () => {
  for (const [x, y, vx, vy] of N.MAPS[SPOUT].hoops) { const s = fresh(SPOUT); s.map = { ...s.map, hoops: [[x, y, vx, vy]], movers: [], jellies: [], beetles: [], rollers: [] }; put(s, x, y + 0.7, { ground: false }); const ev = types(go(s, {}, 0.3)); assert.equal(ev.filter((e) => e === 'hoop').length, 1); assert.ok(s.me.y < y - 1); if (vx) assert.equal(Math.sign(s.me.x - x), Math.sign(vx)); }
});
test('out of the spout, sideways through the sky, and that\'s the end', () => {
  const s = fresh(SPOUT); for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.ok(types(go(s, {}, 12)).includes('win')); assert.equal(s.phase, 'won'); assert.equal(N.summary(s).stars, 3);
});
test('nobody\'s ever stuck half in some bars', () => {
  const s = fresh(VAULT); put(s, 19.5, 40, { size: -1 }); s.map = { ...s.map, lanterns: [[19, 40]] }; D.sizeUp(s); assert.equal(s.me.size, -1);
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) }), pad = { top: 60, bottom: 10 };
  for (const which of [GLOBS, VAULT, SPOUT]) for (const [w, h] of [[1100, 640], [400, 800]]) {
    const s = N.newNest(null, which), scene = createNestScene(); s.ants.forEach((a, i) => { a.st = ['walk', 'sleep', 'chase', 'dizzy', 'huh'][i % 5]; });
    for (const c of s.candies) { put(s, c.x, c.y, { size: c.id % 3 - 1, cling: c.id % 4 === 1 ? 1 : 0 }); s.t = s.clock = c.id * 1.7; scene.draw(ctx, s, w, h, s.t, 1 / 60, pad); }
    for (const e of [{ type: 'size', size: 1 }, { type: 'size', size: -1 }, { type: 'hoop' }, { type: 'sling' }, { type: 'popped' }, { type: 'made', kind: 'ruby' }]) scene.show({ x: 5, y: 5, ...e }, s);
    for (const q of s.map.plates ?? []) { s.made[q.kind] = true; s.madeAt[q.kind] = s.t - 0.2; } scene.draw(ctx, s, w, h, s.t, 1 / 60, pad); s.t += 9; scene.draw(ctx, s, w, h, s.t, 1 / 60, pad);
    if (s.map.fishbowl) { put(s, ...s.map.fishbowl); scene.draw(ctx, s, w, h, 3, 1 / 60, pad); }
    s.phase = 'out'; for (const t of [0, 1, 2, 3.6, 5, 6.5, 8.6]) { s.outT = t; scene.draw(ctx, s, w, h, t, 1 / 60, pad); }
  }
  assert.deepEqual(ctx.__bad.slice(0, 3), []);
});
test('on the page: tips and things to say, everywhere in all three levels', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play() {} }, onWin() {}, save() {}, extra: { babies: [], letters: false, hexes: false } });
    const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
    for (const which of [GLOBS, VAULT, SPOUT]) {
      const m = N.MAPS[which]; page.start(null, 195, which); page.state.t = 10; let now = 0;
      const at = (x, y, more = {}) => { put(page.state, x, y, { bubble: null, swim: false, cling: 0, ...more }); page.state.phase = 'play'; for (let i = 0; i < 4; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); };
      for (const [x, y] of [...m.lanterns, ...m.candies, ...m.mushrooms, ...m.keys.map((k) => k.slice(1)), ...(m.dew ?? []).map((q) => q.slice(1)), ...(m.plates ?? []).map((q) => [q.x + 1, q.y])]) at(x + 0.4, y);
      for (const q of m.plates ?? []) at(q.x + 1.5, q.y, { size: 1 });
      for (const [x, y, h] of m.membranes) at(x + (x > 9 && which === GLOBS ? -0.4 : 1.4), y + h / 2, { ground: false, cling: x > 9 && which === GLOBS ? 1 : -1 });
      if (which === GLOBS) { at(12, 29); at(19, 29); at(26, 31); at(17, 40); } else if (which === VAULT) at(17, 40); else { const [hx, hy] = m.hoops[0]; at(hx, hy + 0.7, { ground: false }); at(10, 90); }
      page.state.phase = 'out'; page.state.outT = 0; page.frame(ctx, 900, 600, now += 200, 0.05, false); assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['floaty', 'sticky', 'TWANG', 'globules', 'Splosh', 'naps', 'bars', 'TINY', 'HEAVY', 'big button', 'MUMBLES', 'fizz ring', 'geyser', 'Nearly', 'melted']) assert.ok(said.some((q) => q.toLowerCase().includes(t.toLowerCase())), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
