import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';

const T0 = new Date(2026, 0, 5, 9).getTime(); // 9 am local: the helpers are awake
const rich = (s) => ({ ...s, gold: 1e30 });

/** A farm that has (or hasn't) reached its second island. */
function farm(islands = 2) {
  let s = rich(G.newGame());
  while (islands >= 2 && s.farm.bridges.size === 0) s = rich(G.buyLand(s));
  // Foxes only come for crops: plant every tile.
  const tiles = {};
  for (const [k, t] of Object.entries(s.tiles)) tiles[k] = { x: t.x, y: t.y, type: G.TILE.PLANTED, cropType: 'SPRINKLE_TREE', plantedAt: T0 };
  return { ...s, tiles, events: [] };
}

/** One fox group arrives (the field is cleared first so one can come). */
function group(s, now) {
  const next = G.tick({ ...s, foxes: [] }, now, () => 0.001);
  return G.takeEvents(next);
}

test('no Round-Ups before the second island', () => {
  let s = farm(1);
  assert.equal(G.roundupUnlocked(s), false);
  for (let i = 0; i < 6; i++) {
    const [ev, n] = group(s, T0 + i * 1000);
    s = n;
    assert.ok(ev.some((e) => e.type === 'arrive' && e.kind === 'fox'), 'foxes did come');
    assert.ok(!ev.some((e) => e.type === 'roundup'));
  }
  assert.equal(s.roundup.groups, 0);
});

test('after the second island, every 2nd or 3rd fox group comes with an offer', () => {
  let s = farm();
  assert.equal(G.roundupUnlocked(s), true);
  const offersAt = [];
  let now = T0;
  for (let i = 1; i <= 12; i++) {
    const [ev, n] = group(s, (now += 1000));
    s = n;
    if (ev.some((e) => e.type === 'roundup')) {
      offersAt.push(i);
      s = G.declineRoundup(s, now);
      s = { ...s, roundup: { ...s.roundup, restUntil: 0 } }; // skip the rest, to see the counting
    }
  }
  const gaps = offersAt.map((n, i) => n - (offersAt[i - 1] ?? 0));
  assert.ok(gaps.length >= 4);
  for (const g of gaps) assert.ok(g === 2 || g === 3, `gap ${g}`);
});

test('after a Round-Up (or a "not now") the next offer waits at least 3 minutes', () => {
  let s = farm();
  let now = T0;
  let offer = null;
  for (let i = 0; !offer; i++) { assert.ok(i < 50, 'an offer came'); const [ev, n] = group(s, (now += 1000)); s = n; offer = ev.find((e) => e.type === 'roundup'); }
  s = G.declineRoundup(s, now);
  const restEnds = now + G.ROUNDUP_REST_MS;
  let again = null;
  for (let i = 0; !again; i++) { assert.ok(i < 100, 'a second offer came'); const [ev, n] = group(s, (now += 10_000)); s = n; again = ev.find((e) => e.type === 'roundup') ? now : null; }
  assert.ok(again >= restEnds, 'waited out the rest');
  assert.ok(again < restEnds + 60_000, 'then came with the next group');
});

test('yes: that fox group leaves the farm for the Round-Up; the reward is paid on return', () => {
  let s = farm();
  let now = T0, offer = null;
  for (let i = 0; !offer; i++) { assert.ok(i < 50, 'an offer came'); const [ev, n] = group(s, (now += 1000)); s = n; offer = ev.find((e) => e.type === 'roundup'); }
  const ids = s.roundup.offer.foxIds;
  assert.ok(ids.length > 0 && ids.every((id) => s.foxes.some((f) => f.id === id)));
  s = G.acceptRoundup(s, now);
  assert.equal(s.foxes.filter((f) => ids.includes(f.id)).length, 0);
  assert.equal(s.roundup.offer, null);
  const before = s.gold;
  const result = { caught: 7, total: 9, saved: 90 };
  const reward = G.roundupReward(s, result);
  assert.equal(reward, Math.round(G.harvestValue(G.activeCrop(s), s.plowLevel) * (7 * G.ROUNDUP_PER_FOX + 90 * G.ROUNDUP_PER_SAVED)));
  s = G.finishRoundup(s, result, now + 80_000);
  assert.equal(s.gold, before + reward);
  assert.equal(s.roundup.restUntil, now + 80_000 + G.ROUNDUP_REST_MS);
  const [ev] = G.takeEvents(s);
  assert.deepEqual(ev.map((e) => [e.type, e.gold, e.caught]), [['roundupReward', reward, 7]]);
});

test('rewards grow with the farm and never go negative', () => {
  const small = farm();
  const big = { ...small, plowLevel: 40 };
  assert.ok(G.roundupReward(big, { caught: 5, saved: 80 }) > G.roundupReward(small, { caught: 5, saved: 80 }));
  assert.equal(G.roundupReward(small, { caught: -3, saved: -10 }), 0);
  assert.ok(G.roundupReward(small, {}) === 0);
  assert.ok(G.roundupReward(small, { caught: 0, saved: 100 }) > 0, 'something for trying');
});

test('accept/decline with no offer change nothing', () => {
  const s = farm();
  assert.equal(G.acceptRoundup(s, T0), s);
  assert.equal(G.declineRoundup(s, T0), s);
});

test('Round-Up counting survives a save; old saves start fresh', () => {
  const s = { ...farm(), roundup: { groups: 1, every: 3, restUntil: T0 + 5, played: 2, offer: { at: 1, island: 1, foxIds: ['x'] } } };
  const back = deserialize(serialize(s, T0));
  assert.deepEqual(back.roundup, { groups: 1, every: 3, restUntil: T0 + 5, played: 2, offer: null });
  const old = JSON.parse(serialize(s, T0));
  delete old.roundup;
  assert.deepEqual(deserialize(JSON.stringify(old)).roundup, G.newRoundup());
});

test("a farm's first Round-Up has fewer foxes; later ones have the usual number", () => {
  let s = farm();
  assert.equal(G.roundupFoxes(s), G.FIRST_ROUNDUP_FOXES);
  assert.ok(G.FIRST_ROUNDUP_FOXES < 9);
  s = G.finishRoundup(s, { caught: 3, total: 6, saved: 80 }, T0);
  assert.equal(s.roundup.played, 1);
  assert.equal(G.roundupFoxes(s), null);
  // The count survives a save; saves from before it count as "not played yet".
  assert.equal(deserialize(serialize(s, T0)).roundup.played, 1);
  const old = JSON.parse(serialize(s, T0));
  delete old.roundup.played;
  assert.equal(G.roundupFoxes(deserialize(JSON.stringify(old))), G.FIRST_ROUNDUP_FOXES);
});
