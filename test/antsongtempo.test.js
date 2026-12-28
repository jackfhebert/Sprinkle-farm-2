// The Shattered Metronome (js/antlab/songmaps.js): what a robot can reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wholeWay } from './nestrobot.js';

test('everything can be reached, and nowhere is a dead end', () => assert.deepEqual(wholeWay(41, assert).sort(), ['do', 'mi', 'so', 'ti']));
