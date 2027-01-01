// Sugar Ants: The Deep Down's 36 sneaking levels (denmaps.js), made from numbers. A robot has been all the way round every one of
// them. That takes minutes, so here it only goes round one of each kind (two files: antdens2.test.js has the rest), and PROVEN
// is a fingerprint of all 36: change how they're made, and you have to send the robot round them all again (see below).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as N from '../js/antlab/nest.js';
import * as R from '../js/antlab/round.js';
import { DENS, DENS_OF } from '../js/antlab/denmaps.js';
import { wholeWay } from './nestrobot.js';

const FIRST = 48;
// To prove them again: call wholeWay(FIRST + n, assert) for n = 0 to 35 (about 5 seconds each), and if one can't be done, try
// another number for it in denseeds.js. Then put the new fingerprint here.
const PROVEN = '2d2f5286db4abcc7';

test('36 sneaking levels in The Deep Down, six in each of six lands', () => {
  assert.ok(DENS.every((m, n) => N.MAPS[FIRST + n] === m)); assert.ok(DENS.every((_, n) => R.isEmpire(R.NESTS[FIRST + n]))); assert.equal(DENS.length, 36); assert.ok(DENS.every(Boolean));
  assert.equal(new Set(N.MAPS.map((m) => m.name)).size, N.MAPS.length); DENS_OF.forEach((P, k) => assert.ok(DENS.slice(k * 6, k * 6 + 6).every((m) => m.look === P.look)));
  DENS.forEach((m, n) => {
    assert.equal(m.candies.length, 10, m.name); assert.ok(m.baby && m.secrets.length && m.signs.length && m.keys.length === m.doors.length && m.doors.length, m.name);
    assert.equal(Boolean(m.dark), n % 6 === 2, m.name); assert.equal(Boolean(m.gates), n % 6 === 3, m.name); assert.equal(Boolean(m.queen), n % 6 === 5, m.name);
    for (const f of m.folk) assert.ok(m.rooms.some(([x, y, w, h]) => f[1] > x && f[1] < x + w && f[2] === y + h), m.name); // (everybody has a floor to stand on)
  });
});
test('they\'re the very ones the robot has been round', () => {
  const plain = DENS.map(({ name, start, signs, rooms, ...m }) => ({ ...m, rooms: rooms.map((r) => r.slice(0, 4)) })); // (words can change)
  assert.equal(createHash('sha256').update(JSON.stringify(plain)).digest('hex').slice(0, 16), PROVEN, 'the maps have changed: send the robot round all 36 (see the top of this file)');
});
for (const n of [6, 14, 21]) test(`${DENS[n].name}: everything can be reached, and there's no getting stuck`, () => { wholeWay(FIRST + n, assert); });
