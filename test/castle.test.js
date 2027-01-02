// The Dragon Castles: the rules, the 28 levels, and where they go on the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as C from '../js/antlab/castle.js';
import * as R from '../js/antlab/round.js';
import { CASTLES, CASTLE_MAPS, LEVELS, makeCastle } from '../js/antlab/castlemaps.js';
import { CASTLE_SEEDS } from '../js/antlab/castleseeds.js';
import { AFTER, BEFORE } from '../js/antlab/castlestory.js';

const H = 1 / 120, go = (s, keys, secs) => { for (let t = 0; t < secs; t += H) C.step(s, keys, H); return s; };
/** A little level of our own: # and so on, from a picture. */
function toy(rows, more = {}) { const cols = rows[0].length; return { cols, rows: rows.length, tiles: [...rows.join('')], start: [2.5, rows.length - 1], flags: [[2.5, rows.length - 1]], foes: [], cannons: [], movers: [], pads: [], zones: [], crumpets: [[90, 0], [90, 0], [90, 0]], sweets: [], boss: null, end: [99, 0], fly: false, ...more }; }
const FLAT = ['', '', '', '', '', ''].map(() => ' '.repeat(40)).concat('#'.repeat(40));

test('he runs faster and faster, and jumps four blocks high, less if he lets go', () => {
  const s = C.newCastle(toy(FLAT)); go(s, { right: true }, 0.35); const slow = s.me.vx; go(s, { right: true }, 1.5); assert.ok(slow <= C.WALK + 0.9 && s.me.vx > 7.5);
  const top = (secs) => { const q = C.newCastle(toy(FLAT)); go(q, {}, 0.1); let y = 9; for (let t = 0; t < 1.2; t += H) { C.step(q, { up: t < secs }, H); y = Math.min(y, q.me.y); } return 6 - y; };
  assert.ok(top(1) > 3.9 && top(1) < 4.3, `${top(1)}`); assert.ok(top(0.05) < 2);
});
test('a late jump off the edge still counts, and an early one before he lands', () => {
  const rows = FLAT.slice(0, 6).concat(['#'.repeat(8) + ' '.repeat(32)]), s = C.newCastle(toy(rows)); s.me.x = 7; while (s.me.ground || s.me.x < 8) C.step(s, { right: true }, H); go(s, { right: true }, 0.05); C.step(s, { right: true, up: true }, H); assert.ok(s.me.vy < -10);
  const q = C.newCastle(toy(FLAT)); q.me.y = 5.5; q.me.ground = false; q.me.since = 9; go(q, {}, 0.06); go(q, { up: true }, 0.12); assert.ok(C.takeEvents(q).some((e) => e.type === 'jump'));
});
test('blocks: a hat, candy, and bricks that break. A bonk takes the hat, and after that he floats back to the flag with everything he\'s found', () => {
  const rows = [...FLAT]; rows[2] = '  P   ?   B'.padEnd(40); const s = C.newCastle(toy(rows)); const hop = (x) => { s.me.x = x; s.me.vx = 0; go(s, {}, 0.1); go(s, { up: true }, 0.3); go(s, {}, 1); };
  hop(2.5); assert.equal(s.me.hat, true); hop(6.5); assert.equal(s.candy, 5); hop(10.5); assert.equal(C.tileAt(s, 10, 2), ' '); assert.equal(C.tileAt(s, 2, 2), 'U'); s.got[0] = true;
  s.me.safe = 0; s.foes.push({ kind: 'knight', x: s.me.x, y: 6, dir: 1, st: 'up', t: 0, vy: 0, id: 0 }); C.step(s, {}, H); assert.equal(s.me.hat, false); assert.equal(s.backs, 0); s.foes[0].x = s.me.x; s.me.safe = 0; s.me.vy = 0; s.me.y = 6; C.step(s, {}, H); assert.ok(s.me.back);
  s.foes = []; go(s, {}, C.FLOAT + 0.1); assert.ok(!s.me.back && Math.abs(s.me.x - 2.5) < 0.1); assert.equal(s.candy, 5); assert.equal(C.crumpets(s), 1); assert.equal(C.tileAt(s, 2, 2), 'P'); // (and there's another hat)
});
test('landing on a knight makes him sit down. He\'s only dizzy', () => {
  const s = C.newCastle(toy(FLAT)); s.foes.push({ kind: 'knight', x: 5, y: 6, dir: 1, st: 'up', t: 0, vy: 0, id: 0 }); Object.assign(s.me, { x: 5, y: 3, ground: false, since: 9, safe: 0 }); go(s, {}, 0.5); assert.equal(s.foes[0].st, 'dizzy'); assert.ok(C.takeEvents(s).some((e) => e.type === 'bop')); assert.equal(s.backs, 0);
});
test('the dragon tricks: one from each baby, and only with a hat on', () => {
  const s = C.newCastle(toy(FLAT), 12); s.me.hat = false; for (const k of C.TRICKS) assert.equal(C.knows(s, k), false); s.me.hat = true; assert.deepEqual(C.TRICKS.filter((k) => C.knows(s, k)), ['puff', 'bounce', 'flap']);
  go(s, {}, 0.1); go(s, { up: true }, 0.25); go(s, {}, 0.1); go(s, { up: true }, 0.05); assert.ok(s.me.flapped);
  const ice = ['', '', '', '', '', ''].map(() => ' '.repeat(40)).concat('i'.repeat(40)), slide = (which) => { const q = C.newCastle(toy(ice), which); go(q, {}, 0.1); q.me.hat = true; q.me.vx = 7; go(q, {}, 0.5); return q.me.vx; }; assert.ok(slide(20) > 4); assert.ok(slide(24) < 1);
});
test('whoever\'s guarding the tower gives up after three bops, and then the way up is open', () => {
  for (const which of [3, 11, 27]) { const s = C.newCastle(CASTLE_MAPS[which], which), b = s.boss; for (let i = 0; i < 3; i++) { Object.assign(s.me, { mode: 'run', x: b.x, y: b.y - 2.8, vx: 0, vy: 1, ground: false, on: null, safe: 0 }); for (let t = 0; t < 1.5 && b.left === 3 - i; t += H) C.step(s, {}, H); assert.equal(b.left, 2 - i); Object.assign(s.me, { x: b.x - 1, y: b.y - 9, safe: 9 }); for (let t = 0; t < 2.4; t += H) { s.me.y = b.y - 9; s.me.vy = 0; C.step(s, {}, H); } } assert.ok(s.open); }
});
test('the gate with a face: fly up, hold puff, and it opens', () => { for (const which of [0, 1, 4]) { const s = C.newCastle(CASTLE_MAPS[which], which), b = s.boss; Object.assign(s.me, { x: b.x - 8, y: 7 }); for (let t = 0; t < 25 && s.phase !== 'won'; t += H) C.step(s, { pogo: true }, H); assert.equal(s.phase, 'won'); } });
test('sweets, crumpets and stars: getting to the end is one star, and what he found last time still counts', () => { assert.deepEqual([0, 1, 2, 3].map(C.starsFor), [1, 1, 2, 3]); const s = C.newCastle(CASTLE_MAPS[2], 2, 5); assert.equal(C.crumpets(s), 2); assert.equal(C.mask(s), 5); });

test('28 levels in seven castles, the same every time, and every one has three crumpets, flags and a way out', () => {
  assert.equal(LEVELS, 28); assert.equal(CASTLES.length, 7); assert.equal(CASTLE_MAPS.filter(Boolean).length, 28);
  CASTLE_MAPS.forEach((m, n) => { assert.deepEqual(makeCastle(n, CASTLE_SEEDS[n]), m); assert.equal(m.crumpets.length, 3); assert.ok(m.flags.length >= 2, m.name); assert.equal(Boolean(m.boss && !m.boss.gate), m.n === 3, m.name); assert.ok(m.tiles.every((q) => q.length === 1)); });
  // More and more running, castle by castle. And the last run of all is on a dragon.
  const flown = (c) => CASTLE_MAPS.slice(c * 4, c * 4 + 4).filter((m) => m.fly).length; assert.deepEqual(CASTLES.map((_, c) => flown(c)), [4, 3, 1, 1, 1, 1, 0]); assert.equal(CASTLE_MAPS[27].zones.at(-1).to, 'fly');
});
// The robot's been to the end of every level, hat off, with all three crumpets and nowhere to get stuck. That takes minutes, so only
// the quickest get done again here. If a map, or how he moves, changes: run them all (test/castlerobot.js), then put the new one here.
const PROVEN = 'e21c4972efaf05d7';
test('nothing\'s changed since the robot went through them all', () => assert.equal(createHash('sha256').update(JSON.stringify(CASTLE_MAPS) + [C.runMe, C.flyMe, C.moverAt, C.pickUp].map(String).join('') + [C.WALK, C.RUN, C.JUMP, C.BOING, C.FLY]).digest('hex').slice(0, 16), PROVEN));

test('they come after everything else, nobody hears about them early, and the mother dragon\'s the one who asks', () => {
  const p = R.CASTLE_AT; assert.equal(R.PAGES, p + 28); assert.equal(R.labelOf(p), 'C1'); assert.equal(R.labelOf(p + 27), 'C28'); assert.equal(R.labelOf(p - 1), 'S11'); assert.equal(R.nextPage(p - 1), p); assert.equal(R.nextPage(p + 27), -1);
  for (let k = 0; k < 28; k++) { assert.equal(R.castleOf(p + k), k); assert.ok(R.isSecret(p + k) && !R.alwaysOpen(p + k)); assert.equal(R.opensAfter(p + k), p + k - 1); assert.equal(R.nestOf(p + k), -1); assert.equal(R.levelOf(p + k), -1); assert.equal(R.PAGE_NAMES[p + k], CASTLE_MAPS[k].name); } assert.equal(R.castleOf(p - 1), -1);
});
test('what everybody says is short enough to read', () => { assert.equal(AFTER.length, 7); for (const [who, text] of [...AFTER.flat(), ...Object.values(BEFORE).flat()]) { assert.ok(['mother', 'baby', 'boss'].includes(who)); assert.ok(text.length <= 105, `${text.length}: ${text}`); } });
