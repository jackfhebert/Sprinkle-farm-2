import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { TOY_HELPERS } from '../js/antlab/toys.js';
import { DROP_HELPERS } from '../js/antlab/bazaar.js';
import { PAPER_HELPERS } from '../js/antlab/paper.js';
import { DREAM_HELPERS } from '../js/antlab/dream.js';
import { SONG_HELPERS } from '../js/antlab/song.js';
import { FEAST_HELPERS } from '../js/antlab/picnic.js';
import { createScene, drawAnt, drawRock, drawTower, gumdrop } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

/** Lift a level's tower limits, to test one tower kind anywhere. */
const anyTower = (s) => { s.level = { ...s.level, only: undefined, most: undefined, top: undefined }; return s; };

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
    if (L.pod) continue; // (up in the sky there's no path at all: antpod.test.js)
    for (const [tall, seed] of [[false], [true], [false, 11], [true, 12], [false, 13], [false, 14]]) {
      const s = R.newRound(i, { tall, seed });
      assert.equal(s.cols * s.rows, L.size ? L.size[0] * L.size[1] : R.COLS * R.ROWS);
      for (const [c, r] of s.path.cells) assert.ok(c >= 0 && r >= 0 && c < s.cols && r < s.rows, `${L.name} ${c},${r}`);
      for (const rt of s.path.routes) {
        // Each cell is one step from the last (no jumps, no diagonals; curvy and honeycomb paths: antlayout.test.js).
        if (!L.curvy && !L.hex) for (let k = 1; k < rt.cells.length; k++) {
          const [a, b] = [rt.cells[k - 1], rt.cells[k]];
          assert.equal(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), 1, L.name);
        }
        assert.ok(rt.length > (L.sea ? 300 : L.layers ? 440 : L.open || L.song || L.feast ? 500 : 600), `${L.name}: a decent walk`);
        // Every route ends at a basket (most levels have just the one).
        const end = rt.points[rt.points.length - 1];
        assert.ok(L.barge || s.baskets.some((b) => b.x === end.x && b.y === end.y), L.name); // (a barge sails about)
      }
      assert.equal(s.candies + (s.held ?? 0), L.extra && L.raid ? Math.max(R.CANDIES, L.goal) : R.CANDIES); // (playing the other side, there's enough for everybody to carry)
      assert.equal(s.phase, L.raid ? 'plan' : 'build');
      // Plenty of grass to build on.
      if (!L.noBuild && !L.raid && !L.rings && !L.cake) assert.ok(bestSpots(s).filter((p) => p.n > 0).length >= (L.fall ? 8 : L.zone || L.chairs ? 10 : 20), L.name);
    }
  }
});

test('rocks: on the grass, never on every inside corner, and nothing builds on them', () => {
  // The inside corner of each turn of the path: the best tower spots.
  const corners = (s) => {
    const out = new Set();
    for (const rt of s.path.routes) {
      for (let i = 1; i < rt.cells.length - 1; i++) {
        const [p, c, n] = [rt.cells[i - 1], rt.cells[i], rt.cells[i + 1]];
        if (p[0] === n[0] || p[1] === n[1]) continue;
        const k = `${p[0] + n[0] - c[0]},${p[1] + n[1] - c[1]}`;
        if (!s.path.keys.has(k) && p[0] + n[0] - c[0] >= 0 && p[1] + n[1] - c[1] >= 0 && p[0] + n[0] - c[0] < s.cols && p[1] + n[1] - c[1] < s.rows) out.add(k);
      }
    }
    return out;
  };
  let blockedSome = 0;
  for (const [i, L] of R.LEVELS.entries()) {
    if (L.rings) continue; // (no ground to put them on)
    for (let seed = 1; seed <= 20; seed++) {
      const s = R.newRound(i, { seed, tall: seed % 2 === 0 });
      // (Upgrade Only: a tower already built moves a rock away)
      const want = L.open ? L.things.length : R.ROCKS[i] ?? R.ROCKS.at(-1); // (open ground has its own tall things)
      assert.ok(s.rockList.length <= want && s.rockList.length >= (L.toy || L.drop || L.paper || L.dream || L.pod || L.song || L.feast ? 0 : want) - (L.prebuilt ?? L.towers ?? []).length, `${L.name} seed ${seed}`);
      const cs = corners(s);
      let onCorner = 0;
      for (const [c, r] of s.rockList) {
        const k = `${c},${r}`;
        assert.ok(c >= 0 && r >= 0 && c < s.cols && r < s.rows, L.name);
        assert.ok(!s.path.keys.has(k), `${L.name}: no rock on the path`);
        assert.equal(R.canBuildHere(s, c, r), false);
        assert.equal(R.build(s, 'lollipop', c, r), false, 'nothing builds on a rock');
        if (cs.has(k)) onCorner++;
      }
      if (cs.size) assert.ok(onCorner < cs.size, `${L.name}: some inside corners stay free`); // (the conveyor belt is straight)
      if (onCorner) blockedSome++;
    }
  }
  assert.ok(blockedSome > 100, 'rocks usually take some inside corners');
});

test('layouts: the same seed gives the same layout; new seeds mirror it and move the rocks', () => {
  const key = (s) => JSON.stringify([s.flipX, s.flipY, s.rockList, s.path.routes.map((rt) => rt.cells)]);
  assert.equal(key(R.newRound(4, { seed: 99 })), key(R.newRound(4, { seed: 99 })));
  assert.equal(key(R.newRound(4)), key(R.newRound(4)), 'no seed: the level as drawn');
  assert.equal(R.newRound(4).flipX, false);
  const layouts = new Set(), flips = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const s = R.newRound(0, { seed });
    layouts.add(key(s));
    flips.add(`${s.flipX},${s.flipY}`);
  }
  assert.ok(layouts.size > 20, 'lots of different layouts');
  assert.equal(flips.size, 4, 'every way of mirroring turns up');
  // Mirrored left to right: the anthill is on the other side.
  const a = R.newRound(0, { flipX: false }), b = R.newRound(0, { flipX: true });
  assert.equal(b.hill.x, a.W - a.hill.x);
  assert.equal(b.basket.y, a.basket.y);
});

test('forking levels: each ant picks a route at random (or the one a wave names), there and back', () => {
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
  for (const r of [0, 1, 2]) assert.ok(seen.includes(r), `someone takes route ${r}`);
  assert.notDeepEqual(seen.slice(0, 6), [0, 1, 2, 0, 1, 2], 'not just taking turns');
  assert.ok(s.stolen > 0, 'they still get home with no towers');
  // Different games split differently: sometimes most go one way, sometimes the other.
  const shares = [];
  for (let seed = 1; seed <= 12; seed++) {
    const g = R.newRound(4, { seed }); // The Fork
    R.sendWave(g);
    const n = [0, 0];
    for (let i = 0; i < 4000 && g.phase === 'wave' && g.queue.length; i++) { R.step(g, 1 / 30); for (const e of R.takeEvents(g)) if (e.type === 'spawn') n[e.route]++; }
    shares.push(n[0] / (n[0] + n[1]));
  }
  assert.ok(Math.min(...shares) < 0.45 && Math.max(...shares) > 0.55, `the splits vary: ${shares.map((x) => x.toFixed(2))}`);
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
  // It drops the candy where it was (nobody else is about, so it stays there).
  const drop = ev.find((e) => e.type === 'loose');
  assert.ok(drop);
  assert.equal(s.candies + s.stolen + s.loose.reduce((n, l) => n + l.n, 0) + s.ants.reduce((n, a) => n + a.carry, 0), R.CANDIES);
});

test('dropped candy: the next ant takes it on home from there; leftovers roll back to the basket', () => {
  const s = R.newRound(0);
  R.sendWave(s);
  s.queue = [];
  const ant = (d) => ({ id: 900 + d, kind: 'worker', hp: 50, max: 50, d, dir: 1, route: 0, carry: 0, slow: 1, hit: 0, blown: 0, wob: 0, bites: 0, chew: null, rest: 0, shield: 0, age: 0 });
  const p = R.pointAt(s, 300);
  s.candies -= 2;
  s.loose = [{ id: 1, x: p.x, y: p.y, n: 1 }];
  const next = ant(180);
  s.ants = [next];
  let ev = [];
  for (let i = 0; i < 400 && !next.carry; i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.ok(ev.some((e) => e.type === 'relay'));
  assert.equal(next.carry, 1);
  assert.equal(next.dir, -1, 'and it turns for home without going to the basket');
  assert.ok(next.d < 320);
  assert.equal(s.loose.length, 0);
  // Another one, with nobody left to fetch it: back to the basket when the wave's over.
  s.loose = [{ id: 2, x: p.x, y: p.y + 400, n: 1 }];
  s.ants = [];
  R.step(s, 1 / 30); ev = R.takeEvents(s);
  assert.ok(ev.some((e) => e.type === 'saved'));
  assert.equal(s.loose.length, 0);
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
  const f = anyTower(R.newRound(0));
  R.build(f, 'fan', ...spot);
  f.ants.push({ id: 2, kind: 'worker', hp: 99, max: 99, d: 200, dir: 1, carry: 0, slow: 1, hit: 0, blown: 0, wob: 0 });
  f.phase = 'wave';
  R.step(f, 0.25);
  assert.ok(f.ants[0].d < 200, 'blown back');
  const ev = R.takeEvents(f);
  assert.ok(ev.some((e) => e.type === 'gust'));
});

test('a soda fizzer splashes a group', () => {
  const s = anyTower(R.newRound(0));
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

/** An ant to put on the board by hand. */
const ant = (o) => ({ id: 1000 + Math.floor(Math.random() * 1e6), kind: 'worker', hp: 99, max: 99, d: 0, dir: 1, route: 0, carry: 0, slow: 1, hit: 0, blown: 0, wob: 0, bites: 0, chew: null, rest: 0, ...o });
/** The board tile beside the path at cell i of the first route, and the path distance there. */
function beside(s, i) {
  const [c, r] = s.path.routes[0].cells[i];
  const spot = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]].find(([x, y]) => R.canBuildHere(s, x, y));
  return { spot, d: i * R.TILE };
}

test('fire ants stop beside a tower and chew it down a level, then eat a level 1 tower up', () => {
  const s = R.newRound(0);
  s.sugar = 1000;
  const { spot, d } = beside(s, 3);
  const t = R.build(s, 'caramel', ...spot); // caramel doesn't hurt, so the ants live
  R.upgrade(s, t);
  s.phase = 'wave';
  s.queue = [{ kind: 'worker', at: 1e9 }];
  const a = ant({ kind: 'fire', d: d - 6, bites: 1 });
  s.ants.push(a);
  let ev = [];
  for (let i = 0; i < 20; i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.ok(ev.some((e) => e.type === 'chew'));
  assert.ok(a.chew, 'chewing');
  const at = a.d;
  R.step(s, 1);
  assert.equal(a.d, at, 'stands still to chew');
  for (let i = 0; i < 4 * 30; i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.ok(ev.some((e) => e.type === 'chomp'));
  assert.equal(t.level, 1);
  assert.equal(t.spent, R.TOWERS.caramel.cost, 'sells for a level 1 tower now');
  assert.equal(a.bites, 0);
  assert.ok(a.d > at, 'and walks on');
  // Another one eats it up.
  const b = ant({ kind: 'fire', d: d - 6, bites: 1 });
  s.ants.push(b);
  ev = [];
  for (let i = 0; i < 6 * 30; i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.ok(ev.some((e) => e.type === 'eaten'));
  assert.ok(!s.towers.includes(t));
  assert.equal(s.stats.eaten, 1);
  // Ordinary ants never chew.
  const w = R.newRound(0);
  R.build(w, 'caramel', ...spot);
  w.phase = 'wave'; w.queue = [{ kind: 'worker', at: 1e9 }];
  w.ants.push(ant({ d: d - 6 }));
  for (let i = 0; i < 60; i++) R.step(w, 1 / 30);
  assert.ok(R.takeEvents(w).every((e) => e.type !== 'chew'));
});

test('a fan blows a chewing fire ant away, and towers shoot the chewer first', () => {
  const s = anyTower(R.newRound(0));
  const { spot, d } = beside(s, 3);
  const fan = R.build(s, 'fan', ...spot);
  s.phase = 'wave'; s.queue = [{ kind: 'worker', at: 1e9 }];
  const a = ant({ kind: 'fire', d: d - 2, bites: 1 });
  s.ants.push(a);
  const ev = [];
  for (let i = 0; i < 90 && !ev.some((e) => e.type === 'gust'); i++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.ok(ev.some((e) => e.type === 'chew') && ev.some((e) => e.type === 'gust'));
  assert.equal(a.chew, null);
  assert.ok(!ev.some((e) => e.type === 'eaten' || e.type === 'chomp'), 'blown away mid-bite');
  assert.ok(s.towers.includes(fan));
  assert.equal(fan.chewer, null);
  // A lollipop picks the chewing ant over one further along.
  const l = R.newRound(0);
  const { spot: sp2, d: d2 } = beside(l, 4);
  R.build(l, 'caramel', ...sp2);
  const [c, r] = sp2;
  const lol = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1], [c + 1, r + 1], [c - 1, r - 1]].find(([x, y]) => R.canBuildHere(l, x, y));
  R.build(l, 'lollipop', ...lol);
  l.phase = 'wave'; l.queue = [{ kind: 'worker', at: 1e9 }];
  const chewer = ant({ kind: 'fire', d: d2 - 2, bites: 1 });
  const ahead = ant({ d: d2 + 30, dir: 1 });
  l.ants.push(chewer, ahead);
  for (let i = 0; i < 30; i++) R.step(l, 1 / 30);
  assert.ok(chewer.chew);
  for (let i = 0; i < 45; i++) R.step(l, 1 / 30);
  assert.ok(chewer.hp < chewer.max, 'the chewer got hit');
  assert.equal(ahead.hp, ahead.max, 'not the other one');
});

test('pop lots in one spot and clever ants dig a tunnel round it; underground they cannot be hit', () => {
  const i = R.LEVELS.findIndex((L) => L.dig && !L.paths);
  assert.ok(i >= 0, 'a single-path level that digs');
  const s = R.newRound(i);
  s.sugar = 1000;
  const { spot, d } = beside(s, 8);
  const t = R.build(s, 'lollipop', ...spot);
  R.upgrade(s, t); R.upgrade(s, t);
  s.phase = 'wave'; s.queue = [{ kind: 'worker', at: 1e9 }];
  const ev = [];
  for (let n = 0; n < R.DIG_AFTER; n++) {
    s.ants.push(ant({ hp: 1, max: 1, d }));
    for (let k = 0; k < 30 && s.ants.length; k++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  }
  const dug = ev.find((e) => e.type === 'dig');
  assert.ok(dug, 'they dug');
  assert.equal(s.tunnels.length, 1);
  assert.equal(s.path.routes.length, 2);
  const rt = s.path.routes[1];
  assert.ok(rt.under[0] < d && rt.under[1] > d - 1, 'the tunnel goes under the busy spot');
  // The next ant takes the tunnel (route 0 has had lots of pops).
  s.queue = [{ kind: 'worker', at: 0 }];
  s.waveT = 0;
  R.step(s, 1 / 30);
  assert.equal(s.ants.at(-1).route, 1);
  // Underground: the tower can't reach it.
  const u = ant({ route: 1, d: (rt.under[0] + rt.under[1]) / 2, hp: 1, max: 1, dir: 1 });
  s.ants = [u];
  assert.ok(R.isUnder(s, u));
  R.step(s, 0.1);
  assert.equal(u.hp, 1);
  // Only so many tunnels a level.
  assert.equal(R.dig(s, 0, d), null, 'not the same route twice');
});

test('clever ants take the quieter route; plain levels pick at random', () => {
  const i = R.LEVELS.findIndex((L) => L.smart);
  const s = R.newRound(i);
  s.danger = [6, 0];
  R.sendWave(s);
  const seen = [];
  for (let k = 0; k < 400 && seen.length < 4; k++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) if (e.type === 'spawn') seen.push(e.route); }
  assert.deepEqual(seen, [1, 1, 1, 1]);
  const f = R.newRound(4); // The Fork: not clever
  f.danger = [6, 0];
  R.sendWave(f);
  const seen2 = [];
  for (let k = 0; k < 400 && seen2.length < 4; k++) { R.step(f, 1 / 30); for (const e of R.takeEvents(f)) if (e.type === 'spawn') seen2.push(e.route); }
  assert.notDeepEqual(seen2, [1, 1, 1, 1], 'plain ants ignore the pops');
});

test('flying ants fly straight over the grass to the basket: caramel cannot catch them, towers still can', () => {
  const i = R.LEVELS.findIndex((L) => L.name === 'Flying Ants');
  const s = R.newRound(i);
  const air = s.path.routes.findIndex((rt) => rt.air);
  assert.ok(air > 0);
  const rt = s.path.routes[air];
  assert.equal(rt.points.length, 2);
  assert.deepEqual([rt.points[1].x, rt.points[1].y], [s.basket.x, s.basket.y]);
  assert.ok(rt.length < s.path.routes[0].length, 'a short cut through the air');
  assert.deepEqual(rt.cells, [], 'it takes up no tiles: you can build under it');
  // Flyers take the air; walkers keep to the path.
  s.wave = 1;
  R.sendWave(s);
  const routes = { fly: new Set(), walk: new Set() };
  for (let k = 0; k < 900; k++) { R.step(s, 1 / 30); for (const e of R.takeEvents(s)) if (e.type === 'spawn') routes[e.kind === 'flyer' ? 'fly' : 'walk'].add(e.route); }
  assert.deepEqual([...routes.fly], [air]);
  assert.ok(![...routes.walk].includes(air));
  // Caramel under the flight line doesn't slow them; a lollipop hits them.
  const f = R.newRound(i);
  f.sugar = 1000;
  const mid = R.pointAt(f, 300, air);
  const [c, r] = R.cellAt(mid.x, mid.y);
  const spots = [[c, r], [c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1], [c + 1, r + 1], [c - 1, r - 1]].filter(([x, y]) => R.canBuildHere(f, x, y));
  R.build(f, 'caramel', ...spots[0]);
  f.phase = 'wave'; f.queue = [{ kind: 'worker', at: 1e9 }];
  const fl = ant({ kind: 'flyer', route: air, d: 280 });
  f.ants.push(fl);
  R.step(f, 0.2);
  assert.equal(fl.slow, 1);
  R.build(f, 'lollipop', ...spots[1]);
  for (let k = 0; k < 30; k++) R.step(f, 1 / 30);
  assert.ok(fl.hp < fl.max, 'hit');
});

test('jelly ants split into two jelly beans when popped', () => {
  const s = R.newRound(0);
  s.sugar = 1000;
  const { spot, d } = beside(s, 4);
  const t = R.build(s, 'lollipop', ...spot);
  s.phase = 'wave'; s.queue = [{ kind: 'worker', at: 1e9 }];
  s.ants.push(ant({ kind: 'jelly', hp: 1, max: 1, d }));
  const ev = [];
  for (let k = 0; k < 30 && !ev.some((e) => e.type === 'split'); k++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  const split = ev.find((e) => e.type === 'split');
  assert.ok(split);
  assert.equal(split.n, 2);
  const beans = s.ants.filter((a) => a.kind === 'bean');
  assert.equal(beans.length, 2);
  assert.ok(beans.every((b) => b.dir === 1 && b.hp === R.antHp(s, 'bean')));
  assert.ok(t);
  // Beans don't split again.
  for (const b of beans) b.hp = 0.5;
  for (let k = 0; k < 60; k++) { R.step(s, 1 / 30); ev.push(...R.takeEvents(s)); }
  assert.equal(ev.filter((e) => e.type === 'split').length, 1);
});

test('off the rails: a new anthill pops up partway through, and towers in its way are sold back in full', () => {
  const i = R.LEVELS.findIndex((L) => L.surprise);
  assert.ok(i >= 0);
  for (const [tall, seed] of [[false], [true, 5], [false, 6]]) {
    const s = R.newRound(i, { tall, seed });
    const before = s.path.routes.length;
    s.sugar = 1000;
    // Build on every free tile, so something is in the way.
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) R.build(s, 'lollipop', c, r);
    const towers = s.towers.length;
    const sugar = s.sugar;
    s.wave = R.LEVELS[i].surprise.wave - 2;
    s.phase = 'build';
    R.sendWave(s);
    assert.equal(s.path.routes.length, before, 'not yet');
    s.ants = []; s.queue = []; s.phase = 'build';
    const ev0 = R.takeEvents(s);
    assert.ok(!ev0.some((e) => e.type === 'newHill'));
    R.sendWave(s);
    const ev = R.takeEvents(s);
    const hill = ev.find((e) => e.type === 'newHill');
    assert.ok(hill, 'a new anthill');
    assert.equal(s.path.routes.length, before + 1);
    const rt = s.path.routes[hill.route];
    assert.deepEqual([rt.points.at(-1).x, rt.points.at(-1).y], [s.basket.x, s.basket.y]);
    const bumped = ev.filter((e) => e.type === 'bumped');
    assert.ok(bumped.length > 0);
    assert.equal(s.towers.length, towers - bumped.length);
    assert.equal(s.sugar, sugar + bumped.reduce((m, e) => m + e.sugar, 0));
    for (const [c, r] of rt.cells) { assert.equal(R.towerOn(s, c, r), null); assert.ok(!R.isRock(s, c, r)); assert.ok(s.path.keys.has(`${c},${r}`)); }
    assert.ok(s.hills.some((h) => h.x === hill.x && h.y === hill.y));
  }
});

test('a player who builds and upgrades can win the fire ant and tunnel levels', () => {
  const play = (i, seed) => {
    const s = R.newRound(i, { seed });
    const mixes = ['lollipop', 'lollipop', 'caramel', 'fizzer', 'lollipop', 'fan'];
    let n = 0;
    while (s.phase === 'build') {
      for (const spot of bestSpots(s)) {
        const kind = mixes[n % mixes.length];
        if (spot.n < 3 || s.sugar < R.TOWERS[kind].cost) break;
        R.build(s, kind, spot.c, spot.r); n++;
        if (s.towers.length > 6 && s.sugar < 40) break;
      }
      for (const t of [...s.towers].sort((a, b) => a.level - b.level)) { const c = R.upgradeCost(t); if (c != null && s.sugar >= c + 5) R.upgrade(s, t); }
      R.sendWave(s);
      runWave(s, 900);
      R.takeEvents(s);
    }
    return s;
  };
  for (const name of ['Fire Ants!', 'Tunnel Trouble']) {
    const i = R.LEVELS.findIndex((L) => L.name === name);
    const s = play(i, 1);
    assert.equal(s.phase, 'won', name);
    if (name === 'Fire Ants!') assert.ok(s.stats.eaten > 0, 'fire ants ate something');
    else assert.equal(s.stats.dug, 1, 'they dug');
  }
});

test('the scene draws everything cleanly', () => {
  const scene = createScene();
  const ctx = fakeCtx();
  for (const [li, tall, seed] of [[0, false], [3, true], [8, false, 5], [11, false, 2], [12, false, 3], [13, true, 4]]) {
    const s = R.newRound(li, { tall, seed });
    if (s.level.dig) R.dig(s, 0, 6 * R.TILE);
    if (s.level.surprise) { s.wave = s.level.surprise.wave - 1; R.sendWave(s); s.queue = []; s.phase = 'build'; for (const e of R.takeEvents(s)) scene.onEvent(e, s); }
    assert.ok(s.rockList.length > 0, 'rocks to draw');
    s.sugar = 1000;
    bestSpots(s).slice(0, 8).forEach((p, i) => { const t = R.build(s, R.towerKinds(s)[i % R.towerKinds(s).length], p.c, p.r); if (i > 3 && t) R.upgrade(s, t); });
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
  for (const kind of R.TOWER_KINDS) for (const level of [1, 2, 3]) drawTower(ctx, kind, 0, 0, 56, 1, { level, recoil: 0.2, chewed: level / 3 });
  drawAnt(ctx, 0, 0, 1, 12, 'fire', 1, { chew: true, id: 1 });
  gumdrop(ctx, 0, 0, 5, '#ff6f9c');
  for (const T of [56, 20]) drawRock(ctx, 30, 30, T, 7, 2);
  assert.deepEqual(ctx.__bad, []);
});

// ---- Levels 15-50 -------------------------------------------------------------------------------

const byName = (name) => R.LEVELS.findIndex((L) => L.name === name);
// These are tuned for players who build along the path and spend mid-wave. The simple
// robot doesn't, so it plays them this tough: enough to show each one works and can be won.
const GENTLE = {
  'Upgrade by Night': 1.6, 'Only Cannons': 2.4, 'Only Fizzers': 2.4, 'No Upgrades': 1.8, 'Spin and Stick': 2.1, 'Stormy Day': 2.4, 'The Long Belt': 3.8,
  'Five Anthills': 1.5, 'Surprise Party': 0.5, 'Fire Ant Kitchen': 1.75, 'Two Giants': 1.1, 'Everything at Night': 1.3, 'The King Ant': 4,
};
/** Play a whole level with the robot builder. */
function robot(i, seed) {
  const s = R.newRound(i, { seed });
  s.level = { ...s.level, tough: GENTLE[s.level.name] ?? s.level.tough };
  while (s.phase === 'build') { R.autoBuild(s); R.sendWave(s); runWave(s, 900); R.takeEvents(s); }
  return s;
}
/** Put one ant on a route, d along it. */
function place(s, kind, d, route = 0) {
  s.phase = 'wave'; s.queue = [{ kind: 'worker', at: 999 }];
  const hp = R.antHp(s, kind);
  const a = ant({ kind, hp, max: hp, d, route, shield: R.ANTS[kind].shield ?? 0, age: 0 });
  s.ants.push(a);
  return a;
}

test('seventy-six tower levels (then the Ant Raid and the Underneath), and a fair player wins every new one', () => {
  for (const [name, tough] of Object.entries(GENTLE)) assert.ok(R.LEVELS[byName(name)].tough > tough, name);
  assert.equal(R.LEVELS.slice(0, 91).filter((L) => !L.raid).length, 76);
  assert.equal(R.LEVELS.findIndex((L) => L.raid), 76, 'the raid starts after The King Ant');
  for (let i = 14; i < 76; i++) {
    const L = R.LEVELS[i];
    assert.ok(L.name.length < 24, L.name);
    const s = robot(i, 3);
    assert.equal(s.phase, 'won', L.name);
    assert.ok(R.summary(s).stars >= 1, L.name);
  }
});

test('leaf ants: the leaf takes the first hits; beetles shrug off lollipops', () => {
  const s = R.newRound(byName('Leaf Cutters'));
  const a = place(s, 'leaf', 200);
  const hp = a.hp;
  s.sugar = 100;
  const p = R.antAt(s, a);
  const [c, r] = R.cellAt(p.x, p.y);
  const spot = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]].find(([x, y]) => R.canBuildHere(s, x, y));
  R.build(s, 'lollipop', ...spot);
  const ev = [];
  for (let k = 0; k < 60 * 3 && a.shield > 0; k++) { R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); a.d = 200; }
  assert.equal(a.shield, 0);
  assert.equal(a.hp, hp, 'no hurt while the leaf lasted');
  assert.equal(ev.filter((e) => e.type === 'leaf').length, R.ANTS.leaf.shield);
  // A beetle: a lollipop does much less.
  const b = anyTower(R.newRound(byName('Candy Beetles')));
  const be = place(b, 'beetle', 200), wo = place(b, 'soldier', 200);
  be.hp = be.max = wo.hp = wo.max = 100;
  b.sugar = 100;
  const q = R.antAt(b, be);
  const [bc, br] = R.cellAt(q.x, q.y);
  const sp = [[bc, br - 1], [bc, br + 1], [bc - 1, br], [bc + 1, br]].find(([x, y]) => R.canBuildHere(b, x, y));
  R.build(b, 'lollipop', ...sp);
  for (let k = 0; k < 60 * 4; k++) { R.step(b, 1 / 60); be.d = wo.d = 200; }
  assert.ok(100 - be.hp < 100 - wo.hp || wo.hp <= 0);
});

test('digger ants pop under the ground now and then; sneaky ants are only seen up close; hoppers skip caramel', () => {
  const s = R.newRound(byName('Digger Ants'));
  const a = place(s, 'digger', 300);
  const under = [];
  for (let k = 0; k < 60 * 8; k++) { a.age = k / 60; under.push(R.isUnder(s, a)); }
  assert.ok(under.includes(true) && under.includes(false));
  a.d = 10;
  assert.equal(R.isUnder(s, a), false, 'never right by the anthill');
  // Sneaky: a tower far-ish away (but in range) doesn't shoot it; a worker it would.
  const n = R.newRound(byName('Sneaky Ants'));
  n.sugar = 100;
  const t = R.build(n, 'lollipop', ...(() => { const p = R.bestSpots(n)[0]; return [p.c, p.r]; })());
  const st = R.towerStats('lollipop', 1);
  // find a spot on the path about 0.9 of the range from the tower
  let d = 0;
  const rt = n.path.routes[0];
  for (let x = 0; x < rt.length; x += 2) { const p = R.pointAt(n, x); const k = Math.hypot(p.x - t.x, p.y - t.y); if (k > st.range * 0.8 && k < st.range * 0.95) { d = x; break; } }
  assert.ok(d > 0);
  const sn = place(n, 'sneaky', d);
  sn.blown = 99;
  for (let k = 0; k < 30; k++) { R.step(n, 1 / 60); sn.d = d; }
  assert.equal(n.shots.length, 0, 'not spotted out there');
  const wk = place(n, 'worker', d);
  for (let k = 0; k < 30; k++) { R.step(n, 1 / 60); wk.d = d; sn.d = d; }
  assert.ok(n.shots.length > 0 || wk.hp < wk.max, 'a worker there is');
  // Hopper: caramel doesn't slow it.
  const h = R.newRound(byName('Hopper Ants'));
  h.sugar = 100;
  const pot = R.bestSpots(h)[0];
  const ct = R.build(h, 'caramel', pot.c, pot.r);
  let near = 0, best = Infinity;
  for (let x = 0; x < h.path.routes[0].length; x += 4) { const q = R.pointAt(h, x); const k = Math.hypot(q.x - ct.x, q.y - ct.y); if (k < best) { best = k; near = x; } }
  const hp = place(h, 'hopper', near), wp = place(h, 'worker', near);
  R.step(h, 1 / 60);
  assert.equal(hp.slow, 1);
  assert.ok(wp.slow < 1);
});

test('places: sand is slow, snow is quick, the belt carries them in; rain washes them back', () => {
  const speedOn = (name, dir = 1) => {
    const s = R.newRound(byName(name));
    const a = place(s, 'worker', 300);
    a.dir = dir;
    a.blown = 99;
    R.step(s, 0.1);
    return Math.abs(a.d - 300);
  };
  const plain = speedOn('Picnic Blanket');
  assert.ok(speedOn('Sandpit') < plain && speedOn('Snowy Farm') > plain);
  assert.ok(speedOn('Conveyor Belt', 1) > plain && speedOn('Conveyor Belt', -1) < plain);
  const walk = (rain) => {
    const s = R.newRound(byName('Rainy Day'));
    if (!rain) s.level = { ...s.level, rain: 0 };
    const a = place(s, 'worker', 200);
    const ev = [];
    for (let k = 0; k < 60 * 6.5; k++) { R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); }
    return { d: a.d, rained: ev.some((e) => e.type === 'rain') };
  };
  const wet = walk(true), dry = walk(false);
  assert.ok(wet.rained && !dry.rained);
  assert.ok(wet.d < dry.d - R.RAIN_PUSH * 0.9, 'washed back');
});

test('odd rules: two baskets, one side only, night waves, a sugar rush, and the switcheroo', () => {
  const two = R.newRound(byName('Two Baskets'));
  assert.equal(two.baskets.length, 2);
  const one = R.newRound(byName('One Side Only'));
  let left = 0, right = 0;
  for (let c = 0; c < one.cols; c++) for (let r = 0; r < one.rows; r++) if (R.canBuildHere(one, c, r)) (c < one.cols / 2 ? left++ : right++);
  assert.ok(left > 5 && right === 0);
  const n = R.newRound(byName('Night and Day'));
  assert.equal(R.isNight(n), false, 'the first wave is in the day');
  R.sendWave(n);
  n.queue = []; n.phase = 'build';
  assert.equal(R.isNight(n), true, 'the second at night');
  const rush = R.newRound(byName('Sugar Rush'));
  const a = place(rush, 'worker', 300); a.carry = 1; a.dir = -1; a.blown = 99;
  R.step(rush, 0.1);
  assert.ok(300 - a.d > R.ANTS.worker.speed * 0.1, 'faster with a candy');
  const sw = R.newRound(byName('Switcheroo'));
  const hill = { ...sw.hill }, basket = { ...sw.basket };
  const ev = [];
  for (let w = 0; w < sw.level.swap; w++) { R.autoBuild(sw); R.sendWave(sw); ev.push(...runWave(sw, 900)); }
  assert.ok(ev.some((e) => e.type === 'swap'));
  assert.deepEqual([sw.hill.x, sw.hill.y], [basket.x, basket.y]);
  assert.deepEqual([sw.basket.x, sw.basket.y], [hill.x, hill.y]);
});

test('puzzles: towers already built, one kind only, rich ants; early surprise anthills', () => {
  const u = R.newRound(byName('Upgrade Only'));
  assert.ok(u.towers.length >= 5);
  assert.deepEqual(R.towerKinds(u), []);
  u.sugar = 100;
  const spot = R.bestSpots({ ...u, level: { ...u.level, noBuild: false } })[0];
  assert.equal(R.build(u, 'lollipop', spot.c, spot.r), false, 'no building');
  assert.ok(R.upgrade(u, u.towers[0]));
  const only = R.newRound(byName('Only Lollipops'));
  only.sugar = 100;
  const p = R.bestSpots(only)[0];
  assert.equal(R.build(only, 'fizzer', p.c, p.r), false);
  assert.ok(R.build(only, 'lollipop', p.c, p.r));
  const rich = R.newRound(byName('Tiny Budget'));
  assert.equal(rich.level.rich, 2);
  const sh = R.newRound(byName('Surprise Hills'));
  const hills = sh.hills.length;
  for (let w = 0; w < 2; w++) { R.autoBuild(sh); R.sendWave(sh); runWave(sh, 900); }
  assert.equal(sh.phase, 'build');
  assert.equal(sh.hills.length, hills + 1, 'a new anthill, before its wave, so you can build by it');
});

test('the Giant Ant: big, slow, and too grand to be blown far', () => {
  const s = R.newRound(byName('The Giant Ant'));
  const g = place(s, 'king', 300);
  assert.ok(g.hp > R.antHp(s, 'queen') * 2);
  assert.equal(R.ANTS.king.carry, 5);
});

test('the scene draws the new places, ants and rules cleanly', () => {
  const ctx = fakeCtx();
  for (const kind of Object.keys(R.ANTS)) drawAnt(ctx, 0, 0, 1, R.ANTS[kind].r, kind, 1, { carry: 1, hit: 0, id: 2, shield: 2 });
  for (const kind of R.TOWER_KINDS) for (let l = 1; l <= 3; l++) drawTower(ctx, kind, 50, 50, 64, 1, { level: l, aim: 1, recoil: 0.2, chewed: 0.5, uses: 2 });
  for (const name of ['Picnic Blanket', 'Kitchen Floor', 'Sandpit', 'Snowy Farm', 'Rainy Day', 'Conveyor Belt', 'Two Baskets', 'One Side Only', 'Night and Day', 'Upgrade Only', 'The Big Picnic', 'The Giant Ant', 'Everything Ants', 'Tiny Swarm', 'Rainy Night']) {
    const s = R.newRound(byName(name), { seed: 2, tall: name === 'Sandpit' });
    const scene = createScene();
    for (let w = 0; w < 3 && s.phase === 'build'; w++) {
      R.autoBuild(s);
      R.sendWave(s);
      for (let k = 0; k < 900 && s.phase === 'wave'; k++) {
        R.step(s, 1 / 30);
        for (const e of R.takeEvents(s)) scene.onEvent(e, s);
        scene.update(1 / 30);
        if (k % 20 === 0) scene.draw(ctx, s, 1280, 760, k * 33);
      }
    }
    scene.draw(ctx, s, 390, 844, 5);
  }
  assert.deepEqual(ctx.__bad, []);
});

test('defenses change from level to level: tower kinds, how many, how far up', () => {
  const sets = new Set(R.LEVELS.map((L) => (L.noBuild ? 'none' : (L.only ?? R.TOWER_KINDS).join())));
  assert.ok(sets.size >= 8, `${sets.size} different tower sets`);
  assert.ok(R.LEVELS.filter((L) => L.only).length >= 25, 'most levels pick their towers');
  assert.ok(R.LEVELS.some((L) => L.most) && R.LEVELS.some((L) => L.top));
  for (const L of R.LEVELS) for (const k of L.only ?? []) assert.ok(R.TOWERS[k], `${L.name}: ${k}`);
  // A tower cap: build up to it, sell one to make room.
  const s = R.newRound(byName('Crumb Trail'));
  s.sugar = 1000;
  const spots = bestSpots(s);
  let built = 0;
  for (const p of spots) if (R.build(s, 'lollipop', p.c, p.r)) built++;
  assert.equal(built, s.level.most);
  assert.equal(R.towersLeft(s), 0);
  const next = spots.find((p) => R.canBuildHere(s, p.c, p.r));
  assert.equal(R.build(s, 'lollipop', next.c, next.r), false, 'full up');
  R.sell(s, s.towers[0]);
  assert.equal(R.towersLeft(s), 1);
  assert.ok(R.build(s, 'lollipop', next.c, next.r));
  // An upgrade cap.
  const u = R.newRound(byName('Ant Parade'));
  u.sugar = 1000;
  const p = bestSpots(u)[0];
  const t = R.build(u, 'lollipop', p.c, p.r);
  assert.equal(R.upgradeCost(t, u), null);
  assert.equal(R.upgrade(u, t), false);
  const q = R.newRound(byName('Sandpit'));
  q.sugar = 1000;
  const tq = R.build(q, 'lollipop', bestSpots(q)[0].c, bestSpots(q)[0].r);
  assert.ok(R.upgrade(q, tq));
  assert.equal(R.upgrade(q, tq), false, 'upgrade once');
  assert.equal(tq.level, 2);
  // Kinds not on the list can't be built.
  const k = R.newRound(byName('Kitchen Floor'));
  k.sugar = 1000;
  const kp = bestSpots(k)[0];
  assert.equal(R.build(k, 'lollipop', kp.c, kp.r), false);
  assert.ok(R.build(k, 'fan', kp.c, kp.r));
});

/** A fresh round on The Queen with every tower allowed, lots of sugar, and a tower of this kind beside the path at d. */
function withTower(kind, d = 200) {
  const s = anyTower(R.newRound(byName('The Queen')));
  s.level.only = R.TOWER_KINDS;
  s.sugar = 1000;
  const p = R.pointAt(s, d);
  const [c, r] = R.cellAt(p.x, p.y);
  const spot = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r], [c - 1, r - 1], [c + 1, r + 1], [c - 1, r + 1], [c + 1, r - 1]].find(([x, y]) => R.canBuildHere(s, x, y));
  const t = R.build(s, kind, ...spot);
  assert.ok(t, kind);
  return { s, t };
}
/** Step a round, holding the given ants still, and collect events. */
function hold(s, ants, secs) {
  const ev = [];
  const ds = ants.map((a) => a.d);
  for (let k = 0; k < secs * 60; k++) { R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); ants.forEach((a, i) => { a.d = ds[i]; }); }
  return ev;
}

test('new towers: each turns up on its own level first, and every level keeps the dock small', () => {
  // (everything out of the toybox: anttoys.test.js. Wafer walls and umbrellas are only for the Underneath; gates, crumbs and signs for the big boards;
  // guardhouses and nets for The Wax Tax, and spotlights and so on for The Midnight Tailors: antwax.test.js, anttailors.test.js)
  for (const kind of R.TOWER_KINDS.filter((k) => !R.CLASSIC.includes(k) && !TOY_HELPERS.has(k) && !DROP_HELPERS.has(k) && !PAPER_HELPERS.has(k) && !DREAM_HELPERS.has(k) && !SONG_HELPERS.has(k) && !FEAST_HELPERS.has(k) && !['wafer', 'umbrella', 'gate', 'cookie', 'sign', 'guard', 'net', 'boombox', 'lamp', 'snipper', 'shield', 'spot', 'vent', 'curtain', 'decoybox', 'button', 'yarn', 'popcorn', 'scarecrow', 'firefly', 'thread', 'buoy', 'clam', 'swirl', 'anchor', 'octo', 'horn', 'bubble', 'postcannon', 'lighthouse', 'cocoa'].includes(k))) {
    const first = R.LEVELS.findIndex((L) => (L.only ?? []).includes(kind));
    assert.ok(first >= 14, `${kind} first on level ${first + 1}`);
    assert.ok(R.LEVELS.filter((L) => (L.only ?? []).includes(kind)).length >= 3, `${kind} comes back`);
  }
  for (const L of R.LEVELS) assert.ok((L.only ?? R.CLASSIC).length <= (L.wits ? 8 : 7), L.name);
  assert.deepEqual(R.towerKinds(R.newRound(0)).filter((k) => !R.CLASSIC.includes(k)), []);
});

test('gumball cannon: a big slow hit that cracks a beetle shell', () => {
  const { s } = withTower('cannon');
  const be = place(s, 'beetle', 200);
  be.hp = be.max = 500;
  const ev = hold(s, [be], 1.5);
  assert.ok(ev.some((e) => e.type === 'shoot' && e.kind === 'cannon'));
  assert.ok(500 - be.hp >= R.TOWERS.cannon.dmg * R.SHELL_CRACK - 0.01, `${500 - be.hp}`);
  const { s: l } = withTower('lollipop');
  const lb = place(l, 'beetle', 200);
  lb.hp = lb.max = 500;
  hold(l, [lb], 1.5);
  assert.ok(500 - lb.hp < 500 - be.hp);
});

test('peppermint spinner: bonks every ant close by at once', () => {
  const { s } = withTower('spinner');
  const ants = [198, 202, 206].map((d) => place(s, 'worker', d));
  ants.forEach((a) => { a.hp = a.max = 99; });
  const ev = hold(s, ants, 1.2);
  const spin = ev.find((e) => e.type === 'spin');
  assert.ok(spin && spin.n >= 3);
  for (const a of ants) assert.ok(a.hp < 99);
});

test('licorice root: reaches ants underground, where a lollipop cannot', () => {
  for (const kind of ['licorice', 'lollipop']) {
    const { s } = withTower(kind);
    s.path.routes[0].under = [120, 320];
    const a = place(s, 'worker', 200);
    a.hp = a.max = 99;
    assert.ok(R.isUnder(s, a));
    const ev = hold(s, [a], 2);
    if (kind === 'licorice') { assert.ok(a.hp < 99); assert.ok(ev.some((e) => e.type === 'root' && e.under)); } else assert.equal(a.hp, 99);
  }
});

test('lantern lolly: towers by it see further, even at night, and sneaky ants in its light are spotted', () => {
  const { s, t } = withTower('lollipop');
  const r0 = R.reach(s, t);
  const near = bestSpots(s).find((p) => R.canBuildHere(s, p.c, p.r) && Math.hypot((p.c + 0.5) * R.TILE - t.x, (p.r + 0.5) * R.TILE - t.y) < 90);
  assert.ok(R.build(s, 'lantern', near.c, near.r));
  assert.ok(R.reach(s, t) > r0 * 1.2);
  assert.ok(R.lit(s, t.x, t.y) > 0);
  // A sneaky ant far from a lone lollipop goes unseen; light it up and it's shot.
  const { s: d, t: lt } = withTower('lollipop');
  const range = R.towerStats('lollipop').range;
  let dd = 0;
  for (let x = 0; x < 2000; x += 4) {
    const p = R.pointAt(d, x);
    const dist = Math.hypot(p.x - lt.x, p.y - lt.y);
    if (dist > Math.max(range * R.SNEAKY_SEEN, R.TILE * 1.5) + 8 && dist < range - 8) { dd = x; break; }
  }
  assert.ok(dd > 0);
  const sn = place(d, 'sneaky', dd);
  let ev = hold(d, [sn], 1);
  assert.ok(!ev.some((e) => e.type === 'shoot'), 'unseen');
  const p = R.antAt(d, sn);
  const [c, r] = R.cellAt(p.x, p.y);
  const spot = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r], [c - 1, r - 1], [c + 1, r + 1], [c - 1, r + 1], [c + 1, r - 1]].find(([x, y]) => R.canBuildHere(d, x, y));
  assert.ok(R.build(d, 'lantern', ...spot));
  ev = hold(d, [sn], 1);
  assert.ok(ev.some((e) => e.type === 'shoot'), 'seen in the light');
});

test('jawbreaker: goes on the path (not the grass, not by the ends), bonks each ant once, then it is used up', () => {
  const s = anyTower(R.newRound(byName('The Queen')));
  s.level.only = R.TOWER_KINDS;
  s.sugar = 1000;
  const g = bestSpots(s)[0];
  assert.equal(R.build(s, 'jawbreaker', g.c, g.r), false, 'not on the grass');
  const cells = s.path.routes[0].cells;
  assert.equal(R.canBuildHere(s, ...cells[0], 'jawbreaker'), false, 'not by the anthill');
  assert.equal(R.canBuildHere(s, ...cells[5], 'lollipop'), false);
  const jb = R.build(s, 'jawbreaker', ...cells[5]);
  assert.ok(jb);
  assert.equal(jb.uses, R.TOWERS.jawbreaker.uses);
  const d = 5 * R.TILE + R.TILE / 2;
  const ants = [0, 1, 2, 3, 4, 5].map((k) => { const a = place(s, 'worker', d - 30 - k * 40); a.hp = a.max = 999; return a; });
  const ev = [];
  for (let k = 0; k < 60 * 8; k++) { R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); }
  const crunch = ev.filter((e) => e.type === 'crunch');
  assert.equal(crunch.length, R.TOWERS.jawbreaker.uses);
  assert.ok(ev.some((e) => e.type === 'usedUp'));
  assert.ok(!s.towers.includes(jb));
  assert.equal(ants.filter((a) => a.hp < 999).length, R.TOWERS.jawbreaker.uses, 'one bonk each');
  // Hoppers jump right over it.
  const h = anyTower(R.newRound(byName('The Queen')));
  h.level.only = R.TOWER_KINDS; h.sugar = 1000;
  R.build(h, 'jawbreaker', ...cells[5]);
  const hp = place(h, 'hopper', d - 30); hp.hp = hp.max = 999;
  for (let k = 0; k < 60 * 3; k++) R.step(h, 1 / 60);
  assert.equal(hp.hp, 999);
});

test('honey pot: ants popped near it give more sugar', () => {
  for (const honey of [false, true]) {
    const { s, t } = withTower('lollipop');
    if (honey) {
      const near = bestSpots(s).find((p) => R.canBuildHere(s, p.c, p.r) && Math.hypot((p.c + 0.5) * R.TILE - t.x, (p.r + 0.5) * R.TILE - t.y) < 70);
      assert.ok(R.build(s, 'honey', near.c, near.r));
    }
    const a = place(s, 'worker', 200);
    a.hp = 1;
    const before = s.sugar;
    const ev = hold(s, [a], 1.5);
    const pop = ev.find((e) => e.type === 'pop');
    assert.ok(pop);
    assert.equal(s.sugar - before, R.ANTS.worker.sugar * (honey ? 2 : 1));
    assert.equal(ev.some((e) => e.type === 'honey'), honey);
  }
});

test('unfinished ants stop now and then to draw themselves in, and the next-wave line names every ant', () => {
  const s = R.newRound(byName('Ant Parade'));
  const a = place(s, 'unfinished', 100);
  let stops = 0, last = a.d;
  for (let k = 0; k < 60 * 8; k++) {
    R.step(s, 1 / 60);
    R.takeEvents(s);
    if (!s.ants.includes(a)) break;
    if (a.doodling && a.d === last) stops++;
    last = a.d;
  }
  assert.ok(stops > 30, `stood still drawing for ${stops} frames`);
  assert.ok(a.d > 100, 'and walked on in between');
  for (const kind of Object.keys(R.ANTS)) assert.ok(R.ANTS[kind].name, kind);
});

test('the King Ant: twice the Queen, never popped, wanders off for coffee, and the level is won without him', () => {
  assert.equal(R.ANTS.emperor.r, R.ANTS.queen.r * 2);
  const i = byName('The King Ant');
  assert.ok(i >= 70, 'a high level');
  const s = robot(i, 2);
  assert.equal(s.phase, 'won');
  const king = s.ants.find((a) => a.kind === 'emperor');
  assert.ok(king, 'he is still strolling about at the end');
  assert.ok(king.hp >= 1);
  assert.equal(king.carry, 0, 'he never takes candy');
  // Hurting him hard: he takes it, but never goes down.
  const t = R.newRound(i);
  const k = place(t, 'emperor', 50);
  for (let n = 0; n < 20; n++) R.hurtAnt(t, k, 1e6);
  assert.ok(t.ants.includes(k));
  assert.equal(k.hp, 1);
  // A coffee trip: off the path, then back with a cup, all better.
  k.d = R.routeLength(t, k) * 0.5;
  let off = 0;
  for (let n = 0; n < 60 * 30 && !k.coffee; n++) { R.step(t, 1 / 60); R.takeEvents(t); if (k.trip) off++; }
  assert.ok(off > 0 && k.coffee, 'went for coffee');
  assert.equal(k.hp, k.max, 'coffee perks him right up');
});

test('levels 61 to 76 are harder: more ants a wave (never more bosses), and some have two baskets', () => {
  const i = R.LEVELS.findIndex((L) => L.name === 'The King Ant');
  const L = R.LEVELS[i];
  assert.ok(L.more > 1);
  const s = R.newRound(i);
  s.wave = 1; // the wave with the King Ant
  const by = Object.fromEntries(R.nextWave(s).map((g) => [g.kind, g.count]));
  assert.equal(by.emperor, 1, 'still just one King Ant');
  assert.equal(by.runner, Math.round(16 * L.more));
  for (let k = 60; k < 76; k++) assert.ok(R.LEVELS[k].more > 1, R.LEVELS[k].name);
  const twoBaskets = R.LEVELS.slice(60, 76).filter((Q, k) => R.newRound(60 + k).baskets.length > 1);
  assert.ok(twoBaskets.length >= 3, 'three late levels with two baskets');
});
