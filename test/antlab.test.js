import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { createScene, drawAnt, drawTower, gumdrop } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

/** Run the current wave to its end (or give up), collecting events. */
function runWave(s, max = 600) {
  const ev = [];
  for (let t = 0; t < max && s.phase === 'wave'; t += 1 / 30) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  return ev;
}
/** Grass tiles next to the path, best first (most path within a tower's reach). */
function bestSpots(s, range = 100) {
  const spots = [];
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if (!R.canBuildHere(s, c, r)) continue;
    const n = s.path.cells.filter(([pc, pr]) => Math.hypot((pc - c) * R.TILE, (pr - r) * R.TILE) <= range).length;
    spots.push({ c, r, n });
  }
  return spots.sort((a, b) => b.n - a.n);
}

test('every level: a path from the anthill to the basket, on the board, in straight runs', () => {
  for (const [i, L] of R.LEVELS.entries()) {
    for (const tall of [false, true]) {
      const s = R.newRound(i, { tall });
      assert.equal(s.cols * s.rows, R.COLS * R.ROWS);
      for (const [c, r] of s.path.cells) assert.ok(c >= 0 && r >= 0 && c < s.cols && r < s.rows, `${L.name} ${c},${r}`);
      for (const rt of s.path.routes) {
        // Each cell is one step from the last (no jumps, no diagonals).
        for (let k = 1; k < rt.cells.length; k++) {
          const [a, b] = [rt.cells[k - 1], rt.cells[k]];
          assert.equal(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), 1, L.name);
        }
        assert.ok(rt.length > 600, `${L.name}: a decent walk`);
        // Every route ends at the one basket.
        const end = rt.points[rt.points.length - 1];
        assert.deepEqual([end.x, end.y], [s.basket.x, s.basket.y], L.name);
      }
      assert.equal(s.candies, R.CANDIES);
      assert.equal(s.phase, 'build');
      // Plenty of grass to build on.
      assert.ok(bestSpots(s).filter((p) => p.n > 0).length >= 20);
    }
  }
});

test('forking levels: ants take turns down the routes (or the one a wave names), there and back', () => {
  const forks = R.LEVELS.map((L, i) => [L, i]).filter(([L]) => R.routesOf(L).length > 1);
  assert.ok(forks.length >= 5, 'five levels with forks or more anthills');
  assert.ok(R.LEVELS.some((L) => new Set(R.routesOf(L).map((p) => p[0].join())).size > 1), 'a level with two anthills');
  const s = R.newRound(6); // Three Ways
  assert.equal(s.path.routes.length, 3);
  R.sendWave(s);
  const seen = [];
  for (let i = 0; i < 4000 && s.phase === 'wave'; i++) {
    R.step(s, 1 / 30);
    for (const e of R.takeEvents(s)) if (e.type === 'spawn') seen.push(e.route);
  }
  assert.deepEqual(seen.slice(0, 6), [0, 1, 2, 0, 1, 2]);
  assert.ok(s.stolen > 0, 'they still get home with no towers');
  // A wave can send its Queen down one route.
  const q = R.newRound(7);
  q.wave = q.waves - 1;
  R.sendWave(q);
  assert.deepEqual(q.queue.filter((e) => e.kind === 'queen').map((e) => e.route), [0, 1]);
  // Each ant is drawn along its own route.
  const a = { d: 100, route: 1 };
  assert.deepEqual(R.antAt(q, a), R.pointAt(q, 100, 1));
  assert.notDeepEqual(R.pointAt(q, 100, 1), R.pointAt(q, 100, 0));
});

test('build on grass only, if you can afford it; upgrade twice; sell for most of it back', () => {
  const s = R.newRound(0);
  const [pc, pr] = s.path.cells[3];
  assert.equal(R.build(s, 'lollipop', pc, pr), false, 'not on the path');
  const spot = bestSpots(s)[0];
  const sugar = s.sugar;
  const t = R.build(s, 'lollipop', spot.c, spot.r);
  assert.ok(t);
  assert.equal(s.sugar, sugar - R.TOWERS.lollipop.cost);
  assert.equal(R.build(s, 'fan', spot.c, spot.r), false, 'one tower a tile');
  s.sugar = 1000;
  assert.ok(R.upgrade(s, t));
  assert.ok(R.upgrade(s, t));
  assert.equal(t.level, 3);
  assert.equal(R.upgrade(s, t), false, 'top level');
  assert.equal(t.spent, R.TOWERS.lollipop.cost * (1 + 2 + 3));
  const before = s.sugar;
  assert.equal(R.sell(s, t), Math.floor(t.spent * R.SELL_BACK));
  assert.equal(s.sugar, before + Math.floor(t.spent * R.SELL_BACK));
  assert.equal(s.towers.length, 0);
  s.sugar = 3;
  assert.equal(R.build(s, 'lollipop', spot.c, spot.r), false, 'too poor');
  // Upgrades really are better.
  const a = R.towerStats('lollipop', 1), b = R.towerStats('lollipop', 3);
  assert.ok(b.dmg > a.dmg && b.range > a.range && b.every < a.every);
  assert.ok(R.towerStats('caramel', 3).slow < R.towerStats('caramel', 1).slow);
});

test('with no towers, the ants walk to the basket, grab candies and carry them home', () => {
  const s = R.newRound(0);
  assert.ok(R.sendWave(s));
  assert.equal(R.sendWave(s), false, 'one wave at a time');
  const ev = runWave(s);
  assert.ok(ev.some((e) => e.type === 'grab'));
  assert.ok(ev.some((e) => e.type === 'stolen'));
  assert.equal(s.stolen, R.LEVELS[0].waves[0][0][1]);
  assert.equal(s.candies, R.CANDIES - s.stolen);
  assert.equal(s.phase, 'build', 'on to the next wave');
});

test('if they carry off every candy, you lose (stars 0)', () => {
  const s = R.newRound(0);
  for (let i = 0; i < 6 && s.phase === 'build'; i++) { R.sendWave(s); runWave(s); }
  assert.equal(s.phase, 'lost');
  assert.equal(s.why, 'stolen');
  assert.equal(s.stolen, R.CANDIES);
  assert.equal(R.summary(s).stars, 0);
});

test('a lollipop tower pops ants and earns sugar; a wave bonus at the end', () => {
  const s = R.newRound(0);
  for (const spot of bestSpots(s).slice(0, 3)) R.build(s, 'lollipop', spot.c, spot.r);
  const sugar = s.sugar;
  R.sendWave(s);
  const ev = runWave(s);
  const pops = ev.filter((e) => e.type === 'pop');
  assert.ok(pops.length >= 4, `popped ${pops.length}`);
  const bonus = ev.find((e) => e.type === 'waveDone').sugar;
  assert.equal(s.sugar, sugar + pops.reduce((a, e) => a + e.sugar, 0) + bonus);
  assert.equal(s.shots.length, 0, 'no shots left hanging in the air');
});

test('popping an ant carrying a candy puts the candy back in the basket', () => {
  const s = R.newRound(0);
  R.sendWave(s);
  // Let the first ant reach the basket and grab one.
  let ev = [];
  while (!ev.some((e) => e.type === 'grab')) { R.step(s, 1 / 30); ev = R.takeEvents(s); }
  assert.equal(s.candies, R.CANDIES - 1);
  // Build a big tower right next to it.
  const carrier = s.ants.find((a) => a.carry);
  const p = R.antAt(s, carrier);
  const [c, r] = R.cellAt(p.x, p.y);
  s.sugar = 1000;
  const spot = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].find(([x, y]) => R.canBuildHere(s, x, y));
  const t = R.build(s, 'lollipop', ...spot);
  R.upgrade(s, t); R.upgrade(s, t);
  carrier.hp = 1;
  ev = [];
  for (let i = 0; i < 120 && s.ants.includes(carrier); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.ok(ev.some((e) => e.type === 'saved'));
  assert.equal(s.candies, R.CANDIES);
});

test('caramel slows ants; a fan blows them back the way they came', () => {
  const s = R.newRound(0);
  const p = R.pointAt(s, 200);
  const [c, r] = R.cellAt(p.x, p.y);
  const spot = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]].find(([x, y]) => R.canBuildHere(s, x, y));
  R.build(s, 'caramel', ...spot);
  s.ants.push({ id: 1, kind: 'worker', hp: 99, max: 99, d: 190, dir: 1, carry: 0, slow: 1, hit: 0, blown: 0, wob: 0 });
  s.phase = 'wave';
  R.step(s, 0.5);
  assert.ok(s.ants[0].slow < 1, 'sticky');
  assert.ok(s.ants[0].d - 190 < R.ANTS.worker.speed * 0.5 * 0.75, 'and slow');
  // A fan instead.
  const f = R.newRound(0);
  R.build(f, 'fan', ...spot);
  f.ants.push({ id: 2, kind: 'worker', hp: 99, max: 99, d: 200, dir: 1, carry: 0, slow: 1, hit: 0, blown: 0, wob: 0 });
  f.phase = 'wave';
  R.step(f, 0.25);
  assert.ok(f.ants[0].d < 200, 'blown back');
  const ev = R.takeEvents(f);
  assert.ok(ev.some((e) => e.type === 'gust'));
});

test('a soda fizzer splashes a group', () => {
  const s = R.newRound(0);
  const p = R.pointAt(s, 300);
  const [c, r] = R.cellAt(p.x, p.y);
  const spot = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]].find(([x, y]) => R.canBuildHere(s, x, y));
  R.build(s, 'fizzer', ...spot);
  for (let i = 0; i < 4; i++) s.ants.push({ id: 10 + i, kind: 'worker', hp: 99, max: 99, d: 296 + i * 3, dir: 1, carry: 0, slow: 1, hit: 0, blown: 0, wob: 0 });
  s.phase = 'wave';
  s.queue = [{ kind: 'worker', at: 1e9 }];
  const ev = [];
  for (let i = 0; i < 40; i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  const fizz = ev.find((e) => e.type === 'fizz');
  assert.ok(fizz);
  assert.ok(fizz.n >= 3, `splashed ${fizz.n}`);
});

test('no ant can be held still forever (fans and caramel together)', () => {
  // Fans and caramel all along the path, at the top level; every wave still ends.
  const s = R.newRound(3);
  s.sugar = 1e6;
  bestSpots(s).slice(0, 40).forEach((p, i) => { const t = R.build(s, i % 2 ? 'fan' : 'caramel', p.c, p.r); R.upgrade(s, t); R.upgrade(s, t); });
  s.wave = 7; // straight to the Queen's wave
  R.sendWave(s);
  runWave(s, 900);
  assert.notEqual(s.phase, 'wave', 'the wave finished');
});

test('a sensible player wins the first level with every candy; later waves have tougher ants', () => {
  const s = R.newRound(0);
  const mixes = ['lollipop', 'lollipop', 'caramel', 'fizzer', 'lollipop', 'fan'];
  while (s.phase === 'build') {
    for (const spot of bestSpots(s)) {
      const kind = mixes[s.towers.length % mixes.length];
      if (s.sugar < R.TOWERS[kind].cost) break;
      R.build(s, kind, spot.c, spot.r);
    }
    R.sendWave(s);
    runWave(s);
  }
  assert.equal(s.phase, 'won');
  assert.equal(R.summary(s).stars, 3);
  const a = R.newRound(3);
  const hp1 = R.antHp(a, 'worker');
  a.wave = 5;
  assert.ok(R.antHp(a, 'worker') > hp1);
  assert.ok(R.antHp(R.newRound(3), 'worker') > R.antHp(R.newRound(0), 'worker'));
});

test('the scene draws everything cleanly', () => {
  const scene = createScene();
  const ctx = fakeCtx();
  for (const [li, tall] of [[0, false], [3, true]]) {
    const s = R.newRound(li, { tall });
    s.sugar = 1000;
    bestSpots(s).slice(0, 8).forEach((p, i) => { const t = R.build(s, R.TOWER_KINDS[i % 4], p.c, p.r); if (i > 3) R.upgrade(s, t); });
    scene.picked = 'fizzer';
    scene.hover = { c: 0, r: 0 };
    scene.selected = s.towers[0];
    for (const [W, H] of [[1280, 760], [390, 844], [2400, 900]]) scene.draw(ctx, s, W, H, 1000);
    s.wave = s.waves - 1;
    R.sendWave(s);
    for (let k = 0; k < 600; k++) {
      R.step(s, 1 / 30);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 30);
      if (k % 5 === 0) scene.draw(ctx, s, 1280, 760, k * 33);
    }
    scene.hover = { c: -5, r: 99 };
    scene.draw(ctx, s, 1280, 760, 1);
  }
  for (const kind of Object.keys(R.ANTS)) drawAnt(ctx, 0, 0, 1, R.ANTS[kind].r, kind, 1, { carry: 3, hit: 1, id: 2 });
  for (const kind of R.TOWER_KINDS) for (const level of [1, 2, 3]) drawTower(ctx, kind, 0, 0, 56, 1, { level, recoil: 0.2 });
  gumdrop(ctx, 0, 0, 5, '#ff6f9c');
  assert.deepEqual(ctx.__bad, []);
});
