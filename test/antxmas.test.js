// Sugar Ants: The Twelve Days of Christmas (js/antlab/xmas.js): the song, the tree, the gold rings, and the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import * as X from '../js/antlab/xmas.js';
import { gap, makeGlobe, widthAt } from '../js/antlab/globe.js';
import { createScene, drawAnt } from '../js/antlab/scene.js';
import { standingAnt } from '../js/antlab/under.js';
import { callOut } from '../js/antlab/names.js';
import { fakeCtx } from './fake-ctx.js';
import { openPage } from './fake-page.js';

const AT = R.LEVELS.findIndex((L) => L.xmas), PAD = { top: 70, bottom: 130 }, T = R.TILE;
const fresh = () => R.newRound(AT, { seed: 3 });
/** Just one of these, climbing. */
function one(kind, tough = 99) { const s = fresh(); s.level = { ...s.level, tough, waves: [[[kind, 1, 1, 0]], []] }; R.sendWave(s); R.step(s, 1 / 30); return s; }
const paper = () => Object.assign(fakeCtx(), { measureText: () => ({ width: 40 }) });

test('every day sings the whole song: that day\'s line first, then back to the partridge', () => {
  const L = R.LEVELS[AT]; assert.equal(L.waves.length, 12);
  L.waves.forEach((w, i) => { assert.deepEqual(w.map(([, n]) => n), Array.from({ length: i + 1 }, (_, k) => i + 1 - k)); assert.equal(w.at(-1)[0], 'partridge12'); });
  assert.equal(L.waves[11].reduce((n, g) => n + g[1], 0), 78); assert.ok(X.GIFTS.every(([k]) => R.ANTS[k].xmas));
});
test('the tree\'s wide at the bottom, narrow at the top, and goes all the way round', () => {
  const s = fresh(), mid = (c, r) => ({ x: (c + 0.5) * T, y: (r + 0.5) * T });
  assert.ok(widthAt(s, 0) < 0.5 && widthAt(s, s.H) === 1); assert.ok(gap(s, mid(0, 8), mid(19, 8)) <= T); assert.ok(gap(s, mid(0, 0), mid(5, 0)) < gap(s, mid(0, 8), mid(5, 8)) * 0.6);
  assert.equal(R.newRound(AT, { tall: true }).cols, s.cols); // (it fits any screen as it is)
});
test('a tap lands on the bit of tree you can see, whichever way it\'s turned', () => {
  const s = fresh();
  for (const [W, H] of [[1280, 800], [390, 844]]) for (const yaw of [0, 2, 5]) for (const pitch of [0, 0.16, 0.6]) {
    const v = makeGlobe(s, W, H, PAD, yaw, pitch); let n = 0;
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const x = (c + 0.5) * T, y = (r + 0.5) * T, q = v.project(x, y); if (q.n.z < 0.12) continue; n++; assert.ok(q.x > 0 && q.x < W && q.y > 0 && q.y < H); const g = v.unproject(q.x, q.y); assert.deepEqual(R.cellAt(g.x, g.y), [c, r]); }
    assert.ok(n > 50); assert.equal(v.unproject(2, 2), null);
  }
});
test('a gold ring slides them all back down, and they let go of the candy', () => {
  const s = one('hen12'), a = s.ants[0]; while (a.y > 3 * T) R.step(s, 1 / 30);
  assert.ok(X.dropRing(s)); assert.equal(s.xmas.rings, 0); assert.equal(X.dropRing(s), false, 'one at a time'); let low = a.y; while (s.xmas.ring) { R.step(s, 1 / 30); low = Math.max(low, a.y); }
  assert.ok(low > 4.5 * T, `${low}`); while (!a.carry) R.step(s, 1 / 30); assert.equal(s.candies, 9);
  s.xmas.rings = 1; s.xmas.rest = 0; assert.ok(X.dropRing(s)); while (s.xmas.ring) R.step(s, 1 / 30); assert.equal(s.candies, 10); assert.equal(s.stolen, 0);
});
test('a ring never pushes anybody through a wall or off the tree', () => {
  const s = fresh(); s.sugar = 500; R.autoBuild(s); s.wave = 11; R.sendWave(s);
  for (let n = 0; n < 1800 && s.phase === 'wave'; n++) { s.xmas.rings = 5; X.dropRing(s); R.step(s, 1 / 30); for (const a of s.ants) assert.ok(a.x >= 0 && a.x < s.W && a.y > 0 && a.y < s.H); }
});
test('popping the song\'s gold rings wins them, five at the most, and there\'s always one to start a day', () => {
  const s = one('ring12', 1); R.hurtAnt(s, s.ants[0], 999); assert.equal(s.xmas.rings, 2); s.xmas.rings = 5; X.winRing(s, { kind: 'ring12' }, { x: 0, y: 0 }); assert.equal(s.xmas.rings, 5);
  s.xmas.rings = 0; X.newDay(s); assert.equal(s.xmas.rings, 1);
});
test('geese lay eggs that run, and lords leap right over your towers', () => {
  const s = one('goose12', 1); R.hurtAnt(s, s.ants[0], 999); assert.deepEqual(s.ants.map((a) => a.kind), ['egg12']); assert.ok(R.ANTS.lord12.hop);
});
test('everybody gets their own line, and everybody draws', () => {
  const ctx = paper(), kinds = Object.keys(R.ANTS).filter((k) => R.ANTS[k].xmas); assert.equal(kinds.length, 13);
  for (const k of kinds) { assert.doesNotMatch(callOut(fresh(), k, true).text, /undefined/); for (const hx of [-1, 0.4]) { standingAnt(ctx, 12, k, 1, { hx, carry: 1, hit: true, lift: 8 }); drawAnt(ctx, 9, 9, hx, 12, k, 1, { carry: 1 }); } }
  assert.deepEqual(ctx.__bad, []);
});
test('the tree draws from every side, busy, with a ring on it', () => {
  for (const [W, H] of [[1280, 800], [390, 844]]) {
    const ctx = paper(), s = fresh(), scene = createScene(); scene.reset(); scene.picked = 'lollipop'; scene.hover = { c: 10, r: 2 }; s.sugar = 500; R.autoBuild(s); s.wave = 11; R.sendWave(s);
    for (let k = 0; k < 20; k++) { s.xmas.rings = 5; X.dropRing(s); for (let n = 0; n < 30; n++) R.step(s, 1 / 30); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(0.3); scene.draw(ctx, s, W, H, k * 300, PAD); scene.drag(-60, k % 2 ? 90 : -40); }
    assert.deepEqual(ctx.__bad, []);
  }
});
test('it can be won, with stars, by a robot that only spends between days', () => {
  const s = R.newRound(AT, { seed: 5 });
  while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); for (let n = 0; n < 30 * 300 && s.phase === 'wave'; n++) { R.step(s, 1 / 30); if (n % 30 === 0 && s.ants.some((a) => a.carry || a.y < 90)) X.dropRing(s); } R.takeEvents(s); }
  assert.equal(s.phase, 'won'); assert.ok(R.summary(s).stars >= 2);
});
test('on the page: open from the start, with a way in at the top, and a ring button', async () => {
  const page = openPage('ants-lab.html'), $ = page.$; await import('../js/antlab/main.js'); const { ants } = page.window;
  $('levelsBtn').onclick(); const card = $('levels').children.slice(0, 2).find((b) => /Twelve Days of Christmas/.test(b.innerHTML)); assert.ok(card, 'near the top (the world map is first)'); assert.ok(!card.disabled); card.onclick();
  assert.match($('lvlName').textContent, /^276\. /); assert.equal($('ringBtn').hidden, false); assert.equal($('ringBtn').disabled, true); assert.equal($('waveBtn').textContent, 'Day 1!');
  $('waveBtn').onclick(); ants.flush(); ants.hud(); assert.match($('status').textContent + $('status').children.join(' '), /first day of Christmas.*PARTRIDGE/); assert.match($('waveLine').textContent, /Day 1 of 12/);
  assert.equal($('ringBtn').disabled, false); $('ringBtn').onclick(); assert.ok(ants.round.xmas.ring); assert.equal(ants.round.xmas.rings, 0);
  ants.start(0); assert.equal($('ringBtn').hidden, true);
});
