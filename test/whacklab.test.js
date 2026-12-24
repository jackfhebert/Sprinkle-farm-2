import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../js/whacklab/round.js';

const run = (s, secs, robot = false) => {
  const seen = [];
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) {
    if (robot) W.autoplay(s);
    W.step(s, 1 / 60);
    seen.push(...W.takeEvents(s));
  }
  return seen;
};
/** A one-row level to try things on: one pop-up at a time, slow. */
const lab = (extra = {}) => W.newRound(0, 1, { level: { name: 'Test', cols: 3, rows: 1, count: 1, every: 999, up: 3, ...extra } });
/** Run till something is all the way up, and say where it is. */
const untilUp = (s) => {
  for (let n = 0; n < 600 && !s.ups.some((u) => u.state === 'up'); n++) W.step(s, 1 / 60);
  const u = s.ups.find((q) => q.state === 'up');
  return { u, p: W.upPos(s, u) };
};

test('fifteen levels: ten plain, then five strange ones (then fifteen of Peekaboo Team)', () => {
  assert.equal(W.LEVELS.length, 30);
  assert.ok(W.LEVELS.slice(15).every((L) => L.team) && W.LEVELS.slice(0, 15).every((L) => !L.team));
  const odd = W.LEVELS.slice(10, 15);
  assert.ok(odd[0].you && odd[1].shh && odd[2].belt && odd[3].grow && odd[4].whole);
  assert.ok(W.LEVELS.slice(0, 10).every((L) => !L.you && !L.shh && !L.belt && !L.grow && !L.whole));
  for (const L of W.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot finishes every level', () => {
  for (let i = 0; i < W.LEVELS.length; i++) {
    for (const tries of [1, 2, 3]) {
      const s = W.newRound(i, tries, { seed: 100 * tries + i });
      const done = run(s, 400, true).find((e) => e.type === 'done');
      assert.ok(done?.won, `${W.LEVELS[i].name} seed ${tries}`);
      assert.ok(done.stars >= 1 && done.stars <= 3);
    }
  }
});

test('even doing nothing, a level ends (no losing), with one star', () => {
  for (const i of [0, 3, 11, 12]) {
    const s = W.newRound(i);
    const done = run(s, 400).find((e) => e.type === 'done');
    assert.ok(done?.won, W.LEVELS[i].name);
    assert.equal(done.stars, 1);
  }
});

test('bop a piñata while it is up: candy; a click on grass just whiffs', () => {
  const s = lab();
  const { p } = untilUp(s);
  assert.equal(W.bop(s, p.x + 0.9, p.y + 0.9), false);
  assert.ok(W.takeEvents(s).some((e) => e.type === 'whiff'));
  W.bop(s, p.x, p.y);
  const bopEv = W.takeEvents(s).find((e) => e.type === 'bop');
  assert.equal(bopEv.candy, 1);
  assert.equal(s.candy, 1);
  const done = run(s, 5).find((e) => e.type === 'done');
  assert.equal(done.misses, 0);
  assert.equal(done.stars, 3);
});

test('a piñata that ducks back down unbopped is a miss', () => {
  const s = lab({ count: 2, every: 1 });
  const seen = run(s, 30);
  assert.equal(seen.filter((e) => e.type === 'miss').length, 2);
  assert.equal(s.misses, 2);
});

test('bopping a helper is an oops and counts as a miss; leaving it is fine', () => {
  const s = lab({ friends: 1 });
  const { p } = untilUp(s);
  assert.equal(s.ups[0].kind, 'friend');
  W.bop(s, p.x, p.y);
  assert.ok(W.takeEvents(s).some((e) => e.type === 'oops'));
  assert.equal(s.misses, 1);
  const s2 = lab({ friends: 1 });
  run(s2, 30);
  assert.equal(s2.misses, 0);
});

test('a tough piñata takes three bops; a golden one is worth five', () => {
  const s = lab({ tough: 1 });
  const { u, p } = untilUp(s);
  assert.equal(u.kind, 'tough');
  W.bop(s, p.x, p.y);
  W.bop(s, p.x, p.y);
  assert.equal(W.takeEvents(s).filter((e) => e.type === 'crack').length, 2);
  assert.equal(s.candy, 0);
  W.bop(s, p.x, p.y);
  assert.equal(s.candy, 1);
  const g = lab({ gold: 1 });
  const up = untilUp(g);
  assert.equal(up.u.kind, 'gold');
  W.bop(g, up.p.x, up.p.y);
  assert.equal(g.candy, W.GOLD_CANDY);
});

test('Tunnel Trail: a dirt trail shows the way before it pops up', () => {
  const s = lab({ trail: true });
  run(s, 1.3);
  assert.equal(s.trails.length, 1);
  assert.equal(s.ups.length, 0);
  const to = s.trails[0].to;
  run(s, 1.2);
  assert.equal(s.ups[0].hole, to);
});

test('You\'re the Piñata: pop up by candy to grab it; the mallet bonks you if you stay', () => {
  const s = W.newRound(10);
  run(s, 2);
  const c = s.candies[0];
  assert.ok(c, 'candy turned up');
  const h = s.holes[c.hole];
  assert.ok(W.bop(s, h.x, h.y));
  run(s, 0.6);
  assert.equal(s.candy, 1);
  // Sit still: sooner or later the mallet comes down on you.
  const seen = run(s, 20);
  assert.ok(seen.some((e) => e.type === 'bonk'));
  assert.ok(s.bonks >= 1 && W.starsNow(s) < 3);
  // Click your own hole to duck.
  const me = s.you;
  run(s, 2);
  if (me.hole >= 0 && me.going === -1 && me.dizzy <= 0) {
    W.bop(s, s.holes[me.hole].x, s.holes[me.hole].y);
    assert.ok(W.takeEvents(s).some((e) => e.type === 'duck'));
  }
});

test('Shh!: bopping a sleeper wakes it (a miss); an unbopped drum wakes one too', () => {
  const s = W.newRound(11);
  const sl = s.sleepers[0];
  W.bop(s, sl.x, sl.y);
  assert.ok(W.takeEvents(s).some((e) => e.type === 'wake' && e.why === 'bop'));
  assert.equal(s.misses, 1);
  const seen = run(s, 12);
  assert.ok(seen.some((e) => e.type === 'wake' && e.why === 'drum'));
});

test('Conveyor Belt: the holes slide along their rows, each row its own way', () => {
  const s = W.newRound(12);
  const x0 = s.holes.map((h) => h.x);
  run(s, 0.5);
  assert.ok(s.holes[0].x > x0[0]);
  assert.ok(s.holes[W.LEVELS[12].cols].x < x0[W.LEVELS[12].cols]);
});

test('Giant Mallet: the mallet grows with each bop, up to a size', () => {
  const s = W.newRound(13);
  const r0 = s.malletR;
  const { p } = untilUp(s);
  W.bop(s, p.x, p.y);
  if (s.ups.some((u) => u.wasBopped)) assert.ok(s.malletR > r0);
  s.malletR = 99;
  for (let i = 0; i < 3; i++) {
    const q = untilUp(s);
    if (!q.u) break;
    W.bop(s, q.p.x, q.p.y);
    run(s, 0.5);
  }
  assert.ok(s.malletR <= 99);
});

test('The Whole Piñata: bop the nose; paws and tails just giggle', () => {
  const s = W.newRound(14);
  const { p: _ } = untilUp(s);
  run(s, 0.3);
  const paw = s.ups.find((u) => u.kind !== 'nose' && u.state === 'up');
  if (paw) {
    const q = W.upPos(s, paw);
    W.bop(s, q.x, q.y);
    assert.ok(W.takeEvents(s).some((e) => e.type === 'giggle'));
    assert.equal(s.noses, 0);
  }
  const nose = s.ups.find((u) => u.kind === 'nose');
  const q = W.upPos(s, nose);
  W.bop(s, q.x, q.y);
  assert.ok(W.takeEvents(s).some((e) => e.type === 'nose'));
  assert.equal(s.noses, 1);
  assert.ok(W.progress(s) > 0);
});

test('the same seed makes the same parade', () => {
  const a = W.newRound(9, 2), b = W.newRound(9, 2);
  run(a, 20, true);
  run(b, 20, true);
  assert.equal(a.candy, b.candy);
  assert.equal(a.misses, b.misses);
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawPinata, drawDrum } = await import('../js/whacklab/scene.js');
  const ctx = fakeCtx();
  for (let i = 0; i < W.LEVELS.length; i++) {
    const s = W.newRound(i);
    const scene = createScene();
    scene.pointer.x = 400; scene.pointer.y = 300; scene.pointer.on = true;
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84 });
    for (let n = 0; n < 60 * 200 && s.phase !== 'done'; n++) {
      W.autoplay(s);
      W.step(s, 1 / 60);
      for (const e of W.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (n % 40 === 0) scene.draw(ctx, s, n % 80 ? 390 : 1280, 800, 1000 + n * 16, { top: 76, bottom: 8 });
    }
    for (let k = 0; k < 5; k++) { scene.update(0.5); scene.draw(ctx, s, 1280, 800, 99000 + k * 500, {}); }
  }
  for (const kind of ['pinata', 'tough', 'gold', 'friend', 'nose', 'paw', 'tail', 'you']) drawPinata(ctx, 50, 50, 30, { kind, hp: 2, t: 1 });
  drawDrum(ctx, 50, 50, 30, 1);
  assert.deepEqual(ctx.__bad, []);
});
