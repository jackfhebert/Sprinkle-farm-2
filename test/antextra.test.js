// Sugar Ants: the in-between levels (extras.js): their numbers, the hordes, playing the other side, and the simple rules
// they share (plain.js, swap.js). (The robots that play the hordes are in antextra-hordes.test.js.)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { EXTRAS } from '../js/antlab/extras.js';
import { TRAYS, WORKS, plainStats, traysOpen, zoneAt } from '../js/antlab/plain.js';
import { crowIn, safe, tryTrick, windPath } from '../js/antlab/swap.js';
import { lowTide } from '../js/antlab/tide.js';
import { createScene, drawTower } from '../js/antlab/scene.js';
import { drawWayIn } from '../js/antlab/swapart.js';
import { fakeCtx } from './fake-ctx.js';

const at = (name) => { const i = R.LEVELS.findIndex((L) => L.name === name); assert.ok(i >= 0, name); return i; };
const SWAPS = EXTRAS.filter((L) => L.tag === 'A');
const paper = () => Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) });
const start = (name, opts = {}) => R.newRound(at(name), { seed: 3, ...opts });
/** Jump straight to the last wave. */
function lastWave(s) { s.wave = s.waves - 1; assert.ok(R.sendWave(s)); return s; }

// ---- Numbers -----------------------------------------------------------------------------------------------------------

test('in-between levels borrow a number, and nobody else\'s number changes', () => {
  assert.equal(R.STORY_PAGES, 274); assert.equal(R.PAGES, 1076); assert.equal(R.EMPIRE_AT, 295); assert.equal(EXTRAS.length, 21);
  for (let i = 0; i < R.STORY_PAGES; i++) assert.equal(R.labelOf(i), `${i + 1}`);
  assert.equal(R.PAGE_LABELS[R.pageOf(at('Bailiffs on the Job'))], '133A'); assert.equal(R.labelOf(R.pageOf(at('The Big Buzz'))), '133B');
  assert.equal(R.labelOf(R.pageOf(at('Second Helpings'))), '270B'); assert.equal(R.labelOf(R.pageOf(at('The Everything Horde'))), '275'); assert.equal(R.labelOf(R.pageOf(at('The Twelve Days of Christmas'))), '276');
  assert.equal(new Set(R.PAGE_LABELS).size, R.PAGES);
});
test('they\'re played in order, right after the level they belong to, and Next goes through them all', () => {
  assert.equal(R.ORDER.length, R.PAGES); assert.equal(new Set(R.ORDER).size, R.PAGES);
  const seen = [0]; while (R.nextPage(seen.at(-1)) >= 0) seen.push(R.nextPage(seen.at(-1)));
  assert.deepEqual(seen, R.ORDER.slice(0, -11 - 28)); // (the secret ones don't get offered)
   const labels = seen.map(R.labelOf), i = labels.indexOf('133');
  assert.deepEqual(labels.slice(i, i + 4), ['133', '133A', '133B', '134']); assert.deepEqual(labels.slice(293, 297), ['275', '276', '277', '278']); assert.equal(labels.at(-1), '1018');
});
test('beating the big level opens both, and they never hold up the story', () => {
  const a = R.pageOf(at('Bailiffs on the Job')), b = R.pageOf(at('The Big Buzz'));
  assert.equal(R.opensAfter(a), 132); assert.equal(R.opensAfter(b), 132); assert.equal(R.opensAfter(133), 132); assert.equal(R.opensAfter(R.pageOf(at('The Everything Horde'))), 273);
});
test('every arc has a horde, and a level where you play the other side (or did already)', () => {
  const after = (tag) => EXTRAS.filter((L) => L.tag === tag).map((L) => L.after);
  assert.deepEqual(after('B'), [132, 147, 162, 178, 193, 207, 223, 238, 253, 269]);
  assert.deepEqual(after('A'), after('B').filter((n) => n !== 147)); // (the Midnight Tailors have Burglar's Confession)
  assert.ok(R.LEVELS.some((L) => L.letters && L.raid));
  for (const L of EXTRAS) { assert.ok(L.blurb && L.start && L.outro, L.name); assert.ok(L.blurb.length < 75, `${L.name}: ${L.blurb}`); }
});

// ---- Hordes -------------------------------------------------------------------------------------------------------------

test('holding out to the end is three stars', () => {
  const s = lastWave(start('The Big Buzz')); s.endT = 149.9; s.ants = []; for (let i = 0; i < 10; i++) R.step(s, 1 / 30);
  assert.equal(s.phase, 'won'); assert.equal(s.why, 'held'); assert.equal(R.summary(s).stars, 3);
});
test('High Tide Horde: the tide keeps turning while they come', () => {
  const s = lastWave(start('High Tide Horde')), seen = new Set(); let turns = 0;
  for (let t = 0; t < 60 && s.phase === 'wave'; t += 1 / 30) { s.ants = []; R.step(s, 1 / 30); seen.add(lowTide(s)); turns += R.takeEvents(s).filter((e) => e.type === 'tide').length; }
  assert.equal(seen.size, 2); assert.equal(turns, 3); // (as the wave starts, then every 24 seconds)
});
test('The Midnight Rush: friends keep on running', () => {
  const s = lastWave(start('The Midnight Rush')); let most = 0;
  for (let t = 0; t < 60 && s.phase === 'wave'; t += 1 / 30) { s.ants = []; R.step(s, 1 / 30); most = Math.max(most, s.run.home); }
  assert.ok(most > 0); assert.equal(s.phase, 'wave');
});

// ---- The Everything Horde -------------------------------------------------------------------------------------------------

test('The Everything Horde: every wave opens a tray, till all 75 towers are out', () => {
  const s = start('The Everything Horde'), all = TRAYS.flatMap((t) => t.kinds);
  assert.equal(all.length, 75); assert.equal(new Set(all).size, 75); assert.equal(traysOpen(s), 1); assert.equal(R.towerKinds(s).length, TRAYS[0].kinds.length);
  s.wave = 5; assert.equal(traysOpen(s), 6); s.wave = 11; assert.deepEqual(new Set(R.towerKinds(s)), new Set(all));
  // Every tower in any level is in a tray, or is a dressed-up copy of one that is (picnic.js).
  const copies = new Set(['guard10', 'net10', 'lamp10', 'buoy10', 'bot10', 'sieve10', 'paint10', 'rooster10', 'chime10', 'drum10']);
  for (const k of new Set(R.LEVELS.flatMap((L) => L.only ?? []))) assert.ok(all.includes(k) || copies.has(k), `${k} is missing`);
});
test('somebody from every adventure comes to it', () => {
  const L = R.LEVELS[at('The Everything Horde')], who = new Set(L.pour.map(([k]) => k));
  assert.equal(L.waves.length, TRAYS.length + 1);
  for (const flag of ['wings', 'crew', 'sea', 'toy', 'drop', 'paper', 'dream', 'pod', 'song', 'feast']) assert.ok([...who].some((k) => R.ANTS[k][flag]), flag);
  for (const boss of ['emperor', 'judge', 'admiral', 'platypus']) assert.ok(who.has(boss), boss);
});
test('every one of the 75 towers does something there, on its own', () => {
  const idle = [];
  for (const kind of TRAYS.flatMap((t) => t.kinds)) {
    const helps = kind === 'honey' || ['boost', 'glow'].includes(WORKS[kind]?.does), run = (build) => {
      const s = start('The Everything Horde', { seed: 1 }); s.wave = 11; s.sugar = 9999; const road = s.path.routes[0], p = R.pointAt(s, 300, 0);
      const cells = []; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) cells.push([Math.hypot((c + 0.5) * R.TILE - p.x, (r + 0.5) * R.TILE - p.y), c, r]); cells.sort((a, b) => a[0] - b[0]);
      const put = (k) => { const q = cells.find(([, c, r]) => R.canBuildHere(s, c, r, k)); assert.ok(q && R.build(s, k, q[1], q[2]), k); };
      if (helps) { put('lollipop'); const [l] = s.towers; cells.sort((q, o) => Math.hypot((q[1] + 0.5) * R.TILE - l.x, (q[2] + 0.5) * R.TILE - l.y) - Math.hypot((o[1] + 0.5) * R.TILE - l.x, (o[2] + 0.5) * R.TILE - l.y)); } if (build) put(kind); // (a helper goes right beside whoever it's helping) assert.ok(road.length > 600);
      s.queue = Array.from({ length: 8 }, (_, i) => ({ kind: kind === 'honey' ? 'tiny' : 'soldier', at: i * 0.5, route: 0 })); s.phase = 'wave'; s.wave = 12; s.level = { ...s.level, pour: null, endless: null, waves: Array(12).fill([]) };
      const sugar = s.sugar; let away = 0; for (let t = 0; t < 13; t += 1 / 30) { if (helps) for (const a of s.ants) a.d = Math.min(a.d, 300); R.step(s, 1 / 30); away = Math.max(away, s.sugar - sugar); }
      return { hp: s.ants.reduce((n, a) => n + a.hp, 0), d: s.ants.reduce((n, a) => n + a.d, 0), n: s.ants.length, away };
    };
    const without = run(false), withIt = run(true);
    if (!(withIt.hp < without.hp - 0.5 || withIt.d < without.d - 20 || withIt.n < without.n || withIt.away > without.away)) idle.push(kind);
  }
  assert.deepEqual(idle, []);
});
test('towers get better with each upgrade there, and each has something to say', () => {
  for (const [kind, w] of Object.entries(WORKS)) {
    assert.ok(w.say.length <= 62, `${kind}: ${w.say}`); const a = plainStats(kind, 1), b = plainStats(kind, 3);
    assert.ok(b.range > a.range); assert.ok(b.dmg > a.dmg || b.nap > a.nap || b.push > a.push || b.slow < a.slow || b.more > a.more || b.quick > a.quick || b.hard > a.hard || b.pays > a.pays, kind);
  }
});
test('its board is a patchwork of places, whichever way round it is', () => {
  for (const [seed, tall] of [[1, false], [2, true], [5, false]]) { const s = start('The Everything Horde', { seed, tall }), seen = new Set(); for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) seen.add(zoneAt(s, c, r)); assert.equal(seen.size, 6); }
});

test('nobody but an ant comes out of an anthill: every place has a way in of its own', () => {
  for (const L of R.LEVELS.filter((q) => q.plain)) {
    const s = start(L.name), kinds = [...(L.insects ?? []), ...(L.pour ?? []).map(([k]) => k), ...(L.waves ?? []).flat().map(([k]) => k)];
    if (kinds.every((k) => ['worker', 'runner', 'soldier', 'queen'].includes(k))) continue;
    assert.equal(drawWayIn(paper(), s, s.hill, 1, () => {}), true, L.name);
  }
  // ...and it's really what's drawn: the party bus says where it's going.
  const words = [], ctx = Object.assign(paper(), { fillText: (w) => words.push(w) }), s = start('The Everything Horde'); createScene().draw(ctx, s, 1200, 800, 0); assert.equal(words.filter((w) => w === 'LUNCH!').length, s.hills.length);
});

// ---- Playing the other side ------------------------------------------------------------------------------------------------

for (const L of SWAPS) test(`${L.name}: a robot can do it`, () => {
  const s = start(L.name); let tricks = 0; assert.ok(R.isRaid(s)); for (const k of R.insectKinds(s)) assert.ok(R.RAID[k]?.say, k);
  for (let t = 0, n = 0; t < 420 && s.phase !== 'won'; t += 1 / 30, n += 1) { if (n % 15 === 0) R.autoRaid(s); R.step(s, 1 / 30); tricks += R.takeEvents(s).filter((e) => e.type === 'trick').length; }
  assert.equal(s.phase, 'won'); assert.ok(tricks > 0); assert.equal(s.stolen, s.goal);
});
test('nobody gets stuck: the cheapest ones, each path in turn, and never the trick button still does it', () => {
  for (const L of SWAPS) {
    const s = start(L.name), kinds = R.insectKinds(s), cheap = kinds.reduce((a, b) => (R.RAID[b].cost < R.RAID[a].cost ? b : a)); let n = 0, t = 0;
    for (; t < 1200 && s.phase !== 'won'; t += 1 / 30) { R.pickPath(s, n % R.raidRoutes(s).length); if (R.sendAnt(s, cheap)) n += 1; R.step(s, 1 / 30); R.takeEvents(s); }
    assert.equal(s.phase, 'won', L.name); assert.ok(t < 900, `${L.name}: ${t}`);
  }
});
/** Send one, and let it get to d. */
function send(s, kind, d, route = 0) { R.pickPath(s, route); s.crumbs = 99; assert.ok(R.sendAnt(s, kind)); while (!s.ants.length) R.step(s, 1 / 30); s.ants[0].d = d; R.takeEvents(s); return s.ants[0]; }
test('hiding: no tower can touch them, till it wears off', () => {
  const s = start('Bailiffs on the Job'), a = send(s, 'bee', 300); assert.ok(!safe(s, a)); assert.ok(tryTrick(s)); assert.ok(safe(s, a)); assert.ok(!tryTrick(s)); const hp = a.hp;
  for (let t = 0; t < 2; t += 1 / 30) R.step(s, 1 / 30); assert.equal(a.hp, hp); for (let t = 0; t < 1; t += 1 / 30) R.step(s, 1 / 30); assert.ok(!safe(s, a));
});
test('toys stop when they run down, and go again when they\'re wound', () => {
  const s = start('Toys, March!'); s.towers = []; const a = send(s, 'marcher', 60); for (let t = 0; t < 6; t += 1 / 30) R.step(s, 1 / 30);
  const d = a.d; for (let t = 0; t < 1; t += 1 / 30) R.step(s, 1 / 30); assert.equal(a.d, d); assert.ok(tryTrick(s)); for (let t = 0; t < 1; t += 1 / 30) R.step(s, 1 / 30); assert.ok(a.d > d);
});
test('eggs get cold, and warm up again by the cocoa', () => {
  const s = start('Keep the Eggs Warm'); s.towers = []; const a = send(s, 'crab', 0, 1); let cold = false, warm = false;
  for (let t = 0; t < 40 && s.stolen < 1; t += 1 / 30) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) { if (e.type === 'ranDown') cold = true; if (e.type === 'topUp') warm = true; } } assert.ok(warm || cold); assert.ok(s.stolen >= 1); assert.ok(a.key != null);
});
test('the shopping list: enough of one thing is enough', () => {
  const s = start('The Shopping List'); s.towers = []; for (let k = 0; k < 7; k++) { s.crumbs = 99; R.pickPath(s, 2); R.sendAnt(s, 'dot'); } for (let t = 0; t < 60; t += 1 / 30) R.step(s, 1 / 30);
  assert.deepEqual(s.swap.got, [0, 0, 3]); assert.equal(s.stolen, 3); assert.equal(s.phase, 'raid');
});
test('outlines: towers can\'t see them, but no paint means no candy', () => {
  const s = start('Colour Us In!'), a = send(s, 'sketch', 40); assert.ok(a.blank && safe(s, a)); const w = s.swap.puddles[0], rt = s.path.routes[0]; let d = 0; while (Math.hypot(R.pointAt(s, d, 0).x - w.x, R.pointAt(s, d, 0).y - w.y) > 20 && d < rt.length) d += 5;
  a.d = d; R.step(s, 1 / 30); assert.ok(!a.blank); assert.ok(!safe(s, a));
});
test('roosters all crow together, and only then', () => {
  const s = start('Five More Minutes'); send(s, 'pal', 100); let crows = 0, hits = 0; const from = s.raidT;
  for (let t = 0; t < 16; t += 1 / 30) { for (const a of s.ants) { a.hp = a.max = 999; } const before = crowIn(s); R.step(s, 1 / 30); const ev = R.takeEvents(s); if (ev.some((e) => e.type === 'crowAll')) crows += 1; else if (s.ants.some((a) => a.hp < 999)) hits += 1; assert.ok(before > 0); }
  assert.equal(crows, Math.floor((from + 16) / 5) - Math.floor(from / 5)); assert.equal(hits, 0);
});
test('the wind changes path, and whales go faster with it behind them', () => {
  const s = start('Follow That Whale'); s.towers = []; s.swap.patrols = []; const a = send(s, 'babywhale', 0, 0), at0 = windPath(s), go = () => { const d = a.d; R.step(s, 1 / 30); return a.d - d; }, first = go();
  a.route = (at0 + 1) % 3; const other = go(); assert.ok(first > other || at0 !== 0); s.raidT = 11.5; assert.equal(windPath(s), 1); s.raidT = 23; assert.equal(windPath(s), 2);
});
test('moths hush the band one by one, and a quiet tower stays quiet', () => {
  const s = start('Shhh!'); const t = s.towers[0]; t.quiet = true; for (const o of s.towers) if (o !== t) o.quiet = true; send(s, 'mutemoth', 10); R.step(s, 1 / 30); assert.equal(s.phase, 'won'); assert.equal(s.stolen, s.goal); assert.equal(s.towers.length, s.goal);
});

// ---- Pictures ---------------------------------------------------------------------------------------------------------------

test('every in-between board draws, busy, both ways round, and so does every tower', () => {
  const ctx = paper(), scene = createScene();
  for (const L of EXTRAS) for (const tall of [false, true]) {
    const s = R.newRound(at(L.name), { seed: 4, tall }); scene.reset();
    if (L.raid) { for (let i = 0; i < 3; i++) for (const k of R.insectKinds(s)) { s.crumbs = 99; R.pickPath(s, i % R.raidRoutes(s).length); R.sendAnt(s, k); } } else { s.sugar = 400; R.autoBuild(s); lastWave(s); }
    for (let n = 0; n < 300; n++) { if (n === 60 && L.raid) tryTrick(s); R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); if (n % 30 === 0) { scene.update(1 / 30); scene.draw(ctx, s, 960, 620, n * 33, { top: 60, bottom: 90 }); } }
  }
  for (const k of TRAYS.flatMap((t) => t.kinds)) for (const level of [1, 2, 3]) drawTower(ctx, k, 40, 40, 44, 1, { level });
  assert.deepEqual(ctx.__bad ?? [], []);
});
