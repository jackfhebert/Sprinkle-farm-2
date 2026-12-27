import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import * as M from '../js/antlab/nestmap.js';
import * as D from '../js/antlab/nestdeep.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { WALLS } from '../js/antlab/nestart.js';
import { fakeCtx } from './fake-ctx.js';
import { explore } from './nestrobot.js';

const H = 1 / 60, HILL = 0, CAVES = 3, FACTORY = 4, PALACE = 5;
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs / H && !until(); i++) { N.step(s, keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, extra = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, rope: false, low: false, pogo: false, swim: false, hang: null, ...extra });
const alone = (which) => { const s = N.newNest(null, which); s.ants = []; s.monster = null; s.me.safe = 0; return s; };
const types = (ev) => ev.map((e) => e.type);

test('grab a ledge and pull yourself up, or let go', () => {
  // The step up from the Snowball Run to the Pink Door: 3 tiles, too high for a jump.
  let s = alone(FACTORY);
  s.doors.forEach((d) => { d.open = true; });
  put(s, 43, 11);
  const ev = go(s, { left: 1, up: 1 }, 2.5, () => s.me.y === 8 && s.me.ground);
  assert.ok(types(ev).includes('grab')); assert.equal(s.me.y, 8);
  s = alone(FACTORY); put(s, 42.29, 9.35, { ground: false, vy: 2 });
  go(s, { left: 1 }, 0.1); assert.ok(s.me.hang || s.me.y < 9.4);
  s = alone(FACTORY); put(s, 42.3, 9.2, { ground: false, vy: 2 });
  go(s, { left: 1 }, 0.3, () => s.me.hang); assert.ok(s.me.hang);
  go(s, {}, 1); assert.ok(s.me.hang, 'just hanging there');
  go(s, { down: 1 }, 1); assert.equal(s.me.y, 11);
});

test('locked doors still matter, for all the climbing about', () => {
  const shut = explore({ ...N.newNest(null, PALACE).me }, [], { which: PALACE });
  assert.ok(shut.got.has('pink') && shut.got.has('blue') && shut.got.has('crank') && shut.got.has('lid'));
  for (const k of ['drum', 'comb', 'candy8', 'candy9', 'notYet']) assert.ok(!shut.got.has(k), k);
});

test('a hidden room is hidden until you walk through the wall, and stays found', () => {
  const s = alone(HILL);
  put(s, 28, 12);
  const ev = go(s, { left: 1 }, 2.5);
  assert.ok(types(ev).includes('secret')); assert.ok(types(ev).includes('baby'));
  const s2 = N.newNest(JSON.parse(JSON.stringify(N.saveOf(s))), HILL);
  assert.deepEqual(s2.secrets, [true]); assert.ok(s2.baby.got);
  assert.equal(N.newNest({ secrets: 'x', gum: 'lots', baby: 1 }, HILL).gum, 0);
});

test('the syrup: you float, you dive, you hop out, and the tide comes and goes', () => {
  const s = alone(CAVES);
  assert.equal(Math.round(N.tide(s, 0)), 32); assert.equal(Math.round(N.tide(s, 14)), 21);
  s.clock = 11; put(s, 28, 30, { ground: false });
  go(s, {}, 4); assert.ok(s.me.swim); assert.ok(Math.abs(s.me.y - N.tide(s) - 0.75) < 0.3, 'at the top');
  go(s, { down: 1 }, 2); assert.ok(s.me.y > N.tide(s) + 4);
  go(s, { up: 1 }, 3, () => s.me.y < N.tide(s) + 0.9); go(s, {}, 0.1);
  assert.ok(types(go(s, { up: 1 }, 0.3)).includes('splash')); assert.ok(s.me.y < N.tide(s) + 0.2);
});

test('Mumbles gives chase, forgets, and never keeps you', () => {
  const s = N.newNest(null, CAVES); s.ants = []; s.clock = 11;
  put(s, 34, 28, { ground: false });
  const ev = go(s, {}, 20, () => s.me.bubble);
  assert.ok(types(ev).includes('monster')); assert.equal(s.me.bubble ? 1 : 0, s.caught);
  const s2 = N.newNest(null, CAVES); s2.ants = []; s2.clock = 11; put(s2, 32, 27, { ground: false });
  s2.monster.x = 38; s2.monster.y = 28;
  assert.ok(types(go(s2, { left: 1 }, 5)).includes('forgot')); assert.equal(s2.caught, 0, 'you swim faster');
});

test('sliding biscuits carry you, and crumbly ones do not last', () => {
  const s = alone(PALACE), at = () => N.moverAt(s, 0);
  put(s, at().x, at().y);
  go(s, {}, 4); assert.ok(Math.abs(s.me.x - at().x) < 0.2 && Math.abs(s.me.y - at().y) < 0.05); assert.ok(s.me.x > 29);
  const c = alone(CAVES); put(c, 35, 11);
  const ev = go(c, {}, 2); assert.ok(types(ev).includes('crumble')); assert.equal(c.me.y, 13);
  go(c, {}, 3); put(c, 35, 11); go(c, {}, 0.2); assert.equal(c.me.y, 11, 'back again');
});

test('a jelly beetle bounces you higher than your pogo', () => {
  const s = alone(CAVES); let top = 99;
  put(s, 70.5, 21, { ground: false });
  go(s, { up: 1 }, 1.4, () => { top = Math.min(top, s.me.y); return false; });
  assert.ok(top < 16.6, `${top}`);
});

test('bubblegum sticks an ant down, even a guard, and then it is free again', () => {
  const s = N.newNest(null, FACTORY), a = s.ants.find((q) => q.kind === 'guard' && q.y === 34);
  s.ants = [a]; Object.assign(a, { x: 53, dir: 1 });
  put(s, 50, 34); go(s, {}, 0.1); assert.equal(s.gum, N.SHOTS);
  s.me.dir = 1; const ev = go(s, { gum: 1 }, 0.8);
  assert.ok(types(ev).includes('gummed')); assert.equal(a.st, 'gummed'); assert.equal(s.gum, N.SHOTS - 1, 'one press, one shot');
  put(s, a.x, 34); go(s, {}, 1); assert.equal(s.caught, 0, 'it can\'t catch you');
  put(s, 46, 34); s.lantern = 9; go(s, {}, N.STUCK); assert.notEqual(a.st, 'gummed');
});

test('while the band plays nobody hears you', () => {
  for (const [t, wakes] of [[0, false], [5.2, true]]) {
    const s = N.newNest(null, FACTORY); s.ants = s.ants.filter((a) => a.kind === 'sleeper' && a.y === 11); s.t = t;
    put(s, 66.5, 11);
    assert.equal(types(go(s, { right: 1 }, 0.35)).includes('woke'), wakes); assert.equal(N.loud(s), !wakes);
  }
});

test('the King looks about by himself: hide, or float back. The lullaby needs everything', () => {
  let s = alone(PALACE); put(s, 24.5, 38);
  let ev = go(s, {}, 14, () => s.me.bubble); assert.equal(ev.find((e) => e.type === 'caught')?.by, 'king');
  s = alone(PALACE); put(s, 23.5, 38);
  go(s, { down: 1 }, 30); assert.equal(s.caught, 0, 'behind a mushroom');
  s = alone(PALACE); put(s, 9.5, 38); s.candies.forEach((c) => { c.got = true; });
  ev = go(s, {}, 0.1); assert.equal(ev.find((e) => e.type === 'notYet')?.pieces, 4);
  s.keys.forEach((k) => { k.got = true; });
  ev = go(s, {}, N.LULLABY + 1); assert.ok(types(ev).includes('out') && types(ev).includes('win')); assert.equal(s.me.y, 38, 'he stays for the party');
});

test('ant writing: every letter is different, and every sign can be read', () => {
  assert.equal(D.LETTERS.length, 26);
  const drawn = D.LETTERS.map((l) => { const calls = [], rec = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, ...a].join()), set: () => true }); D.glyph(rec, l, 0, 0, 20, '#000000'); return calls.join(';'); });
  assert.equal(new Set(drawn).size, 26);
  for (const m of N.MAPS) { assert.ok(m.signs.length && m.secrets.length && m.baby, m.name); for (const [, , text] of m.signs) assert.match(text, /^[A-Z ]{3,13}$/); }
});

test('every place draws cleanly, everywhere in it', () => {
  N.MAPS.forEach((m, which) => {
    const s = N.newNest(null, which), scene = createNestScene(), ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
    s.gum = 2; s.baby.got = true; scene.letters = true;
    for (const [x, y, w, h] of m.rooms) { Object.assign(s.me, { x: x + w / 2, y: y + h }); scene.reset(); scene.draw(ctx, s, 1200, 750, s.t, H, { top: 60, bottom: 10 }); s.t += 1.3; s.clock += 3.1; }
    for (const [x, y] of m.signs) { Object.assign(s.me, { x, y: y + 2 }); for (let i = 0; i < 12; i++) scene.draw(ctx, s, 390, 700, 1, H, { top: 110, bottom: 170 }); }
    s.phase = 'out'; for (const t of [0, 3, 5, 9]) { s.outT = t; scene.draw(ctx, s, 1200, 750, t, H, { top: 60, bottom: 10 }); }
    assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
  });
});

test('the map: walk from door to door, but not past a shut one', () => {
  const doors = N.MAPS.map((m, i) => ({ name: m.name, stars: i < 2 ? 2 : 0, open: i < 3, baby: i === 0 })), m = M.newMap(doors);
  assert.equal(M.push(m, -1, 0), false); assert.ok(M.push(m, 1, 0));
  for (let i = 0; i < 200; i++) M.walk(m, H);
  assert.equal(m.at, 1);
  assert.ok(M.visit(m, 2)); let into = null; for (let i = 0; i < 200 && into == null; i++) into = M.walk(m, H); assert.equal(into, 2);
  assert.equal(M.visit(m, 3), false); assert.equal(M.push(m, 0, 1), false, 'still shut');
  for (const [W, Hi] of [[1200, 750], [390, 800]]) { const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) }); M.drawMap(ctx, m, W, Hi, 1, WALLS); assert.deepEqual(ctx.__bad, []); for (let i = 0; i < 6; i++) { let hit = false; for (let x = 0; x < W; x += 12) for (let y = 0; y < Hi; y += 12) if (M.doorAt(W, Hi, x, y) === i) hit = true; assert.ok(hit, `door ${i}`); } }
});
