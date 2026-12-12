import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/foxlab/round.js';
import { createScene, SPRITE_IDS } from '../js/foxlab/scene.js';
import { CROP_BY_ID } from '../js/art/crops.js';
import { fakeCtx } from './fake-ctx.js';

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** A round already past the intro. */
function playing(seed = 3) {
  const rng = seeded(seed);
  const s = R.newRound(rng);
  R.step(s, R.INTRO_SECS + 0.01, rng);
  R.takeEvents(s);
  return { s, rng };
}

/** Run n seconds in small steps; returns all events. */
function run(s, secs, rng, dt = 1 / 30) {
  const out = [];
  for (let t = 0; t < secs; t += dt) { R.step(s, dt, rng); out.push(...R.takeEvents(s)); }
  return out;
}

const foxOf = (s, type) => s.foxes.find((f) => f.type === type && f.state === 'hide');
function walkTo(s, x, z, rng) {
  s.farmer.tx = x; s.farmer.tz = z;
  return run(s, 6, rng);
}

test('a round starts with a field of crop clumps and five hidden foxes away from the farmer', () => {
  const s = R.newRound(seeded(1));
  assert.equal(s.phase, 'intro');
  assert.ok(s.clumps.length >= 20);
  assert.equal(s.foxes.length, 5);
  for (const f of s.foxes) {
    assert.equal(f.state, 'hide');
    assert.ok(Math.abs(f.x - s.farmer.x) > 350);
  }
  assert.equal(new Set(s.foxes.map((f) => f.clump)).size, 5, 'one fox per clump');
  for (const id of SPRITE_IDS) assert.ok(CROP_BY_ID[id], id);
});

test('the intro plays first; taps do nothing until the round starts', () => {
  const rng = seeded(2);
  const s = R.newRound(rng);
  R.tapGround(s, 100, 0.5);
  assert.equal(s.farmer.tx, R.FIELD_W / 2);
  R.step(s, R.INTRO_SECS + 0.01, rng);
  assert.equal(s.phase, 'play');
  assert.deepEqual(R.takeEvents(s).map((e) => e.type), ['start']);
});

test('walking into a greedy fox\'s clump finds it, and it floats home in a bubble', () => {
  const { s, rng } = playing();
  const f = foxOf(s, 'greedy');
  R.tapClump(s, f.clump);
  const ev = run(s, 8, rng);
  const caught = ev.find((e) => e.type === 'catch' && e.id === f.id);
  assert.ok(caught, 'caught');
  assert.equal(R.summary(s).caught >= 1, true);
  run(s, 3.5, rng);
  assert.equal(f.state, 'home');
});

test('looking in an empty clump just rustles the leaves', () => {
  const { s, rng } = playing();
  const empty = s.clumps.find((c) => !s.foxes.some((f) => f.clump === c.i) && Math.abs(c.x - s.farmer.x) < 300);
  for (const f of s.foxes) f.state = 'home'; // nobody about
  R.tapClump(s, empty.i);
  const ev = run(s, 4, rng);
  assert.ok(ev.some((e) => e.type === 'empty' && e.clump === empty.i));
});

test('you can only whistle at a fox you can see; it freezes, then you catch it', () => {
  const { s, rng } = playing();
  const f = foxOf(s, 'sneaky');
  f.tell = null;
  assert.equal(R.tapFox(s, f.id), false, 'hidden: no whistle');
  f.tell = { kind: 'peek', t: 0.2, dur: 1.6, side: 1 };
  assert.equal(R.tapFox(s, f.id), true);
  assert.equal(f.state, 'stunned');
  assert.ok(R.takeEvents(s).some((e) => e.type === 'whistle'));
  // He walks over while it's frozen (stun lasts long enough for a short walk).
  s.farmer.x = f.x - 200;
  s.farmer.z = f.z;
  const ev = run(s, R.STUN_SECS, rng);
  assert.ok(ev.some((e) => e.type === 'catch' && e.id === f.id));
});

test('a frozen fox you don\'t reach in time escapes with a giggle', () => {
  const { s, rng } = playing();
  const f = foxOf(s, 'greedy');
  f.tell = { kind: 'peek', t: 0.2, dur: 1.6, side: 1 };
  R.tapFox(s, f.id);
  s.farmer.tx = s.farmer.x; s.farmer.tz = s.farmer.z; // stay put
  const ev = run(s, R.STUN_SECS + 0.2, rng);
  assert.ok(ev.some((e) => e.type === 'escape' && e.id === f.id));
  assert.equal(f.state, 'dash');
});

test('sneaky foxes bolt when you get close; running foxes can\'t be grabbed', () => {
  const { s } = playing();
  const always = () => 0; // flee roll always succeeds
  const f = foxOf(s, 'sneaky');
  s.farmer.x = f.x - 120; s.farmer.z = f.z; s.farmer.tx = s.farmer.x; s.farmer.tz = s.farmer.z;
  R.step(s, 0.05, always);
  assert.equal(f.state, 'dash');
  assert.ok(R.takeEvents(s).some((e) => e.type === 'bolt'));
  // Stand right on it while it runs: no catch.
  s.farmer.x = f.x; s.farmer.z = f.z; s.farmer.tx = f.x; s.farmer.tz = f.z;
  R.step(s, 0.01, always);
  assert.notEqual(f.state, 'caught');
});

test('babies sleep (snoring Zs) and never run; greedy foxes nibble crops', () => {
  const { s, rng } = playing();
  const baby = foxOf(s, 'baby');
  const greedy = foxOf(s, 'greedy');
  const at = baby.clump;
  s.farmer.x = baby.x - 100; s.farmer.z = baby.z; s.farmer.tx = s.farmer.x; s.farmer.tz = s.farmer.z;
  const ev = run(s, 5, rng);
  assert.equal(baby.clump, at);
  assert.ok(ev.some((e) => e.type === 'zzz'));
  assert.ok(ev.some((e) => e.type === 'munch'));
  assert.ok(s.clumps[greedy.clump].full < 1);
  assert.ok(s.clumps[greedy.clump].full >= 0.3);
});

test('show-offs pop out to dance in the open', () => {
  const { s, rng } = playing();
  const f = foxOf(s, 'showoff');
  s.farmer.x = 40; s.farmer.tx = 40;
  const ev = run(s, 8, rng);
  assert.ok(ev.some((e) => e.type === 'show' && e.id === f.id));
});

test('more foxes scamper in over time, up to the limit', () => {
  const { s, rng } = playing();
  const ev = run(s, R.SPAWN_EVERY * 6, rng, 0.1);
  assert.ok(ev.filter((e) => e.type === 'arrive').length >= 3);
  assert.ok(s.foxes.length <= R.MAX_FOXES);
});

test('at sunset the round ends: foxes still out run off with a candy', () => {
  const { s, rng } = playing();
  const ev = run(s, R.ROUND_SECS + 1, rng, 0.1);
  const end = ev.find((e) => e.type === 'end');
  assert.ok(end);
  assert.equal(s.phase, 'end');
  const sum = R.summary(s);
  assert.deepEqual([end.caught, end.total], [sum.caught, sum.total]);
  assert.ok(sum.saved > 0 && sum.saved <= 100);
  const out = s.foxes.filter((f) => f.carrying);
  assert.ok(out.length > 0);
  run(s, 10, rng, 0.1);
  for (const f of out) assert.equal(f.state, 'gone');
  R.tapGround(s, 10, 0.5);
  assert.notEqual(s.farmer.tx, 10, 'no walking after sunset');
});

test('the scene draws every phase cleanly and maps taps to foxes, clumps and ground', () => {
  const made = [];
  const scene = createScene((w, h) => { const c = { width: w, height: h, ctx: fakeCtx(), getContext() { return this.ctx; } }; made.push(c); return c; });
  const ctx = fakeCtx();
  const { s, rng } = (() => { const rng = seeded(5); return { s: R.newRound(rng), rng }; })();
  const W = 1024, H = 640;
  let now = 0;
  const frames = (secs) => {
    for (let t = 0; t < secs; t += 1 / 30) {
      now += 1000 / 30;
      R.step(s, 1 / 30, rng);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s, now);
      scene.update(s, 1 / 30, W, H);
      scene.draw(ctx, s, W, H, now);
    }
  };
  frames(R.INTRO_SECS + 0.2);
  // A peeking fox can be tapped.
  const f = s.foxes.find((g) => g.state === 'hide');
  scene.camX = f.x;
  f.tell = { kind: 'peek', t: 0.5, dur: 1.6, side: 1 };
  scene.draw(ctx, s, W, H, now);
  const k = 1; // tap a little right of the clump centre, where the fox peeks out
  const hit = (() => {
    for (let dx = 0; dx < 140; dx += 4) for (let dy = 10; dy < 80; dy += 4) {
      const h = scene.hitTest(s, W, H, W / 2 + dx * k, H * 0.5 + H * 0.42 * f.z - dy);
      if (h?.kind === 'fox') return h;
    }
    return null;
  })();
  assert.deepEqual(hit, { kind: 'fox', id: f.id });
  f.tell = null;
  const c = s.clumps[f.clump];
  assert.equal(scene.hitTest(s, W, H, W / 2, H * 0.5 + H * 0.42 * c.z - 30).kind, 'clump');
  assert.equal(scene.hitTest(s, W, H, 10, H * 0.98).kind, 'ground');
  assert.equal(scene.hitTest(s, W, H, W / 2, 20), null, 'the sky');
  // Catch, whistle, end and parade all draw.
  R.tapClump(s, f.clump);
  frames(4);
  R.takeEvents(s);
  frames(R.ROUND_SECS);
  assert.equal(s.phase, 'end');
  frames(4);
  assert.deepEqual(ctx.__bad, []);
  for (const m of made) assert.deepEqual(m.ctx.__bad, [], 'sprites');
  assert.ok(scene.particleCount <= 500);
});

test('desktop hover glow draws cleanly for clumps and foxes', () => {
  const scene = createScene((w, h) => ({ width: w, height: h, getContext: () => fakeCtx() }));
  const ctx = fakeCtx();
  const { s } = playing();
  const f = s.foxes.find((g) => g.state === 'hide');
  scene.camX = f.x;
  scene.update(s, 1 / 30, 1920, 1080);
  scene.hover = { kind: 'clump', i: f.clump };
  scene.draw(ctx, s, 1920, 1080, 1000);
  f.tell = { kind: 'peek', t: 0.5, dur: 1.6, side: 1 };
  scene.hover = { kind: 'fox', id: f.id };
  scene.draw(ctx, s, 1920, 1080, 1100);
  f.tell = null; // fox hid again: hover on it draws nothing, no crash
  scene.draw(ctx, s, 1920, 1080, 1200);
  assert.deepEqual(ctx.__bad, []);
});

test('a new round after a restart still pops its catch bubbles', () => {
  const sparks = () => scene.particleCount;
  const scene = createScene((w, h) => ({ width: w, height: h, getContext: () => fakeCtx() }));
  const ctx = fakeCtx();
  const catchOne = () => {
    const { s } = playing();
    const f = s.foxes[0];
    scene.update(s, 0.01, 800, 500);
    R.step(s, 0.01); // let the scene see it hiding
    f.state = 'caught'; f.caughtT = 2.7; f.x = scene.camX;
    scene.draw(ctx, s, 800, 500, 1000);
    return sparks();
  };
  const first = catchOne();
  assert.ok(first > 0, 'pop sparkles');
  scene.reset();
  assert.equal(sparks(), 0);
  assert.ok(catchOne() > 0, 'the same fox number pops again in the new round');
});

test('how-to pages: every tile has a demo, and every demo draws cleanly all through its loop', async () => {
  const { PAGES, DEMO_NAMES, drawDemo } = await import('../js/foxlab/howto.js');
  assert.equal(PAGES.length, 4);
  for (const p of PAGES) {
    assert.ok(p.title && p.text);
    for (const t of p.tiles) assert.ok(DEMO_NAMES.includes(t.demo), t.demo);
  }
  const used = new Set(PAGES.flatMap((p) => p.tiles.map((t) => t.demo)));
  assert.deepEqual([...used].sort(), [...DEMO_NAMES].sort(), 'no unused demos');
  const ctx = fakeCtx();
  for (const name of DEMO_NAMES) {
    for (let t = 0; t < 9; t += 0.07) drawDemo(ctx, name, 240, 180, t);
    drawDemo(ctx, name, 1, 1, 0); // tiny canvas before layout
  }
  drawDemo(ctx, 'nope', 100, 100, 0);
  assert.deepEqual(ctx.__bad, []);
});

test('a round can have fewer foxes (a first Round-Up): never more than asked', () => {
  for (const seed of [1, 2, 3]) {
    const rng = seeded(seed);
    const s = R.newRound(rng, { foxes: 6 });
    assert.equal(s.maxFoxes, 6);
    assert.ok(s.foxes.length <= 4, 'a gentler start');
    for (let i = 0; i < R.ROUND_SECS * 60 + 600; i++) { R.step(s, 1 / 60, rng); R.takeEvents(s); }
    assert.ok(s.foxes.length <= 6 && s.foxes.length >= 5, `foxes ${s.foxes.length}`);
  }
  assert.equal(R.newRound(seeded(1)).maxFoxes, R.MAX_FOXES);
  assert.equal(R.newRound(seeded(1), { foxes: 99 }).maxFoxes, R.MAX_FOXES);
  assert.equal(R.newRound(seeded(1), { foxes: 'x' }).maxFoxes, R.MAX_FOXES);
});

test('tapping a clump\'s own bushes picks that clump, even in the back row', () => {
  const scene = createScene((w, h) => ({ width: w, height: h, ctx: fakeCtx(), getContext() { return this.ctx; } }));
  for (const [W, H] of [[1600, 900], [1024, 640], [390, 760]]) {
    const rng = seeded(7);
    const s = R.newRound(rng);
    s.phase = 'play';
    s.foxes.length = 0; // nothing peeking out to take the tap instead
    scene.update(s, 1 / 30, W, H);
    scene.draw(fakeCtx(), s, W, H, 0);
    const u = Math.min(H / 560, W / 520);
    let checked = 0;
    for (const c of s.clumps) {
      const k = u * (0.95 + 0.85 * c.z);
      const x = W / 2 + (c.x - scene.camX) * k, y = H * 0.5 + H * 0.42 * c.z - 25 * k;
      if (x < 40 || x > W - 40) continue;
      for (const dx of [-30, 0, 30]) {
        const hit = scene.hitTest(s, W, H, x + dx * k, y);
        assert.deepEqual(hit, { kind: 'clump', i: c.i }, `${W}x${H} clump ${c.i} (z ${c.z.toFixed(2)}) dx ${dx}`);
        checked++;
      }
    }
    assert.ok(checked >= 6);
  }
});

test('weather: night by the local clock (before 7am, from 5pm), otherwise golden hour or sometimes rain, snow, wind or fog', async () => {
  const W8 = await import('../js/foxlab/weather.js');
  const at = (h, m = 0) => new Date(2026, 11, 10, h, m);
  for (const h of [0, 3, 6]) assert.equal(W8.pickWeather(at(h, 59), () => 0.9), 'night', `${h}:59`);
  for (const h of [17, 20, 23]) assert.equal(W8.pickWeather(at(h), () => 0.9), 'night', `${h}:00`);
  for (const h of [7, 12, 16]) {
    assert.equal(W8.pickWeather(at(h), () => 0.9), 'golden', `${h}:00`);
    assert.equal(W8.pickWeather(at(h), () => 0.1), 'rain', `${h}:00 rain`);
    assert.equal(W8.pickWeather(at(h), () => 0.25), 'snow', `${h}:00 snow`);
  }
  assert.equal(W8.pickWeather(at(23), () => 0.9, 'rain'), 'rain', '?weather= wins');
  assert.equal(W8.pickWeather(at(12), () => 0.9, 'snow'), 'snow', '?weather=snow works');
  assert.equal(W8.pickWeather(at(12), () => 0.9, 'hail'), 'golden', 'unknown ?weather= is ignored');
  const rng = seeded(9);
  const seen = {};
  for (let i = 0; i < 3000; i++) {
    const w = W8.pickWeather(at(12), rng);
    seen[w] = (seen[w] ?? 0) + 1;
  }
  for (const w of ['rain', 'snow', 'wind', 'fog']) assert.ok(seen[w] > 330 && seen[w] < 570, `${w}: about 15% (${seen[w]})`);
  assert.ok(seen.golden > 1050 && seen.golden < 1350, `golden: about 40% (${seen.golden})`);
  assert.equal(seen.night, undefined, 'no night in the daytime');
  assert.ok(Math.abs(W8.DAY_WEATHERS.reduce((a, [, p]) => a + p, 0) - 1) < 1e-9);
  for (const w of W8.WEATHERS) { assert.ok(W8.END_TITLE[w], w); assert.ok(W8.HINTS[w], w); }
});

test('every weather draws every phase cleanly (rainbow, snow, wind, fog, moon, lantern, fireflies)', () => {
  for (const weather of ['rain', 'snow', 'wind', 'fog', 'night', 'golden']) {
    const made = [];
    const scene = createScene((w, h) => { const c = { width: w, height: h, ctx: fakeCtx(), getContext() { return this.ctx; } }; made.push(c); return c; }, { weather });
    assert.equal(scene.weather, weather);
    const ctx = fakeCtx();
    const rng = seeded(4);
    const s = R.newRound(rng);
    let now = 0;
    for (let t = 0; t < R.INTRO_SECS + R.ROUND_SECS + 4; t += 1 / 10) {
      now += 100;
      R.step(s, 1 / 10, rng);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s, now);
      scene.update(s, 1 / 10, 900, 600);
      scene.draw(ctx, s, 900, 600, now);
    }
    assert.equal(s.phase, 'end');
    if (weather === 'snow') {
      const n = scene.printCounts;
      assert.ok(n.paw + n.babypaw > 0, 'foxes leave paw prints in the snow');
    } else assert.deepEqual(scene.printCounts, { paw: 0, babypaw: 0, boot: 0 }, 'prints only in snow');
    assert.deepEqual(ctx.__bad, [], weather);
    for (const m of made) assert.deepEqual(m.ctx.__bad, [], `${weather} sprites`);
  }
  // Switching weather between rounds works too.
  const scene = createScene((w, h) => ({ width: w, height: h, getContext: () => fakeCtx() }));
  assert.equal(scene.weather, 'golden');
  scene.setWeather('night');
  assert.equal(scene.weather, 'night');
  scene.setWeather('hail');
  assert.equal(scene.weather, 'golden');
});

test('snow: the farmer leaves boot prints, and a new round starts with fresh snow', () => {
  const scene = createScene((w, h) => ({ width: w, height: h, getContext: () => fakeCtx() }), { weather: 'snow' });
  const ctx = fakeCtx();
  const rng = seeded(5);
  const s = R.newRound(rng);
  const run = (secs) => {
    for (let t = 0; t < secs; t += 1 / 10) {
      R.step(s, 1 / 10, rng);
      R.takeEvents(s);
      scene.update(s, 1 / 10, 900, 600);
    }
  };
  run(R.INTRO_SECS + 0.5);
  assert.equal(scene.printCounts.boot, 0);
  R.tapGround(s, s.farmer.x + 400, s.farmer.z);
  run(2);
  assert.ok(scene.printCounts.boot >= 4, `boot prints (${scene.printCounts.boot})`);
  scene.draw(ctx, s, 900, 600, 5000);
  assert.deepEqual(ctx.__bad, []);
  run(0.2);
  scene.update(R.newRound(rng), 1 / 10, 900, 600);
  assert.deepEqual(scene.printCounts, { paw: 0, babypaw: 0, boot: 0 });
});

test('wind gusts come and go (and blow tails out); foggy foxes puff out breath', () => {
  const make = (weather) => createScene((w, h) => ({ width: w, height: h, getContext: () => fakeCtx() }), { weather });
  const rng = seeded(8);
  const s = R.newRound(rng);
  const wind = make('wind');
  let most = 0, calm = false;
  for (let t = 0; t < 12; t += 0.1) {
    wind.update(s, 0.1, 900, 600);
    most = Math.max(most, wind.gustNow);
    if (wind.gustNow === 0) calm = true;
  }
  assert.ok(most > 0.8 && calm, `gusts (${most.toFixed(2)}) with calm between`);
  assert.equal(make('golden').gustNow, 0, 'no wind on other days');
  // Fog: hidden foxes breathe out little clouds, even when nothing else happens.
  const fog = make('fog');
  const s2 = R.newRound(rng);
  // (Puffs come at random moments, so look for one over a few seconds, not at one instant.)
  let puffs = 0;
  for (let t = 0; t < R.INTRO_SECS + 8; t += 0.1) {
    R.step(s2, 0.1, rng);
    R.takeEvents(s2);
    fog.update(s2, 0.1, 900, 600);
    if (t > R.INTRO_SECS) puffs = Math.max(puffs, fog.particleCount);
  }
  assert.ok(s2.foxes.some((f) => f.state === 'hide'));
  assert.ok(puffs > 0, 'puffs of breath');
  const golden = make('golden');
  const hiding = { ...s2, foxes: s2.foxes.filter((f) => f.state === 'hide') }; // (running foxes kick up dust)
  for (let t = 0; t < 4; t += 0.1) golden.update(hiding, 0.1, 900, 600);
  assert.equal(golden.particleCount, 0, 'no breath on a warm evening');
});

// ---- Night critters ---------------------------------------------------------------------

function nightRound(seed = 3) {
  const rng = seeded(seed);
  const s = R.newRound(rng, { critters: true });
  R.step(s, R.INTRO_SECS + 0.01, rng);
  R.takeEvents(s);
  return { s, rng };
}
const critterOf = (s, kind) => s.critters.find((c) => c.kind === kind && c.state === 'hide');

test('skunks and opossums only come out at night, hiding in their own clumps away from the farmer', () => {
  assert.equal(R.newRound(seeded(1)).critters.length, 0);
  for (let seed = 1; seed < 20; seed++) {
    const s = R.newRound(seeded(seed), { critters: true });
    assert.equal(s.critters.length, R.NIGHT_CRITTERS.length);
    const used = new Set(s.foxes.map((f) => f.clump));
    for (const c of s.critters) {
      assert.equal(c.state, 'hide');
      assert.ok(!used.has(c.clump), 'not in a fox\'s clump');
      used.add(c.clump);
      assert.ok(Math.abs(c.x - s.farmer.x) > 250);
    }
  }
});

test('walking into a skunk\'s clump: pee-yoo! the farmer is stuck holding his nose', () => {
  const { s, rng } = nightRound();
  const c = critterOf(s, 'skunk');
  R.tapClump(s, c.clump);
  const ev = run(s, 8, rng);
  const spray = ev.find((e) => e.type === 'spray');
  assert.ok(spray, 'it sprays');
  assert.ok(!ev.some((e) => e.type === 'catch' && e.id === c.id));
  assert.equal(s.oops.skunk, 1);
  assert.equal(R.summary(s).skunked, 1);
  assert.ok(ev.some((e) => e.type === 'unfreeze' && e.by === 'skunk'));
});

test('while stinky, the farmer ignores taps; afterwards he can move again', () => {
  const { s, rng } = nightRound(5);
  const c = critterOf(s, 'skunk');
  R.tapClump(s, c.clump);
  for (let i = 0; i < 300 && !(s.farmer.frozen > 0); i++) R.step(s, 1 / 30, rng);
  assert.ok(s.farmer.frozen > 0);
  const { x, z } = s.farmer;
  R.tapGround(s, 40, 0.5);
  R.tapClump(s, 0);
  run(s, R.STINK_SECS - 0.3, rng);
  assert.equal(s.farmer.x, x);
  assert.equal(s.farmer.z, z);
  run(s, 0.5, rng);
  assert.equal(s.farmer.frozen, 0);
  R.tapGround(s, x - 300, z);
  run(s, 1, rng);
  assert.notEqual(s.farmer.x, x);
});

test('an opossum faints dramatically, then pops up "ta-da!" and waddles off', () => {
  const { s, rng } = nightRound(7);
  const c = critterOf(s, 'possum');
  c.tell = { kind: 'tail', t: 0.5, dur: 1.8, side: 1 };
  assert.equal(R.tapCritter(s, c.id), true);
  assert.equal(c.state, 'flop');
  assert.equal(s.farmer.frozen, R.FLOP_SECS);
  const ev = run(s, R.FLOP_SECS + 0.2, rng);
  assert.ok(ev.some((e) => e.type === 'tada' && e.id === c.id));
  assert.equal(c.state, 'walk');
  assert.equal(R.summary(s).flopped, 1);
});

test('you can\'t whistle at a critter that is hidden', () => {
  const { s } = nightRound(9);
  const c = critterOf(s, 'skunk');
  c.tell = null;
  assert.equal(R.tapCritter(s, c.id), false);
  assert.equal(s.oops.skunk, 0);
});

test('critters waddle between clumps now and then, so the safe clumps keep changing', () => {
  const { s, rng } = nightRound(11);
  const start = s.critters.map((c) => c.clump);
  s.farmer.tx = s.farmer.x; // stand still
  run(s, 30, rng);
  assert.ok(s.critters.some((c, i) => c.clump !== start[i]));
  for (const c of s.critters) if (c.state === 'hide') assert.ok(!s.foxes.some((f) => f.state === 'hide' && f.clump === c.clump));
});

test('a night round with critters draws cleanly: hover, spray, faint, and the end', () => {
  const made = [];
  const scene = createScene((w, h) => { const c = { width: w, height: h, ctx: fakeCtx(), getContext() { return this.ctx; } }; made.push(c); return c; }, { weather: 'night' });
  const ctx = fakeCtx();
  const { s, rng } = nightRound(4);
  const W = 1024, H = 640;
  let now = 0;
  const frames = (secs) => {
    for (let t = 0; t < secs; t += 1 / 30) {
      now += 1000 / 30;
      R.step(s, 1 / 30, rng);
      for (const e of R.takeEvents(s)) scene.onEvent(e, s, now);
      scene.update(s, 1 / 30, W, H);
      scene.draw(ctx, s, W, H, now);
    }
  };
  const sk = critterOf(s, 'skunk');
  scene.camX = sk.x;
  sk.tell = { kind: 'peek', t: 0.5, dur: 1.8, side: 1 };
  sk.tellIn = 99;
  scene.update(s, 1 / 30, W, H);
  scene.draw(ctx, s, W, H, now);
  let hit = null;
  for (let dx = 0; dx < 140 && !hit; dx += 4) for (let dy = 10; dy < 80; dy += 4) {
    const h = scene.hitTest(s, W, H, W / 2 + dx, H * 0.5 + H * 0.42 * sk.z - dy);
    if (h?.kind === 'critter') { hit = h; break; }
  }
  assert.deepEqual(hit, { kind: 'critter', id: sk.id });
  scene.hover = hit;
  scene.draw(ctx, s, W, H, now);
  R.tapCritter(s, sk.id);
  frames(1);
  const po = critterOf(s, 'possum');
  s.farmer.frozen = 0;
  if (po) { po.tell = { kind: 'tail', t: 0.2, dur: 1.8, side: -1 }; s.whistleCool = 0; R.tapCritter(s, po.id); }
  frames(4);
  frames(R.ROUND_SECS);
  assert.equal(s.phase, 'end');
  assert.deepEqual(ctx.__bad, []);
  for (const m of made) assert.deepEqual(m.ctx.__bad, [], 'sprites');
  assert.ok(scene.particleCount <= 500);
});

test('getting skunked costs foxes: the ones nearby hold their noses and run off the field', () => {
  const { s, rng } = nightRound(3);
  const c = critterOf(s, 'skunk');
  // Put a fox in a clump right next to the skunk.
  const f = s.foxes.find((g) => g.state === 'hide');
  const near = s.clumps.find((k) => Math.abs(k.x - c.x) < 300 && k.i !== c.clump && !s.foxes.some((g) => g.clump === k.i) && !s.critters.some((g) => g.clump === k.i));
  f.clump = near.i; f.x = near.x; f.z = near.z;
  s.farmer.x = c.x; s.farmer.tx = c.x;
  c.tell = { kind: 'tail', t: 0.5, dur: 1.8, side: 1 };
  R.tapCritter(s, c.id);
  const ev = run(s, 8, rng);
  assert.ok(ev.some((e) => e.type === 'ew' && e.id === f.id));
  assert.equal(f.state, 'gone');
  assert.equal(R.foxVisible({ ...f, state: 'flee' }), false, 'too quick to whistle at');
  assert.ok(R.summary(s).caught < R.summary(s).total);
});

test('fooled by an opossum: the nearest fox tiptoes off with a candy', () => {
  const { s, rng } = nightRound(7);
  const c = critterOf(s, 'possum');
  s.farmer.x = c.x; s.farmer.tx = c.x;
  const f = s.foxes.filter((g) => g.state === 'hide').sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
  if (Math.abs(f.x - c.x) > R.STINK_RANGE) { f.x = c.x + 100; }
  c.tell = { kind: 'tail', t: 0.5, dur: 1.8, side: 1 };
  R.tapCritter(s, c.id);
  const ev = run(s, 0.2, rng);
  const sneak = ev.find((e) => e.type === 'sneakoff');
  assert.ok(sneak);
  const g = s.foxes.find((h) => h.id === sneak.id);
  assert.equal(g.state, 'flee');
  assert.equal(g.carrying, true);
});
