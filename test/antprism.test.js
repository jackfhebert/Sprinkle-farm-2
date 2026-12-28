// The Crystal Lattice Vault's gates (js/antlab/dropmaps.js): each button can be pushed before its gate, and each one matters.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 24, opened = (open) => explore({ ...N.newNest(null, which).me }, open, { which });
test('the ruby gate, then the mint one', () => {
  let r = opened([]); assert.ok(r.flips.has('ruby') && !r.flips.has('mint') && !r.got.has('lantern2')); assert.deepEqual(r.stuck, []);
  r = opened(['ruby']); assert.ok(r.flips.has('mint') && !r.got.has('pink')); assert.deepEqual(r.stuck, []);
});
test('the pink door, then the gold gate', () => {
  const r = opened(['ruby', 'mint', 'pink']); assert.ok(r.got.has('pink') && r.flips.has('gold') && !r.got.has('notYet')); assert.deepEqual(r.stuck, []);
});
