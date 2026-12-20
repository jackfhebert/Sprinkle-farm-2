// Star Lander: the rules (no DOM). A lander game for the Shooting Star
// Shower: the stars fell onto the candy moon, and a little gumdrop rocket
// flies out to fetch them. Each star sits on a landing pad; set down gently
// on a pad to scoop its star up, then lift off for the next. Floating stars
// are picked up by flying through them. With every star aboard, land back on
// the home pad.
//
// - The rocket never breaks: coming down too fast (or touching a rock, or
//   the cave roof) is just a "bonk": it bounces off and is safe for a moment.
//   Stars count bonks: none for 3, up to 3 for 2, else 1.
// - Setting down gently anywhere is fine (the rocket just rests there).
// - Later levels: little pads, floating stars, drifting rocks, wind, a cave
//   roof, then strange skies: floaty low gravity, a heavy planet, pads that
//   slide about, jelly ground that bounces, an upside-down sky (drawn turned
//   over: the rules are the same) and the dark side (only near the rocket is
//   lit).
//
// World units: W wide (narrower on a phone held upright: newRound's width),
// H high, y up from the bottom (y = 0).

export const W = 800;
export const H = 480;
export const ROCKET = { hw: 14, hh: 16 };  // half width, half height (feet at y - hh)
const GRAV = 70;                           // units/s², down
const THRUST = 165;                        // the main puff, up
const SIDE = 110;                          // the side puffs
const MAX_VX = 150, MAX_UP = 160, MAX_DOWN = 240;
export const LAND_V = 75;                  // set down slower than this
const LAND_VX = 60;
const SAFE = 1.5;                          // after a bonk, no more bonks this long
const PAD_W = 84;
const STAR_R = 22;                         // fly this close to a floating star

/**
 * The levels, laid out for the full width. pads: [x, height, opts?]; the
 * one with home: true is where the rocket starts and ends, each other pad
 * holds a star. opts: w (pad width), move (slides this far each way: a
 * floating cookie platform), speed (how fast it swings, per second). float: [x, height] stars in the air.
 * hills: how bumpy the ground is. base: how high the ground is. roof:
 * [x, height] the cave roof's underside. rocks: [x, height, r, vx].
 * grav / thrust: scales. wind: a steady sideways push. jelly: the ground
 * bounces you back (no bonks). flip: drawn upside down. dark: only near
 * the rocket is lit. say: the first tip. blurb: the level list's line.
 */
export const LEVELS = Object.freeze([
  { name: 'First Landing', pads: [[150, 60, { home: true }], [600, 80]], hills: 10, say: 'Puff up, fly over, land softly on the star!', blurb: 'One star to fetch.' },
  { name: 'Two Stars', pads: [[400, 60, { home: true }], [130, 90], [680, 70]], hills: 18, say: 'Two stars! Then fly home.', blurb: 'Two stars to fetch.' },
  { name: 'Hilltops', pads: [[110, 50, { home: true }], [380, 170], [650, 120]], hills: 40, say: 'Some stars are up on the hills!', blurb: 'Stars on the hills.' },
  { name: 'Little Pads', pads: [[400, 60, { home: true }], [120, 110, { w: 56 }], [300, 150, { w: 56 }], [690, 100, { w: 56 }]], hills: 30, say: 'Little pads: land right in the middle!', blurb: 'Small landing pads.' },
  { name: 'Floating Stars', pads: [[100, 60, { home: true }], [700, 90]], float: [[300, 260], [500, 320], [420, 160]], hills: 25, say: 'Fly through the floating stars!', blurb: 'Stars in the sky.' },
  { name: 'Rocky Sky', pads: [[100, 60, { home: true }], [420, 90], [700, 120]], rocks: [[300, 300, 22, 40], [600, 220, 18, -50]], hills: 25, say: 'Space rocks! Fly around them.', blurb: 'Drifting space rocks.' },
  { name: 'Windy Moon', pads: [[700, 60, { home: true }], [120, 100], [400, 140]], float: [[260, 300]], wind: 28, hills: 30, say: 'The wind pushes you along!', blurb: 'A windy moon.' },
  { name: 'Star Cave', pads: [[90, 60, { home: true }], [420, 70], [710, 90]], roof: [[0, 420], [200, 300], [320, 250], [520, 250], [640, 300], [800, 400]], hills: 20, say: 'A cave! Don\'t bump the roof.', blurb: 'A low cave roof.' },
  // ---- Strange skies ----
  { name: 'Floaty Moon', pads: [[400, 60, { home: true }], [120, 200], [680, 240]], float: [[400, 400], [250, 360], [550, 360]], grav: 0.45, thrust: 0.6, hills: 35, say: 'So floaty! Little puffs go a long way.', blurb: 'Low, floaty gravity.' },
  { name: 'Heavy Planet', pads: [[120, 60, { home: true }], [420, 130], [700, 80]], grav: 1.8, thrust: 1.65, hills: 30, say: 'A heavy planet: puff hard!', blurb: 'Strong gravity.' },
  { name: 'Sliding Pads', pads: [[90, 60, { home: true }], [330, 220, { move: 70, speed: 0.8 }], [620, 160, { move: 60, speed: 1 }]], hills: 20, say: 'The pads slide! Land and ride along.', blurb: 'Moving landing pads.' },
  { name: 'Jelly Moon', pads: [[400, 60, { home: true }], [110, 100], [300, 150], [520, 120], [700, 90]], jelly: true, hills: 35, say: 'Jelly ground! Boing, no bonks!', blurb: 'The ground bounces.' },
  { name: 'Upside-Down Sky', pads: [[120, 60, { home: true }], [430, 110], [690, 90]], float: [[280, 280]], flip: true, hills: 25, say: 'Everything is upside down!', blurb: 'The sky is turned over.' },
  { name: 'Dark Side', pads: [[400, 60, { home: true }], [120, 120], [690, 100]], float: [[250, 280], [560, 300]], dark: true, hills: 30, say: 'It\'s dark! Look for the twinkles.', blurb: 'Only your light shows.' },
  { name: 'Star Party', pads: [[400, 60, { home: true }], [110, 130, { w: 64 }], [660, 190, { move: 60, speed: 0.8 }]], float: [[260, 320], [540, 360]], rocks: [[400, 250, 18, 45]], wind: 14, hills: 35, say: 'The great star party!', blurb: 'Everything at once!' },
]);

// ---- Helpers ---------------------------------------------------------------------------------------

function rand(s) {
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const grav = (s) => GRAV * (s.level.grav ?? 1);
export const thrust = (s) => THRUST * (s.level.thrust ?? 1);

/** Height of a polyline [[x, h], ...] at x. */
function lineAt(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x1, h1] = pts[i];
    if (x <= x1) {
      const [x0, h0] = pts[i - 1];
      return h0 + (h1 - h0) * ((x - x0) / (x1 - x0 || 1));
    }
  }
  return pts[pts.length - 1][1];
}
export const groundAt = (s, x) => lineAt(s.ground, x);
export const roofAt = (s, x) => (s.roof ? lineAt(s.roof, x) : Infinity);

// ---- A new round ------------------------------------------------------------------------------------

export function newRound(levelIndex = 0, seed = 1, width = W) {
  const index = clamp(levelIndex | 0, 0, LEVELS.length - 1);
  const level = LEVELS[index];
  const w = clamp(width, 480, W);
  const sx = w / W; // the level is laid out for the full width; squeeze it to fit
  const s = {
    index, level, w, seed: (seed * 7919 + index * 104729 + 3) | 0,
    phase: 'play', t: 0,
    rocket: { x: 0, y: 0, vx: 0, vy: 0, on: null, safe: 0, puff: 0, side: 0 },
    input: { thrust: false, side: 0 },
    pads: [], floats: [], rocks: [],
    bonks: 0, got: 0, total: 0, home: false,
    stars: 0, events: [],
  };
  s.pads = level.pads.map(([x, h, o = {}], i) => ({
    id: i, x0: x * sx, x: x * sx, h, w: Math.min(o.w ?? PAD_W, (o.w ?? PAD_W) * Math.max(sx, 0.8)),
    home: !!o.home, star: !o.home, move: (o.move ?? 0) * sx, speed: o.speed ?? 0, vx: 0,
  }));
  s.floats = (level.float ?? []).map(([x, h]) => ({ x: x * sx, h, got: false }));
  s.rocks = (level.rocks ?? []).map(([x, h, r, vx]) => ({ x: x * sx, h, r, vx }));
  s.roof = level.roof ? level.roof.map(([x, h]) => [x * sx, h]) : null;
  s.ground = makeGround(s, level, index);
  s.total = s.pads.filter((p) => p.star).length + s.floats.length;
  const home = s.pads.find((p) => p.home) ?? s.pads[0];
  Object.assign(s.rocket, { x: home.x, y: home.h + ROCKET.hh, on: home });
  return s;
}

/** Bumpy candy-moon ground (the same for a level every time), flattened under the still pads. */
function makeGround(s, level, index) {
  const amp = level.hills ?? 25, base = level.base ?? 40;
  const ph = [index * 1.7 + 0.3, index * 2.9 + 1.1, index * 0.7 + 2.3];
  const pts = [];
  for (let x = 0; x <= s.w + 0.1; x += 40) {
    const u = x / s.w * Math.PI * 2;
    pts.push([x, base + amp * (0.5 + 0.3 * Math.sin(u * 1.5 + ph[0]) + 0.2 * Math.sin(u * 3.3 + ph[1]) + 0.12 * Math.sin(u * 6.1 + ph[2]))]);
  }
  let out = pts;
  for (const p of s.pads) {
    if (p.move) continue; // sliding pads are floating cookies
    const a = p.x - p.w / 2, b = p.x + p.w / 2;
    out = out.filter(([x]) => x < a - 24 || x > b + 24);
    out.push([a - 0.01 - 18, Math.min(p.h, lineAt(pts, a - 18))], [a, p.h], [b, p.h], [b + 18 + 0.01, Math.min(p.h, lineAt(pts, b + 18))]);
    out.sort((m, n) => m[0] - n[0]);
  }
  // a pad on a hilltop: the ground rises to meet it
  return out.map(([x, h]) => [x, Math.max(10, h)]);
}

export const progress = (s) => (s.got + (s.home ? 1 : 0)) / (s.total + 1);
export const starsFor = (bonks) => (bonks === 0 ? 3 : bonks <= 3 ? 2 : 1);
export const allGot = (s) => s.got >= s.total;

// ---- Playing ----------------------------------------------------------------------------------------

export function step(s, dt) {
  dt = clamp(dt || 0, 0, 0.05);
  s.t += dt;
  if (s.phase === 'done') return;
  const r = s.rocket, inp = s.input;
  r.safe = Math.max(0, r.safe - dt);
  movePads(s, dt);
  moveRocks(s, dt);
  r.puff = inp.thrust ? 1 : 0;
  r.side = inp.side || 0;
  if (r.on) {
    // sitting on a pad (or the ground): ride along, lift off with a puff
    if (r.on.vx !== undefined && r.on.move) r.x = clamp(r.x + r.on.vx * dt, ROCKET.hw, s.w - ROCKET.hw);
    r.y = (r.on.h ?? groundAt(s, r.x)) + ROCKET.hh;
    if (!inp.thrust) return;
    r.on = null;
    r.vy = 30;
    r.vx = 0;
    s.events.push({ type: 'liftoff', x: r.x, y: r.y });
  }
  const py = r.y;
  let ax = r.side * SIDE + (s.level.wind ?? 0);
  const ay = (inp.thrust ? thrust(s) : 0) - grav(s);
  r.vx += ax * dt;
  if (!r.side) r.vx *= Math.max(0, 1 - 0.8 * dt); // a gentle brake, so it's easy to stop
  r.vy += ay * dt;
  r.vx = clamp(r.vx, -MAX_VX, MAX_VX);
  r.vy = clamp(r.vy, -MAX_DOWN, MAX_UP);
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  // walls and sky
  if (r.x < ROCKET.hw) { r.x = ROCKET.hw; r.vx = Math.abs(r.vx) * 0.3; }
  if (r.x > s.w - ROCKET.hw) { r.x = s.w - ROCKET.hw; r.vx = -Math.abs(r.vx) * 0.3; }
  if (r.y > H - ROCKET.hh) { r.y = H - ROCKET.hh; r.vy = Math.min(0, r.vy); }
  // the cave roof
  if (r.y + ROCKET.hh >= roofAt(s, r.x)) {
    r.y = roofAt(s, r.x) - ROCKET.hh - 1;
    r.vy = -Math.max(40, Math.abs(r.vy) * 0.5);
    bonk(s);
  }
  touchDown(s, py);
  hitRocks(s);
  grabFloats(s);
}

function movePads(s, dt) {
  for (const p of s.pads) {
    if (!p.move) continue;
    const nx = p.x0 + p.move * Math.sin(s.t * p.speed);
    p.vx = dt > 0 ? (nx - p.x) / dt : 0;
    p.x = nx;
  }
}

function moveRocks(s, dt) {
  for (const k of s.rocks) {
    k.x += k.vx * dt;
    if (k.x < -k.r) k.x += s.w + 2 * k.r;
    if (k.x > s.w + k.r) k.x -= s.w + 2 * k.r;
  }
}

/** The ground (or pad top) under the rocket's feet, given where its feet were. */
function surface(s, x, prevFeet) {
  let h = Math.max(groundAt(s, x - 12), groundAt(s, x), groundAt(s, x + 12));
  let pad = null;
  for (const p of s.pads) {
    if (Math.abs(x - p.x) > p.w / 2 + 6) continue;
    if (prevFeet < p.h - 6) continue; // came from below: floating pads let you through
    if (p.h >= h - 0.5) { h = p.h; pad = p; }
  }
  return { h, pad };
}

function touchDown(s, py) {
  const r = s.rocket;
  const { h, pad } = surface(s, r.x, py - ROCKET.hh);
  if (r.y - ROCKET.hh > h) return;
  const padVx = pad?.move ? pad.vx : 0;
  const centred = pad && Math.abs(r.x - pad.x) <= pad.w / 2 - 4;
  const gentle = r.vy >= -LAND_V && Math.abs(r.vx - padVx) <= LAND_VX;
  r.y = h + ROCKET.hh;
  if (gentle && (centred || !pad)) {
    r.vx = 0;
    r.vy = 0;
    r.on = centred ? pad : { h: null };
    s.events.push({ type: 'land', x: r.x, y: r.y, pad: centred ? pad.id : null });
    if (centred) landedOn(s, pad);
    return;
  }
  if (s.level.jelly) {
    r.vy = Math.max(50, Math.abs(r.vy) * 0.8);
    s.events.push({ type: 'boing', x: r.x, y: r.y - ROCKET.hh });
    return;
  }
  r.vy = Math.max(70, Math.abs(r.vy) * 0.45);
  r.vx *= 0.5;
  bonk(s);
}

function landedOn(s, pad) {
  if (pad.star) {
    pad.star = false;
    s.got++;
    s.events.push({ type: 'star', x: pad.x, y: pad.h + 30, left: s.total - s.got });
  }
  if (pad.home && allGot(s)) finish(s);
}

function bonk(s) {
  const r = s.rocket;
  if (r.safe > 0) return;
  r.safe = SAFE;
  s.bonks++;
  s.events.push({ type: 'bonk', x: r.x, y: r.y, bonks: s.bonks });
}

function hitRocks(s) {
  const r = s.rocket;
  for (const k of s.rocks) {
    const dx = r.x - k.x, dy = r.y - k.h, d = Math.hypot(dx, dy) || 1;
    if (d >= k.r + ROCKET.hw) continue;
    // pushed away, and a bonk
    r.x = k.x + (dx / d) * (k.r + ROCKET.hw + 1);
    r.y = k.h + (dy / d) * (k.r + ROCKET.hw + 1);
    r.vx = (dx / d) * 90 + k.vx * 0.5;
    r.vy = (dy / d) * 90;
    bonk(s);
  }
}

function grabFloats(s) {
  const r = s.rocket;
  for (const f of s.floats) {
    if (f.got || Math.hypot(r.x - f.x, r.y - f.h) > STAR_R + ROCKET.hw) continue;
    f.got = true;
    s.got++;
    s.events.push({ type: 'star', x: f.x, y: f.h, left: s.total - s.got });
  }
}

function finish(s) {
  s.phase = 'done';
  s.home = true;
  s.stars = starsFor(s.bonks);
  s.events.push({ type: 'done', won: true, stars: s.stars, bonks: s.bonks, got: s.got });
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Is the rocket coming down slow enough to set down? (The scene lights its feet green.) */
export const softEnough = (s) => s.rocket.vy >= -LAND_V && Math.abs(s.rocket.vx) <= LAND_VX;

// ---- A robot player (tests and ?demo) ---------------------------------------------------------------

/** Where to go next: the nearest star (floating or on a pad), or home. */
function nextGoal(s) {
  const r = s.rocket;
  let best = null, bestD = Infinity;
  for (const f of s.floats) {
    if (f.got) continue;
    const d = Math.abs(f.x - r.x) + Math.abs(f.h - r.y) * 0.5;
    if (d < bestD) { bestD = d; best = { x: f.x, h: f.h, float: true }; }
  }
  for (const p of s.pads) {
    if (!p.star) continue;
    const d = Math.abs(p.x - r.x) + Math.abs(p.h - r.y) * 0.5;
    if (d < bestD) { bestD = d; best = { x: p.x, h: p.h, pad: p }; }
  }
  if (best) return best;
  const home = s.pads.find((p) => p.home);
  return { x: home.x, h: home.h, pad: home };
}

/** The highest ground (and pads) between two xs, and the lowest roof. */
function between(s, a, b) {
  const lo = Math.min(a, b) - 30, hi = Math.max(a, b) + 30;
  let top = 0, roof = Infinity;
  for (let x = Math.max(0, lo); x <= Math.min(s.w, hi); x += 10) {
    top = Math.max(top, groundAt(s, x));
    roof = Math.min(roof, roofAt(s, x));
  }
  for (const p of s.pads) if (p.x + p.w / 2 > lo && p.x - p.w / 2 < hi) top = Math.max(top, p.h);
  return { top, roof };
}

/** Is a rock about to be where the rocket is going? */
function rockNear(s, x, y) {
  for (const k of s.rocks) {
    for (const t of [0, 0.3, 0.6, 0.9]) {
      let kx = k.x + k.vx * t;
      if (Math.hypot(kx - x, k.h - y) < k.r + ROCKET.hw + 26) return k;
    }
  }
  return null;
}

/** Climb, fly over, come down slowly: like a careful pilot. */
export function autoplay(s) {
  if (s.phase !== 'play') return;
  const r = s.rocket, inp = s.input;
  const g = nextGoal(s);
  const tx = g.x, dx = tx - r.x;
  const { top, roof } = between(s, r.x, tx);
  let cruise = Math.min(top + 70, H - 40);
  if (roof < Infinity) cruise = Math.min(cruise, roof - 45);
  if (g.float) cruise = Math.max(cruise, g.h);
  // dodge rocks by going over (or under) them
  const k = rockNear(s, r.x + Math.sign(dx) * 30, r.y);
  if (k) cruise = k.h > r.y ? Math.max(top + 25, k.h - k.r - 50) : Math.min(H - 30, k.h + k.r + 50);
  const near = Math.abs(dx) < (g.float ? 30 : g.pad?.move ? 14 : 8);
  // sideways: only once high enough (or the goal's in the air)
  const highEnough = r.y >= cruise - 25 || g.float || r.on === null && Math.abs(dx) < 40;
  const padVx = g.pad?.move ? g.pad.vx : 0;
  let wantVx = highEnough ? clamp(dx * 0.9, -110, 110) + padVx : 0;
  if (near || (g.pad?.move && Math.abs(dx) < 60)) wantVx = padVx + dx * 2;
  const dv = wantVx - r.vx;
  inp.side = dv > 6 ? 1 : dv < -6 ? -1 : 0;
  // up and down
  let wantY = cruise;
  if (near && !g.float) wantY = g.h + ROCKET.hh;
  if (g.float && Math.abs(dx) < 60) wantY = g.h;
  let wantVy;
  if (near && !g.float) wantVy = -clamp((r.y - wantY) * 0.6 + 12, 12, 45);
  else wantVy = clamp((wantY - r.y) * 1.2, -70, 90);
  if (r.on) {
    // sitting: stay put if this is the goal pad (it finishes), else lift off
    inp.thrust = !(r.on === g.pad);
    inp.side = 0;
    return;
  }
  inp.thrust = r.vy < wantVy;
}
