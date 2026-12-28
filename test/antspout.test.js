// Up the Teapot Spout (js/antlab/dropmaps.js): what a robot can reach at the bottom and the top. The middle's in antgeyser.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/antlab/nest.js';
import { explore } from './nestrobot.js';

const which = 25, m = N.MAPS[which];
const part = (from, top, bottom, down) => { const [x, y] = m.lanterns[from], all = explore({ ...N.newNest(null, which).me, x: x + 0.5, y }, [], { which, within: [top, bottom] }); for (const [list, name] of [[m.candies, 'candy'], [m.lanterns, 'lantern']]) for (const [i, [, r]] of list.entries()) if (r > top + 2 && r < bottom - 1 && !(name === 'lantern' && i === from)) assert.ok(all.got.has(name + i), name + i); assert.deepEqual(all.cubes.filter((c) => c.y > top + 2 && c.y < bottom - 1), []); assert.deepEqual(all.stuck, []); assert.equal(all.down, down); return all; };
test('up the rings to the geysers', () => part(0, 62, 94, false));
test('up the last rings to the way out', () => assert.ok(part(6, 4, 42, true).got.has('notYet')));
