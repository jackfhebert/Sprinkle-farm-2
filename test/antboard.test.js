// Sugar Ants: phones were slow because the whole board was painted again every frame. It's kept as a picture now, and painted
// again only when something about it changes (a new path, a new level, a new size).
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './fake-page.js';

const page = openPage('ants-lab.html'), ctx = page.$('field').getContext('2d');
await import('../js/antlab/main.js');
const { ants } = page.window, { R } = ants;
let tiles = 0, pics = 0, scale = 2; const made = [];
ctx.getTransform = () => ({ a: scale, b: 0, c: 0, d: scale, e: 10, f: 10 });
ctx.drawImage = () => { pics += 1; };
const create = document.createElement.bind(document);
document.createElement = (k) => { const el = create(k); if (k === 'canvas') { const c = el.getContext('2d'); c.fillRect = () => { tiles += 1; }; made.push(el); } return el; };
const frame = () => { tiles = pics = 0; page.frame(); return tiles; };

test('the board is painted once, then kept, and painted again when it changes', () => {
  ants.start(R.SHOW_AT - 1); frame(); assert.ok(made.length >= 1);
  for (let i = 0; i < 5; i++) { assert.equal(frame(), 0); assert.ok(pics >= 1); }
  scale = 3; assert.ok(frame() >= 240); assert.equal(frame(), 0);
  ants.start(0); assert.ok(frame() >= 100); assert.equal(frame(), 0);
  ants.round.path.cells.push([0, 0]); assert.ok(frame() >= 100, 'a new bit of path'); assert.equal(frame(), 0);
  assert.deepEqual(ctx.__bad ?? [], []);
});
