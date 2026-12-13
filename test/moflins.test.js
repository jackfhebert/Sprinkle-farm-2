// Moflins: fluffy furballs that wander the farm and double nearby harvests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/game/moflins.js';
import * as G from '../js/game/rules.js';
import { serialize, deserialize } from '../js/game/save.js';

const T0 = new Date(2026, 0, 5, 9).getTime();
function seeded(n) {
  return () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
}
const square = (n) => new Set(Array.from({ length: n * n }, (_, i) => `${i % n},${Math.floor(i / n)}`));

test('a farm gets a moflin straight away and one per island after, two of each colour', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 20].map(M.moflinsEarned), [0, 1, 2, 3, 4, 5, 6, 7, 8, 8]);
  assert.equal(M.MOFLIN_COLORS.length, 4);
  assert.equal(new Set(M.MOFLIN_COLORS).size, 4);
  assert.equal(M.MOFLIN_PER_COLOR, 2);
  assert.deepEqual([0, 1, 4, 7].map(M.moflinColor), ['silver', 'gold', 'silver', 'blue']);
});

test('a crop counts as near a moflin within its range', () => {
  const ms = [{ color: 'pink', x: 5, y: 5 }];
  assert.equal(M.moflinNear(ms, 5, 5).color, 'pink');
  assert.ok(M.moflinNear(ms, 5 + M.MOFLIN_RANGE, 5));
  assert.equal(M.moflinNear(ms, 5 + M.MOFLIN_RANGE + 1, 5), null);
  assert.equal(M.moflinNear(ms, 5 + M.MOFLIN_RANGE, 5 + M.MOFLIN_RANGE), null, 'not past the corner');
  assert.equal(M.moflinNear([], 0, 0), null);
  assert.equal(M.moflinNear(undefined, 0, 0), null);
});

test('moflins arrive once each, then shuffle about, one tile at a time, never off land', () => {
  const land = square(4);
  const rng = seeded(7);
  let ms = [];
  let r = M.moveMoflins(ms, land, 2, 0, T0, rng);
  assert.deepEqual(r.arrived, ['silver', 'gold']);
  ms = r.moflins;
  r = M.moveMoflins(ms, land, 2, 1, T0, rng);
  assert.deepEqual(r.arrived, [], 'no one arrives twice');
  r = M.moveMoflins(ms, land, 4, 1, T0, rng);
  assert.deepEqual(r.arrived, ['pink', 'blue']);
  ms = r.moflins;
  const moves = new Map();
  for (let clock = 2; clock < 2000; clock++) {
    const before = ms;
    ({ moflins: ms } = M.moveMoflins(ms, land, 4, clock, T0 + clock * 100, rng));
    assert.equal(ms.length, 4);
    ms.forEach((m, i) => {
      assert.ok(land.has(`${m.x},${m.y}`), 'on land');
      const d = Math.abs(m.x - before[i].x) + Math.abs(m.y - before[i].y);
      assert.ok(d <= 1, 'one step at a time');
      if (d) moves.set(m.color, (moves.get(m.color) ?? 0) + 1);
    });
  }
  for (const c of M.MOFLIN_COLORS) {
    const n = moves.get(c);
    assert.ok(n > 2000 / M.MOFLIN_STEP[1] - 5 && n <= 2000 / M.MOFLIN_STEP[0] + 1, `${c} moved ${n} times`);
  }
  // Stuck on a single tile: stays put.
  const one = M.moveMoflins([{ color: 'gold', x: 0, y: 0, next: 0 }], new Set(['0,0']), 3, 5, T0, rng);
  assert.deepEqual([one.moflins[0].x, one.moflins[0].y], [0, 0]);
});

test('crops near a moflin are worth ×2, for the player and helpers alike', () => {
  const plain = () => 0.99; // never golden
  let s = { ...G.newGame(), gold: 1e9 };
  s = G.clickTile(G.clickTile(s, 0, 0, T0, plain), 0, 0, T0, plain);
  const far = G.clickTile({ ...s, moflins: [{ color: 'blue', x: 40, y: 40 }] }, 0, 0, T0 + G.GROW_MS);
  const near = G.clickTile({ ...s, moflins: [{ color: 'blue', x: 1, y: 1 }] }, 0, 0, T0 + G.GROW_MS);
  const paid = (x) => x.gold - s.gold;
  assert.ok(paid(far) > 0);
  assert.equal(paid(near), paid(far) * M.MOFLIN_MULT);
  const ev = near.events.find((e) => e.type === 'harvest');
  assert.equal(ev.moflin, 'blue');
  assert.equal(far.events.find((e) => e.type === 'harvest').moflin, null);
  // Helpers go through the same harvest.
  let h = { ...G.buyHelper({ ...G.newGame(), gold: 1e9 }), events: [] };
  const run = (st) => {
    let total = 0;
    for (let i = 0; i < 4000; i++) {
      st = G.tick(st, T0 + i * G.TICK_MS, plain);
      total += st.events.filter((e) => e.type === 'harvest' && e.by === 'helper' && e.moflin).length;
    }
    return total;
  };
  // Keep a moflin pinned in the middle of the little starting island.
  const pinned = { color: 'gold', x: 1, y: 1, px: 1, py: 1, movedAt: 0, next: Infinity };
  assert.ok(run({ ...h, moflins: [pinned] }) > 0, 'helpers got the bonus');
});

test('a new farm gets a moflin, and reaching island 2 another (with an event), only once; loading a save brings no repeat', () => {
  let s = G.tick({ ...G.newGame(), events: [] }, T0, () => 0.99);
  assert.deepEqual(s.events.filter((e) => e.type === 'moflin'), [{ type: 'moflin', colors: ['silver'] }]);
  s = { ...s, gold: 1e300 };
  while (G.islandIndex(s) < 2) s = G.buyLand({ ...s, gold: 1e300 });
  s = G.tick({ ...s, events: [] }, T0, () => 0.99);
  assert.equal(s.moflins.length, 2);
  assert.deepEqual(s.events.filter((e) => e.type === 'moflin'), [{ type: 'moflin', colors: ['gold'] }]);
  s = G.tick({ ...s, events: [] }, T0 + G.TICK_MS, () => 0.99);
  assert.equal(s.events.filter((e) => e.type === 'moflin').length, 0);
  const back = deserialize(serialize(s, T0));
  assert.deepEqual(back.moflins.map((m) => [m.color, m.x, m.y]), s.moflins.map((m) => [m.color, m.x, m.y]));
  const after = G.tick({ ...back, events: [] }, T0 + 2 * G.TICK_MS, () => 0.99);
  assert.equal(after.events.filter((e) => e.type === 'moflin').length, 0, 'no second welcome');
});

test('a far-along farm from before moflins gets all eight at once', () => {
  let s = { ...G.newGame(), gold: 1e300 };
  while (G.islandIndex(s) < 8 && !G.farmComplete(s)) s = G.buyLand({ ...s, gold: 1e300 });
  const old = JSON.parse(serialize(s, T0));
  delete old.moflins;
  const back = deserialize(JSON.stringify(old));
  assert.deepEqual(back.moflins, []);
  const t = G.tick({ ...back, events: [] }, T0, () => 0.5);
  assert.deepEqual(t.events.find((e) => e.type === 'moflin').colors, [...M.MOFLIN_COLORS, ...M.MOFLIN_COLORS]);
  // An old farm that already had its four gets the other four.
  const four = G.tick({ ...back, moflins: t.moflins.slice(0, 4), events: [] }, T0, () => 0.5);
  assert.deepEqual(four.events.find((e) => e.type === 'moflin').colors, [...M.MOFLIN_COLORS]);
});

test('a bad save never brings back junk moflins', () => {
  const s = G.newGame();
  const data = JSON.parse(serialize(s, T0));
  data.moflins = [['pink', 0, 0], ['pink', 1, 1], ['pink', 1, 0], ['purple', 1, 1], ['gold', 99, 99], ['blue', 0.5, 0], 'x', null];
  const back = deserialize(JSON.stringify(data));
  assert.deepEqual(back.moflins.map((m) => [m.color, m.x, m.y]), [['pink', 0, 0], ['pink', 1, 1]], 'two of a colour at most');
});
