import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';
import { LEVELS } from '../js/racelab/round.js';

const T0 = new Date(2026, 0, 5, 9).getTime();
const rich = (s) => ({ ...s, gold: 1e30 });
function farm(islands = 2) {
  let s = rich(G.newGame());
  while (islands >= 2 && s.farm.bridges.size === 0) s = rich(G.buyLand(s));
  return { ...s, events: [] };
}
// Tick with no random disasters or raiders.
const calm = () => 0.99;
function until(s, now, ms) {
  let t = now;
  for (; t < now + ms; t += G.TICK_MS) {
    s = G.tick({ ...s, disaster: null }, t, calm);
    if (s.race.offer) break;
  }
  return { s, t };
}

test('Fair Race has 15 levels', () => {
  assert.equal(G.RACE_LEVELS, LEVELS.length);
});

test('no fair before the second island', () => {
  const s = farm(1);
  const r = until(s, T0, G.FAIR_FIRST_MS * 2);
  assert.equal(r.s.race.offer, null);
});

test('the fair comes a few minutes after the second island, then waits after Not now', () => {
  const s = farm(2);
  const r = until(s, T0, G.FAIR_FIRST_MS + 60_000);
  assert.ok(r.s.race.offer, 'the fair came');
  assert.ok(r.t - T0 >= G.FAIR_FIRST_MS - G.TICK_MS);
  assert.ok(r.s.events.some((e) => e.type === 'fair'));
  const no = G.declineRace(r.s, r.t);
  assert.equal(no.race.offer, null);
  assert.equal(no.race.nextAt, r.t + G.FAIR_EVERY_MS);
  const later = until({ ...no, events: [] }, r.t, G.FAIR_EVERY_MS - 60_000);
  assert.equal(later.s.race.offer, null, 'not back too soon');
});

test('no fair while a disaster is on', () => {
  const s = { ...farm(2), race: { ...G.newRace(), nextAt: T0 - 1 } };
  const withDisaster = G.fairTick({ ...s, disaster: { kind: 'syrup' } }, T0, []);
  assert.equal(withDisaster.offer, null);
  const ev = [];
  assert.ok(G.fairTick(s, T0, ev).offer);
  assert.deepEqual(ev, [{ type: 'fair' }]);
});

test('race: pays by stars, opens the next level, and the fair comes back later', () => {
  let s = { ...farm(2), gold: 100, race: { ...G.newRace(), offer: { at: T0 } } };
  s = G.acceptRace(s, T0);
  assert.ok(s.race.playing);
  const gold = s.gold;
  s = G.finishRace(s, { won: true, stars: 2, level: 0 }, T0 + 60_000);
  assert.equal(s.race.level, 1);
  assert.equal(s.race.playing, null);
  assert.equal(s.race.nextAt, T0 + 60_000 + G.FAIR_EVERY_MS);
  assert.ok(s.gold > gold);
  assert.equal(s.gold - gold, G.raceReward(s, { won: true, stars: 2 }));
  assert.ok(s.events.some((e) => e.type === 'raceReward' && e.stars === 2));
  // Leaving early: nothing lost, same level.
  const left = G.finishRace({ ...s, race: { ...s.race, playing: { at: T0 } } }, { won: false, stars: 0, level: 1 }, T0);
  assert.equal(left.race.level, 1);
  assert.equal(left.gold, s.gold);
});

test('the race level is saved and loaded', () => {
  const s = { ...farm(2), race: { ...G.newRace(), played: 3, level: 4 } };
  const back = deserialize(serialize(s));
  assert.equal(back.race.level, 4);
  assert.equal(back.race.played, 3);
  assert.equal(back.race.offer, null);
});
