import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/glidelab/round.js';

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
const crop = (o) => ({ id: 900, kind: 'berry', vx: 0, vy: 0, age: 0, ...o });

test('fifteen levels: ten plain, then five strange ones', () => {
  assert.equal(S.LEVELS.length, 15);
  const odd = S.LEVELS.slice(10);
  assert.ok(odd[0].flipEvery && odd[1].kite && odd[2].tag && odd[3].rise && odd[4].twister);
  for (const k of ['flipEvery', 'kite', 'tag', 'rise', 'twister']) assert.ok(S.LEVELS.slice(0, 10).every((L) => !L[k]), k);
  for (const L of S.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot catches every crop it needs, with or without slips', () => {
  for (let i = 0; i < S.LEVELS.length; i++) {
    for (const [tries, slip] of [[1, 0], [2, 0.15], [3, 0.3]]) {
      const s = S.newRound(i, tries);
      const done = run(s, 300, true, { slip }).find((e) => e.type === 'done');
      assert.ok(done?.won, `${S.LEVELS[i].name} try ${tries}`);
      if (!slip) assert.ok(done.stars >= 2, S.LEVELS[i].name);
      assert.ok(s.got >= s.level.need);
    }
  }
});

test('hold to lift the nose, let go to glide down; holding on loops the loop', () => {
  const s = S.newRound(0);
  s.twisters[0].x = 14;
  const g = s.glider;
  g.x = 2; g.y = 5; g.a = 0;
  S.setHold(s, true);
  run(s, 0.3);
  assert.ok(g.a < -0.5, 'nose up');
  const y = g.y;
  run(s, 0.1);
  assert.ok(g.y < y, 'climbing');
  // keep holding: right round to facing the other way
  run(s, 0.6);
  assert.ok(Math.cos(g.a) < 0, 'turned round');
  S.setHold(s, false);
  run(s, 2);
  assert.ok(Math.abs(g.a - (Math.PI - S.DIVE)) < 0.05, 'gliding down, the other way');
});

test('the glider wraps round the sides, bounces off the grass and stays under the top', () => {
  const s = S.newRound(0);
  s.twisters[0].x = 8;
  const g = s.glider;
  g.x = S.W - 0.05; g.y = 4; g.a = 0;
  run(s, 0.1);
  assert.ok(g.x < 1);
  g.y = S.GROUND - 0.5; g.a = 1.2; g.x = 2;
  const seen = run(s, 0.3);
  assert.ok(seen.some((e) => e.type === 'boing'));
  assert.ok(g.y <= S.GROUND - 0.4 + 1e-9);
  assert.equal(s.misses + s.bumps, 0, 'a bounce costs nothing');
  g.y = S.TOP + 0.1; g.a = -1.2;
  S.setHold(s, false);
  run(s, 0.2);
  assert.ok(g.y >= S.TOP - 1e-9);
});

test("the twister's swirl lifts you; a gust cloud blows you along", () => {
  const s = S.newRound(0);
  const w = S.windAt(s, s.twisters[0].x, 5);
  assert.ok(w.y < -2);
  assert.deepEqual(S.windAt(s, s.twisters[0].x + 6, 5), { x: 0, y: 0 });
  const t = S.newRound(level('Puffy Gusts'));
  const gst = t.level.gusts[0];
  assert.ok(S.windAt(t, gst.x, gst.y).x > 2);
  const b = S.newRound(level('Balloon Crops'));
  assert.ok(S.windAt(b, b.twisters[0].x, 5).y > 2, 'Balloon Crops: the wind blows down');
});

test('fly into a crop to catch it; one that lands is a miss; stars by misses', () => {
  const s = S.newRound(0);
  s.tossAt = 999;
  const g = s.glider;
  s.crops.push(crop({ x: g.x + 0.3, y: g.y }));
  const seen = run(s, 0.05);
  assert.ok(seen.some((e) => e.type === 'grab'));
  assert.equal(s.got, 1);
  s.crops.push(crop({ id: 901, x: 12, y: S.GROUND - 0.5 }));
  g.x = 2; g.y = 2;
  const more = run(s, 2);
  assert.ok(more.some((e) => e.type === 'miss'));
  assert.equal(s.misses, 1);
  assert.equal(S.starsNow(s), 3);
  s.misses = 4; assert.equal(S.starsNow(s), 2);
  s.misses = 7; assert.equal(S.starsNow(s), 1);
});

test('the twister tosses crops up, and they float down slowly', () => {
  const s = S.newRound(0);
  const seen = run(s, 1.5);
  assert.ok(seen.some((e) => e.type === 'toss'));
  const c = s.crops[0];
  run(s, 2);
  assert.ok(c.vy <= S.CROP_FALL + 1e-9);
});

test('drippy clouds make you soggy (slow and droopy) for a moment', () => {
  const s = S.newRound(level('Drippy Clouds'));
  const d = s.drips[0];
  s.glider.x = d.x; s.glider.y = d.y;
  const seen = run(s, 0.05);
  assert.ok(seen.some((e) => e.type === 'drip'));
  assert.equal(s.bumps, 1);
  assert.ok(s.glider.soggy > 0 && s.glider.v <= 3.6);
  run(s, 0.2);
  assert.equal(s.bumps, 1, 'once, not every frame');
});

test('Topsy-Turvy: the sky flips over every few seconds', () => {
  const s = S.newRound(level('Topsy-Turvy'));
  const seen = run(s, s.level.flipEvery * 2 + 0.1);
  assert.equal(seen.filter((e) => e.type === 'flip').length, 2);
  assert.equal(s.flipped, false);
});

test('Kite Day: the kite flies downwind of you; hold to reel it in', () => {
  const s = S.newRound(level('Kite Day'));
  S.setAim(s, 5);
  run(s, 2);
  assert.ok(Math.abs(s.kite.ax - 5) < 0.01);
  assert.ok(s.kite.x > s.kite.ax, 'downwind');
  const len = s.kite.len;
  S.setHold(s, true);
  run(s, 0.5);
  assert.ok(s.kite.len < len);
  assert.equal(s.glider.x, s.kite.x, 'the kite does the catching');
});

test('Twister Tag: it chases you and spins you up if it catches you', () => {
  const s = S.newRound(level('Twister Tag'));
  s.tossAt = 999;
  const q = s.twisters[0];
  const g = s.glider;
  g.x = q.x + 3; g.y = 7;
  const x0 = q.x;
  run(s, 0.3);
  assert.ok(q.x > x0, 'it comes after you');
  g.x = q.x; g.y = S.GROUND - 1; g.grace = 0;
  const seen = run(s, 0.05);
  assert.ok(seen.some((e) => e.type === 'spun'));
  assert.equal(s.bumps, 1);
  assert.ok(g.grace > 0);
});

test('Balloon Crops: crops float up, and one that floats off the top is a miss', () => {
  const s = S.newRound(level('Balloon Crops'));
  s.tossAt = 999;
  s.crops.push(crop({ x: 3, y: 1, vy: -1 }));
  s.glider.x = 12; s.glider.y = 7;
  const seen = run(s, 2);
  assert.ok(seen.some((e) => e.type === 'miss' && e.up));
});

test("You're the Twister: suck up the crops, let go over the field to plant them", () => {
  const s = S.newRound(level("You're the Twister"));
  assert.equal(s.crops.length, S.HOLES.length);
  const q = s.twisters[0];
  const c = s.crops[0];
  S.setAim(s, c.x);
  run(s, 1);
  S.setHold(s, true);
  run(s, 0.1);
  assert.equal(s.carry.length, 1);
  // let go on the meadow: it just drops back down
  S.setHold(s, false);
  run(s, 0.05);
  assert.equal(s.carry.length, 0);
  assert.equal(s.got, 0);
  S.setHold(s, true);
  run(s, 0.1);
  S.setAim(s, 12);
  run(s, 2);
  assert.ok(Math.abs(q.x - 12) < 0.01);
  const n = s.carry.length;   // (it picks up more on the way over)
  assert.ok(n >= 1);
  S.setHold(s, false);
  const seen = run(s, 0.05);
  assert.ok(seen.some((e) => e.type === 'plant'));
  assert.equal(s.got, n);
  assert.equal(s.holes.filter((h) => h.crop).length, n);
  // it holds three at most
  const t = S.newRound(level("You're the Twister"));
  for (const o of t.crops) o.x = 3;
  S.setAim(t, 3); run(t, 1);
  S.setHold(t, true); run(t, 0.1);
  assert.equal(t.carry.length, S.MAX_CARRY);
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawGlider, drawCrop, drawTwister } = await import('../js/glidelab/scene.js');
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
      if (n % 17 === 0) scene.draw(ctx, s, n % 34 ? 390 : 1280, 800, 1000 + n * 16, { top: 76, bottom: 8 });
    }
    assert.equal(s.phase, 'done', S.LEVELS[i].name);
    for (let k = 0; k < 3; k++) { scene.update(0.5); scene.draw(ctx, s, 1280, 800, 99000 + k * 500, {}); }
  }
  for (const k of [...S.KINDS, 'other']) drawCrop(ctx, 50, 50, 12, k, 1);
  drawGlider(ctx, 50, 50, 2.5, 40, { soggy: true, t: 1 });
  drawTwister(ctx, (x) => x * 10, (y) => y * 10, 5, 10, 1, { flipY: true });
  const p = createScene().toWorld(640, 400);
  assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  assert.deepEqual(ctx.__bad, []);
});
