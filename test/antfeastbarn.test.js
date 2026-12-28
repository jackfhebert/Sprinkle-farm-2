// The Secret Behind the Barn (js/antlab/feastmaps.js): what a robot can reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wholeWay } from './nestrobot.js';

test('everything can be reached, and nowhere is a dead end', () => assert.deepEqual(wholeWay(46, assert).sort(), ['ant', 'bee', 'flag', 'tune']));
