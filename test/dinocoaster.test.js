import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/dinolab/round.js';
import * as C from '../js/dinolab/coaster.js';
import { createScene } from '../js/dinolab/scene.js';
import { fakeCtx } from './fake-ctx.js';

const COASTERS = [...D.LEVELS.keys()].filter((i) => D.LEVELS[i].coaster);
const COOKIE = D.LEVELS.findIndex((L) => L.name === 'Cookie Cart');

const at = (name) => D.LEVELS.findIndex((L) => L.name === name);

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
      if (b.hole) continue; // (a gap, or a cannon's flight)
      assert.ok(b.d - a.d > 0 && b.d - a.d < 12, 'points close together');
      assert.ok(Math.abs(b.a - a.a) < 0.12, `a kink at ${Math.round(b.x)}`);
      if (!C.loopAt(T, b.d)) assert.ok(b.x > a.x, 'on to the right, outside a loop');
    }
    for (const l of T.loops) {
      assert.ok(Math.abs(C.trackAt(T, l.d1).a - C.trackAt(T, l.d0).a - Math.PI * 2) < 0.05, 'once right round');
    }
  }
});

test('energy: what one gauge loses the other gains; only rubbing takes any', () => {
  for (const i of COASTERS.slice(0, 2)) {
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
      for (const v of [g.kinetic, g.potential, g.total, g.heat, g.hill ?? 0]) assert.ok(v >= 0 && v <= 1);
      assert.ok(Math.abs(g.kinetic + g.potential - g.total) < 0.01);
    }
  }
});

test('heat: what the total loses, heat gains (rubbing, and landing on a marshmallow)', () => {
  for (const i of COASTERS.slice(0, 2)) {
    const s = D.newRound(i), e0 = C.energy(s).total;
    ride(s);
    assert.ok(s.heat > 0 && Math.abs(C.energy(s).total + s.heat - e0) < e0 * 0.01, `${C.energy(s).total + s.heat} of ${e0}`);
  }
  const s = D.newRound(COASTERS[7]);
  let was = null, seen = 0;
  while (s.phase === 'run' && s.t < 60) {
    was = { heat: s.heat, total: C.energy(s).total };
    D.autoplay(s); D.step(s, 1 / 60);
    if (!D.takeEvents(s).some((e) => e.type === 'shotDown')) continue;
    seen++;
    assert.ok(s.heat - was.heat > 1e4);
    assert.ok(Math.abs(s.heat - was.heat - (was.total - C.energy(s).total)) < was.total * 0.03);
  }
  assert.ok(seen >= 2);
});

test('the Hill line tells the truth: under it, the cart rolls back; over it, it gets to the top', () => {
  let short = 0, plenty = 0;
  for (const i of COASTERS) {
    const T = D.newRound(i).track;
    for (const top of T.tops) for (const k of [0.95, 1.03]) {
      // Just before the climb, with a bit less or a bit more than it needs.
      const from = [...T.marks].reverse().find((m) => m.d0 < top.d && (m.loop || m.up))?.d0 - 5;
      const s = D.newRound(i);
      s.d = from; s.x = C.trackAt(T, from).x; s.h = C.trackAt(T, from).h;
      const e = C.hillNeeds(s) * k - C.COASTER_G * (s.h - T.low);
      if (e <= 0) continue;
      s.v = Math.sqrt(2 * e);
      assert.equal(C.gauges(s).enough, k > 1);
      let back = false;
      for (let n = 0; n < 1200 && s.d < top.d && !back && s.phase === 'run'; n++) { D.step(s, 1 / 60); back = D.takeEvents(s).some((q) => q.type === 'rollback' || q.type === 'push'); }
      if (s.phase !== 'run') continue;
      assert.equal(back, k < 1, `${D.LEVELS[i].name}: top at ${Math.round(top.d)}, ${k}`);
      if (k < 1) short++; else plenty++;
    }
  }
  assert.ok(short > 10 && plenty > 10);
});

test('every coaster level ends with a short physics fact', () => {
  for (const i of COASTERS) { const f = D.LEVELS[i].learn; assert.ok(f && f.length < 100, D.LEVELS[i].name); }
});

test('gravity: a hop goes higher and longer on the Moon, lower and shorter on Jupiter', () => {
  const hop = (name) => {
    const s = D.newRound(at(name));
    ride(s, () => {}, 1 / 120, 0.4);
    const t0 = s.t, h0 = s.h;
    D.jump(s);
    let up = 0;
    while (s.air) { D.step(s, 1 / 120); up = Math.max(up, s.h - h0); }
    return { up, secs: s.t - t0 };
  };
  const moon = hop('Moon Coaster'), here = hop('Mind the Gap'), jupiter = hop('Jupiter Jumps');
  assert.ok(moon.up > here.up * 2 && here.up > jupiter.up * 1.5, `${moon.up} ${here.up} ${jupiter.up}`);
  assert.ok(moon.secs > here.secs && here.secs > jupiter.secs);
});

test('a cannon you aim: the middle angles make it, too flat or too steep fall short, with the right tip', () => {
  let shots = 0;
  for (const i of COASTERS.slice(10)) for (const c of D.newRound(i).track.cannons) {
    const { from, to, best } = c.aim, name = D.LEVELS[i].name;
    assert.ok(to - from > 0.22, `${name}: room to get it right (${to - from})`);
    for (const [a, ok] of [[best, true], [from + 0.03, true], [to - 0.03, true], [from - 0.12, false], [to + 0.12, false]]) {
      if (a < C.AIM_LOW || a > C.AIM_HIGH) continue;
      const s = D.newRound(i);
      s.d = c.d0 - 2; s.v = 300;
      const ev = [];
      for (let n = 0; n < 900 && !ev.some((e) => ['shotDown', 'aimMiss'].includes(e.type)); n++) {
        if (s.wait?.aim && Math.abs(C.aimAngle(s.wait.t) - a) < 0.015) D.jump(s);
        D.step(s, 1 / 120);
        ev.push(...D.takeEvents(s));
      }
      assert.equal(ev.some((e) => e.type === 'shotDown'), ok, `${name}: ${Math.round((a * 180) / Math.PI)} degrees`);
      if (ok) assert.ok(s.x < c.x1 + 520, `${name}: lands on the marshmallows, or just past`);
      else assert.equal(ev.find((e) => e.type === 'aimMiss').steep, a > best);
      shots++;
    }
  }
  assert.ok(shots > 25);
});

test('three bad shots, and the cannon aims itself; left alone, it fires in the end', () => {
  const s = D.newRound(at('Aim the Cannon')), n = s.track.cannons.length;
  const ev = ride(s, (q) => { if (q.wait?.aim && q.wait.t > 0.4) D.jump(q); }, 1 / 60, 150); // much too flat
  assert.equal(s.phase, 'won');
  assert.equal(ev.filter((e) => e.type === 'aimMiss').length, C.MISSES * n);
  const idle = D.newRound(at('Aim the Cannon'));
  ride(idle, () => {}, 1 / 60, 150);
  assert.equal(idle.phase, 'won');
  assert.equal(idle.misses, 0);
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
    assert.ok(s.loops >= s.track.loops.length);
    assert.equal(s.hearts, 3);
  }
});

test('too slow, anywhere: it rolls back or rests, and even without tapping anything it always gets home', () => {
  for (const i of COASTERS) {
    const T = D.newRound(i).track;
    for (let d = 0; d < T.length - 300; d += 530) {
      if ([...T.gaps, ...T.cannons].some((g) => d >= g.d0 && d <= g.d1)) continue;
      const s = D.newRound(i);
      s.d = d; s.v = 0;
      ride(s, () => {}, 1 / 60, 150);
      assert.equal(s.phase, 'won', `${D.LEVELS[i].name}: stopped at ${d}`);
      assert.equal(s.hearts, 3);
    }
  }
});

test('fifteen coaster levels: loops, then gaps with a flag before each, then cannons', () => {
  assert.equal(COASTERS.length, 15);
  assert.equal(COASTERS[0], 65);
  const T = COASTERS.map((i) => D.newRound(i).track);
  for (const q of T.slice(0, 4)) assert.ok(q.loops.length && !q.gaps.length && !q.cannons.length);
  for (const q of T.slice(4, 7)) assert.ok(q.gaps.length >= 3 && !q.cannons.length);
  for (const q of T.slice(7, 10)) assert.ok(q.gaps.length && q.cannons.length >= 2);
  for (const q of T) q.gaps.forEach((g, j) => assert.ok(q.flags.some((d) => d < g.d0 && d > (q.gaps[j - 1]?.d1 ?? 0)), 'a flag of its own'));
  for (const i of COASTERS) assert.ok(D.LEVELS[i].say.length < 45);
});

test('Fizz Boost: too tall to coast; Boost takes a bubble of fizz, lifts the total, and candy fills the tank', () => {
  const s = D.newRound(at('Fizz Boost'));
  const ev = ride(s);
  assert.ok(ev.some((e) => e.type === 'rollback' && e.fizz), 'rolled back, tank filled');
  assert.ok(ev.some((e) => e.type === 'bounce'), 'off the last flag, not all the way back');
  const b = D.newRound(at('Fizz Boost'));
  ride(b, () => {}, 1 / 60, 3);
  const e0 = C.energy(b).total, f0 = b.fizz;
  assert.ok(f0 > 1, 'candy filled it a bit');
  assert.ok(C.boostCart(b));
  assert.ok(!C.boostCart(b), 'one at a time');
  assert.ok(Math.abs(b.fizz - (f0 - 1)) < 1e-9);
  ride(b, () => {}, 1 / 60, C.FIZZ_SECS + 0.05);
  const up = C.energy(b).total - e0;
  assert.ok(up > C.FIZZ * 0.93 && up < C.FIZZ * 1.01, `up ${up}`);
  b.fizz = 0.9; b.boostT = 0;
  assert.ok(!C.boostCart(b), 'not on an empty tank');
  assert.ok(!C.boostCart(D.newRound(COOKIE)), 'no Boost on Cookie Cart');
});

test('Boost matters: every level from Fizz Boost on has a climb you can only coast up with one', () => {
  for (const i of COASTERS.filter((q) => D.LEVELS[q].boost)) {
    const name = D.LEVELS[i].name, good = D.newRound(i), without = D.newRound(i);
    assert.ok(!ride(good, D.autoplay).some((e) => e.type === 'rollback'), `${name}: boosting gets up every hill`);
    assert.ok(good.boosts >= 1 && good.pushes === 0, name);
    const ev = ride(without, (s) => { s.boostAt = Infinity; D.autoplay(s); }, 1 / 60, 150);
    assert.ok(ev.some((e) => e.type === 'rollback'), `${name}: too slow without`);
    assert.equal(without.phase, 'won', `${name}: but it still gets home`);
  }
});

test('a missed gap: back to the last flag with the candy kept; the third miss, over it goes', () => {
  const s = D.newRound(at('Mind the Gap')), g = s.track.gaps[0];
  let got = 0;
  const ev = [];
  while (s.d < g.d1 + 30 && s.t < 60) {
    D.step(s, 1 / 60);
    for (const e of D.takeEvents(s)) { ev.push(e); if (e.type === 'go') assert.ok(s.got >= got); if (e.type === 'bubbleBack') got = s.got; }
  }
  assert.equal(ev.filter((e) => e.type === 'bubbleBack').length, C.MISSES - 1);
  assert.equal(ev.filter((e) => e.type === 'bubbleOver').length, 1);
  const go = ev.find((e) => e.type === 'go');
  assert.ok(Math.abs(go.x - C.trackAt(s.track, s.track.flags[0]).x) < 5, 'at the flag');
});

test('from every flag, a hop clears the gap: early, late, or just off the edge', () => {
  for (const i of COASTERS) {
    const T = D.newRound(i).track;
    for (const g of T.gaps) for (const secs of [0.35 * T.slow, 0.2 * T.slow, 0.05, -0.08]) {
      const s = D.newRound(i), d = T.flags.filter((f) => f < g.d0).pop();
      s.d = d; s.v = C.planV(T, d); s.x = C.trackAt(T, d).x; s.h = C.trackAt(T, d).h;
      let hopped = false;
      for (let n = 0; n < 1800 && !(s.d >= g.d1 && !s.air) && !s.misses && s.phase === 'run'; n++) {
        const left = s.air ? -s.offT : (g.d0 - s.d) / Math.max(1, s.v);
        if (!hopped && left <= secs) hopped = D.jump(s);
        D.step(s, 1 / 60);
      }
      assert.ok(hopped && !s.misses, `${D.LEVELS[i].name}: ${secs}s before the gap at ${Math.round(g.x0)}`);
    }
  }
});

test('cannons count down, fire by themselves and always land on the track, whatever you press', () => {
  for (const i of COASTERS.slice(0, 10)) for (const mash of [false, true]) for (const dt of [1 / 60, 0.05]) {
    const s = D.newRound(i), n = s.track.cannons.length;
    if (!n) continue;
    const ev = ride(s, (q) => { if (mash) { D.jump(q); C.boostCart(q); } else D.autoplay(q); }, dt);
    assert.equal(s.phase, 'won');
    assert.equal(ev.filter((e) => e.type === 'fire').length, n);
    assert.equal(ev.filter((e) => e.type === 'shotDown').length, n);
    assert.equal(ev.filter((e) => e.type === 'count').length, n * 3);
  }
});

test('the coaster draws cleanly: wide, tall and small screens, in the loop and in the air', () => {
  const ctx = fakeCtx(), scene = createScene();
  for (const [j, i] of COASTERS.entries()) for (const [w, h] of [[[1280, 800], [390, 800], [740, 340]][j % 3]]) {
    const s = D.newRound(i);
    scene.reset();
    for (let n = 0; s.phase === 'run' && n < 5400; n++) {
      if (n > 900 || j % 2) D.autoplay(s); // (some miss a gap first)
      D.step(s, 1 / 60);
      for (const e of D.takeEvents(s)) scene.onEvent(e);
      scene.update(1 / 60);
      if (n % 12 === 0) scene.draw(ctx, s, w, h, n * 16);
    }
    scene.draw(ctx, s, w, h, 1e5);
  }
  assert.deepEqual(ctx.__bad, []);
});
