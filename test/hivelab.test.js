import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/hivelab/round.js';
import { createScene, drawBee, drawFlower, drawHive } from '../js/hivelab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const herd = (s, max = 200) => {
  const ev = [];
  while (s.phase === 'play' && s.time < max) { R.autoplay(s); R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); }
  return ev;
};

test('thirty levels; the robot gets every bee home inside par', () => {
  assert.equal(R.LEVELS.length, 30);
  assert.equal(R.PAR.length, 30);
  R.LEVELS.forEach((L, i) => {
    assert.ok(L.say.length < 50 && L.blurb.length < 30, L.name);
    for (const seed of [1, 7]) {
      const s = R.newRound(i, seed);
      herd(s);
      assert.equal(s.phase, 'done', `${L.name} (seed ${seed}): ${s.home}/${s.total}`);
      assert.ok(s.time > 3 && s.time <= R.PAR[i], `${L.name}: ${s.time.toFixed(1)}s, par ${R.PAR[i]}`);
      assert.equal(s.stars, 3);
    }
  });
});

test('bees follow the flower when it is near, and stay put when it is far', () => {
  const s = R.newRound(0);
  const b = s.bees[0];
  const start = { x: b.x, y: b.y };
  s.flower.x = s.flower.tx = 1100; s.flower.y = s.flower.ty = 100;
  for (let i = 0; i < 120; i++) R.step(s, 1 / 60);
  assert.ok(Math.hypot(b.x - start.x, b.y - start.y) < 80, 'bumbles about home');
  s.flower.x = s.flower.tx = b.x + 120; s.flower.y = s.flower.ty = b.y;
  const d0 = Math.hypot(s.flower.x - b.x, s.flower.y - b.y);
  for (let i = 0; i < 30; i++) R.step(s, 1 / 60);
  assert.ok(Math.hypot(s.flower.x - b.x, s.flower.y - b.y) < d0 - 40, 'comes to the flower');
});

test('bees cannot fly through hedges, and only go into a hive of their colour', () => {
  const s = R.newRound(2); // Hedge Garden
  const [x, y, w, h] = s.hedges[0];
  assert.ok(R.blocked(s.hedges, x - 50, y + h / 2, x + w + 50, y + h / 2));
  assert.ok(!R.blocked(s.hedges, x - 50, y - 50, x + w + 50, y - 50));
  for (let i = 0; i < 600; i++) {
    R.aim(s, x + w + 80, y + h / 2);
    R.step(s, 1 / 60);
    for (const b of s.bees) assert.ok(!(b.x > x && b.x < x + w && b.y > y && b.y < y + h), 'not inside the hedge');
  }
  const t = R.newRound(5); // Two Hives
  const blue = t.bees.find((b) => b.colour === 'blue');
  const pink = t.hives.find((hv) => hv.colour === 'pink');
  blue.x = pink.x - 10; blue.y = pink.y;
  R.step(t, 1 / 60);
  assert.ok(!blue.inHive);
  assert.ok(R.takeEvents(t).some((e) => e.type === 'wrong'));
});

test('sleepy bees wake when the flower comes close; stars by time, never none', () => {
  const s = R.newRound(6);
  const b = s.bees[0];
  assert.equal(b.awake, false);
  s.flower.x = s.flower.tx = b.x + 40; s.flower.y = s.flower.ty = b.y;
  R.step(s, 1 / 60);
  assert.equal(b.awake, true);
  assert.equal(R.starsFor(10, 20), 3);
  assert.equal(R.starsFor(30, 20), 2);
  assert.equal(R.starsFor(500, 20), 1);
});

test('drawing a herd is clean, wide and on its side', () => {
  for (const i of [0, 5, 10, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 29]) {
    const ctx = fakeCtx();
    const scene = createScene();
    const s = R.newRound(i);
    for (let f = 0; f < 60 * 15 && s.phase === 'play'; f++) {
      R.autoplay(s); R.step(s, 1 / 60);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (f % 60 === 0) scene.draw(ctx, s, f % 120 ? 1000 : 390, f % 120 ? 700 : 780, 0, { top: 84, bottom: 24 });
    }
    assert.deepEqual(ctx.__bad, [], R.LEVELS[i].name);
  }
  // A tap on a tall screen lands where it should on the turned meadow.
  const scene = createScene();
  scene.draw(fakeCtx(), R.newRound(0), 390, 780, 0, { top: 84, bottom: 24 });
  const p = scene.toField(195, 84 + (780 - 84 - 24) / 2);
  assert.ok(Math.abs(p.x - 600) < 5 && Math.abs(p.y - 400) < 5, JSON.stringify(p));
  const ctx = fakeCtx();
  drawBee(ctx, 50, 50, 12, 2, 'blue', 1, true);
  drawFlower(ctx, 50, 50, 20, 1, true);
  drawHive(ctx, 50, 50, 40, 'lemon', 3, 1);
  assert.deepEqual(ctx.__bad, []);
});

// ---- Levels 16-30 ------------------------------------------------------------------------------

const level = (name) => R.LEVELS.findIndex((L) => L.name === name);
const wait = (s, secs) => { for (let i = 0; i < secs * 60; i++) R.step(s, 1 / 60); return R.takeEvents(s); };

test('gates open and shut; snail hives move; dandelions puff bees away', () => {
  const g = R.newRound(level('Swinging Gates'));
  const n0 = g.hedges.length;
  wait(g, 3.5);
  assert.notEqual(g.hedges.length, n0);
  const h = R.newRound(level('The Snail Hive'));
  const y0 = h.hives[0].y;
  wait(h, 2);
  assert.ok(Math.abs(h.hives[0].y - y0) > 50);
  const p = R.newRound(level('Dandelion Puffs'));
  const [x, y] = p.level.puffs[0], b = p.bees[0];
  Object.assign(b, { x: x + 40, y }); b.home = { x: x + 40, y };
  p.time = R.PUFF_EVERY - 0.05;
  assert.ok(wait(p, 0.4).some((e) => e.type === 'puff'));
  assert.ok(b.x > x + 80, 'whoosh');
});

test('paint changes a bee, a rabbit hole takes it through, a butterfly draws it off', () => {
  const p = R.newRound(level('Paint Puddles'));
  const [px, py] = p.level.paint[0];
  Object.assign(p.bees[0], { x: px, y: py });
  wait(p, 0.05);
  assert.equal(p.bees[0].colour, 'blue');
  const r = R.newRound(level('Rabbit Holes'));
  const [x1, y1, x2, y2] = r.level.holes[0];
  Object.assign(r.bees[0], { x: x1 - 60, y: y1, follow: 2 });
  Object.assign(r.flower, { x: x2, y: y2, tx: x2, ty: y2 });
  assert.ok(wait(r, 1).some((e) => e.type === 'hole'));
  assert.ok(r.bees[0].x > 640, 'on the far side');
  const f = R.newRound(level('Butterfly Trouble'));
  Object.assign(f.flower, { x: 40, y: 760, tx: 40, ty: 760 });
  Object.assign(f.bees[0], { x: f.rivals[0].x - 50, y: f.rivals[0].y });
  assert.ok(wait(f, 0.3).some((e) => e.type === 'lured'));
});

test('the Queen leads; her bees come home after her; dozy bees nod off', () => {
  const q = R.newRound(level('Follow the Queen'));
  const queen = q.bees.find((b) => b.queen);
  assert.equal(q.total, 12);
  Object.assign(q.flower, { x: 420, y: 160, tx: 420, ty: 160 });
  Object.assign(queen, { x: 1000, y: 700 });
  wait(q, 1);
  assert.ok(q.bees.filter((b) => !b.queen).every((b) => !b.follow), 'they take no notice of the flower');
  assert.equal(herd(R.newRound(level('Follow the Queen'))).filter((e) => e.type === 'home').length, 12);
  const d = R.newRound(level('Nap Time'));
  Object.assign(d.flower, { x: 1100, y: 100, tx: 1100, ty: 100 });
  d.bees[0].awake = true;
  assert.ok(wait(d, R.NAP + 0.2).some((e) => e.type === 'nap'));
  assert.equal(d.bees[0].awake, false);
});
