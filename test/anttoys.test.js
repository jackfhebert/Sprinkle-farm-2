// Sugar Ants, Arc 4: The Toybox Coup (js/antlab/arc4.js, toys.js, toyart.js).
// The robot plays every level through in anttoyplay.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as T from '../js/antlab/toys.js';
import { ARC4 } from '../js/antlab/arc4.js';
import { callOut } from '../js/antlab/names.js';
import { createScene } from '../js/antlab/scene.js';
import { icon } from '../js/antlab/toyart.js';
import { fakeCtx } from './fake-ctx.js';

const level = (name) => R.LEVELS.findIndex((L) => L.name === name), FIRST = level('Attic Spark');
const round = (name, more = {}) => { const s = R.newRound(level(name), { flipX: false, flipY: false }); s.level = { ...s.level, tough: 100, ...more }; return s; };
const run = (s, secs, until = () => false) => { const ev = []; for (let i = 0; i < secs * 30 && s.phase === 'wave' && !until(ev); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };
const has = (type) => (ev) => ev.some((e) => e.type === type);
const send = (s, kinds, wave = 1, route = 0) => { s.wave = wave - 1; R.sendWave(s); s.queue = kinds.map((kind, i) => ({ kind, at: i * 0.1, route })); R.step(s, 1 / 30); R.takeEvents(s); return s.ants[0]; };
const put = (s, kind, x, y, lvl = 1) => { const t = { id: 900 + s.towers.length, kind, c: -1, r: -1, x, y, level: lvl, cool: 0, aim: 0, spent: 0 }; T.fresh(t); s.towers.push(t); return t; };
const beside = (s, kind, d, off = 45, route = 0) => { const p = R.pointAt(s, d, route); return put(s, kind, p.x - p.dy * off, p.y + p.dx * off); };
const PLAIN = 'Rewind Relay', OPEN = { relay: false };

test('the arc comes straight after the Whirlpool Elevator, in the story\'s order', () => {
  assert.deepEqual(ARC4.map((L) => L.name), ['Attic Spark', 'Zap! Button-Sized', 'Three-Card Loop', 'Rule the Ruler', 'Shh, Don\'t Wake the Kitten', 'Pins & Rubber Bands', 'Rewind Relay', 'Tin-Wire Armada', 'Gift-Box Surprise', 'The Brass Shrink-Ray', 'Grandmother\'s Tabletop']);
  assert.deepEqual(ARC4.map((_, i) => R.pageOf(FIRST + i) + 1), ARC4.map((_, i) => 169 + i));
  assert.ok(ARC4.every((L) => L.toy && L.foes === 'toys' && L.start && L.outro));
});
test('every level has its own towers, none is in more than half of them, and all seven new ones turn up', () => {
  const only = ARC4.map((L) => [...new Set([...L.only, ...(L.zap?.kinds ?? [])])]), count = {};
  for (const k of only.flat()) count[k] = (count[k] ?? 0) + 1;
  for (const [k, n] of Object.entries(count)) assert.ok(n <= only.length / 2, `${k}: ${n}`);
  assert.equal(new Set(ARC4.map((L) => [...L.only].sort().join())).size, ARC4.length);
  assert.deepEqual([...T.TOY_HELPERS].filter((k) => !count[k] || !R.TOWERS[k]), []);
});

test('a clockwork mouse runs down, is hard to hurt, and another mouse (or a while) winds it up', () => {
  const s = round(PLAIN, OPEN), a = send(s, ['mouse']); assert.ok(has('rundown')(run(s, 6, has('rundown')))); assert.ok(T.still(a));
  const d = a.d, hp = a.hp; R.hurtAnt(s, a, 10); assert.ok(Math.abs(hp - a.hp - 10 * T.TIN) < 0.01); run(s, T.SELF_WIND - 0.5); assert.equal(a.d, d); run(s, 1); assert.ok(a.d > d);
  const q = round(PLAIN, OPEN), [b] = [send(q, ['mouse', 'mouse'])]; run(q, 1); b.wind = 0; b.d -= 5; q.ants[1].d = b.d - 60; assert.ok(has('wound')(run(q, 2, has('wound')))); assert.ok(!T.still(b));
});
test('the relay: statues block the way till a Mechanic Mouse winds them up', () => {
  const s = round(PLAIN), a = send(s, ['mouse', 'marcher']); run(s, 0.3); a.wind = 0; const m = s.ants[1]; run(s, 9); assert.ok(m.d < a.d && T.still(a), 'stuck behind');
  s.queue = [{ kind: 'mechanic', at: s.waveT, route: 0 }]; assert.ok(has('wound')(run(s, 8, has('wound')))); const d = a.d; run(s, 2); assert.ok(a.d > d + 60 && m.d > d - 40);
});
test('honey-lightning winds everybody up', () => {
  const s = round('Attic Spark', { spark: 5 }), a = send(s, ['mouse', 'mouse']); run(s, 1); for (const o of s.ants) o.wind = 0; a.stood = -99; const ev = run(s, 5); assert.ok(has('spark')(ev) && !T.still(a));
});
test('cardboard shrugs off weak taps, and folds flat in the wind', () => {
  const s = round('Rule the Ruler', { cliffs: null }); s.cliffs = null; const a = send(s, ['tank']); run(s, 4); let hp = a.hp; R.hurtAnt(s, a, 3); assert.ok(hp - a.hp < 0.6); hp = a.hp; R.hurtAnt(s, a, 20); assert.ok(Math.abs(hp - a.hp - (20 - T.TAP)) < 0.01);
  beside(s, 'fan', a.d); assert.ok(has('flat')(run(s, 3, has('flat')))); assert.ok(a.flat > 0); s.towers = []; hp = a.hp; R.hurtAnt(s, a, 10); assert.ok(Math.abs(hp - a.hp - 10 * T.FLAT_HURT) < 0.01);
});
test('gingerbread bots go step, step, stop, and spill sprinkles on corners to eat or sweep up', () => {
  const s = round(PLAIN, OPEN), a = send(s, ['marcher']); let stood = 0, was = a.d; run(s, 4, () => { if (a.d === was) stood++; was = a.d; }); assert.ok(stood > 20);
  assert.ok(has('spilled')(run(s, 30, has('spilled')))); const q = s.sprinkles[0], n = s.sugar; assert.equal(T.poke(s, q.x, q.y), 'sweep'); assert.equal(s.sugar, n + 1); assert.equal(s.sprinkles.length, 0);
  s.sprinkles.push(q); s.queue = [{ kind: 'tank', at: s.waveT, route: 0 }]; run(s, 1); const b = s.ants.find((o) => o.kind === 'tank'); run(s, 20, () => b.peppy > 0); assert.ok(b.peppy > 0);
});
test('a tin bee guards one side, then the other; snippers and low towers don\'t mind', () => {
  const s = round('Tin-Wire Armada'), a = send(s, ['tinbee']); run(s, 2); a.busy = 99;
  const l = beside(s, 'lollipop', a.d, 45), r = beside(s, 'lollipop', a.d, -45), seen = new Set();
  for (let i = 0; i < 60; i++) { a.age = i * 0.1; seen.add(`${T.clearShot(s, l, a)},${T.clearShot(s, r, a)}`); assert.ok(T.clearShot(s, { ...l, kind: 'snipper' }, a)); }
  assert.deepEqual([...seen].sort(), ['false,true', 'true,false', 'true,true']);
});
test('a present goes BOING on its first hit: three tiles on, unhurt; then it\'s just a jack', () => {
  const s = round('Gift-Box Surprise'), a = send(s, ['gift']); run(s, 2); const d = a.d, hp = a.hp; R.hurtAnt(s, a, 50); assert.ok(Math.abs(a.d - d - T.BOING * R.TILE) < 1); assert.equal(a.hp, hp);
  const at = a.d; R.hurtAnt(s, a, 50); assert.equal(a.d, at); assert.equal(a.hp, hp - 50);
});
test('architects build toy turrets, which cork a tower and fall apart by themselves', () => {
  const s = round('The Brass Shrink-Ray'), a = send(s, ['architect']); const ev = run(s, 25, () => s.ants.some((o) => o.kind === 'toyturret')); assert.ok(has('fort')(ev));
  const f = s.ants.find((o) => o.kind === 'toyturret'), t = beside(s, 'cannon', f.d, 60); t.cool = 99; assert.ok(has('cork')(run(s, 4, has('cork')))); assert.ok(t.dazed > 0); const d = f.d;
  run(s, 16, () => !s.ants.includes(f)); assert.equal(f.d, d); assert.ok(!s.ants.includes(f)); assert.ok(a.forts < T.FORTS); assert.equal(s.stolen, 0);
});
test('Captain Gingersnap had four mice inside him', () => { const s = round('Pins & Rubber Bands'); send(s, ['bigbot']); R.hurtAnt(s, s.ants[0], 1e6); assert.deepEqual(s.ants.map((a) => a.kind), ['mouse', 'mouse', 'mouse', 'mouse']); });

test('ZAP: the short way is shut, everybody goes the long way, and there are new towers', () => {
  const s = round('Zap! Button-Sized'), a = send(s, ['marcher', 'marcher'], 3); const kinds = R.towerKinds(s); assert.ok(!kinds.includes('domino') && a.route === 0);
  assert.equal(T.poke(s, s.draws[0].x, s.draws[0].y), false, 'nothing there yet'); const had = s.sugar, ev = run(s, 8, has('shrunk')); assert.ok(has('shrunk')(ev) && s.small); assert.ok(s.ants.every((o) => o.route === 1)); assert.equal(s.sugar, had + s.level.zap.gift); assert.deepEqual(R.towerKinds(s), s.level.zap.kinds);
  s.queue = [{ kind: 'mouse', at: s.waveT }]; run(s, 0.5); assert.equal(s.ants.at(-1).route, 1);
  const b = s.draws[0], d = (() => { for (let q = 0; ; q += 5) if (Math.hypot(R.pointAt(s, q, 1).x - b.x, R.pointAt(s, q, 1).y - b.y) < 6) return q; })(); a.d = d; a.slide = null; a.busy = 0;
  assert.equal(T.poke(s, b.x, b.y), 'draw'); assert.ok(a.d < d - 90); assert.equal(T.poke(s, b.x, b.y), 'drawRest'); run(s, T.DRAW_SECS - 0.5); assert.ok(a.d < d - 20, 'waiting at the edge'); run(s, 5); assert.ok(a.d > d);
});
test('a Program-Bot does its three cards over and over; boost makes the next one stronger, and winding up keeps it quick', () => {
  const dealt = (cards, secs = 12) => { const s = round('Three-Card Loop', { tough: 1000 }), a = send(s, ['bigbot']); run(s, 3); a.busy = 999; const t = beside(s, 'progbot', a.d); cards.forEach((c, i) => T.setCard(s, t, i, c)); run(s, secs); return a.max - a.hp; };
  assert.ok(dealt(['shoot', 'spin', 'rest']) > 0); assert.ok(dealt(['boost', 'shoot', 'rest']) > dealt(['rest', 'shoot', 'rest']) * 1.8); assert.ok(dealt(['shoot', 'spin', 'shoot'], 40) > dealt(['shoot', 'shoot', 'shoot'], 40), 'the same card over and over gets tired');
  const s = round('Three-Card Loop'), t = put(s, 'progbot', 300, 300); assert.deepEqual(t.cards, ['shoot', 'spin', 'rest']); const seen = new Set(); for (let i = 0; i < 5; i++) seen.add(T.setCard(s, t, 0)); assert.equal(seen.size, 5); assert.equal(T.setCard(s, put(s, 'bell', 0, 0), 0), false);
  send(s, ['tank']); s.ants[0].busy = 99; const keys = []; run(s, 14, () => { keys.push(t.key); }); t.cards = ['shoot', 'shoot', 'spin']; run(s, 14); assert.ok(t.key < 0.2);
  const d = put(s, 'drone', 330, 300); run(s, 5, () => t.key === 1); assert.equal(t.key, 1); assert.equal(d.over, t);
});
test('a rubber band needs its other pin, only works across the path, and wider is stronger', () => {
  const s = round('Rule the Ruler', { sugar: 500 }); s.cliffs = null; s.sugar = 500; const t = R.build(s, 'rubber', 6, 2); assert.ok(t && !t.pin); assert.equal(T.crossings(s, t, { x: t.x, y: t.y - 2 * R.TILE }), 1);
  assert.ok(!T.setPin(s, t, 6, 1), 'not on the path'); assert.ok(!T.setPin(s, t, 14, 9), 'too far'); assert.ok(T.setPin(s, t, 6, 0)); assert.ok(!R.canBuildHere(s, 6, 0, 'fan'), 'the pin\'s in the way');
  const back = (r) => { const q = round('Rule the Ruler'); q.cliffs = null; q.sugar = 500; const b = R.build(q, 'rubber', 6, r); assert.ok(T.setPin(q, b, 6, 0)); const a = send(q, ['marcher']); let far = 0; run(q, 20, (e) => { far = Math.max(far, a.d); return has('twang')(e); }); return [far - a.d, a.max - a.hp]; };
  const near = back(2), wide = back(3); assert.ok(near[0] > 60 && wide[0] > near[0] + 20 && wide[1] > near[1]);
  R.sell(s, t); assert.ok(R.canBuildHere(s, 6, 0, 'fan')); const u = R.build(s, 'rubber', 6, 2); assert.ok(T.autoPin(s, u) && T.crossings(s, u, u.pin));
});
test('knocked back off the end of a ruler: boing, gone, and its candy\'s safe', () => {
  const s = round('Rule the Ruler'), a = send(s, ['tank']), c = s.cliffs[1]; run(s, 60, () => Math.hypot(R.antAt(s, a).x - c.x, R.antAt(s, a).y - c.y) < 12); a.carry = 1; s.candies -= 1; const n = s.sugar;
  assert.ok(T.knock(s, a, 40)); assert.ok(!s.ants.includes(a)); assert.equal(s.candies, R.CANDIES); assert.ok(s.sugar > n);
});
test('loud towers wake the kitten, bells send her back to sleep, and her paw sweeps a whole row', () => {
  const s = round('Shh, Don\'t Wake the Kitten'), a = send(s, ['tank']); a.busy = 0; run(s, 3); const t = put(s, 'fizzer', 200, R.antAt(s, a).y), quiet = put(s, 'yarn', 500, t.y + 200); T.noise(s, quiet); assert.equal(s.kitten.g, 0);
  T.noise(s, t); const g = s.kitten.g; assert.ok(g > 0); put(s, 'bell', 600, 500); run(s, 1); assert.ok(s.kitten.g < g); s.towers.pop();
  t.cool = 99; s.kitten.g = 99; T.noise(s, t); assert.ok(s.kitten.paw && has('woke')(R.takeEvents(s))); let far = 0; run(s, T.PAW_WARN + T.PAW_SECS + 0.2, () => { far = Math.max(far, a.d); }); assert.ok(a.d < far - 40, 'swept back'); assert.ok(t.dazed > 0); assert.ok(!s.kitten.paw && s.kitten.g < 5);
});
test('dominoes: one tap a wave, chains to the next row, and a drone can stand them up again', () => {
  const s = round(PLAIN, OPEN), a = send(s, ['tank', 'tank', 'tank']); run(s, 5); const t = beside(s, 'domino', a.d + 30, 50); assert.ok(T.tip(s, t)); assert.ok(!T.tip(s, t)); run(s, 1.5); assert.ok(s.ants.every((o) => o.hp < o.max));
  const p = round(PLAIN, OPEN); send(p, ['tank']); const one = beside(p, 'domino', 700, 50), two = beside(p, 'domino', 560, 50); T.tip(p, one); const ev = run(p, 3); assert.ok(ev.some((e) => e.type === 'toppled' && e.chain)); assert.ok(two.ready, 'it still has its own tap'); beside(p, 'drone', 700, 90); assert.ok(has('stoodUp')(run(p, 3, has('stoodUp')))); assert.ok(one.ready); T.tip(p, one); assert.ok(!has('stoodUp')(run(p, 9)), 'once a wave');
  assert.ok(!T.tip(round(PLAIN), one), 'not between waves');
});
test('magnets drag metal back and hold it, but not cardboard; salt is slow going; drones pull out keys', () => {
  const s = round(PLAIN, OPEN); send(s, ['gift', 'tank']); run(s, 0.3); const [g, k] = s.ants; g.sprung = true; run(s, 4); beside(s, 'magnet', g.d - 60, 40); const d = g.d, kd = k.d; assert.ok(has('clonk')(run(s, 3, has('clonk')))); assert.ok(g.d < d && g.busy > 0); assert.ok(k.d >= kd && !(k.busy > 0));
  const time = (salty) => { const q = round(PLAIN, OPEN), a = send(q, ['tank']); if (salty) beside(q, 'salt', 250, 50); run(q, 9); return a.d; }; assert.ok(time(true) < time(false) - 25);
  const m = round(PLAIN, OPEN), a = send(m, ['mouse']); run(m, 1); a.wind = 99; beside(m, 'drone', a.d, 50); assert.ok(has('unkeyed')(run(m, 1, has('unkeyed')))); assert.ok(T.still(a));
});
test('the lens heats up; blow on it or stand a fan by it, or your towers shrink for a bit', () => {
  const s = round('The Brass Shrink-Ray'), a = send(s, ['tank']); a.busy = 999; const t = put(s, 'progbot', 200, 450), far = R.reach(s, t); assert.equal(T.poke(s, s.lens.x, s.lens.y), 'blew'); assert.equal(T.poke(s, s.lens.x, s.lens.y), 'puffed');
  assert.ok(has('zapped')(run(s, 60, has('zapped')))); assert.ok(R.reach(s, t) < far * 0.7); run(s, T.TINY_SECS + 0.2); assert.equal(R.reach(s, t), far);
  put(s, 'fan', s.lens.x + 60, s.lens.y); put(s, 'fan', s.lens.x - 60, s.lens.y); put(s, 'fan', s.lens.x, s.lens.y + 60); s.lens.heat = 50; run(s, 10); assert.ok(s.lens.heat < 50);
});
test('the board game: two different dice every wave, whatever they say happens, and four fuses to unscrew', () => {
  const s = round('Grandmother\'s Tabletop'), rolls = new Set(), deal = (x, y) => { const seq = [x / 6 + 0.01, y / 6 + 0.01]; s.phase = 'build'; T.tidyUp(s); s.wave = 1; s.phase = 'wave'; s.queue = [{ kind: 'mouse', at: 99, route: 1 }]; T.newGame(s, () => seq.shift() ?? 0.4); };
  for (let i = 0; i < 40; i++) { T.newGame(s, Math.random); assert.notEqual(s.dice[0], s.dice[1]); for (const d of s.dice) rolls.add(d); T.tidyUp(s); } assert.equal(rolls.size, 6);
  s.ants = []; deal(0, 5); assert.equal(s.tilt, 1); deal(1, 0); assert.equal(s.closed, 1); assert.equal(s.queue[0].route, undefined); for (let i = 0; i < 20; i++) assert.notEqual(T.toyRoute(s, () => i % 3), 1);
  deal(2, 4); assert.equal(s.bonus.length, 3); assert.equal(s.marbles.length, 5); assert.equal(T.poke(s, s.bonus[0].x, s.bonus[0].y), 'domino'); assert.ok(!s.bonus[0].ready && s.falls.length); deal(3, 0); assert.ok(s.furAt.length);
  const q = round('Grandmother\'s Tabletop'); send(q, ['tank'], 2); q.ants[0].busy = 999; const f = q.fuses.find((o) => o.lit > 0); assert.ok(f); for (let i = 0; i < T.FUSE_TURNS; i++) assert.equal(T.poke(q, f.x, f.y), 'fuse'); assert.ok(f.out); assert.equal(T.poke(q, f.x, f.y), false); assert.equal(T.poke(q, q.fuses[3].x, q.fuses[3].y), 'fuseCold');
  const z = round('Grandmother\'s Tabletop'); send(z, ['tank'], 4); z.ants[0].busy = 999; assert.ok(has('zapped')(run(z, T.FUSE_SECS + 1))); assert.ok(z.fuses.every((o) => !o.out), 'and it can be tried again');
});
test('you can only build on cookie tins, and not on kittens', () => {
  const s = round('Pins & Rubber Bands'); let n = 0; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (R.canBuildHere(s, c, r, 'cannon')) { n++; assert.ok(s.tins.has(`${c},${r}`)); } assert.ok(n > 25);
  for (const tall of [false, true]) { const k = R.newRound(level('Shh, Don\'t Wake the Kitten'), { tall, seed: 4 }); assert.equal(k.shut.size, 4); for (const q of k.shut) assert.ok(!R.canBuildHere(k, ...q.split(',').map(Number), 'bell') && !k.path.keys.has(q)); }
  for (const tall of [false, true]) for (const name of ['The Brass Shrink-Ray', 'Grandmother\'s Tabletop']) for (const q of R.newRound(level(name), { tall, seed: 4 }).shut) assert.ok(!R.newRound(level(name), { tall, seed: 4 }).path.keys.has(q), `${name} ${q}`);
});

test('everything draws: every level, every toy, every tower, in every mood', () => {
  const kinds = Object.keys(R.ANTS).filter((k) => R.ANTS[k].toy); assert.equal(kinds.length, 9);
  for (const k of kinds) { assert.ok(callOut(round(PLAIN), k, true).text.length > 10, k); assert.ok(!/undefined/.test(callOut(round(PLAIN), k, false).text)); }
  for (const [i, L] of ARC4.entries()) {
    const s = R.newRound(FIRST + i, { seed: 2, tall: i % 2 === 1 }), scene = createScene(), ctx = fakeCtx(); s.level = { ...s.level, tough: 50 };
    s.small = Boolean(L.zap); s.sugar = 600; R.autoBuild(s); send(s, [...kinds, 'tiny'], 2, L.zap ? 1 : 0); s.dice = L.dice ? [i % 6, (i + 1) % 6] : null;
    s.sprinkles.push({ x: 99, y: 99, t: 9 }); s.heaps.push({ x: 99, y: 99, t: 9, left: 5, dps: 1, met: new Set() }); s.marbles.push({ route: 0, wait: 0, d: 400, x: 9, y: 9, hit: new Set(), color: 1 });
    for (let k = 0; k < 24; k++) { R.step(s, 0.4); if (k === 5) for (const a of s.ants) { a.flat = 2; a.peppy = 2; a.wind = 0; a.sprung = true; } if (k === 9) for (const t of s.towers) { t.dazed = 1; T.tip(s, t.kind === 'domino' ? t : { ...t, id: 5, kind: 'domino', ready: true }); } if (k === 12) { s.tiny = 2; if (s.lens) s.lens.heat = 80; if (s.kitten) s.kitten.paw = { y: 200, t: 0, fur: i % 2 === 0 }; } for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(0.1); scene.draw(ctx, s, 900, 620, k * 400); }
    for (const type of ['shrunk', 'zapped', 'spark', 'fuseLit', 'fuseOut', 'woke', 'fur', 'offEdge', 'twang', 'pinned']) scene.onEvent({ type, x: 9, y: 9, wide: 4, sugar: 2, left: 1 }, s); scene.draw(ctx, s, 900, 620, 9000);
    for (const kind of R.towerKinds(s)) { scene.picked = kind; scene.hover = { c: 5, r: 5 }; scene.draw(ctx, s, 900, 620, 9000); }
    assert.deepEqual((ctx.__bad ?? []).slice(0, 3), [], L.name);
  }
  const ctx = fakeCtx(); for (const k of T.CARD_KINDS) icon(ctx, k, 9, 9); assert.deepEqual((ctx.__bad ?? []).slice(0, 3), []);
});
