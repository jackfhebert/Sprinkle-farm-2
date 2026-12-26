import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/cloudlab/round.js';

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
/** A round with just these clouds (the bear sitting still above the first). */
function only(i, clouds, bear = {}) {
  const s = S.newRound(i);
  s.clouds = clouds.map((c, k) => ({ id: 100 + k, x0: c.x, w: 2.4, kind: 'puff', ph: 0, gone: 0, ...c }));
  s.crops = [];
  Object.assign(s.bear, { x: 6, alt: 3, vx: 0, vy: 0, best: 3 }, bear);
  return s;
}

test('thirty levels: ten plain, five strange ones, then the wonders', () => {
  assert.equal(S.LEVELS.length, 30);
  const odd = S.LEVELS.slice(10, 15);
  assert.ok(odd[0].flip && odd[1].peek && odd[2].side && odd[3].spouts && odd[4].you);
  for (const k of ['flip', 'peek', 'side', 'spouts', 'you']) assert.ok(S.LEVELS.slice(0, 10).every((L) => !L[k]), k);
  for (const L of S.LEVELS) assert.ok(L.say.length < 70, L.name);
});

test('the robot reaches the whale on every level, with or without slips', () => {
  for (let i = 0; i < S.LEVELS.length; i++) {
    for (const [tries, slip] of [[1, 0], [2, 0.15], [3, 0.3]]) {
      const s = S.newRound(i, tries);
      const done = run(s, 300, true, { slip }).find((e) => e.type === 'done');
      assert.ok(done?.won, `${S.LEVELS[i].name} try ${tries}`);
      if (!slip) assert.ok(done.stars >= 2, S.LEVELS[i].name);
    }
  }
});

test('every level can be climbed: no gap is taller than a bounce', () => {
  const reach = S.BOUNCE ** 2 / (2 * S.GRAV);
  for (let i = 0; i < S.LEVELS.length; i++) {
    const L = S.LEVELS[i];
    if (L.you || L.bubble || L.bow) continue; // (those have rides over the big gaps)
    for (const tries of [1, 2, 3, 4, 5]) {
    const s = S.newRound(i, tries);
    const tags = Array.from({ length: L.tag ?? 0 }, (_, k) => (L.height * (k + 1)) / (L.tag + 1));
    const alts = [0, L.height, ...tags, ...s.clouds.filter((c) => c.kind !== 'rain').map((c) => c.alt), s.top.alt].sort((a, b) => a - b);
    const hop = L.grav ? reach / L.grav : L.spouts ? S.SPOUT_V ** 2 / (2 * S.GRAV) : reach;
    for (let k = 1; k < alts.length; k++) assert.ok(alts[k] - alts[k - 1] < hop - 0.3, `${L.name}: ${alts[k - 1]} to ${alts[k]}`);
    }
  }
});

test('the bear bounces off a cloud it lands on, and falls through where there is none', () => {
  const s = only(0, [{ x: 6, alt: 2 }]);
  const seen = run(s, 0.5);
  assert.ok(seen.some((e) => e.type === 'bounce'));
  assert.ok(s.bear.vy > 0);
  const t = only(0, [{ x: 1, alt: 2 }], { x: 9 });
  run(t, 0.5);
  assert.ok(t.bear.alt < 2, 'nothing under it: down it goes');
});

test('steer with the pointer or the keys; the sky wraps round', () => {
  const s = only(0, [], { alt: 30, vy: 40 });
  S.setAim(s, 9);
  run(s, 1);
  assert.ok(Math.abs(s.bear.x - 9) < 0.1);
  S.setMove(s, -1);
  run(s, 1.5);
  assert.ok(s.bear.x > 9 || s.bear.x < 1, 'off the left side and round');
  assert.equal(s.ctl.aim, null, 'the keys take over from the pointer');
});

test('dropping a long way is a fall; stars by falls; you land on the haystack at the bottom', () => {
  const s = only(0, [], { alt: 8, best: 8 });
  const seen = run(s, 2);
  assert.ok(seen.some((e) => e.type === 'fall'));
  assert.ok(seen.some((e) => e.type === 'bounce' && e.kind === 'ground'));
  assert.equal(s.falls, 1);
  assert.equal(S.starsNow(s), 3);
  s.falls = 3; assert.equal(S.starsNow(s), 2);
  s.falls = 6; assert.equal(S.starsNow(s), 1);
});

test('springs bounce you higher; puffs pop and grow back; rain clouds let you through', () => {
  const s = only(0, [{ x: 6, alt: 2, kind: 'spring' }]);
  assert.ok(run(s, 0.5).some((e) => e.type === 'spring'));
  assert.equal(s.bear.vy > S.BOUNCE, true);
  const p = only(0, [{ x: 6, alt: 2, kind: 'pop' }]);
  assert.ok(run(p, 0.5).some((e) => e.type === 'pop'));
  assert.ok(p.t < p.clouds[0].gone);
  run(p, S.REGROW);
  assert.ok(p.t >= p.clouds[0].gone, 'grown back');
  const r = only(0, [{ x: 6, alt: 2, kind: 'rain' }]);
  const seen = run(r, 0.6);
  assert.ok(seen.some((e) => e.type === 'splash'));
  assert.ok(!seen.some((e) => e.type === 'bounce' && e.kind === 'rain'));
});

test('wobbly clouds slide about', () => {
  const c = { x0: 5, kind: 'move', ph: 0 };
  assert.notEqual(S.cloudX(c, 0), S.cloudX(c, 1));
  assert.equal(S.cloudX({ x: 5, kind: 'puff' }, 1), 5);
});

test('grab a crop on the way; land on the top cloud to pat the whale and finish', () => {
  const s = only(0, [], { alt: 5, vy: 0 });
  s.crops.push({ id: 50, x: 6, alt: 4.6, kind: 'berry' });
  assert.ok(run(s, 0.2).some((e) => e.type === 'grab'));
  assert.equal(s.got, 1);
  const t = only(0, [], { alt: S.LEVELS[0].height + 1, vy: 0, best: 20 });
  const seen = run(t, 3);
  assert.ok(seen.some((e) => e.type === 'top'));
  const done = seen.find((e) => e.type === 'done');
  assert.ok(done.won);
  assert.equal(S.progress(t), 1);
});

test('Whale Spout: land as a baby whale spouts and it shoots you way up', () => {
  const i = level('Whale Spout');
  const c = { x: 6, alt: 2, kind: 'spout', ph: 0 };
  let s = only(i, [c]);
  // find a moment it's spouting as we land
  s.t = 0;
  while (!S.spoutOn(c, s.t + Math.sqrt(2 / S.GRAV))) s.t += 0.05;
  assert.ok(run(s, 0.5).some((e) => e.type === 'spout'));
  run(s, 1);
  assert.ok(s.bear.best > 2 + (S.SPRING ** 2) / (2 * S.GRAV), 'higher than a spring');
  s = only(i, [{ ...c }]);
  s.t = 0;
  while (S.spoutOn(c, s.t + Math.sqrt(2 / S.GRAV)) || S.spoutOn(c, s.t + 0.2) || S.spoutOn(c, s.t + 0.4)) s.t += 0.05;
  assert.ok(run(s, 0.5).some((e) => e.type === 'bounce'), 'resting: just a bounce');
});

test("You're the Cloud: the bear only bounces on your cloud, which moves with the pointer", () => {
  const s = S.newRound(level("You're the Cloud"));
  S.setAim(s, 3);
  run(s, 2);
  assert.ok(Math.abs(s.you.x - 3) < 0.05);
  const t = S.newRound(level("You're the Cloud"));
  Object.assign(t.bear, { x: 6, alt: 1, vy: 0 });
  t.you.x = 6;
  S.setAim(t, 6);
  const seen = run(t, 0.4);
  assert.ok(seen.some((e) => e.type === 'bounce' && e.kind === 'you'));
  assert.ok(t.you.alt > 0, 'it rides up');
  const m = S.newRound(level("You're the Cloud"));
  Object.assign(m.bear, { x: 6, alt: 1, vy: 0 });
  m.you.x = 0;
  S.setAim(m, 0);
  assert.ok(run(m, 1.5).some((e) => e.type === 'fall'));
});

test('drawing every level, start to finish, makes no bad canvas calls', async () => {
  const { fakeCtx } = await import('./fake-ctx.js');
  const { createScene, drawWhale, drawBear, drawHopCloud } = await import('../js/cloudlab/scene.js');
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
    const p = scene.toWorld(640, 400);
    assert.ok(Number.isFinite(p.x));
  }
  drawWhale(ctx, 100, 100, 120, 1, { happy: true });
  drawBear(ctx, 50, 50, 30, -0.5, 1, { armsUp: true });
  for (const k of ['puff', 'move', 'pop', 'spring', 'rain', 'spout', 'you']) drawHopCloud(ctx, 60, 60, 80, 30, k, 1, { spouting: true, alpha: 0.5 });
  assert.deepEqual(ctx.__bad, []);
});

// ---- Levels 16-30 ------------------------------------------------------------------------------

test('a bubble floats you up; a rainbow slides you up and along', () => {
  const s = only(level('Bubble Ride'), []);
  s.bubbles = [{ id: 1, x: 6, alt: 3.2, ph: 0, gone: 0 }];
  assert.ok(run(s, 0.2).some((e) => e.type === 'bubble'));
  run(s, S.BUBBLE_FOR);
  assert.ok(s.bear.alt > 8);
  const r = only(level('Rainbow Rides'), [{ x: 6, alt: 2, kind: 'bow', span: 4 }]);
  assert.ok(run(r, 0.5).some((e) => e.type === 'bow'));
  run(r, S.BOW_FOR);
  assert.ok(r.bear.alt > 6.5 && Math.abs(r.bear.x - 10) < 0.5);
});

test('lift clouds move, birds fly, blue and pink take turns, shrinking clouds shrink', () => {
  const lift = { alt: 5, kind: 'lift', ph: 0 };
  assert.notEqual(S.cloudAlt(lift, 0), S.cloudAlt(lift, 1));
  assert.notEqual(S.cloudX({ x0: 5, kind: 'bird', v: 1.5 }, 0), S.cloudX({ x0: 5, kind: 'bird', v: 1.5 }, 1));
  const [a, b] = [0, 1].map((turn) => ({ kind: 'turn', turn, gone: 0 }));
  for (const t of [0.5, S.TURN + 0.5]) assert.notEqual(S.solid(a, t), S.solid(b, t));
  const s = only(level('Shrinking Clouds'), [{ x: 6, alt: 2, kind: 'shrink' }]);
  const w = S.cloudW(s.clouds[0]);
  run(s, 0.5);
  assert.ok(S.cloudW(s.clouds[0]) < w);
  assert.ok(run(s, 3.5).some((e) => e.type === 'pop'));
});

test('Whale Tag: tag it and it floats off higher; you cannot skip past it', () => {
  const i = level('Whale Tag'), L = S.LEVELS[i];
  const s = S.newRound(i);
  const first = s.top.alt;
  assert.ok(first < L.height / 2);
  assert.ok(s.clouds.some((c) => c.alt > first && !S.shown(s, c)));
  Object.assign(s.bear, { alt: first + 1, vy: 0, best: first });
  const seen = run(s, 0.6);
  assert.ok(seen.some((e) => e.type === 'tag'));
  assert.ok(s.top.alt > first && s.phase === 'play');
  assert.equal(run(S.newRound(i), 200, true).filter((e) => e.type === 'tag').length, L.tag);
});
