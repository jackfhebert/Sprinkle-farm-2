// Dino Dash: the rules (no DOM). The baby candy dino runs along a side-on
// track. Tap to jump (tap again in the air for a double jump), hold down to
// duck. Hop the gumdrops and chocolate puddles, duck under the flying
// lollipops, and grab the candy on the way. A bump costs a heart and slows
// the dino for a moment; three bumps and it's too tired to go on (try
// again: nothing is lost). Reach the flag to win; stars for the candy.
// Endless mode just keeps going, faster and faster, for a high score.
//
// Units: x along the track in px (the dino's front-ish middle), h is height
// above the ground in px (up is +).

export const GRAVITY = 2600;
export const JUMP_V = 900;      // a jump: about 155 px high, 0.7 s in the air
export const DOUBLE_V = 760;    // the second jump, in the air
export const FAST_FALL = 2.2;   // ducking in the air pulls you down this much faster
export const HEARTS = 3;
export const BUMP_SECS = 1.4;   // blinking after a bump: can't be bumped again
export const SLOW_SECS = 1.1;   // after a bump the dino is slowed...
export const SLOW_TO = 0.5;     // ...to this much of its speed, then speeds back up
export const PX_PER_M = 50;     // for "metres" on screen

/** The dino's hitbox: from x-BACK to x+FRONT, and up from its feet. */
export const DINO = Object.freeze({ back: 20, front: 22, tall: 64, low: 34 });
/** Candy is picked up within this reach of the dino's box. */
export const REACH = 16;

/** The things in the way. bottom/top: the height they fill (a lollipop flies). */
export const KINDS = Object.freeze({
  gumdrop: { w: 40, bottom: 0, top: 40 },
  tall: { w: 42, bottom: 0, top: 84 },
  puddle: { w: 100, bottom: 0, top: 6 },
  lolly: { w: 36, bottom: 50, top: 98 },
});

/**
 * The levels. gap: seconds of running between one thing and the next
 * (min, max); speed: px/s at the start and at the flag.
 */
export const LEVELS = Object.freeze([
  { name: 'Meadow Dash', say: 'Tap to jump the gumdrops!', theme: 'meadow', length: 9000, speed: [330, 400], gap: [1.3, 2.2], kinds: ['gumdrop'] },
  { name: 'Puddle Path', say: 'Sticky puddles! Jump them too.', theme: 'meadow', length: 11500, speed: [350, 440], gap: [1.15, 1.9], kinds: ['gumdrop', 'puddle'] },
  { name: 'Lolly Lane', say: 'Flying lollipops: hold down to duck!', theme: 'lolly', length: 13000, speed: [360, 460], gap: [1.15, 1.8], kinds: ['gumdrop', 'lolly', 'lolly'] },
  { name: 'Choc River', say: 'Tall gumdrop towers. Jump high!', theme: 'river', length: 15500, speed: [380, 500], gap: [1.05, 1.7], kinds: ['gumdrop', 'puddle', 'tall'] },
  { name: 'Castle Run', say: 'Everything at once. Go go go!', theme: 'castle', length: 18500, speed: [400, 560], gap: [0.95, 1.55], kinds: ['gumdrop', 'puddle', 'tall', 'lolly'] },
]);
/** Endless: every kind, speeding up as you go, until the dino's too tired. */
export const ENDLESS = Object.freeze({ name: 'Endless Run', say: 'How far can you go?', theme: 'castle', length: Infinity, speed: [380, 720], ramp: 40000, gap: [1.0, 1.7], kinds: ['gumdrop', 'puddle', 'tall', 'lolly'] });

/** A little seeded random, so a level is the same course every time. */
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

/** Running speed at distance x (before any bump slows it). */
export function speedAt(level, x) {
  const [a, b] = level.speed;
  const k = Math.min(1, Math.max(0, x / (level.ramp ?? level.length)));
  return a + (b - a) * k;
}

const START_CLEAR = 900; // nothing in the way at the very start

export function newRound(index, opts = {}) {
  const endless = index === 'endless';
  const level = endless ? ENDLESS : LEVELS[index];
  const s = {
    index, level, endless,
    x: 0, h: 0, vy: 0, jumps: 0, duck: false,
    speed: level.speed[0],
    hearts: HEARTS, bumpT: 0, slowT: 0, bumps: 0,
    got: 0, total: 0, golden: 0,
    obstacles: [], candies: [],
    nextX: START_CLEAR, made: 0,
    rand: rng(opts.seed ?? (endless ? (Date.now() & 0xffff) + 7 : 1000 + index * 97)),
    phase: 'run', t: 0, events: [],
  };
  // A welcome row of candy before the first gumdrop.
  for (let i = 0; i < 4; i++) addCandy(s, 380 + i * 60, 16);
  fill(s);
  return s;
}

function addCandy(s, x, h, gold = false) {
  if (!s.endless && x > s.level.length - 120) return;
  const value = gold ? 5 : 1;
  s.candies.push({ x, h, gold, value, got: false });
  s.total += value;
}

/** Lay out the course ahead, up to a screen or two past the dino (or the flag). */
export function fill(s, ahead = 2600) {
  const L = s.level;
  const until = Math.min(s.x + ahead, L.length - 300);
  while (s.nextX < until) {
    const x = s.nextX;
    const r = s.rand;
    const kind = L.kinds[Math.floor(r() * L.kinds.length)];
    const K = KINDS[kind];
    s.obstacles.push({ kind, x, w: K.w, bottom: K.bottom, top: K.top, hit: false });
    s.made++;
    const v = speedAt(L, x);
    // Candy: an arc over jumps, a low row under a lollipop.
    if (kind === 'lolly') {
      for (let i = -1; i <= 1; i++) addCandy(s, x + K.w / 2 + i * 34, 14);
    } else {
      const mid = x + K.w / 2;
      const up = kind === 'tall' ? 150 : 120;
      for (let i = -2; i <= 2; i++) addCandy(s, mid + i * 34, up - i * i * 9);
    }
    // Sometimes a golden egg, up high: it takes a double jump.
    if (s.made % 7 === 4 && kind !== 'lolly') addCandy(s, x + K.w / 2 + v * 0.05, 270, true);
    const gap = (L.gap[0] + r() * (L.gap[1] - L.gap[0])) * v;
    // Sometimes a row of candy on the ground between things.
    if (r() < 0.5 && gap > 360) {
      const from = x + K.w + gap * 0.45;
      for (let i = 0; i < 3; i++) addCandy(s, from + i * 44, 16);
    }
    s.nextX = x + K.w + gap;
  }
}

const ev = (s, type, extra = {}) => s.events.push({ type, x: s.x, h: s.h, ...extra });
export const takeEvents = (s) => s.events.splice(0);

/** Tap: jump, or a double jump in the air. */
export function jump(s) {
  if (s.phase !== 'run') return false;
  if (s.h <= 0 && s.vy <= 0) {
    s.vy = JUMP_V; s.jumps = 1; s.duck = false;
    ev(s, 'jump');
    return true;
  }
  if (s.jumps < 2) {
    s.vy = DOUBLE_V; s.jumps = 2; s.duck = false;
    ev(s, 'jump2');
    return true;
  }
  return false;
}

/** Hold down to duck (in the air: drop faster). */
export function setDuck(s, on) {
  if (s.duck === on) return;
  s.duck = on;
  if (on && s.phase === 'run') ev(s, 'duck');
}

/** The dino's box now. */
export function box(s) {
  const tall = s.duck && s.h <= 0 ? DINO.low : DINO.tall;
  return { x0: s.x - DINO.back, x1: s.x + DINO.front, y0: s.h, y1: s.h + tall };
}

const overlaps = (b, o) => b.x1 > o.x && b.x0 < o.x + o.w && b.y1 > o.bottom && b.y0 < o.top;

export function step(s, dt) {
  if (s.phase !== 'run') return;
  s.t += dt;
  const base = speedAt(s.level, s.x);
  const slow = s.slowT > 0 ? SLOW_TO + (1 - SLOW_TO) * (1 - s.slowT / SLOW_SECS) : 1;
  s.speed = base * slow;
  s.x += s.speed * dt;
  // Up and down.
  if (s.h > 0 || s.vy > 0) {
    s.vy -= GRAVITY * (s.duck && s.vy < 200 ? FAST_FALL : 1) * dt;
    s.h += s.vy * dt;
    if (s.h <= 0) {
      s.h = 0; s.vy = 0; s.jumps = 0;
      ev(s, 'land');
    }
  }
  s.bumpT = Math.max(0, s.bumpT - dt);
  s.slowT = Math.max(0, s.slowT - dt);
  const b = box(s);
  // Bumps.
  for (const o of s.obstacles) {
    if (o.hit || o.x > b.x1 || o.x + o.w < b.x0) continue;
    if (!overlaps(b, o)) continue;
    o.hit = true;
    if (s.bumpT > 0) continue;
    s.hearts--; s.bumps++;
    s.bumpT = BUMP_SECS; s.slowT = SLOW_SECS;
    ev(s, 'bump', { kind: o.kind, hearts: s.hearts });
    if (s.hearts <= 0) {
      s.phase = 'tired';
      ev(s, 'tired');
      return;
    }
  }
  // Candy.
  for (const c of s.candies) {
    if (c.got || c.x < b.x0 - REACH || c.x > b.x1 + REACH) continue;
    if (c.h < b.y0 - REACH || c.h > b.y1 + REACH) continue;
    c.got = true;
    s.got += c.value;
    if (c.gold) s.golden++;
    ev(s, c.gold ? 'golden' : 'candy', { cx: c.x, ch: c.h });
  }
  // The flag.
  if (!s.endless && s.x >= s.level.length) {
    s.phase = 'won';
    ev(s, 'finish');
    return;
  }
  // Tidy up behind, lay out ahead.
  if (s.obstacles.length && s.obstacles[0].x < s.x - 800) s.obstacles = s.obstacles.filter((o) => o.x > s.x - 800);
  if (s.candies.length && s.candies[0].x < s.x - 800) s.candies = s.candies.filter((c) => c.x > s.x - 800);
  fill(s);
}

export const metres = (s) => Math.floor(s.x / PX_PER_M);
/** Endless score: distance, plus candy. */
export const score = (s) => metres(s) + s.got * 5;

/** Stars for a finished level: by how much of the candy you got. */
export function stars(s) {
  if (s.phase !== 'won') return 0;
  const k = s.total ? s.got / s.total : 1;
  return k >= 0.7 ? 3 : k >= 0.4 ? 2 : 1;
}

export function summary(s) {
  return { won: s.phase === 'won', stars: stars(s), got: s.got, total: s.total, golden: s.golden, bumps: s.bumps, metres: metres(s), score: score(s) };
}

// ---- A robot player (for tests and the demo) ----------------------------------------------

/**
 * Decide what a careful player would do now: jump things on the ground just
 * in time, duck the lollipops, and double-jump for golden eggs when `greedy`.
 */
export function autoplay(s, greedy = true) {
  if (s.phase !== 'run') return;
  const b = box(s);
  const next = s.obstacles.find((o) => o.x + o.w > b.x0 && !o.hit);
  let duck = false;
  if (next) {
    const dist = next.x - b.x1;
    const t = dist / Math.max(1, s.speed);
    if (next.kind === 'lolly') {
      duck = t < 0.3;
    } else if (s.h <= 0 && t < 0.16 + (next.w / s.speed) * 0.15 && t > -0.05) {
      jump(s);
    }
  }
  if (greedy && s.jumps === 1 && s.vy < 80 && s.vy > -100) {
    const egg = s.candies.find((c) => c.gold && !c.got && c.x > b.x0 && c.x - b.x1 < s.speed * 0.25);
    if (egg) jump(s);
  }
  setDuck(s, duck && s.h <= 0);
}
