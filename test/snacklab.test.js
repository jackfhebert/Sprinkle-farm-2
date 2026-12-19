import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/snacklab/round.js';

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
const level = (name) => S.LEVELS.findIndex((L) => L.name === name);
/** A throw that the round's own look-ahead says lands in a mouth. */
function goodThrow(s, kind = s.tray[s.pick]) {
  for (let a = 0.2; a < 1.45; a += 0.05) {
    for (let k = 0.35; k <= 1.001; k += 0.03) {
      const px = -Math.cos(a) * S.MAX_PULL * k, py = Math.sin(a) * S.MAX_PULL * k;
      const v = S.velocityFor(px, py);
      if (S.lookAhead(s, kind, v.vx, v.vy)) return { px, py };
    }
  }
  return null;
}

test('fifteen levels: ten plain, then five strange ones', () => {
  assert.equal(S.LEVELS.length, 15);
  const odd = S.LEVELS.slice(10);
  assert.ok(odd[0].flip && odd[1].rain && odd[2].bubbles && odd[3].snack && odd[4].bouncy);
  for (const k of ['flip', 'rain', 'bubbles', 'snack', 'bouncy']) assert.ok(S.LEVELS.slice(0, 10).every((L) => !L[k]), k);
  for (const L of S.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot fills every tummy, with or without slips', () => {
  for (let i = 0; i < S.LEVELS.length; i++) {
    for (const [tries, slip] of [[1, 0], [2, 0.15], [3, 0.3]]) {
      const s = S.newRound(i, tries);
      const done = run(s, 300, true, { slip }).find((e) => e.type === 'done');
      assert.ok(done?.won, `${S.LEVELS[i].name} try ${tries}`);
      if (!slip) assert.ok(done.stars >= 2, S.LEVELS[i].name);
      assert.ok(s.monsters.every((m) => m.full && m.fill >= m.need));
    }
  }
});

test('pull back and let go: the snack flies the other way, and a good throw gets eaten', () => {
  const s = S.newRound(0);
  assert.equal(S.throwFood(s, 0.1, 0.1), false, 'a tiny pull does nothing');
  const v = S.velocityFor(-1, 1);
  assert.ok(v.vx > 0 && v.vy < 0);
  const far = S.velocityFor(-10, 0);
  assert.ok(Math.abs(far.vx - S.MAX_PULL * S.POWER) < 1e-9, 'a long pull is capped');
  const kind = s.tray[s.pick];
  const g = goodThrow(s);
  assert.ok(S.throwFood(s, g.px, g.py));
  assert.equal(S.canThrow(s), false, 'a moment before the next one');
  const seen = run(s, 3);
  const eat = seen.find((e) => e.type === 'eat');
  assert.equal(eat.kind, kind);
  assert.equal(s.monsters[0].fill, 1);
  assert.deepEqual(s.monsters[0].tummy, [kind]);
  assert.equal(s.misses, 0);
});

test('a miss lands on the grass and counts; stars by misses', () => {
  const s = S.newRound(0);
  S.throwFood(s, 1, -0.5);   // backwards, off the left side
  const seen = run(s, 4);
  assert.ok(seen.some((e) => e.type === 'miss' && e.counts));
  assert.equal(s.misses, 1);
  assert.equal(s.foods.length, 0);
  assert.equal(S.starsNow(s), 3);
  s.misses = 3; assert.equal(S.starsNow(s), 2);
  s.misses = 6; assert.equal(S.starsNow(s), 1);
});

test('pick a snack from the tray; it refills after a throw', () => {
  const s = S.newRound(1);
  assert.equal(s.tray.length, 3);
  const p = S.TRAY[2];
  assert.equal(S.slotAt(s, p.x, p.y), 2);
  assert.ok(S.pickSlot(s, 2));
  const kind = s.tray[2];
  S.throwFood(s, -1.5, 1.5);
  assert.equal(s.foods[0].kind, kind);
  assert.equal(s.tray.length, 3);
});

test('chillies give hiccups, fizzy candy burps, sour ones get spat out', () => {
  const feed = (i, kind) => {
    const s = S.newRound(i);
    s.tray[s.pick] = kind;
    const g = goodThrow(s, kind);
    S.throwFood(s, g.px, g.py);
    return [s, run(s, 3)];
  };
  const [a, ea] = feed(level('Hiccups'), 'chilli');
  assert.ok(ea.some((e) => e.type === 'hot'));
  assert.ok(a.monsters[0].hic > a.t - 3);
  const [, eb] = feed(level('Yum Yum'), 'fizz');
  assert.ok(eb.some((e) => e.type === 'burp'));
  const [c, ec] = feed(level('Picky Eater'), 'lemon');
  assert.ok(ec.some((e) => e.type === 'yuck'));
  assert.equal(c.monsters[0].fill, 0);
  assert.equal(c.misses, 1);
});

test('cravings: the craved snack fills twice as fast, and is always in the tray', () => {
  const s = S.newRound(level('Cravings'));
  const m = s.monsters[0];
  assert.ok(m.crave && s.tray.includes(m.crave));
  const want = m.crave;
  S.pickSlot(s, s.tray.indexOf(want)) || assert.equal(s.tray[s.pick], want);
  const g = goodThrow(s);
  S.throwFood(s, g.px, g.py);
  const seen = run(s, 3);
  assert.ok(seen.some((e) => e.type === 'eat' && e.craved));
  assert.equal(m.fill, 2);
  assert.ok(m.crave && s.tray.includes(m.crave), 'a new craving, in the tray too');
  // a picky eater spits out anything else
  const p = S.newRound(level('Picky Eater'));
  const other = S.FOODS.bear && p.monsters[0].crave === 'bear' ? 'worm' : 'bear';
  p.tray[p.pick] = other;
  const h = goodThrow(p, other);
  S.throwFood(p, h.px, h.py);
  assert.ok(run(p, 3).some((e) => e.type === 'nope'));
  assert.equal(p.monsters[0].fill, 0);
});

test('full up, the monster falls asleep and the level ends', () => {
  const s = S.newRound(0);
  const m = s.monsters[0];
  m.fill = m.need - 1;
  const g = goodThrow(s);
  S.throwFood(s, g.px, g.py);
  const seen = run(s, 6);
  assert.ok(seen.some((e) => e.type === 'full'));
  const done = seen.find((e) => e.type === 'done');
  assert.ok(done.won);
  assert.equal(done.stars, 3);
  assert.equal(S.progress(s), 1);
});

test('the jelly wall bounces snacks back', () => {
  const s = S.newRound(level('Jelly Wall'));
  S.throwFood(s, -2.4, 0.2);   // flat and hard, straight at the wall
  const seen = run(s, 4);
  assert.ok(!seen.some((e) => e.type === 'eat'));
  assert.ok(seen.some((e) => e.type === 'miss'));
});

test('Upside Down: the same rules, drawn the other way up (the screen flips)', async () => {
  const { createScene } = await import('../js/snacklab/scene.js');
  const { fakeCtx } = await import('./fake-ctx.js');
  const s = S.newRound(level('Upside Down'));
  const scene = createScene();
  scene.draw(fakeCtx(), s, 1000, 700, 0, {});
  const { u, ox, oy } = scene.view;
  const p = scene.toWorld(ox + 3 * u, oy + 2 * u);
  assert.ok(Math.abs(p.x - 3) < 1e-9 && Math.abs(p.y - (S.H - 2)) < 1e-9);
});

test('Snack Rain: no throwing; the monster follows the pointer and catches what falls', () => {
  const s = S.newRound(level('Snack Rain'));
  assert.equal(s.tray.length, 0);
  assert.equal(S.canThrow(s), false);
  S.setAim(s, 3);
  run(s, 2);
  assert.ok(Math.abs(s.monsters[0].x - 3) < 0.01);
  const seen = run(s, 40, true);
  assert.ok(seen.some((e) => e.type === 'eat'));
  // a sweet one dropped counts as a miss; a sour one dropped doesn't
  const t = S.newRound(level('Snack Rain'));
  t.rainAt = 999;
  t.foods.push({ id: 900, kind: 'lemon', x: 14, y: 6, vx: 0, vy: 1, spin: 0, bounces: 0, rest: 0, age: 0, bubble: null, free: 0 });
  t.foods.push({ id: 901, kind: 'bear', x: 2, y: 6, vx: 0, vy: 1, spin: 0, bounces: 0, rest: 0, age: 0, bubble: null, free: 0 });
  run(t, 3);
  assert.equal(t.misses, 1);
});

test('Bubble Burps: a snack in a bubble floats away until you pop it', () => {
  const s = S.newRound(level('Bubble Burps'));
  assert.ok(s.bubbles.length >= 3);
  const b = s.bubbles[0];
  const p = S.bubbleAt(b);
  s.foods.push({ id: 900, kind: 'bear', x: p.x - 0.6, y: p.y, vx: 3, vy: 0, spin: 0, bounces: 0, rest: 0, age: 0, bubble: null, free: 0 });
  const seen = run(s, 0.5);
  assert.ok(seen.some((e) => e.type === 'trap'));
  const f = s.foods.find((q) => q.id === 900);
  assert.equal(f.bubble, b.id);
  const y = f.y;
  run(s, 0.5);
  assert.ok(f.y < y, 'it floats up');
  const q = S.bubbleAt(b);
  assert.ok(S.popAt(s, q.x, q.y));
  assert.equal(f.bubble, null);
  assert.equal(S.popAt(s, -5, -5), false);
});

test("You're the Snack: you wiggle once in the air; it giggles and spits you out", () => {
  const s = S.newRound(level("You're the Snack"));
  assert.deepEqual(s.tray, ['me']);
  assert.equal(S.wiggle(s), false, 'not flying yet');
  S.throwFood(s, -1.5, 1.2);
  run(s, 0.2);
  const f = s.foods[0];
  const vy = f.vy;
  assert.ok(S.wiggle(s));
  assert.ok(f.vy < vy);
  assert.equal(S.wiggle(s), false, 'only once a throw');
  const t = S.newRound(level("You're the Snack"));
  const g = goodThrow(t);
  S.throwFood(t, g.px, g.py);
  const seen = run(t, 3);
  assert.ok(seen.some((e) => e.type === 'giggle'));
  assert.equal(t.monsters[0].fill, 1);
  assert.equal(t.misses, 0);
});

test('Bounce House: snacks bounce off the walls and the ceiling', () => {
  const s = S.newRound(level('Bounce House'));
  S.throwFood(s, 2.2, 0.2);   // hard, backwards into the left wall
  run(s, 0.6);
  const f = s.foods[0];
  assert.ok(f.x >= S.FOOD_R - 1e-9 && f.vx > 0, 'back off the wall');
  const t = S.newRound(level('Bounce House'));
  S.throwFood(t, -0.3, 2.6);  // straight up into the ceiling
  run(t, 0.9);
  assert.ok(t.foods[0].vy > 0 && t.foods[0].y >= S.FOOD_R - 1e-9);
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawFood, drawGummyMonster } = await import('../js/snacklab/scene.js');
  const ctx = fakeCtx();
  for (let i = 0; i < S.LEVELS.length; i++) {
    const s = S.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84 });
    for (let n = 0; n < 60 * 120 && s.phase !== 'done'; n++) {
      S.autoplay(s, DT, { slip: 0.15 });
      if (n % 50 === 10 && !s.level.rain) S.setPull(s, -1.4, 1.2);
      if (n % 50 === 30) S.setPull(s, null);
      S.step(s, DT);
      for (const e of S.takeEvents(s)) scene.onEvent(e, s);
      scene.update(DT);
      if (n % 17 === 0) scene.draw(ctx, s, n % 34 ? 390 : 1280, 800, 1000 + n * 16, { top: 76, bottom: 8 });
    }
    assert.equal(s.phase, 'done', S.LEVELS[i].name);
    for (let k = 0; k < 3; k++) { scene.update(0.5); scene.draw(ctx, s, 1280, 800, 99000 + k * 500, {}); }
  }
  for (const k of Object.keys(S.FOODS)) drawFood(ctx, 50, 50, 12, k, 1);
  drawGummyMonster(ctx, { bx: 100, by: 100, r: 60, mx: 90, my: 70, mr: 30, tummy: ['bear', 'worm', 'lolly'], full: 1, yuck: true, hot: true, happy: true, up: true, flipY: true, t: 2 });
  assert.deepEqual(ctx.__bad, []);
});
