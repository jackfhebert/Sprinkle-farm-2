import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { hasStrikes, normalizeName } from '../js/game/strikefarm.js';
import * as T from '../js/strikelab/talk.js';

const T0 = new Date(2026, 0, 5, 9).getTime(); // 9 am local: the helpers are awake
const rng = () => 0.5;

/** A farm with n helpers and strikes switched on (or not). */
function farm(n = 5, on = true) {
  let s = { ...G.newGame(), gold: 1e9 };
  s = { ...s, helpers: Array.from({ length: n }, (_, i) => G.makeHelper(i % 3, 0)), strikes: G.newStrikes(on), events: [] };
  return s;
}
function run(s, ticks) {
  const events = [];
  for (let i = 0; i < ticks; i++) { s = G.tick(s, T0 + i * 100, rng); const [ev, n] = G.takeEvents(s); events.push(...ev); s = n; }
  return [s, events];
}
const untilStrike = (s) => { s = { ...s, strikes: { ...s.strikes, wait: 1 } }; return run(s, 1); };

test('only the named farmer gets strikes: capitals, accents and spaces do not matter', () => {
  const name = ['Fr', 'ancis'].join('');
  for (const n of [name, name.toUpperCase(), ` ${name.toLowerCase()} `, 'Fránçis']) assert.equal(hasStrikes(n), true, n);
  for (const n of ['Zoe', 'Frances', 'Frank', '', null, 'My farm']) assert.equal(hasStrikes(n), false, String(n));
  assert.equal(normalizeName(' Zoë-Ann 2! '), 'zoeann');
});

test('no strikes when switched off, or with fewer than 4 helpers', () => {
  let [, ev] = run({ ...farm(6, false), strikes: { ...G.newStrikes(false), wait: 1 } }, 30);
  assert.ok(!ev.some((e) => e.type === 'strike'));
  [, ev] = untilStrike(farm(3));
  assert.ok(!ev.some((e) => e.type === 'strike'));
});

test('a strike: 4 helpers down tools; the rest keep working; no second strike meanwhile', () => {
  const [s, ev] = untilStrike(farm(6));
  const e = ev.find((x) => x.type === 'strike');
  assert.equal(e.ids.length, G.STRIKE_CREW);
  assert.equal(G.striking(s).length, 4);
  assert.deepEqual(s.strikes.crew, e.ids);
  const [s2, ev2] = run({ ...s, strikes: { ...s.strikes, wait: 1 } }, 50);
  assert.ok(!ev2.some((x) => x.type === 'strike'), 'one crew at a time');
  for (const h of G.striking(s2)) {
    const before = s.helpers.find((x) => x.id === h.id);
    assert.equal(h.x, before.x); assert.equal(h.y, before.y);
    assert.equal(h.workTimer, 0);
  }
});

test('the first strike comes after about 5 minutes of play', () => {
  const s = farm(4);
  assert.equal(s.strikes.wait, G.FIRST_STRIKE_TICKS);
  const [, ev] = run(s, G.FIRST_STRIKE_TICKS + 1);
  assert.equal(ev.filter((e) => e.type === 'strike').length, 1);
});

test('a good deal: back to work, faster, paid wages; hats, a Foreman star; next strike 6-10 minutes on', () => {
  let [s] = untilStrike(farm(5));
  const crew = s.strikes.crew;
  const result = {
    kind: 'deal',
    offer: { raise: 4, breaks: 1, hats: true, foreman: 2, bonus: 25 },
    crew: [1.5, 1.25, 1.25, 1].map((speed) => ({ speed, stays: true, mood: speed > 1.4 ? 'delighted' : speed > 1 ? 'happy' : 'okay' })),
  };
  const gold0 = s.gold;
  s = G.settleStrike(s, result, () => 0);
  const [ev] = G.takeEvents(s);
  const over = ev.find((e) => e.type === 'strikeOver');
  assert.equal(over.kind, 'deal');
  assert.equal(over.quit, 0);
  assert.equal(G.striking(s).length, 0);
  const hs = crew.map((id) => s.helpers.find((h) => h.id === id));
  assert.ok(Math.abs(hs[0].pace - 1.5 * (1 - T.BREAK_LOSS)) < 1e-9, 'fired up, less the short breaks');
  assert.equal(hs[0].wage, 4);
  assert.equal(hs[2].wage, 4 + T.FOREMAN_PAY);
  assert.equal(hs[2].boss, true);
  assert.ok(hs.every((h) => h.hat));
  assert.equal(s.gold, gold0 - Math.round((T.HAT_COST + 25 * 4) * G.wageUnit(s)), 'hats and bonuses paid now');
  assert.equal(s.strikes.crew, null);
  assert.equal(s.strikes.wait, G.STRIKE_EVERY_TICKS[0]);
});

test('payday: wages come out every minute (never below zero)', () => {
  let [s] = untilStrike(farm(4));
  s = G.settleStrike(s, { kind: 'deal', offer: { raise: 6, breaks: 0, hats: false, foreman: null, bonus: 0 }, crew: Array(4).fill({ speed: 1.25, stays: true, mood: 'happy' }) });
  [, s] = G.takeEvents(s);
  assert.equal(G.wageBill(s.helpers), 24);
  s = { ...s, gold: 1e9, strikes: { ...s.strikes, payIn: 1 } };
  let ev;
  [s, ev] = run(s, 1);
  const pay = ev.find((e) => e.type === 'payday');
  assert.equal(pay.gold, Math.round(24 * G.wageUnit(s)));
  assert.equal(s.strikes.payIn, G.PAYDAY_TICKS);
  s = { ...s, gold: 3, strikes: { ...s.strikes, payIn: 1 } };
  [s] = run(s, 1);
  assert.ok(s.gold >= 0);
});

test('happy helpers work faster than grumpy ones', () => {
  const make = (pace) => {
    let s = farm(1, false);
    const tiles = {};
    for (const [k, t] of Object.entries(s.tiles)) tiles[k] = { x: t.x, y: t.y, type: G.TILE.GRASS };
    s = { ...s, tiles, helpers: [{ ...G.makeHelper(0, 0), pace }] };
    const [end] = run(s, 400);
    return Object.values(end.tiles).filter((t) => t.type !== G.TILE.GRASS).length;
  };
  assert.ok(make(1.5) > make(0.6));
});

test('no deal: the unhappiest quit, the rest work slowly. Walk-out: the whole crew leaves', () => {
  let [s] = untilStrike(farm(6));
  const crew = s.strikes.crew;
  let next = G.settleStrike(s, { kind: 'noDeal', offer: T.emptyOffer(), crew: crew.map((_, i) => ({ speed: 0.6, stays: i >= 2, mood: 'angry' })) });
  assert.equal(next.helpers.length, 4);
  assert.ok(next.helpers.filter((h) => crew.includes(h.id)).every((h) => h.pace === 0.6 && !h.wage));
  next = G.settleStrike(s, { kind: 'walkout', offer: T.emptyOffer(), crew: crew.map(() => ({ speed: 0, stays: false, mood: 'angry' })) });
  assert.equal(next.helpers.length, 2);
  assert.ok(next.helpers.every((h) => !crew.includes(h.id)));
});

test('a strange result from the page cannot break the farm', () => {
  const [s] = untilStrike(farm(5));
  const next = G.settleStrike(s, { kind: 'party', offer: { raise: 1e9, breaks: -5, foreman: 99, bonus: NaN }, crew: [{ speed: 1e9 }, null, 'x'] });
  assert.ok(next.helpers.every((h) => !h.pace || (h.pace <= 1.6 && h.pace >= 0.4)));
  assert.ok(next.helpers.every((h) => !h.wage || h.wage <= 10));
  assert.ok(Number.isFinite(next.gold));
  const calm = { ...s, strikes: { ...s.strikes, crew: null } };
  assert.equal(G.settleStrike(calm, { kind: 'deal' }), calm, 'no strike, nothing to settle');
});

test('strikes and deals survive a save (helper ids are new after loading)', () => {
  let [s] = untilStrike(farm(6));
  const back = deserialize(serialize(s, T0));
  assert.equal(G.striking(back).length, 4);
  assert.deepEqual(back.strikes.crew, G.striking(back).map((h) => h.id));
  assert.equal(back.strikes.on, true);
  s = G.settleStrike(s, { kind: 'deal', offer: { raise: 2, breaks: 0, hats: true, foreman: 0, bonus: 0 }, crew: Array(4).fill({ speed: 1.25, stays: true, mood: 'happy' }) });
  [, s] = G.takeEvents(s);
  const b2 = deserialize(serialize(s, T0));
  assert.equal(b2.helpers.filter((h) => h.hat).length, 4);
  assert.equal(b2.helpers.filter((h) => h.boss).length, 1);
  assert.equal(G.wageBill(b2.helpers), G.wageBill(s.helpers));
  assert.equal(b2.strikes.crew, null);
  assert.equal(G.striking(b2).length, 0);
  // Saves from before strikes load with them off and nobody striking.
  const old = JSON.parse(serialize(s, T0));
  delete old.strikes;
  old.helpers = old.helpers.map((r) => r.slice(0, 2));
  const b3 = deserialize(JSON.stringify(old));
  assert.equal(b3.strikes.on, false);
  assert.ok(b3.helpers.every((h) => !h.striking && !h.wage));
});

test('a rainy-week deal: breaks cost less work, as the Big Table says (but never more than usual)', () => {
  const [s] = untilStrike(farm(5));
  const crew = s.strikes.crew;
  const deal = (breakLoss) => G.settleStrike(s, { kind: 'deal', breakLoss, offer: { raise: 0, breaks: 2, hats: false, foreman: null, bonus: 0 }, crew: Array(4).fill({ speed: 1, stays: true, mood: 'okay' }) });
  const paceOf = (next) => next.helpers.find((h) => h.id === crew[0]).pace;
  assert.ok(Math.abs(paceOf(deal(T.BREAK_LOSS / 2)) - (1 - T.BREAK_LOSS)) < 1e-9);
  assert.ok(Math.abs(paceOf(deal(undefined)) - (1 - 2 * T.BREAK_LOSS)) < 1e-9, 'an old page: the usual loss');
  assert.ok(Math.abs(paceOf(deal(5)) - (1 - 2 * T.BREAK_LOSS)) < 1e-9, 'never worse than usual');
});

test('a bigger farm means a tougher crew at the Big Table', () => {
  const withTiles = (n) => ({ tiles: Object.fromEntries(Array.from({ length: n }, (_, i) => [`${i},0`, {}])) });
  assert.equal(G.strikeLevel(G.newGame()), 2);
  assert.equal(G.strikeLevel(withTiles(G.STRIKE_LEVEL_TILES[0])), 3);
  assert.equal(G.strikeLevel(withTiles(G.STRIKE_LEVEL_TILES[1])), 4);
  assert.equal(G.strikeLevel(withTiles(5000)), 5);
});

test('skipping the Big Table: everyone back to work at normal speed, with a fair raise', () => {
  let [s] = untilStrike(farm(5));
  const crew = s.strikes.crew;
  const gold0 = s.gold;
  s = G.skipStrike(s);
  const [ev] = G.takeEvents(s);
  const over = ev.find((e) => e.type === 'strikeOver');
  assert.equal(over.kind, 'deal');
  assert.equal(over.skipped, true);
  assert.equal(over.raise, G.SKIP_RAISE);
  assert.equal(over.quit, 0);
  assert.equal(G.striking(s).length, 0);
  const hs = crew.map((id) => s.helpers.find((h) => h.id === id));
  assert.ok(hs.every((h) => h.pace === 1 && h.wage === G.SKIP_RAISE && !h.hat && !h.boss));
  assert.equal(s.gold, gold0, 'nothing to pay up front');
  assert.equal(s.helpers.length, 5);
  const calm = { ...s, strikes: { ...s.strikes, crew: null } };
  assert.equal(G.skipStrike(calm), calm, 'no strike, nothing to skip');
});

test('a farm begun with strikes keeps them after a save; older saves do not get them', () => {
  const fresh = { ...G.newGame(), strikes: G.newStrikes(true, true) };
  const back = deserialize(serialize(fresh, T0));
  assert.equal(back.strikes.on, true);
  assert.equal(back.strikes.byDefault, true);
  // A save from before (no byDefault): stays as it was.
  const data = JSON.parse(serialize({ ...G.newGame(), strikes: G.newStrikes(false) }, T0));
  delete data.strikes.byDefault;
  const old = deserialize(JSON.stringify(data));
  assert.equal(old.strikes.byDefault, false);
  assert.equal(old.strikes.on, false);
  assert.equal(G.newGame().strikes.byDefault, false, 'the rules alone start with none (the page turns them on)');
});
