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
/** Where the clouds sit across a world w wide: four, or three on a narrow one. */
export const shieldXs = (w) => (w < 700 ? [0.2, 0.5, 0.8] : [0.2, 0.4, 0.6, 0.8]).map((f) => Math.round(w * f));
/** How many columns of saucers fit in a world w wide, leaving room to march. */
export const colsFor = (w) => Math.floor((w - 2 * MARGIN - 100) / CELL_X) + 1;
export const BLOB_R = 13;
export const BLOB_HP = 3;
export const MOTHER_Y = 46;
export const MOTHER_SPEED = 150;
export const MOTHER_EVERY = [13, 21];   // seconds between visits
export const POWER_SECS = 8;
export const READY_SECS = 1.2;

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
 * tough: top-row saucers need two hits.
 */
export const LEVELS = Object.freeze([
  { name: 'Sprinkle Skies', rows: 3, cols: 8, step: 0.85, bomb: 1.7, bombs: 2, fall: 170, top: 90 },
  { name: 'Gumdrop Fleet', rows: 4, cols: 9, step: 0.75, bomb: 1.3, bombs: 3, fall: 195, top: 90 },
  { name: 'Rainbow Rush', rows: 5, cols: 9, step: 0.66, bomb: 1.0, bombs: 4, fall: 220, top: 96 },
  { name: 'The Mothership', rows: 5, cols: 10, step: 0.6, bomb: 0.8, bombs: 5, fall: 240, top: 100, tough: true, mother: [8, 13] },
]);

export const POWERS = Object.freeze(['triple', 'rapid', 'bubble']);
export const POWER_NAMES = Object.freeze({ triple: 'Triple spray!', rapid: 'Rapid fire!', bubble: 'Gumball bubble!' });

// ---- A new round ----------------------------------------------------------------------------

let nextId = 1;

function makeShields(w) {
  // Each cloud: an arch of fluffy blobs, two rows.
  const shields = [];
  for (const cx of shieldXs(w)) {
    const blobs = [];
    for (let i = 0; i < 5; i++) blobs.push({ x: cx - 44 + i * 22, y: SHIELD_Y - 10 - (i === 0 || i === 4 ? -4 : 0), hp: BLOB_HP });
    for (let i = 0; i < 4; i++) blobs.push({ x: cx - 33 + i * 22, y: SHIELD_Y + 10, hp: BLOB_HP });
    blobs.push({ x: cx, y: SHIELD_Y - 26, hp: BLOB_HP });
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
  const saucers = [];
  for (let r = 0; r < level.rows; r++) {
    for (let c = 0; c < level.cols; c++) {
      const kind = rows[r];
      saucers.push({ id: nextId++, row: r, col: c, kind, hp: level.tough && r === 0 ? 2 : 1, alive: true });
    }
  }
  const width = (level.cols - 1) * CELL_X;
  return {
    levelIndex, level, W,
    phase: 'ready',     // ready | play | won | lost
    timer: 0,
    time: 0,
    farmer: { x: W / 2, target: null, dir: 0, lives: START_LIVES, invuln: 0, cooldown: 0 },
    fleet: { x: (W - width) / 2, y: level.top, dir: 1, timer: 0, frame: 0 },
    saucers,
    total: saucers.length,
    shields: makeShields(W),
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
  };
}

const between = ([a, b], rng) => a + rng() * (b - a);

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Where a saucer is now. */
export const saucerAt = (s, sc) => ({ x: s.fleet.x + sc.col * CELL_X, y: s.fleet.y + sc.row * CELL_Y });
export const aliveSaucers = (s) => s.saucers.filter((sc) => sc.alive);

/** Seconds between marching steps now: faster as the fleet thins out. */
export function stepInterval(s) {
  const left = aliveSaucers(s).length / s.total;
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

export const canFire = (s) => s.phase === 'play' && s.farmer.cooldown <= 0
  && s.shots.length < (s.power?.kind === 'rapid' ? 3 : 1);

/** Fire the sprinkle blaster. */
export function fire(s) {
  if (!canFire(s)) return false;
  const f = s.farmer;
  const spread = s.power?.kind === 'triple' ? [-150, 0, 150] : [0];
  for (const vx of spread) s.shots.push({ id: nextId++, x: f.x, y: MUZZLE_Y, vx, vy: -SHOT_SPEED });
  f.cooldown = s.power?.kind === 'rapid' ? 0.12 : COOLDOWN;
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
  if (f.dir) v = f.dir * FARMER_SPEED;
  else if (f.target != null) {
    const d = f.target - f.x;
    v = Math.abs(d) < 2 ? 0 : Math.sign(d) * Math.min(FARMER_SPEED, Math.abs(d) * 12);
  }
  f.x = Math.max(FARMER_HALF, Math.min(s.W - FARMER_HALF, f.x + v * h));
  f.moving = v;
}

function tick(s, h, rng) {
  const f = s.farmer;
  moveFarmer(s, h);
  f.cooldown = Math.max(0, f.cooldown - h);
  f.invuln = Math.max(0, f.invuln - h);
  if (s.power) {
    s.power.left -= h;
    if (s.power.left <= 0) { s.events.push({ type: 'powerEnd', kind: s.power.kind }); s.power = null; }
  }
  march(s, h);
  if (s.phase !== 'play') return;
  dropBombs(s, h, rng);
  moveShots(s, h);
  moveBombs(s, h);
  if (s.phase !== 'play') return;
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
    fl.y += DROP;
    fl.dir *= -1;
    s.events.push({ type: 'descend', y: fl.y });
  } else {
    fl.x = nx;
  }
  s.events.push({ type: 'march', frame: fl.frame });
  // Low saucers beam up any cotton candy they reach.
  for (const sc of alive) {
    const p = saucerAt(s, sc);
    for (const sh of s.shields) {
      for (const b of sh.blobs) {
        if (b.hp > 0 && Math.abs(b.x - p.x) < SAUCER_R + BLOB_R && Math.abs(b.y - p.y) < SAUCER_R + BLOB_R - 4) {
          b.hp = 0;
          s.events.push({ type: 'beam', x: b.x, y: b.y });
        }
      }
    }
  }
  // Landed: game over (on the farm, nothing is lost).
  const lowest = Math.max(...alive.map((sc) => saucerAt(s, sc).y));
  if (lowest + SAUCER_R >= FARMER_TOP) end(s, 'lost', 'landed');
}

function dropBombs(s, h, rng) {
  s.bombTimer -= h;
  if (s.bombTimer > 0 || s.bombs.length >= s.level.bombs) return;
  s.bombTimer = s.level.bomb * (0.6 + rng() * 0.8);
  const alive = aliveSaucers(s);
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

function moveShots(s, h) {
  for (const sh of [...s.shots]) {
    sh.x += sh.vx * h;
    sh.y += sh.vy * h;
    const gone = () => { s.shots = s.shots.filter((o) => o !== sh); };
    if (sh.y < -20 || sh.x < -20 || sh.x > s.W + 20) { gone(); continue; }
    // A saucer?
    const hit = aliveSaucers(s).find((sc) => { const p = saucerAt(s, sc); return Math.abs(p.x - sh.x) < SAUCER_R + 2 && Math.abs(p.y - sh.y) < SAUCER_R - 2; });
    if (hit) {
      gone();
      hit.hp -= 1;
      const p = saucerAt(s, hit);
      if (hit.hp > 0) { s.events.push({ type: 'bonk', x: p.x, y: p.y, id: hit.id }); continue; }
      hit.alive = false;
      const pts = KINDS[hit.kind].points;
      s.score += pts;
      s.stats.popped += 1;
      s.events.push({ type: 'pop', x: p.x, y: p.y, kind: hit.kind, points: pts, id: hit.id });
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
      s.motherTimer = between(s.level.mother ?? MOTHER_EVERY, Math.random);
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

function moveBombs(s, h) {
  const f = s.farmer;
  for (const b of [...s.bombs]) {
    b.y += b.vy * h;
    const gone = () => { s.bombs = s.bombs.filter((o) => o !== b); };
    if (hitShield(s, b.x, b.y, 4)) { gone(); continue; }
    if (b.y >= FARMER_TOP && b.y <= GROUND && Math.abs(b.x - f.x) < FARMER_HALF) {
      gone();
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
  s.mother.x += s.mother.dir * MOTHER_SPEED * h;
  if (s.mother.x < -80 || s.mother.x > s.W + 80) {
    s.mother = null;
    s.motherTimer = between(s.level.mother ?? MOTHER_EVERY, rng);
  }
}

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
