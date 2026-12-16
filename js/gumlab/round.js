// Gum Roll: the rules (no DOM). The Bubblegum Blob, rolled up into a sticky
// gumball, rolls around a candy world seen from above. Anything smaller
// than it sticks on and it grows; anything much bigger is scenery it bumps
// into (a bump just stops it: nothing falls off, nothing is lost). Grow big
// enough and the scenery becomes candy too: cupcakes, then houses, then
// trees, then mountains. The world goes on for ever (it's made up as you
// roll, the same every time), but it's really a little planet: once the
// ball is huge the drawing shows the curve and then the whole planet, and
// rolling up the planet itself. Then the ball floats off into space and
// keeps going: star candy, space rocks, friendly aliens, comets, moons,
// other planets, candy suns, and at last a whole galaxy.
//
// Units: mm on the ground. x, y: the ball's middle (where it touches the
// ground); r: its radius. Everything in the world has a size s (about its
// footprint's radius) and stands on a spot.

export const TAU = Math.PI * 2;

/**
 * The things in the world, smallest first. Each is about TIER_STEP times
 * the one before, so there's always something just right to roll up.
 * name: for "You can roll up ... now!".
 */
export const KINDS = Object.freeze([
  { kind: 'sprinkle', name: 'sprinkles' },
  { kind: 'jellybean', name: 'jelly beans' },
  { kind: 'gumdrop', name: 'gumdrops' },
  { kind: 'sweet', name: 'wrapped sweets' },
  { kind: 'marshmallow', name: 'marshmallows' },
  { kind: 'cupcake', name: 'cupcakes' },
  { kind: 'lollipop', name: 'lollipops' },
  { kind: 'donut', name: 'donuts' },
  { kind: 'cake', name: 'cakes' },
  { kind: 'cane', name: 'candy canes' },
  { kind: 'machine', name: 'gumball machines' },
  { kind: 'house', name: 'gingerbread houses' },
  { kind: 'lollytree', name: 'lollipop trees' },
  { kind: 'cotton', name: 'cotton candy trees' },
  { kind: 'castle', name: 'candy castles' },
  { kind: 'jelly', name: 'jelly hills' },
  { kind: 'crystal', name: 'rock candy' },
  { kind: 'choc', name: 'chocolate hills' },
  { kind: 'volcano', name: 'soda volcanoes' },
  { kind: 'mountain', name: 'mountains' },
  { kind: 'peak', name: 'big mountains' },
]);
/** Out in space, after the planet: the same idea, much bigger. */
export const SPACE_KINDS = Object.freeze([
  { kind: 'starcandy', name: 'star candies' },
  { kind: 'spacegum', name: 'space gumballs' },
  { kind: 'rock', name: 'space rocks' },
  { kind: 'alien', name: 'aliens' },
  { kind: 'rocket', name: 'rockets' },
  { kind: 'comet', name: 'comets' },
  { kind: 'satellite', name: 'satellites' },
  { kind: 'asteroid', name: 'asteroids' },
  { kind: 'ufo', name: 'flying saucers' },
  { kind: 'moonlet', name: 'little moons' },
  { kind: 'moon', name: 'moons' },
  { kind: 'cookieplanet', name: 'cookie planets' },
  { kind: 'planet', name: 'planets' },
  { kind: 'ringplanet', name: 'ringed planets' },
  { kind: 'jellyplanet', name: 'jelly planets' },
  { kind: 'giant', name: 'giant planets' },
  { kind: 'sun', name: 'candy suns' },
  { kind: 'bigsun', name: 'big suns' },
  { kind: 'galaxy', name: 'galaxies' },
]);
export const TIERS = KINDS.length;
export const TIER_BASE = 2.5;   // mm: a sprinkle
export const TIER_STEP = 1.75;
/** The two places: the candy planet (mm, from a sprinkle) and space (from a 2 m star candy). */
export const REALMS = Object.freeze({
  ground: { kinds: KINDS, base: TIER_BASE },
  space: { kinds: SPACE_KINDS, base: 2000 },
});
/** The size of a thing of this tier (each one varies a little around it). */
export const tierSize = (i, realm = 'ground') => REALMS[realm].base * TIER_STEP ** i;
export const tierCount = (realm = 'ground') => REALMS[realm].kinds.length;

/** Roll up things up to this share of the ball's radius; bigger ones are in the way. */
export const ABSORB = 0.68;
/** Things smaller than this share of the ball are too tiny to bother with (or draw). */
export const TINY = 0.045;
/** Growing: the ball's area goes up by this share of each thing's area. */
export const GROW = 0.055;
/** Top speed: this many ball-radii a second, so it feels the same at every size. */
export const SPEED = 3.4;
export const ACCEL = 6;         // how quickly it gets up to speed (and slows down)
/** A thing is rolled up when it comes this close (share of its size)... */
export const PICK_REACH = 0.7;
/** ...and something too big stops the ball at this share of its size. */
export const SOLID = 0.9;
export const BUMP_SECS = 0.5;   // no new bump sound for this long
/**
 * Boxed in? After this long pushing on big things without rolling anything
 * up, the gum starts to squish, so it can squeeze through gaps (it can
 * never get stuck for good). SQUISH: how far into big things it can go.
 */
export const SQUISH_AFTER = 2.5, SQUISH_RATE = 0.6, SQUISH = 0.6;
export const STUCK_SHOWN = 90;  // things drawn stuck on the ball

/** The planet's radius: the world is really a sphere this big. */
export const PLANET_R = 400000; // 400 m
/** Level 6 ends when the ball is this big: big enough to roll up the planet. */
export const PLANET_GOAL = 150000;
/** The last level ends when the ball is this big: big enough to roll up a galaxy. */
export const GALAXY_GOAL = 150e6; // 150 km

/** World layout: a tier's things sit in a grid of cells this many sizes wide. */
const CELL = 7;
/** How likely a cell has anything, and how many at most (a little patch). */
const FILL = 0.62, PATCH = 3;

/**
 * The levels: start and goal radius (mm). Each starts where the one before
 * ends. par: seconds for 3 stars (a good roll; checked by the robot player).
 */
export const LEVELS = Object.freeze([
  { name: 'Picnic Patch', say: 'Roll over the little sweets!', start: 10, goal: 40, par: 145 },
  { name: 'Cupcake Corner', say: 'Bigger now. Get the cupcakes!', start: 40, goal: 250, par: 150 },
  { name: 'Gumdrop Town', say: 'Roll up a whole candy town!', start: 250, goal: 1500, par: 120 },
  { name: 'Lollipop Woods', say: 'Trees are candy too!', start: 1500, goal: 9000, par: 140 },
  { name: 'Candy Mountains', say: 'Look, the ground is curving!', start: 9000, goal: 30000, par: 115 },
  { name: 'The Whole Planet', say: 'Grow big enough to roll it up!', start: 30000, goal: PLANET_GOAL, par: 110 },
  { name: 'Star Candy Sky', say: 'Up in space! Grab the star candy.', start: PLANET_GOAL, goal: 700e3, par: 145, space: true },
  { name: 'Comet Chase', say: 'Roll up rockets and comets!', start: 700e3, goal: 3.5e6, par: 130, space: true },
  { name: 'Moon Hop', say: 'Moons and little planets!', start: 3.5e6, goal: 16e6, par: 125, space: true },
  { name: 'Candy Galaxy', say: 'Planets, suns... a whole galaxy!', start: 16e6, goal: GALAXY_GOAL, par: 130, space: true },
]);
/** Free roll: from a tiny gumball to the planet, then on through space, no clock. */
export const FREE = Object.freeze({ name: 'Free Roll', say: 'Start tiny. Grow as big as a galaxy!', start: 10, goal: GALAXY_GOAL, par: Infinity });

// ---- The world ------------------------------------------------------------------------------

/** A little hash: the same numbers always give the same 0..1. */
export function hash(a, b, c, d) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1) ^ Math.imul(d | 0, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/**
 * A new world. seed: which world; clear: keep things too big to roll up
 * away from the start, this far out (so the ball isn't boxed in).
 */
export function newWorld(seed = 1, clear = 0, startR = 10, realm = 'ground') {
  return { seed, clear, startR, realm, cells: new Map(), picked: new Set() };
}

const cellSize = (i, realm) => tierSize(i, realm) * CELL;

/** The things in one cell of one tier (picked ones included; check w.picked). */
export function cellItems(w, i, cx, cy) {
  const k = `${i},${cx},${cy}`;
  let list = w.cells.get(k);
  if (list) return list;
  if (w.cells.size > 80000) w.cells.clear(); // it's all made again the same way
  list = [];
  const kinds = REALMS[w.realm].kinds;
  const C = cellSize(i, w.realm), base = tierSize(i, w.realm), sd = w.seed * 31 + i;
  if (hash(sd, cx, cy, 1) < FILL) {
    const n = 1 + Math.floor(hash(sd, cx, cy, 2) * PATCH);
    const mx = cx * C + C * (0.25 + hash(sd, cx, cy, 3) * 0.5);
    const my = cy * C + C * (0.25 + hash(sd, cx, cy, 4) * 0.5);
    for (let j = 0; j < n; j++) {
      const s = base * (0.82 + hash(sd, cx, cy, 10 + j) * 0.36);
      const a = hash(sd, cx, cy, 20 + j) * TAU;
      const d = j === 0 ? 0 : base * (2.4 + hash(sd, cx, cy, 30 + j) * 0.8);
      const x = mx + Math.cos(a) * d, y = my + Math.sin(a) * d;
      if (w.clear && s > w.startR * ABSORB && Math.hypot(x, y) < w.clear + s) continue;
      if (underBigger(w, i, x, y, s)) continue;
      list.push({ id: `${k},${j}`, tier: i, kind: kinds[i].kind, x, y, s, v: hash(sd, cx, cy, 40 + j) });
    }
  }
  w.cells.set(k, list);
  return list;
}

/** Is a spot under something bigger (so nothing smaller is put there)? */
function underBigger(w, i, x, y, s) {
  for (let j = i + 1; j < tierCount(w.realm); j++) {
    const C = cellSize(j, w.realm);
    const cx = Math.floor(x / C), cy = Math.floor(y / C);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (const o of cellItems(w, j, cx + dx, cy + dy)) {
          if (Math.hypot(o.x - x, o.y - y) < o.s + s * 0.5) return true;
        }
      }
    }
  }
  return false;
}

/** Every thing (not yet rolled up) of tier i within the box x0..x1, y0..y1. */
export function itemsIn(w, i, x0, y0, x1, y1, out = []) {
  const C = cellSize(i, w.realm), pad = tierSize(i, w.realm) * 4;
  const ax = Math.floor((x0 - pad) / C), bx = Math.floor((x1 + pad) / C);
  const ay = Math.floor((y0 - pad) / C), by = Math.floor((y1 + pad) / C);
  for (let cy = ay; cy <= by; cy++) {
    for (let cx = ax; cx <= bx; cx++) {
      for (const o of cellItems(w, i, cx, cy)) {
        if (!w.picked.has(o.id) && o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1) out.push(o);
      }
    }
  }
  return out;
}

/** The smallest tier worth bothering with for a ball of radius r. */
export const tinyTier = (r, realm = 'ground') => Math.max(0, Math.ceil(Math.log((r * TINY) / (REALMS[realm].base * 1.18)) / Math.log(TIER_STEP)));
/** The biggest tier a ball of radius r can roll up (some of them: they vary). */
export const topTier = (r, realm = 'ground') => Math.floor(Math.log((r * ABSORB) / (REALMS[realm].base * 0.82)) / Math.log(TIER_STEP));
/** Is the round out in space? */
export const inSpace = (s) => s.world.realm === 'space';
/** Can a ball of radius r roll this up? */
export const canTake = (r, o) => o.s <= r * ABSORB;

// ---- A round ---------------------------------------------------------------------------------

export function newRound(index, opts = {}) {
  const free = index === 'free';
  const level = free ? FREE : LEVELS[index];
  const r = level.start;
  const seed = opts.seed ?? (free ? 7 : 11 + index * 13);
  const realm = level.space ? 'space' : 'ground';
  const s = {
    index, level, free,
    world: newWorld(seed, r * 5, r, realm),
    x: 0, y: 0, vx: 0, vy: 0, r,
    aim: { x: 0, y: 0 },          // where the player wants to go (length 0..1)
    spin: [1, 0, 0, 0, 1, 0, 0, 0, 1], // the ball's turn (a 3x3 matrix), for drawing what's stuck on it
    stuck: [],                     // the latest things stuck on: { kind, s, v, at: [x, y, z] on the ball }
    got: 0, bumpT: 0, bumps: 0,
    since: 0, squish: 0, touching: false, // seconds since the last roll-up; how squished; pushing on something
    top: topTier(r, realm),        // the biggest tier it can roll up so far
    phase: 'run', t: 0, events: [],
  };
  return s;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Steer: a direction (x, y), any length; it's capped at 1. */
export function setAim(s, x, y) {
  const m = Math.hypot(x, y);
  s.aim = m > 1 ? { x: x / m, y: y / m } : { x, y };
}

/** How far through the level: 0..1, by size (on a log scale, so it ticks along steadily). */
export function progress(s) {
  const L = s.level;
  return Math.max(0, Math.min(1, Math.log(s.r / L.start) / Math.log(L.goal / L.start)));
}

export function step(s, dt) {
  if (s.phase !== 'run') return;
  s.t += dt;
  s.bumpT = Math.max(0, s.bumpT - dt);
  s.since += dt;
  if (s.touching && s.since > SQUISH_AFTER) s.squish = Math.min(1, s.squish + dt * SQUISH_RATE);
  else if (!s.touching) s.squish = Math.max(0, s.squish - dt * 0.3);
  s.touching = false;
  const top = SPEED * s.r;
  const k = Math.min(1, dt * ACCEL);
  s.vx += (s.aim.x * top - s.vx) * k;
  s.vy += (s.aim.y * top - s.vy) * k;
  // Small moves, so nothing is skipped over.
  const dist = Math.hypot(s.vx, s.vy) * dt;
  const n = Math.max(1, Math.ceil(dist / (s.r * 0.4)));
  for (let i = 0; i < n && s.phase === 'run'; i++) move(s, (s.vx * dt) / n, (s.vy * dt) / n);
}

function move(s, dx, dy) {
  const x0 = s.x, y0 = s.y;
  s.x += dx;
  s.y += dy;
  touch(s);
  roll(s, s.x - x0, s.y - y0);
}

/** Roll things up, and get stopped by the ones that are too big. */
function touch(s) {
  const w = s.world;
  const from = tinyTier(s.r, w.realm), n = tierCount(w.realm);
  for (let i = from; i < n; i++) {
    const big = tierSize(i, w.realm) * 1.2;
    const reach = s.r + big;
    const near = itemsIn(w, i, s.x - reach, s.y - reach, s.x + reach, s.y + reach);
    for (const o of near) {
      if (s.phase !== 'run') return;
      const d = Math.hypot(o.x - s.x, o.y - s.y);
      if (canTake(s.r, o)) {
        if (d < s.r + o.s * PICK_REACH) pick(s, o);
      } else if (d < s.r + o.s * SOLID * (1 - SQUISH * s.squish)) {
        // Too big: slide off it.
        s.touching = true;
        const nx = d ? (s.x - o.x) / d : 1, ny = d ? (s.y - o.y) / d : 0;
        const want = s.r + o.s * SOLID * (1 - SQUISH * s.squish);
        s.x = o.x + nx * want;
        s.y = o.y + ny * want;
        const into = s.vx * nx + s.vy * ny;
        if (into < 0) {
          s.vx -= into * nx * 1.3;
          s.vy -= into * ny * 1.3;
          if (s.bumpT <= 0 && -into > SPEED * s.r * 0.35) {
            s.bumpT = BUMP_SECS;
            s.bumps++;
            s.events.push({ type: 'bump', kind: o.kind, tier: o.tier, need: o.s / ABSORB });
          }
        }
      }
    }
  }
}

function pick(s, o) {
  const w = s.world;
  w.picked.add(o.id);
  s.got++;
  s.since = 0;
  s.r = Math.sqrt(s.r * s.r + GROW * o.s * o.s);
  // Where it sticks: the side of the ball it touched, turned into the ball's own frame.
  const d = Math.hypot(o.x - s.x, o.y - s.y) || 1;
  const wx = (o.x - s.x) / d * 0.85, wy = (o.y - s.y) / d * 0.85, wz = 0.5 + o.v * 0.3;
  const m = s.spin; // world = M * local, so local = M^T * world
  const at = [m[0] * wx + m[3] * wy + m[6] * wz, m[1] * wx + m[4] * wy + m[7] * wz, m[2] * wx + m[5] * wy + m[8] * wz];
  const al = Math.hypot(...at) || 1;
  s.stuck.push({ kind: o.kind, tier: o.tier, s: o.s, v: o.v, at: at.map((c) => c / al) });
  if (s.stuck.length > STUCK_SHOWN * 2) s.stuck.splice(0, s.stuck.length - STUCK_SHOWN);
  s.events.push({ type: 'pick', kind: o.kind, tier: o.tier, x: o.x, y: o.y, s: o.s });
  const kinds = REALMS[w.realm].kinds;
  const top = topTier(s.r, w.realm);
  if (top > s.top) {
    s.top = top;
    if (top < kinds.length) s.events.push({ type: 'grow', tier: top, name: kinds[top].name });
  }
  if (s.r >= s.level.goal) {
    s.phase = 'won';
    s.events.push({ type: s.level.goal >= GALAXY_GOAL ? 'galaxy' : s.level.goal === PLANET_GOAL ? 'planet' : 'goal', t: s.t });
  } else if (w.realm === 'ground' && s.r >= PLANET_GOAL) {
    // Free Roll: the planet's rolled up; off into space we go.
    s.events.push({ type: 'planet', t: s.t, on: true });
    toSpace(s);
  }
}

/** Float off into space (keeping everything stuck on). */
export function toSpace(s) {
  s.world = newWorld(s.world.seed + 1, s.r * 5, s.r, 'space');
  s.x = 0; s.y = 0; s.vx = 0; s.vy = 0;
  s.top = topTier(s.r, 'space');
  s.target = null;
  s.skip = new Set();
}

/** Turn the ball as it rolls (for drawing the things stuck on it). */
function roll(s, dx, dy) {
  const d = Math.hypot(dx, dy);
  if (!d) return;
  // Rolling along (dx, dy) turns the ball about the axis up x motion.
  const ax = -dy / d, ay = dx / d;
  const a = d / s.r, c = Math.cos(a), sn = Math.sin(a), t = 1 - c;
  const R = [t * ax * ax + c, t * ax * ay, sn * ay,
    t * ax * ay, t * ay * ay + c, -sn * ax,
    -sn * ay, sn * ax, c];
  const m = s.spin, o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = R[i * 3] * m[j] + R[i * 3 + 1] * m[3 + j] + R[i * 3 + 2] * m[6 + j];
  s.spin = o;
}

/** Where a stuck thing is now, in the world's frame (a unit vector; z is up). */
export function stuckAt(s, st) {
  const m = s.spin, [x, y, z] = st.at;
  return [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
}

// ---- Scoring -----------------------------------------------------------------------------------

/** Stars for a finished level: 3 at par, 2 within half again, else 1. */
export function stars(s) {
  if (s.phase !== 'won') return 0;
  const par = s.level.par;
  return s.t <= par ? 3 : s.t <= par * 1.5 ? 2 : 1;
}

export function summary(s) {
  return { won: s.phase === 'won', stars: stars(s), got: s.got, secs: Math.round(s.t), size: sizeText(s.r) };
}

/** The ball's size for people: its width, in cm, m or km. */
export function sizeText(r) {
  const mm = r * 2;
  if (mm < 1000) return `${mm < 100 ? (mm / 10).toFixed(1) : Math.round(mm / 10)} cm`;
  if (mm < 1e6) return `${mm < 10000 ? (mm / 1000).toFixed(1) : Math.round(mm / 1000)} m`;
  return `${mm < 1e7 ? (mm / 1e6).toFixed(1) : Math.round(mm / 1e6)} km`;
}

// ---- A robot player (for the tests and the demo) ---------------------------------------------

/**
 * Steer towards the best thing to roll up nearby: big and close. If
 * nothing's in reach, wander. Sticks with a target for a while, and gives
 * up on one it keeps bumping on the way to.
 */
export function autoplay(s) {
  const w = s.world;
  const look = s.r * 9;
  s.skip ??= new Set();
  // Stuck against something too big? Give up on that target and go round.
  const slow = Math.hypot(s.vx, s.vy) < SPEED * s.r * 0.4 && Math.hypot(s.aim.x, s.aim.y) > 0.5;
  s.slowT = slow ? (s.slowT ?? 0) + 1 : 0;
  if (s.slowT > 20) {
    if (s.target) s.skip.add(s.target.id);
    s.target = null;
    s.detour = 40;
    s.wander = Math.atan2(s.aim.y, s.aim.x) + ((s.detours = (s.detours ?? 0) + 1) % 3 ? 1.9 : -1.9); // the same every run
    s.slowT = 0;
  }
  if (s.detour > 0) {
    s.detour--;
    setAim(s, Math.cos(s.wander), Math.sin(s.wander));
    return;
  }
  // Chasing the same thing for ages (sliding round something in the way)? Give up on it.
  if (s.target && s.target === s.chasing) {
    if (++s.chaseT > 240) { s.skip.add(s.target.id); s.target = null; s.chaseT = 0; }
  } else { s.chasing = s.target; s.chaseT = 0; }
  let tgt = s.target && !w.picked.has(s.target.id) && s.targetT > 0 ? s.target : null;
  s.targetT = (s.targetT ?? 0) - 1;
  if (!tgt) {
    let best = -Infinity;
    for (let i = tinyTier(s.r, w.realm); i <= Math.min(tierCount(w.realm) - 1, s.top + 1); i++) {
      for (const o of itemsIn(w, i, s.x - look, s.y - look, s.x + look, s.y + look)) {
        if (!canTake(s.r, o) || s.skip.has(o.id)) continue;
        const d = Math.hypot(o.x - s.x, o.y - s.y);
        const score = (o.s * o.s) / (s.r * s.r) / (0.4 + d / s.r);
        if (score > best) { best = score; tgt = o; }
      }
    }
    s.target = tgt;
    s.targetT = 60;
  }
  if (tgt) setAim(s, tgt.x - s.x, tgt.y - s.y);
  else {
    // Nothing in sight: head off one way (turning when stuck, above).
    s.wander ??= 0;
    setAim(s, Math.cos(s.wander), Math.sin(s.wander));
  }
}
