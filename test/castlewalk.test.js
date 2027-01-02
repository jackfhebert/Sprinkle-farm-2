// The robot goes to the end of some of the Dragon Castles' levels. (castle.test.js says why not all of them.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_MAPS } from '../js/antlab/castlemaps.js';
import { wholeCastle } from './castlerobot.js';
for (const n of [0, 1, 2, 4, 11]) test(CASTLE_MAPS[n].name, () => { assert.ok(wholeCastle(CASTLE_MAPS[n], n, assert) > 1000); });
