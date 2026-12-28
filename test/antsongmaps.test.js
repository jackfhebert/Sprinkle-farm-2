// The Grand Orchestra's adventure levels (js/antlab/songmaps.js, nestmusic.js, nestsong.js).
// What a robot can reach in them: antsongfork, antsongorgan, antsongtempo, antsongbelfry and antsonggreen.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import * as M from '../js/antlab/nestmusic.js';
import { NESTS, PAGES } from '../js/antlab/round.js';
import { createNestScene } from '../js/antlab/nestscene.js';
import { fakeCtx } from './fake-ctx.js';

const H = 1 / 60, BRIDGE = 39, ORGAN = 40, METRONOME = 41, BELFRY = 42, GREEN = 43, ALL = [BRIDGE, ORGAN, METRONOME, BELFRY, GREEN];
const go = (s, keys, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 60 && !until(s); i++) { N.step(s, typeof keys === 'function' ? keys(s) : keys, H); ev.push(...N.takeEvents(s)); } return ev; };
const put = (s, x, y, more = {}) => Object.assign(s.me, { x, y, vx: 0, vy: 0, ground: true, safe: 0, on: null, push: 0, was: {}, ...more });
const types = (ev) => ev.map((e) => e.type);
const fresh = (which) => { const s = N.newNest(null, which); s.ants = []; s.map = { ...s.map, rollers: [] }; return s; };
const ring = (s, b) => { put(s, b.x, b.y + 2.4, { ground: false, vy: -8, cut: true }); return go(s, {}, 0.4); };

test('the arc\'s five adventure levels, in the story\'s order', () => {
  assert.deepEqual(N.MAPS.slice(39, 44).map((m) => m.name), ['The Tuning-Fork Bridge', 'The Brass-Section Pipe Organ', 'The Shattered Metronome', 'The Mute Moth Belfry', 'The Maestro\'s Green Room']);
  assert.deepEqual(NESTS.slice(39, 44), [254, 255, 256, 257, 258]); assert.ok(PAGES >= 259);
  for (const w of ALL) { const m = N.MAPS[w]; assert.equal(m.candies.length, 10); assert.ok(m.baby && m.secrets.length); for (const [, , t] of m.signs) assert.match(t, /^[A-Z ]{3,13}$/); }
});
test('jump while a fork shimmers and it flings you its way. Any other time it\'s only a jump', () => {
  for (const q of N.MAPS[BRIDGE].prongs) {
    const far = (when) => { const s = fresh(BRIDGE); s.clock = 10 * M.BAR + (q[3] ?? 0) * M.BAR + when; put(s, q[0] + 1.5, q[1]); assert.equal(M.shimmers(s, q), when < M.SHIMMER); const ev = go(s, { up: 1 }, 0.5); return [types(ev), (s.me.x - q[0] - 1.5) * q[2]]; };
    const [on, there] = far(0.2), [off, here] = far(1.4); assert.ok(on.includes('twang') && there > 3, `${q}`); assert.ok(off.includes('dull') && Math.abs(here) < 0.5, `${q}`);
  }
});
test('the pipes puff in turn, eight to a tune, and up you go. Unless you hold down', () => {
  assert.equal(new Set(N.MAPS[ORGAN].pipes.map((q) => q[3])).size, M.STEPS, 'do to do');
  for (const q of N.MAPS[ORGAN].pipes) for (const low of [false, true]) { const s = fresh(ORGAN); s.map = { ...s.map, folk: [] }; s.clock = 8 * M.STEP * 5 + q[3] * M.STEP - 0.1; put(s, q[0] + 1, q[1]); const ev = go(s, low ? { down: 1 } : {}, 0.35); assert.equal(types(ev).includes('toot'), !low, `${q}`); if (!low) assert.ok(s.me.y < q[1] - 1.5); }
});
test('a clock hand stands still, then ticks on an hour; and you ride on it', () => {
  const s = fresh(METRONOME), m = s.map.movers[0], a = M.handAt(m, 5.1), b = M.handAt(m, 5.6), c = M.handAt(m, 6.1); assert.deepEqual(a, b); assert.ok(Math.hypot(a.x - c.x, a.y - c.y) > 2); for (let i = 0; i < 12; i++) assert.ok(Math.abs(Math.hypot(M.handAt(m, i).x - m.tick[0], M.handAt(m, i).y - m.tick[1]) - m.tick[2]) < 1e-9);
  const at = N.moverAt(s, 0); put(s, at.x, at.y, { on: 0 }); go(s, {}, 3); assert.equal(s.me.on, 0); assert.ok(Math.abs(s.me.x - N.moverAt(s, 0).x) < 1.5);
});
test('the weight sets how fast the clocks go', () => {
  for (const [x, y, to] of N.MAPS[METRONOME].weights) { const s = fresh(METRONOME); s.pace = 0.8; put(s, x + 0.5, y); assert.ok(types(go(s, {}, 0.1)).includes('weight')); assert.equal(M.pace(s), to); const was = s.clock; go(s, {}, 2); assert.ok(Math.abs(s.clock - was - 2 * to) < 0.1); }
});
test('no way out of the metronome without all four song-shards', () => {
  const s = fresh(METRONOME); for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.3)).includes('notYet')); assert.equal(s.phase, 'play'); const got = [];
  for (const q of s.keys) { put(s, q.x, q.y); got.push(...go(s, {}, 0.1).filter((e) => e.type === 'shard').map((e) => e.kind)); } assert.deepEqual(got.sort(), ['do', 'mi', 'so', 'ti']); put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.3)).includes('out'));
});
test('the silent belfry: pull a bell\'s rope, and a quarter of the music and a staircase come back', () => {
  const s = fresh(BELFRY); s.ants = N.newNest(null, BELFRY).ants; assert.equal(M.music(s), 0); assert.equal(M.muffled(s, 8), 0, 'nobody can hear a thing');
  s.map.bells.forEach((b, i) => { const [x, y] = s.map.spans.find((q) => q.kind === b.kind).shelf, stands = () => { put(s, x + 1.5, y - 1, { ground: false }); go(s, {}, 0.5); return Math.abs(s.me.y - y) < 0.01; }; assert.ok(!stands(), 'only chalk'); assert.ok(ring(s, b).some((e) => e.type === 'made' && e.how === 'bell')); assert.equal(M.music(s), (i + 1) / 4); assert.ok(stands(), b.kind); });
  assert.ok(s.ants.every((a) => a.st === 'dance'), 'all the moths dance'); put(s, s.ants[0].x, s.ants[0].y); assert.ok(!types(go(s, {}, 2)).some((t) => t === 'spotted' || t === 'caught'));
});
test('AH-CHOO: land on a powder puff, and nobody can see you', () => {
  for (const [x, y] of N.MAPS[GREEN].puffs) { const s = fresh(GREEN), a = { ...N.newNest(null, GREEN).ants[0], x: x + 2, y, lo: x + 1, hi: x + 4, st: 'walk' }; s.ants = [a]; put(s, x, y - 2.4, { ground: false }); const ev = types(go(s, {}, 1)); assert.ok(ev.includes('poof') && ev.includes('achoo')); assert.equal(a.st, 'dizzy'); assert.ok(M.inCloud(s)); go(s, {}, M.CLOUD + 0.2); assert.ok(!M.inCloud(s)); }
});
test('only stars may go in; and duck in front of a poster to come out of its twin', () => {
  const s = fresh(GREEN), g = s.map.gates[0]; put(s, g.x - 2, 26); go(s, { right: 1 }, 2); assert.ok(s.me.x < g.x + 0.5); put(s, g.x - 2, 26, { dressed: true }); go(s, { right: 1 }, 1.5); assert.ok(s.me.x > g.x + 1);
  for (const q of s.map.tubes) for (const [a, b] of [q, [...q].reverse()]) { const o = fresh(GREEN); put(o, a[0], a[1]); go(o, { down: 1 }, 4, (n) => n.t > 0.3 && !n.me.tube); assert.ok(Math.hypot(o.me.x - b[0], o.me.y - b[1]) < 1.5, `${a} to ${b}`); }
});
test('a duet: he plays a note, you play it back; a wrong one never matters', () => {
  const s = fresh(GREEN), d = s.map.duet, ev = [];
  for (let i = 0; i < d.song.length; i++) { put(s, d.x - 7, d.y); ev.push(...go(s, {}, 1.1)); if (i === 2) { const [x, y] = d.keys[0]; put(s, x, y); ev.push(...go(s, {}, 0.1)); } const [x, y] = d.keys[d.song[i]]; put(s, x, y); ev.push(...go(s, {}, 0.1)); }
  assert.deepEqual(ev.filter((e) => e.type === 'his').map((e) => e.key), d.song); assert.equal(types(ev).filter((t) => t === 'nearly').length, 1); assert.ok(ev.some((e) => e.type === 'made' && e.how === 'duet')); assert.ok(s.made.duet);
  for (const c of s.candies) c.got = true; put(s, s.map.chute.x + 0.5, s.map.chute.y); assert.ok(types(go(s, {}, 0.1)).includes('out')); assert.ok(types(go(s, {}, 12)).includes('win'));
});
test('it all draws', () => {
  const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) }), pad = { top: 60, bottom: 10 };
  for (const which of ALL) for (const [w, h] of [[1100, 640], [400, 800]]) {
    const s = N.newNest(null, which), scene = createNestScene(), m = s.map; s.ants.forEach((a, i) => { a.st = ['walk', 'sleep', 'chase', 'dizzy', 'huh', 'dance'][i % 6]; });
    const spots = [...s.candies.map((c) => [c.x, c.y]), ...s.keys.map((k) => [k.x, k.y]), ...m.lanterns, ...m.mushrooms, ...(m.prongs ?? []), ...(m.pipes ?? []), ...(m.bells ?? []).map((b) => [b.x, b.y + 3]), ...(m.weights ?? []), ...(m.puffs ?? []), ...(m.pegs ?? []), ...(m.organist ? [m.organist] : []), ...(m.statue ? [m.statue] : []), ...(m.tubes ?? []).flat(), ...(m.duet ? [[m.duet.x, m.duet.y]] : [])];
    const look = () => { for (const [x, y] of spots) { put(s, x, y); s.t += 0.4; s.clock += 0.4; scene.draw(ctx, s, w, h, s.t, H, pad); } };
    look(); for (const q of [...(m.spans ?? []), ...(m.bells ?? [])]) { s.made[q.kind] = true; s.madeAt[q.kind] = s.t; } if (m.bells) s.rung = { ...m.bells[0], t: s.t }; for (const k of s.keys) k.got = true; s.pace = 0.55; s.me.dressed = Boolean(m.costume); if (m.puffs) s.clouds = m.puffs.map(([x, y], i) => ({ x, y, t: 5 - i })); if (m.prongs) s.flung = { q: m.prongs[0], t: s.t };
    for (const [i] of m.rollers.entries()) { s.t = i; go(s, {}, 2); }
    for (const e of [{ type: 'twang' }, { type: 'dull' }, { type: 'toot', n: 2 }, { type: 'shard', kind: 'so' }, { type: 'made', kind: 'cherry', how: 'bell' }, { type: 'poof' }, { type: 'achoo' }, { type: 'his', key: 1 }, { type: 'yours', key: 1 }]) scene.show({ x: 5, y: 5, ...e }, s);
    look(); s.phase = 'out'; if (m.ending) for (const t of [0, 1, 3.5, 5.4, 6.5, 8.6]) { s.outT = t; scene.draw(ctx, s, w, h, t, H, pad); }
  }
  assert.deepEqual(ctx.__bad.slice(0, 3), []);
});
test('on the page: tips, things to say, and the belfry\'s band', async () => {
  const el = () => ({ dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} }), els = {}, had = {};
  const fake = { document: { querySelectorAll: () => [], body: el() }, window: { addEventListener() {} }, matchMedia: () => ({ matches: false }) };
  for (const k of Object.keys(fake)) { had[k] = globalThis[k]; globalThis[k] = fake[k]; }
  try {
    const { createNestPage } = await import('../js/antlab/nestpage.js');
    const said = [], heard = [], page = createNestPage({ $: (id) => (els[id] ??= el()), status: (t) => said.push(t), sound: { play: (n) => heard.push(n), note: () => heard.push('note') }, onWin() {}, save() {}, extra: { babies: [], letters: false, hexes: false } });
    const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) });
    for (const which of ALL) {
      const m = N.MAPS[which]; page.start(null, 254, which); page.state.t = 10; page.state.ants = []; let now = 0;
      const at = (x, y, more = {}, n = 4) => { put(page.state, x, y, { bubble: null, tube: null, low: false, ...more }); page.state.phase = 'play'; for (let i = 0; i < n; i++) page.frame(ctx, 900, 600, now += 200, 0.05, false); };
      if (which === BRIDGE) { at(12, 20); at(28, 32); at(43, 18); at(71, 14); }
      if (which === ORGAN) { at(19, 76); at(10, 64); at(30, 52); at(20, 8); }
      if (which === METRONOME) { at(8, 58); at(21.5, 58); at(17, 39); at(16, 9); }
      if (which === BELFRY) {
        at(9, 62); heard.length = 0; at(12, 62, {}, 12); assert.ok(!heard.includes('note'), 'not a sound'); at(33, 62);
        for (const b of m.bells) at(b.x, b.y + 2, { ground: false, vy: -6 }, 8); at(20, 48); assert.ok(heard.filter((q) => q === 'note').length > 4, 'the band');
      }
      if (which === GREEN) { at(9, 26); at(17, 26); at(58, 26); at(69, 26); for (const [x, y] of m.duet.keys) at(x, y, {}, 25); for (const c of page.state.candies) c.got = true; at(m.chute.x + 0.5, m.chute.y); }
      assert.deepEqual(ctx.__bad.slice(0, 3), [], m.name);
    }
    for (const t of ['SHIMMERS, jump', 'moon dust', 'Half way', 'back over the top', 'DO, and wait', 'arrow', 'steer', 'organist', 'clock hand', 'SLOW weight', 'pendulum', 'in bits', 'No sound', 'golden bell', 'DONGGG! Red', 'WHOLE band', 'powder puff', 'Only STARS', 'Mumbles', 'Clacksworth', 'One, two, three']) assert.ok(said.some((q) => q.toLowerCase().includes(t.toLowerCase())), t);
    assert.ok(said.every((t) => typeof t === 'string' && !/undefined|NaN/.test(t)));
  } finally { for (const k of Object.keys(fake)) if (had[k] === undefined) delete globalThis[k]; else globalThis[k] = had[k]; }
});
