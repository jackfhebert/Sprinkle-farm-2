// The Forever Picnic's adventure levels: the maps, how they end, how they're drawn, and what the page says.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { cameos, guest, saying, tallOf } from '../js/antlab/nestparty.js';
import { fakeCtx } from './fake-ctx.js';

const H = 1 / 60, ALL = [44, 45, 46, 47], [BASKET, DOORS, BARN, TEA] = ALL;
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, climbing: false, safe: 1, dizzy: 0, ...more });
const go = (s, input, secs) => { const out = []; for (let i = 0; i < Math.round(secs / H); i++) { N.step(s, input, H); out.push(...N.takeEvents(s)); } return out; };
const types = (events) => events.map((e) => e.type);

test('the plan\'s four, in the plan\'s order, each with ten candies, a baby and a secret', () => {
  assert.deepEqual(ALL.map((i) => N.MAPS[i].name), ['The Lost Picnic Basket', 'Through All the Doors', 'The Secret Behind the Barn', 'Sunrise Tea Party']);
  for (const i of ALL) { const m = N.MAPS[i]; assert.equal(m.candies.length, 10, m.name); assert.ok(m.baby && m.secrets.length, m.name); for (const [, , text] of m.signs) assert.match(text, /^[A-Z ]{3,13}$/); for (const [who, , , text] of m.cameos ?? []) { assert.ok(tallOf(who) > 0, who); assert.ok(text.length < 45, text); } }
});
test('nine rooms, one from each arc, with a door between each and the next', () => {
  const m = N.MAPS[DOORS]; assert.equal(m.parts.length, 9); assert.equal(new Set(m.parts.map((v) => v.look)).size, 9); assert.deepEqual(m.doors9, m.parts.slice(1).map((v) => v.x0));
  assert.equal(new Set(N.MAPS[BASKET].parts.map((v) => v.look)).size, 6);
});
test('a part\'s own map keeps everybody\'s place in the list, and only shows what\'s in it', () => {
  for (const i of ALL) { const m = N.MAPS[i]; for (const v of m.parts) { assert.equal(v.movers?.length ?? 0, m.movers?.length ?? 0); assert.equal(v.beetles.length, m.beetles.length); } assert.equal(m.parts.reduce((n, v) => n + v.lanterns.filter(([x]) => x >= v.x0 && x < v.x1).length, 0), m.lanterns.length, m.name); }
});
test('the whole cast comes to tea, and says something when you\'re near', () => {
  const s = N.newNest(null, TEA), who = new Set(s.map.cameos.map((c) => c[0]));
  for (const k of ['fox', 'raccoon', 'skunk', 'possum', 'king', 'queenbee', 'taffy', 'scylla', 'architect', 'tardi', 'dragon', 'badger', 'dino', 'moflin', 'beekeeper', 'cumulus', 'maestro', 'platypus', 'mumbles', 'band']) assert.ok(who.has(k), k);
  for (const [, x, y, text] of s.map.cameos) { put(s, x, y); assert.equal(saying(s)?.[2], text); }
});
test('the red ball of wool rolls out a bridge', () => {
  const s = N.newNest(null, DOORS), i = s.map.balls.findIndex((b) => b.kind === 'red'), b = s.map.balls[i]; s.ants = [];
  put(s, b.x - 1.6, b.y); go(s, { right: true }, 4); assert.ok(s.made.red, 'pushed');
});
test('the hatch wants four stones and all ten candies, and then it opens a crack', () => {
  const s = N.newNest(null, BARN), { x, y } = s.map.chute; s.ants = [];
  for (const c of s.candies) c.got = true; put(s, x + 0.5, y); let e = go(s, {}, 0.1).find((q) => q.type === 'notYet'); assert.equal(e.pieces, 4);
  for (const k of s.keys) { put(s, k.x, k.y); assert.ok(types(go(s, {}, 0.05)).includes('shard'), k.kind); }
  put(s, x + 0.5, y); assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.equal(s.phase, 'out'); assert.ok(types(go(s, {}, 12)).includes('win'));
});
test('the sunrise goes on long enough for the whole lullaby', () => {
  const s = N.newNest(null, TEA); for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.1)).includes('out'));
  assert.ok(!types(go(s, {}, 11)).includes('win')); assert.ok(types(go(s, {}, 3)).includes('win'));
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) }), pad = { top: 60, bottom: 10 };
  for (const which of ALL) for (const [w, h] of [[1100, 640], [400, 800]]) {
    const s = N.newNest(null, which), scene = createNestScene(), m = s.map; s.ants.forEach((a, i) => { a.st = ['walk', 'sleep', 'chase', 'dizzy', 'huh', 'dance'][i % 6]; });
    const look = () => { for (let x = 3; x < m.cols; x += 9) for (const y of which === BARN ? [12, 20, 28, 40] : [m.lanterns[0][1], 12]) { put(s, x, y); s.t += 0.4; s.clock += 0.4; scene.draw(ctx, s, w, h, s.t, H, pad); } };
    look(); for (const q of m.spans ?? []) { s.made[q.kind] = true; s.madeAt[q.kind] = s.t; } for (const k of s.keys) k.got = true; for (const c of s.candies) c.got = true; s.secrets = s.secrets.map(() => true); look();
    s.phase = 'out'; if (m.ending) for (const t of [0, 1, 2, 3.5, 5.4, 7.2, 8.6, 11]) { s.outT = t; scene.draw(ctx, s, w, h, t, H, pad); }
  }
  for (const [who] of N.MAPS[TEA].cameos) guest(ctx, who, 50, 50, 1, { hat: true, hop: 4 }); cameos(ctx, N.newNest(null, BASKET), 1, () => true);
  assert.deepEqual(ctx.__bad.slice(0, 3), []);
});
test('on the page: a tip in every room, the script stones, and the lullaby at sunrise', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], heard = [], page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play: (n) => heard.push(n), note: () => heard.push('note') }, onWin() {}, save() {}, extra: { babies: [], letters: [] }, stick: () => ({}) });
    const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
    for (const which of ALL) {
      const m = N.MAPS[which]; page.start(null, 270, which); page.state.t = 10; page.state.ants = []; let now = 0;
      const at = (x, y, n = 4) => { put(page.state, x, y, { bubble: null, tube: null, low: false }); page.state.phase = 'play'; for (let i = 0; i < n; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); };
      if (which === BARN) { for (const k of m.keys) at(k[1], k[2]); at(28, 12); at(16, 20); at(10, 28); at(36, 36); at(20, 40); } else for (const v of m.parts) at(Math.max(v.x0, 0) + 9, m.lanterns[0][1]);
      for (const c of page.state.candies) c.got = true; heard.length = 0; at(m.chute.x + 0.5, m.chute.y);
      if (which === TEA) { for (let i = 0; i < 80; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); assert.ok(heard.filter((q) => /^note\d/.test(q)).length > 8, 'the lullaby'); }
      assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['woolly sheep', 'red jar', 'big button', 'Blue drops', 'red sail', 'golden fork', 'Wax Kingdom', 'Moonlit Loft', 'Inside the Whale', 'Wool Basket', 'Crystal Drop', 'Blank Page', 'Dream Orchard', 'Cloud Barn', 'Moon Organ', 'hole behind', 'root cellar', 'moss lights', 'old well', 'ant writing', 'CLICKING', 'friends are here', 'teacup', 'BIGGEST cake', 'moflin', 'on to the stage', 'Everybody DANCE']) assert.ok(said.some((q) => String(q).includes(t)), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined|NaN/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
