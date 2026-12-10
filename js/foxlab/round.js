// Fox Round-Up prototype: the rules of one golden-hour round (no DOM).
//
// The farmer walks through a candy field looking for cheeky foxes hiding in
// clumps of crops. Foxes give themselves away (rustles, peeks, tails, snores,
// crunching). Walk into a fox's hiding spot to find it; tap a fox you can see
// to whistle, which freezes it in surprise so you can walk over and catch it.
// Caught foxes float off in candy bubbles. Nobody gets hurt.
//
// World units: x along the field (0..FIELD_W, about one art unit each at the
// middle depth), z across it (0 = far edge, 1 = near edge). For speed in a
// 60 fps loop the state is mutated in place by step()/tap*(); rendering reads
// it. Randomness comes from an injected rng so tests are repeatable.

export const FIELD_W = 2600;
export const ROUND_SECS = 75;
export const INTRO_SECS = 1.8;
export const FARMER_SPEED = 300;  // x units per second
export const DEPTH_SPEED = 1.1;   // z per second
export const CATCH_DX = 60;
export const CATCH_DZ = 0.13;
export const STUN_SECS = 2.8;
export const MAX_FOXES = 9;
export const SPAWN_EVERY = 11;
const DASH_SPEED = 390;
const ROWS = [0.14, 0.44, 0.74];

export const TALL = ['LOLLIPOP_SUNFLOWER', 'JELLY_BEAN_STALK', 'SPRINKLE_TREE', 'COTTON_CANDY_CLOUD', 'TAFFY_TULIP', 'PRETZEL_PALM', 'TOFFEE_THISTLE', 'PRALINE_POPLAR'];
export const BUSH = ['DONUT_BUSH', 'SORBET_SHRUB', 'BRITTLE_BUSH', 'FUDGE_FERN', 'MARSHMALLOW_MOUND', 'MACARON_MUSHROOM'];

/**
 * What each kind of fox does.
 * - greedy: hides and munches (crunch sounds, crumbs); never runs. Easy.
 * - sneaky: flicks its tail and rustles; runs when you get close (whistle it!).
 * - showoff: pops out to dance in the open, then dashes off when you near.
 * - baby: fast asleep in a clump, snoring little Zs. Just tiptoe over.
 */
export const FOX_TYPES = {
  greedy: { munch: 0.03, flee: 0, tells: ['peek', 'rustle'] },
  sneaky: { munch: 0.012, flee: 0.75, tells: ['tail', 'rustle', 'peek'] },
  showoff: { munch: 0, flee: 1, tells: ['peek'] },
  baby: { munch: 0, flee: 0, tells: [] },
};
const START_FOXES = ['greedy', 'greedy', 'sneaky', 'showoff', 'baby'];
const LATER_FOXES = ['greedy', 'sneaky', 'showoff', 'sneaky', 'baby'];

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const between = (a, b, rng) => a + (b - a) * rng();

function makeClumps(rng) {
  const clumps = [];
  ROWS.forEach((z, r) => {
    for (let x = 150 + r * 90; x < FIELD_W - 120; x += between(230, 300, rng)) {
      clumps.push({
        i: clumps.length,
        x: x + between(-30, 30, rng),
        z: z + between(-0.04, 0.04, rng),
        tall: pick(TALL, rng),
        bush: pick(BUSH, rng),
        full: 1,      // 1 = untouched; greedy foxes nibble it down
        shake: 0,     // rustle animation, decays to 0
        seed: Math.floor(rng() * 1e6),
      });
    }
  });
  return clumps;
}

/** A new round, starting with the camera dive (phase 'intro'). */
export function newRound(rng = Math.random, { foxes = MAX_FOXES } = {}) {
  const maxFoxes = Math.max(3, Math.min(MAX_FOXES, Math.floor(foxes) || MAX_FOXES));
  const s = {
    maxFoxes,           // foxes in the whole round (a first Round-Up has fewer)
    phase: 'intro',
    t: 0,               // seconds of play (the sun sets as it runs)
    introT: 0,
    clumps: makeClumps(rng),
    foxes: [],
    nextId: 1,
    spawnIn: SPAWN_EVERY,
    whistleCool: 0,
    farmer: { x: FIELD_W / 2, z: 0.92, tx: FIELD_W / 2, tz: 0.92, dir: 1, walking: false, goal: null },
    events: [],
  };
  // Start foxes in spots away from the farmer.
  // Fewer foxes: fewer at the start too (leave out a sneaky one first).
  const startWith = maxFoxes < MAX_FOXES ? START_FOXES.filter((t) => t !== 'sneaky') : START_FOXES;
  for (const type of startWith) {
    const c = freeClump(s, rng, (cl) => Math.abs(cl.x - s.farmer.x) > 350);
    if (c) addFox(s, type, { clump: c.i, x: c.x, z: c.z, state: 'hide' }, rng);
  }
  return s;
}

function addFox(s, type, at, rng) {
  const fox = {
    id: s.nextId++, type, dir: rng() < 0.5 ? 1 : -1,
    state: at.state, clump: at.clump ?? null, x: at.x, z: at.z,
    tx: at.x, tz: at.z, target: null,
    timer: 0, tell: null, tellIn: between(1, 3, rng), sayIn: between(0.4, 1.2, rng),
    alert: false, stunLeft: 0, caughtT: 0, showLeft: 0, carrying: false,
  };
  s.foxes.push(fox);
  return fox;
}

const occupied = (s, i) => s.foxes.some((f) => f.clump === i && (f.state === 'hide' || f.target === i));

function freeClump(s, rng, ok = () => true) {
  const list = s.clumps.filter((c) => !occupied(s, c.i) && ok(c));
  return list.length ? pick(list, rng) : null;
}

/** Is any part of this fox showing, so a tap on it counts (whistle)? */
export function foxVisible(f) {
  if (f.state === 'dash' || f.state === 'show' || f.state === 'stunned') return true;
  return f.state === 'hide' && f.tell != null && (f.tell.kind === 'peek' || f.tell.kind === 'tail');
}

/** Where a hiding fox actually is: tucked just behind its clump. */
const HIDE_DZ = -0.012;

// ---- Player actions --------------------------------------------------------------

/** Walk to a spot on the field. */
export function tapGround(s, x, z) {
  if (s.phase !== 'play') return;
  setTarget(s, x, z, null);
}

/** Walk into a clump to look inside it. */
export function tapClump(s, i) {
  if (s.phase !== 'play') return;
  const c = s.clumps[i];
  setTarget(s, c.x, Math.min(1, c.z + 0.035), { clump: i });
}

/** Whistle at a fox you can see: it freezes in surprise, and you walk over. */
export function tapFox(s, id) {
  if (s.phase !== 'play') return false;
  const f = s.foxes.find((g) => g.id === id);
  if (!f || !foxVisible(f) || s.whistleCool > 0) return false;
  s.whistleCool = 0.5;
  if (f.state === 'hide') {
    // Startled out of hiding: hops out in front of its clump.
    const c = s.clumps[f.clump];
    f.z = Math.min(1, c.z + 0.06);
    f.x = c.x + (f.tell?.side ?? 1) * 30;
    f.clump = null;
  }
  f.state = 'stunned';
  f.stunLeft = STUN_SECS;
  f.target = null;
  f.tell = null;
  s.events.push({ type: 'whistle', id: f.id, x: f.x, z: f.z, fx: s.farmer.x, fz: s.farmer.z });
  setTarget(s, f.x, f.z, { fox: f.id });
  return true;
}

function setTarget(s, x, z, goal) {
  const fm = s.farmer;
  fm.tx = Math.max(40, Math.min(FIELD_W - 40, x));
  fm.tz = Math.max(0, Math.min(1, z));
  fm.goal = goal;
}

// ---- Simulation ------------------------------------------------------------------

/** Advance the round by dt seconds. */
export function step(s, dt, rng = Math.random) {
  if (s.phase === 'intro') {
    s.introT += dt;
    if (s.introT >= INTRO_SECS) {
      s.phase = 'play';
      s.events.push({ type: 'start' });
    }
    return s;
  }
  if (s.phase === 'play') {
    s.t += dt;
    s.whistleCool = Math.max(0, s.whistleCool - dt);
    moveFarmer(s, dt);
    for (const f of s.foxes) stepFox(s, f, dt, rng);
    catchCheck(s);
    s.spawnIn -= dt;
    if (s.spawnIn <= 0 && s.foxes.length < s.maxFoxes) {
      s.spawnIn = SPAWN_EVERY;
      spawnRunner(s, rng);
    }
    if (s.t >= ROUND_SECS) endRound(s, rng);
  } else if (s.phase === 'end') {
    s.t += dt;
    for (const f of s.foxes) stepFox(s, f, dt, rng);
  }
  for (const c of s.clumps) c.shake = Math.max(0, c.shake - dt * 1.6);
  return s;
}

function moveFarmer(s, dt) {
  const fm = s.farmer;
  const dx = fm.tx - fm.x, dz = fm.tz - fm.z;
  const need = Math.max(Math.abs(dx) / FARMER_SPEED, Math.abs(dz) / DEPTH_SPEED);
  if (need < 1e-6) {
    if (fm.walking) arrive(s);
    fm.walking = false;
    return;
  }
  const k = Math.min(1, dt / need);
  fm.x += dx * k;
  fm.z += dz * k;
  if (Math.abs(dx) > 1) fm.dir = dx > 0 ? 1 : -1;
  fm.walking = true;
  // Walking through a clump makes it rustle around him.
  for (const c of s.clumps) {
    if (Math.abs(c.x - fm.x) < 40 && Math.abs(c.z - fm.z) < 0.08) c.shake = Math.max(c.shake, 0.6);
  }
  if (k === 1) { arrive(s); fm.walking = false; }
}

function arrive(s) {
  const fm = s.farmer;
  const goal = fm.goal;
  fm.goal = null;
  if (goal?.clump == null) return;
  // Looked in a clump with no fox: leaves flutter (and maybe a butterfly).
  const c = s.clumps[goal.clump];
  if (!s.foxes.some((f) => f.clump === c.i && f.state === 'hide')) {
    c.shake = 1;
    s.events.push({ type: 'empty', clump: c.i, x: c.x, z: c.z });
  }
}

function catchCheck(s) {
  const fm = s.farmer;
  for (const f of s.foxes) {
    // Running foxes are too quick to grab: whistle to freeze them first.
    if (!(f.state === 'hide' || f.state === 'stunned' || f.state === 'show')) continue;
    const z = f.state === 'hide' ? f.z - HIDE_DZ : f.z;
    if (Math.abs(f.x - fm.x) < CATCH_DX && Math.abs(z - fm.z) < CATCH_DZ) catchFox(s, f);
  }
}

function catchFox(s, f) {
  if (f.clump != null) s.clumps[f.clump].shake = 1;
  f.state = 'caught';
  f.caughtT = 0;
  f.clump = null;
  f.target = null;
  f.tell = null;
  s.events.push({ type: 'catch', id: f.id, fox: f.type, x: f.x, z: f.z });
}

function stepFox(s, f, dt, rng) {
  const T = FOX_TYPES[f.type];
  f.timer += dt;
  switch (f.state) {
    case 'hide': {
      const c = s.clumps[f.clump];
      f.x = c.x;
      f.z = c.z + HIDE_DZ;
      if (T.munch) c.full = Math.max(0.3, c.full - T.munch * dt);
      // Little noises that give it away.
      f.sayIn -= dt;
      if (f.sayIn <= 0) {
        if (f.type === 'baby') { s.events.push({ type: 'zzz', x: c.x, z: c.z }); f.sayIn = between(1.1, 1.6, rng); }
        else if (T.munch) { s.events.push({ type: 'munch', clump: c.i, x: c.x, z: c.z, crop: c.bush }); f.sayIn = between(0.6, 1.3, rng); }
        else f.sayIn = 99;
      }
      // A tell now and then: a peek, a tail, a rustle.
      if (f.tell) {
        f.tell.t += dt;
        if (f.tell.t >= f.tell.dur) f.tell = null;
      } else if (T.tells.length && (f.tellIn -= dt) <= 0) {
        const kind = pick(T.tells, rng);
        f.tell = { kind, t: 0, dur: kind === 'rustle' ? 0.7 : 1.6, side: rng() < 0.5 ? -1 : 1 };
        f.tellIn = between(2, 4.5, rng);
        if (kind === 'rustle') c.shake = 1;
        s.events.push({ type: kind, id: f.id, x: c.x, z: c.z });
      }
      // Show-offs can't stay hidden for long.
      if (f.type === 'showoff' && f.timer > 4 + (f.id % 3)) startShow(s, f, rng);
      else fleeCheck(s, f, rng);
      break;
    }
    case 'show':
      f.showLeft -= dt;
      if (f.showLeft <= 0) dashTo(s, f, freeClump(s, rng) ?? s.clumps[0], rng);
      else fleeCheck(s, f, rng);
      break;
    case 'dash': {
      const dx = f.tx - f.x, dz = f.tz - f.z;
      const d = Math.hypot(dx, dz * 900);
      const stepLen = DASH_SPEED * dt;
      if (Math.abs(dx) > 1) f.dir = dx > 0 ? 1 : -1;
      if (d <= stepLen) {
        f.x = f.tx;
        f.z = f.tz;
        if (f.target == null) { f.state = 'gone'; break; }
        f.state = 'hide';
        f.clump = f.target;
        f.target = null;
        f.timer = 0;
        f.alert = false;
        f.tellIn = between(1.5, 3, rng);
      } else {
        f.x += (dx / d) * stepLen;
        f.z += ((dz * 900) / d) * stepLen / 900;
      }
      break;
    }
    case 'stunned':
      f.stunLeft -= dt;
      if (f.stunLeft <= 0) {
        s.events.push({ type: 'escape', id: f.id, x: f.x, z: f.z });
        dashTo(s, f, farClump(s, rng), rng);
      }
      break;
    case 'caught':
      f.caughtT += dt;
      if (f.caughtT > 3) f.state = 'home';
      break;
    default:
      break;
  }
}

/** Sneaky and show-off foxes bolt when the farmer gets close. */
function fleeCheck(s, f, rng) {
  const T = FOX_TYPES[f.type];
  if (!T.flee) return;
  const fm = s.farmer;
  const near = Math.abs(f.x - fm.x) < 150 && Math.abs(f.z - fm.z) < 0.3;
  if (!near) { f.alert = false; return; }
  if (f.alert) return; // already decided to stay put this approach
  f.alert = true;
  if (rng() < T.flee) {
    if (f.clump != null) s.clumps[f.clump].shake = 1;
    s.events.push({ type: 'bolt', id: f.id, x: f.x, z: f.z });
    dashTo(s, f, farClump(s, rng), rng);
  }
}

function startShow(s, f, rng) {
  const c = s.clumps[f.clump];
  c.shake = 1;
  f.state = 'show';
  f.clump = null;
  f.showLeft = between(3, 4.5, rng);
  f.x = c.x + (rng() < 0.5 ? -1 : 1) * between(60, 90, rng);
  f.z = Math.min(1, c.z + between(0.08, 0.14, rng));
  s.events.push({ type: 'show', id: f.id, x: f.x, z: f.z });
}

/** A free clump well away from the farmer (or any free one). */
function farClump(s, rng) {
  const fm = s.farmer;
  return freeClump(s, rng, (c) => Math.abs(c.x - fm.x) > 420) ?? freeClump(s, rng) ?? s.clumps[0];
}

function dashTo(s, f, c, rng) {
  f.state = 'dash';
  f.clump = null;
  f.target = c.i;
  f.tx = c.x;
  f.tz = c.z + HIDE_DZ;
  f.tell = null;
  f.timer = 0;
  f.sayIn = between(0.4, 1.2, rng);
}

/** A new fox scampers in from the edge of the field. */
function spawnRunner(s, rng) {
  const c = freeClump(s, rng);
  if (!c) return;
  const fromLeft = c.x < s.farmer.x;
  const f = addFox(s, pick(LATER_FOXES, rng), { x: fromLeft ? -80 : FIELD_W + 80, z: c.z, state: 'dash' }, rng);
  dashTo(s, f, c, rng);
  s.events.push({ type: 'arrive', id: f.id, x: f.x, z: f.z });
}

/** Sunset: the round is over. Foxes still out pop up and scamper off with a candy. */
function endRound(s, rng) {
  s.phase = 'end';
  s.t = ROUND_SECS;
  s.farmer.goal = null;
  s.farmer.walking = false;
  for (const f of s.foxes) {
    if (f.state === 'caught' || f.state === 'home' || f.state === 'gone') continue;
    f.state = 'dash';
    f.target = null;
    f.clump = null;
    f.carrying = true;
    f.tx = FIELD_W + 200 + rng() * 100;
    f.tz = f.z;
  }
  s.events.push({ type: 'end', ...summary(s) });
}

/** How the round went: foxes caught, foxes total, and % of crops saved. */
export function summary(s) {
  const caught = s.foxes.filter((f) => f.state === 'caught' || f.state === 'home').length;
  const saved = Math.round((100 * s.clumps.reduce((a, c) => a + c.full, 0)) / s.clumps.length);
  return { caught, total: s.foxes.length, saved };
}

export const takeEvents = (s) => s.events.splice(0, s.events.length);
