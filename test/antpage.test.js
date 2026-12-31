// Sugar Ants: the page's own script (js/antlab/main.js), loaded for real against a stand-in page (fake-page.js), to
// catch the slips the rule tests can't see: a tip, a button or a sound that throws, and stops the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './fake-page.js';

const page = openPage('ants-lab.html');
await import('../js/antlab/main.js');
const { ants } = page.window, { R, scene } = ants, field = page.$('field');
/** Tap a tile, the way a finger would. */
const tap = (x, y) => { const p = scene.toScreen(x, y), e = { clientX: p.x, clientY: p.y }; field.fire('pointerdown', e); field.fire('pointerup', e); page.window.fire('pointerup', e); };

function visit(i) {
  ants.start(R.pageOf(i)); const s = ants.round; assert.equal(s.levelIndex, i); if (R.isRaid(s)) { page.frame(); return; }
  for (let w = 0; w < 2; w++) {
    s.sugar = 400; R.autoBuild(s); ants.flush(); if (R.canSendWave(s)) R.sendWave(s);
    for (let k = 0; k < 60; k++) { R.step(s, 1 / 30); ants.flush(); if (k % 30 === 0) page.frame(); }
    const t = s.towers.at(-1); if (t) { scene.selected = t; ants.hud(); page.frame(); }
    if (t && !s.under) tap(t.x, t.y); if (!s.under && s.ants[0]) { const p = R.antAt(s, s.ants[0]); tap(p.x, p.y); } ants.flush();
  }
}
const OURS = R.LEVELS.filter((L) => !L.empire).length; // (the Emperor's levels have their own: antempire-page.test.js)
for (let from = 0; from < OURS; from += 40) test(`levels from ${from + 1}: they start, build, march and take taps without a slip`, () => {
  for (let i = from; i < Math.min(from + 40, OURS); i++) try { visit(i); } catch (e) { e.message = `${R.LEVELS[i].name}: ${e.message}`; throw e; }
  assert.deepEqual(field.getContext('2d').__bad, []);
});
test('winning and losing both say something, on every arc\'s own terms', () => {
  for (const [i, L] of R.LEVELS.entries()) if (i < OURS && !R.isRaid(R.newRound(i))) for (const type of ['win', 'lose']) { ants.start(R.pageOf(i)); const s = ants.round; s.phase = type === 'win' ? 'won' : 'lost'; if (type === 'lose') { s.stolen = s.candies; s.candies = 0; } s.events.push({ type }); try { ants.flush(); page.frame(); } catch (e) { e.message = `${L.name}, ${type}: ${e.message}`; throw e; } }
});
