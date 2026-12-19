import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/toastlab/round.js';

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
/** A round with just these meteors in it (and no more waves). */
const only = (i, ...ms) => {
  const s = S.newRound(i);
  s.wave = s.level.waves.length;
  s.meteors = ms.map((m, k) => ({ id: 100 + k, heat: 0, fresh: 0, spin: 0, roll: 0, vx: 0, vy: 0, r: S.RADIUS[m.size], ...m }));
  return s;
};

test('fifteen levels: ten plain, then five strange ones', () => {
  assert.equal(S.LEVELS.length, 15);
  const odd = S.LEVELS.slice(10);
  assert.ok(odd[0].mug && odd[1].stick && odd[2].twin && odd[3].recoil && odd[4].meteor);
  assert.ok(S.LEVELS.slice(0, 10).every((L) => !L.mug && !L.stick && !L.twin && !L.recoil && !L.meteor));
  for (const L of S.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot toasts every level, with or without slips', () => {
  for (let i = 0; i < S.LEVELS.length; i++) {
    for (const [tries, slip] of [[1, 0], [2, 0.15], [3, 0.3]]) {
      const s = S.newRound(i, tries);
      const done = run(s, 300, true, { slip }).find((e) => e.type === 'done');
      assert.ok(done?.won, `${S.LEVELS[i].name} try ${tries}`);
      if (!slip) assert.equal(done.stars, 3, S.LEVELS[i].name);
      if (!S.LEVELS[i].meteor && !S.LEVELS[i].mug) assert.ok(s.toasted >= S.totalToast(S.LEVELS[i]), S.LEVELS[i].name);
    }
  }
});

test('a puff toasts a big meteor into two smaller ones, and a tiny one into a s\'more', () => {
  const s = only(0, { x: 8, y: 3, size: 3 });
  s.ship.x = 8; s.ship.y = 6; s.ship.a = -Math.PI / 2;
  assert.ok(S.fire(s));
  const seen = run(s, 0.4);
  assert.ok(seen.some((e) => e.type === 'split'));
  assert.deepEqual(s.meteors.map((m) => m.size), [2, 2]);
  const t = only(0, { x: 8, y: 4.5, size: 1 }, { x: 1, y: 1, size: 1 });
  t.ship.x = 8; t.ship.y = 6; t.ship.a = -Math.PI / 2;
  S.fire(t);
  assert.ok(run(t, 0.3).some((e) => e.type === 'smore'));
  assert.equal(t.smores, 1);
  // a puff can't go again straight away
  assert.ok(S.fire(t) || t.cool === 0);
  t.cool = 0.1;
  assert.equal(S.fire(t), false);
});

test('a bump only makes the rocket sticky for a moment; stars by bumps', () => {
  const s = only(0, { x: 8.2, y: 7, size: 2 });
  s.ship.x = 8; s.ship.y = 7; s.ship.grace = 0;
  const seen = run(s, 0.1);
  assert.ok(seen.some((e) => e.type === 'bump'));
  assert.equal(s.bumps, 1);
  assert.ok(s.ship.stuck > 0 && s.ship.grace > 0);
  assert.equal(s.meteors.length, 1, 'the meteor bounces off');
  // stuck, it can still puff
  assert.ok(S.fire(s));
  assert.equal(S.starsNow(s), 3);
  s.bumps = 3; assert.equal(S.starsNow(s), 2);
  s.bumps = 6; assert.equal(S.starsNow(s), 1);
});

test('everything floats off one edge and back in at the other', () => {
  const s = only(0, { x: 15.9, y: 5, size: 1, vx: 2 });
  s.ship.x = 2; s.ship.y = 2;
  run(s, 0.2);
  assert.ok(s.meteors[0].x < 1);
  assert.ok(Math.abs(S.delta(15.5, 5, 0.5, 5).dx - 1) < 1e-9);
});

test('the rocket faces the pointer and floats after it; arrow keys steer it', () => {
  const s = only(0, { x: 1, y: 1, size: 1 });
  s.ship.x = 4; s.ship.y = 5;
  S.setAim(s, 12, 5);
  run(s, 0.5);
  assert.ok(Math.abs(s.ship.a) < 0.01);
  assert.ok(s.ship.x > 5);
  run(s, 3);
  assert.ok(s.ship.x < 11.4 && Math.abs(s.ship.vx) < 0.1, 'stops short of the pointer');
  S.setAim(s, null);
  S.setMove(s, 0, -1);
  const y = s.ship.y;
  run(s, 0.5);
  assert.ok(s.ship.y < y - 0.5);
  assert.ok(Math.abs(s.ship.a + Math.PI / 2) < 0.01);
});

test('waves come one after another; Extra Toasty big ones take two puffs', () => {
  const i = level('Two Waves');
  const s = S.newRound(i);
  const seen = run(s, 200, true);
  assert.equal(seen.filter((e) => e.type === 'wave').length, 2);
  const t = only(level('Extra Toasty'), { x: 8, y: 3, size: 3 });
  t.ship.x = 8; t.ship.y = 6; t.ship.a = -Math.PI / 2;
  S.fire(t);
  const a = run(t, 0.4);
  assert.ok(a.some((e) => e.type === 'warm'));
  assert.equal(t.meteors.length, 1);
  S.fire(t);
  assert.ok(run(t, 0.4).some((e) => e.type === 'split'));
});

test('Comet Tails: a warning lane, then a comet whizzes straight across (it can\'t be toasted)', () => {
  const s = S.newRound(level('Comet Tails'));
  const seen = run(s, 12);
  const soon = seen.find((e) => e.type === 'cometSoon');
  assert.ok(soon);
  const i = seen.indexOf(soon);
  assert.ok(seen.slice(i).some((e) => e.type === 'comet'));
});

test('Cocoa Mug: it pulls the rocket in (splash: a bump) and dunks meteors', () => {
  const s = only(level('Cocoa Mug'), { x: S.MUG.x + 1.6, y: S.MUG.y, size: 1 });
  s.ship.x = 2; s.ship.y = 1;
  const seen = run(s, 4);
  assert.ok(seen.some((e) => e.type === 'dunk'));
  const t = only(level('Cocoa Mug'), { x: 1, y: 1, size: 1 });
  t.ship.x = S.MUG.x + 2.2; t.ship.y = S.MUG.y; t.ship.grace = 0;
  const b = run(t, 3);
  assert.ok(b.some((e) => e.type === 'bump' && e.what === 'mug'));
  assert.ok(Math.hypot(t.ship.x - S.MUG.x, t.ship.y - S.MUG.y) > S.MUG.r);
});

test('Sticky Space: two of a size that touch clump into one bigger one', () => {
  const s = only(level('Sticky Space'), { x: 4, y: 5, size: 1, vx: 1 }, { x: 5, y: 5, size: 1, vx: -1 });
  s.ship.x = 12; s.ship.y = 2;
  const seen = run(s, 1);
  assert.ok(seen.some((e) => e.type === 'clump'));
  assert.deepEqual(s.meteors.map((m) => m.size), [2]);
  // just-split halves don't clump straight back
  s.ship.x = s.meteors[0].x; s.ship.y = s.meteors[0].y + 3; s.ship.a = -Math.PI / 2;
  S.fire(s);
  run(s, 0.5);
  assert.equal(s.meteors.length, 2);
});

test('Twin Rockets: the mirror rocket puffs too, the other way round', () => {
  const s = only(level('Twin Rockets'), { x: 1, y: 1, size: 1 });
  s.ship.x = 4; s.ship.y = 3; s.ship.a = 0;
  const tw = S.twinOf(s);
  assert.equal(tw.x, S.W - 4);
  assert.equal(tw.y, S.H - 3);
  S.fire(s);
  assert.equal(s.puffs.length, 2);
  assert.ok(s.puffs[0].vx > 0 && s.puffs[1].vx < 0);
});

test('Puff Power: no engines; a puff pushes the rocket the other way', () => {
  const s = only(level('Puff Power'), { x: 1, y: 1, size: 1 });
  s.ship.x = 8; s.ship.y = 5;
  S.setAim(s, 12, 5);
  run(s, 0.5);
  assert.ok(Math.abs(s.ship.x - 8) < 0.01, 'the pointer alone does not move it');
  S.fire(s);
  run(s, 0.3);
  assert.ok(s.ship.x < 7.6, 'whoosh, backwards');
});

test("You're the Meteor: float into the bits to grab them; the campfire stars puff flames at you", () => {
  const s = S.newRound(level("You're the Meteor"));
  assert.equal(S.fire(s), false);
  const q = s.pieces[0];
  s.ship.x = q.x - 0.3; s.ship.y = q.y;
  const seen = run(s, 0.1);
  assert.ok(seen.some((e) => e.type === 'grab'));
  assert.equal(s.got, 1);
  assert.equal(s.pieces.length, 3, 'a new bit floats in');
  assert.ok(run(s, 4).some((e) => e.type === 'campPuff'));
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawRocket, drawMallow, drawSmore } = await import('../js/toastlab/scene.js');
  const ctx = fakeCtx();
  for (let i = 0; i < S.LEVELS.length; i++) {
    const s = S.newRound(i);
    const scene = createScene();
    scene.draw(ctx, s, 1280, 800, 1000, { top: 84 });
    for (let n = 0; n < 60 * 120 && s.phase !== 'done'; n++) {
      S.autoplay(s, DT, { slip: 0.15 });
      S.step(s, DT);
      for (const e of S.takeEvents(s)) scene.onEvent(e, s);
      scene.update(DT);
      if (n % 23 === 0) scene.draw(ctx, s, n % 46 ? 390 : 1280, 800, 1000 + n * 16, { top: 76, bottom: 8 });
    }
    assert.equal(s.phase, 'done', S.LEVELS[i].name);
    for (let k = 0; k < 3; k++) { scene.update(0.5); scene.draw(ctx, s, 1280, 800, 99000 + k * 500, {}); }
  }
  drawRocket(ctx, 50, 50, 40, 1, { thrust: 1, sticky: 1, t: 1 });
  drawMallow(ctx, 50, 50, 30, 1, 1, { toast: 1, awake: true });
  drawSmore(ctx, 50, 50, 20);
  const p = createScene().toWorld(640, 400);
  assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  assert.deepEqual(ctx.__bad, []);
});
