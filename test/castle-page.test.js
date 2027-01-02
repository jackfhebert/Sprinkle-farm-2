// The Dragon Castles on the page itself, with a stand-in for the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './fake-page.js';

const page = openPage('ants-lab.html'), { $, frame, window } = page;
await import('../js/antlab/main.js');
const { ants } = window, { R, keep, nest } = ants, P = R.CASTLE_AT, tap = (key, code = key) => { window.fire('keydown', { key, code }); frame(); window.fire('keyup', { key, code }); frame(); }, wait = (secs) => { for (let i = 0; i < secs * 60; i++) frame(); };
const words = () => $('levels').children.map((c) => c.textContent + c.innerHTML).join(' '), listen = () => { for (let i = 0; keep.talking && i < 60; i++) { wait(0.3); tap(' ', 'Space'); } assert.ok(!keep.talking); };

test('not a word about them till he\'s past the mother dragon', () => {
  $('helpBtn').click(); assert.doesNotMatch(words(), /Dragon castle|Dragon Mountain|Crumpet/i); ants.best(P - 2, 3); $('helpBtn').click(); assert.doesNotMatch(words(), /Dragon castle|Dragon Mountain|Crumpet/i);
  ants.start(P - 1); assert.ok(nest.on); ants.nestWon({ stars: 3, secs: 100, caught: 0, cubes: 1, allCubes: 2 }); assert.match($('endLine').textContent, /opening one eye/); assert.equal($('nextBtn').hidden, false); assert.equal(keep.on, false);
});
test('then she asks him, and off he flies', () => {
  $('nextBtn').click(); assert.ok(keep.on && !nest.on); assert.ok(keep.talking); wait(1); listen(); assert.equal(keep.state.me.mode, 'fly'); assert.match($('lvlName').textContent, /C1\. Over the Hills/); wait(2); assert.ok(keep.state.me.x > 8); tap('x', 'KeyX'); assert.ok(keep.state.puffs.length || keep.state.events);
  ants.start(P); assert.ok(!keep.talking, 'she only says it once');
});
test('every level draws, and runs for a bit', () => { for (let k = 0; k < 28; k++) { ants.start(P + k); listen(); window.fire('keydown', { key: 'ArrowRight', code: 'ArrowRight' }); wait(1.2); window.fire('keyup', { key: 'ArrowRight', code: 'ArrowRight' }); const s = keep.state; if (s.boss) { s.me.x = s.boss.x - 5; s.me.y = s.boss.gate ? 7 : s.boss.y; wait(0.4); } s.me.back = null; s.open = true; s.phase = 'out'; s.outT = 99; wait(0.3); listen(); wait(0.5); assert.equal($('end').hidden, false, `${k}`); assert.equal($('nextBtn').hidden, k === 27); } });
test('crumpets he\'s found are kept, and nobody has to find them twice', () => {
  ants.start(P + 2); const s = keep.state, [x, y] = s.map.crumpets[0]; Object.assign(s.me, { x, y: y + 0.7, mode: 'run' }); wait(0.1); assert.ok(s.got[0]); assert.equal(JSON.parse(page.store['sprinkle-ants-lab']).castles.got[2] & 1, 1); ants.start(P + 2); assert.equal(keep.state.got[0], true);
});
test('the mountain: walk along it, go in, and back to the world map, which has a way there too', () => {
  ants.openMountain(); assert.ok(keep.map); wait(0.2); const at = keep.map.at; assert.equal(at, 2); tap('ArrowRight'); wait(1); assert.equal(keep.map.at, 3); tap(' ', 'Space'); assert.equal(keep.map, null); assert.equal(keep.state.which, 3);
  ants.openMountain(); $('mapBack').click(); assert.ok(nest.map && !keep.on); assert.equal($('mountBtn').hidden, false); $('mountBtn').click(); assert.ok(keep.map); assert.equal($('mountBtn').hidden, true); $('helpBtn').click(); assert.match(words(), /Dragon Mountain/); assert.match(words(), /King Crumpet the Cold/);
  ants.start(0); assert.ok(!keep.on && !nest.on);
});
