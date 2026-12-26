import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/lulllab/round.js';

const DT = 1 / 60;
const run = (s, secs, robot = false, opts) => {
  const seen = [];
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) {
    if (robot) S.autoplay(s, DT, opts);
    S.step(s, DT);
    seen.push(...S.takeEvents(s));
  }
  return seen;
};
/** Step until time t (or just past it). */
const until = (s, t) => {
  const seen = [];
  while (s.t < t - 1e-9 && s.phase !== 'done') { S.step(s, Math.min(DT, t - s.t)); seen.push(...S.takeEvents(s)); }
  return seen;
};
const level = (name) => S.LEVELS.findIndex((L) => L.name === name);

test('thirty levels: ten plain, five strange ones, then new bedtimes', () => {
  assert.equal(S.LEVELS.length, 30);
  const odd = S.LEVELS.slice(10, 15);
  assert.ok(odd[0].apex && odd[1].pillow && odd[2].awake && odd[3].dream && odd[4].giant);
  assert.ok(S.LEVELS.slice(0, 10).every((L) => !L.apex && !L.pillow && !L.awake && !L.dream && !L.giant));
  for (const L of S.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot pats every level to sleep, with or without slips', () => {
  for (let i = 0; i < S.LEVELS.length; i++) {
    for (const [tries, slip] of [[1, 0], [2, 0.15], [3, 0.3]]) {
      const s = S.newRound(i, tries);
      const done = run(s, 400, true, { slip }).find((e) => e.type === 'done');
      assert.ok(done?.won, `${S.LEVELS[i].name} try ${tries}`);
      assert.ok(done.stars >= 1 && done.stars <= 3);
      if (!slip) assert.equal(done.stars, 3, S.LEVELS[i].name);
    }
  }
});

test('a pat right as it lands makes the next bounce lower; no pat, it giggles and goes higher', () => {
  const s = S.newRound(0);
  const b = s.bunnies[0];
  until(s, S.targetAt(s, b) - 0.02);
  assert.ok(S.tap(s));
  const seen = until(s, s.t + 0.05);
  assert.ok(seen.some((e) => e.type === 'pat'));
  const land = seen.find((e) => e.type === 'land');
  assert.ok(land.patted && Math.abs(land.H - 0.8) < 1e-9);
  assert.equal(s.misses, 0);
  // the next landing goes by with no pat
  const H = b.H;
  const later = until(s, S.targetAt(s, b) + S.LEVELS[0].win + 0.05);
  assert.ok(later.some((e) => e.type === 'giggle'));
  assert.equal(s.misses, 1);
  assert.ok(b.H > H);
});

test('a pat just after the landing still counts', () => {
  const s = S.newRound(0);
  const b = s.bunnies[0];
  until(s, S.targetAt(s, b) + 0.1);
  assert.ok(b.lateUntil != null);
  S.tap(s);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'pat'));
  assert.ok(Math.abs(b.H - 0.8) < 1e-9);
  until(s, s.t + 0.5);
  assert.equal(s.misses, 0);
});

test('a tap at the wrong time is a miss, but nothing is lost', () => {
  const s = S.newRound(0);
  const b = s.bunnies[0];
  until(s, b.at + b.T / 2);
  S.tap(s);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'whiff'));
  assert.equal(s.misses, 1);
  assert.equal(b.H, 1);
  assert.equal(S.starsNow(s), 3);
  s.misses = 7;
  assert.equal(S.starsNow(s), 1);
});

test('pats bring it down to sleep, and the level is done', () => {
  const s = S.newRound(0);
  const seen = run(s, 60, true);
  const asleep = seen.find((e) => e.type === 'asleep');
  assert.ok(asleep);
  assert.ok(s.bunnies[0].asleep);
  assert.equal(seen.at(-1).type, 'done');
  assert.equal(S.progress(s), 1);
});

test('two bunnies keep their own rhythm; a pat goes to the one landing', () => {
  const s = S.newRound(level('Two Bunnies'));
  const [a, b] = s.bunnies;
  assert.notEqual(a.T, b.T);
  const first = S.targetAt(s, a) < S.targetAt(s, b) ? a : b;
  until(s, S.targetAt(s, first) - 0.01);
  S.tap(s);
  assert.ok(first.patted);
  assert.ok(!(first === a ? b : a).patted);
});

test('Star Catcher: a tap at the top of a bounce grabs the star', () => {
  const s = S.newRound(level('Star Catcher'));
  const b = s.bunnies[0];
  let k = 0;
  while (!b.star && k++ < 30) { until(s, S.targetAt(s, b) - 0.01); S.tap(s); until(s, s.t + 0.05); }
  assert.ok(b.star);
  until(s, b.at + b.T / 2);
  S.tap(s);
  const seen = S.takeEvents(s);
  assert.ok(seen.some((e) => e.type === 'star'));
  assert.equal(s.stars, 1);
  assert.ok(!b.star);
});

test('Alarm Clock: it ticks, then rings and wakes them a bit, unless you click it', () => {
  const L = S.LEVELS[level('Alarm Clock')];
  const s = S.newRound(level('Alarm Clock'));
  const seen = until(s, L.alarm + 0.1);
  assert.ok(seen.some((e) => e.type === 'clock'));
  assert.ok(s.bunnies[0].H >= S.WAKE_H);
  s.bunnies[0].H = 0.3;
  const rang = until(s, s.t + 4.1);
  assert.ok(rang.some((e) => e.type === 'ring'));
  assert.ok(s.bunnies[0].H >= S.WAKE_H - 1e-9);
  // the next one: switch it off
  const t = until(s, s.t + 1.3 + L.alarm + 0.1);
  assert.ok(t.some((e) => e.type === 'clock'));
  S.tap(s, s.clock.x);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'clockOff'));
  assert.ok(!until(s, s.t + 4.5).some((e) => e.type === 'ring'));
  // never on top of the trampoline
  assert.ok(L.lanes.every((x) => Math.abs(x - (s.clock?.x ?? 0)) > 1.7 || !s.clock));
});

test('Baby Bunny Party: once one is asleep it hops off, and the next one hops on', () => {
  const i = level('Baby Bunny Party');
  const s = S.newRound(i);
  const seen = run(s, 300, true);
  const arrive = seen.filter((e) => e.type === 'arrive').length;
  assert.equal(arrive, S.LEVELS[i].queue.length - S.LEVELS[i].lanes.length);
  assert.equal(seen.filter((e) => e.type === 'asleep').length, S.LEVELS[i].queue.length);
});

test('Backwards Bounce: pat at the top; the top going by is a giggle', () => {
  const s = S.newRound(level('Backwards Bounce'));
  const b = s.bunnies[0];
  assert.ok(Math.abs(S.targetAt(s, b) - (b.at + b.T / 2)) < 1e-9);
  until(s, S.targetAt(s, b));
  S.tap(s);
  assert.ok(b.patted);
  const seen = until(s, b.at + b.T + 0.02);
  assert.ok(seen.find((e) => e.type === 'land').patted);
  assert.ok(b.H < 1);
  assert.equal(b.lateUntil, null);
  const H = b.H;
  const g = until(s, S.targetAt(s, b) + 0.4);
  assert.ok(g.some((e) => e.type === 'giggle'));
  until(s, b.at + b.T + 0.02);
  assert.ok(b.H > H);
});

test('Pillow Fort: tap while it is up high for a pillow; at the landing it is a miss', () => {
  const s = S.newRound(level('Pillow Fort'));
  const b = s.bunnies[0];
  until(s, b.at + b.T / 2);
  S.tap(s);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'pillow'));
  assert.equal(s.pillows, 1);
  until(s, b.at + b.T - 0.02);
  S.tap(s);
  assert.ok(S.takeEvents(s).some((e) => e.type === 'whiff' && e.pillow));
  assert.equal(s.misses, 1);
});

test("You're the Bunny: pats send it higher, up to the moon", () => {
  const s = S.newRound(level("You're the Bunny"));
  const b = s.bunnies[0];
  const H = b.H;
  until(s, S.targetAt(s, b) - 0.01);
  S.tap(s);
  until(s, s.t + 0.05);
  assert.ok(b.H > H);
  const seen = run(s, 120, true);
  assert.ok(seen.some((e) => e.type === 'done'));
  assert.ok(b.H >= S.MOON_H);
  assert.ok(!b.asleep);
});

test('Dream Hop: the same bounce takes longer, then shorter, as the dream drifts', () => {
  const s = S.newRound(level('Dream Hop'));
  const seen = [];
  for (let n = 0; n < 60 * 20; n++) { S.step(s, DT); if (n % 30 === 0) seen.push(s.g); }
  assert.ok(Math.max(...seen) > 1.4 && Math.min(...seen) < 0.6);
});

test('The Giant Bunny: it lands somewhere new; click near its shadow (Space does nothing)', () => {
  const s = S.newRound(level('The Giant Bunny'));
  const b = s.bunnies[0];
  assert.ok(Math.abs(b.landX - b.x) >= 2);
  until(s, S.targetAt(s, b) - 0.01);
  S.tap(s, null);
  assert.ok(!b.patted);
  S.tap(s, (b.landX + 6) % S.W);
  assert.ok(!b.patted);
  S.tap(s, b.landX + 0.4);
  assert.ok(b.patted);
  const to = b.landX;
  until(s, s.t + 0.05);
  assert.equal(b.x, to);
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawJellyBunny, BUNNY_COLORS } = await import('../js/lulllab/scene.js');
  const ctx = fakeCtx();
  for (let i = 0; i < S.LEVELS.length; i++) {
    const s = S.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84 });
    for (let n = 0; n < 60 * 200 && s.phase !== 'done'; n++) {
      S.autoplay(s, DT, { slip: 0.15 });
      if (n % 97 === 0) S.tap(s, n % 2 ? null : 3);
      S.step(s, DT);
      for (const e of S.takeEvents(s)) scene.onEvent(e, s);
      scene.update(DT);
      if (n % 23 === 0) scene.draw(ctx, s, n % 46 ? 390 : 1280, 800, 1000 + n * 16, { top: 76, bottom: 8 });
    }
    assert.equal(s.phase, 'done', S.LEVELS[i].name);
    for (let k = 0; k < 5; k++) { scene.update(0.5); scene.draw(ctx, s, 1280, 800, 99000 + k * 500, {}); }
  }
  BUNNY_COLORS.forEach((c, i) => drawJellyBunny(ctx, 50, 50, 40, { color: c, size: 0.6 + i * 0.1, squash: i / 4 - 1, open: i / 7, asleep: i % 3 === 0, giggle: i % 2 }));
  const p = createScene().toWorld(640, 400);
  assert.ok(Number.isFinite(p.x) && Number.isFinite(p.h));
  assert.deepEqual(ctx.__bad, []);
});

// ---- Levels 16-30 ------------------------------------------------------------------------------

test('Side to Side hops along; twins share a pat; hiccups hang in the air', () => {
  const s = S.newRound(level('Side to Side'));
  const xs = run(s, 60, true).filter((e) => e.type === 'land').map((e) => e.x);
  assert.deepEqual(xs.slice(0, 5), [6, 9.5, 6, 2.5, 6]);
  const t = S.newRound(level('Twin Bunnies'));
  until(t, S.targetAt(t, t.bunnies[0]) - 0.05);
  S.tap(t);
  assert.ok(t.bunnies.every((b) => b.patted));
  until(t, S.targetAt(t, t.bunnies[0]) + 0.01);
  until(t, S.targetAt(t, t.bunnies[0]) + 0.4);
  assert.equal(t.misses, 1, 'both missed: one miss');
  const h = S.newRound(level('Hiccups!'));
  const b = h.bunnies[0];
  b.hic = S.HIC;
  const due = S.targetAt(h, b);
  const seen = until(h, due - 0.05);
  assert.ok(seen.some((e) => e.type === 'hic'));
  assert.ok(Math.abs(S.targetAt(h, b) - due - S.HIC) < 0.05);
});

test('Counting Sheep: one pat each; the choir keeps time; each pat makes the rush one quicker', () => {
  const i = level('Counting Sheep'), n = S.LEVELS[i].queue.length;
  const s = S.newRound(i);
  assert.equal(run(s, 200, true).filter((e) => e.type === 'pat').length, n);
  const c = S.newRound(level('Bunny Choir'));
  const T = c.bunnies[0].T;
  for (let k = 0; k < 60 * 8; k++) { S.autoplay(c, DT); S.step(c, DT); for (const b of c.bunnies) if (!b.asleep && !b.gone) assert.equal(b.T, T); }
  const f = S.newRound(level('Faster, Faster'));
  const T0 = f.bunnies[0].T0;
  run(f, 5, true);
  assert.ok(f.bunnies[0].T0 < T0);
});
