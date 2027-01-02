// Sugar Ants: The Emperor's 500 and The Deep Down (empire.js), and the King Ant's family (royals.js). Every level is checked over; a robot
// plays one of each kind of level (it played them all when their toughness was worked out: empiredata.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as Y from '../js/antlab/royals.js';
import { EMPIRE_COUNT, FIRST_NUMBER, LANDS, OLD_LANDS, SLOTS, SPOTS, firstOf, sizeOf } from '../js/antlab/empire.js';
import { PAR, PATHS, TOUGH } from '../js/antlab/empiredata.js';
import { drawPaths } from '../js/antlab/empirepaths.js';

const ALL = EMPIRE_COUNT, E = R.LEVELS.slice(-ALL), at = (n) => R.LEVELS.length - ALL + n, page = (n) => R.pageOf(at(n));
const cellsOf = (line) => { const out = [line[0].join()]; for (let i = 1; i < line.length; i++) { let [c, r] = line[i - 1]; const [x, y] = line[i]; while (c !== x || r !== y) { c += Math.sign(x - c); r += Math.sign(y - r); out.push(`${c},${r}`); } } return out; };
/** A quiet level of theirs, with just these ants in it, all this far along. */
function only(kinds, d = 300) {
  const s = R.newRound(at(0), { seed: 1 }); R.sendWave(s); s.queue = kinds.map((kind) => ({ kind, at: 0, route: 0 }));
  R.step(s, 1 / 1000); R.takeEvents(s); for (const a of s.ants) a.d = d; return s;
}
const tick = (s, secs) => { const ev = []; for (let t = 0; t < secs; t += 1 / 30) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); } return ev; };

test('twenty lands of 25 and eight more, numbered 277 to 1000, played after everything else', () => {
  assert.equal(E.length, 688); assert.ok(E.every((L) => L.empire)); assert.equal(firstOf(OLD_LANDS), 500); assert.equal(SPOTS.length, 724); assert.equal(R.labelOf(R.SHOW_AT - 1), '1000');
  SPOTS.forEach((q, k) => { const p = R.EMPIRE_AT + k; assert.equal(R.labelOf(p), `${FIRST_NUMBER + k}`); assert.ok(R.isEmpire(p)); assert.equal(R.landOf(p), q.land); assert.equal(R.cardOf(p).land, q.land); assert.equal(R.cardOf(p).name, R.PAGE_NAMES[p]); if (q.den == null) assert.equal(page(q.n), p); else assert.equal(R.nestOf(p), 48 + q.n); });
  for (let n = 0; n < 500; n++) assert.equal(page(n), R.EMPIRE_AT + n); // (nobody's stars move)
  assert.deepEqual(R.ORDER.slice(-724 - 29 - 28, -29 - 28), SPOTS.map((_, k) => R.EMPIRE_AT + k)); assert.equal(R.nextPage(page(ALL - 1)), R.SHOW_AT); assert.equal(R.isEmpire(294), false);
  assert.equal(new Set(R.PAGE_NAMES).size, R.PAGES);
});
test('the first level of every land is open, and each opens the next', () => {
  SPOTS.forEach((q, k) => { const p = R.EMPIRE_AT + k; assert.equal(Boolean(R.alwaysOpen(p)), q.i === 0, R.PAGE_NAMES[p]); if (k) assert.equal(R.opensAfter(p), p - 1); });
});
test('every land has all 25 kinds of level (or 23, and six sneaking ones), with bees or wasps in lots, and grand ones where they should be', () => {
  LANDS.forEach((P, land) => {
    const L = E.slice(firstOf(land), firstOf(land) + sizeOf(land)), has = (i, k) => L[i].waves.flat().some((g) => g[0] === k);
    assert.equal(new Set(L.map((q) => q.slot)).size, P.den == null ? Object.keys(SLOTS).length : 23, P.name); assert.equal(SPOTS.filter((q) => q.land === land && q.den != null).length, P.den == null ? 0 : 6);
    assert.ok(has(9, 'kingdad'), P.name); assert.ok(has(P.den == null ? 19 : 18, 'bigemp'), P.name); assert.ok(L.at(-1).waves.flat().some(([k]) => R.ANTS[k].boss), P.name);
  });
  const count = (k) => E.filter((L) => L.waves.flat().some((g) => g[0] === k)).length; assert.ok(count('wasp') > 100, `${count('wasp')}`); assert.ok(count('bee') > 60, `${count('bee')}`);
});
test('every path stays on the board, never crosses itself, and matches what empirepaths.js draws', () => {
  E.forEach((L, n) => {
    const [cols, rows] = L.size ?? [16, 10];
    for (const line of [...(L.paths ?? [L.path]), ...(L.surprise ? [L.surprise.path] : [])]) { const cells = cellsOf(line); assert.equal(new Set(cells).size, cells.length, L.name); assert.ok(cells.length >= 14, L.name); for (const q of cells) { const [c, r] = q.split(',').map(Number); assert.ok(c >= 0 && r >= 0 && c < cols && r < rows, `${L.name} ${q}`); } }
  });
  for (let n = 0; n < ALL; n += 23) assert.equal(drawPaths(n), PATHS[n], `level ${n}`);
  assert.equal(PATHS.length, ALL); assert.equal(TOUGH.length, ALL); assert.equal(PAR.length, LANDS.length);
});
test('every level says something short, and you can reach whoever flies and see in the dark', () => {
  for (const L of E) {
    assert.ok(L.blurb && L.outro && L.blurb.length < 75, L.name); assert.ok(!L.start || L.start.length < 130, L.name); assert.ok(L.tough > 0 && L.tough < (L.raid ? 30 : 8), L.name);
    if (L.raid) { assert.ok(L.towers.length >= 4, L.name); for (const [k, c, r] of L.towers) { assert.ok(R.TOWERS[k]); assert.ok(!L.paths.some((p) => cellsOf(p).includes(`${c},${r}`)), `${L.name}: on the path`); } continue; }
    const kinds = L.waves.flat().map((g) => g[0]); for (const k of kinds) assert.ok(R.ANTS[k], k); for (const k of L.only) assert.ok(R.TOWERS[k], k); assert.ok(L.only.length >= 5 && L.only.length <= 7 && new Set(L.only).size === L.only.length, L.name);
    if (kinds.some((k) => R.ANTS[k].wings)) assert.ok(L.only.includes('cannon') || L.only.includes('net'), L.name); if (L.night) assert.ok(L.only.includes('lantern'), L.name);
  }
});

// ---- Who's who ------------------------------------------------------------------------------------------------------------

test('a wasp hovers, then zips', () => {
  const s = only(['wasp'], 100), a = s.ants[0], steps = [];
  for (let t = 0; t < 5; t += 1 / 30) { const d = a.d; R.step(s, 1 / 30); steps.push(a.d - d); }
  assert.ok(Math.max(...steps) > Math.min(...steps.filter((q) => q > 0)) * 4);
});
test('the Wasp Queen buzzes, and everybody with wings zips', () => {
  const s = only(['waspqueen', 'bee', 'wasp', 'worker'], 100), ev = tick(s, 4.3); assert.ok(ev.some((e) => e.type === 'waspBuzz'));
  assert.deepEqual(s.ants.map((a) => a.buzz > 0), [false, true, true, false]);
});
test('the King Ant\'s Dad can\'t be popped and takes no candy, but his jokes stop everybody near him', () => {
  const s = only(['kingdad', 'worker', 'soldier'], 300), [dad, near] = s.ants; R.hurtAnt(s, dad, 9999); assert.ok(s.ants.includes(dad)); assert.ok(dad.hp > 0);
  const ev = tick(s, 4.2), joke = ev.find((e) => e.type === 'dadJoke'); assert.ok(joke && Y.JOKES.includes(joke.joke) && joke.n === 2);
  const d = near.d, dd = dad.d; tick(s, 1); assert.equal(near.d, d); assert.equal(dad.d, dd); tick(s, 3); assert.ok(near.d > d);
  const q = only(['kingdad'], 200); tick(q, 90); assert.equal(q.stolen, 0);
});
test('the Emperor stops to blow his trumpet, everybody hurries, and his guards tumble out when he pops', () => {
  const s = only(['bigemp', 'worker'], 300), [emp] = s.ants; const ev = tick(s, 4.7); assert.ok(ev.some((e) => e.type === 'trumpet')); const d = emp.d; tick(s, 0.5); assert.equal(emp.d, d);
  tick(s, 1); assert.ok(s.charge > 0); assert.equal(Y.royalPace(s, { kind: 'worker' }), 1.35);
  R.hurtAnt(s, emp, 99999); assert.ok(!s.ants.includes(emp)); assert.equal(s.ants.filter((a) => a.kind === 'soldier').length, 4);
});

// ---- The robot --------------------------------------------------------------------------------------------------------------

// One of each kind of level, each from a different land.
const pick = Object.keys(SLOTS).map((slot, k) => { const land = (k * 7) % 20; return firstOf(land) + E.slice(firstOf(land), firstOf(land) + sizeOf(land)).findIndex((L) => L.slot === slot); });
for (const n of [...new Set([...pick, 24, 499, 510, 545, 580, 610, 650, ALL - 1])]) test(`${E[n].name} (${E[n].slot}): a robot can win it`, () => {
  const L = E[n], s = R.newRound(at(n), { seed: 1 });
  for (let k = 0; k < 30 * 900 && s.phase !== 'won' && s.phase !== 'lost' && !(s.endT >= L.endless?.[0]); k++) {
    if (L.raid) { if (k % 6 === 0) R.autoRaid(s); } else if (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); } else if (s.endT != null && k % 60 === 0) R.autoBuild(s);
    R.step(s, 1 / 30); R.takeEvents(s);
  }
  if (L.endless) assert.ok(s.endT >= L.endless[0]); else assert.equal(s.phase, 'won');
  if (!L.raid && !L.endless) assert.ok(s.stolen <= 5, `${s.stolen} gone`);
});
