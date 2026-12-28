import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { hexGlyph } from '../js/antlab/nestsky.js';
import { LETTERS } from '../js/antlab/nestdeep.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';
import { explore } from './nestrobot.js';

const H = 1 / 60, SKY = 6, POST = 7, CHOIR = 8;
const go = (s, keys, secs) => { const ev = []; for (let i = 0; i < secs * 60; i++) { N.step(s, keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, ...more });
const types = (ev) => ev.map((e) => e.type);
const wanted = (m) => [...m.candies.map((_, i) => `candy${i}`), ...m.keys.map(([kind]) => kind), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby', 'notYet'];
const allOf = (which, doors) => {
  const m = N.MAPS[which], all = explore({ ...N.newNest(null, which).me }, doors, { which });
  for (const k of wanted(m)) assert.ok(all.got.has(k), `${m.name}: ${k}`);
  // (once your mask is on it stays on, so for dead ends start with it)
  const stuck = m.choir ? explore({ ...N.newNest(null, which).me, dressed: true }, doors, { which }).stuck : all.stuck;
  assert.deepEqual(all.cubes, []); assert.deepEqual(stuck, []);
};

test('the last four levels of The Wax Tax, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(N.HOMES, N.HOMES + 4).map((m) => m.name), ['Up the Sticky Beanstalk', 'The Hex-Script Post Office', 'The Drone Choir Loft', 'The Empty Vault']);
});

test('the beanstalk: everything can be reached, and nowhere is a dead end', () => allOf(SKY, []));

test('the choir loft: the same, starting without a mask', () => allOf(CHOIR, ['pink', 'blue']));

test('the choir loft: each key can be reached before its door is open', () => {
  const none = explore({ ...N.newNest(null, CHOIR).me }, [], { which: CHOIR });
  assert.ok(none.got.has('pink'));
  assert.ok(none.got.has('blue') || explore({ ...N.newNest(null, CHOIR).me }, ['pink'], { which: CHOIR }).got.has('blue'));
});

test('gliding: hold jump and you float down; let go and you drop', () => {
  const fall = (keys) => { const s = N.newNest(null, SKY); s.ants = []; put(s, 30, 49, { ground: false }); go(s, keys, 0.8); return s.me; };
  const slow = fall({ up: 1 }), fast = fall({});
  assert.ok(slow.glide && slow.vy <= N.GLIDE + 0.01 && slow.y < fast.y - 1, `${slow.y} ${fast.y}`);
  const hill = N.newNest(null, 0); hill.ants = []; put(hill, 6, 5, { ground: false }); go(hill, { up: 1 }, 0.2);
  assert.ok(!hill.me.glide, 'only up here');
});

test('honey-tubes: duck on the end and out you pop at the other, both ways', () => {
  N.MAPS[POST].tubes.forEach((pts, i) => {
    for (const [a, b] of [[pts[0], pts.at(-1)], [pts.at(-1), pts[0]]]) {
      const s = N.newNest(null, POST); s.ants = []; put(s, ...a);
      const ev = go(s, { down: 1 }, 0.05); assert.ok(types(ev).includes('tube'), `tube ${i}`);
      const out = go(s, { down: 1 }, 5);
      assert.equal(types(out).filter((t) => t === 'tubeOut').length, 1); assert.ok(!types(out).includes('tube'), 'holding down doesn\'t send you straight back');
      assert.ok(Math.abs(s.me.x - b[0]) < 0.1 && Math.abs(s.me.y - b[1]) < 0.1, `tube ${i}: ${s.me.x},${s.me.y}`);
    }
  });
});

test('a Buzz-Mask fools the bees while they sing, or if you stand still, and stays on when you jump', () => {
  const meet = (t, keys) => { const s = N.newNest(null, CHOIR), a = s.ants.find((q) => q.kind === 'worker'); s.ants = [a]; Object.assign(a, { x: 28, y: 29, lo: 28, hi: 28, dir: -1, st: 'pause', t: 99 }); s.t = t; put(s, 24.6, 29, { dressed: true }); return [types(go(s, keys, 1.6)), s]; };
  assert.ok(!meet(0.1, { right: 1 })[0].includes('spotted'), 'singing');
  assert.ok(!meet(5.1, {})[0].includes('spotted'), 'still');
  const [ev, s] = meet(5.1, { right: 1 });
  assert.ok(ev.includes('spotted') && ev.includes('undressed')); assert.ok(!s.me.dressed, 'found out');
  const up = N.newNest(null, CHOIR); up.ants = []; put(up, 6, 29, { dressed: true }); go(up, { up: 1 }, 0.3); assert.ok(up.me.dressed && !up.me.ground);
});

test('the choir\'s updrafts only blow while they sing', () => {
  const rise = (t) => { const s = N.newNest(null, CHOIR); s.ants = []; s.t = t; put(s, 23.5, 28.8, { ground: false }); go(s, {}, 1); return 29 - s.me.y; };
  assert.ok(rise(0.1) > 3); assert.ok(rise(5.2) < 0.5);
});

test('bee writing: every letter is different', () => {
  const drawn = LETTERS.map((l) => { const calls = [], rec = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, ...a].join()), set: () => true }); hexGlyph(rec, l, 0, 0, 20, '#000000'); return calls.join(';'); });
  assert.equal(new Set(drawn).size, 26);
});

test('it all draws: the mask, the wings, riding a tube, and Mumbles in his wig', () => {
  const scene = createNestScene(), draw = (which, me, more = {}) => {
    const s = N.newNest(null, which), ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
    Object.assign(s, more); put(s, ...me); scene.reset(); scene.hexes = true;
    for (const [W, Hi] of [[1200, 750], [390, 800]]) scene.draw(ctx, s, W, Hi, 1, H, { top: 60, bottom: 10 });
    assert.deepEqual(ctx.__bad.slice(0, 3), [], N.MAPS[which].name);
  };
  draw(SKY, [30, 49, { glide: true, ground: false }]); draw(POST, [14.5, 10, { tube: { i: 0, dir: 1, d: 1 } }]);
  draw(CHOIR, [8, 29, { dressed: true }]); draw(CHOIR, [26, 29, { dressed: true }], { t: 6 });
  draw(9, [55, 36]); draw(9, [57.5, 30], { phase: 'out', outT: 1.5 });
});

test('on the page: tips, the lines at the top and the choir\'s song, everywhere in all four levels', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], played = [], extra = { babies: [], letters: false, hexes: false };
    const page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play: (n) => played.push(n) }, onWin() {}, save() {}, extra });
    for (const which of [SKY, POST, CHOIR, 9]) {
      const m = N.MAPS[which], ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
      page.start(null, 134, which); let now = 0;
      for (const [x, y] of [...(m.hexes ? [[m.alphabet[0], 20]] : []), ...m.lanterns, ...m.candies, ...m.keys.map((k) => k.slice(1)), ...(m.pegs ?? []), ...m.doors.map((d) => [d.x - 0.9, d.y + d.high])]) { put(page.state, x + 0.4, y); page.frame(ctx, 1200, 750, (now += 200), 0.05, false); }
      assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    assert.ok(extra.hexes, 'saw the poster'); assert.ok(!extra.letters);
    for (const t of ['honey-tube', 'Buzz-Mask', 'Wax-Melt Lantern', 'amber melted', 'flooded']) assert.ok(said.some((q) => q.includes(t)), t);
    assert.ok(played.some((n) => /^note\d$/.test(n)), 'the choir sings');
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
