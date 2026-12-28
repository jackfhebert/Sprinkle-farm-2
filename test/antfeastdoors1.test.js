// The Forever Picnic's adventure levels (js/antlab/feastmaps.js): what a robot can reach, a part at a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/antlab/nest.js';
import { partWay } from './nestrobot.js';

for (const i of [0, 1, 2, 3, 4]) test(`${MAPS[45].name}, part ${i + 1}: everything can be reached, and there's a way on and a way back`, () => { partWay(45, i, assert); });
