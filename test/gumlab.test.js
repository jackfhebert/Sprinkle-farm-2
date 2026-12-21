import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/gumlab/round.js';
import { createScene, drawThing, drawGumBall, drawSpaceThing } from '../js/gumlab/scene.js';
import { isWorldKind, isCosmosKind } from '../js/gumlab/worlds.js';
import { fakeCtx } from './fake-ctx.js';

/** Roll with the robot player; returns the events. */
function play(s, secs = 400) {
  const ev = [];
  for (let i = 0; i < secs * 60 && s.phase === 'run'; i++) {
    G.autoplay(s);
    G.step(s, 1 / 60);
    ev.push(...G.takeEvents(s));
  }
  return ev;
}

test('every level can be finished by the robot player, in a good time for a kid', () => {
  for (const [i, L] of G.LEVELS.entries()) {
    const s = G.newRound(i);
    const ev = play(s);
    assert.equal(s.phase, 'won', L.name);
    if (!L.unroll && !L.chase) assert.ok(s.r >= L.goal);
    const want = L.goal >= G.GALAXY_GOAL ? 'galaxy' : L.goal === G.PLANET_GOAL ? 'planet' : 'goal';
    assert.ok(ev.some((e) => e.type === want), L.name);
    assert.equal(G.inSpace(s), !!L.space, L.name);
    // About two minutes each: long enough to grow a lot, short enough for a kid.
    assert.ok(s.t > 40 && s.t < 300, `${L.name} takes ${s.t.toFixed(1)}s`);
    assert.ok(G.stars(s) >= 1);
    assert.ok(L.say.length < 45);
  }
});

test('the first ten levels follow on: each starts the size the one before ends, up to the planet, then a galaxy', () => {
  assert.equal(G.LEVELS.length, 70);
  assert.equal(G.LEVELS.findIndex((L) => L.goal === G.PLANET_GOAL), 5);
  assert.ok(G.LEVELS.slice(6, 10).every((L) => L.space) && !G.LEVELS.slice(0, 6).some((L) => L.space) && !G.LEVELS.slice(10, 15).some((L) => L.space));
  assert.equal(G.LEVELS[0].start, G.FREE.start);
  for (let i = 1; i < 10; i++) assert.equal(G.LEVELS[i].start, G.LEVELS[i - 1].goal);
  assert.equal(G.LEVELS[9].goal, G.GALAXY_GOAL);
  assert.ok(G.PLANET_GOAL < G.PLANET_R);
});

test('small things stick on and the ball grows; big things stop it', () => {
  const s = G.newRound(0);
  const r0 = s.r;
  // A sweet just ahead, and a wall of cake just past it.
  const near = G.itemsIn(s.world, 2, -200, -200, 200, 200).filter((o) => G.canTake(s.r, o));
  assert.ok(near.length, 'gumdrops near the start');
  const o = near[0];
  s.x = o.x - s.r - o.s * 0.5; s.y = o.y;
  G.setAim(s, 1, 0);
  G.step(s, 1 / 60);
  assert.ok(s.world.picked.has(o.id));
  assert.ok(s.r > r0);
  assert.ok(G.takeEvents(s).some((e) => e.type === 'pick' && e.kind === 'gumdrop'));
  assert.equal(s.stuck.length, s.got);

  // Something far too big: the ball can't get into it.
  const t = G.newRound(0);
  const big = [];
  for (let i = 9; i < 14 && !big.length; i++) G.itemsIn(t.world, i, -20000, -20000, 20000, 20000, big);
  const b = big[0];
  t.x = b.x - t.r - b.s * G.SOLID - t.r * 3; t.y = b.y;
  G.setAim(t, 1, 0);
  for (let i = 0; i < 400; i++) { t.y = b.y; G.step(t, 1 / 60); }
  assert.ok(Math.hypot(t.x - b.x, t.y - b.y) >= t.r + b.s * G.SOLID - 1, 'stopped at the edge');
  assert.ok(!t.world.picked.has(b.id));
  assert.ok(G.takeEvents(t).some((e) => e.type === 'bump'));
});

test('the world is the same every time, goes on for ever, and keeps the start clear', () => {
  const a = G.newWorld(5, 50, 10), b = G.newWorld(5, 50, 10);
  const box = [1e6, -2e6, 1e6 + 3000, -2e6 + 3000];
  for (const i of [0, 3, 6]) {
    const ia = G.itemsIn(a, i, ...box), ib = G.itemsIn(b, i, ...box);
    assert.ok(ia.length > 0, `tier ${i} far away`);
    assert.deepEqual(ia.map((o) => o.id), ib.map((o) => o.id));
  }
  // Nothing too big to roll up sits on the starting spot.
  const s = G.newRound(0);
  for (let i = G.topTier(s.r) + 1; i < G.TIERS; i++) {
    for (const o of G.itemsIn(s.world, i, -500, -500, 500, 500)) {
      assert.ok(Math.hypot(o.x, o.y) > s.r * 5, `${o.kind} on the start`);
    }
  }
  // Smaller things are never put under bigger ones.
  const w = G.newWorld(3);
  const small = G.itemsIn(w, 4, 0, 0, 4000, 4000), cakes = G.itemsIn(w, 8, -1000, -1000, 5000, 5000);
  for (const o of small) for (const c of cakes) assert.ok(Math.hypot(o.x - c.x, o.y - c.y) >= c.s + o.s * 0.5 - 1e-6);
});

test('growing a size says what you can roll up next', () => {
  const s = G.newRound('free');
  const ev = play(s, 90);
  const grows = ev.filter((e) => e.type === 'grow');
  assert.ok(grows.length >= 2);
  assert.ok(grows.every((e) => typeof e.name === 'string' && e.name.length < 20));
  assert.equal(G.topTier(10), 2); // a 2 cm gumball takes gumdrops but not wrapped sweets
});

test('sizes read nicely', () => {
  assert.equal(G.sizeText(10), '2.0 cm');
  assert.equal(G.sizeText(250), '50 cm');
  assert.equal(G.sizeText(1500), '3.0 m');
  assert.equal(G.sizeText(G.PLANET_GOAL), '300 m');
  assert.equal(G.sizeText(G.GALAXY_GOAL), '300 km');
  assert.equal(G.sizeText(0.03), '60 µm');
  assert.equal(G.sizeText(0.3), '0.60 mm');
  assert.equal(G.sizeText(3), '6.0 mm');
});

test('rolling turns the ball, and what is stuck on turns with it', () => {
  const s = G.newRound(0);
  s.world.picked = { has: () => true, add() {} }; // an empty world: nothing to pick up or bump
  const st = { kind: 'gumdrop', s: 5, v: 0, at: [0, 0, 1] }; // stuck on top
  s.stuck.push(st);
  // Roll east for a quarter turn: the top swings round to the east side.
  G.setAim(s, 1, 0);
  while (s.x < (Math.PI / 2) * s.r) G.step(s, 1 / 240);
  const [x, y, z] = G.stuckAt(s, st);
  assert.ok(x > 0.95 && Math.abs(y) < 0.01 && Math.abs(z) < 0.2, `at ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`);
});

test('boxed in by big things, the gum squishes and squeezes out', () => {
  const s = G.newRound(0);
  s.world.picked = { has: () => false, add() {} };
  // A ring of candy canes too big to roll up, with gaps narrower than the ball.
  const ring = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ring.push({ id: `r${i}`, tier: 9, kind: 'cane', x: Math.cos(a) * 50, y: Math.sin(a) * 50, s: 18, v: 0 });
  }
  const gap = Math.hypot(ring[0].x - ring[1].x, ring[0].y - ring[1].y) / 2;
  assert.ok(gap < s.r + 18 * G.SOLID, 'too narrow to roll through');
  // The ring is the whole world (every cell of its tier holds it; nothing else anywhere).
  s.world.cells = { get: (k) => (k.startsWith('9,') ? ring : []), set() {}, size: 0, clear() {} };
  // Push towards a gap, like a kid would.
  G.setAim(s, Math.cos(Math.PI / 8), Math.sin(Math.PI / 8));
  for (let i = 0; i < 60 * 12 && Math.hypot(s.x, s.y) < 70; i++) G.step(s, 1 / 60);
  assert.ok(Math.hypot(s.x, s.y) >= 70, `got out to ${Math.hypot(s.x, s.y).toFixed(0)} mm`);
  assert.ok(s.squish > 0);
});

test('Free Roll floats off into space once the planet is rolled up, and keeps going', () => {
  const s = G.newRound('free');
  s.r = G.PLANET_GOAL * 0.995;
  s.top = G.topTier(s.r);
  const ev = play(s, 30);
  const off = ev.find((e) => e.type === 'planet');
  assert.ok(off && off.on, 'off to space');
  assert.ok(G.inSpace(s));
  assert.equal(s.phase, 'run');
  assert.ok(ev.some((e) => e.type === 'pick' && G.SPACE_KINDS.some((k) => k.kind === e.kind)), 'space things rolled up');
  // Space has the things asked for: planets, asteroids, comets, space candy and aliens.
  const kinds = G.SPACE_KINDS.map((k) => k.kind);
  for (const k of ['planet', 'asteroid', 'comet', 'starcandy', 'alien']) assert.ok(kinds.includes(k), k);
});

test('drawing every thing, the ball and the scene stays clean at every size', () => {
  const ctx = fakeCtx();
  for (const K of [...G.KINDS, ...G.SPACE_KINDS]) for (const u of [2, 8, 40, 300]) drawThing(ctx, K.kind, 100, 100, u, 0.3, 0.4);
  for (const K of G.SPACE_KINDS) for (const v of [0, 0.5, 0.99]) drawSpaceThing(ctx, K.kind, 100, 100, 60, v, 3);
  const s = G.newRound(0);
  play(s, 10);
  drawGumBall(ctx, 200, 200, 60, 1, s, 0.5);
  for (const [i, r] of [[0, 10], [2, 900], [4, 30000], [5, 140000], [6, 200e3], [8, 5e6], [9, 90e6]]) {
    const round = G.newRound(i);
    round.r = r;
    const scene = createScene();
    scene.draw(ctx, round, 900, 600, 1000);
    scene.draw(ctx, round, 390, 800, 1050);
  }
  // The finale: rolling up the planet.
  const f = G.newRound(5);
  const scene = createScene();
  scene.onEvent({ type: 'planet' }, f);
  for (let i = 0; i < 10; i++) { scene.update(0.4); scene.draw(ctx, f, 800, 600, 2000 + i * 400); }
  assert.deepEqual(ctx.__bad, []);
});

test('five strange levels to finish: melt, shy, flip, unroll and chase', () => {
  const odd = G.LEVELS.slice(10, 15);
  assert.ok(odd[0].melt && odd[1].shy && odd[2].flip && odd[3].unroll && odd[4].chase);
  assert.ok(G.LEVELS.slice(0, 10).every((L) => !L.melt && !L.shy && !L.flip && !L.unroll && !L.chase));
});

test('Hot Day: standing still, the gum melts, but never below where it started', () => {
  const s = G.newRound(10);
  s.r = 120;
  for (let i = 0; i < 60 * 3; i++) G.step(s, 1 / 60);
  assert.ok(s.r < 120);
  for (let i = 0; i < 60 * 120; i++) G.step(s, 1 / 60);
  assert.equal(s.r, s.level.start);
});

test('Shy Sweets: candy near the ball runs off, but never far from its spot', () => {
  const s = G.newRound(11);
  const box = s.r * 2;
  const near = [];
  for (let i = G.tinyTier(s.r); i <= s.top; i++) near.push(...G.itemsIn(s.world, i, -box, -box, box, box).filter((o) => G.canTake(s.r, o)));
  for (let i = 0; i < 30; i++) G.step(s, 1 / 60);
  const ran = near.filter((o) => o.runT != null);
  assert.ok(ran.length > 0);
  for (const o of ran) assert.ok(Math.hypot(o.x - o.hx, o.y - o.hy) <= G.SHY_TETHER * s.r + 1e-6);
  assert.ok(ran.some((o) => Math.hypot(o.x - o.hx, o.y - o.hy) > 0));
});

test('Upside-Down Sticky: only things about the ball\'s size stick; little ones roll under', () => {
  const s = G.newRound(12);
  assert.ok(G.takeable(s, { s: s.r }));
  assert.ok(G.takeable(s, { s: s.r * 1.2 }));
  assert.ok(!G.takeable(s, { s: s.r * 0.1 }));
  assert.ok(!G.takeable(s, { s: s.r * 2 }));
  const n = G.newRound(1);
  assert.ok(G.takeable(n, { s: n.r * 0.1 }) && !G.takeable(n, { s: n.r }));
});

test('Give It Back: an empty world; each spot rolled over puts a thing back and shrinks the ball', () => {
  const s = G.newRound(13);
  assert.equal(s.spots.length, s.level.unroll);
  assert.equal(s.stuck.length, s.level.unroll);
  assert.equal(G.itemsIn(s.world, 5, -1e5, -1e5, 1e5, 1e5).length, 0);
  const r0 = s.r, p = s.spots[0];
  s.x = p.x; s.y = p.y;
  G.step(s, 1 / 60);
  const ev = G.takeEvents(s);
  assert.ok(ev.some((e) => e.type === 'putBack' && e.left === s.level.unroll - 1));
  assert.ok(s.r < r0 && p.done && s.stuck.length === s.level.unroll - 1);
  assert.ok(G.progress(s) > 0);
});

test('Runaway Gumdrop: it goes round its loop; it is in the way until you are big enough to catch it', () => {
  const s = G.newRound(14);
  const a = { x: s.runner.x, y: s.runner.y };
  G.step(s, 1);
  assert.ok(Math.hypot(s.runner.x - a.x, s.runner.y - a.y) > 0);
  // too small: it pushes the ball off
  s.x = s.runner.x; s.y = s.runner.y;
  G.step(s, 1 / 60);
  assert.equal(s.phase, 'run');
  assert.ok(Math.hypot(s.x - s.runner.x, s.y - s.runner.y) > s.r);
  // big enough: caught, and the level's won
  s.r = s.runner.s / G.ABSORB + 1;
  s.x = s.runner.x; s.y = s.runner.y;
  G.step(s, 1 / 60);
  assert.equal(s.phase, 'won');
  assert.ok(G.takeEvents(s).some((e) => e.type === 'goal' && e.caught));
});

test('drawing the strange levels (drips, hopping candy, spots, the gumdrop, arrows) stays clean', () => {
  const ctx = fakeCtx();
  for (let i = 10; i < 15; i++) {
    const s = G.newRound(i);
    const scene = createScene();
    for (let n = 0; n < 60 * 8 && s.phase === 'run'; n++) {
      G.autoplay(s);
      G.step(s, 1 / 60);
      for (const e of G.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (n % 30 === 0) scene.draw(ctx, s, n % 60 ? 390 : 1100, 700, 1000 + n * 16);
    }
  }
  assert.deepEqual(ctx.__bad, []);
});

// ---- Levels 16-70 ----------------------------------------------------------------------------------

const byName = (name) => G.LEVELS.findIndex((L) => L.name === name);

test('new worlds: the sea, the house, the tiny world and the farm each grow up in steps, and the cosmos is past the galaxy', () => {
  for (const realm of ['sea', 'house', 'tiny', 'farm', 'cosmos']) {
    const ls = G.LEVELS.filter((L) => L.realm === realm);
    assert.ok(ls.length >= 3, realm);
    const kinds = G.REALMS[realm].kinds;
    assert.ok(kinds.every((K) => K.name.length < 20));
  }
  const sea = G.LEVELS.slice(15, 20);
  for (let i = 1; i < 5; i++) assert.equal(sea[i].start, sea[i - 1].goal);
  const tiny = G.LEVELS.filter((L) => L.realm === 'tiny');
  assert.equal(tiny.length, 5);
  assert.ok(tiny.every((L) => L.goal < 4), 'the tiny world stays smaller than a crumb');
  assert.ok(G.LEVELS.filter((L) => L.realm === 'cosmos').every((L) => L.space && L.start >= G.GALAXY_GOAL));
});

test('every new thing has its own picture', () => {
  for (const realm of ['sea', 'house', 'tiny', 'farm']) for (const K of G.REALMS[realm].kinds) assert.ok(isWorldKind(K.kind), K.kind);
  for (const K of G.COSMOS_KINDS) assert.ok(isCosmosKind(K.kind) || K.kind === 'galaxy', K.kind);
});

test('Magnet Gum: candy near the ball slides in towards it', () => {
  const s = G.newRound(byName('Magnet Gum'));
  const box = s.r * 2.5;
  const near = [];
  for (let i = G.tinyTier(s.r); i <= s.top; i++) near.push(...G.itemsIn(s.world, i, -box, -box, box, box).filter((o) => G.canTake(s.r, o)));
  const d0 = near.map((o) => Math.hypot(o.x - s.x, o.y - s.y));
  for (let i = 0; i < 10; i++) G.step(s, 1 / 60);
  assert.ok(near.some((o, k) => !s.world.picked.has(o.id) && Math.hypot(o.x - s.x, o.y - s.y) < d0[k]));
});

test('Slippy Floor and wind: the ball keeps sliding, and the wind pushes it', () => {
  const a = G.newRound(byName('Slippy Floor')), b = G.newRound(byName('Slippy Floor'));
  a.level = { ...a.level, slip: false };
  for (const s of [a, b]) { G.setAim(s, 1, 0); for (let i = 0; i < 10; i++) G.step(s, 1 / 60); }
  assert.ok(Math.abs(b.vx) < Math.abs(a.vx), 'slow to get going');
  const w = G.newRound(byName('Windy Day'));
  const pushed = G.windAt(w);
  assert.ok(Math.hypot(pushed.x, pushed.y) > 0.3);
  for (let i = 0; i < 60; i++) G.step(w, 1 / 60);
  assert.ok(Math.hypot(w.x, w.y) > 0, 'blown along with no steering');
  const st = G.newRound(byName('Stormy Day'));
  const w0 = G.windAt(st);
  st.t = 5;
  const w1 = G.windAt(st);
  assert.ok(Math.abs(Math.atan2(w1.y, w1.x) - Math.atan2(w0.y, w0.x)) > 0.5, 'the storm wind turns');
});

test('Nap Time, One Colour, Rainbow and Bouncy Gum: only some things stick, the others roll under', () => {
  const nap = G.newRound(byName('Nap Time'));
  const o = { s: 1, v: 0.1, kind: 'sprinkle' };
  const awake = [];
  for (let t = 0; t < G.NAP; t += 0.25) { nap.t = t; awake.push(G.takeable(nap, o)); }
  assert.ok(awake.includes(true) && awake.includes(false));
  const one = G.newRound(byName('One Colour'));
  const groups = new Set();
  for (let t = 0; t < G.COLOUR_SECS * G.COLOURS; t += 1) { one.t = t; G.step(one, 0); groups.add(one.colour); }
  assert.equal(groups.size, G.COLOURS);
  const things = Array.from({ length: 40 }, (_, i) => ({ s: 1, v: i / 40, kind: 'sprinkle' }));
  assert.ok(things.some((t) => G.takeable(one, t)) && things.some((t) => !G.takeable(one, t)));
  const rb = G.newRound(byName('Rainbow Roll'));
  const next = things.find((t) => G.groupOf(t, G.RAINBOW) === 0);
  assert.ok(G.takeable(rb, next));
  rb.need = 1;
  assert.ok(!G.takeable(rb, next));
  const hop = G.newRound(byName('Bouncy Gum'));
  hop.hop = 1;
  assert.ok(!G.takeable(hop, { s: 1, v: 0, kind: 'sprinkle' }));
  hop.hop = 0;
  assert.ok(G.takeable(hop, { s: 1, v: 0, kind: 'sprinkle' }));
});

test('Gumdrops Only counts gumdrops; Treasure Hunt digs up every chest', () => {
  const g = G.newRound(byName('Gumdrops Only'));
  assert.ok(!G.takeable(g, { s: 1, v: 0, kind: 'sprinkle' }) && G.takeable(g, { s: 1, v: 0, kind: 'gumdrop' }));
  play(g);
  assert.equal(g.phase, 'won');
  assert.equal(g.count, g.level.count);
  const t = G.newRound(byName('Treasure Hunt'));
  const ev = play(t);
  assert.equal(ev.filter((e) => e.type === 'treasure').length, t.level.treasure);
  assert.ok(t.chests.every((c) => c.done));
});

test('Snowball grows faster than a gumball', () => {
  const a = G.newRound(0), b = G.newRound(byName('Snowball'));
  assert.equal(a.level.start, b.level.start);
  play(a, 20); play(b, 20);
  assert.ok(b.r / b.level.start > a.r / a.level.start);
});

test('Shrink Ray: the bridge to the tiny world, dropping candy and shrinking right down', () => {
  const s = G.newRound(byName('Shrink Ray'));
  assert.equal(s.world.realm, 'tiny');
  assert.ok(s.level.unroll && s.level.goal < s.level.start / 50);
  const ev = play(s);
  assert.ok(ev.filter((e) => e.type === 'putBack').length === s.level.unroll);
  assert.equal(s.r, s.level.goal);
  assert.equal(G.LEVELS[byName('Cell City')].start, s.level.goal);
});

test('Cell City: bumping a cell too big to roll up splits it in two smaller ones', () => {
  const s = G.newRound(byName('Cell City'));
  const i = s.top + 1;
  const big = { id: 'big', tier: i, kind: G.TINY_KINDS[i].kind, x: s.r * 2, y: 0, s: G.tierSize(i, 'tiny'), v: 0.5 };
  const C = G.tierSize(i, 'tiny') * 7;
  G.itemsIn(s.world, i, -C, -C, C, C);
  for (const [k, list] of s.world.cells) if (k.startsWith(`${i},0,0`)) list.push(big);
  if (![...s.world.cells.keys()].some((k) => k === `${i},0,0`)) G.cellItems(s.world, i, 0, 0).push(big);
  G.setAim(s, 1, 0);
  const ev = [];
  for (let n = 0; n < 120 && !ev.some((e) => e.type === 'split'); n++) { G.step(s, 1 / 60); ev.push(...G.takeEvents(s)); }
  assert.ok(ev.some((e) => e.type === 'split'));
  assert.ok(s.world.picked.has('big'));
  const kids = G.itemsIn(s.world, i - 1, -C, -C, C, C).filter((o) => String(o.id).startsWith('split'));
  assert.ok(kids.length >= 1 && kids.every((o) => o.s < big.s));
});

test('Wiggle Pond: things wiggle about their spots', () => {
  const s = G.newRound(byName('Wiggle Pond'));
  const box = s.r * 4;
  const things = G.itemsIn(s.world, s.top, -box, -box, box, box);
  const at = things.map((o) => [o.x, o.y]);
  for (let i = 0; i < 30; i++) G.step(s, 1 / 60);
  assert.ok(things.some((o, k) => o.x !== at[k][0] || o.y !== at[k][1]));
  assert.ok(things.every((o) => Math.hypot(o.x - o.hx, o.y - o.hy) <= o.s * G.WIGGLE * 1.3));
});

test('the runaway tractor and water bear are chased like the gumdrop', () => {
  for (const name of ['Runaway Tractor', 'Water Bears']) {
    const s = G.newRound(byName(name));
    assert.ok(s.runner && s.runner.kind !== 'gumdrop');
    const ev = play(s);
    assert.ok(ev.some((e) => e.type === 'goal' && e.caught), name);
  }
});

test('drawing levels 16-70 (worlds, weather, colours, naps, chests, cells) stays clean', () => {
  const ctx = fakeCtx();
  for (const realm of ['sea', 'house', 'tiny', 'farm']) for (const K of G.REALMS[realm].kinds) for (const u of [2, 8, 40, 300]) drawThing(ctx, K.kind, 100, 100, u, 0.3, 0.4, 2);
  for (const K of G.COSMOS_KINDS) for (const v of [0, 0.5, 0.99]) drawSpaceThing(ctx, K.kind, 100, 100, 60, v, 3);
  for (let i = 15; i < G.LEVELS.length; i++) {
    const s = G.newRound(i);
    const scene = createScene();
    for (let n = 0; n < 60 * 4 && s.phase === 'run'; n++) {
      G.autoplay(s);
      G.step(s, 1 / 60);
      for (const e of G.takeEvents(s)) scene.onEvent(e, s);
      scene.update(1 / 60);
      if (n % 60 === 0) scene.draw(ctx, s, n % 120 ? 390 : 1100, 700, 1000 + n * 16);
    }
  }
  assert.deepEqual(ctx.__bad, []);
});
