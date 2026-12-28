import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/dinolab/round.js';
import { createScene, drawRunner, drawObstacle, drawSweet } from '../js/dinolab/scene.js';
import { drawArtThing } from '../js/dinolab/paintings.js';
import { fakeCtx } from './fake-ctx.js';

/** Play a round with the robot player; returns the events. */
function play(s, { greedy = true, secs = 120, stopAt = Infinity } = {}) {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase === 'run' && s.x < stopAt; i++) {
    D.autoplay(s, greedy);
    D.step(s, 1 / 60);
    ev.push(...D.takeEvents(s));
  }
  return ev;
}

test('every level can be run clean, with 3 stars, by a careful player (2 on the Gallery, at top speed)', () => {
  for (const [i, L] of D.LEVELS.entries()) {
    const s = D.newRound(i);
    const ev = play(s);
    assert.equal(s.phase, 'won', L.name);
    assert.equal(s.bumps, 0, `${L.name}: no bumps`);
    assert.ok(D.stars(s) >= (L.name === 'The Gallery' ? 2 : 3), L.name);
    assert.ok(ev.some((e) => e.type === 'finish'));
    // A good length for a kid: 20 to 45 seconds.
    assert.ok(s.t > 20 && s.t < 45, `${L.name} takes ${s.t.toFixed(1)}s`);
  }
});

test('levels bring in each thing in turn', () => {
  const seen = D.LEVELS.map((L, i) => new Set(D.newRound(i).obstacles.map((o) => o.kind)));
  assert.deepEqual([...seen[0]], ['gumdrop']);
  assert.ok(seen[2].has('lolly'));
  assert.ok(seen[3].has('tall'));
  for (const L of D.LEVELS) assert.ok(L.say.length < 45);
});

test('later levels bring rolling gumballs, pairs, bouncing marshmallows and big ponds', () => {
  const kinds = (i) => { const s = D.newRound(i); D.fill(s, D.LEVELS[i].length); return s.obstacles; };
  assert.equal(D.LEVELS.length, 80);
  assert.ok(kinds(5).some((o) => o.kind === 'gumball'));
  assert.ok(kinds(6).some((o) => o.pair), 'pairs');
  assert.ok(kinds(7).some((o) => o.kind === 'marsh'));
  assert.ok(kinds(8).some((o) => o.kind === 'pond'));
  const last = new Set(kinds(9).map((o) => o.kind));
  for (const k of ['gumdrop', 'tall', 'lolly', 'gumball', 'marsh', 'pond']) assert.ok(last.has(k), k);
  // Each level is a bit faster than the one before (up to the paintings, which bend other rules).
  for (let i = 1; i < 10; i++) assert.ok(D.LEVELS[i].speed[1] >= D.LEVELS[i - 1].speed[1], D.LEVELS[i].name);
  // A gumball sits still until it's close, then rolls at the dino.
  const s = D.newRound(5);
  const g = s.obstacles.find((o) => o.kind === 'gumball') ?? (D.fill(s, 20000), s.obstacles.find((o) => o.kind === 'gumball'));
  const x0 = g.x;
  D.step(s, 1 / 60);
  if (g.x - s.x > D.ROLL_FROM) assert.equal(g.x, x0, 'still, far off');
  s.x = g.x - D.ROLL_FROM + 10;
  const x1 = g.x;
  D.step(s, 0.1);
  assert.ok(g.x < x1 - 10, 'rolling');
  assert.ok(D.takeEvents(s).some((e) => e.type === 'roll'));
  // A marshmallow goes up and down: low, then high enough to duck under.
  const m = { kind: 'marsh', phase: 0 };
  assert.equal(D.marshLift(m, 0), 0);
  assert.ok(D.marshLift(m, D.KINDS.marsh.period / 2) > D.DINO.low + 20);
});

test('hills, gaps and bridges: in the later levels, on solid footing', () => {
  const laid = (i) => { const s = D.newRound(i); D.fill(s, D.LEVELS[i].length); return s; };
  for (const i of [0, 1, 2, 3, 4]) { const s = laid(i); assert.equal(s.land.length + s.bridges.length, 0, 'the first levels stay flat'); }
  assert.ok(laid(5).land.some((f) => !f.gap && f.h1 !== f.h0), 'hills');
  assert.ok(laid(6).land.some((f) => f.gap), 'gaps');
  assert.ok(laid(7).bridges.length > 0, 'bridges');
  const last = laid(9);
  assert.ok(last.land.some((f) => f.gap) && last.land.some((f) => !f.gap) && last.bridges.length, 'all three at the end');
  for (const i of [5, 6, 7, 8, 9]) {
    const s = laid(i);
    for (const f of s.land) {
      if (f.gap) assert.ok(f.x1 - f.x0 < D.speedAt(s.level, f.x0) * 0.5, 'a gap one jump can clear');
      else assert.ok(Math.abs(f.h1 - f.h0) / (f.x1 - f.x0) <= D.SLOPE + 1e-9, 'gentle slopes');
      assert.ok(f.h0 >= 0 && f.h1 <= D.HILL_MAX);
      // Nothing in the way on a slope or over a gap.
      for (const o of s.obstacles) assert.ok(o.x + o.w < f.x0 || o.x > f.x1, `${s.level.name}: ${o.kind} clear of the ${f.gap ? 'gap' : 'hill'}`);
    }
    // Things sit on the ground where they are.
    for (const o of s.obstacles) if (!o.roll) assert.equal(o.base, D.groundAt(s, o.x + o.w / 2), s.level.name);
  }
});

test('a gap: jump it, or fall in and bounce out the far side, a heart down', () => {
  const s = D.newRound(6);
  D.fill(s, 20000);
  const gap = s.land.find((f) => f.gap);
  s.obstacles = [];
  s.x = gap.x0 - 300;
  // Run straight in.
  const ev = [];
  for (let i = 0; i < 300 && s.x < gap.x1 + 10; i++) { D.step(s, 1 / 60); ev.push(...D.takeEvents(s)); }
  assert.ok(ev.some((e) => e.type === 'bump' && e.kind === 'gap'));
  assert.equal(s.hearts, D.HEARTS - 1);
  assert.ok(s.x > gap.x1, 'out on the far side');
  assert.equal(s.air, false);
  assert.equal(s.phase, 'run');
  // Jump it at the edge: over, no bump.
  const t = D.newRound(6);
  D.fill(t, 20000);
  t.obstacles = [];
  const g2 = t.land.find((f) => f.gap);
  t.x = g2.x0 - 300;
  for (let i = 0; i < 400 && t.x < g2.x1 + 100; i++) { D.autoplay(t, false); D.step(t, 1 / 60); }
  assert.equal(t.bumps, 0);
  assert.ok(t.x > g2.x1);
});

test('a bridge: jump up onto it from the side, run along it, through it from below', () => {
  const s = D.newRound(7);
  D.fill(s, 20000);
  const br = s.bridges[0];
  s.obstacles = [];
  s.x = br.x0 - 200;
  // Jump just before it: land on top.
  for (let i = 0; i < 400 && s.x < br.x0 - 110; i++) D.step(s, 1 / 60);
  D.jump(s);
  let onTop = false;
  for (let i = 0; i < 400 && s.x < br.x1 - 20; i++) { D.step(s, 1 / 60); if (s.on === br) onTop = true; }
  assert.ok(onTop, 'up on the bridge');
  assert.equal(s.h, br.h);
  // Off the end: down to the ground.
  for (let i = 0; i < 200 && (s.air || s.on); i++) D.step(s, 1 / 60);
  assert.equal(s.h, D.groundAt(s, s.x));
  // From underneath, a jump goes up through it and lands on top.
  const u = D.newRound(7);
  D.fill(u, 20000);
  u.obstacles = [];
  const b2 = u.bridges[0];
  u.x = b2.x0 + 60;
  D.jump(u);
  for (let i = 0; i < 120 && u.air; i++) D.step(u, 1 / 60);
  assert.equal(u.on, b2, 'landed on top');
});

test('hills: the dino runs up and down them', () => {
  const s = D.newRound(5);
  D.fill(s, 20000);
  s.obstacles = [];
  const hill = s.land.find((f) => !f.gap && f.h1 > f.h0);
  s.x = hill.x0 - 100;
  for (let i = 0; i < 400 && s.x < hill.x1 + 50; i++) D.step(s, 1 / 60);
  assert.equal(s.air, false);
  assert.ok(Math.abs(s.h - hill.h1) < 1, 'at the top');
});

test('the low road works too: a careful player that skips the bridges', () => {
  for (const i of [7, 9]) {
    const s = D.newRound(i);
    play(s, { greedy: false });
    assert.equal(s.phase, 'won', D.LEVELS[i].name);
    assert.equal(s.bumps, 0, D.LEVELS[i].name);
  }
});

test('the same level is the same course every time', () => {
  const a = D.newRound(3), b = D.newRound(3);
  play(a, { secs: 10 }); play(b, { secs: 10 });
  assert.deepEqual(a.obstacles.map((o) => [o.kind, Math.round(o.x)]), b.obstacles.map((o) => [o.kind, Math.round(o.x)]));
});

test('things are spaced so there is time to land and react', () => {
  for (const [i, L] of D.LEVELS.entries()) {
    if (L.coaster) continue; // (nothing in the way on the roller coaster)
    const s = D.newRound(i);
    D.fill(s, L.length);
    const o = s.obstacles;
    assert.ok(o[0].x >= 900, 'a clear start');
    for (let j = 1; j < o.length; j++) {
      const gap = (o[j].x - (o[j - 1].x + o[j - 1].w)) / D.speedAt(L, o[j].x);
      // The second of a pair comes quickly (a double jump, or jump then duck).
      assert.ok(gap >= (o[j].pair ? L.pairGap * 0.9 : L.gap[0] * 0.9), `${L.name}: ${gap.toFixed(2)}s`);
    }
  }
});

test('jump, double jump, land', () => {
  const s = D.newRound(0);
  assert.ok(D.jump(s));
  for (let i = 0; i < 60 && s.vy > 30; i++) D.step(s, 1 / 60);
  assert.ok(D.jump(s), 'a second jump in the air, near the top');
  assert.equal(D.jump(s), false, 'not a third');
  let top = 0;
  for (let i = 0; i < 120 && (s.h > 0 || s.vy > 0); i++) { D.step(s, 1 / 60); top = Math.max(top, s.h); }
  assert.equal(s.h, 0);
  assert.equal(s.jumps, 0);
  assert.ok(top > 250, `double jump reaches the golden eggs (${top.toFixed(0)})`);
  assert.ok(D.takeEvents(s).some((e) => e.type === 'land'));
});

test('a bump costs a heart and slows you; three and the dino is tired', () => {
  const s = D.newRound(0);
  // Run with no jumping at all.
  const ev = [];
  let slowest = 1;
  for (let i = 0; i < 60 * 60 && s.phase === 'run'; i++) {
    D.step(s, 1 / 60);
    ev.push(...D.takeEvents(s));
    slowest = Math.min(slowest, s.speed / D.speedAt(s.level, s.x));
  }
  assert.ok(slowest < 0.6, 'a bump slows the dino down');
  assert.equal(s.phase, 'tired');
  assert.equal(s.hearts, 0);
  assert.equal(ev.filter((e) => e.type === 'bump').length, D.HEARTS);
  assert.equal(D.stars(s), 0);
  assert.equal(D.summary(s).won, false);
});

test('ducking gets under a lollipop; standing doesn\'t', () => {
  const lolly = { kind: 'lolly', x: 200, ...D.KINDS.lolly, hit: false };
  for (const duck of [true, false]) {
    const s = D.newRound(2);
    s.obstacles = [{ ...lolly }]; s.candies = []; s.total = 0; s.nextX = Infinity;
    D.setDuck(s, duck);
    for (let i = 0; i < 60; i++) D.step(s, 1 / 60);
    assert.equal(s.bumps, duck ? 0 : 1);
  }
});

test('stars by candy; endless keeps going and scores', () => {
  const s = D.newRound(0);
  s.phase = 'won';
  s.total = 100;
  for (const [got, st] of [[100, 3], [70, 3], [69, 2], [40, 2], [10, 1]]) { s.got = got; assert.equal(D.stars(s), st); }
  const e = D.newRound('endless', { seed: 3 });
  play(e, { secs: 60, stopAt: 30000 });
  assert.equal(e.phase, 'run');
  assert.ok(e.speed > e.level.speed[0]);
  assert.equal(D.score(e), D.metres(e) + e.got * 5);
  assert.ok(e.obstacles.length < 60, 'old things are tidied away');
});

test('the scene draws cleanly', () => {
  const ctx = fakeCtx();
  const scene = createScene();
  for (const i of [0, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, ...Array.from({ length: 30 }, (_, j) => 20 + j), 'endless']) {
    const s = D.newRound(i);
    for (let n = 0; n < 2800 && s.phase === 'run'; n++) {
      D.autoplay(s); D.step(s, 1 / 60);
      for (const e of D.takeEvents(s)) scene.onEvent(e);
      scene.update(1 / 60);
      if (n % 30 === 0) scene.draw(ctx, s, n % 60 ? 900 : 390, n % 60 ? 600 : 800, n * 16);
    }
  }
  for (const k of Object.keys(D.KINDS)) drawObstacle(ctx, { kind: k, x: 5, ...D.KINDS[k] }, 0, 0, 1);
  for (const art of ['melt', 'mirror', 'float', 'beat']) for (const k of Object.keys(D.KINDS)) drawArtThing(ctx, { kind: k, x: 7, ...D.KINDS[k] }, art, 0, 0, 1);
  drawRunner(ctx, 0, 0, 1, 0, { duck: true, dizzy: true });
  drawRunner(ctx, 0, 0, 1, 0, { air: true, happy: true });
  drawSweet(ctx, 0, 0, 0, true); drawSweet(ctx, 0, 0, 0, false, 3);
  assert.deepEqual(ctx.__bad, []);
});

test('a slow computer (big frames) never drops the dino through the ground, and gaps still catch it', () => {
  for (const dt of [1 / 30, 0.05]) {
    for (const i of [...D.LEVELS.keys(), 'endless']) {
      for (const every of [40, 47, 61]) {
        const s = D.newRound(i);
        s.hearts = 1e9;
        for (let n = 0; n < 60 * 40 && s.phase === 'run'; n++) {
          if (n % every === 0 || n % every === 12) D.jump(s);
          D.setDuck(s, n % every > 20);
          D.step(s, dt);
          D.takeEvents(s);
          const g = D.standAt(s, s.x);
          assert.ok(s.pit || g == null || s.h > g - 60, `${D.LEVELS[i]?.name ?? i}: under the ground at ${Math.round(s.x)}`);
        }
      }
    }
    // Run straight into a gap without jumping: in, and out the far side.
    const s = D.newRound(6);
    D.fill(s, 20000);
    s.hearts = 9;
    const gap = s.land.find((f) => f.gap);
    s.obstacles = [];
    s.x = gap.x0 - 300;
    const ev = [];
    for (let i = 0; i < 200 && s.x < gap.x1 + 10; i++) { D.step(s, dt); ev.push(...D.takeEvents(s)); }
    assert.ok(ev.some((e) => e.type === 'bump' && e.kind === 'gap'), `fell in at dt ${dt}`);
  }
});

// ---- Inside the paintings -----------------------------------------------------------------

const P = (name) => D.LEVELS.findIndex((L) => L.name === name);
const laidOut = (i) => { const s = D.newRound(i); D.fill(s, D.LEVELS[i].length); return s; };

test('melting time: the whole world slows to a glide and rushes, in waves, but a jump covers the same ground', () => {
  const s = D.newRound(P('Melting Time'));
  const rates = [];
  for (let x = 0; x < D.WARP_LEN; x += D.WARP_LEN / 8) { s.x = x; rates.push(D.timeAt(s)); }
  assert.ok(Math.min(...rates) <= 1 - D.WARP * 0.9 && Math.max(...rates) >= 1 + D.WARP * 0.9);
  assert.equal(D.timeAt(D.newRound(0)), 1, 'ordinary levels keep steady time');
  // A jump in slow time and in fast time lands the same distance on.
  const jumpLen = (x) => {
    const r = D.newRound(P('Melting Time'));
    r.obstacles = []; r.land = []; r.x = x;
    D.jump(r);
    while (r.air) D.step(r, 1 / 240);
    return r.x - x;
  };
  const slow = jumpLen(D.WARP_LEN * 0.75), fast = jumpLen(D.WARP_LEN * 0.25);
  assert.ok(Math.abs(slow - fast) / fast < 0.06, `${slow.toFixed(0)} vs ${fast.toFixed(0)}`);
});

test('mirror room: things hang from the ceiling too, and they bump the dino just the same', () => {
  const s = laidOut(P('Mirror Room'));
  const sky = s.obstacles.filter((o) => o.sky), floor = s.obstacles.filter((o) => !o.sky);
  assert.ok(sky.length > 5 && floor.length > 5, 'some up, some down');
  assert.ok(!laidOut(0).obstacles.some((o) => o.sky), 'not in ordinary levels');
  // Run into a ceiling gumdrop without jumping: a bump.
  const r = D.newRound(P('Mirror Room'));
  r.obstacles = [{ kind: 'gumdrop', x: 600, w: 40, bottom: 0, top: 40, base: 0, hit: false, sky: true }];
  r.candies = [];
  r.x = 400;
  const ev = [];
  for (let n = 0; n < 60; n++) { D.step(r, 1 / 60); ev.push(...D.takeEvents(r)); }
  assert.ok(ev.some((e) => e.type === 'bump'));
});

test('floating rocks: weak gravity and long floaty jumps over wide open gaps', () => {
  const air = (i) => {
    const r = D.newRound(i);
    r.obstacles = []; r.land = [];
    D.jump(r);
    let top = 0, secs = 0;
    while (r.air) { D.step(r, 1 / 240); top = Math.max(top, r.h); secs += 1 / 240; }
    return { top, secs };
  };
  const floaty = air(P('Floating Rocks')), plain = air(0);
  assert.ok(floaty.secs > plain.secs * 1.4, 'longer in the air');
  assert.ok(floaty.top > plain.top * 1.1 && floaty.top < 260, 'higher, but still on screen');
  const s = laidOut(P('Floating Rocks'));
  const gaps = s.land.filter((f) => f.gap);
  assert.ok(gaps.length >= 6);
  for (const f of gaps) {
    const w = f.x1 - f.x0, v = D.speedAt(s.level, f.x0);
    assert.ok(w > v * 0.5, 'wider than ordinary gaps');
    assert.ok(w < v * floaty.secs * 0.85, 'but one floaty jump clears it');
    for (const o of s.obstacles) assert.ok(o.x + o.w < f.x0 || o.x > f.x1, 'nothing over a gap');
  }
});

test('boogie grid: the floor blocks come and go on the beat, taking turns', () => {
  const s = laidOut(P('Boogie Grid'));
  const blocks = s.land.filter((f) => f.gap);
  assert.ok(blocks.length >= 8 && blocks.every((f) => f.beat));
  assert.ok(blocks.some((f) => f.off === 0) && blocks.some((f) => f.off === 0.5), 'on and off the beat');
  const f = blocks[0], mid = (f.x0 + f.x1) / 2;
  const states = [];
  for (let k = 0; k < 4; k++) { s.t = (k * D.BEAT) / 2 + 0.1; states.push(D.groundAt(s, mid)); }
  assert.ok(states.some((g) => g == null) && states.some((g) => g === f.h0), 'there, then gone, then there');
  // Standing on a block when it goes: down into the gap, and bounced out the far side.
  const r = D.newRound(P('Boogie Grid'));
  D.fill(r, 20000);
  const b = r.land.find((g) => g.gap);
  r.obstacles = [];
  r.x = (b.x0 + b.x1) / 2 - 60;
  r.t = (1 - b.off) * D.BEAT - 0.05; // there, just before it goes
  const ev = [];
  for (let n = 0; n < 120 && r.x < b.x1 + 40; n++) { D.step(r, 1 / 60); ev.push(...D.takeEvents(r)); }
  assert.ok(ev.some((e) => e.type === 'bump' && e.kind === 'gap'));
});

test('the gallery: four rooms in a row, each its own painting', () => {
  const L = D.LEVELS[P('The Gallery')];
  assert.deepEqual(L.rooms.map((r) => r.art), ['melt', 'mirror', 'float', 'beat']);
  assert.equal(D.roomStarts(L).length, 3);
  assert.equal(D.artAt(L, 100), 'melt');
  assert.equal(D.artAt(L, L.length - 10), 'beat');
  const s = laidOut(P('The Gallery'));
  for (const o of s.obstacles) if (o.sky) assert.equal(D.artAt(L, o.x), 'mirror', 'ceiling things only in the mirror room');
  for (const f of s.land) if (f.beat) assert.equal(D.artAt(L, f.x0), 'beat');
});

// ---- The last five: the track goes all over the place ------------------------------------------

/** Step with nobody playing until `until(s)` (or a while). */
const idle = (s, until, secs = 30) => {
  const ev = [];
  for (let n = 0; n < secs * 60 && s.phase === 'run' && !until(s, ev); n++) { D.step(s, 1 / 60); ev.push(...D.takeEvents(s)); }
  return ev;
};

test('Flip Side: a tap flips gravity up to the ceiling and back; things on the ceiling bump you there', () => {
  const s = D.newRound(P('Flip Side'));
  s.obstacles = [];
  s.x = 600;
  D.step(s, 1 / 60);
  assert.ok(D.jump(s));
  assert.ok(D.takeEvents(s).some((e) => e.type === 'flip'));
  idle(s, () => !s.air, 2);
  assert.ok(s.flip && !s.air);
  assert.equal(s.h, D.CEIL - D.DINO.tall);
  // no jumping up there, no ducking: a tap flips back down
  D.setDuck(s, true);
  assert.equal(D.box(s).y1, D.CEIL);
  D.setDuck(s, false);
  D.jump(s);
  idle(s, () => !s.air, 2);
  assert.ok(!s.flip && s.h === 0);
  // a thing hanging from the ceiling: fine on the floor, a bump up there
  const t = laidOut(P('Flip Side'));
  const up = t.obstacles.find((o) => o.ceil);
  assert.ok(up && t.obstacles.some((o) => !o.ceil));
  t.obstacles = [up];
  t.x = up.x - 300;
  idle(t, () => t.x > up.x + up.w + 30);
  assert.equal(t.bumps, 0);
  const u = laidOut(P('Flip Side'));
  const up2 = u.obstacles.find((o) => o.ceil);
  u.obstacles = [up2];
  u.x = up2.x - 600;
  D.jump(u);
  idle(u, () => u.bumps > 0 || u.x > up2.x + up2.w + 30);
  assert.equal(u.bumps, 1);
});

test('Rewind Run: a bump sends time back a couple of seconds instead of costing a heart; the same thing again lets you through', () => {
  const s = laidOut(P('Rewind Run'));
  s.land = []; s.bridges = [];
  s.gh = 0;
  const o = { kind: 'gumdrop', x: 3000, ...D.KINDS.gumdrop, base: 0, hit: false };
  s.obstacles = [o];
  s.candies = s.candies.filter((c) => c.x > o.x - 1600 && c.x < o.x - 200 && c.h < 60);
  const ev = idle(s, () => s.rewinding);
  const x = s.x;
  assert.ok(ev.some((e) => e.type === 'rewind'));
  assert.equal(s.hearts, D.HEARTS);
  const ev2 = idle(s, () => !s.rewinding, 3);
  assert.ok(ev2.some((e) => e.type === 'rewound'));
  assert.ok(s.x < x - 600, 'back where it was a couple of seconds ago');
  assert.ok(!s.obstacles[0].hit && s.obstacles[0].x === o.x, 'the gumdrop is back as it was');
  // run into it again: through you go, still no heart lost
  const ev3 = idle(s, () => s.x > o.x + o.w + 40);
  assert.ok(ev3.some((e) => e.type === 'through'));
  assert.equal(s.hearts, D.HEARTS);
  assert.equal(s.rewinds, 1);
  // nobody playing at all still gets to the flag
  const n = D.newRound(P('Rewind Run'));
  idle(n, () => false, 200);
  assert.equal(n.phase, 'won');
});

test('the last five: caves, Flip Side, the turning track, Rewind Run, and the long way home', () => {
  assert.deepEqual(D.LEVELS.slice(15, 20).map((L) => L.name), ['Down the Hole', 'Flip Side', 'Round the Bend', 'Rewind Run', 'The Long Way Home']);
  assert.equal(D.modeAt(D.LEVELS[P('Flip Side')], 100), 'flip');
  assert.equal(D.modeAt(D.LEVELS[P('Rewind Run')], 100), 'rewind');
  for (const L of D.LEVELS.slice(0, 15)) { assert.equal(D.modeAt(L, 1000), null); assert.deepEqual(D.turnAt(L, 5000), { a: 0, m: 1 }); }
  const home = laidOut(P('The Long Way Home'));
  assert.ok(home.land.some((f) => f.cave), 'caves on the way home too');
});

test('Down the Hole: a hole too big to jump drops the dino into a cave; duck the drips; a spring pops it out', () => {
  const s = laidOut(P('Down the Hole'));
  const f = s.land.find((q) => q.cave);
  assert.ok(f.roof0 - f.x0 > 1.5 * D.speedAt(s.level, f.x0), 'too wide to jump over');
  assert.equal(D.groundAt(s, f.x0 + 10), f.h0 - D.CAVE_DEPTH);
  assert.equal(D.ceilAt(s, f.roof0 + 10), f.h0 - D.ROOF);
  assert.equal(D.ceilAt(s, f.x0 + 10), null, 'open sky over the hole');
  assert.equal(D.ceilAt(s, f.roof1 + 10), null, 'and over the shaft');
  const inside = s.obstacles.filter((o) => o.x > f.x0 && o.x < f.x1);
  assert.ok(inside.some((o) => o.kind === 'drip') && inside.every((o) => o.base === f.floor));
  // nobody playing: in it falls, and out the spring sends it, onto the ground past the cave
  s.obstacles = [];
  s.x = f.x0 - 300;
  const ev = idle(s, () => s.x > f.x1 + 200 && !s.air);
  assert.ok(ev.some((e) => e.type === 'hole'));
  assert.ok(ev.some((e) => e.type === 'spring'));
  assert.equal(s.h, D.groundAt(s, s.x));
  assert.equal(s.hearts, D.HEARTS);
  // a double jump inside bonks softly on the roof
  const t = laidOut(P('Down the Hole'));
  const g = t.land.find((q) => q.cave);
  t.obstacles = [];
  t.x = g.roof0 + 100; t.h = g.floor; t.air = false;
  D.step(t, 1 / 60);
  D.jump(t);
  let top = -Infinity;
  for (let n = 0; n < 30; n++) { if (n === 15) D.jump(t); D.step(t, 1 / 60); top = Math.max(top, t.h + D.DINO.tall); }
  assert.ok(top <= g.h0 - D.ROOF + 1e-6, 'never through the roof');
  // a drip: ducking gets under it
  const u = laidOut(P('Down the Hole'));
  const c = u.land.find((q) => q.cave);
  const drip = u.obstacles.find((o) => o.kind === 'drip');
  u.obstacles = [drip];
  u.x = drip.x - 300; u.h = c.floor; u.air = false;
  D.setDuck(u, true);
  idle(u, () => u.x > drip.x + drip.w + 30);
  assert.equal(u.bumps, 0);
});

test('Round the Bend: the track turns a corner, up the screen, along the top, down and round again', () => {
  const L = D.LEVELS[P('Round the Bend')];
  assert.deepEqual(D.turnAt(L, 100), { a: 0, m: 1 });
  assert.equal(D.turnAt(L, L.turns[0].at + D.TURN_LEN).a, -90);
  assert.equal(D.turnAt(L, L.turns[1].at + D.TURN_LEN).a, -180);
  assert.equal(D.turnAt(L, L.length - 10).a, -360, 'one whole loop');
  const mid = D.turnAt(L, L.turns[0].at + D.TURN_LEN / 2).a;
  assert.ok(mid < -30 && mid > -60, 'smoothly');
  // a clear run round each corner
  const s = laidOut(P('Round the Bend'));
  for (const q of L.turns) assert.ok(!s.obstacles.some((o) => o.x > q.at - 250 && o.x < q.at + D.TURN_LEN + 150), `clear at ${q.at}`);
  const ev = play(D.newRound(P('Round the Bend')));
  assert.equal(ev.filter((e) => e.type === 'turn').length, L.turns.length);
});

test('The Long Way Home: a wall where it turns right round, and runs home the other way', () => {
  const L = D.LEVELS[P('The Long Way Home')];
  const back = L.turns.find((q) => q.back);
  assert.equal(D.turnAt(L, back.at - 10).m, 1);
  assert.equal(D.turnAt(L, back.at + D.TURN_LEN).m, -1);
  assert.ok(Math.abs(D.turnAt(L, back.at + D.TURN_LEN / 2).m) < 0.05);
  assert.equal(D.turnAt(L, L.length).m, -1, 'it gets home running the other way');
});

// ---- Levels 21-50 ------------------------------------------------------------------------------

/** A course with nothing on it but what's given. */
function bare(i, { x = 2000 } = {}) {
  const s = D.newRound(i);
  s.obstacles = []; s.candies = []; s.land = []; s.bridges = []; s.bubbles = []; s.currents = [];
  s.nextX = Infinity; s.total = 0;
  s.x = x;
  return s;
}
const run = (s, secs, each = () => {}) => { const ev = []; for (let n = 0; n < secs * 60 && s.phase === 'run'; n++) { each(s, n); D.step(s, 1 / 60); ev.push(...D.takeEvents(s)); } return ev; };

test('levels 21-50: five worlds of five, then the odd ones, then the finale', () => {
  assert.deepEqual(D.LEVELS.slice(20, 25).map((L) => L.theme), Array(5).fill('snow'));
  assert.ok(D.LEVELS.slice(25, 30).every((L) => L.mode === 'swim'));
  assert.ok(D.LEVELS.slice(30, 35).every((L) => L.theme === 'space'));
  assert.equal(D.LEVELS[49].name, 'Home to the Nest');
  for (const L of D.LEVELS.slice(20)) assert.ok(L.say.length < 45, L.name);
});

test('Slippy Ice: on the ice the dino slides faster, then eases back', () => {
  const s = bare(P('Slippy Ice'));
  s.land.push({ x0: 2000, x1: 4000, h0: 0, h1: 0, ice: true });
  run(s, 1);
  const base = D.speedAt(s.level, s.x);
  assert.ok(s.speed > base * 1.3, 'faster on the ice');
  s.x = 4200; run(s, 1.5);
  assert.ok(s.speed < D.speedAt(s.level, s.x) * 1.05, 'back to normal');
});

test('Ski Jump: the top of a ramp launches the dino over the gap', () => {
  const s = bare(P('Ski Jump'));
  s.land.push({ x0: 2100, x1: 2100 + D.RAMP_LEN, h0: 0, h1: D.RAMP_UP, ramp: true });
  s.land.push({ x0: 2100 + D.RAMP_LEN, x1: 2100 + D.RAMP_LEN + 380, h0: D.RAMP_UP, h1: 0, gap: true, ski: true });
  const ev = run(s, 3);
  assert.ok(ev.some((e) => e.type === 'ski'), 'whoosh');
  assert.equal(s.bumps, 0, 'cleared the gap');
  assert.ok(s.x > 2700 && !s.air);
});

test('Igloo Tunnels: duck all the way through; stand up and you bump it', () => {
  for (const duck of [true, false]) {
    const s = bare(P('Igloo Tunnels'));
    s.obstacles.push({ kind: 'igloo', x: 2150, w: D.KINDS.igloo.w, bottom: 50, top: 170, base: 0, hit: false });
    D.setDuck(s, duck);
    run(s, 1.5);
    assert.equal(s.bumps, duck ? 0 : 1);
  }
});

test('swimming: a tap is a stroke up, you sink slowly, the surface is the top', () => {
  const s = bare(P('Splash Down'));
  assert.equal(D.modeAt(s.level, s.x), 'swim');
  assert.ok(D.jump(s) && D.jump(s), 'stroke after stroke');
  run(s, 0.3);
  assert.ok(s.h > 40 && s.air);
  for (let i = 0; i < 40; i++) { D.jump(s); run(s, 0.1); }
  assert.ok(s.h + D.DINO.tall <= D.SURF + 0.01, 'at the surface');
  run(s, 0.4);
  assert.ok(s.vy >= -D.SINK_MAX - 1, 'sinks gently');
  run(s, 3);
  assert.ok(!s.air && s.h === 0, 'back on the sea floor');
});

test('Fishy Friends: run under a fish on the sea floor (ducking), or swim over it', () => {
  const fish = () => ({ kind: 'fish', x: 2400, w: D.KINDS.fish.w, bottom: 60, top: 110, base: 0, hit: false });
  const under = bare(P('Fishy Friends')); under.obstacles.push(fish()); D.setDuck(under, true); run(under, 1);
  assert.equal(under.bumps, 0, 'under');
  const over = bare(P('Fishy Friends')); over.obstacles.push(fish());
  run(over, 1, (s) => { if (s.h < 130) D.jump(s); });
  assert.equal(over.bumps, 0, 'over');
  const smack = bare(P('Fishy Friends')); smack.obstacles.push(fish()); smack.h = 70; smack.air = true;
  run(smack, 1, (s) => { if (s.h < 70) D.jump(s); });
  assert.equal(smack.bumps, 1, 'right into it');
});

test('Bubble Ride: swim into a bubble and it carries you up over everything, then pops', () => {
  const s = bare(P('Bubble Ride'));
  s.bubbles.push({ x: 2100, h: 20, got: false });
  const ev = run(s, 1.2);
  assert.ok(ev.some((e) => e.type === 'bubble'));
  assert.ok(s.h > D.RIDE_H - 30, `up high (${s.h.toFixed(0)})`);
  assert.equal(D.jump(s), false, 'no strokes in a bubble');
  const ev2 = run(s, 1.5);
  assert.ok(ev2.some((e) => e.type === 'bubblePop'));
});

test('Deep Currents: a current pushes the swimmer up, or down', () => {
  for (const push of [D.CURRENT, -D.CURRENT]) {
    const s = bare(P('Deep Currents'));
    s.currents.push({ x0: 1000, x1: 9000, push });
    s.h = 150; s.air = true; s.vy = 0;
    const calm = bare(P('Deep Currents')); calm.h = 150; calm.air = true;
    run(s, 0.4); run(calm, 0.4);
    assert.ok(push > 0 ? s.h > calm.h + 20 : s.h < calm.h - 15);
  }
});

test('Meteor Shower: a meteor falls and lands well before the dino gets there', () => {
  const s = D.newRound(P('Meteor Shower'));
  D.fill(s, 20000);
  const m = s.obstacles.find((o) => o.kind === 'meteor');
  assert.equal(m.drop, 1, 'up in the sky');
  s.x = m.x - 260; D.step(s, 1 / 60);
  assert.equal(m.drop, 0, 'landed');
});

test('Twin Dinos: the twin upstairs bumps its own things; its candy is upstairs', () => {
  const s = bare(P('Twin Dinos'));
  s.obstacles.push({ kind: 'gumdrop', x: 2150, w: 40, bottom: 0, top: 40, base: 0, hit: false, twin: true });
  s.candies.push({ x: 2400, h: D.TWIN_UP + 16, gold: false, value: 1, got: false, twin: true });
  s.total = 1;
  run(s, 2);
  assert.equal(s.bumps, 1, 'the twin bumped it');
  assert.equal(s.got, 1, 'the twin grabbed it');
  const j = bare(P('Twin Dinos'));
  j.obstacles.push({ kind: 'gumdrop', x: 2150, w: 40, bottom: 0, top: 40, base: 0, hit: false, twin: true });
  run(j, 1.2, (s) => D.autoplay(s));
  assert.equal(j.bumps, 0, 'a jump takes both over');
  // Laid out: half the things are upstairs.
  const L = laidOut(P('Twin Dinos'));
  const up = L.obstacles.filter((o) => o.twin).length;
  assert.ok(up > L.obstacles.length * 0.25 && up < L.obstacles.length * 0.75);
});

test('Grow and Shrink: tiny, a lollipop flies over; big, a bigger box', () => {
  const L = D.LEVELS[P('Grow and Shrink')];
  const s = bare(P('Grow and Shrink'));
  s.x = D.GROW_LEN * 0.75; // smallest
  assert.ok(D.sizeAt(s) < 0.6);
  s.obstacles.push({ kind: 'lolly', x: s.x + 100, w: 36, bottom: 50, top: 98, base: 0, hit: false });
  run(s, 0.5);
  assert.equal(s.bumps, 0, 'under it standing up');
  const b = bare(P('Grow and Shrink')); b.x = D.GROW_LEN * 0.25;
  assert.ok(D.sizeAt(b) > 1.4 && D.box(b).y1 > D.DINO.tall * 1.4);
  assert.equal(L.mode, 'grow');
});

test('Opposite Day: the dino bounces by itself; hold Duck to stay down', () => {
  const s = bare(P('Opposite Day'));
  const ev = run(s, 1.5);
  assert.ok(ev.filter((e) => e.type === 'boing').length >= 2, 'boing boing');
  const d = bare(P('Opposite Day'));
  D.setDuck(d, true);
  const ev2 = run(d, 1.5);
  assert.equal(ev2.filter((e) => e.type === 'boing').length, 0);
  assert.ok(!d.air);
});

test('Giant Dino: stomps candy flat, no bump; only a crop bumps it', () => {
  const s = bare(P('Giant Dino'));
  assert.equal(D.sizeAt(s), D.GIANT);
  const tall = { kind: 'tall', x: 2150, w: 42, bottom: 0, top: 84, base: 0, hit: false };
  s.obstacles.push(tall, { kind: 'crop', x: 2700, w: 40, bottom: 0, top: 36, base: 0, hit: false });
  const ev = run(s, 2.5);
  assert.ok(ev.some((e) => e.type === 'stomp'));
  assert.ok(tall.squash);
  assert.equal(s.bumps, 1, 'the crop');
});

test('Pillow Dream: a bump turns the thing into a pillow, and costs no heart', () => {
  const s = bare(P('Pillow Dream'));
  s.obstacles.push({ kind: 'gumdrop', x: 2150, w: 40, bottom: 0, top: 40, base: 0, hit: false });
  const ev = run(s, 1);
  assert.ok(ev.some((e) => e.type === 'pillow'));
  assert.equal(s.hearts, D.HEARTS);
  assert.ok(s.obstacles[0].pillow);
});

test('rooms with their own rules get a clear run in; the finale mixes them', () => {
  for (const name of ['Upside Planets', 'Snow, Sea, Space', 'Mixed-Up Run']) {
    const L = D.LEVELS[P(name)];
    const s = laidOut(P(name));
    for (const b of D.roomStarts(L)) assert.ok(!s.obstacles.some((o) => o.x > b - 60 && o.x < b + 600), `${name}: clear at ${b}`);
  }
  const m = D.LEVELS[P('Mixed-Up Run')];
  assert.deepEqual(m.rooms.map((r) => r.mode), ['grow', 'pogo', 'twin', 'giant']);
  assert.equal(D.modeAt(D.LEVELS[P('Snow, Sea, Space')], 8000), 'swim');
  assert.ok(D.floatyAt(D.LEVELS[P('Snow, Sea, Space')], 15000));
});

test('Race Mama: Mama is sometimes ahead, and behind you at the end; Egg Roll rolls faster downhill', () => {
  const s = D.newRound(P('Race Mama'));
  const ev = play(s);
  assert.ok(ev.some((e) => e.type === 'mama' && e.ahead) && ev.some((e) => e.type === 'mama' && !e.ahead));
  assert.ok(D.mamaAhead(s) < 0, 'you win the race');
  const e = bare(P('Egg Roll'));
  e.land.push({ x0: 2000, x1: 3000, h0: 300, h1: 0 });
  run(e, 0.5);
  assert.ok(e.speed > D.speedAt(e.level, e.x) * 1.1, 'whee, downhill');
});

// ---- Levels 51-65 ------------------------------------------------------------------------------

test('Trampolines throw the dino up high (unless it ducks)', () => {
  const pad = (s) => s.land.push({ x0: 2100, x1: 2240, h0: 0, h1: 0, tramp: true });
  const s = bare(P('Trampoline Town')); pad(s);
  let top = 0;
  const ev = run(s, 1.2, () => { top = Math.max(top, s.h); });
  assert.ok(ev.some((e) => e.type === 'spring') && top > 250);
  const d = bare(P('Trampoline Town')); pad(d); d.duck = true;
  assert.ok(!run(d, 1.2).some((e) => e.type === 'spring'));
});

test('Belts and wind: on you go, or held back', () => {
  for (const [belt, ok] of [[D.BELT_ON, (k) => k > 1.2], [D.BELT_BACK, (k) => k < 0.8]]) {
    const s = bare(P('Conveyor Belts'));
    s.land.push({ x0: 1900, x1: 4000, h0: 0, h1: 0, belt });
    run(s, 1);
    assert.ok(ok(s.speed / D.speedAt(s.level, s.x)), String(belt));
  }
  const L = D.LEVELS[P('Windy Day')];
  assert.ok(D.windAt(L, D.GUST_LEN / 4) > 1.2 && D.windAt(L, D.GUST_LEN * 0.75) < 0.8);
  assert.equal(D.windAt(D.LEVELS[0], D.GUST_LEN / 4), 1);
});

test('A balloon floats you over things; a magnet pulls the candy in', () => {
  const s = bare(P('Balloon Lift'));
  s.bubbles.push({ x: 2060, h: 30, got: false, kind: 'balloon' });
  s.obstacles.push({ kind: 'tower', x: 2500, w: 46, bottom: 0, top: 186, base: 0, hit: false });
  const ev = run(s, 2);
  assert.ok(ev.some((e) => e.type === 'balloon'));
  assert.ok(s.x > 2550 && s.bumps === 0);
  const m = bare(P('Magnet Madness'));
  m.bubbles.push({ x: 2060, h: 30, got: false, kind: 'magnet' });
  m.candies.push({ x: 2400, h: 200, value: 1, got: false });
  run(m, 1.2);
  assert.equal(m.got, 1, 'from way up high');
});

test('Towers need two jumps; the umbrella glides over a canyon', () => {
  const tower = { kind: 'tower', x: 2200, w: 46, bottom: 0, top: 186, base: 0, hit: false };
  const one = bare(P('Tall Towers')); one.obstacles.push({ ...tower });
  run(one, 1, (s, n) => { if (n === 12) D.jump(s); });
  assert.equal(one.bumps, 1);
  const two = bare(P('Tall Towers')); two.obstacles.push({ ...tower });
  run(two, 1, (s, n) => { if (n === 2 || n === 18) D.jump(s); });
  assert.equal(two.bumps, 0);
  const over = (taps) => {
    const s = bare(P('Umbrella Hop'));
    s.land.push({ x0: 2100, x1: 2100 + D.CANYON * 440, h0: 0, h1: 0, gap: true, canyon: true });
    run(s, 3, (q) => { if (taps && !q.air && q.x > 2075 && q.x < 2110) D.jump(q); else if (taps > 1 && q.jumps === 1 && q.vy < 250) D.jump(q); else if (taps > 2 && q.jumps === 2 && q.vy < 0 && !q.umb) D.jump(q); });
    return s.bumps;
  };
  assert.equal(over(2), 1, 'two jumps are not enough');
  assert.equal(over(3), 0, 'the umbrella is');
});
