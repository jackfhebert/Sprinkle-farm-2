// Sugar Ants: the robot goes round the other three kinds of Deep Down sneaking level (antdens.test.js has the rest).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/antlab/nest.js';
import { wholeWay } from './nestrobot.js';

for (const n of [1, 28, 35]) test(`${MAPS[MAPS.length - 36 + n].name}: everything can be reached, and there's no getting stuck`, () => { wholeWay(MAPS.length - 36 + n, assert); });
