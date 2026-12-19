// Dino Dash: the rules (no DOM). The baby candy dino runs along a side-on
// track. Tap to jump (tap again in the air for a double jump), hold down to
// duck. Hop the gumdrops and chocolate puddles, duck under the flying
// lollipops, and grab the candy on the way. A bump costs a heart and slows
// the dino for a moment; three bumps and it's too tired to go on (try
// again: nothing is lost). Reach the flag to win; stars for the candy.
// Endless mode just keeps going, faster and faster, for a high score.
//
// Later levels bring trickier things: gumballs that roll at you, marshmallows
// that bounce up and down (jump them low, duck them high), wide chocolate
// ponds (a long jump, or a double), and things in pairs, close together.
// And the ground itself changes: hills to run up and down, gaps to jump
// (fall in and the dino bounces back out on the far side, a heart down),
// and candy bridges up high: a second path, with the candy up top and the
// things in the way down below.
//
// The last five levels step inside paintings, and each painting bends a
// rule: melting time (Dali's soft clocks: everything slows to a glide then
// rushes, in waves), a mirror room (Kusama's dots: an upside-down dino on
// the ceiling copies you, and what hangs up there bumps it), floating rocks
// (Magritte: weak gravity, long floaty jumps over open sky), a boogie grid
// (Mondrian: the floor's blocks come and go on the beat), and a gallery
// that runs through all four, one room each.
//
// And five more after those, back outside, where the track stops going
// politely left to right: Down the Hole (a big hole drops the dino into a
// candy cave under the farm; a spring mushroom pops it back out), Flip
// Side (no jumping: tap flips gravity, and the dino runs on the ceiling),
// Round the Bend (the track turns a corner and runs up the screen, then
// along the top upside down, then down: one giant loop), Rewind Run (a bump
// sends time back a couple of seconds instead of costing a heart) and The
// Long Way Home (holes, bends and a wall where it turns right round).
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
  gumball: { w: 46, bottom: 0, top: 46, roll: 170 },   // rolls at you once it's close
  marsh: { w: 46, bottom: 0, top: 44, bob: 76, period: 1.6 }, // bounces up and down
  pond: { w: 220, bottom: 0, top: 6 },
  drip: { w: 40, bottom: 50, top: 330 },              // a candy drip hanging from a cave's roof: duck under it
});
/** A gumball starts rolling when it's this far ahead of the dino. */
export const ROLL_FROM = 1100;
/** Things that can come second in a pair (and the ones a pair can start with). */
const PAIR_FIRST = ['gumdrop', 'puddle', 'tall'];
/** The ground: hills up to this high; how steep a slope is; a bridge's height over the ground. */
export const HILL_MAX = 200;
export const SLOPE = 0.38;
export const BRIDGE_UP = 130;
/** Fall this far into a gap and the dino bounces back out (a heart down). */
export const PIT_DEPTH = 110;
/** The dino stands on ground under its back foot or its front foot (a little forgiving). */
const FOOT_BACK = 12, FOOT_FRONT = 14;
/** Paintings: the mirror ceiling's height; floaty gravity and jumps; the beat; melting time's waves. */
export const MIRROR_UP = 340;
export const FLOAT_G = 0.45, FLOAT_JUMP = 0.75;
export const BEAT = 1.2;               // seconds: a block is there for half, gone for half
export const WARP = 0.5, WARP_LEN = 3000; // time runs 1 +/- WARP, a wave every WARP_LEN px
/** The last five: Flip Side's ceiling; rewinding; caves; turns. */
export const CEIL = MIRROR_UP;
export const SNAP_EVERY = 0.1, REWIND_SECS = 2, REWIND_FRAME = 1 / 40;
export const CAVE_DEPTH = 360;   // the cave floor, below the ground above
export const ROOF = 30;          // the cave's roof: this thick, under the ground above
export const SHAFT = 320;        // the open shaft at the end of a cave, up and out
export const SPRING_V = 1520;    // the spring mushroom: right up the shaft and out
export const TURN_LEN = 600;     // a turn of the track takes this long (px)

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
  { name: 'Gumball Alley', say: 'Gumballs roll at you. Jump them!', theme: 'sunset', length: 19000, speed: [420, 570], gap: [1.0, 1.55], kinds: ['gumdrop', 'gumball', 'gumball', 'lolly'], land: { chance: 0.45, kinds: ['hill'] } },
  { name: 'Double Hops', say: 'Two at once! Double jump them.', theme: 'lolly', length: 19500, speed: [430, 580], gap: [1.0, 1.5], kinds: ['gumdrop', 'puddle', 'tall', 'lolly'], pairs: 0.45, pairGap: 0.36, second: ['gumdrop', 'gumdrop', 'lolly'], land: { chance: 0.35, kinds: ['gap'] } },
  { name: 'Bouncy Marsh', say: 'Marshmallows bounce! Watch them.', theme: 'meadow', length: 20000, speed: [430, 590], gap: [1.05, 1.55], kinds: ['marsh', 'marsh', 'gumdrop', 'gumball', 'lolly'], land: { chance: 0.3, kinds: ['bridge'] } },
  { name: 'Choc Lake', say: 'Big chocolate ponds: long jumps!', theme: 'river', length: 21000, speed: [450, 610], gap: [1.0, 1.5], kinds: ['pond', 'pond', 'tall', 'lolly', 'marsh'], pairs: 0.25, pairGap: 0.4, second: ['gumdrop', 'lolly'], land: { chance: 0.4, kinds: ['hill', 'gap'] } },
  { name: 'Starry Sprint', say: 'Everything, super fast. You got this!', theme: 'night', length: 23000, speed: [460, 630], gap: [0.95, 1.45], kinds: ['gumdrop', 'tall', 'lolly', 'gumball', 'marsh', 'pond', 'puddle'], pairs: 0.3, pairGap: 0.36, second: ['gumdrop', 'lolly'], land: { chance: 0.4, kinds: ['hill', 'gap', 'bridge'] } },
  // ---- Inside the paintings: each one bends a rule. ----
  { name: 'Melting Time', say: 'Time is melting. Slow... then fast!', art: 'melt', length: 16000, speed: [420, 520], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.3, kinds: ['hill'] } },
  { name: 'Mirror Room', say: 'A mirror dino! Watch the ceiling too.', art: 'mirror', length: 17500, speed: [420, 540], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'lolly', 'gumdrop'] },
  { name: 'Floating Rocks', say: 'Floaty jumps from rock to rock!', art: 'float', length: 17500, speed: [400, 500], gap: [1.1, 1.6], kinds: ['gumdrop', 'lolly', 'marsh'], land: { chance: 0.75, kinds: ['gap', 'gap', 'bridge'] } },
  { name: 'Boogie Grid', say: 'The floor dances! Jump when it goes.', art: 'beat', length: 18500, speed: [430, 560], gap: [1.0, 1.5], kinds: ['gumdrop', 'marsh', 'lolly', 'tall'], land: { chance: 0.6, kinds: ['gap'] } },
  {
    name: 'The Gallery', say: 'Run through four paintings!', length: 22000, speed: [440, 570], gap: [1.0, 1.5], kinds: ['gumdrop'],
    rooms: [
      { art: 'melt', to: 5500, kinds: ['gumdrop', 'tall', 'lolly'], land: { chance: 0.3, kinds: ['hill'] } },
      { art: 'mirror', to: 11000, kinds: ['gumdrop', 'tall', 'lolly'] },
      { art: 'float', to: 16500, kinds: ['gumdrop', 'lolly', 'marsh'], land: { chance: 0.7, kinds: ['gap', 'bridge'] } },
      { art: 'beat', to: Infinity, kinds: ['gumdrop', 'marsh', 'lolly'], land: { chance: 0.6, kinds: ['gap'] } },
    ],
  },
  // ---- Back outside, where the track goes all over the place. ----
  { name: 'Down the Hole', say: 'Whee! A big hole. Down we go!', theme: 'meadow', length: 18000, speed: [420, 520], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'puddle'], land: { chance: 0.4, kinds: ['cave', 'cave', 'hill'] } },
  { name: 'Flip Side', say: 'Tap to flip! Run on the ceiling!', mode: 'flip', theme: 'lolly', length: 17000, speed: [400, 500], gap: [1.1, 1.6], kinds: ['gumdrop', 'tall', 'gumdrop'] },
  {
    name: 'Round the Bend', say: 'The track goes up! And round!', theme: 'sunset', length: 18000, speed: [420, 520], gap: [1.05, 1.55], kinds: ['gumdrop', 'tall', 'lolly', 'puddle', 'gumball'],
    turns: [{ at: 3500, a: -90 }, { at: 7000, a: -180 }, { at: 10500, a: -270 }, { at: 14000, a: -360 }],
  },
  { name: 'Rewind Run', say: 'Bump something? Time goes back!', mode: 'rewind', theme: 'castle', length: 19000, speed: [450, 600], gap: [0.95, 1.45], kinds: ['gumdrop', 'tall', 'lolly', 'gumball', 'marsh', 'puddle'], pairs: 0.3, pairGap: 0.36, second: ['gumdrop', 'lolly'], land: { chance: 0.35, kinds: ['hill', 'gap'] } },
  {
    name: 'The Long Way Home', say: 'Holes, bends, and turn around!', theme: 'night', length: 21000, speed: [430, 540], gap: [1.0, 1.5], kinds: ['gumdrop', 'tall', 'lolly', 'marsh'], land: { chance: 0.3, kinds: ['cave', 'hill'] },
    turns: [{ at: 4000, a: -90 }, { at: 6500, a: 0 }, { at: 10000, back: true }, { at: 14500, a: 90 }, { at: 17000, a: 0 }],
  },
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

// ---- The paintings ----------------------------------------------------------------------------

/** The gallery room at x (or the whole level, for a one-painting level). */
export function roomAt(L, x) {
  if (!L.rooms) return L;
  return L.rooms.find((r) => x < r.to) ?? L.rooms[L.rooms.length - 1];
}
/** Which painting x is in: 'melt', 'mirror', 'float', 'beat', or null (an ordinary level). */
export const artAt = (L, x) => roomAt(L, x).art ?? null;
const smooth = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/**
 * Which way the track is going at x, for the camera: a, the angle it's
 * turned through (degrees; -90 runs up the screen), and m, 1 facing right,
 * -1 turned right round (in between while it turns).
 */
export function turnAt(L, x) {
  let a = 0, m = 1;
  for (const q of L.turns ?? []) {
    const k = smooth((x - q.at) / TURN_LEN);
    if (k <= 0) break;
    if (q.back) m *= 1 - 2 * k;
    else a += (q.a - a) * k;
  }
  return { a, m };
}

/** Which rule-bend x is in: 'flip', 'rewind', or null. */
export const modeAt = (L, x) => roomAt(L, x).mode ?? null;
/** Where Flip Side's ceiling is: [x0, x1] runs of the track. */
export function ceilingRuns(L) {
  if (!L.rooms) return L.mode === 'flip' ? [[-Infinity, Infinity]] : [];
  return L.rooms.map((r, i) => [i ? L.rooms[i - 1].to : -Infinity, r.to, r.mode]).filter((r) => r[2] === 'flip').map(([a, b]) => [a, b]);
}
/** Where the gallery's rooms start (the frames between them). */
export const roomStarts = (L) => (L.rooms ?? []).slice(0, -1).map((r) => r.to);

/** How fast time runs at the dino now: melting time swells slow and fast. */
export function timeAt(s) {
  if (artAt(s.level, s.x) !== 'melt') return 1;
  return 1 + WARP * Math.sin((2 * Math.PI * s.x) / WARP_LEN);
}
/** Gravity here (weak among the floating rocks), and how hard a jump pushes. */
export const gravityAt = (s) => (artAt(s.level, s.x) === 'float' ? GRAVITY * FLOAT_G : GRAVITY);
const jumpScale = (s) => (artAt(s.level, s.x) === 'float' ? FLOAT_JUMP : 1);

/** Is a boogie block gone right now (its gap open)? Blocks take turns on the beat. */
export function beatOpen(s, f) {
  return (((s.t / BEAT + f.off) % 1) + 1) % 1 < 0.5;
}

export function newRound(index, opts = {}) {
  const endless = index === 'endless';
  const level = endless ? ENDLESS : LEVELS[index];
  const s = {
    index, level, endless,
    x: 0, h: 0, vy: 0, jumps: 0, duck: false,
    air: false, on: null, pit: null,   // in the air; the bridge it's on; the gap it fell in
    land: [], bridges: [], gh: 0,      // the ground's ups, downs and gaps; bridges; its height where the course is laid
    speed: level.speed[0],
    hearts: HEARTS, bumpT: 0, slowT: 0, bumps: 0,
    got: 0, total: 0, golden: 0,
    obstacles: [], candies: [],
    nextX: START_CLEAR, made: 0,
    flip: false, rewinds: 0, rewoundAt: [], snaps: [], snapT: 0, rewinding: null, turned: 0,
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
    const r = s.rand;
    const R = roomAt(L, s.nextX);
    // A turn coming up: a clear run round the corner.
    const turn = (L.turns ?? []).find((q) => s.nextX > q.at - 300 && s.nextX < q.at + TURN_LEN + 200);
    if (turn) { s.nextX = turn.at + TURN_LEN + 200; continue; }
    const kind = (R.kinds ?? L.kinds)[Math.floor(r() * (R.kinds ?? L.kinds).length)];
    const K = KINDS[kind];
    let x = s.nextX;
    const v = speedAt(L, x);
    // A gumball comes at you, so it starts further off (the same time to get ready).
    if (K.roll) x += (s.lastGap ?? 0) * K.roll / v;
    let end = place(s, kind, x, v);
    // Sometimes a second thing right after it: a pair.
    let paired = false;
    if (L.pairs && PAIR_FIRST.includes(kind) && r() < L.pairs) {
      const kind2 = L.second[Math.floor(r() * L.second.length)];
      end = place(s, kind2, end + L.pairGap * v, v, true);
      paired = true;
    }
    s.made++;
    // Sometimes a golden egg, up high: it takes a double jump.
    const mode = modeAt(L, x);
    if (s.made % 7 === 4 && kind !== 'lolly' && !K.roll && !paired && (!mode || mode === 'rewind')) addCandy(s, x + K.w / 2 + v * 0.05, s.gh + 270, true);
    const gap = (L.gap[0] + r() * (L.gap[1] - L.gap[0])) * v;
    s.lastGap = gap;
    // Sometimes the ground changes between things: a hill, a gap, a bridge.
    // (Floaty jumps carry a long way: more room before a gap among the floating rocks.)
    const from = end + gap * (artAt(L, end) === 'float' ? 1.5 : 0.6);
    const land = L.rooms ? R.land : L.land;
    if (land && r() < land.chance && from + 1500 < L.length) {
      let what = land.kinds[Math.floor(r() * land.kinds.length)];
      // (a cave needs room to come out again before the flag)
      if (what === 'cave' && from + v * 8 + 600 > L.length) what = 'hill';
      s.nextX = feature(s, what, from, v) + gap * 0.85;
      continue;
    }
    // Sometimes a row of candy on the ground between things.
    if (r() < 0.5 && gap > 360 && mode !== 'flip') {
      const at = end + gap * 0.45;
      for (let i = 0; i < 3; i++) addCandy(s, at + i * 44, s.gh + 16);
    }
    s.nextX = end + gap;
  }
}

/** Lay a hill, a gap or a bridge from x. Returns where it ends. */
function feature(s, what, x, v) {
  const r = s.rand;
  if (what === 'hill') {
    const up = s.gh < 40 ? true : s.gh > HILL_MAX - 50 ? false : r() < 0.5;
    const rise = Math.min(up ? HILL_MAX - s.gh : s.gh, 60 + r() * 50) * (up ? 1 : -1);
    const len = Math.abs(rise) / SLOPE;
    s.land.push({ x0: x, x1: x + len, h0: s.gh, h1: s.gh + rise });
    s.gh += rise;
    // Candy along the slope.
    for (let i = 1; i < 4; i++) addCandy(s, x + (len * i) / 4, s.gh - rise + (rise * i) / 4 + 18);
    return x + len;
  }
  if (what === 'gap') {
    const art = artAt(s.level, x);
    // Among the floating rocks the gaps are wide open sky (the jumps are floaty).
    const w = v * (art === 'float' ? 0.6 + r() * 0.2 : 0.3 + r() * 0.12);
    const f = { x0: x, x1: x + w, h0: s.gh, h1: s.gh, gap: true };
    // On the boogie grid a gap is a block that comes and goes (every other one off the beat).
    if (art === 'beat') { f.beat = true; f.off = (s.made % 2) * 0.5; }
    s.land.push(f);
    // A little arc of candy shows where to jump (a higher, longer one for a floaty jump).
    const fl = art === 'float' ? 1.6 : 1;
    for (let i = -1; i <= 1; i++) addCandy(s, x + w / 2 + i * 40 * fl, s.gh + 110 * fl - i * i * 14);
    return x + w;
  }
  if (what === 'cave') {
    // A big hole (too wide to jump), into a candy cave; a spring mushroom at the far end, up a shaft and out.
    const hole = v * 1.7, len = v * (6.5 + r() * 1.5);
    const h0 = s.gh, floor = h0 - CAVE_DEPTH;
    const f = { x0: x, x1: x + len, h0, h1: h0, cave: true, floor, roof0: x + hole, roof1: x + len - SHAFT };
    s.land.push(f);
    // Candy on the way down.
    for (const q of [0.25, 0.4, 0.55]) addCandy(s, x + v * q, h0 - 1300 * q * q + 20);
    // Inside: things to jump, and drips from the roof to duck.
    s.gh = floor;
    let cx = x + hole + v * 0.7, n = r() < 0.5 ? 1 : 0;
    while (cx < f.roof1 - v * 0.7) {
      const kind = n % 2 ? 'drip' : r() < 0.3 ? 'tall' : 'gumdrop';
      cx = place(s, kind, cx, v) + v * (1.1 + r() * 0.4);
      n++;
    }
    s.gh = h0;
    // Candy up the shaft, where the spring sends you.
    const sx = f.roof1 + 40;
    for (const q of [0.12, 0.24, 0.36]) addCandy(s, sx + v * q, floor + SPRING_V * q - 1300 * q * q + 30);
    return x + len;
  }
  // A bridge: the high road (candy all along it) over the low road (a thing in the way).
  const len = v * (1.5 + r() * 0.6);
  const h = s.gh + BRIDGE_UP;
  s.bridges.push({ x0: x, x1: x + len, h });
  // (A floaty jump up onto a floating rock comes down well along it: candy from there.)
  const land = artAt(s.level, x) === 'float' ? v * 0.9 : 0;
  for (let cx = x + 50 + land; cx < x + len - 30; cx += 46) addCandy(s, cx, h + 22);
  place(s, r() < 0.5 ? 'gumdrop' : 'tall', x + len * 0.5, v, false, true);
  return x + len;
}

/** The ground's height at x (null over a gap). */
export function groundAt(s, x) {
  for (let i = s.land.length - 1; i >= 0; i--) {
    const f = s.land[i];
    if (f.x0 > x) continue;
    if (x < f.x1) {
      if (f.gap) return f.beat && !beatOpen(s, f) ? f.h0 : null;
      if (f.cave) return f.floor;
      return f.h0 + ((f.h1 - f.h0) * (x - f.x0)) / (f.x1 - f.x0);
    }
    return f.h1;
  }
  return 0;
}
/** The cave at x, if there is one. */
export const caveAt = (s, x) => s.land.find((f) => f.cave && f.x0 <= x && x < f.x1) ?? null;
/** A cave's roof over x (its underside), if any. */
export function ceilAt(s, x) {
  const f = caveAt(s, x);
  return f && x >= f.roof0 && x < f.roof1 ? f.h0 - ROOF : null;
}
/** The gap at x, if there is one. */
export const gapAt = (s, x) => s.land.find((f) => f.gap && f.x0 <= x && x < f.x1) ?? null;

/** The ground under the dino's feet at x (back or front foot), or null over a gap. */
export function standAt(s, x) {
  const a = groundAt(s, x - FOOT_BACK), b = groundAt(s, x + FOOT_FRONT);
  if (a == null) return b;
  if (b == null) return a;
  return Math.max(a, b);
}

/** Put one thing at x (and its candy). Returns where it ends. */
function place(s, kind, x, v, pair = false, under = false) {
  const K = KINDS[kind];
  const base = s.gh;
  const o = { kind, x, w: K.w, bottom: K.bottom, top: K.top, base, hit: false };
  // In the mirror room, half the things hang from the ceiling, in the mirror dino's way.
  if (artAt(s.level, x) === 'mirror' && !under && s.rand() < 0.5) o.sky = true;
  if (pair) o.pair = true;
  if (under) o.under = true;
  const mode = modeAt(s.level, x);
  // Flip Side: half of them hang from the ceiling.
  if (mode === 'flip' && s.rand() < 0.5) o.ceil = true;
  if (K.roll) {
    o.roll = K.roll; o.spin = 0;
    // It starts rolling ROLL_FROM ahead of the dino and meets it about here.
    o.meet = x - K.roll * Math.max(0, ROLL_FROM - 60) / (v + K.roll);
  }
  if (K.bob) o.phase = (x * 0.0137) % 1;
  s.obstacles.push(o);
  // Candy: an arc over jumps, a low row under a lollipop.
  if (mode === 'flip') {
    // On the other side from it: flip away and you grab it.
    for (let i = 0; i < 3; i++) addCandy(s, x + K.w / 2 + (i - 1) * 40, o.ceil ? base + 16 : CEIL - 16);
  } else if (kind === 'lolly' || kind === 'drip') {
    for (let i = -1; i <= 1; i++) addCandy(s, x + K.w / 2 + i * 34, base + 14);
  } else if (kind === 'marsh') {
    // Over it or under it, you land on a row of candy just after.
    for (let i = 0; i < 4; i++) addCandy(s, x + K.w + 150 + i * 40, base + 16);
  } else if (!pair && !under) {
    // Floaty jumps (among the floating rocks) go higher and further, and top out further on.
    const fl = artAt(s.level, x) === 'float' ? 1.6 : 1;
    const mid = (o.meet ?? x) + K.w / 2 + (fl > 1 ? v * 0.3 : 0);
    const up = (kind === 'tall' ? 150 : kind === 'pond' ? 130 : 120) * fl;
    // Faster running makes a longer, flatter jump: spread the candy to match.
    const step = (kind === 'pond' ? 40 : 34) * Math.max(1, v / 460) * fl;
    for (let i = -2; i <= 2; i++) addCandy(s, mid + i * step, base + up - i * i * 9);
  }
  return x + K.w;
}

const ev = (s, type, extra = {}) => s.events.push({ type, x: s.x, h: s.h, ...extra });
export const takeEvents = (s) => s.events.splice(0);

/** Tap: jump, or a double jump in the air. */
export function jump(s) {
  if (s.phase !== 'run' || s.rewinding) return false;
  const mode = modeAt(s.level, s.x);
  if (mode === 'flip') return flip(s);
  if (!s.air) {
    s.vy = JUMP_V * jumpScale(s); s.jumps = 1; s.duck = false; s.air = true; s.on = null;
    ev(s, 'jump');
    return true;
  }
  if (s.jumps < 2) {
    s.vy = DOUBLE_V * jumpScale(s); s.jumps = 2; s.duck = false;
    ev(s, 'jump2');
    return true;
  }
  return false;
}

/** Flip Side: gravity turns over (up to the ceiling, or back down). Any time, even mid-flip. */
function flip(s) {
  s.flip = !s.flip;
  s.air = true; s.on = null; s.duck = false; s.jumps = 1;
  s.vy = s.flip ? 120 : -120;
  ev(s, 'flip', { up: s.flip });
  return true;
}

// ---- Rewind Run: a little history to go back through ----
const SNAP_KEYS = ['x', 'h', 'vy', 'jumps', 'duck', 'air', 'on', 'pit', 'speed', 'got', 'total', 'golden', 'obstacles', 'candies', 'nextX', 'made', 'lastGap', 'gh', 'land', 'bridges', 't', 'slowT', 'flip', 'turned'];
function snapshot(s) {
  const o = {};
  for (const k of SNAP_KEYS) o[k] = s[k];
  return structuredClone(o);
}
// (Each thing sends you back once: the same one again lets you through.)
const canRewind = (s) => s.snaps.length > 0 && !s.rewoundAt.some((x) => Math.abs(s.x - x) < 300);
function startRewind(s) {
  s.rewoundAt.push(s.x);
  const n = Math.round(REWIND_SECS / SNAP_EVERY);
  s.rewinding = { frames: s.snaps.slice(-n).reverse(), acc: 0 };
  s.snaps = [];
  s.rewinds++;
  ev(s, 'rewind', { rewinds: s.rewinds });
}

/** A bump: a heart down (Rewind Run: back in time instead). Returns true if the dino's too tired to go on. */
function hurt(s, kind, extra = {}) {
  if (modeAt(s.level, s.x) === 'rewind') {
    // Back in time for another go; bump the same thing again and it lets you through.
    if (canRewind(s)) { startRewind(s); return false; }
    s.bumpT = BUMP_SECS;
    ev(s, 'through', { kind });
    return false;
  }
  s.hearts--; s.bumps++;
  s.bumpT = BUMP_SECS; s.slowT = SLOW_SECS;
  ev(s, 'bump', { kind, hearts: s.hearts, mode: modeAt(s.level, s.x), ...extra });
  if (s.hearts <= 0) { s.phase = 'tired'; ev(s, 'tired'); return true; }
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
  const tall = s.duck && !s.air && !s.flip ? DINO.low : DINO.tall;
  return { x0: s.x - DINO.back, x1: s.x + DINO.front, y0: s.h, y1: s.h + tall };
}

const overlaps = (b, o) => b.x1 > o.x && b.x0 < o.x + o.w && (o.ceil
  ? b.y1 > CEIL - o.top && b.y0 < CEIL - o.bottom
  : b.y1 > (o.base ?? 0) + o.bottom && b.y0 < (o.base ?? 0) + o.top);

function landOn(s, h, bridge = null) {
  s.h = h; s.vy = 0; s.jumps = 0; s.air = false; s.on = bridge;
  ev(s, 'land');
}

export function step(s, dt) {
  if (s.phase !== 'run') return;
  if (s.rewinding) {
    // Going back in time: the frames play backwards, quickly.
    const R = s.rewinding;
    R.acc += dt;
    while (R.acc >= REWIND_FRAME && R.frames.length) { R.acc -= REWIND_FRAME; Object.assign(s, R.frames.shift()); }
    if (!R.frames.length) {
      s.rewinding = null;
      s.bumpT = BUMP_SECS; s.slowT = SLOW_SECS;
      ev(s, 'rewound');
    }
    return;
  }
  dt *= timeAt(s);
  const mode = modeAt(s.level, s.x);
  if (mode === 'rewind') {
    s.snapT += dt;
    if (s.snapT >= SNAP_EVERY) { s.snapT = 0; s.snaps.push(snapshot(s)); if (s.snaps.length > 30) s.snaps.shift(); }
  } else if (s.snaps.length) s.snaps = [];
  // Out of Flip Side's room: gravity's back to normal.
  if (s.flip && mode !== 'flip') { s.flip = false; s.air = true; s.vy = 0; }      // melting time: the whole world slows and rushes together
  s.t += dt;
  const base = speedAt(s.level, s.x);
  const slow = s.slowT > 0 ? SLOW_TO + (1 - SLOW_TO) * (1 - s.slowT / SLOW_SECS) : 1;
  s.speed = base * slow;
  const wasH = s.h;
  s.x += s.speed * dt;
  // In a gap: the far wall stops you.
  if (s.pit && s.x + FOOT_FRONT > s.pit.x1) s.x = s.pit.x1 - FOOT_FRONT;
  // Running along: follow the ground (or the bridge), or step off into the air.
  if (!s.air && s.flip) s.h = CEIL - DINO.tall;
  else if (!s.air) {
    if (s.on) {
      if (s.x - FOOT_BACK > s.on.x1 || s.x + FOOT_FRONT < s.on.x0) { s.on = null; s.air = true; s.vy = 0; s.jumps = 1; } else s.h = s.on.h;
    } else {
      const g = standAt(s, s.x);
      if (g == null || g < s.h - 12) {
        s.air = true; s.vy = 0; s.jumps = 1;
        const f = caveAt(s, s.x + FOOT_FRONT);
        if (f && s.h > f.floor + 100) ev(s, 'hole');
      } else s.h = g;
      // The spring mushroom at the end of a cave: boing, up the shaft and out.
      const f = caveAt(s, s.x);
      if (!s.air && f && s.x >= f.roof1 + 40 && s.h <= f.floor + 1) {
        s.vy = SPRING_V; s.air = true; s.jumps = 2; s.duck = false;
        ev(s, 'spring');
      }
    }
  }
  // Up and down.
  if (s.air && s.flip) {
    // Falling up, to the ceiling.
    s.vy += gravityAt(s) * dt;
    s.h += s.vy * dt;
    if (s.h + DINO.tall >= CEIL) { s.h = CEIL - DINO.tall; s.vy = 0; s.jumps = 0; s.air = false; ev(s, 'land', { ceil: true }); }
  } else if (s.air) {
    s.vy -= gravityAt(s) * (s.duck && s.vy < 200 ? FAST_FALL : 1) * dt;
    s.h += s.vy * dt;
    // A cave's roof: bonk, softly, and down again.
    const c = ceilAt(s, s.x);
    if (c != null && s.h < c && s.h + DINO.tall > c) { s.h = c - DINO.tall; if (s.vy > 0) s.vy = 0; }
    // Land on a bridge (from above: you can jump up through one).
    if (s.vy <= 0 && !s.pit) {
      for (const p of s.bridges) {
        if (s.x + FOOT_FRONT >= p.x0 && s.x - FOOT_BACK <= p.x1 && wasH >= p.h - 1 && s.h <= p.h) { landOn(s, p.h, p); break; }
      }
    }
    if (s.air && !s.pit) {
      const g = standAt(s, s.x);
      if (g != null && s.h <= g) {
        // Well below the edge of a gap: in it. (Anywhere else, a big
        // step can't drop the dino through the ground: it just lands.)
        const pit = s.h < g - 30 ? gapAt(s, s.x) ?? gapAt(s, s.x - FOOT_BACK) ?? gapAt(s, s.x + FOOT_FRONT) : null;
        if (pit) s.pit = pit;
        else if (s.vy <= 0) landOn(s, g);
        else s.h = g;
      } else if (g == null && s.h < (gapAt(s, s.x)?.h0 ?? -Infinity) - 30) {
        s.pit = gapAt(s, s.x);
      }
    }
    if (s.pit && s.h < s.pit.h0 - PIT_DEPTH) {
      // Fell in! Boing: back out on the far side, a heart down.
      if (mode === 'rewind' && canRewind(s)) { startRewind(s); return; }
      const pit = s.pit;
      s.pit = null;
      s.x = pit.x1 + 30;
      landOn(s, groundAt(s, s.x) ?? pit.h1);
      if (mode === 'rewind') ev(s, 'through', { kind: 'gap' });
      if (mode !== 'rewind' && s.bumpT <= 0 && hurt(s, 'gap', { art: artAt(s.level, pit.x0) })) return;
    }
  }
  s.bumpT = Math.max(0, s.bumpT - dt);
  s.slowT = Math.max(0, s.slowT - dt);
  // A turn of the track coming up.
  const turn = s.level.turns?.[s.turned];
  if (turn && s.x >= turn.at - 150) { s.turned++; ev(s, 'turn', { back: !!turn.back, a: turn.a ?? null }); }
  moveThings(s, dt);
  const b = box(s);
  // Bumps.
  for (const o of s.obstacles) {
    if (o.hit || o.x > b.x1 || o.x + o.w < b.x0) continue;
    if (!overlaps(b, o)) continue;
    if (s.bumpT > 0) { o.hit = true; continue; }
    o.hit = true;
    if (hurt(s, o.kind, { sky: !!o.sky, art: artAt(s.level, o.x) })) return;
    if (s.rewinding) return;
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
  while (s.land.length > 1 && s.land[1].x1 < s.x - 1500) s.land.shift();
  if (s.bridges.length && s.bridges[0].x1 < s.x - 1500) s.bridges.shift();
  fill(s);
}

/** Gumballs roll at the dino once they're close; marshmallows bounce. */
function moveThings(s, dt) {
  for (const o of s.obstacles) {
    if (o.roll && !o.hit && !o.stopped && o.x - s.x < ROLL_FROM) {
      if (!o.rolling) { o.rolling = true; ev(s, 'roll', { ox: o.x }); }
      const nx = o.x - o.roll * dt;
      // It stops at the edge of its bit of flat ground (a slope or a gap).
      const g = groundAt(s, nx);
      if (g == null || Math.abs(g - o.base) > 1) { o.stopped = true; o.rolling = false; continue; }
      o.x = nx;
      o.spin += (o.roll * dt) / (o.w / 2);
    } else if (o.roll && o.hit && !o.stopped) {
      o.x -= o.roll * 0.5 * dt;
      o.spin += (o.roll * 0.5 * dt) / (o.w / 2);
    }
    if (o.phase != null) {
      const K = KINDS[o.kind];
      o.bottom = marshLift(o, s.t);
      o.top = o.bottom + K.top;
    }
  }
}

/** How high a bouncing marshmallow is at time t (0 on the ground, up to its bob). */
export function marshLift(o, t) {
  const K = KINDS[o.kind];
  const k = ((t / K.period + o.phase) % 1 + 1) % 1;
  // Up and down like a ball: quick at the bottom, floaty at the top.
  return K.bob * 4 * k * (1 - k);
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
  if (s.phase !== 'run' || s.rewinding) return;
  const b = box(s);
  const mode = modeAt(s.level, s.x);
  if (mode === 'flip') {
    // Flip away from whatever is coming on this side.
    const next = s.obstacles.find((o) => !o.hit && o.x + o.w > b.x0);
    if (next && !!next.ceil === s.flip && (next.x - b.x1) / s.speed < 0.45) jump(s);
    setDuck(s, false);
    return;
  }
  // Things it could bump (not the ones down under a bridge it's on).
  const ahead = s.obstacles.filter((o) => o.x + o.w > b.x0 && !o.hit && !(s.on && o.base + o.top < s.on.h));
  const next = ahead[0];
  // When will it reach us? (A rolling gumball closes in faster.)
  const when = (o) => (o.x - b.x1) / Math.max(1, s.speed + (o.roll && !o.stopped && (o.rolling || o.x - s.x < ROLL_FROM + 40) ? o.roll : 0));
  let duck = false;
  if (next) {
    const t = when(next);
    if (next.kind === 'lolly' || next.kind === 'drip') {
      duck = t < 0.42;
    } else if (next.kind === 'marsh') {
      // High while it goes by? Duck under. Low? Jump it, a bit early.
      const t1 = t + (next.w + DINO.back + DINO.front) / s.speed;
      let low = Infinity;
      for (let k = 0; k <= 8; k++) low = Math.min(low, marshLift(next, s.t + t + ((t1 - t) * k) / 8));
      if (low > DINO.low + 6) duck = t < 0.42;
      else if (!s.air && t < 0.24 && t > -0.05) jump(s);
    } else if (!s.air && t < (next.kind === 'pond' ? 0.08 : 0.16 + (next.w / s.speed) * 0.15) && t > -0.05) {
      jump(s);
    }
  }
  // Gaps: jump at the edge. Bridges: hop up for the candy.
  if (!s.air && !s.on) {
    const gap = s.land.find((f) => f.gap && f.x1 > s.x);
    if (gap) { const t = (gap.x0 - (s.x + FOOT_FRONT)) / s.speed; if (t < 0.05 && t > -0.12) jump(s); }
    if (greedy) {
      const br = s.bridges.find((p) => p.x1 > s.x + 200 && p.x0 > s.x - 40);
      if (br) { const t = (br.x0 - s.x) / s.speed; if (t < 0.24 && t > -0.1) jump(s); }
    }
  }
  if (s.air && s.jumps === 1) {
    // Where will we come down? On something, in a gap, or under a marshmallow? Jump again.
    const floor = s.on?.h ?? standAt(s, s.x) ?? s.h - 200;
    const above = Math.max(0, s.h - floor);
    const g = gravityAt(s);
    const tl = (s.vy + Math.sqrt(s.vy * s.vy + 2 * g * above)) / g;
    const xl = s.x + s.speed * tl;
    let risky = ahead.some((o) => {
      if (o.kind === 'lolly') return false;
      const tt = when(o);
      if (o.kind === 'marsh') return tt < 0.35 && s.vy < 400;
      return tt < tl + 0.04 && tt + (o.w + DINO.back + DINO.front) / s.speed > tl - 0.02 && s.vy < 250;
    });
    const landBr = s.bridges.some((p) => xl + FOOT_FRONT >= p.x0 && xl - FOOT_BACK <= p.x1 && s.h >= p.h - 10);
    if (!landBr && s.vy < 250 && standAt(s, xl) == null) risky = true;
    if (s.pit) risky = true;
    if (risky) jump(s);
  }
  if (greedy && s.jumps === 1 && s.vy < 80 && s.vy > -100) {
    const egg = s.candies.find((c) => c.gold && !c.got && c.x > b.x0 && c.x - b.x1 < s.speed * 0.25);
    if (egg) jump(s);
  }
  setDuck(s, duck);
}
