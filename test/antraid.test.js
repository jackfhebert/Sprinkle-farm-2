import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/antlab/round.js';
import { createScene } from '../js/antlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const RAIDS = R.LEVELS.map((L, i) => [L, i]).filter(([L]) => L.raid && !L.letters && !L.extra); // (Burglar's Confession: anttailors.test.js. Playing the other side: antextra.test.js)
const byName = (name) => R.LEVELS.findIndex((L) => L.name === name);
const cheapest = (s) => R.insectKinds(s).reduce((a, b) => (R.RAID[b].cost < R.RAID[a].cost ? b : a));

/** Play a raid to the end (or give up): each step, `move` gets to act. */
function play(s, move, max = 900) {
  const ev = [];
  for (let t = 0; t < max && s.phase !== 'won'; t += 0.25) { move(s); R.step(s, 0.25); ev.push(...R.takeEvents(s)); }
  return ev;
}

test('fifteen Ant Raid levels come after The King Ant, each with its own name', () => {
  assert.equal(RAIDS.length, 15);
  assert.equal(R.LEVELS[RAIDS[0][1] - 1].name, 'The King Ant');
  assert.equal(new Set(R.LEVELS.map((L) => L.name)).size, R.LEVELS.length, 'no two levels share a name');
  for (const [L] of RAIDS) {
    assert.ok(L.name.length < 24, L.name);
    assert.ok(L.insects.length >= 2, L.name);
    for (const k of L.insects) assert.ok(R.RAID[k] && R.ANTS[k], `${L.name}: ${k}`);
    for (const [kind] of L.towers) assert.ok(R.TOWERS[kind], `${L.name}: ${kind}`);
    assert.ok(L.crumbs >= 2 * Math.min(...L.insects.map((k) => R.RAID[k].cost)), `${L.name}: room for a few ants`);
    assert.ok(L.goal <= R.CANDIES && L.par > 0, L.name);
  }
});

test('raid towers are all built, on the grass (jawbreakers on the path), however the board is laid out', () => {
  for (const [L, i] of RAIDS) {
    for (const [tall, seed] of [[false], [true], [false, 5], [true, 6], [false, 7]]) {
      const s = R.newRound(i, { tall, seed });
      assert.equal(s.towers.length, L.towers.length, `${L.name} ${tall} ${seed}`);
      for (const t of s.towers) {
        assert.equal(s.path.keys.has(`${t.c},${t.r}`), t.kind === 'jawbreaker', `${L.name}: ${t.kind} at ${t.c},${t.r}`);
        assert.ok(!R.isRock(s, t.c, t.r));
      }
      assert.equal(s.phase, 'plan');
      assert.equal(s.crumbs, L.crumbs);
    }
  }
});

test('nothing happens until the first ant goes; then crumbs pay for ants and come back when they get home', () => {
  const s = R.newRound(byName('Your Turn, Ants!'));
  R.step(s, 5);
  assert.equal(s.phase, 'plan');
  assert.equal(s.raidT, 0);
  assert.equal(R.sendAnt(s, 'beetle'), false, 'not on this level');
  assert.ok(R.sendAnt(s, 'worker'));
  assert.equal(s.phase, 'raid');
  assert.equal(s.crumbs, s.level.crumbs - R.RAID.worker.cost);
  while (R.sendAnt(s, 'worker'));
  assert.ok(s.crumbs < R.RAID.worker.cost, 'out of crumbs');
  const ev = play(s, () => {}, 200);
  assert.ok(ev.some((e) => e.type === 'home'), 'candy came home');
  assert.ok(s.stolen > 0);
  assert.ok(s.crumbs >= s.level.crumbs - 2, 'crumbs back from the ants that got home');
});

test('a bonked ant rolls home dizzy: its crumbs come back, its candy goes back, and the colony gets braver', () => {
  const s = R.newRound(byName('Pick a Path'));
  R.sendAnt(s, 'worker');
  R.step(s, 1);
  const a = s.ants[0];
  a.carry = 1;
  s.candies -= 1;
  const crumbs = s.crumbs;
  R.hurtAnt(s, a, 1e6);
  assert.ok(!s.ants.includes(a));
  assert.equal(s.crumbs, crumbs + R.RAID.worker.cost);
  assert.equal(s.candies, R.CANDIES);
  assert.equal(s.stats.dizzy, 1);
  assert.ok(R.braveOf(s) > 1);
  assert.ok(R.antHp(s, 'worker') > R.ANTS.worker.hp * s.level.tough);
  assert.ok(R.takeEvents(s).some((e) => e.type === 'dizzy'));
});

test('pick a path: ants go the way you pick, and flyers take the air', () => {
  const i = byName('Pick a Path');
  const s = R.newRound(i);
  assert.deepEqual(R.raidRoutes(s), [0, 1]);
  assert.ok(R.pickPath(s, 1));
  assert.equal(R.pickPath(s, 7), false);
  R.sendAnt(s, 'worker');
  R.step(s, 1);
  assert.equal(s.ants[0].route, 1);
  assert.deepEqual(R.routesOnCell(s, ...s.path.routes[1].cells[3]), [1]);
  const f = R.newRound(byName('Flying Visit'));
  R.sendAnt(f, 'flyer');
  R.step(f, 1);
  assert.ok(R.isAir(f, f.ants[0]));
});

test('tunnels: dig one on the path and ants go under the towers (only licorice reaches them)', () => {
  const s = R.newRound(byName('Dig Under'));
  assert.equal(s.tunnelsLeft, 1);
  const [c, r] = s.path.routes[0].cells[9];
  assert.equal(R.digTunnel(s, 0, 0), false, 'not on the grass');
  assert.equal(R.digTunnel(s, ...s.path.routes[0].cells[0]), false, 'not by the anthill');
  assert.ok(R.digTunnel(s, c, r));
  assert.equal(s.tunnelsLeft, 0);
  assert.equal(R.digTunnel(s, ...s.path.routes[0].cells[4]), false, 'none left');
  const t = s.digs[0];
  R.sendAnt(s, 'worker');
  R.step(s, 0.5);
  const a = s.ants[0];
  a.d = (t.a + t.b) / 2;
  assert.ok(R.isUnder(s, a));
  a.d = t.b + 10;
  assert.equal(R.isUnder(s, a), false);
  // The robot digs where the towers are thickest.
  const b = R.newRound(byName('Burrow Town'));
  R.autoRaid(b);
  assert.equal(b.digs.length, b.level.tunnels);
});

test('fire ants chew towers right up, and that earns crumbs', () => {
  const s = R.newRound(byName('Fire Ants Chew'));
  const towers = s.towers.length;
  const ev = play(s, (q) => R.sendAnt(q, 'fire'), 300);
  assert.ok(ev.some((e) => e.type === 'eaten' && e.crumbs === R.RAID_EATEN_CRUMBS));
  assert.ok(s.towers.length < towers);
});

test('every raid is won: by the robot, and by someone who just sends the cheapest ant down the first path', () => {
  for (const [L, i] of RAIDS) {
    const s = R.newRound(i, { seed: i });
    play(s, R.autoRaid);
    assert.equal(s.phase, 'won', `${L.name} (robot)`);
    const sum = R.summary(s);
    assert.ok(sum.raid && sum.stars >= 1 && sum.home >= s.goal, L.name);
    const p = R.newRound(i, { seed: i + 1 });
    play(p, (q) => { while (R.sendAnt(q, cheapest(q))); });
    assert.equal(p.phase, 'won', `${L.name} (cheapest ants, first path)`);
  }
});

test('raid stars: 3 for a quick raid, 2 for a steady one, 1 for getting there', () => {
  const s = R.newRound(RAIDS[0][1]);
  s.phase = 'won';
  for (const [t, stars] of [[s.level.par - 1, 3], [s.level.par * 1.5, 2], [s.level.par * 3, 1]]) {
    s.raidT = t;
    assert.equal(R.summary(s).stars, stars, `${t}s`);
  }
});

test('drawing a raid: tunnels, the picked path, every insect', () => {
  const ctx = fakeCtx();
  const scene = createScene();
  const s = R.newRound(byName('The Great Raid'), { seed: 3 });
  R.autoRaid(s);
  for (const k of R.insectKinds(s)) { s.crumbs = 99; R.sendAnt(s, k); }
  for (let k = 0; k < 40; k++) { R.step(s, 0.25); for (const e of R.takeEvents(s)) scene.onEvent(e, s); scene.update(0.25); scene.draw(ctx, s, 1200, 800, k * 250); }
  scene.draw(ctx, R.newRound(byName('Night Raid'), { tall: true }), 390, 844, 5);
  assert.deepEqual(ctx.__bad, []);
});
