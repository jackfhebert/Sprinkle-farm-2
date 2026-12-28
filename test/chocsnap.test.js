// Choc Drop, levels 51 to 60: dominoes, the liquorice bridge, strings to snip and popping candy. (Hints: choclab.test.js.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/choclab/round.js';
import * as S from '../js/choclab/snap.js';

const at = (name) => { const i = C.LEVELS.findIndex((L) => L.name === name); assert.ok(i >= 50, name); return C.newRound(i); };
const pour = (name, look = () => {}, hint = true) => { const s = at(name), ev = []; if (hint) C.useHint(s); C.pour(s); while (s.phase === 'pour') { C.step(s); ev.push(...C.takeEvents(s)); look(s); } return { s, ev, had: (type) => ev.filter((e) => e.type === type).length }; };

test('one knock topples the dominoes in turn, and the last one opens the door', () => {
  const { s, had } = pour('Domino Run'), q = s.level.dominoes[0]; assert.equal(had('topple'), 1); assert.equal(had('gate'), 1); assert.equal(S.doorOpen(q, s.toppled[0]), 1);
  const lean = (k, i) => { const [x0, , x1] = S.dominoNow(q, k, i); return x1 - x0; }; assert.ok(lean(0.2, 0) > 0 && lean(0.2, 3) === 0, 'one after another');
  const bare = pour('Domino Run', undefined, false); assert.equal(bare.had('topple'), 0); assert.ok(bare.s.result.share < 0.1, 'the door stays shut (a few splash over)');
  C.again(s); assert.equal(s.toppled[0], 0, 'and they stand up again');
});

test('the bridge sags under a load, and lets go when there is too much on it', () => {
  let low = 0; const ok = pour('Wobbly Bridge', (s) => { low = Math.max(low, s.sagging[0].load); }); assert.ok(low > 20); assert.equal(ok.had('unhook'), 0);
  const q = ok.s.level.bridges[0], mid = (load) => S.bridgeNow(q, { load, at: 0.5, off: 0 })[S.SEGS / 2][1]; assert.ok(mid(60) > mid(0) + 20);
  assert.equal(pour('Sag On Purpose').had('unhook'), 1);
});

test('snipping lets the bag go with its swing, and never too late for good', () => {
  const { s, had } = pour('Snip!'); assert.equal(had('snip'), 1); assert.equal(s.result.stars, 3);
  const late = pour('Snip!', undefined, false); assert.equal(late.had('snip'), 1, 'it drops by itself in the end'); assert.ok(late.s.result.stars < 3);
  const r = at('Snip!'); assert.ok(!S.snip(r), 'not before pouring'); C.pour(r); C.step(r); assert.ok(!S.snip(r, 1190, 600), 'nowhere near'); assert.ok(S.snip(r)); assert.ok(!S.snip(r), 'only once');
});

test('snipping one string drops that end of the wafer', () => {
  const s = at('Swing Time'); C.pour(s); assert.equal(S.strings(s).length, 4); const [a] = s.level.hung;
  assert.ok(S.snip(s, a.x + a.len / 2 - 8, 80)); assert.equal(S.strings(s).length, 2, 'the other string has to hold it'); for (let n = 0; n < 60; n++) C.step(s);
  const [x0, y0, , y1] = S.hungNow(a, s.hang[0]); assert.equal(x0, a.x - a.len / 2); assert.equal(y0, a.y); assert.ok(y1 > a.y + 80);
});

test('popping candy goes bang, shoves chocolate, breaks biscuit, and is no good in the cup', () => {
  const { ev, had } = pour('Knock Knock'); assert.ok(had('bang') >= 2); assert.ok(ev.findIndex((e) => e.type === 'crumble') > ev.findIndex((e) => e.type === 'bang'));
  const s = at('Knock Knock'); C.pour(s); // (sat on its shelf)
  s.lost = s.level.spouts.map((sp) => sp.n); s.drops = [{ x: 600, y: 392, vx: 0, vy: 0, c: 'pop', src: 1, pops: true }, { x: 625, y: 396, vx: 0, vy: 0, c: 'milk', src: 0 }];
  let vx = 0; for (let n = 0; n < 200 && s.phase === 'pour'; n++) { C.step(s); vx = Math.max(vx, ...s.drops.map((d) => d.vx)); } assert.ok(vx > 100); assert.ok(!s.drops.some((d) => d.pops), 'gone');
});
