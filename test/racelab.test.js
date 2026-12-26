import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/racelab/round.js';
import { fakeCtx } from './fake-ctx.js';
import { createScene, drawKart } from '../js/racelab/scene.js';

const run = (s, secs = 300) => {
  for (let n = 0; n < secs * 60 && s.phase !== 'done'; n++) { R.step(s, 1 / 60); R.takeEvents(s); }
  return s;
};

test('30 levels, each a closed track with room for every racer', () => {
  assert.equal(R.LEVELS.length, 30);
  for (const [i, L] of R.LEVELS.entries()) {
    const s = R.newRound(i, 1);
    assert.equal(s.karts.length, L.racers, L.name);
    assert.equal(L.ai.length, L.racers - 1, L.name);
    assert.ok(s.track.N > 200, L.name);
    // Gumdrops side by side always leave a kart-wide gap.
    for (const a of s.bumpers) for (const b of s.bumpers) {
      if (a === b) continue;
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r > R.KART_R * 2 + 4, `${L.name}: gumdrops too close`);
    }
  }
});

test('every race finishes, hands off or with the robot, and the robot usually places well', () => {
  for (let i = 0; i < R.LEVELS.length; i++) {
    let robotPlaces = 0;
    for (const seed of [1, 2, 3]) {
      const lazy = run(R.newRound(i, seed));
      assert.equal(lazy.phase, 'done', `${R.LEVELS[i].name} (hands off) finished`);
      assert.ok(lazy.t < 120, `${R.LEVELS[i].name} took ${lazy.t}s`);
      const s = R.newRound(i, seed);
      R.autoplay(s);
      run(s);
      assert.equal(s.phase, 'done', `${R.LEVELS[i].name} (robot) finished`);
      robotPlaces += s.place;
    }
    assert.ok(robotPlaces / 3 <= 3, `${R.LEVELS[i].name}: robot averaged ${robotPlaces / 3}`);
  }
});

test('stars by place; a finish always gives at least one', () => {
  assert.equal(R.starsFor(1), 3);
  assert.equal(R.starsFor(2), 2);
  assert.equal(R.starsFor(3), 1);
  assert.equal(R.starsFor(5), 1);
  const s = R.newRound(0, 4);
  let done = null;
  for (let n = 0; n < 60 * 300 && !done; n++) { R.step(s, 1 / 60); done = R.takeEvents(s).find((e) => e.type === 'done'); }
  assert.ok(done && done.stars >= 1 && done.stars <= 3);
  assert.equal(done.stars, R.starsFor(done.place));
});

test('the countdown holds everyone still, then go', () => {
  const s = R.newRound(0, 1);
  const x = s.me.x;
  R.step(s, 1);
  assert.equal(s.phase, 'count');
  assert.equal(s.me.x, x);
  const ev = [];
  for (let n = 0; n < 150; n++) { R.step(s, 1 / 60); ev.push(...R.takeEvents(s)); }
  assert.equal(s.phase, 'play');
  assert.ok(ev.some((e) => e.type === 'go'));
});

test('steering right holds the kart off the road, but it is never lost', () => {
  const s = R.newRound(1, 1);
  R.step(s, R.COUNT_S + 0.01);
  R.steer(s, 1);
  for (let n = 0; n < 60 * 20; n++) {
    R.step(s, 1 / 60);
    const near = R.nearest(s.track, s.me.x, s.me.y, s.me.idx);
    assert.ok(near.d <= s.track.half + R.FAR + 30, 'stays near the road');
  }
  R.steer(s, null);
  run(s);
  assert.equal(s.phase, 'done', 'lets go and finishes');
});

test('prizes: a boost, a gumball that spins the kart ahead, a syrup puddle', () => {
  const s = R.newRound(3, 1);
  R.step(s, R.COUNT_S + 0.01);
  assert.equal(R.useItem(s), false, 'nothing to use');
  s.me.item = 'boost';
  assert.equal(R.useItem(s), true);
  assert.ok(s.me.boost > 0);
  // A gumball, with a kart just ahead.
  const other = s.karts[1];
  other.prog = s.me.prog + 5;
  other.x = s.me.x + Math.cos(s.me.a) * 120;
  other.y = s.me.y + Math.sin(s.me.a) * 120;
  other.item = null;
  s.me.item = 'gumball';
  R.useItem(s);
  assert.equal(s.shots.length, 1);
  let spun = false;
  for (let n = 0; n < 60 && !spun; n++) { R.step(s, 1 / 60); R.takeEvents(s); spun = other.spin > 0; }
  assert.ok(spun, 'the kart ahead spun');
  s.me.item = 'syrup';
  const before = s.puddles.length;
  R.useItem(s);
  assert.equal(s.puddles.length, before + 1);
});

test('the shortcut level has a bridge, and the robot takes it', () => {
  const i = R.LEVELS.findIndex((L) => L.bridge);
  const s = R.newRound(i, 1);
  assert.ok(s.bridge);
  R.autoplay(s);
  let used = false;
  for (let n = 0; n < 60 * 120 && s.phase !== 'done'; n++) { R.step(s, 1 / 60); R.takeEvents(s); used ||= R.onBridge(s, s.me.x, s.me.y) && R.nearest(s.track, s.me.x, s.me.y, s.me.idx).d > s.track.half; }
  assert.ok(used);
});

const at = (name, seed = 1) => { const s = R.newRound(R.LEVELS.findIndex((L) => L.name === name), seed); R.step(s, R.COUNT_S + 0.01); R.takeEvents(s); return s; };
const put = (s, p) => { s.me.x = p.x; s.me.y = p.y; s.me.a = p.a; s.me.idx = R.nearest(s.track, p.x, p.y, 0).i; for (const k of s.karts) if (!k.me) k.x += 9000; };
const seenIn = (s, secs) => { const out = []; for (let n = 0; n < secs * 60; n++) { R.step(s, 1 / 60); out.push(...R.takeEvents(s).map((e) => e.type)); } return out; };

test('the later tracks: cakes, cannons, bubbles, rockets, moon jumps and coffee', () => {
  let s = at('Giant Cupcakes');
  put(s, s.cakes[0]);
  s.me.idx = Math.round(0.12 * s.track.N);
  R.step(s, 1 / 60);
  assert.ok(R.sizeOf(s.me) > 1.5, 'grew');

  s = at('Candy Cannon');
  const c = s.cannons[0];
  put(s, c);
  s.me.idx = Math.round(0.44 * s.track.N);
  s.me.prog = s.me.idx;
  const ev = seenIn(s, 2);
  assert.ok(ev.includes('cannon') && ev.includes('land'));
  assert.ok(s.me.prog >= c.to && s.me.prog < s.track.N, 'landed further on, same lap');
  assert.ok(R.nearest(s.track, s.me.x, s.me.y, s.me.idx).d < s.track.half, 'on the road');

  s = at('Bubble Shield');
  s.me.item = 'bubble';
  R.useItem(s);
  s.puddles.push({ x: s.me.x, y: s.me.y, r: 40, owner: 3, life: 5 });
  assert.ok(seenIn(s, 0.1).includes('bubblepop'));
  assert.equal(s.me.spin, 0, 'the bubble took it');

  s = at('Rocket Rush');
  s.me.item = 'rocket';
  R.useItem(s);
  seenIn(s, 1.2);
  assert.ok(s.me.v > R.MAX * 1.5, 'fast');
  assert.ok(R.MOON_AIR_S > R.AIR_S * 2);

  s = at('Race the Ant King');
  assert.equal(s.karts.length, 2);
  assert.ok(s.karts[1].king && R.sizeOf(s.karts[1]) > 1.4);
  assert.ok(seenIn(s, 20).filter((e) => e === 'coffee').length >= 2);
});

test('the train and the rolling gumballs hold you up but never trap you', () => {
  for (const name of ['Candy Train', 'Rolling Gumballs']) {
    for (const seed of [4, 5, 6]) {
      const s = at(name, seed);
      let still = 0, worst = 0, last = s.me.prog;
      for (let n = 0; n < 60 * 120 && s.phase !== 'done'; n++) {
        R.step(s, 1 / 60);
        still = s.me.prog > last ? 0 : still + 1 / 60;
        last = Math.max(last, s.me.prog);
        worst = Math.max(worst, still);
      }
      assert.ok(worst < 4.5, `${name}: held for ${worst.toFixed(1)} s`);
    }
  }
});

test('the drawing works for every level, at the start and mid-race', () => {
  const scene = createScene();
  for (let i = 0; i < R.LEVELS.length; i++) {
    const s = R.newRound(i, 1);
    const ctx = fakeCtx();
    scene.reset();
    scene.draw(ctx, s, 800, 600, 0);
    R.autoplay(s);
    for (let n = 0; n < 60 * 8; n++) { R.step(s, 1 / 60); for (const e of R.takeEvents(s)) scene.onEvent(e, s); }
    scene.update(0.1);
    scene.draw(ctx, s, 390, 844, 0);
    assert.deepEqual(ctx.__bad, [], R.LEVELS[i].name);
  }
  const ctx = fakeCtx();
  drawKart(ctx, 50, 50, 20, 0.5, 'pink', 'bear', 0, { air: 0.3, boost: 1 });
  assert.deepEqual(ctx.__bad, []);
});
