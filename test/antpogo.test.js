// Sugar Ants: the pogo stick switches on when you tap for it, on the page, in every sneaking level (js/antlab/nestpage.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './fake-page.js';

const page = openPage('ants-lab.html');
await import('../js/antlab/main.js');
const { ants } = page.window, { R, nest } = ants, X = { key: 'x', code: 'KeyX' };
page.$('field').getContext('2d').getTransform = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); // (the dark levels ask for it)
const tap = (k = X) => { nest.key(k, true); nest.key(k, false); };

test('a tap that\'s over before the next frame still counts, on every level, even when it\'s drawing slowly', () => {
  for (const n of R.NESTS) for (const ms of [16, 50]) {
    ants.start(n); for (let i = 0; i < 20; i++) page.frame(ms); assert.ok(nest.state.me.ground, `level ${n + 1}`);
    tap(); page.frame(ms); assert.equal(nest.state.me.pogo, true, `level ${n + 1}: on`);
    page.frame(ms); assert.equal(nest.state.me.pogo, true, 'and it stays on'); tap(); page.frame(ms); assert.equal(nest.state.me.pogo, false, `level ${n + 1}: off`);
  }
});
test('two quick presses are two presses, and holding it down is only one', () => {
  ants.start(R.NESTS[0]); for (let i = 0; i < 20; i++) page.frame();
  nest.key(X, true); page.frame(); assert.equal(nest.state.me.pogo, true); for (let i = 0; i < 9; i++) { nest.key({ ...X, repeat: true }, true); page.frame(); } assert.equal(nest.state.me.pogo, true);
  nest.key(X, false); nest.key(X, true); page.frame(); assert.equal(nest.state.me.pogo, false); nest.key(X, false);
});
test('a quick tap of jump is a little hop', () => {
  ants.start(R.NESTS[0]); for (let i = 0; i < 20; i++) page.frame(); const y = nest.state.me.y; tap({ key: ' ', code: 'Space' }); page.frame(); page.frame(); assert.ok(nest.state.me.y < y);
});
test('in the syrup it says why the pogo won\'t go', () => {
  ants.start(R.NESTS[3]); const s = nest.state, [x, y, w, h] = s.map.syrup.pools[0]; let at = null;
  for (let c = x + 1; c < x + w - 1 && !at; c++) for (let r = y + h - 1; r > y + 5 && !at; r--) { Object.assign(s.me, { x: c + 0.5, y: r, swim: false }); page.frame(); if (s.me.swim) at = [c, r]; }
  assert.ok(at); tap(); page.frame(); assert.equal(s.me.pogo, false); assert.match(page.$('status').textContent, /syrup/);
});
