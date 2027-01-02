// Sugar Ants: The Emperor's 500 on the page itself: the lands fold and unfold, and one of every kind of level plays without a slip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './fake-page.js';
import { EMPIRE_COUNT, LANDS, LAND_SIZE, OLD_LANDS, SLOTS, firstOf, sizeOf } from '../js/antlab/empire.js';

const page = openPage('ants-lab.html');
await import('../js/antlab/main.js');
const { ants } = page.window, { R } = ants, $ = page.$, E = R.LEVELS.slice(-EMPIRE_COUNT);
const heads = () => $('levels').children.filter((b) => b.className === 'lvhead land'), shown = () => $('levels').children.filter((b) => b.className === 'lv' && !b.hidden && /<b>\d+\. /.test(b.innerHTML)).map((b) => Number(b.innerHTML.match(/<b>(\d+)/)[1])).filter((n) => n > 276 && n <= 1000);

test('28 lands in the list, folded away till you tap one', () => {
  $('levelsBtn').onclick(); assert.equal(heads().length, 28); LANDS.forEach((P, k) => assert.ok(heads()[k].innerHTML.includes(P.name))); assert.deepEqual(shown(), []);
  heads()[3].onclick(); assert.deepEqual(shown(), Array.from({ length: LAND_SIZE }, (_, i) => 277 + 75 + i)); heads()[5].onclick(); assert.equal(shown()[0], 277 + 125); assert.equal(shown().length, LAND_SIZE); heads()[5].onclick(); assert.deepEqual(shown(), []);
  const door = $('levels').children.find((b) => b.innerHTML.includes('All the way to 1,000')); door.onclick(); assert.equal(shown()[0], 277);
  heads()[OLD_LANDS].onclick(); assert.deepEqual(shown(), Array.from({ length: 29 }, (_, i) => 777 + i)); assert.match(heads()[OLD_LANDS].innerHTML, /Levels 777 to 805 · 0 of 87/); assert.match(heads().at(-1).innerHTML, /976 to 1000/);
  const cards = $('levels').children.filter((b) => b.className === 'lv' && /<b>(277|278|302)\. /.test(b.innerHTML)); assert.deepEqual(cards.map((b) => Boolean(b.disabled)), [false, true, false]);
});
test('hordes and levels under the anthill are marked on the list, and every land says how many it has', () => {
  $('levelsBtn').onclick();
  const cards = $('levels').children.filter((b) => b.className === 'lv' && /<b>\d+[A-Z]?\. /.test(b.innerHTML));
  assert.equal(cards.length, R.PAGES - 11 - 28); // (not the secret ones)
  cards.forEach((b, k) => { for (const kind of ['den', 'horde']) assert.equal(b.innerHTML.includes(`class="${kind}"`), R.tagOf(R.ORDER[k])?.kind === kind, b.innerHTML); });
  assert.doesNotMatch(heads()[0].innerHTML, /under the anthill/); assert.match(heads()[0].innerHTML, /🐜 2 hordes/); assert.match(heads()[OLD_LANDS].innerHTML, /🔦 6 under the anthill/);
});
test('one of every kind of level: starts, builds, marches, wins and loses without a slip', () => {
  Object.keys(SLOTS).forEach((slot, k) => {
    for (const land of [k % 20, 20 + (k % 8)]) {
      const i = E.slice(firstOf(land), firstOf(land) + sizeOf(land)).findIndex((L) => L.slot === slot), n = firstOf(land) + i, L = E[n]; if (i < 0) continue;
      try {
        ants.start(R.pageOf(R.LEVELS.length - EMPIRE_COUNT + n)); const s = ants.round; assert.equal(s.level.name, L.name); page.frame();
        if (!R.isRaid(s)) for (let w = 0; w < 2; w++) { s.sugar = 400; if (w) Object.assign(s, { wave: s.waves - 1, phase: 'build', ants: [], queue: [] }); R.autoBuild(s); ants.flush(); if (R.canSendWave(s)) R.sendWave(s); for (let q = 0; q < 200; q++) { R.step(s, 1 / 30); ants.flush(); if (q % 30 === 0) page.frame(); } }
        for (const e of [{ type: 'dadJoke', x: 9, y: 9, n: 1, joke: 'Ha!' }, { type: 'trumpet', x: 9, y: 9 }, { type: 'waspBuzz', x: 9, y: 9 }]) { s.events.push(e); ants.flush(); page.frame(); }
        s.phase = 'won'; s.events.push({ type: 'win', why: L.endless ? 'held' : 'done' }); if (L.endless) { s.why = 'held'; s.endT = 90; } ants.flush(); page.frame();
        assert.ok($('endLine').textContent.length > 5); assert.doesNotMatch($('endLine').textContent + $('status').textContent, /undefined|NaN/); assert.equal($('nextBtn').hidden, false);
      } catch (e) { e.message = `${L.name}: ${e.message}`; throw e; }
    }
  });
  assert.deepEqual($('field').getContext('2d').__bad, []);
});
page.$('field').getContext('2d').getTransform = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); // (the dark levels ask for it)
test('down the holes: a sneaking level in every kind of place starts, plays, says something and leads on', () => {
  R.NESTS.slice(48).forEach((p, n) => {
    if (n % 7 && n !== 35) return;
    ants.start(p); page.frame(); assert.equal($('lvlName').textContent, `${R.labelOf(p)}. ${R.PAGE_NAMES[p]}`);
    for (let k = 0; k < 40; k++) page.frame(); assert.doesNotMatch($('status').textContent + $('nextLine').textContent, /undefined|NaN/);
  });
  assert.deepEqual($('field').getContext('2d').__bad, []);
});
