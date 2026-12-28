import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/dinolab/round.js';
import * as C from '../js/dinolab/coaster.js';
import { createScene } from '../js/dinolab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const COASTERS = [...D.LEVELS.keys()].filter((i) => D.LEVELS[i].coaster);
const COOKIE = D.LEVELS.findIndex((L) => L.name === 'Cookie Cart');

/** Ride to the flag; each(s, n) is the player. Returns the events. */
function ride(s, each = () => {}, dt = 1 / 60, secs = 90) {
  const ev = [];
  for (let n = 0; n * dt < secs && s.phase === 'run'; n++) { each(s, n); D.step(s, dt); ev.push(...D.takeEvents(s)); }
  return ev;
}

test('the track is one smooth curve: no jumps, and it only turns right over in a loop', () => {
  for (const i of COASTERS) {
    const T = D.newRound(i).track;
    for (let j = 1; j < T.pts.length; j++) {
      const a = T.pts[j - 1], b = T.pts[j];
      assert.ok(b.d - a.d > 0 && b.d - a.d < 12, 'points close together');
      assert.ok(Math.abs(b.a - a.a) < 0.12, `a kink at ${Math.round(b.x)}`);
      if (!C.loopAt(T, b.d)) assert.ok(b.x > a.x, 'on to the right, outside a loop');
    }
    for (const l of T.loops) {
      assert.ok(Math.abs(C.trackAt(T, l.d1).a - C.trackAt(T, l.d0).a - Math.PI * 2) < 0.05, 'once right round');
    }
    assert.ok(T.loops.length > 0);
  }
});

test('energy: what one gauge loses the other gains; only rubbing takes any', () => {
  for (const i of COASTERS) {
    const s = D.newRound(i);
    const e0 = C.energy(s).total;
    let most = e0, high = null, fast = null;
    while (s.phase === 'run' && s.t < 90) {
      D.step(s, 1 / 60);
      const e = C.energy(s);
      assert.ok(Math.abs(e.total + C.RUB * s.d - e0) < e0 * 0.01, `at ${Math.round(s.x)}`);
      assert.ok(e.total <= most + e0 * 0.002, 'never more than before');
      most = Math.min(most, e.total);
      if (!high || e.potential > high.potential) high = e;
      if (!fast || e.kinetic > fast.kinetic) fast = e;
    }
    assert.ok(high.kinetic < e0 * 0.1 && fast.potential < e0 * 0.05, 'slow up high, fast down low');
  }
});

test('the gauges stay in their tubes, and share one scale', () => {
  for (const i of COASTERS) {
    const s = D.newRound(i);
    while (s.phase === 'run' && s.t < 90) {
      D.autoplay(s); D.step(s, 1 / 60);
      const g = C.gauges(s);
      for (const v of Object.values(g)) assert.ok(v >= 0 && v <= 1);
      assert.ok(Math.abs(g.kinetic + g.potential - g.total) < 0.01);
    }
  }
});

test('a hop leaves the rails and comes back with the same energy', () => {
  const s = D.newRound(COOKIE);
  ride(s, () => {}, 1 / 60, 6);
  assert.ok(!s.air && s.v > 200);
  const e0 = C.energy(s).total;
  assert.ok(D.jump(s));
  assert.ok(!D.jump(s), 'no hop in the air');
  let up = 0;
  while (s.air) { D.step(s, 1 / 60); up = Math.max(up, s.h - C.floorAt(s.track, s.x).h); }
  assert.ok(up > 90, `hopped ${up}`);
  const e = C.energy(s).total;
  assert.ok(e <= e0 * 1.001 && e > e0 * 0.98);
});

test('Cookie Cart: just rolling gets to the flag, round the loop; hopping gets the 3 stars', () => {
  const roll = D.newRound(COOKIE), ev = ride(roll);
  assert.equal(roll.phase, 'won');
  assert.equal(roll.loops, 1);
  assert.equal(roll.pushes, 0);
  assert.ok(ev.some((e) => e.type === 'loopIn'));
  assert.equal(D.stars(roll), 2);
  const hop = D.newRound(COOKIE);
  ride(hop, D.autoplay);
  assert.equal(D.stars(hop), 3);
  assert.equal(hop.golden, 1);
  assert.equal(hop.got, hop.total, 'every candy can be reached');
  // Hopping a bit early or late is fine too.
  for (const late of [-0.15, 0.15]) {
    const s = D.newRound(COOKIE);
    let n = 0;
    ride(s, () => { if (n < s.hops.length && s.d >= s.hops[n] + s.v * late) { D.jump(s); n++; } });
    assert.equal(D.stars(s), 3, `${late}s`);
  }
});

test('hopping all the time, on a fast or a slow computer, still gets round the loop to the flag, with no hearts lost', () => {
  for (const i of COASTERS) for (const dt of [1 / 60, 0.05]) for (const every of [1, 7, 13]) {
    const s = D.newRound(i);
    ride(s, (q, n) => { if (n % every === 0) D.jump(q); D.setDuck(q, n % 9 > 4); }, dt);
    assert.equal(s.phase, 'won', `${D.LEVELS[i].name} every ${every} at ${dt}`);
    assert.equal(s.loops, s.track.loops.length);
    assert.equal(s.hearts, 3);
  }
});

test('too slow, anywhere: it rolls back or rests, and a push always gets it home (from inside a loop too)', () => {
  for (const i of COASTERS) {
    const { length } = D.newRound(i).track;
    for (let d = 0; d < length - 300; d += 260) {
      const s = D.newRound(i);
      s.d = d; s.v = 0;
      const ev = ride(s);
      assert.equal(s.phase, 'won', `stopped at ${d}`);
      assert.ok(s.pushes <= 1, `${s.pushes} pushes from ${d}`);
      if (ev.some((e) => e.type === 'rollback')) assert.equal(s.pushes, 1);
    }
  }
});

test('the coaster draws cleanly: wide, tall and small screens, in the loop and in the air', () => {
  const ctx = fakeCtx(), scene = createScene();
  for (const i of COASTERS) for (const [w, h] of [[1280, 800], [390, 800], [740, 340]]) {
    const s = D.newRound(i);
    scene.reset();
    for (let n = 0; s.phase === 'run' && n < 5400; n++) {
      D.autoplay(s); D.step(s, 1 / 60);
      for (const e of D.takeEvents(s)) scene.onEvent(e);
      scene.update(1 / 60);
      if (n % 12 === 0) scene.draw(ctx, s, w, h, n * 16);
    }
    scene.draw(ctx, s, w, h, 1e5);
  }
  assert.deepEqual(ctx.__bad, []);
});
