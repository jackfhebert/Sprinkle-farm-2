import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/gumlab/round.js';
import { createScene, drawThing, drawGumBall } from '../js/gumlab/scene.js';
import { fakeCtx } from './fake-ctx.js';

/** Roll with the robot player; returns the events. */
function play(s, secs = 200) {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase === 'run'; i++) {
    G.autoplay(s);
    G.step(s, 1 / 60);
    ev.push(...G.takeEvents(s));
  }
  return ev;
}

test('every level can be finished by the robot player, in a good time for a kid', () => {
  for (const [i, L] of G.LEVELS.entries()) {
    const s = G.newRound(i);
    const ev = play(s);
    assert.equal(s.phase, 'won', L.name);
    assert.ok(s.r >= L.goal);
    assert.ok(ev.some((e) => e.type === (i === G.LEVELS.length - 1 ? 'planet' : 'goal')), L.name);
    assert.ok(s.t > 15 && s.t < 120, `${L.name} takes ${s.t.toFixed(1)}s`);
    assert.ok(G.stars(s) >= 1);
    assert.ok(L.say.length < 45);
  }
});

test('levels follow on: each starts the size the one before ends, up to the planet', () => {
  assert.equal(G.LEVELS[0].start, G.FREE.start);
  for (let i = 1; i < G.LEVELS.length; i++) assert.equal(G.LEVELS[i].start, G.LEVELS[i - 1].goal);
  assert.equal(G.LEVELS.at(-1).goal, G.PLANET_GOAL);
  assert.ok(G.PLANET_GOAL < G.PLANET_R);
});

test('small things stick on and the ball grows; big things stop it', () => {
  const s = G.newRound(0);
  const r0 = s.r;
  // A sweet just ahead, and a wall of cake just past it.
  const near = G.itemsIn(s.world, 2, -200, -200, 200, 200).filter((o) => G.canTake(s.r, o));
  assert.ok(near.length, 'gumdrops near the start');
  const o = near[0];
  s.x = o.x - s.r - o.s * 0.5; s.y = o.y;
  G.setAim(s, 1, 0);
  G.step(s, 1 / 60);
  assert.ok(s.world.picked.has(o.id));
  assert.ok(s.r > r0);
  assert.ok(G.takeEvents(s).some((e) => e.type === 'pick' && e.kind === 'gumdrop'));
  assert.equal(s.stuck.length, s.got);

  // Something far too big: the ball can't get into it.
  const t = G.newRound(0);
  const big = [];
  for (let i = 9; i < 14 && !big.length; i++) G.itemsIn(t.world, i, -20000, -20000, 20000, 20000, big);
  const b = big[0];
  t.x = b.x - t.r - b.s * G.SOLID - t.r * 3; t.y = b.y;
  G.setAim(t, 1, 0);
  for (let i = 0; i < 400; i++) { t.y = b.y; G.step(t, 1 / 60); }
  assert.ok(Math.hypot(t.x - b.x, t.y - b.y) >= t.r + b.s * G.SOLID - 1, 'stopped at the edge');
  assert.ok(!t.world.picked.has(b.id));
  assert.ok(G.takeEvents(t).some((e) => e.type === 'bump'));
});

test('the world is the same every time, goes on for ever, and keeps the start clear', () => {
  const a = G.newWorld(5, 50, 10), b = G.newWorld(5, 50, 10);
  const box = [1e6, -2e6, 1e6 + 3000, -2e6 + 3000];
  for (const i of [0, 3, 6]) {
    const ia = G.itemsIn(a, i, ...box), ib = G.itemsIn(b, i, ...box);
    assert.ok(ia.length > 0, `tier ${i} far away`);
    assert.deepEqual(ia.map((o) => o.id), ib.map((o) => o.id));
  }
  // Nothing too big to roll up sits on the starting spot.
  const s = G.newRound(0);
  for (let i = G.topTier(s.r) + 1; i < G.TIERS; i++) {
    for (const o of G.itemsIn(s.world, i, -500, -500, 500, 500)) {
      assert.ok(Math.hypot(o.x, o.y) > s.r * 5, `${o.kind} on the start`);
    }
  }
  // Smaller things are never put under bigger ones.
  const w = G.newWorld(3);
  const small = G.itemsIn(w, 4, 0, 0, 4000, 4000), cakes = G.itemsIn(w, 8, -1000, -1000, 5000, 5000);
  for (const o of small) for (const c of cakes) assert.ok(Math.hypot(o.x - c.x, o.y - c.y) >= c.s + o.s * 0.5 - 1e-6);
});

test('growing a size says what you can roll up next', () => {
  const s = G.newRound('free');
  const ev = play(s, 90);
  const grows = ev.filter((e) => e.type === 'grow');
  assert.ok(grows.length >= 2);
  assert.ok(grows.every((e) => typeof e.name === 'string' && e.name.length < 20));
  assert.equal(G.topTier(10), 2); // a 2 cm gumball takes gumdrops but not wrapped sweets
});

test('sizes read nicely', () => {
  assert.equal(G.sizeText(10), '2.0 cm');
  assert.equal(G.sizeText(250), '50 cm');
  assert.equal(G.sizeText(1500), '3.0 m');
  assert.equal(G.sizeText(G.PLANET_GOAL), '300 m');
});

test('rolling turns the ball, and what is stuck on turns with it', () => {
  const s = G.newRound(0);
  s.world.picked = { has: () => true, add() {} }; // an empty world: nothing to pick up or bump
  const st = { kind: 'gumdrop', s: 5, v: 0, at: [0, 0, 1] }; // stuck on top
  s.stuck.push(st);
  // Roll east for a quarter turn: the top swings round to the east side.
  G.setAim(s, 1, 0);
  while (s.x < (Math.PI / 2) * s.r) G.step(s, 1 / 240);
  const [x, y, z] = G.stuckAt(s, st);
  assert.ok(x > 0.95 && Math.abs(y) < 0.01 && Math.abs(z) < 0.2, `at ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`);
});

test('drawing every thing, the ball and the scene stays clean at every size', () => {
  const ctx = fakeCtx();
  for (const K of G.KINDS) for (const u of [2, 8, 40, 300]) drawThing(ctx, K.kind, 100, 100, u, 0.3, 0.4);
  const s = G.newRound(0);
  play(s, 10);
  drawGumBall(ctx, 200, 200, 60, 1, s, 0.5);
  for (const [i, r] of [[0, 10], [2, 900], [4, 30000], [5, 140000]]) {
    const round = G.newRound(i);
    round.r = r;
    const scene = createScene();
    scene.draw(ctx, round, 900, 600, 1000);
    scene.draw(ctx, round, 390, 800, 1050);
  }
  // The finale: rolling up the planet.
  const f = G.newRound(5);
  const scene = createScene();
  scene.onEvent({ type: 'planet' }, f);
  for (let i = 0; i < 10; i++) { scene.update(0.4); scene.draw(ctx, f, 800, 600, 2000 + i * 400); }
  assert.deepEqual(ctx.__bad, []);
});
