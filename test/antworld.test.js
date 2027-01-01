// Sugar Ants: the world map. Every sneaking level's on it, he can walk to all of it, and it shows how far he's got.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './fake-page.js';
import { fakeCtx } from './fake-ctx.js';
import * as M from '../js/antlab/nestmap.js';
import { MAPS } from '../js/antlab/nestmaps.js';
import { NEST_COUNT, PLACES, WORLD, inPlace, placeLayout, placeOf } from '../js/antlab/world.js';
import { ART } from '../js/antlab/worldart.js';

const page = openPage('ants-lab.html');
const before = await import('../js/antlab/round.js');
// (Won so far: three anthill levels, and the one before the beanstalk.)
const best = []; for (const p of [...before.NESTS.slice(0, 3), before.NESTS[6] - 1]) best[p] = 2;
page.store['sprinkle-ants-lab'] = JSON.stringify({ best });
await import('../js/antlab/main.js');
const { ants } = page.window, { R, nest } = ants, $ = page.$;

test('every sneaking level is in one place, and the Deep Down ones are with their own land', () => {
  assert.equal(NEST_COUNT, MAPS.length);
  assert.deepEqual(PLACES.flatMap((_, i) => inPlace(i)), MAPS.map((_, i) => i));
  MAPS.forEach((_, n) => assert.ok(inPlace(placeOf(n)).includes(n)));
  PLACES.forEach((p, i) => { assert.ok(ART[p.art], p.art); if (p.deep && !p.hole) assert.equal(new Set(inPlace(i).map((n) => MAPS[n].look)).size, 1, p.name); });
  assert.equal(new Set(PLACES.map((p) => p.name)).size, PLACES.length);
});
test('both shapes of map: everything is on it, apart from everything else, and can be tapped', () => {
  const layouts = [WORLD, ...[3, 4, 5, 6].map(placeLayout)];
  for (const L of layouts) for (const q of [L.wide, L.tall]) q.at.forEach(([x, y], i) => {
    assert.ok(x > 60 && x < q.w - 60 && y > 90 && y < q.h - 40, `${x} ${y}`);
    for (const [a, b] of q.at.slice(0, i)) assert.ok(Math.abs(a - x) > 120 || Math.abs(b - y) > 120, `${i}`);
  });
  for (const q of [WORLD.wide, WORLD.tall]) PLACES.forEach((p, i) => assert.equal(q.at[i][1] > q.ground, Boolean(p.deep), p.name));
});
test('drawn in every size, asleep, awake, new and finished', () => {
  for (const [place, n] of [['world', PLACES.length], ...PLACES.map((_, i) => [i, inPlace(i).length])]) for (const open of [true, false]) {
    const m = M.newMap(Array.from({ length: n }, (_, i) => ({ name: 'A Rather Long Name For A Door', stars: open ? i % 4 : 0, of: 3, open, done: open, fresh: open && i === 1, baby: i === 0 })), 0, place);
    for (const [W, H] of [[1200, 750], [740, 340], [390, 800]]) {
      const ctx = Object.assign(fakeCtx(), { measureText: () => ({ width: 80 }) }); M.drawMap(ctx, m, W, H, 1, { hill: '#000000', school: '#000000', mine: '#000000', caves: '#000000', factory: '#000000', palace: '#000000' }); assert.deepEqual(ctx.__bad, []);
      const hit = new Set(); for (let x = 0; x < W; x += 8) for (let y = 0; y < H; y += 8) hit.add(M.doorAt(W, H, x, y, m)); for (let i = 0; i < n; i++) assert.ok(hit.has(i), `${place} ${W}: ${i}`);
    }
  }
});
test('he can walk right along the path with the arrows and back, past places that are asleep', () => {
  const n = PLACES.length, doors = PLACES.map(() => ({ open: false, stars: 0 }));
  for (const L of [WORLD.wide, WORLD.tall]) for (let i = 0; i < n - 1; i++) for (const [from, to] of [[i, i + 1], [i + 1, i]]) {
    const way = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => { const m = M.newMap(doors, from, 'world'); return M.push(m, dx, dy, L) && m.to === to ? m : null; }).find(Boolean);
    assert.ok(way, `${from} to ${to}`);
    for (let k = 0; k < 100 && way.to != null; k++) M.walk(way, 0.1, L);
    assert.equal(way.at, to);
  }
  assert.equal(M.visit(M.newMap(doors, 0, 'world'), 16), false);
});
test('the page: world map, into a place, into a level, and all the way back out', () => {
  const press = (key) => { nest.key({ key, code: key }, true); for (let k = 0; k < 200 && nest.map?.goal != null; k++) page.frame(50); };
  $('levelsBtn').onclick();
  const door = $('levels').children[0]; assert.match(door.innerHTML, /World map/); assert.match(door.innerHTML, new RegExp(`${NEST_COUNT} .* ${PLACES.length} places`)); door.onclick(); page.frame();
  assert.equal(nest.map.place, 'world'); assert.equal($('intro').hidden, true); assert.equal($('mapBack').hidden, false); assert.match($('mapBack').textContent, /Levels/);
  // (He's won the first three anthill ones, and everything up to the beanstalk but not the next place along.)
  const d = nest.map.doors; assert.equal(nest.map.at, 1, 'he starts at the furthest place'); assert.deepEqual(d.slice(0, 3).map((q) => q.open), [true, true, false]);
  assert.equal(d[0].stars, 6); assert.equal(d[0].of, 18); assert.equal(d[0].done, false); assert.ok(d.every((q) => !q.fresh), 'nothing is new the first time');
  nest.map.at = 2; press(' '); assert.equal(nest.map.place, 'world'); assert.match($('status').textContent, /asleep! Beat level 148 first/);
  nest.map.at = 0; press(' '); assert.equal(nest.map.place, 0); assert.match($('mapBack').textContent, /World map/); assert.match(nest.map.doors[1].name, /^118\. The Ant School/);
  press('Escape'); assert.equal(nest.map.place, 'world'); assert.equal(nest.map.at, 0);
  nest.map.at = 1; press(' '); assert.equal(nest.map.place, 1); press(' '); assert.equal(nest.map, null); assert.match($('lvlName').textContent, /^134\. /); assert.equal($('mapBack').hidden, true);
  // The last one in the Bee Vault: winning it offers the map.
  nest.start(null, '137', 9); ants.start(R.NESTS[9]); ants.nestWon({ stars: 3, caught: 0, cubes: 1, allCubes: 2, secs: 60 });
  assert.equal($('mapBtn').hidden, false); $('mapBtn').onclick(); assert.equal(nest.map.place, 1); assert.equal(nest.map.at, 3); assert.equal(nest.map.doors[3].stars, 3);
  $('mapBack').onclick(); $('mapBack').onclick(); assert.equal(nest.on, false); assert.equal($('intro').hidden, false); assert.equal($('mapBack').hidden, true);
  // Somewhere new wakes up, and says so once.
  $('levelsBtn').onclick(); ants.best(R.opensAfter(R.NESTS[10]), 1);
  $('levels').children[0].onclick(); assert.equal(nest.map.doors[2].open, true); assert.equal(nest.map.doors[2].fresh, true); page.frame();
  $('mapBack').onclick(); $('levels').children[0].onclick(); assert.equal(nest.map.doors[2].fresh, false);
  assert.deepEqual($('field').getContext('2d').__bad, []);
});
