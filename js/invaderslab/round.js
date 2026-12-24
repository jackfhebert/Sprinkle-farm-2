// Gumdrop Invaders: the rules (pure, no DOM), a Space Invaders–style game.
//
// A fleet of little gumdrop saucers marches back and forth across the sky,
// stepping down a row each time it reaches the edge, and dropping jelly
// beans. The farmer runs along the ground with a sprinkle blaster. Fluffy
// cotton candy clouds give cover; jelly beans (and your own shots) bite
// pieces out of them, and saucers that sink low enough beam them up.
// The fewer saucers are left, the faster they march.
//
// Now and then the big Gumdrop Mothership crosses the top: hit it for bonus
// points and a power-up to catch (triple sprinkle spray, rapid fire, or a
// gumball bubble that blocks one hit).
//
//   You win when every saucer is popped.
//   You lose if the fleet reaches the ground or the farmer's hearts run out.
//
// Levels 11 to 15 are dreamy and strange: shots that wiggle up in waves
// and bounce off the walls past a swaying fleet; a fleet that slides the
// opposite way to you; a turning mandala of saucers; wobbly lava lamp blobs
// that split when popped (and sometimes merge); and all of that at once.
//
// World units: x right, y DOWN (like the screen), the ground at y = GROUND.
// Losing a round costs nothing on the farm.

export const WORLD_W = 900;
export const NARROW_W = 520;           // the world on a phone held upright
export const WORLD_H = 640;
export const GROUND = 600;              // the farmer's feet
export const MUZZLE_Y = GROUND - 62;    // where sprinkle shots start
export const FARMER_SPEED = 380;
export const FARMER_HALF = 22;          // half the farmer's width, for hits
export const FARMER_TOP = GROUND - 58;
export const MARGIN = 34;               // how close the fleet comes to the sides
export const STEP_X = 14;
export const DROP = 24;
export const CELL_X = 64;
export const CELL_Y = 48;
export const SAUCER_R = 20;
export const SHOT_SPEED = 640;
export const COOLDOWN = 0.28;
export const START_LIVES = 3;
export const INVULN = 1.6;              // seconds of flashing after a hit
export const SHIELD_Y = 468;
/** Where the clouds sit across a world w wide: four (or n), or three on a narrow one. */
export const shieldXs = (w, n = 4) => (w < 700 || n === 3 ? [0.2, 0.5, 0.8] : [0.2, 0.4, 0.6, 0.8]).map((f) => Math.round(w * f));
/** How many columns of saucers fit in a world w wide, leaving room to march. */
export const colsFor = (w) => Math.floor((w - 2 * MARGIN - 100) / CELL_X) + 1;
export const BLOB_R = 13;
export const BLOB_HP = 3;
export const MOTHER_Y = 46;
export const MOTHER_SPEED = 150;
export const MOTHER_EVERY = [13, 21];   // seconds between visits
export const POWER_SECS = 8;
export const READY_SECS = 1.2;
export const MIRROR_SPEED = 260;        // how fast a mirror fleet glides to its spot
export const LAVA_R = [0, 16, 24, 34];  // a lava blob's size by how many splits it has left
export const MERGE_MAX = 4;             // lava blobs merge at most this many times a round
const MERGE_WAIT = 5;                   // seconds after a split before a blob can merge

/** Saucer kinds, top rows first: points, colour name (for the scene). */
export const KINDS = Object.freeze({
  grape: { points: 30 },
  lime: { points: 20 },
  strawberry: { points: 10 },
});
const ROWS_OF = {
  3: ['grape', 'lime', 'strawberry'],
  4: ['grape', 'lime', 'lime', 'strawberry'],
  5: ['grape', 'lime', 'lime', 'strawberry', 'strawberry'],
};

/**
 * The levels. step: seconds between marching steps with the whole fleet
 * there (it gets faster as they're popped); bomb: seconds between jelly
 * beans (about); bombs: most falling at once; fall: jelly bean speed;
 * tough: how many top rows of saucers need two hits (true: one);
 * clouds: 3 for fewer clouds; nibbled: clouds start bitten; mother: seconds
 * between Motherships; motherSpeed.
 * The strange ones (trippy: the sky shifts colour):
 *   wave: { amp, len, sway }: shots wiggle up in waves (and bounce off the
 *     walls); the fleet sways side to side.
 *   mirror: the fleet slides the opposite way to the farmer, and sinks a
 *     row every `sink` seconds.
 *   mandala: { rings: [count, radius, spin]... , y }: saucers on turning
 *     rings round a middle that sinks every `sink` seconds.
 *   lava: { blobs, size, floor }: wobbly blobs bobbing up and down, that
 *     split when popped; the lowest they go sinks every `sink` seconds.
 *   split: mandala saucers of this size split in two when popped.
 */
export const LEVELS = Object.freeze([
  { name: 'Sprinkle Skies', rows: 3, cols: 8, step: 0.85, bomb: 1.7, bombs: 2, fall: 170, top: 90 },
  { name: 'Gumdrop Fleet', rows: 4, cols: 9, step: 0.75, bomb: 1.3, bombs: 3, fall: 195, top: 90 },
  { name: 'Rainbow Rush', rows: 5, cols: 9, step: 0.66, bomb: 1.0, bombs: 4, fall: 220, top: 96 },
  { name: 'The Mothership', rows: 5, cols: 10, step: 0.6, bomb: 0.8, bombs: 5, fall: 240, top: 100, tough: true, mother: [8, 13] },
  { name: 'Jelly Storm', rows: 4, cols: 9, step: 0.66, bomb: 0.7, bombs: 5, fall: 255, top: 96 },
  { name: 'Tough Crowd', rows: 5, cols: 9, step: 0.62, bomb: 0.85, bombs: 4, fall: 240, top: 96, tough: 2 },
  { name: 'Thin Clouds', rows: 5, cols: 9, step: 0.62, bomb: 0.8, bombs: 4, fall: 245, top: 96, tough: 1, clouds: 3, nibbled: true },
  { name: 'Low Flyers', rows: 4, cols: 10, step: 0.6, bomb: 0.8, bombs: 4, fall: 245, top: 130 },
  { name: 'Mothership Mania', rows: 5, cols: 9, step: 0.6, bomb: 0.75, bombs: 5, fall: 250, top: 100, tough: 1, mother: [3, 6], motherSpeed: 200 },
  { name: 'Grand Fleet', rows: 5, cols: 10, step: 0.58, bomb: 0.72, bombs: 5, fall: 255, top: 100, tough: 1, clouds: 3, mother: [6, 10], motherSpeed: 180 },
  { name: 'Wavy Gravy', trippy: true, say: 'Your shots wiggle! Stand to the side.', rows: 4, cols: 9, step: 0.7, bomb: 1.1, bombs: 3, fall: 210, top: 96, wave: { amp: 44, len: 230, sway: 20 } },
  { name: 'Mirror Mirror', trippy: true, say: 'They glide the opposite way to you!', rows: 4, cols: 9, step: 0.6, bomb: 1.1, bombs: 3, fall: 210, top: 90, mirror: true, sink: 6 },
  {
    name: 'Kaleidoscope', trippy: true, say: 'Pop the spinning mandala!', rows: 3, cols: 0, step: 0.6, bomb: 0.95, bombs: 3, fall: 215, top: 240, sink: 8,
    mandala: { rings: [[14, 165, 0.35], [10, 115, -0.5], [6, 65, 0.7]] },
  },
  { name: 'Lava Lamp', trippy: true, say: 'Big blobs split in two!', rows: 3, cols: 0, step: 0.6, bomb: 1.2, bombs: 3, fall: 200, top: 200, sink: 8, lava: { blobs: 4, size: 3, floor: 330 } },
  {
    name: 'Far Out', trippy: true, say: 'Far out! Everything at once.', rows: 3, cols: 0, step: 0.6, bomb: 1.1, bombs: 3, fall: 210, top: 230, sink: 10, split: 2,
    wave: { amp: 40, len: 240, sway: 0 },
    mandala: { rings: [[10, 150, 0.3], [6, 92, -0.42]] },
  },
  // ---- Saucer Landing (16 to 30): now you're the gumdrops! ----
  // land: you pick saucers to dive and steer them down past the farmer (a
  // robot) to land on the ground. goal: landings to win; divers: how many can
  // dive at once; dive: how fast they sink; walk, reload, miss: the farmer's
  // speed (of 1), seconds between shots and how far off he aims (px); par:
  // seconds for 3 stars.
  ...[
    { name: 'Your Turn, Gumdrops!', say: 'Tap a saucer to dive! Steer it to the ground', goal: 4, divers: 1, dive: 120, walk: 0.55, reload: 0.8, miss: 70, bomb: 2.2, bombs: 1 , par: 35 },
    { name: 'Dive Dive Dive', say: 'Land five saucers!', goal: 5, divers: 1, dive: 125, walk: 0.6, reload: 0.75, miss: 60, bomb: 2, bombs: 1 , par: 40 },
    { name: 'Cloud Cover', say: 'Hide behind the clouds on the way down', goal: 5, divers: 1, dive: 125, walk: 0.65, reload: 0.6, miss: 45, bomb: 2, bombs: 1 , par: 50 },
    { name: 'Two at Once', say: 'Two saucers can dive at once!', goal: 6, divers: 2, dive: 125, walk: 0.65, reload: 0.65, miss: 50, bomb: 1.8, bombs: 2 , par: 30 },
    { name: 'Bean Drop', say: 'Jelly beans make the farmer dizzy!', goal: 6, divers: 2, dive: 125, walk: 0.7, reload: 0.6, miss: 45, bomb: 0.9, bombs: 3 , par: 30 },
    { name: 'Quick Farmer', say: 'This farmer runs fast!', goal: 6, divers: 2, dive: 130, walk: 0.9, reload: 0.6, miss: 45, bomb: 1.6, bombs: 2 , par: 30 },
    { name: 'Thin Cover', say: 'The clouds are thin and nibbled', goal: 6, divers: 2, dive: 130, walk: 0.75, reload: 0.55, miss: 40, bomb: 1.6, bombs: 2, clouds: 3, nibbled: true , par: 28 },
    { name: 'Sharp Shooter', say: 'He aims well. Zig and zag!', goal: 6, divers: 2, dive: 130, walk: 0.75, reload: 0.55, miss: 22, bomb: 1.5, bombs: 2 , par: 45 },
    { name: 'Three Divers', say: 'Three at once!', goal: 7, divers: 3, dive: 130, walk: 0.8, reload: 0.5, miss: 35, bomb: 1.5, bombs: 2 , par: 28 },
    { name: 'Wiggly Shots', say: 'His shots wiggle! Watch out', goal: 7, divers: 2, dive: 130, walk: 0.75, reload: 0.55, miss: 30, bomb: 1.6, bombs: 2, wave: { amp: 40, len: 230, sway: 16 }, trippy: true , par: 55 },
    { name: 'Mirror Dive', say: 'The fleet glides the other way to him', goal: 7, divers: 2, dive: 135, walk: 0.8, reload: 0.5, miss: 30, bomb: 1.5, bombs: 2, mirror: true, trippy: true , par: 35 },
    { name: 'Busy Blaster', say: 'He fires fast!', goal: 7, divers: 2, dive: 135, walk: 0.8, reload: 0.35, miss: 35, bomb: 1.4, bombs: 3 , par: 45 },
    { name: 'Speedy Saucers', say: 'Your saucers dive faster', goal: 8, divers: 3, dive: 175, walk: 0.85, reload: 0.45, miss: 28, bomb: 1.4, bombs: 3 , par: 28 },
    { name: 'Bean Storm', say: 'Lots of jelly beans!', goal: 8, divers: 3, dive: 140, walk: 0.9, reload: 0.4, miss: 28, bomb: 0.7, bombs: 5 , par: 30 },
    { name: 'The Big Landing', say: 'Everything! Land ten saucers', goal: 10, divers: 3, dive: 145, walk: 0.9, reload: 0.4, miss: 26, bomb: 1.1, bombs: 4, clouds: 3 , par: 40 },
  ].map((o) => ({ rows: 4, cols: 9, step: 0.7, fall: 200, top: 96, land: true, par: 60, ...o })),
]);
/** Is this level played as the gumdrops? */
export const isLanding = (s) => Boolean(s?.level?.land);
export const DIZZY_SECS = 3;            // a bonked saucer sits dizzy in the fleet this long
export const STEER_SPEED = 300;         // how fast you can steer a diving saucer sideways
export const STUN_SECS = 1.4;           // a jelly bean on the farmer: no shooting for this long
/** How the fleet moves: in rows (marching, or mirroring), a mandala, or lava blobs. */
export const modeOf = (L) => (L.mandala ? 'mandala' : L.lava ? 'lava' : 'grid');

export const POWERS = Object.freeze(['triple', 'rapid', 'bubble']);
export const POWER_NAMES = Object.freeze({ triple: 'Triple spray!', rapid: 'Rapid fire!', bubble: 'Gumball bubble!' });

// ---- A new round ----------------------------------------------------------------------------

let nextId = 1;

function makeShields(w, level = {}) {
  // Each cloud: an arch of fluffy blobs, two rows.
  const shields = [];
  const hp = level.nibbled ? BLOB_HP - 1 : BLOB_HP;
  for (const cx of shieldXs(w, level.clouds)) {
    const blobs = [];
    for (let i = 0; i < 5; i++) blobs.push({ x: cx - 44 + i * 22, y: SHIELD_Y - 10 - (i === 0 || i === 4 ? -4 : 0), hp });
    for (let i = 0; i < 4; i++) blobs.push({ x: cx - 33 + i * 22, y: SHIELD_Y + 10, hp });
    blobs.push({ x: cx, y: SHIELD_Y - 26, hp });
    shields.push({ x: cx, blobs });
  }
  return shields;
}

/**
 * A new round. opts.width: the world's width (WORLD_W, or NARROW_W on a
 * phone held upright: fewer columns and three clouds, so nothing is tiny).
 */
export function newRound(rng = Math.random, levelIndex = 0, opts = {}) {
  const W = opts.width ?? WORLD_W;
  const base = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, levelIndex))];
  const level = { ...base, cols: Math.min(base.cols, colsFor(W)) };
  const rows = ROWS_OF[level.rows];
  const narrow = W < 700;
  const saucers = [];
  const toughRows = level.tough === true ? 1 : level.tough || 0;
  const mode = modeOf(level);
  if (mode === 'grid') {
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const kind = rows[r];
        const hp = r < toughRows ? 2 : 1;
        saucers.push({ id: nextId++, row: r, col: c, kind, hp, max: hp, alive: true, size: 1 });
      }
    }
  } else if (mode === 'mandala') {
    // Rings, outside in: fewer saucers on a narrow world.
    level.mandala.rings.forEach(([n0], ring) => {
      const n = narrow ? Math.max(3, Math.round(n0 * 0.75)) : n0;
      for (let i = 0; i < n; i++) {
        saucers.push({ id: nextId++, row: ring, col: i, ring, a: (i / n) * Math.PI * 2, kind: ['strawberry', 'lime', 'grape'][ring % 3], hp: 1, max: 1, alive: true, size: level.split ?? 1 });
      }
    });
  } else {
    // Lava blobs, spread across, bobbing at different times.
    const n = narrow ? Math.max(2, level.lava.blobs - 1) : level.lava.blobs;
    for (let i = 0; i < n; i++) {
      saucers.push(lavaBlob(level.lava.size, (W * (i + 0.5)) / n, level.top + (i % 2) * 50, (i % 2 ? 1 : -1) * (40 + i * 7), i * 1.7));
    }
  }
  const width = (level.cols - 1) * CELL_X;
  const fleet = { x: (W - width) / 2, y: level.top, dir: 1, timer: 0, frame: 0, sinkT: 0, spin: [], floor: level.lava?.floor ?? 0 };
  if (mode === 'mandala') { fleet.x = W / 2; fleet.spin = level.mandala.rings.map(() => 0); }
  return {
    levelIndex, level, W,
    phase: 'ready',     // ready | play | won | lost
    timer: 0,
    time: 0,
    farmer: { x: W / 2, target: null, dir: 0, lives: START_LIVES, invuln: 0, cooldown: 0 },
    fleet,
    saucers,
    total: saucers.reduce((n, sc) => n + (2 ** sc.size - 1), 0),
    merges: 0,
    shields: makeShields(W, level),
    shots: [],
    bombs: [],
    bombTimer: level.bomb * 1.5,
    mother: null,
    motherTimer: between(level.mother ?? MOTHER_EVERY, rng),
    drops: [],          // power-ups falling
    power: null,        // { kind, left }
    score: 0,
    stats: { popped: 0, mother: 0, hits: 0 },
    why: null,
    events: [],
    landed: 0, ctrl: null, steer: { x: null, dir: 0 }, aimErr: 0, aimT: 0,
  };
}

const between = ([a, b], rng) => a + rng() * (b - a);

const KIND_OF_SIZE = ['grape', 'grape', 'lime', 'strawberry'];
/** A lava lamp blob: size 3 splits into two 2s, a 2 into two 1s, and a 1 just pops. */
function lavaBlob(size, x, y, vx, phase) {
  return { id: nextId++, row: 0, col: 0, free: true, size, kind: KIND_OF_SIZE[size], hp: 1, max: 1, alive: true, x, y, vx, vy: 0, phase, born: -99 };
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** How fast each mandala ring turns now (faster as the saucers are popped). */
export function spinRate(s, ring) {
  const left = aliveSaucers(s).length / Math.max(1, s.saucers.length);
  return s.level.mandala.rings[ring][2] * (1 + 0.8 * (1 - left));
}
/** A mandala ring's radius (it breathes in and out a little). */
export const ringRadius = (s, ring, time = s.time) => s.level.mandala.rings[ring][1] * (1 + 0.06 * Math.sin(time * 0.9));
/** The fleet's sway on a wavy level, for a row. */
const swayX = (s, row, time) => (s.level.wave?.sway ? s.level.wave.sway * Math.sin(time * 1.4 + row * 0.9) : 0);

/** Where a saucer is now (or `ahead` seconds from now, a good guess: for aiming). */
export function saucerAt(s, sc, ahead = 0) {
  if (sc.free) return { x: sc.x + sc.vx * ahead, y: sc.y + sc.vy * ahead };
  if (s.level.mandala) {
    const a = s.fleet.spin[sc.ring] + sc.a + spinRate(s, sc.ring) * ahead, r = ringRadius(s, sc.ring, s.time + ahead);
    return { x: s.fleet.x + Math.cos(a) * r, y: s.fleet.y + Math.sin(a) * r };
  }
  return { x: s.fleet.x + sc.col * CELL_X + swayX(s, sc.row, s.time + ahead), y: s.fleet.y + sc.row * CELL_Y };
}
/** A saucer's size, for hits (lava blobs and split saucers differ). */
export function saucerR(s, sc) {
  if (sc.dive) return SAUCER_R;
  if (sc.free) return LAVA_R[sc.size];
  if (s.level.split) return sc.size > 1 ? 24 : 17;
  return SAUCER_R;
}
export const aliveSaucers = (s) => s.saucers.filter((sc) => sc.alive);

/** Seconds between marching steps now: faster as the fleet thins out. */
export function stepInterval(s) {
  const left = Math.min(1, aliveSaucers(s).length / s.total);
  return Math.max(0.05, s.level.step * (0.12 + 0.88 * left));
}

// ---- The farmer ----------------------------------------------------------------------------

/** Walk towards x (mouse or finger), or stop following with null. */
export function setTarget(s, x) {
  s.farmer.target = x == null ? null : Math.max(FARMER_HALF, Math.min(s.W - FARMER_HALF, x));
}
/** Keys: -1 left, 0 stop, 1 right (overrides the target while held). */
export function setDir(s, dir) {
  s.farmer.dir = Math.sign(dir);
  if (dir) s.farmer.target = null;
}

export const canFire = (s) => s.phase === 'play' && s.farmer.cooldown <= 0 && !(s.farmer.stun > 0)
  && s.shots.length < (s.power?.kind === 'rapid' ? 3 : 1);

/** Where a shot fired from x will be when it has gone d up (it wiggles on a wavy level, bouncing off the walls). */
export function shotX(s, x, d, vx = 0) {
  const W = s.level.wave;
  if (!W) return x + (vx * d) / SHOT_SPEED;
  return bounceX(s, x + (vx * d) / SHOT_SPEED + W.amp * Math.sin((d / W.len) * Math.PI * 2));
}
/** Fold x back inside the walls (as if it bounced off them). */
function bounceX(s, x) {
  const lo = 6, span = s.W - 12, p = ((((x - lo) % (2 * span)) + 2 * span) % (2 * span));
  return lo + (p > span ? 2 * span - p : p);
}

/** Fire the sprinkle blaster. */
export function fire(s) {
  if (!canFire(s)) return false;
  const f = s.farmer;
  const spread = s.power?.kind === 'triple' ? [-150, 0, 150] : [0];
  for (const vx of spread) s.shots.push({ id: nextId++, x: f.x, y: MUZZLE_Y, vx, vy: -SHOT_SPEED, x0: f.x, d: 0 });
  f.cooldown = s.power?.kind === 'rapid' ? 0.12 : s.level.reload ?? COOLDOWN;
  s.events.push({ type: 'fire', x: f.x, y: MUZZLE_Y, n: spread.length });
  return true;
}

// ---- The clock -------------------------------------------------------------------------------

export function step(s, dt, rng = Math.random) {
  s.time += dt;
  s.timer += dt;
  if (s.phase === 'won' || s.phase === 'lost') {
    moveFarmer(s, dt);
    return;
  }
  if (s.phase === 'ready') {
    moveFarmer(s, dt);
    if (s.timer >= READY_SECS) { s.phase = 'play'; s.timer = 0; s.events.push({ type: 'go' }); }
    return;
  }
  // Small fixed steps so fast things don't skip through each other.
  let left = dt;
  while (left > 0 && s.phase === 'play') {
    const h = Math.min(1 / 120, left);
    left -= h;
    tick(s, h, rng);
  }
}

function moveFarmer(s, h) {
  const f = s.farmer;
  let v = 0;
  const top = FARMER_SPEED * (s.level.walk ?? 1);
  if (f.dir) v = f.dir * top;
  else if (f.target != null) {
    const d = f.target - f.x;
    v = Math.abs(d) < 2 ? 0 : Math.sign(d) * Math.min(top, Math.abs(d) * 12);
  }
  f.x = Math.max(FARMER_HALF, Math.min(s.W - FARMER_HALF, f.x + v * h));
  f.moving = v;
}

function tick(s, h, rng) {
  const f = s.farmer;
  if (s.level.land) landTick(s, h, rng);
  moveFarmer(s, h);
  f.cooldown = Math.max(0, f.cooldown - h);
  f.invuln = Math.max(0, f.invuln - h);
  if (s.power) {
    s.power.left -= h;
    if (s.power.left <= 0) { s.events.push({ type: 'powerEnd', kind: s.power.kind }); s.power = null; }
  }
  const mode = modeOf(s.level);
  if (mode === 'grid' && !s.level.mirror) march(s, h);
  else {
    // The fleet's little lights still blink in time (and the march sound plays).
    const fl = s.fleet;
    fl.timer += h;
    if (fl.timer >= stepInterval(s)) { fl.timer = 0; fl.frame ^= 1; s.events.push({ type: 'march', frame: fl.frame }); }
    if (s.level.sink) {
      fl.sinkT += h;
      if (fl.sinkT >= s.level.sink) {
        fl.sinkT = 0;
        if (mode === 'lava') fl.floor += DROP * 0.75; else fl.y += DROP;
        s.events.push({ type: 'descend', y: fl.y });
      }
    }
    if (s.level.mirror) mirrorFleet(s, h);
    if (mode === 'mandala') s.level.mandala.rings.forEach((_, i) => { fl.spin[i] += spinRate(s, i) * h; });
    if (mode === 'lava') lavaMove(s, h);
    fleetReach(s);
  }
  if (s.phase !== 'play') return;
  dropBombs(s, h, rng);
  moveShots(s, h, rng);
  moveBombs(s, h);
  if (s.phase !== 'play') return;
  if (s.level.land) return;
  moveMother(s, h, rng);
  moveDrops(s, h);
  if (!aliveSaucers(s).length) end(s, 'won', 'cleared');
}

/** The fleet steps sideways; at the edge it drops a row and turns round. */
function march(s, h) {
  const fl = s.fleet;
  fl.timer += h;
  if (fl.timer < stepInterval(s)) return;
  fl.timer = 0;
  fl.frame ^= 1;
  const alive = aliveSaucers(s);
  const minC = Math.min(...alive.map((sc) => sc.col)), maxC = Math.max(...alive.map((sc) => sc.col));
  const nx = fl.x + fl.dir * STEP_X;
  if (nx + minC * CELL_X < MARGIN || nx + maxC * CELL_X > s.W - MARGIN) {
    if (!s.level.land) fl.y += DROP;
    fl.dir *= -1;
    s.events.push({ type: 'descend', y: fl.y });
  } else {
    fl.x = nx;
  }
  s.events.push({ type: 'march', frame: fl.frame });
  fleetReach(s);
}

/** Low saucers beam up any cotton candy they reach; if they reach the farmer, they've landed. */
function fleetReach(s) {
  if (s.level.land) return; // (divers land on purpose)
  const alive = aliveSaucers(s);
  if (!alive.length) return;
  let lowest = -Infinity;
  for (const sc of alive) {
    const p = saucerAt(s, sc), r = saucerR(s, sc);
    lowest = Math.max(lowest, p.y + r);
    if (p.y + r < SHIELD_Y - 40) continue;
    for (const sh of s.shields) {
      for (const b of sh.blobs) {
        if (b.hp > 0 && Math.abs(b.x - p.x) < r + BLOB_R && Math.abs(b.y - p.y) < r + BLOB_R - 4) {
          b.hp = 0;
          s.events.push({ type: 'beam', x: b.x, y: b.y });
        }
      }
    }
  }
  // Landed: game over (on the farm, nothing is lost).
  if (lowest >= FARMER_TOP) end(s, 'lost', 'landed');
}

/** Where a mirror fleet wants to be for a farmer at x: its middle opposite them. */
export function mirrorFleetX(s, fx) {
  const alive = aliveSaucers(s);
  if (!alive.length) return s.fleet.x;
  const minC = Math.min(...alive.map((sc) => sc.col)), maxC = Math.max(...alive.map((sc) => sc.col));
  const want = s.W - fx - ((minC + maxC) / 2) * CELL_X;
  return Math.max(MARGIN - minC * CELL_X, Math.min(s.W - MARGIN - maxC * CELL_X, want));
}
function mirrorFleet(s, h) {
  const d = mirrorFleetX(s, s.farmer.x) - s.fleet.x, mv = MIRROR_SPEED * h;
  s.fleet.x += Math.abs(d) <= mv ? d : Math.sign(d) * mv;
}

/** Lava blobs: drift across, bob up and down (never below the floor), and now and then merge. */
function lavaMove(s, h) {
  const fl = s.fleet;
  const alive = aliveSaucers(s);
  for (const b of alive) {
    const r = LAVA_R[b.size];
    const top = s.level.top - 40 + r, low = Math.max(top + 40, fl.floor - r);
    const want = (top + low) / 2 + ((low - top) / 2) * Math.sin(s.time * 0.5 + b.phase);
    b.vy += ((want - b.y) * 1.2 - b.vy) * Math.min(1, h * 2);
    b.x += b.vx * h;
    b.y = Math.min(low, b.y + b.vy * h);
    if (b.x < MARGIN + r - 10) { b.x = MARGIN + r - 10; b.vx = Math.abs(b.vx); }
    if (b.x > s.W - MARGIN - r + 10) { b.x = s.W - MARGIN - r + 10; b.vx = -Math.abs(b.vx); }
  }
  // Two small blobs bumping together merge into a bigger one (a few times a round).
  if (s.merges >= MERGE_MAX) return;
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i], b = alive[j];
      if (a.size !== b.size || a.size >= s.level.lava.size || s.time - a.born < MERGE_WAIT || s.time - b.born < MERGE_WAIT) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) > LAVA_R[a.size] * 1.6) continue;
      a.alive = false; b.alive = false;
      const m = lavaBlob(a.size + 1, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.vx + b.vx) / 2 || 40, a.phase);
      m.born = s.time;
      s.saucers.push(m);
      s.merges++;
      s.total += 1;
      s.events.push({ type: 'merge', x: m.x, y: m.y, id: m.id });
      return;
    }
  }
}

function dropBombs(s, h, rng) {
  s.bombTimer -= h;
  if (s.bombTimer > 0 || s.bombs.length >= s.level.bombs) return;
  s.bombTimer = s.level.bomb * (0.6 + rng() * 0.8);
  const alive = aliveSaucers(s).filter((sc) => !sc.dive && !(sc.dizzy > 0));
  if (!alive.length) return;
  if (modeOf(s.level) !== 'grid') {
    // Any saucer with nothing just below it can drop one.
    const pos = new Map(alive.map((sc) => [sc, saucerAt(s, sc)]));
    const can = alive.filter((sc) => { const p = pos.get(sc); return !alive.some((o) => o !== sc && Math.abs(pos.get(o).x - p.x) < 24 && pos.get(o).y > p.y && pos.get(o).y - p.y < 110); });
    if (!can.length) return;
    const near = (a, b) => (Math.abs(pos.get(a).x - s.farmer.x) < Math.abs(pos.get(b).x - s.farmer.x) ? a : b);
    const shooter = rng() < 0.5 ? can.reduce(near) : can[Math.floor(rng() * can.length)];
    const p = pos.get(shooter);
    s.bombs.push({ id: nextId++, x: p.x, y: p.y + saucerR(s, shooter), vy: s.level.fall * (0.9 + rng() * 0.2), spin: rng() });
    s.events.push({ type: 'bomb', x: p.x, y: p.y, id: shooter.id });
    return;
  }
  const cols = [...new Set(alive.map((sc) => sc.col))];
  // Half the time from right over the farmer, else any column.
  let col;
  if (rng() < 0.5) {
    col = cols.reduce((a, c) => (Math.abs(s.fleet.x + c * CELL_X - s.farmer.x) < Math.abs(s.fleet.x + a * CELL_X - s.farmer.x) ? c : a), cols[0]);
  } else {
    col = cols[Math.floor(rng() * cols.length)];
  }
  const shooter = alive.filter((sc) => sc.col === col).reduce((a, sc) => (sc.row > a.row ? sc : a));
  const p = saucerAt(s, shooter);
  s.bombs.push({ id: nextId++, x: p.x, y: p.y + SAUCER_R, vy: s.level.fall * (0.9 + rng() * 0.2), spin: rng() });
  s.events.push({ type: 'bomb', x: p.x, y: p.y, id: shooter.id });
}

/** Bite a blob of cloud at (x, y), if there's one there. */
function hitShield(s, x, y, r) {
  for (const sh of s.shields) {
    if (Math.abs(sh.x - x) > 70) continue;
    for (const b of sh.blobs) {
      if (b.hp <= 0) continue;
      const br = BLOB_R * (0.55 + 0.45 * b.hp / BLOB_HP);
      if (Math.hypot(b.x - x, b.y - y) < br + r) {
        b.hp -= 1;
        s.events.push({ type: 'chomp', x: b.x, y: b.y, gone: b.hp <= 0 });
        return true;
      }
    }
  }
  return false;
}

function moveShots(s, h, rng = Math.random) {
  for (const sh of [...s.shots]) {
    if (s.level.wave) {
      // Wiggling up in waves (bouncing off the walls).
      sh.d = (sh.d ?? 0) + SHOT_SPEED * h;
      const nx = shotX(s, sh.x0 ?? sh.x, sh.d, sh.vx);
      sh.dx = nx - sh.x;
      sh.x = nx;
      sh.y += sh.vy * h;
    } else {
      sh.x += sh.vx * h;
      sh.y += sh.vy * h;
    }
    const gone = () => { s.shots = s.shots.filter((o) => o !== sh); };
    if (sh.y < -20 || sh.x < -20 || sh.x > s.W + 20) { gone(); continue; }
    // A saucer?
    const hit = aliveSaucers(s).filter((sc) => !(sc.dizzy > 0)).find((sc) => { const p = saucerAt(s, sc), r = saucerR(s, sc); return Math.abs(p.x - sh.x) < r + 2 && Math.abs(p.y - sh.y) < r - 2; });
    if (hit) {
      gone();
      if (s.level.land) { bonkSaucer(s, hit); continue; }
      hit.hp -= 1;
      const p = saucerAt(s, hit);
      if (hit.hp > 0) { s.events.push({ type: 'bonk', x: p.x, y: p.y, id: hit.id }); continue; }
      hit.alive = false;
      const pts = KINDS[hit.kind].points;
      s.score += pts;
      s.stats.popped += 1;
      s.events.push({ type: 'pop', x: p.x, y: p.y, kind: hit.kind, points: pts, id: hit.id, size: hit.size });
      if (hit.size > 1) split(s, hit, p);
      continue;
    }
    // The mothership?
    const m = s.mother;
    if (m && Math.abs(m.x - sh.x) < 46 && Math.abs(m.y - sh.y) < 20) {
      gone();
      const pts = [100, 150, 300][Math.floor(Math.abs(m.x) * 7) % 3];
      s.score += pts;
      s.stats.mother += 1;
      s.mother = null;
      s.motherTimer = between(s.level.mother ?? MOTHER_EVERY, rng);
      const kind = POWERS[(s.stats.mother - 1 + Math.floor(Math.abs(m.x))) % POWERS.length];
      s.drops.push({ id: nextId++, x: Math.max(40, Math.min(s.W - 40, m.x)), y: m.y + 10, kind });
      s.events.push({ type: 'motherHit', x: m.x, y: m.y, points: pts, kind });
      continue;
    }
    // A jelly bean? Pop it in the air.
    const bean = s.bombs.find((b) => Math.abs(b.x - sh.x) < 9 && Math.abs(b.y - sh.y) < 14);
    if (bean) {
      gone();
      s.bombs = s.bombs.filter((b) => b !== bean);
      s.events.push({ type: 'zap', x: bean.x, y: bean.y });
      continue;
    }
    // Your own cloud (from underneath).
    if (hitShield(s, sh.x, sh.y, 3)) gone();
  }
}

/** A big one popped: out come two smaller ones. */
function split(s, sc, p) {
  if (sc.free) {
    for (const d of [-1, 1]) {
      const b = lavaBlob(sc.size - 1, p.x + d * LAVA_R[sc.size] * 0.5, p.y, d * (60 + Math.abs(sc.vx) * 0.5), sc.phase + d);
      b.born = s.time;
      b.vy = -40;
      s.saucers.push(b);
    }
  } else {
    // On a mandala ring: two little ones either side of where it was.
    const da = 0.1 * (150 / s.level.mandala.rings[sc.ring][1]);
    for (const d of [-1, 1]) s.saucers.push({ ...sc, id: nextId++, a: sc.a + d * da, size: sc.size - 1, kind: 'grape', hp: 1, max: 1, alive: true });
  }
  s.events.push({ type: 'split', x: p.x, y: p.y, size: sc.size - 1 });
}

function moveBombs(s, h) {
  const f = s.farmer;
  for (const b of [...s.bombs]) {
    b.y += b.vy * h;
    const gone = () => { s.bombs = s.bombs.filter((o) => o !== b); };
    if (hitShield(s, b.x, b.y, 4)) { gone(); continue; }
    if (b.y >= FARMER_TOP && b.y <= GROUND && Math.abs(b.x - f.x) < FARMER_HALF) {
      gone();
      if (s.level.land) { f.stun = STUN_SECS; s.events.push({ type: 'farmerDizzy', x: f.x }); continue; }
      if (f.invuln > 0) continue;
      if (s.power?.kind === 'bubble') {
        s.power = null;
        f.invuln = 0.6;
        s.events.push({ type: 'bubblePop', x: f.x });
        continue;
      }
      f.lives -= 1;
      f.invuln = INVULN;
      s.stats.hits += 1;
      s.events.push({ type: 'farmerHit', x: f.x, lives: f.lives });
      if (f.lives <= 0) { end(s, 'lost', 'hearts'); return; }
      continue;
    }
    if (b.y > GROUND + 4) { gone(); s.events.push({ type: 'splat', x: b.x }); }
  }
}

function moveMother(s, h, rng) {
  if (!s.mother) {
    s.motherTimer -= h;
    if (s.motherTimer <= 0) {
      const dir = rng() < 0.5 ? 1 : -1;
      s.mother = { x: dir > 0 ? -60 : s.W + 60, y: MOTHER_Y, dir };
      s.events.push({ type: 'mother', dir });
    }
    return;
  }
  s.mother.x += s.mother.dir * motherSpeed(s) * h;
  if (s.mother.x < -80 || s.mother.x > s.W + 80) {
    s.mother = null;
    s.motherTimer = between(s.level.mother ?? MOTHER_EVERY, rng);
  }
}

export const motherSpeed = (s) => s.level.motherSpeed ?? MOTHER_SPEED;

function moveDrops(s, h) {
  for (const d of [...s.drops]) {
    d.y += 150 * h;
    if (d.y >= FARMER_TOP && Math.abs(d.x - s.farmer.x) < FARMER_HALF + 14) {
      s.drops = s.drops.filter((o) => o !== d);
      s.power = { kind: d.kind, left: d.kind === 'bubble' ? POWER_SECS * 1.5 : POWER_SECS };
      s.events.push({ type: 'powerUp', kind: d.kind, x: d.x });
    } else if (d.y > GROUND + 10) {
      s.drops = s.drops.filter((o) => o !== d);
    }
  }
}

function end(s, phase, why) {
  if (s.phase === 'won' || s.phase === 'lost') return;
  s.phase = phase;
  s.why = why;
  s.timer = 0;
  s.shots = [];
  s.bombs = [];
  s.events.push({ type: phase === 'won' ? 'win' : 'lose', why });
}

// ---- Summary ------------------------------------------------------------------------------------

export function summary(s) {
  const won = s.phase === 'won';
  if (s.level.land) {
    const par = s.level.par ?? 60, time = Math.round(s.landT ?? 0);
    return { won, why: s.why, land: true, landed: s.landed, goal: s.level.goal, time, par, bonks: s.stats.hits, level: s.levelIndex, score: s.landed, popped: 0, total: 0,
      stars: won ? ((s.landT ?? 0) <= par ? 3 : (s.landT ?? 0) <= par * 1.6 ? 2 : 1) : 0 };
  }
  return {
    won,
    why: s.why,
    score: s.score,
    popped: s.stats.popped,
    total: s.total,
    level: s.levelIndex,
    // Stars: 1 for winning, +1 for not losing a heart, +1 for hitting the mothership.
    stars: won ? 1 + (s.farmer.lives === START_LIVES ? 1 : 0) + (s.stats.mother > 0 ? 1 : 0) : 0,
  };
}

// ---- A robot player (for the tests, and ?demo) ------------------------------------------------

/** Where to stand to hit a saucer with a shot fired from there now (a good guess). */
export function aimFor(s, sc) {
  let p = saucerAt(s, sc);
  for (let k = 0; k < 3; k++) p = saucerAt(s, sc, Math.max(0, MUZZLE_Y - p.y) / SHOT_SPEED);
  // A wavy shot wiggles to the side on its way up (ignoring the walls): stand off by that much.
  const d = Math.max(0, MUZZLE_Y - p.y);
  const x = s.level.wave ? p.x - s.level.wave.amp * Math.sin((d / s.level.wave.len) * Math.PI * 2) : p.x;
  return { x, y: p.y };
}

export function autoplay(s) {
  if (s.phase !== 'play') return;
  const f = s.farmer;
  // Dodge a jelly bean about to land on the farmer.
  const danger = s.bombs.filter((b) => b.y > FARMER_TOP - 200 && b.y < GROUND && Math.abs(b.x - f.x) < FARMER_HALF + 26);
  if (danger.length && f.invuln <= 0.2) {
    const b = danger.reduce((a, c) => (c.y > a.y ? c : a));
    const options = [b.x - 80, b.x + 80].filter((x) => x > FARMER_HALF && x < s.W - FARMER_HALF);
    const safe = (x) => !s.bombs.some((o) => o.y > FARMER_TOP - 220 && Math.abs(o.x - x) < FARMER_HALF + 20);
    const go = options.filter(safe).sort((a, c) => Math.abs(a - f.x) - Math.abs(c - f.x))[0] ?? options.sort((a, c) => Math.abs(a - f.x) - Math.abs(c - f.x))[0];
    setTarget(s, go);
    return;
  }
  const alive = aliveSaucers(s);
  const aims = alive.map((sc) => ({ sc, ...aimFor(s, sc), r: saucerR(s, sc) }));
  // Fire if a shot now would hit something.
  const lined = aims.some((a) => Math.abs(a.x - f.x) < a.r * 0.6);
  const m = s.mother;
  let motherX = null;
  if (m) {
    const tt = (MUZZLE_Y - m.y) / SHOT_SPEED;
    const mx = m.x + m.dir * motherSpeed(s) * tt;
    if (mx > FARMER_HALF + 10 && mx < s.W - FARMER_HALF - 10) motherX = s.level.wave ? mx - s.level.wave.amp * Math.sin(((MUZZLE_Y - m.y) / s.level.wave.len) * Math.PI * 2) : mx;
  }
  if (lined || (motherX != null && Math.abs(motherX - f.x) < 18)) fire(s);
  // Go for the Mothership if the fleet isn't too low; else the lowest saucers.
  const lowest = Math.max(...aims.map((a) => a.y + a.r));
  if (motherX != null && lowest < SHIELD_Y - 90 && !s.level.mirror) { setTarget(s, motherX); return; }
  if (!aims.length) return;
  const best = aims.reduce((a, c) => ((Math.abs(c.x - f.x) + (lowest - c.y) * 2.5) < (Math.abs(a.x - f.x) + (lowest - a.y) * 2.5) ? c : a));
  if (s.level.mirror) {
    // The fleet moves opposite to us: find where we and it line up.
    const off = saucerAt(s, best.sc).x - s.fleet.x;
    let x = f.x;
    for (let k = 0; k < 20; k++) x = (x + mirrorFleetX(s, x) + off) / 2;
    setTarget(s, x);
    return;
  }
  setTarget(s, best.x);
}

// ---- Saucer Landing: playing as the gumdrops -----------------------------------------------------

/** Saucers diving now. */
export const divers = (s) => s.saucers.filter((sc) => sc.alive && sc.dive);
/** Can this saucer dive now? (in the fleet, not dizzy, and room for another diver) */
export const canDive = (s, sc) => Boolean(s.level.land && s.phase === 'play' && sc?.alive && !sc.dive && !(sc.dizzy > 0) && divers(s).length < (s.level.divers ?? 1));

/** Send a saucer diving (it's the one you steer now). */
export function dive(s, sc) {
  if (!canDive(s, sc)) return false;
  const p = saucerAt(s, sc);
  Object.assign(sc, { dive: true, free: true, x: p.x, y: p.y, vx: 0, vy: s.level.dive ?? 120 });
  s.ctrl = sc.id;
  s.steer = { x: null, dir: 0 };
  s.events.push({ type: 'dive', x: p.x, y: p.y, id: sc.id });
  return true;
}
/** The saucer in the fleet nearest to (x, y) that can dive (for taps), or null. */
export function saucerNear(s, x, y, reach = 46) {
  let best = null, bd = reach;
  for (const sc of s.saucers) {
    if (!canDive(s, sc)) continue;
    const p = saucerAt(s, sc), d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = sc; }
  }
  return best;
}
/** Steer the diving saucer you control: towards x (a finger or the mouse), or by keys (-1, 0, 1). */
export function steerTo(s, x) { s.steer = { x: x == null ? null : Math.max(SAUCER_R, Math.min(s.W - SAUCER_R, x)), dir: 0 }; }
export function steerDir(s, dir) { s.steer = { x: null, dir: Math.sign(dir) }; }

function bonkSaucer(s, sc) {
  const p = saucerAt(s, sc);
  s.stats.hits += 1;
  if (sc.dive) {
    // Bonk! Back up to its place in the fleet, dizzy.
    Object.assign(sc, { dive: false, free: false, vx: 0, vy: 0 });
    if (s.ctrl === sc.id) s.ctrl = divers(s)[0]?.id ?? null;
  }
  sc.dizzy = DIZZY_SECS;
  s.events.push({ type: 'saucerBonk', x: p.x, y: p.y, id: sc.id });
}

function landTick(s, h, rng) {
  s.landT = (s.landT ?? 0) + h;
  const f = s.farmer;
  f.stun = Math.max(0, (f.stun ?? 0) - h);
  for (const sc of s.saucers) if (sc.dizzy > 0) sc.dizzy = Math.max(0, sc.dizzy - h);
  for (const sc of divers(s)) {
    if (sc.id === s.ctrl) {
      const st = s.steer;
      let v = 0;
      if (st.dir) v = st.dir * STEER_SPEED;
      else if (st.x != null) { const d = st.x - sc.x; v = Math.abs(d) < 2 ? 0 : Math.sign(d) * Math.min(STEER_SPEED, Math.abs(d) * 8); }
      sc.vx = v;
    } else sc.vx *= 0.9;
    sc.x = Math.max(SAUCER_R, Math.min(s.W - SAUCER_R, sc.x + sc.vx * h));
    sc.y += sc.vy * h;
    if (sc.y >= GROUND - 16) {
      // Landed! It plants a gumdrop flag and zips back up to the fleet.
      s.landed += 1;
      s.events.push({ type: 'land', x: sc.x, landed: s.landed, goal: s.level.goal, id: sc.id });
      Object.assign(sc, { dive: false, free: false, vx: 0, vy: 0, dizzy: 0.8 });
      if (s.ctrl === sc.id) s.ctrl = divers(s)[0]?.id ?? null;
      if (s.landed >= s.level.goal) { end(s, 'won', 'landed'); return; }
    }
  }
  farmerBot(s, h, rng);
}

/**
 * The farmer, a robot: dodges jelly beans, and goes for the lowest diving
 * saucer (or else the fleet), aiming a little off (the level's miss).
 */
function farmerBot(s, h, rng) {
  const f = s.farmer;
  s.aimT -= h;
  if (s.aimT <= 0) { s.aimT = 0.7; s.aimErr = (rng() * 2 - 1) * (s.level.miss ?? 40); }
  const danger = s.bombs.filter((b) => b.y > FARMER_TOP - 170 && b.y < GROUND && Math.abs(b.x - f.x) < FARMER_HALF + 22);
  if (danger.length && !(f.stun > 0)) {
    const b = danger.reduce((a, c) => (c.y > a.y ? c : a));
    const go = [b.x - 70, b.x + 70].filter((x) => x > FARMER_HALF && x < s.W - FARMER_HALF).sort((a, c) => Math.abs(a - f.x) - Math.abs(c - f.x))[0];
    setTarget(s, go);
    return;
  }
  const ds = divers(s);
  let goal = null;
  if (ds.length) {
    const sc = ds.reduce((a, c) => (c.y > a.y ? c : a));
    const tt = Math.max(0, MUZZLE_Y - sc.y) / (SHOT_SPEED + sc.vy);
    let x = sc.x + sc.vx * tt;
    if (s.level.wave) x -= s.level.wave.amp * Math.sin(((MUZZLE_Y - sc.y) / s.level.wave.len) * Math.PI * 2);
    goal = x + s.aimErr;
  } else {
    const fleet = aliveSaucers(s).filter((sc) => !(sc.dizzy > 0));
    if (fleet.length) {
      const best = fleet.map((sc) => aimFor(s, sc)).reduce((a, c) => (Math.abs(c.x - f.x) < Math.abs(a.x - f.x) ? c : a));
      goal = best.x + s.aimErr * 0.5;
    }
  }
  if (goal == null) return;
  setTarget(s, goal);
  if (Math.abs(goal - f.x) < 16) fire(s);
}

/**
 * A robot gumdrop player (for the tests): dives the saucer furthest from
 * the farmer, and steers away from him and his shots.
 */
export function autoLand(s) {
  if (!s.level.land || s.phase !== 'play') return;
  const f = s.farmer;
  const ready = s.saucers.filter((sc) => canDive(s, sc));
  if (ready.length) dive(s, ready.reduce((a, c) => (Math.abs(saucerAt(s, c).x - f.x) > Math.abs(saucerAt(s, a).x - f.x) ? c : a)));
  const sc = s.saucers.find((o) => o.id === s.ctrl && o.dive);
  if (!sc) return;
  // Head for whichever side is further from the farmer, dodging shots close above.
  let x = f.x < s.W / 2 ? s.W - 60 : 60;
  const shot = s.shots.find((o) => o.y > sc.y - 10 && o.y < sc.y + 140 && Math.abs(o.x - sc.x) < 40);
  if (shot) x = sc.x + (shot.x < sc.x ? 120 : -120);
  steerTo(s, x);
}
