import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const POST = 7, VAULT = 9;
const start = (which) => ({ ...N.newNest(null, which).me });
const allOf = (which, doors) => {
  const m = N.MAPS[which], all = explore(start(which), doors, { which });
  for (const k of [...m.candies.map((_, i) => `candy${i}`), ...m.keys.map(([kind]) => kind), ...m.lanterns.map((_, i) => `lantern${i}`).slice(1), 'baby']) assert.ok(all.got.has(k), `${m.name}: ${k}`);
  assert.ok(all.got.has('notYet') || all.got.has('out'), 'the way out');
  assert.deepEqual(all.cubes, []); assert.deepEqual(all.stuck, []);
};

test('the post office: everything can be reached, and nowhere is a dead end', () => allOf(POST, ['pink', 'blue']));

test('the vault: the same', () => allOf(VAULT, ['amber', 'blue']));

test('each key can be reached before its own door is open', () => {
  assert.ok(explore(start(VAULT), [], { which: VAULT }).got.has('amber'));
  assert.ok(explore(start(VAULT), ['amber'], { which: VAULT }).got.has('blue'));
  const post = explore(start(POST), [], { which: POST });
  assert.ok(post.got.has('pink') && post.got.has('blue'));
});

test('the Wax-Melt Lantern melts every amber door, and they stay melted', () => {
  const s = N.newNest(null, VAULT); s.ants = []; s.keys.find((k) => k.kind === 'amber').got = true;
  for (const d of s.doors.filter((q) => q.kind === 'amber')) { Object.assign(s.me, { x: d.x - 0.4, y: d.y + d.high, ground: true, safe: 0 }); N.pickUp(s); assert.ok(d.open); }
  assert.ok(N.newNest(N.saveOf(s), VAULT).doors.filter((d) => d.kind === 'amber').every((d) => d.open));
});
