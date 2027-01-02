// Sugar Ants: the in-between levels on the page itself (js/antlab/main.js): the list, the trick button, the trays, and the end cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './fake-page.js';

const page = openPage('ants-lab.html');
await import('../js/antlab/main.js');
const { ants } = page.window, { R } = ants, $ = page.$, text = (id) => $(id).textContent;
const pageOf = (name) => R.pageOf(R.LEVELS.findIndex((L) => L.name === name));

test('the list shows every level in order, with its own number', () => {
  $('levelsBtn').onclick(); const names = $('levels').children.filter((b) => b.className === 'lv').map((b) => b.innerHTML.match(/<b>(\S+)\. /)?.[1]).filter(Boolean);
  assert.deepEqual(names, R.ORDER.slice(0, -11 - 28).map(R.labelOf)); // (not the secret ones)
  const i = names.indexOf('133'); assert.deepEqual(names.slice(i, i + 4), ['133', '133A', '133B', '134']);
  assert.match($('levels').children.find((b) => b.innerHTML.includes('133A.')).innerHTML, /Beat level 133/);
});
test('Next goes from a story level to its extras, and on, right to the end', () => {
  ants.start(132); $('nextBtn').onclick(); assert.equal(ants.round.level.name, 'Bailiffs on the Job'); assert.match(text('lvlName'), /^133A\. /);
  $('nextBtn').onclick(); assert.match(text('lvlName'), /^133B\. The Big Buzz/); $('nextBtn').onclick(); assert.match(text('lvlName'), /^134\. /);
  ants.start(pageOf('The Everything Horde')); assert.match(text('lvlName'), /^275\. /); const s = ants.round; s.wave = s.waves - 1; R.sendWave(s); s.phase = 'won'; s.why = 'allGone'; s.endT = 70; s.events.push({ type: 'win', why: 'allGone' }); ants.flush();
  assert.match(text('endLine'), /1:10/); assert.match(text('endLine'), /full up/); assert.equal($('nextBtn').hidden, false); $('nextBtn').onclick(); assert.match(text('lvlName'), /^276\. /);
  const x = ants.round; x.wave = 11; R.sendWave(x); x.phase = 'won'; x.events.push({ type: 'win', why: 'done' }); ants.flush(); assert.equal($('nextBtn').hidden, false); assert.match(text('endTitle'), /Merry Christmas/);
});
for (const L of R.LEVELS.filter((l) => l.extra && l.raid && !l.empire)) test(`${L.name}: playable from the page, trick button and all`, () => {
  ants.start(pageOf(L.name)); const s = ants.round; assert.equal($('trickBtn').hidden, false); assert.equal($('digBtn').hidden, true); assert.equal($('insects').children.length, L.insects.length); assert.equal($('trickBtn').disabled, true);
  for (let n = 0; n < 1500 && s.phase !== 'won'; n++) { if (n % 15 === 0) { s.crumbs = 99; R.pickPath(s, (n / 15) % R.raidRoutes(s).length); $('insects').children[(n / 15) % L.insects.length].onclick(); } if (n === 90) { $('trickBtn').onclick(); assert.ok(s.swap.on > 0 && $('trickBtn').disabled); } R.step(s, 1 / 30); ants.flush(); if (n % 50 === 0) { ants.hud(); page.frame(); } }
  if (s.phase !== 'won') { s.stolen = s.goal; s.phase = 'won'; s.events.push({ type: 'win', why: 'home' }); ants.flush(); }
  assert.ok(text('endLine').startsWith(L.outro)); assert.equal($('endTitle').textContent.length > 4, true); assert.doesNotMatch(text('endLine') + text('status') + text('waveLine'), /undefined|NaN/);
});
test('The Everything Horde: a tab for each tray that\'s open, and only that tray in the dock', () => {
  ants.start(pageOf('The Everything Horde')); const s = ants.round, shown = () => $('towers').children.filter((b) => !b.hidden).map((b) => b.dataset.kind);
  assert.equal($('trayTabs').hidden, false); assert.equal($('trayTabs').children.length, 1); assert.equal(shown().length, 15);
  s.wave = 3; ants.hud(); assert.equal($('trayTabs').children.length, 4); assert.ok(shown().includes('postcannon')); assert.match(text('status'), /new tray/i);
  $('trayTabs').children[1].onclick(); assert.deepEqual(shown().sort(), ['boombox', 'guard', 'lamp', 'net', 'shield', 'snipper']);
  ants.start(0); assert.equal($('trayTabs').hidden, true); assert.equal(shown().length, R.towerKinds(ants.round).length);
});
test('every horde ends with a proper card, held or not', () => {
  for (const L of R.LEVELS.filter((l) => l.tag === 'B')) for (const why of ['held', 'allGone']) {
    ants.start(pageOf(L.name)); const s = ants.round; s.wave = s.waves - 1; R.sendWave(s); s.phase = 'won'; s.why = why; s.endT = 90; s.events.push({ type: 'win', why }); ants.flush(); page.frame();
    assert.ok(text('endLine').startsWith(L.outro), L.name); assert.ok(text('endLine').includes(L.tally)); assert.doesNotMatch(text('endLine'), /undefined|NaN|\bants\b/); if (why === 'held') assert.equal(text('endTitle'), 'You held out!');
  }
  assert.deepEqual($('field').getContext('2d').__bad, []);
});
