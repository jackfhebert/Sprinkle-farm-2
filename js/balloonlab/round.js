// Balloon Pop: the rules (no DOM). A balloon-popping game for the Runaway
// Balloons: they've grabbed the farm's candy and are bouncing off with it.
// The farmer walks along the ground and fires a licorice lace straight up.
// A balloon it touches pops and splits into two smaller ones; the smallest
// pop for good and drop their candy, which the farmer can catch.
//
// - No losing: a balloon bump just makes the farmer dizzy for a moment (and
//   safe for a moment after). Stars count bumps: none for 3, up to 3 for 2.
// - Later levels: shelves (balloons bounce on them, laces stop under them),
//   two laces at once, moon gravity, wind, a sticky lace that hangs from the
//   sky for a moment, floaty balloons that drift in straight lines, a swarm
//   of tiny ones, and a rainbow balloon that stops the rest for a while.
//
// World units: W wide (narrower on a phone held upright: newRound's width),
// H high, y up from the ground (y = 0).

export const W = 800;
export const H = 480;
export const G = 600;                       // gravity, units/s²
export const RADIUS = [12, 19, 28, 40];     // by size, smallest first
const BOUNCE = [130, 190, 260, 320];        // how high each size bounces
export const FARMER = { w: 34, h: 50, speed: 300 };
export const LACE_SPEED = 720;
const STICK_TIME = 1.6;                     // sticky laces hang this long
const DIZZY = 1.1, SAFE = 2.4;              // after a bump
const FREEZE = 4;                           // a rainbow balloon stops the rest this long
const CANDY_FALL = 260;

/**
 * The levels. balloons: [size, x, dir, opts?]. shelves: [x, y, w]. shots:
 * laces at once. grav: gravity scale. wind: sideways push on balloons.
 * sticky: laces hang from the sky. speed: sideways speed scale.
 * say: the first tip. blurb: the level list's line.
 */
export const LEVELS = Object.freeze([
  { name: 'First Pop', balloons: [[1, 400, 1]], say: 'Tap under the balloon to pop it!', blurb: 'One little balloon.' },
  { name: 'Big Balloon', balloons: [[2, 300, 1]], say: 'Big balloons split in two!', blurb: 'It splits when it pops.' },
  { name: 'Two Balloons', balloons: [[2, 220, 1], [2, 580, -1]], say: 'Two at once!', blurb: 'Two big balloons.' },
  { name: 'Giant Balloon', balloons: [[3, 400, 1]], say: 'A giant! Keep popping!', blurb: 'A giant balloon.' },
  { name: 'Shelves', balloons: [[3, 200, 1]], shelves: [[400, 230, 180]], say: 'Your lace stops under shelves.', blurb: 'A shelf in the way.' },
  { name: 'Balloon Party', balloons: [[3, 250, 1], [1, 560, -1], [1, 680, -1]], say: 'Lots of balloons!', blurb: 'A whole party.' },
  { name: 'Double Lace', balloons: [[2, 160, 1], [2, 400, -1], [2, 640, 1]], shots: 2, say: 'Now you can fire two laces!', blurb: 'Two laces at once.' },
  { name: 'Big Bunch', balloons: [[3, 220, 1], [3, 580, -1]], shots: 2, shelves: [[150, 260, 120], [650, 260, 120]], say: 'Two giants and two shelves!', blurb: 'Two giant balloons.' },
  // ---- Strange skies ----
  { name: 'Moon Balloons', balloons: [[3, 300, 1], [2, 600, -1]], grav: 0.4, say: 'Floaty moon balloons!', blurb: 'Slow, floaty bounces.' },
  { name: 'Windy Day', balloons: [[3, 200, 1], [2, 600, 1]], wind: 70, say: 'The wind blows them about!', blurb: 'Wind pushes them.' },
  { name: 'Sticky Lace', balloons: [[3, 200, 1], [3, 600, -1]], sticky: true, say: 'Your lace sticks to the sky!', blurb: 'Laces hang for a bit.' },
  { name: 'Floaty Bubbles', balloons: [[3, 300, 1, { drift: true }], [2, 600, -1, { drift: true }]], say: 'These drift in straight lines!', blurb: 'They drift, not bounce.' },
  { name: 'Tiny Swarm', balloons: [[0, 100, 1], [0, 180, -1], [0, 260, 1], [0, 340, -1], [0, 460, 1], [0, 540, -1], [0, 620, 1], [0, 700, -1]], shots: 2, speed: 1.4, say: 'Lots of tiny fast ones!', blurb: 'Eight tiny balloons.' },
  { name: 'Rainbow Balloon', balloons: [[3, 200, 1], [3, 600, -1], [1, 400, 1, { rainbow: true }]], shots: 2, say: 'Pop the rainbow one to stop them all!', blurb: 'A rainbow freezes them.' },
  { name: 'Balloon Parade', balloons: [[3, 150, 1], [3, 650, -1], [2, 400, 1, { drift: true }], [1, 300, -1, { rainbow: true }]], shots: 2, wind: 30, shelves: [[400, 280, 160]], say: 'The great balloon parade!', blurb: 'Everything at once!' },
]);

// ---- Helpers ---------------------------------------------------------------------------------------

function rand(s) {
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const grav = (s) => G * (s.level.grav ?? 1);
const bounceV = (s, size) => Math.sqrt(2 * grav(s) * BOUNCE[size]);
const hsp = (s) => 95 * (s.level.speed ?? 1);
let nextId = 1;

function balloon(s, size, x, y, dir, opts = {}) {
  const drift = !!opts.drift;
  return {
    id: nextId++, size, x, y,
    vx: dir * hsp(s) * (drift ? 1.1 : 1),
    vy: drift ? hsp(s) * 1.1 * (opts.up === false ? -1 : 1) : (opts.vy ?? 0),
    drift, rainbow: !!opts.rainbow,
    candy: opts.candy ?? Math.floor(rand(s) * 6),
  };
}

// ---- A new round ------------------------------------------------------------------------------------

export function newRound(levelIndex = 0, seed = 1, width = W) {
  const index = Math.max(0, Math.min(LEVELS.length - 1, levelIndex | 0));
  const level = LEVELS[index];
  const w = Math.max(480, Math.min(W, width));
  const sx = w / W; // the level is laid out for the full width; squeeze it to fit
  const s = {
    index, level, w, seed: (seed * 7919 + index * 104729 + 3) | 0,
    phase: 'play', t: 0,
    farmer: { x: w / 2, dir: 1, dizzy: 0, safe: 1.2, walk: 0 },
    input: { move: 0, target: null, fire: false },
    laces: [], balloons: [], candies: [],
    shelves: (level.shelves ?? []).map(([x, y, sw]) => ({ x: (x - sw / 2) * sx, y, w: sw * sx, h: 18 })),
    freeze: 0,
    bumps: 0, popped: 0, caught: 0, dropped: 0,
    stars: 0, events: [],
  };
  for (const [size, x, dir, opts] of level.balloons) {
    const b = balloon(s, size, (x + (rand(s) - 0.5) * 60) * sx, 0, dir, opts);
    // start up in the sky, about to fall
    b.y = b.drift ? H * 0.6 : Math.min(H - RADIUS[size] - 10, BOUNCE[size] + 60);
    s.balloons.push(b);
  }
  s.total = countPops(s);
  return s;
}

/** How many pops it takes to clear these balloons (each size k takes 2^(k+1) - 1). */
function countPops(s) {
  return s.balloons.reduce((n, b) => n + (2 ** (b.size + 1) - 1), 0);
}
export const progress = (s) => (s.total ? s.popped / s.total : 1);
export const starsFor = (bumps) => (bumps === 0 ? 3 : bumps <= 3 ? 2 : 1);

// ---- Playing ----------------------------------------------------------------------------------------

/** Fire a lace from the farmer, if there's one to spare. */
export function fire(s) {
  if (s.phase !== 'play' || s.farmer.dizzy > 0) return false;
  if (s.laces.length >= (s.level.shots ?? 1)) return false;
  const x = s.farmer.x;
  s.laces.push({ x, y: FARMER.h * 0.8, stuck: 0 });
  s.events.push({ type: 'fire', x });
  return true;
}

/** The lowest shelf over x above y (or the sky). */
function roofAt(s, x, y) {
  let top = H;
  for (const sh of s.shelves) if (x >= sh.x && x <= sh.x + sh.w && sh.y >= y && sh.y < top) top = sh.y;
  return top;
}

export function step(s, dt) {
  dt = Math.max(0, Math.min(0.05, dt || 0));
  s.t += dt;
  if (s.phase === 'done') return;
  moveFarmer(s, dt);
  moveLaces(s, dt);
  if (s.freeze > 0) s.freeze = Math.max(0, s.freeze - dt);
  else for (const b of s.balloons) moveBalloon(s, b, dt);
  hitBalloons(s);
  bumpFarmer(s);
  moveCandies(s, dt);
  if (!s.balloons.length && !s.candies.length) finish(s);
}

function moveFarmer(s, dt) {
  const f = s.farmer, inp = s.input;
  f.safe = Math.max(0, f.safe - dt);
  if (f.dizzy > 0) { f.dizzy = Math.max(0, f.dizzy - dt); return; }
  let dir = inp.move;
  if (!dir && inp.target != null) {
    const dx = inp.target - f.x;
    if (Math.abs(dx) <= FARMER.speed * dt) {
      f.x = inp.target;
      inp.target = null;
      if (inp.fire) { inp.fire = false; fire(s); }
    } else dir = Math.sign(dx);
  }
  if (dir) {
    f.x = Math.max(FARMER.w / 2, Math.min(s.w - FARMER.w / 2, f.x + dir * FARMER.speed * dt));
    f.dir = dir;
    f.walk += dt;
  }
}

function moveLaces(s, dt) {
  for (const l of s.laces) {
    if (l.stuck > 0) { l.stuck -= dt; continue; }
    l.y += LACE_SPEED * dt;
    const roof = roofAt(s, l.x, FARMER.h * 0.8);
    if (l.y >= roof) {
      l.y = roof;
      if (s.level.sticky) l.stuck = STICK_TIME; else l.done = true;
    }
  }
  s.laces = s.laces.filter((l) => !l.done && !(l.stuck < 0));
}

function moveBalloon(s, b, dt) {
  const r = RADIUS[b.size];
  const px = b.x, py = b.y;
  if (!b.drift) b.vy -= grav(s) * dt;
  if (s.level.wind) b.vx = Math.max(-hsp(s) * 2.2, Math.min(hsp(s) * 2.2, b.vx + s.level.wind * dt));
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  // walls
  if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); }
  if (b.x > s.w - r) { b.x = s.w - r; b.vx = -Math.abs(b.vx); }
  // ground: a bouncy balloon always bounces back to its own height
  if (b.y < r) { b.y = r; b.vy = b.drift ? Math.abs(b.vy) : bounceV(s, b.size); }
  if (b.y > H - r) { b.y = H - r; b.vy = -Math.abs(b.vy); }
  // shelves
  for (const sh of s.shelves) {
    const cx = Math.max(sh.x, Math.min(sh.x + sh.w, b.x));
    const cy = Math.max(sh.y, Math.min(sh.y + sh.h, b.y));
    if ((b.x - cx) ** 2 + (b.y - cy) ** 2 >= r * r) continue;
    if (py - r >= sh.y + sh.h - 2) { b.y = sh.y + sh.h + r; b.vy = b.drift ? Math.abs(b.vy) : bounceV(s, b.size) * 0.8; }
    else if (py + r <= sh.y + 2) { b.y = sh.y - r; b.vy = -Math.abs(b.vy); }
    else { b.x = px; b.vx = -b.vx; }
  }
}

function hitBalloons(s) {
  const out = [];
  for (const b of s.balloons) {
    const r = RADIUS[b.size];
    const lace = s.laces.find((l) => Math.abs(b.x - l.x) < r + 3 && b.y - r < l.y);
    if (!lace) { out.push(b); continue; }
    lace.done = true;
    s.popped++;
    s.events.push({ type: 'pop', x: b.x, y: b.y, size: b.size, rainbow: b.rainbow, candy: b.candy });
    if (b.rainbow) { s.freeze = FREEZE; s.events.push({ type: 'freeze' }); }
    if (b.size > 0) {
      const kick = b.drift ? undefined : Math.max(b.vy, bounceV(s, b.size - 1) * 0.55);
      for (const dir of [-1, 1]) {
        out.push(balloon(s, b.size - 1, b.x + dir * r * 0.4, b.y, dir, { drift: b.drift, vy: kick, up: dir > 0, candy: b.candy }));
      }
    } else {
      s.candies.push({ x: b.x, y: b.y, kind: b.candy, vy: 60, t: 0 });
      s.dropped++;
    }
  }
  s.balloons = out;
  s.laces = s.laces.filter((l) => !l.done);
}

function bumpFarmer(s) {
  const f = s.farmer;
  if (f.safe > 0 || s.freeze > 0) return;
  const left = f.x - FARMER.w / 2, right = f.x + FARMER.w / 2;
  for (const b of s.balloons) {
    const r = RADIUS[b.size] * 0.85; // a little forgiving
    const cx = Math.max(left, Math.min(right, b.x)), cy = Math.max(0, Math.min(FARMER.h, b.y));
    if ((b.x - cx) ** 2 + (b.y - cy) ** 2 < r * r) {
      s.bumps++;
      f.dizzy = DIZZY;
      f.safe = SAFE;
      s.input.target = null;
      s.input.fire = false;
      s.events.push({ type: 'bump', x: f.x, bumps: s.bumps });
      return;
    }
  }
}

function moveCandies(s, dt) {
  const f = s.farmer;
  for (const c of s.candies) {
    c.t += dt;
    if (c.y > 8) { c.vy = Math.min(CANDY_FALL, c.vy + 500 * dt); c.y = Math.max(8, c.y - c.vy * dt); }
    if (Math.abs(c.x - f.x) < FARMER.w / 2 + 12 && c.y < FARMER.h + 10) {
      c.gone = true;
      s.caught++;
      s.events.push({ type: 'catch', x: c.x, y: c.y, kind: c.kind });
    } else if (c.y <= 8 && c.t > 4) {
      // left on the ground a while, it hops into the basket by itself
      c.gone = true;
      s.events.push({ type: 'tidy', x: c.x, kind: c.kind });
    }
  }
  s.candies = s.candies.filter((c) => !c.gone);
}

function finish(s) {
  s.phase = 'done';
  s.t = 0;
  s.stars = starsFor(s.bumps);
  s.events.push({ type: 'done', won: true, stars: s.stars, bumps: s.bumps, caught: s.caught, dropped: s.dropped });
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

// ---- A robot player (tests and ?demo) ---------------------------------------------------------------

/** Where a balloon will be in t seconds (ignoring walls and shelves). */
function ahead(s, b, t) {
  if (s.freeze > 0) return { x: b.x, y: b.y };
  const g = b.drift ? 0 : grav(s);
  let y = b.y + b.vy * t - 0.5 * g * t * t;
  if (y < RADIUS[b.size]) y = RADIUS[b.size];
  return { x: b.x + b.vx * t, y };
}

/** Is a spot about to get bumped by a balloon in the next moment? */
function risky(s, x) {
  for (const b of s.balloons) {
    const r = RADIUS[b.size];
    for (const t of [0, 0.15, 0.3, 0.45, 0.6]) {
      const p = ahead(s, b, t);
      if (p.y - r < FARMER.h + 14 && Math.abs(p.x - x) < r + FARMER.w / 2 + 14) return true;
    }
  }
  return false;
}

/** Walk under the best balloon (when it's high up) and fire; keep out from under falling ones. */
export function autoplay(s) {
  if (s.phase !== 'play') return;
  const f = s.farmer;
  s.input.target = null;
  s.input.fire = false;
  // fire if a balloon is overhead
  for (const b of s.balloons) {
    if (Math.abs(b.x - f.x) < RADIUS[b.size] * 0.9 && roofAt(s, f.x, FARMER.h) > b.y - RADIUS[b.size]) { fire(s); break; }
  }
  // pick where to stand: near the reachable balloon nearest sideways, somewhere safe
  let goal = null, bestD = Infinity;
  for (const b of s.balloons) {
    const p = ahead(s, b, 0.3);
    const x = Math.max(FARMER.w / 2, Math.min(s.w - FARMER.w / 2, p.x));
    if (roofAt(s, x, FARMER.h) < p.y - RADIUS[b.size]) continue;
    const d = Math.abs(x - f.x);
    if (d < bestD) { bestD = d; goal = x; }
  }
  // look along the ground for the nearest safe spot to that goal
  const want = goal ?? s.w / 2;
  let spot = null, spotD = Infinity;
  for (let x = FARMER.w / 2; x <= s.w - FARMER.w / 2; x += 12) {
    // only spots we can get to without walking through trouble
    const between = Math.abs(x - f.x) / FARMER.speed;
    if (between > 0.6 && Math.sign(x - f.x) && risky(s, f.x + Math.sign(x - f.x) * 20)) continue;
    if (risky(s, x)) continue;
    const d = Math.abs(x - want) + Math.abs(x - f.x) * 0.3;
    if (d < spotD) { spotD = d; spot = x; }
  }
  if (spot == null) spot = f.x < s.w / 2 ? s.w - FARMER.w : FARMER.w;
  const dx = spot - f.x;
  s.input.move = Math.abs(dx) > 5 ? Math.sign(dx) : 0;
}
