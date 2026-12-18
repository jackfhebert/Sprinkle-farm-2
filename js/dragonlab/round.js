// Achoo Flight: the rules (no DOM). A side-scrolling flyer. The Sneezy
// Sugar Dragon has a tickly nose from all the sugar dust: fly it through the
// sky to the Peppermint Cave, where a sniff of mint stops the sneezes.
//
// The world scrolls on by itself. Hold (mouse or Space) to flap up; let go
// to glide down. Puffy clouds, candy rocks, canyon walls and gates are in
// the way; bumping one is only an "oof" (a wobble, a moment to get past it)
// and one star fewer at the end: no bumps 3 stars, one or two 2, more 1.
// There's no losing: every flight reaches the cave.
//
// Now and then the dragon sneezes: a dash forward that smashes candy rocks.
// Pepper flowers give it a sneeze to use when you like (right click or X).
// Sugar stars along the way are just for fun.
//
// The world is H units tall; x runs along the flight. Every level is made
// from a seed: first a safe way through (`path`, a height for each x), then
// things placed round it (and rocks on it, with pepper before them). The
// robot player follows that way, to prove every level can be flown.
//
// The last five levels bend what a flying game is:
//   flapTime  time only moves while you hold; let go and everything stops.
//             The mouse says where to fly.
//   planet    a tiny round planet with no end: fly round and round making
//             flowers bloom (rocks you smash stay smashed). Bloom them all.
//   wind      the dragon flies itself. Click to puff wind that pushes it.
//   twin      two skies at once: the same flap flies a dragon through a
//             second world, upside down. Find a way that suits both.
//   sneeze    fly into the giant dragon's tickly nose; at the end it
//             sneezes, and you're blown all the way back through it, past
//             flowers where the bumpy things were.

export const H = 10;                 // the world's height
export const R = 0.42;               // the dragon's size (radius)
export const RISE = 4.6;             // flapping: up this fast (units a second)
export const SINK = 3.3;             // gliding: down this fast
export const OOF_SECS = 1.2;         // after a bump: a moment to get past
export const DASH_SECS = 0.55;       // a sneeze's dash
export const DASH = 2.2;             // ...this many times as fast
export const SMASH_R = 1.5;          // a sneeze smashes rocks this near
export const PUFF_SECS = 1.5;        // You Are the Wind: a puff lasts this long
export const PUFF_R = 2.3;           // ...and pushes this far
export const PUFF_MAX = 3;
export const ZAP = { every: 3.2, warn: 1.1, on: 0.6, len: 2.8 };

export const LEVELS = [
  { name: 'First Flight', length: 70, speed: 2.6, clouds: 6, say: 'Hold to flap up, let go to glide down!' },
  { name: 'Cloud Hop', length: 90, speed: 2.8, clouds: 16, wiggle: 1.2, say: 'Weave between the clouds!' },
  { name: 'Candy Canyon', length: 100, speed: 2.8, walls: 2.3, clouds: 3, say: 'A rock candy canyon. Don\'t bump the sides!' },
  { name: 'Achoo!', length: 100, speed: 2.8, clouds: 8, rocks: 5, say: 'Pepper flowers make a sneeze. Sneeze through rocks! (right click)' },
  { name: 'Windy Way', length: 100, speed: 2.9, clouds: 10, winds: 6, say: 'Windy! The streamers show which way it blows.' },
  { name: 'Gumdrop Gates', length: 100, speed: 2.9, clouds: 5, gates: 8, say: 'Fly through the gates while they\'re open wide!' },
  { name: 'Night Flight', length: 100, speed: 2.8, walls: 2.6, clouds: 8, night: true, say: 'It\'s dark! Glowing sprinkles light the way.' },
  { name: 'Bubble Field', length: 100, speed: 3, clouds: 4, bubbles: 18, say: 'Soda bubbles! Boing!' },
  { name: 'Thunderhead', length: 110, speed: 3, clouds: 6, zaps: 7, winds: 2, say: 'Grumpy clouds glow, then zap. Keep away!' },
  { name: 'Peppermint Cave', length: 160, speed: 3.1, clouds: 10, rocks: 3, winds: 3, gates: 4, bubbles: 5, zaps: 3, say: 'The long way to the Peppermint Cave!' },
  // ---- The strange ones ----
  { name: 'Flap Time', length: 100, speed: 3.2, flapTime: true, clouds: 10, gates: 9, gateSpeed: 2.4, zaps: 5, rocks: 2, say: 'Time only moves while you hold! The mouse says where.' },
  { name: 'Tiny Planet', length: 60, speed: 2.8, planet: true, clouds: 5, rocks: 3, flowers: 10, say: 'A tiny planet! Fly round and round. Bloom every flower.' },
  { name: 'You Are the Wind', length: 90, speed: 2.6, wind: true, clouds: 9, say: 'The dragon flies itself. Click to puff wind at it!' },
  { name: 'Two Skies', length: 100, speed: 2.7, twin: true, clouds: 7, bubbles: 3, say: 'Two skies, one dragon. Fly both at once!' },
  { name: 'The Big Sneeze', length: 90, speed: 2.7, sneeze: true, walls: 2.1, breathe: 0.35, hairs: 10, rocks: 3, say: 'Into the giant dragon\'s tickly nose...' },
];

/** A small seeded random number maker (0..1), so a level can be made again. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STEP = 0.5;   // the safe way: a height every half unit

// ---- Making a level ------------------------------------------------------------------------------------

export function newRound(index, tries = 1, opts = {}) {
  const L = opts.level ?? LEVELS[index];
  const seed = opts.seed ?? (index + 1) * 7919;     // the same level every try
  const rand = rng(seed);
  const s = {
    index, level: L, seed, t: 0, phase: 'ready',
    x: 0, y: H / 2, vy: 0, dir: 1, hold: false, aimY: null,
    bumps: 0, sugar: 0, charges: 0, oofUntil: -9, dashUntil: -9,
    nextSneeze: 8 + rand() * 4, rand,
    path: [], worlds: [[]], pickups: [], winds: [], puffs: [],
    laps: 0, reversed: false, events: [], tries,
  };
  makePath(s, L, rand);
  const worlds = L.twin ? 2 : 1;
  s.worlds = [];
  for (let w = 0; w < worlds; w++) s.worlds.push(placeThings(s, L, rand, w));
  placePickups(s, L, rand);
  for (let i = 0; i < (L.winds ?? 0); i++) {
    const x0 = 14 + rand() * (L.length - 24);
    s.winds.push({ x0, x1: x0 + 4 + rand() * 3, push: (rand() < 0.5 ? -1 : 1) * (4 + rand() * 3) });
  }
  s.y = pathAt(s, 0);
  return s;
}

const C = (s) => s.level.length;            // the planet's way round
/** Wrap x round the tiny planet (other levels don't wrap). */
const wrapX = (s, x) => (s.level.planet ? ((x % C(s)) + C(s)) % C(s) : x);
/** From a to b along x (the short way round, on the planet). */
const along = (s, a, b) => {
  let d = b - a;
  if (s.level.planet) { d = ((d % C(s)) + C(s)) % C(s); if (d > C(s) / 2) d -= C(s); }
  return d;
};

function makePath(s, L, rand) {
  const W = L.walls ?? 0;
  const lo = Math.max(1.3, W + 0.6), hi = Math.min(H - 1.3, H - W - 0.6);
  const n = Math.ceil((L.length + 30) / STEP);
  if (L.planet) {
    const a = 1.2 + rand(), b = 0.6 + rand() * 0.6, p1 = rand() * 6, p2 = rand() * 6;
    for (let i = 0; i <= n; i++) {
      const u = (i * STEP) / L.length * Math.PI * 2;
      s.path.push(H / 2 + 0.6 + a * Math.sin(u * 2 + p1) + b * Math.sin(u * 3 + p2));
    }
    return;
  }
  let y = H / 2, slope = 0;
  const wig = L.wiggle ?? 1;
  for (let i = 0; i <= n; i++) {
    const x = i * STEP;
    if (x > 8) {
      slope += (rand() - 0.5) * 0.32 * wig;
      slope = Math.max(-0.55, Math.min(0.55, slope * 0.97));
      y += slope * STEP;
      if (y < lo) { y = lo; slope = Math.abs(slope) * 0.5; }
      if (y > hi) { y = hi; slope = -Math.abs(slope) * 0.5; }
    }
    s.path.push(y);
  }
}

/** The safe height at x. */
export function pathAt(s, x) {
  x = wrapX(s, x);
  const i = Math.max(0, Math.min(s.path.length - 2, Math.floor(x / STEP)));
  const k = Math.max(0, Math.min(1, x / STEP - i));
  return s.path[i] + (s.path[i + 1] - s.path[i]) * k;
}

/** The lowest the safe way gets between x0 and x1 (and the highest). */
function pathSpan(s, x0, x1) {
  let lo = Infinity, hi = -Infinity;
  for (let x = x0; x <= x1; x += STEP / 2) { const y = pathAt(s, x); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  return { lo, hi };
}

function placeThings(s, L, rand, world) {
  const things = [];
  const end = L.length - (L.planet ? 2 : 6);
  const start = L.planet ? 4 : 12;
  const free = (x, y, r) => things.every((o) => {
    if (o.kind === 'gate' || o.kind === 'hair') return Math.abs(along(s, o.x, x)) > r + 1.2;
    return Math.hypot(along(s, o.x, x), o.y - y) > r + (o.r ?? 0.5) + 0.35;
  });
  const offPath = (x, y, r, gap = 1.05) => {
    const { lo, hi } = pathSpan(s, x - r - 0.6, x + r + 0.6);
    return y + r + gap < lo || y - r - gap > hi;
  };
  const tryPlace = (n, make) => {
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 40; k++) {
        const o = make();
        if (o) { things.push(o); break; }
      }
    }
  };
  const W = L.walls ?? 0;
  // things on the safe way: rocks (sneeze them!) and gates
  tryPlace(L.rocks ?? 0, () => {
    const x = start + 4 + rand() * (end - start - 6);
    const y = pathAt(s, x), r = 0.55;
    return free(x, y, r + 2) ? { kind: 'rock', x, y, r } : null;
  });
  tryPlace(L.gates ?? 0, () => {
    const x = start + rand() * (end - start);
    return free(x, pathAt(s, x), 1.2) ? { kind: 'gate', x, phase: rand() * 6, speed: (L.gateSpeed ?? 1.2) * (0.8 + rand() * 0.4) } : null;
  });
  tryPlace(L.hairs ?? 0, () => {
    const x = start + rand() * (end - start);
    const top = rand() < 0.5;
    const y = pathAt(s, x);
    // a nose hair from the wall, reaching most of the way to the safe way
    const len = Math.max(0.4, W - 0.95);
    return free(x, y, 1) ? { kind: 'hair', x, top, len, wob: rand() * 6 } : null;
  });
  // things off the safe way
  tryPlace(L.zaps ?? 0, () => {
    const x = start + rand() * (end - start);
    const r = 0.85, y = 1.05;
    if (pathSpan(s, x - 1.2, x + 1.2).lo < y + r + ZAP.len + 1.0) return null;
    return free(x, y, r) ? { kind: 'zap', x, y, r, phase: rand() * ZAP.every } : null;
  });
  tryPlace(L.clouds ?? 0, () => {
    const x = start + rand() * (end - start);
    const r = 0.6 + rand() * 0.6;
    const y = W ? pathAt(s, x) + (rand() < 0.5 ? -1 : 1) * (W - r) * (0.4 + rand() * 0.6) : r + rand() * (H - 2 * r);
    return offPath(x, y, r) && free(x, y, r) && (!W || Math.abs(y - pathAt(s, x)) + r < W) ? { kind: 'cloud', x, y, r, bob: rand() * 6 } : null;
  });
  tryPlace(L.bubbles ?? 0, () => {
    const x = start + rand() * (end - start);
    const r = 0.55 + rand() * 0.35;
    const y = r + rand() * (H - 2 * r);
    return offPath(x, y, r, 0.9) && free(x, y, r) ? { kind: 'bubble', x, y, r, bob: rand() * 6 } : null;
  });
  return things.sort((a, b) => a.x - b.x);
}

function placePickups(s, L, rand) {
  const rocks = s.worlds[0].filter((o) => o.kind === 'rock');
  for (const r of rocks) s.pickups.push({ kind: 'pepper', x: r.x - 3.5, y: pathAt(s, r.x - 3.5) });
  // flowers on the tiny planet: up high and down low, so it takes a few laps
  for (let i = 0; i < (L.flowers ?? 0); i++) {
    const x = (i + 0.5) * L.length / L.flowers;
    let y = pathAt(s, x);
    for (let k = 0; k < 20; k++) {
      const yy = Math.max(1, Math.min(H - 1, pathAt(s, x) + (i % 2 ? -1 : 1) * (1.2 + rand() * 1.8)));
      if (s.worlds[0].every((o) => Math.hypot(along(s, o.x, x), (o.y ?? 99) - yy) > (o.r ?? 0) + 1.3)) { y = yy; break; }
    }
    s.pickups.push({ kind: 'flower', x, y });
  }
  const end = L.planet ? L.length : L.length - 4;
  for (let x = 6; x < end; x += 3.2 + rand() * 1.6) {
    const y = pathAt(s, x);
    if (s.pickups.some((p) => Math.abs(along(s, p.x, x)) < 1.2)) continue;
    if (s.worlds[0].some((o) => o.kind === 'rock' && Math.abs(o.x - x) < 1.5)) continue;
    s.pickups.push({ kind: 'sugar', x, y });
  }
}

// ---- Moves -----------------------------------------------------------------------------------------------

const ev = (s, e) => s.events.push(e);
export function takeEvents(s) {
  const out = s.events;
  s.events = [];
  return out;
}

/** Hold or let go (flap / glide; on Flap Time, time flows while held). */
export function setHold(s, on) {
  if (s.phase === 'done') return;
  s.hold = !!on;
  if (on && s.phase === 'ready' && !s.level.wind) start(s);
}

/** Flap Time: the height to fly to. */
export function aim(s, y) { s.aimY = Math.max(R, Math.min(H - R, y)); }

function start(s) {
  if (s.phase !== 'ready') return;
  s.phase = 'fly';
  ev(s, { type: 'go' });
}

/** Use a sneeze from a pepper flower now. */
export function sneeze(s) {
  if (s.phase !== 'fly' || s.charges <= 0 || s.t < s.dashUntil) return false;
  s.charges--;
  doSneeze(s, false);
  return true;
}

function doSneeze(s, auto) {
  s.dashUntil = s.t + DASH_SECS;
  ev(s, { type: 'sneeze', auto, x: s.x, y: s.y });
}

/** You Are the Wind: a puff of wind at world point (x, y), pushing the dragon away from it. */
export function puff(s, x, y) {
  if (!s.level.wind || s.phase === 'done') return false;
  if (s.phase === 'ready') start(s);
  s.puffs = s.puffs.filter((p) => s.t - p.at < PUFF_SECS);
  if (s.puffs.length >= PUFF_MAX) s.puffs.shift();
  s.puffs.push({ x, y, at: s.t });
  ev(s, { type: 'puff', x, y });
  return true;
}

// ---- Things in the way ------------------------------------------------------------------------------------

/** A gate's opening (half its height) at time t. */
export const gateHalf = (g, t) => 0.8 + 0.85 * (0.5 + 0.5 * Math.sin(t * g.speed + g.phase));
/** Is a thundercloud zapping (1), glowing first (0..1 how near), or quiet (null)? */
export function zapState(z, t) {
  const k = (t + z.phase) % ZAP.every;
  const on0 = ZAP.every - ZAP.on;
  if (k >= on0) return { zap: true };
  if (k >= on0 - ZAP.warn) return { warn: (k - (on0 - ZAP.warn)) / ZAP.warn };
  return null;
}
/** The walls' half gap at x (breathing on The Big Sneeze). */
export const wallHalf = (s, x, t) => (s.level.walls ?? 0) + (s.level.breathe ? s.level.breathe * Math.sin(t * 1.3 + x * 0.15) : 0);
/** A cloud's height now (clouds bob a little). */
export const cloudY = (o, t) => o.y + Math.sin(t * 0.9 + (o.bob ?? 0)) * 0.12;

/** What the dragon at (x, y) is touching in one world: 'bump', a bubble, or null. */
function touching(s, things, x, y, flowers) {
  const L = s.level;
  if (L.walls) {
    const p = pathAt(s, x), w = wallHalf(s, x, s.t);
    if (y - R < p - w || y + R > p + w) return { bump: 'wall' };
  }
  for (const o of things) {
    const dx = along(s, x, o.x);
    if (dx > 3 || dx < -3) continue;
    if (flowers && o.kind !== 'gate') continue;
    if (o.kind === 'rock' && o.broken) continue;
    if (o.kind === 'gate') {
      if (Math.abs(dx) < 0.35 + R) {
        const g = pathAt(s, o.x), h = gateHalf(o, s.t);
        if (y - R < g - h || y + R > g + h) return { bump: 'gate', o };
      }
    } else if (o.kind === 'hair') {
      if (Math.abs(dx) < 0.18 + R) {
        const p = pathAt(s, o.x), w = wallHalf(s, o.x, s.t);
        if (o.top ? y - R < p - w + o.len : y + R > p + w - o.len) return { bump: 'hair', o };
      }
    } else if (o.kind === 'zap') {
      const oy = cloudY(o, s.t);
      if (Math.hypot(dx, oy - y) < o.r + R) return { bump: 'cloud', o };
      const z = zapState(o, s.t);
      if (z?.zap && Math.abs(dx) < 0.3 + R && y + R > oy + o.r && y - R < oy + o.r + ZAP.len) return { bump: 'zap', o };
    } else {
      const oy = o.kind === 'rock' ? o.y : cloudY(o, s.t);
      if (Math.hypot(dx, oy - y) < o.r + R) return o.kind === 'bubble' ? { bubble: o, dy: y - oy } : { bump: o.kind, o };
    }
  }
  return null;
}

// ---- Time ---------------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase === 'done') return;
  const L = s.level;
  if (L.flapTime) {
    if (!s.hold) return;          // nothing moves while you let go
    if (s.phase === 'ready') start(s);
  }
  s.t += dt;
  if (s.phase === 'ready') {
    // hovering at the start, waiting for the first flap
    s.y += (pathAt(s, s.x) + Math.sin(s.t * 3) * 0.15 - s.y) * Math.min(1, dt * 3);
    return;
  }
  // Up and down.
  let want;
  if (L.flapTime) want = Math.max(-RISE, Math.min(SINK, ((s.aimY ?? s.y) - s.y) * 4));
  else if (L.wind) want = 0;
  else want = s.hold ? -RISE : SINK;
  s.vy += (want - s.vy) * Math.min(1, dt * (L.wind ? 1.2 : 6));
  for (const w of s.winds) if (s.x >= w.x0 && s.x <= w.x1) s.vy += w.push * dt;
  if (L.wind) {
    s.puffs = s.puffs.filter((p) => s.t - p.at < PUFF_SECS);
    for (const p of s.puffs) {
      const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy);
      if (d < PUFF_R && d > 0.01) s.vy += (dy / d) * 16 * (1 - d / PUFF_R) * dt;
    }
    s.vy = Math.max(-RISE * 1.2, Math.min(RISE * 1.2, s.vy));
  }
  s.y += s.vy * dt;
  if (s.y < R) { s.y = R; s.vy = Math.max(0, s.vy); }
  if (s.y > H - R) { s.y = H - R; s.vy = Math.min(0, s.vy); }

  // Along.
  const dashing = s.t < s.dashUntil;
  const v = L.speed * (dashing ? DASH : 1) * (s.t < s.oofUntil ? 0.75 : 1);
  s.x += v * dt * s.dir;
  if (!L.planet && s.x < 0) s.x = 0;

  // Sneezes: now and then by itself.
  if (s.t >= s.nextSneeze) {
    s.nextSneeze = s.t + 8 + s.rand() * 5;
    if (!dashing) doSneeze(s, true);
  }
  if (s.t < s.dashUntil) {
    for (const things of s.worlds) {
      for (const o of things) {
        if (o.kind === 'rock' && !o.broken && Math.hypot(along(s, s.x, o.x), o.y - s.y) < SMASH_R + o.r) {
          o.broken = true;
          ev(s, { type: 'smash', x: o.x, y: o.y });
        }
      }
    }
  }

  // Bumps and bubbles (the second sky is upside down: its things are mirrored).
  const flowers = s.reversed;
  for (let w = 0; w < s.worlds.length; w++) {
    const hit = touching(s, s.worlds[w], s.x, s.y, flowers);
    if (!hit) continue;
    if (hit.bubble) {
      const up = w === 0 ? hit.dy : hit.dy;
      s.vy = (up < 0 ? -1 : 1) * 5;
      s.y += (up < 0 ? -1 : 1) * 0.08;
      if (!hit.bubble.boing || s.t - hit.bubble.boing > 0.4) ev(s, { type: 'boing', x: hit.bubble.x, y: hit.bubble.y, world: w });
      hit.bubble.boing = s.t;
    } else if (s.t >= s.oofUntil) {
      s.bumps++;
      s.oofUntil = s.t + OOF_SECS;
      ev(s, { type: 'bump', what: hit.bump, x: s.x, y: s.y, world: w });
    }
  }

  // Pickups.
  for (const p of s.pickups) {
    if (p.got && p.kind !== 'pepper') continue;
    if (p.kind === 'pepper' && p.got && (!L.planet || p.lap === s.laps)) continue;
    if (Math.abs(along(s, s.x, p.x)) > 0.75 || Math.abs(p.y - s.y) > 0.8) continue;
    p.got = true;
    p.lap = s.laps;
    if (p.kind === 'sugar') { s.sugar++; ev(s, { type: 'sugar', x: p.x, y: p.y }); }
    if (p.kind === 'pepper') { s.charges++; ev(s, { type: 'pepper', x: p.x, y: p.y }); }
    if (p.kind === 'flower') {
      const left = s.pickups.filter((q) => q.kind === 'flower' && !q.got).length;
      ev(s, { type: 'bloom', x: p.x, y: p.y, left });
    }
  }
  // The Big Sneeze: the blown-back way has flowers where bumpy things were.
  if (s.reversed) {
    for (const o of s.worlds[0]) {
      if (o.kind === 'gate' || o.bloomed) continue;
      const oy = o.kind === 'hair' ? pathAt(s, o.x) + (o.top ? -1 : 1) * (wallHalf(s, o.x, s.t) - o.len) : o.y;
      if (Math.abs(s.x - o.x) < 0.8 && Math.abs(s.y - oy) < 1.4) { o.bloomed = true; s.sugar++; ev(s, { type: 'sugar', x: o.x, y: oy }); }
    }
  }

  // Laps, the end, and the big sneeze.
  if (L.planet) {
    const lap = Math.floor(s.x / L.length);
    if (lap > s.laps) { s.laps = lap; ev(s, { type: 'lap', laps: lap }); }
    if (s.pickups.filter((p) => p.kind === 'flower').every((p) => p.got)) return finish(s);
  } else if (L.sneeze && !s.reversed && s.x >= L.length) {
    s.reversed = true;
    s.dir = -1;
    s.dashUntil = s.t + DASH_SECS * 2;
    ev(s, { type: 'bigSneeze' });
  } else if (L.sneeze && s.reversed && s.x <= 0.5) return finish(s);
  else if (!L.sneeze && s.x >= L.length) return finish(s);
}

function finish(s) {
  s.phase = 'done';
  const stars = s.bumps === 0 ? 3 : s.bumps <= 2 ? 2 : 1;
  ev(s, { type: 'done', won: true, stars, bumps: s.bumps, sugar: s.sugar, t: s.t });
}

/** Stars for bumps so far (for the HUD). */
export const starsNow = (s) => (s.bumps === 0 ? 3 : s.bumps <= 2 ? 2 : 1);

/** How far along (0..1): to the cave, round the planet's flowers, or into the nose and back. */
export function progress(s) {
  const L = s.level;
  if (L.planet) { const f = s.pickups.filter((p) => p.kind === 'flower'); return f.filter((p) => p.got).length / f.length; }
  if (L.sneeze) return s.reversed ? 0.5 + 0.5 * (1 - s.x / L.length) : 0.5 * s.x / L.length;
  return Math.min(1, s.x / L.length);
}

// ---- The robot player ---------------------------------------------------------------------------------------
// It follows the safe way the level was made round, sneezing when a rock
// is just ahead (and it has a sneeze). On You Are the Wind it puffs.

export function autoplay(s) {
  if (s.phase === 'done') return;
  const L = s.level;
  if (s.phase === 'ready' && !L.flapTime) start(s);
  const ahead = s.x + s.dir * (L.flapTime ? 0.9 : 0.55);
  let target = pathAt(s, ahead);
  if (L.planet) {
    // swoop to the next flower still to bloom
    const f = s.pickups.filter((p) => p.kind === 'flower' && !p.got).map((p) => ({ p, d: along(s, s.x, p.x) })).filter((q) => q.d > -0.3 && q.d < 4).sort((a, b) => a.d - b.d)[0];
    if (f) target = f.p.y;
  }
  // gates: aim at the middle of the opening (it's on the safe way already)
  if (L.wind) {
    if (s.phase === 'ready') start(s);
    const lead = s.x + s.dir * 1.2;
    const want = pathAt(s, lead) + (pathAt(s, lead + 1) - pathAt(s, lead)) * 0.5;
    const off = s.y + s.vy * 0.35 - want;
    const live = s.puffs.filter((p) => s.t - p.at < PUFF_SECS * 0.5);
    if (Math.abs(off) > 0.18 && !live.length) puff(s, s.x - 0.2, s.y + Math.sign(off) * 0.9);
  } else if (L.flapTime) {
    setHold(s, true);
    aim(s, target);
  } else {
    const predict = s.y + s.vy * 0.12;
    setHold(s, predict > target);
  }
  if (s.charges > 0 && s.t >= s.dashUntil) {
    const rock = s.worlds.flat().find((o) => o.kind === 'rock' && !o.broken && along(s, s.x, o.x) * s.dir > 0.3 && along(s, s.x, o.x) * s.dir < 2.4);
    if (rock) sneeze(s);
  }
}
