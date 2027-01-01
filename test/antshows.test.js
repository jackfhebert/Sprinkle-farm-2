// Sugar Ants: the places after level 1,000 (showmaps.js), the secret ones, and the watch. A robot has been all the way round all 24
// levels; here it goes round one in each place, and PROVEN is a fingerprint of them all (antdens.test.js says what to do if it changes:
// it's SHOW_SEEDS in denseeds.js for these, and wholeWay(84 + n, assert)).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { openPage } from './fake-page.js';
import { GIANT, SHOWS } from '../js/antlab/denmaps.js';
import { SHOWS_OF } from '../js/antlab/showmaps.js';
import { PLACES, SECRETS, inPlace } from '../js/antlab/world.js';
import { wholeWay } from './nestrobot.js';

const page = openPage('ants-lab.html'); page.$('field').getContext('2d').getTransform = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); // (the dark levels ask for it)
await import('../js/antlab/main.js');
const { ants } = page.window, { R, nest } = ants, $ = page.$, N = await import('../js/antlab/nest.js');
const [SECRET, BURROW] = SECRETS, BABIES = PLACES[SECRET].babies, FIRST = N.MAPS.length - 25, PROVEN = '7617874eefececfb';

test('four places with six sneaking levels in each, every one with something to ride or bounce on', () => {
  assert.equal(SHOWS.length, 24); assert.ok(SHOWS.every((m, n) => m && N.MAPS[FIRST + n] === m)); assert.equal(new Set(SHOWS.map((m) => m.movers ?? m.beetles)).size, 24, 'nobody shares');
  SHOWS.forEach((m, n) => {
    const P = SHOWS_OF[Math.floor(n / 6)]; assert.equal(m.look, P.look); assert.ok(inPlace(17 + Math.floor(n / 6)).includes(FIRST + n)); assert.equal(m.candies.length, 10); assert.ok(m.baby && m.start.length < 75, m.name);
    assert.equal(m.look === 'nursery' ? m.beetles.length : m.look === 'circus' ? m.movers.length * 2 : m.movers.length, 4, `${m.name}: an act on two floors`); if (m.look === 'circus') assert.ok(m.vents.length >= 2);
  });
  for (let p = R.SHOW_AT; p < R.PAGES - 1; p++) { const k = (p - R.SHOW_AT) % 6; assert.equal(R.nestOf(p), FIRST + p - R.SHOW_AT); assert.equal(R.alwaysOpen(p), k === 0 && p < R.SHOW_AT + 18); assert.equal(R.labelOf(p), p < R.SHOW_AT + 18 ? `${1001 + p - R.SHOW_AT}` : `S${k + 1}`); }
});
test('The Giant Burrow: seven floors, everybody\'s rides, and it\'s the very last one', () => {
  assert.equal(N.MAPS.at(-1), GIANT); assert.equal(GIANT.ropes.length, 6); assert.ok(GIANT.cols * GIANT.rows > 7000); assert.ok(Math.max(...SHOWS.map((m) => m.cols * m.rows)) < 3000); assert.ok(GIANT.queen && GIANT.queen.y === 75);
  for (const look of ['neck', 'ptero', 'trapeze', 'satellite']) assert.ok(GIANT.movers.some((q) => q.look === look), look); assert.ok(GIANT.beetles.length);
  const p = R.PAGES - 1; assert.equal(R.labelOf(p), 'S7'); assert.equal(R.nestOf(p), 108); assert.equal(R.nextPage(p - 1), -1); assert.equal(R.nextPage(p), -1); assert.ok(R.isSecret(p) && !R.alwaysOpen(p));
});
test('they\'re the very ones the robot has been round', () => {
  const plain = [...SHOWS, GIANT].map(({ name, start, signs, rooms, ...m }) => ({ ...m, rooms: rooms.map((r) => r.slice(0, 4)) }));
  assert.equal(createHash('sha256').update(JSON.stringify(plain)).digest('hex').slice(0, 16), PROVEN, 'the maps have changed: send the robot round all 24');
});
for (const n of [0, 18]) test(`${SHOWS[n].name}: everything can be reached, and there's no getting stuck`, () => { wholeWay(FIRST + n, assert); });

test('every one starts and draws, costume and rides and all', () => {
  [...SHOWS, GIANT].forEach((m, n) => { ants.start(R.SHOW_AT + n); page.frame(); const s = nest.state, q = m.movers?.[0], [x, y] = q ? [q.from?.[0] ?? q.swing?.[0] ?? q.ring[0], 9] : m.beetles[0]; for (const [a, b] of [[x, y], ...(m.pegs ?? [])]) { s.me.x = a + 1; s.me.y = b; s.me.dressed = Boolean(m.pegs); for (let k = 0; k < 4; k++) page.frame(); } if (m === GIANT) for (let f = 0; f < 7; f++) { s.me.x = m.rooms.find((r) => r[1] + r[3] === 9 + f * 11)[0] + 2; s.me.y = 9 + f * 11; for (let k = 0; k < 30; k++) page.frame(); } });
  assert.deepEqual($('field').getContext('2d').__bad, []);
});
test('the secret place says nothing but ???, till he\'s found enough baby ants', () => {
  const list = () => { $('levelsBtn').onclick(); return $('levels').children.map((b) => b.innerHTML).join('|'); }, first = R.NESTS[PLACES[SECRET].from], world = () => { $('levelsBtn').onclick(); $('levels').children[0].onclick(); return nest.map.doors[SECRET]; };
  assert.match(list(), /\?\?\? .*Find 10 more baby ants/); assert.doesNotMatch(list(), /Secret Playroom/); assert.match(list(), /<b>1001\. The Fossil Shop/); assert.match(list(), /The Big Top<small>/);
  let d = world(); assert.equal(d.open, false); assert.equal(d.babies, BABIES); nest.map.at = SECRET; nest.key({ key: ' ', code: 'Space' }, true); assert.equal(nest.map.place, 'world'); assert.match($('status').textContent, /secret! Find 10 more baby ants/);
  // Finding the last one says something's up.
  const saved = () => JSON.parse(page.store['sprinkle-ants-lab']).nestExtra.babies; assert.equal(R.nextPage(first - 1), -1);
  for (let n = 0; n < BABIES; n++) { ants.start(R.NESTS[n]); page.frame(); const s = nest.state; Object.assign(s.me, { x: s.baby?.x ?? 0, y: s.baby?.y ?? 0 }); if (!s.baby) continue; for (let k = 0; k < 3; k++) page.frame(); if (n === 0) assert.match($('status').textContent, /9 more, and a secret/); }
  for (let n = FIRST; saved().length < BABIES; n++) { ants.start(R.NESTS[n]); page.frame(); const s = nest.state; Object.assign(s.me, { x: s.baby.x, y: s.baby.y }); for (let k = 0; k < 3; k++) page.frame(); }
  assert.match($('status').textContent, /Something's waking up/); d = world(); assert.equal(d.open, true); assert.equal(d.fresh, true); assert.match(list(), /<b>S1\. The Secret Playroom/); world();
  nest.map.at = SECRET; nest.key({ key: ' ', code: 'Space' }, true); for (let k = 0; k < 200 && nest.map?.goal != null; k++) page.frame(50); assert.equal(nest.map.place, SECRET); assert.equal(nest.map.doors[0].open, true); assert.equal(nest.map.doors[1].open, false);
  // And under everything, The Giant Burrow: 25 wake it, and it's straight in through a hole.
  assert.equal(world().open, true); let b = nest.map.doors[BURROW]; assert.equal(b.open, false); assert.equal(b.babies, 15); assert.match(list(), /Find 15 more baby ants/);
  for (let n = 0; saved().length < 25; n++) { ants.start(R.NESTS[n]); page.frame(); const s = nest.state; if (!s.baby) continue; Object.assign(s.me, { x: s.baby.x, y: s.baby.y }); for (let k = 0; k < 3; k++) page.frame(); }
  assert.match($('status').textContent, /25 baby ants! Something/); world(); b = nest.map.doors[BURROW]; assert.equal(b.open, true); nest.map.at = SECRET; nest.key({ key: 'ArrowDown', code: 'ArrowDown' }, true); assert.equal(nest.map.to, BURROW); for (let k = 0; k < 100; k++) page.frame(50); assert.equal(nest.map.at, BURROW);
  nest.key({ key: ' ', code: 'Space' }, true); page.frame(50); page.frame(50); assert.equal(nest.map, null); assert.equal(nest.state.map, GIANT);
  ants.nestWon({ stars: 3, caught: 0, cubes: 1, allCubes: 2, secs: 60 }); assert.match($('endTitle').textContent, /bottom of the WORLD/); assert.equal($('nextBtn').hidden, true); $('mapBtn').onclick(); assert.equal(nest.map.place, 'world'); assert.equal(nest.map.at, BURROW);
});
test('the watch: Paddle Ants any time, and the level waits', () => {
  ants.start(R.SHOW_AT + 6); page.frame(); const s = nest.state, g = (key) => nest.key({ key, code: key }, true); assert.equal($('watchBtn').hidden, false);
  const t = s.t, x = s.me.x; $('watchBtn').onclick(); assert.ok(nest.watching); assert.match($('watchBtn').textContent, /Back/); for (let k = 0; k < 90; k++) page.frame(40); assert.equal(s.t, t); assert.equal(s.me.x, x); assert.ok(nest.game.t > 1);
  const was = nest.game.bat.x; g('ArrowLeft'); for (let k = 0; k < 5; k++) page.frame(40); nest.key({ key: 'ArrowLeft', code: 'ArrowLeft' }, false); assert.ok(nest.game.bat.x < was); nest.point(1200, 800, 600); for (let k = 0; k < 20; k++) page.frame(40); assert.ok(Math.abs(nest.game.bat.x - 120) < 60);
  nest.game.you = 2; nest.game.wait = 0; nest.game.phase = 'play'; nest.game.his[0].x = 30; nest.game.balls = [{ x: 200, y: 15, vx: 0, vy: -150, speed: 150, last: 'you' }]; for (let k = 0; k < 8; k++) page.frame(40); assert.equal(JSON.parse(page.store['sprinkle-ants-lab']).nestExtra.paddle, 1);
  g('Escape'); assert.equal(nest.watching, false); page.frame(40); assert.ok(s.t > t); g('g'); assert.ok(nest.watching); assert.equal(nest.game.round, 1); nest.goBack(); assert.equal(nest.watching, false); assert.equal(nest.state, s);
  ants.start(0); assert.equal($('watchBtn').hidden, true); assert.deepEqual($('field').getContext('2d').__bad, []);
});
