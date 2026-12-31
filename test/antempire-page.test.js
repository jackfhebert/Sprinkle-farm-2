// Sugar Ants: The Emperor's 500 on the page itself: the lands fold and unfold, and one of every kind of level plays without a slip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './fake-page.js';
import { LANDS, LAND_SIZE, SLOTS } from '../js/antlab/empire.js';

const page = openPage('ants-lab.html');
await import('../js/antlab/main.js');
const { ants } = page.window, { R } = ants, $ = page.$, E = R.LEVELS.slice(-500);
const heads = () => $('levels').children.filter((b) => b.className === 'lvhead land'), shown = () => $('levels').children.filter((b) => b.className === 'lv' && !b.hidden && /<b>\d+\. /.test(b.innerHTML)).map((b) => Number(b.innerHTML.match(/<b>(\d+)/)[1])).filter((n) => n > 276);

test('twenty lands in the list, folded away till you tap one', () => {
  $('levelsBtn').onclick(); assert.equal(heads().length, 20); LANDS.forEach((P, k) => assert.ok(heads()[k].innerHTML.includes(P.name))); assert.deepEqual(shown(), []);
  heads()[3].onclick(); assert.deepEqual(shown(), Array.from({ length: LAND_SIZE }, (_, i) => 277 + 75 + i)); heads()[5].onclick(); assert.equal(shown()[0], 277 + 125); assert.equal(shown().length, LAND_SIZE); heads()[5].onclick(); assert.deepEqual(shown(), []);
  const door = $('levels').children.find((b) => b.innerHTML.includes('500 more')); door.onclick(); assert.equal(shown()[0], 277);
  const cards = $('levels').children.filter((b) => b.className === 'lv' && /<b>(277|278|302)\. /.test(b.innerHTML)); assert.deepEqual(cards.map((b) => Boolean(b.disabled)), [false, true, false]);
});
test('one of every kind of level: starts, builds, marches, wins and loses without a slip', () => {
  Object.keys(SLOTS).forEach((slot, k) => {
    for (const land of [k % 20, (k * 3 + 7) % 20]) {
      const n = land * LAND_SIZE + E.slice(land * LAND_SIZE, land * LAND_SIZE + LAND_SIZE).findIndex((L) => L.slot === slot), L = E[n];
      try {
        ants.start(R.EMPIRE_AT + n); const s = ants.round; assert.equal(s.level.name, L.name); page.frame();
        if (!R.isRaid(s)) for (let w = 0; w < 2; w++) { s.sugar = 400; if (w) Object.assign(s, { wave: s.waves - 1, phase: 'build', ants: [], queue: [] }); R.autoBuild(s); ants.flush(); if (R.canSendWave(s)) R.sendWave(s); for (let q = 0; q < 200; q++) { R.step(s, 1 / 30); ants.flush(); if (q % 30 === 0) page.frame(); } }
        for (const e of [{ type: 'dadJoke', x: 9, y: 9, n: 1, joke: 'Ha!' }, { type: 'trumpet', x: 9, y: 9 }, { type: 'waspBuzz', x: 9, y: 9 }]) { s.events.push(e); ants.flush(); page.frame(); }
        s.phase = 'won'; s.events.push({ type: 'win', why: L.endless ? 'held' : 'done' }); if (L.endless) { s.why = 'held'; s.endT = 90; } ants.flush(); page.frame();
        assert.ok($('endLine').textContent.length > 5); assert.doesNotMatch($('endLine').textContent + $('status').textContent, /undefined|NaN/); assert.equal($('nextBtn').hidden, n === 499);
      } catch (e) { e.message = `${L.name}: ${e.message}`; throw e; }
    }
  });
  assert.deepEqual($('field').getContext('2d').__bad, []);
});
