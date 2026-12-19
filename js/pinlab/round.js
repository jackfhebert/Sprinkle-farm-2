// Popcorn Pinball: rules. The Popcorn Storm has popped all over the farm,
// so play pinball with it instead. A popcorn ball rolls about a tilted
// table: the flippers at the bottom (left and right) knock it back up into
// the corn-pot bumpers, which go pop! and send popcorn into your bucket.
// Fill the bucket to win the level.
//
// No losing: if the ball rolls out past the flippers (a drain) it comes
// back to the plunger, and the popcorn stays in the bucket. Right after a
// launch there's a few seconds' grace (a drain then is free). Stars count
// drains: none 3, up to two 2, more 1.
//
// Levels 1–10 add top lanes, drop targets, a spinner, more bumpers, moving
// bumpers, shorter flippers, two balls, wind and a big table. Then five
// strange ones:
//   Moon Bounce     low gravity: the ball floats.
//   Upside Down     the whole table is turned over: the ball falls up.
//   Growing Ball    every pop makes the popcorn ball bigger.
//   Tiny Triplets   three tiny balls at once.
//   Popcorn Party   a bit of everything.
//
// A pure module (no DOM). Units: the table is W wide and H tall, x right,
// y down (gravity pulls +y). The plunger lane is the strip right of LANE_X.
// Events (s.events): launch, flip {side}, bump {x, y, n}, sling, target,
// targets, lane, lanes, spin, drain, saved, more (a ball joins), nudge,
// done.

export const W = 10;
export const H = 17;
export const LANE_X = 9.25;      // the plunger lane is between this and W
export const PLAY_W = LANE_X;    // the playfield is 0..PLAY_W
export const BALL_R = 0.28;
export const GRAV = 14;
export const MAX_V = 28;
export const GROW_MAX = 0.36;    // a growing ball stops here (it still fits the plunger lane)
export const FLIP_R = 0.17;      // flipper thickness (radius)
export const FLIP_UP = 22;       // rad/s going up
export const FLIP_DOWN = 12;     // and coming back down
export const FLIP_E = 0.3;       // bounce off a flipper
export const WALL_E = 0.45;
export const KICK = 11;          // a bumper sends the ball off at least this fast
export const SLING = 9;          // and a slingshot
export const SAVE = 4;           // seconds of grace after a launch
export const LAUNCH = [15, 26];  // launch speed, weakest to strongest pull
export const REST_Y = 16.4;      // where the ball sits on the plunger
export const DRAIN_Y = H + 0.6;
export const SUB = 1 / 240;      // physics step

const C = PLAY_W / 2;            // the playfield's middle
const mirror = ([x, y, ...rest]) => [PLAY_W - x, y, ...rest];

/** Corn-pot bumpers: [x, y, radius]. */
const POTS3 = [[3.0, 4.8, 0.55], [6.25, 4.8, 0.55], [C, 6.9, 0.55]];
const POTS5 = [[2.6, 4.4, 0.5], [6.65, 4.4, 0.5], [C, 3.4, 0.5], [3.4, 6.7, 0.5], [5.85, 6.7, 0.5]];
const LANES = [[3.4, 1.35], [C, 1.1], [5.85, 1.35]];
const TARGETS = [6.2, 7.0, 7.8, 8.6]; // drop targets along the left wall (top y of each)
const SPINNER = [7.1, 3.0, 8.4, 3.0];

export const LEVELS = Object.freeze([
  { name: 'First Pops', say: 'Flip the ball into the corn pots!', goal: 20, pots: POTS3, guard: true },
  { name: 'Corn Lanes', say: 'Roll over all three top lanes!', goal: 30, pots: POTS3, lanes: true, guard: true },
  { name: 'Kernel Targets', say: 'Knock down the targets on the left!', goal: 35, pots: POTS3, lanes: true, targets: true },
  { name: 'Spinner', say: 'Shoot up the right side to spin!', goal: 40, pots: POTS3, lanes: true, targets: true, spinner: true },
  { name: 'Busy Pots', say: 'Five corn pots! Pop pop pop!', goal: 55, pots: POTS5, lanes: true },
  { name: 'Wiggly Pots', say: 'The pots slide about!', goal: 50, pots: POTS3, lanes: true, targets: true, move: 1.2 },
  { name: 'Little Flippers', say: 'Little flippers: wait for it!', goal: 45, pots: POTS5, lanes: true, flen: 1.15 },
  { name: 'Two Balls', say: 'Two popcorn balls at once!', goal: 60, pots: POTS3, lanes: true, targets: true, balls: 2 },
  { name: 'Windy Table', say: 'The wind blows the ball about!', goal: 55, pots: POTS5, lanes: true, wind: 3.5 },
  { name: 'Big Popper', say: 'Everything at once!', goal: 90, pots: POTS5, lanes: true, targets: true, spinner: true, move: 0.8, balls: 2 },
  // The strange ones.
  { name: 'Moon Bounce', say: 'Moon gravity! The ball floats.', goal: 50, pots: POTS3, lanes: true, targets: true, grav: 5 },
  { name: 'Upside Down', say: 'Upside down! The ball falls up.', goal: 45, pots: POTS3, lanes: true, targets: true, flipView: true },
  { name: 'Growing Ball', say: 'Every pop makes the ball bigger!', goal: 50, pots: POTS3, lanes: true, grow: true },
  { name: 'Tiny Triplets', say: 'Three tiny balls at once!', goal: 70, pots: POTS5, lanes: true, balls: 3, tiny: true },
  { name: 'Popcorn Party', say: 'The big popcorn party!', goal: 110, pots: POTS5, lanes: true, targets: true, spinner: true, move: 0.8, balls: 2, grow: true, wind: 2, grav: 10 },
]);

// ---- Helpers -------------------------------------------------------------------------------------------------

/** A small seeded random (mulberry32). */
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
const emit = (s, e) => { s.events.push(e); };
export function takeEvents(s) { const e = s.events; s.events = []; return e; }

/** Points along an arc (for the table's round top corners). */
function arc(cx, cy, r, a0, a1, n = 8) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return pts;
}
/** A chain of points → wall segments. */
function chain(pts, e = WALL_E, extra = {}) {
  const out = [];
  for (let i = 1; i < pts.length; i++) out.push({ a: pts[i - 1], b: pts[i], e, ...extra });
  return out;
}

/** The table's fixed walls: sides, round top corners, the plunger lane and the guides down to the flippers. */
export function walls(L) {
  const fx = flipperPivots(L);
  const segs = [
    // left wall, top-left corner, the top, top-right corner, right wall
    ...chain([[0, 12.4], [0, 2.2], ...arc(2.2, 2.2, 2.2, Math.PI, Math.PI * 1.5).slice(1), [7.8, 0], ...arc(7.8, 2.2, 2.2, -Math.PI / 2, 0).slice(1), [W, H + 1]]),
    // the plunger lane's inner wall (the ball comes back down it if a launch is weak)
    ...chain([[LANE_X, 3.0], [LANE_X, 12.4]]),
    // guides down to the flippers
    ...chain([[0, 12.4], [fx.left[0] - 0.1, fx.left[1] - 0.15]]),
    ...chain([[LANE_X, 12.4], [fx.right[0] + 0.1, fx.right[1] - 0.15]]),
    // the plunger lane's floor (the plunger) and its inner wall below the guide
    ...chain([[LANE_X, 12.4], [LANE_X, H + 1]]),
    { a: [LANE_X, REST_Y + BALL_R], b: [W, REST_Y + BALL_R], e: 0.1, plunger: true },
  ];
  return segs;
}

/** The flippers' pivots, a little in from the guides. */
export function flipperPivots(L) {
  return { left: [2.75, 14.55], right: [PLAY_W - 2.75, 14.55] };
}

/** Slingshots above each flipper: the face towards the middle kicks. */
function slings() {
  const left = [[0.85, 10.5], [0.85, 12.1], [2.05, 12.85]];
  const right = left.map(mirror);
  const out = [];
  for (const [p, side] of [[left, 1], [right, -1]]) {
    out.push({ a: p[0], b: p[2], e: 0.5, sling: true, side });
    out.push({ a: p[0], b: p[1], e: WALL_E });
    out.push({ a: p[1], b: p[2], e: WALL_E });
  }
  return out;
}

// ---- A round -------------------------------------------------------------------------------------------------

export function newRound(index, tries = 1) {
  const L = LEVELS[index];
  const fx = flipperPivots(L);
  const len = L.flen ?? 1.45;
  const s = {
    index, level: L, t: 0, phase: 'play', tries,
    rand: rng(4242 + index * 97 + tries * 13),
    popcorn: 0, goal: L.goal, drains: 0, saves: 0,
    grav: L.grav ?? GRAV,
    segs: [...walls(L), ...slings()],
    pots: (L.pots ?? POTS3).map(([x, y, r], i) => ({ x0: x, x, y, r, i, lit: 0 })),
    posts: L.guard ? [{ x: C, y: 15.35, r: 0.26 }] : [],
    lanes: L.lanes ? LANES.map(([x, y]) => ({ x, y, r: 0.38, on: false, over: false })) : [],
    targets: L.targets ? TARGETS.map((y) => ({ x: 0.22, y, h: 0.62, down: false })) : [],
    targetsUp: 0,
    spinner: L.spinner ? { a: SPINNER.slice(0, 2), b: SPINNER.slice(2), spin: 0, side: 0 } : null,
    flips: [
      { side: 'L', px: fx.left[0], py: fx.left[1], len, rest: 0.52, up: -0.48, ang: 0.52, w: 0 },
      { side: 'R', px: fx.right[0], py: fx.right[1], len, rest: 0.52, up: -0.48, ang: 0.52, w: 0 },
    ],
    ctl: { left: false, right: false, plunge: false },
    pull: 0,
    balls: [],
    waiting: 0,         // balls still to drop in from the top
    dropAt: 0,
    launchedAt: -99,
    idle: 0,            // how long a ball has sat on the plunger (it goes by itself after a while)
    nextId: 1,
    events: [],
  };
  serve(s);
  return s;
}

const ballR = (s) => (s.level.tiny ? 0.17 : BALL_R);

/** A new ball on the plunger (and any extra balls wait to drop in once it's launched). */
function serve(s) {
  s.balls = [{ id: s.nextId++, x: (LANE_X + W) / 2, y: REST_Y, vx: 0, vy: 0, r: ballR(s), lane: true }];
  s.waiting = (s.level.balls ?? 1) - 1;
  s.pull = 0;
  s.idle = 0;
}

export function setFlip(s, side, down) {
  const k = side === 'L' ? 'left' : 'right';
  if (down && !s.ctl[k] && s.phase === 'play') emit(s, { type: 'flip', side });
  s.ctl[k] = down;
}
export function setPlunge(s, down) { s.ctl.plunge = down; }
export function progress(s) { return Math.max(0, Math.min(1, s.popcorn / s.goal)); }
export function starsNow(s) { return s.drains === 0 ? 3 : s.drains <= 2 ? 2 : 1; }
/** Is a ball sitting on the plunger, ready to go? */
export const onPlunger = (b) => b.lane && b.y + b.r >= REST_Y + BALL_R - 0.05 && Math.abs(b.vy) < 0.5;
export const ready = (s) => s.balls.some(onPlunger);

/** A flipper's direction (from the pivot to the tip) at an angle. */
export function flipDir(f, ang = f.ang) {
  return f.side === 'L' ? [Math.cos(ang), Math.sin(ang)] : [-Math.cos(ang), Math.sin(ang)];
}
export function flipTip(f) {
  const [dx, dy] = flipDir(f);
  return [f.px + dx * f.len, f.py + dy * f.len];
}

// ---- Step ------------------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase !== 'play') return;
  let left = dt;
  while (left > 1e-9) {
    const h = Math.min(SUB, left);
    left -= h;
    sub(s, h);
    if (s.phase !== 'play') break;
  }
}

function sub(s, h) {
  const L = s.level;
  s.t += h;
  // Moving pots.
  if (L.move) for (const p of s.pots) p.x = p.x0 + Math.sin(s.t * 1.1 + p.i * 1.7) * L.move;
  for (const p of s.pots) p.lit = Math.max(0, p.lit - h);
  if (s.spinner) s.spinner.spin = Math.max(0, s.spinner.spin - h * 2);
  // Flippers.
  for (const f of s.flips) {
    const want = (f.side === 'L' ? s.ctl.left : s.ctl.right) ? f.up : f.rest;
    const before = f.ang;
    if (f.ang > want) f.ang = Math.max(want, f.ang - FLIP_UP * h);
    else if (f.ang < want) f.ang = Math.min(want, f.ang + FLIP_DOWN * h);
    f.w = (f.ang - before) / h;
  }
  // The plunger.
  const resting = s.balls.find(onPlunger);
  if (resting) s.idle += h;
  if (s.ctl.plunge) s.pull = Math.min(1, s.pull + h * 1.4);
  else if (s.pull > 0 || (resting && s.idle > 6)) {
    // Let go: off it goes (a quick tap still gets a fair launch; left too long, it goes by itself).
    if (resting) launch(s, resting, s.pull > 0 ? Math.max(0.55, s.pull) : 0.8);
    s.pull = 0;
  }
  // Extra balls drop in from the top, one at a time.
  if (s.waiting > 0 && s.launchedAt > 0 && s.t >= s.dropAt) {
    s.waiting -= 1;
    s.dropAt = s.t + 1.2;
    s.balls.push({ id: s.nextId++, x: C + (s.rand() - 0.5) * 2, y: 1.2, vx: (s.rand() - 0.5) * 3, vy: 1, r: ballR(s), lane: false });
    emit(s, { type: 'more' });
  }
  for (const b of [...s.balls]) moveBall(s, b, h);
}

function launch(s, b, power) {
  b.vy = -(LAUNCH[0] + (LAUNCH[1] - LAUNCH[0]) * power);
  b.vx = 0;
  s.launchedAt = s.t;
  s.dropAt = s.t + 1;
  s.idle = 0;
  emit(s, { type: 'launch', power });
}

function moveBall(s, b, h) {
  const L = s.level;
  b.vy += s.grav * h;
  if (L.wind && !b.lane) b.vx += L.wind * Math.sin(s.t * 0.7) * h;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > MAX_V) { b.vx *= MAX_V / sp; b.vy *= MAX_V / sp; }
  const ox = b.x, oy = b.y;
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.lane = b.x > LANE_X;
  // Walls, slings, targets.
  for (const g of s.segs) {
    if (g.plunger && !b.lane) continue;
    const hit = hitSeg(b, g.a, g.b, 0, g.e);
    if (hit && g.sling && hit.vn < -1) {
      // A slingshot kicks it back out.
      const [nx, ny] = hit.n;
      b.vx += nx * SLING; b.vy += ny * SLING;
      emit(s, { type: 'sling', x: b.x, y: b.y, side: g.side });
    }
  }
  for (const tg of s.targets) {
    if (tg.down) continue;
    if (hitSeg(b, [tg.x + 0.12, tg.y], [tg.x + 0.12, tg.y + tg.h], 0.06, 0.4)) {
      tg.down = true;
      gain(s, 2, { type: 'target', x: tg.x, y: tg.y + tg.h / 2 });
      if (s.targets.every((x) => x.down)) {
        gain(s, 8, { type: 'targets' });
        s.targetsUp = s.t + 2;
      }
    }
  }
  if (s.targetsUp && s.t >= s.targetsUp) { s.targetsUp = 0; for (const tg of s.targets) tg.down = false; }
  // Pots (bumpers) and posts.
  for (const p of s.pots) {
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), m = b.r + p.r;
    if (d >= m || d === 0) continue;
    const nx = dx / d, ny = dy / d;
    b.x = p.x + nx * m; b.y = p.y + ny * m;
    const vn = b.vx * nx + b.vy * ny;
    const out = Math.max(KICK, Math.abs(vn) * 0.8);
    b.vx += (out - vn) * nx; b.vy += (out - vn) * ny;
    if (p.lit <= 0.05) {
      p.lit = 0.25;
      if (L.grow) b.r = Math.min(GROW_MAX, b.r + 0.012);
      gain(s, 1, { type: 'bump', x: p.x, y: p.y, n: p.i });
    }
  }
  for (const p of s.posts) {
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), m = b.r + p.r;
    if (d >= m || d === 0) continue;
    const nx = dx / d, ny = dy / d;
    b.x = p.x + nx * m; b.y = p.y + ny * m;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; }
  }
  // Flippers.
  for (const f of s.flips) hitFlipper(b, f);
  // Lanes and the spinner (just roll over them).
  for (const ln of s.lanes) {
    const over = Math.hypot(b.x - ln.x, b.y - ln.y) < ln.r;
    if (over && !ln.over && !ln.on) {
      ln.on = true;
      gain(s, 1, { type: 'lane', x: ln.x, y: ln.y });
      if (s.lanes.every((x) => x.on)) { gain(s, 6, { type: 'lanes' }); for (const x of s.lanes) x.on = false; }
    }
    ln.over = over;
  }
  if (s.spinner) {
    const sp2 = s.spinner;
    const side = Math.sign(b.y - sp2.a[1]);
    const inX = b.x > sp2.a[0] && b.x < sp2.b[0];
    if (inX && Math.sign(oy - sp2.a[1]) !== side && side !== 0) {
      sp2.spin = Math.min(3, sp2.spin + Math.abs(b.vy) / 6);
      gain(s, 2, { type: 'spin', x: (sp2.a[0] + sp2.b[0]) / 2, y: sp2.a[1] });
    }
  }
  void ox;
  // Stuck somewhere? The table gives it a little nudge.
  b.still = !b.lane && Math.hypot(b.vx, b.vy) < 0.4 ? (b.still ?? 0) + h : 0;
  if (b.still > 3) {
    b.still = 0;
    b.vy = -6;
    b.vx = (s.rand() - 0.5) * 6;
    emit(s, { type: 'nudge', x: b.x, y: b.y });
  }
  // Down the drain?
  if (b.y > DRAIN_Y) drain(s, b);
}

/** Collide a ball with a wall segment (thickness th): push it out and bounce. Returns the hit, or null. */
function hitSeg(b, a, c, th, e) {
  const ex = c[0] - a[0], ey = c[1] - a[1];
  const l2 = ex * ex + ey * ey;
  let t = ((b.x - a[0]) * ex + (b.y - a[1]) * ey) / l2;
  t = Math.max(0, Math.min(1, t));
  const px = a[0] + ex * t, py = a[1] + ey * t;
  const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), m = b.r + th;
  if (d >= m || d === 0) return null;
  const nx = dx / d, ny = dy / d;
  b.x = px + nx * m; b.y = py + ny * m;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) {
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    // a little rolling friction along the wall
    b.vx *= 0.998; b.vy *= 0.998;
  }
  return { n: [nx, ny], vn };
}

function hitFlipper(b, f) {
  const [dx, dy] = flipDir(f);
  const rx = b.x - f.px, ry = b.y - f.py;
  const t = Math.max(0, Math.min(f.len, rx * dx + ry * dy));
  const cx = f.px + dx * t, cy = f.py + dy * t;
  const ox = b.x - cx, oy = b.y - cy, d = Math.hypot(ox, oy), m = b.r + FLIP_R;
  if (d >= m || d === 0) return;
  const nx = ox / d, ny = oy / d;
  b.x = cx + nx * m; b.y = cy + ny * m;
  // The flipper's own speed where the ball touches it.
  const [ddx, ddy] = f.side === 'L' ? [-Math.sin(f.ang), Math.cos(f.ang)] : [Math.sin(f.ang), Math.cos(f.ang)];
  const ux = ddx * t * f.w, uy = ddy * t * f.w;
  const rvx = b.vx - ux, rvy = b.vy - uy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    b.vx = rvx - (1 + FLIP_E) * vn * nx + ux;
    b.vy = rvy - (1 + FLIP_E) * vn * ny + uy;
  }
}

function gain(s, n, e) {
  s.popcorn += n;
  emit(s, { ...e, gain: n });
  if (s.popcorn >= s.goal && s.phase === 'play') {
    s.phase = 'done';
    emit(s, { type: 'done', won: true, stars: starsNow(s), drains: s.drains, popcorn: s.popcorn });
  }
}

function drain(s, b) {
  s.balls = s.balls.filter((o) => o !== b);
  if (s.balls.length || s.waiting > 0) return; // other balls are still going
  if (s.t - s.launchedAt < SAVE) {
    s.saves += 1;
    emit(s, { type: 'saved' });
  } else {
    s.drains += 1;
    emit(s, { type: 'drain', drains: s.drains });
  }
  serve(s);
}

// ---- A robot player (for the tests and the demo) ----------------------------------------------------------------

/**
 * Flip when a ball comes down onto a flipper; pull the plunger back a
 * random amount and let go. slip: the chance it misses a flip.
 */
export function autoplay(s, dt, opts = {}) {
  const slip = opts.slip ?? 0;
  s.bot ??= { hold: { L: 0, R: 0 }, want: 0, skip: { L: 0, R: 0 } };
  const bot = s.bot;
  for (const f of s.flips) {
    const k = f.side;
    bot.hold[k] = Math.max(0, bot.hold[k] - dt);
    bot.skip[k] = Math.max(0, bot.skip[k] - dt);
    const [dx, dy] = flipDir(f, f.rest);
    const near = s.balls.some((b) => {
      if (b.lane || b.vy < -1) return false;
      const rx = b.x - f.px, ry = b.y - f.py;
      const t = Math.max(0, Math.min(f.len, rx * dx + ry * dy));
      // the ball is close above the flipper, and still coming down
      return Math.hypot(b.x - (f.px + dx * t), b.y - (f.py + dy * t)) < b.r + 0.55 && t > f.len * 0.25;
    });
    if (near && !bot.hold[k] && !bot.skip[k]) {
      if (s.rand() < slip) bot.skip[k] = 0.4;
      else bot.hold[k] = 0.22;
    }
    setFlip(s, k, bot.hold[k] > 0);
  }
  if (ready(s)) {
    if (!s.ctl.plunge && s.pull === 0) { bot.want = 0.6 + s.rand() * 0.4; setPlunge(s, true); }
    if (s.ctl.plunge && s.pull >= bot.want) setPlunge(s, false);
  } else if (s.ctl.plunge) setPlunge(s, false);
}
