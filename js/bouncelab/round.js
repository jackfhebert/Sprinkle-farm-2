// Jawbreaker Bounce: the rules (no DOM). A breakout game. The Jawbreaker
// Hail left one big jawbreaker behind: bounce it off your wafer paddle to
// smash the candy bricks at the top. Some bricks take two or three hits,
// licorice ones never break, and the sparkly ones drop a treat to catch
// (a wider paddle, more jawbreakers, slow motion, or an extra try).
// Miss the jawbreaker and it costs one of 3 tries; out of tries, try again
// (nothing is lost). Clear every brick that can break to win. Stars for
// tries left.
//
// Units: px on a board BOARD.w x BOARD.h, y down. Time in seconds.

export const BOARD = Object.freeze({ w: 960, h: 640 });
export const LIVES = 3;
export const MAX_LIVES = 5;
export const BALL_R = 10;
export const PADDLE = Object.freeze({ y: 600, h: 18, w: 140, wide: 210 });
export const BRICK = Object.freeze({ w: 72, h: 28, gap: 4, cols: 12, top: 70 });
const LEFT = (BOARD.w - BRICK.cols * (BRICK.w + BRICK.gap) + BRICK.gap) / 2;
const MAX_ANGLE = (62 * Math.PI) / 180;   // off the paddle, from straight up
const MIN_VY = 0.3;                        // never too flat (a share of the speed)
const SPEEDUP = 0.012, MAX_SPEEDUP = 0.25; // a little faster with every brick
const POWER_FALL = 170;
const POWERS = ['wide', 'multi', 'slow', 'life'];
const HELP_AFTER = 8; // seconds with no hits before the paddle helps aim
const POWER_SECS = { wide: 14, slow: 10 };

/**
 * The levels. rows: 12 characters each, top down:
 *   .  nothing        1  a candy brick      2  a wrapped sweet (2 hits)
 *   3  rock candy (3 hits)   #  licorice (never breaks)   *  sparkly: drops a treat
 * speed: the jawbreaker's speed in px/s.
 */
export const LEVELS = Object.freeze([
  {
    name: 'First Smash', say: 'Move the mouse to bounce the jawbreaker!', speed: 360,
    rows: ['111111111111', '111111111111', '111111111111', '11111**11111'],
  },
  {
    name: 'Candy Stripes', say: 'Wrapped sweets take two hits.', speed: 380,
    rows: ['222222222222', '111111111111', '1111*11*1111', '222222222222', '111111111111'],
  },
  {
    name: 'Gumdrop Hill', say: 'Knock down the hill!', speed: 390,
    rows: ['.....11.....', '....1221....', '...112211...', '..11*22*11..', '.1112222111.', '111122221111'],
  },
  {
    name: 'Rock Candy', say: 'Rock candy takes three hits!', speed: 400,
    rows: ['111111111111', '1..333333..1', '1..3*..*3..1', '1..333333..1', '111111111111'],
  },
  {
    name: 'Licorice Gate', say: 'Licorice never breaks. Go round!', speed: 410,
    rows: ['111122221111', '111122221111', '1*11111111*1', '####....####', '............', '..22....22..'],
  },
  {
    name: 'Sweet Heart', say: 'A big candy heart!', speed: 420,
    rows: ['..222..222..', '.2222222222.', '.2221**1222.', '..22211222..', '...222222...', '....2222....', '.....22.....'],
  },
  {
    name: 'Checkers', say: 'Lots of treats to catch!', speed: 430,
    rows: ['1*1*1*1*1*1*', '*1*1*1*1*1*1', '2.2.2.2.2.2.', '.2.2.2.2.2.2', '3.3.3.3.3.3.'],
  },
  {
    name: 'Candy Castle', say: 'Storm the candy castle!', speed: 440,
    rows: ['3.3......3.3', '333..**..333', '322332233223', '322222222223', '3221*11*1223', '#2222..2222#'],
  },
  {
    name: 'Speedy Sweets', say: 'Zoom! A fast one.', speed: 500,
    rows: ['222222222222', '111111111111', '1*11111111*1', '111111111111', '222222222222', '111111111111'],
  },
  {
    name: 'The Big Jawbreaker', say: 'Everything! Smash it all!', speed: 470,
    rows: ['#.33333333.#', '#.3222*223.#', '..32111123..', '#*32111123*#', '..32211223..', '#.33333333.#', '............', '..##....##..'],
  },
]);

const HP = { 1: 1, 2: 2, 3: 3, '*': 1, '#': Infinity };

/** A seeded random, so a level plays the same way every time you play it the same way. */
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

export function bricksFor(L) {
  const out = [];
  L.rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (!HP[ch]) return;
    out.push({
      id: out.length, r, c, kind: ch,
      x: LEFT + c * (BRICK.w + BRICK.gap), y: BRICK.top + r * (BRICK.h + BRICK.gap), w: BRICK.w, h: BRICK.h,
      hp: HP[ch], max: HP[ch],
    });
  }));
  return out;
}

export function newRound(index, seed = 1) {
  const level = LEVELS[index];
  const s = {
    index, level,
    bricks: bricksFor(level),
    paddle: { x: BOARD.w / 2, target: BOARD.w / 2, w: PADDLE.w },
    keys: 0,           // -1 left, 1 right (arrow keys)
    balls: [], powers: [], timers: { wide: 0, slow: 0 },
    lives: LIVES, hits: 0, phase: 'serve', t: 0, sinceHit: 0,
    rand: rng(4099 * (index + 1) + seed),
    events: [], result: null,
  };
  serve(s);
  return s;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

export const left = (s) => s.bricks.filter((b) => b.hp !== Infinity).length;
const speedOf = (s) => s.level.speed * (1 + Math.min(MAX_SPEEDUP, s.hits * SPEEDUP)) * (s.timers.slow > 0 ? 0.72 : 1);

/** A new jawbreaker sitting on the paddle. */
function serve(s) {
  s.balls = [{ x: s.paddle.x, y: PADDLE.y - PADDLE.h / 2 - BALL_R, vx: 0, vy: 0, held: true }];
  s.phase = 'serve';
}

/** Off it goes (click, Space or a tap). */
export function launch(s) {
  if (s.phase !== 'serve') return false;
  const sp = speedOf(s);
  const a = (s.rand() - 0.5) * 0.5 + (s.paddle.x < BOARD.w / 2 ? 0.15 : -0.15);
  for (const b of s.balls) { b.held = false; b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; }
  s.phase = 'play';
  s.events.push({ type: 'launch' });
  return true;
}

/** Where the paddle should go (the mouse, or a finger). */
export function aim(s, x) {
  s.paddle.target = Math.max(0, Math.min(BOARD.w, x));
}

const clampPaddle = (s) => { s.paddle.x = Math.max(s.paddle.w / 2, Math.min(BOARD.w - s.paddle.w / 2, s.paddle.x)); };

export function step(s, dt) {
  if (s.phase !== 'play' && s.phase !== 'serve') return;
  // The paddle: arrow keys push it, otherwise it slides to where you point.
  const p = s.paddle;
  if (s.keys) { p.x += s.keys * 900 * dt; p.target = p.x; } else {
    const d = p.target - p.x, mv = 2600 * dt;
    p.x += Math.abs(d) <= mv ? d : Math.sign(d) * mv;
  }
  p.w = s.timers.wide > 0 ? PADDLE.wide : PADDLE.w;
  clampPaddle(s);
  for (const k of Object.keys(s.timers)) s.timers[k] = Math.max(0, s.timers[k] - dt);
  if (s.phase === 'serve') {
    for (const b of s.balls) b.x = p.x;
    return;
  }
  s.t += dt;
  s.sinceHit += dt;
  // Treats falling.
  for (const q of s.powers) q.y += POWER_FALL * dt;
  s.powers = s.powers.filter((q) => {
    if (q.y > PADDLE.y - PADDLE.h && q.y < PADDLE.y + PADDLE.h && Math.abs(q.x - p.x) < p.w / 2 + 16) { catchPower(s, q); return false; }
    return q.y < BOARD.h + 30;
  });
  // The jawbreakers, in small steps so they never jump through a brick.
  const sp = speedOf(s);
  for (const b of s.balls) {
    const v = Math.hypot(b.vx, b.vy) || 1;
    b.vx *= sp / v; b.vy *= sp / v;
    const n = Math.max(1, Math.ceil((sp * dt) / 4));
    for (let i = 0; i < n && !b.gone; i++) move(s, b, dt / n);
  }
  s.balls = s.balls.filter((b) => !b.gone);
  if (!left(s)) return finish(s, true);
  if (!s.balls.length) {
    s.lives--;
    s.events.push({ type: 'miss', lives: s.lives });
    if (s.lives <= 0) return finish(s, false);
    s.powers = [];
    s.timers = { wide: 0, slow: 0 };
    serve(s);
  }
}

function move(s, b, dt) {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  // Walls and the top.
  if (b.x < BALL_R) { b.x = BALL_R; b.vx = Math.abs(b.vx); bonk(s, 'wall'); }
  if (b.x > BOARD.w - BALL_R) { b.x = BOARD.w - BALL_R; b.vx = -Math.abs(b.vx); bonk(s, 'wall'); }
  if (b.y < BALL_R) { b.y = BALL_R; b.vy = Math.abs(b.vy); bonk(s, 'wall'); }
  // The paddle: where it lands sets the angle (the middle sends it straight up).
  const p = s.paddle, top = PADDLE.y - PADDLE.h / 2;
  if (b.vy > 0 && b.y + BALL_R >= top && b.y - BALL_R < PADDLE.y + PADDLE.h / 2 && Math.abs(b.x - p.x) <= p.w / 2 + BALL_R) {
    const off = Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2)));
    let a = off * MAX_ANGLE;
    const sp = Math.hypot(b.vx, b.vy);
    // The last few bricks can take ages to hit: after a while with no hits,
    // the paddle gives the jawbreaker a nudge their way.
    const k = s.sinceHit > HELP_AFTER && left(s) <= 6 ? nearestBrick(s, b.x) : null;
    if (k) {
      a = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, Math.atan2(k.x + k.w / 2 - b.x, b.y - (k.y + k.h / 2))));
      s.events.push({ type: 'nudge' });
    }
    b.vx = Math.sin(a) * sp;
    b.vy = -Math.cos(a) * sp;
    b.y = top - BALL_R;
    s.events.push({ type: 'paddle', x: b.x });
    return;
  }
  if (b.y > BOARD.h + BALL_R * 2) { b.gone = true; return; }
  // Bricks: one at a time.
  for (const k of s.bricks) {
    if (b.x + BALL_R < k.x || b.x - BALL_R > k.x + k.w || b.y + BALL_R < k.y || b.y - BALL_R > k.y + k.h) continue;
    const cx = Math.max(k.x, Math.min(k.x + k.w, b.x)), cy = Math.max(k.y, Math.min(k.y + k.h, b.y));
    let dx = b.x - cx, dy = b.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 > BALL_R * BALL_R) continue;
    if (d2 < 1e-6) {
      // Centre inside the brick: push out the shortest way.
      const l = b.x - k.x, r = k.x + k.w - b.x, t = b.y - k.y, u = k.y + k.h - b.y, m = Math.min(l, r, t, u);
      dx = m === l ? -1 : m === r ? 1 : 0;
      dy = m === t ? -1 : m === u ? 1 : 0;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      b.vx = Math.sign(dx) * Math.abs(b.vx);
      b.x = dx > 0 ? k.x + k.w + BALL_R : k.x - BALL_R;
    } else {
      b.vy = Math.sign(dy || 1) * Math.abs(b.vy);
      b.y = dy > 0 ? k.y + k.h + BALL_R : k.y - BALL_R;
    }
    hit(s, k);
    break;
  }
  // Never too flat: it always comes back down to the paddle.
  const sp = Math.hypot(b.vx, b.vy);
  if (Math.abs(b.vy) < sp * MIN_VY) {
    b.vy = Math.sign(b.vy || 1) * sp * MIN_VY;
    b.vx = Math.sign(b.vx || 1) * Math.sqrt(Math.max(0, sp * sp - b.vy * b.vy));
  }
}

/** The breakable brick that's easiest to aim at from x (a clear straight line, nearest first). */
function nearestBrick(s, x) {
  const ks = s.bricks.filter((k) => k.hp !== Infinity);
  const y0 = PADDLE.y - PADDLE.h / 2 - BALL_R;
  const clear = (k) => {
    const tx = k.x + k.w / 2, ty = k.y + k.h;
    return !s.bricks.some((o) => o !== k && [0.25, 0.5, 0.75, 0.9].some((f) => {
      const px = x + (tx - x) * f, py = y0 + (ty - y0) * f;
      return px > o.x - BALL_R && px < o.x + o.w + BALL_R && py > o.y - BALL_R && py < o.y + o.h + BALL_R;
    }));
  };
  const d = (k) => Math.hypot(k.x + k.w / 2 - x, k.y + k.h / 2 - y0);
  const ok = ks.filter(clear).sort((a, b) => d(a) - d(b));
  return ok[0] ?? null;
}

function bonk(s, what) {
  s.events.push({ type: 'bonk', what });
}

function hit(s, k) {
  s.sinceHit = 0;
  if (k.hp === Infinity) return s.events.push({ type: 'bonk', what: 'licorice', x: k.x + k.w / 2, y: k.y + k.h / 2 });
  k.hp--;
  s.hits++;
  if (k.hp > 0) return s.events.push({ type: 'crack', id: k.id, x: k.x + k.w / 2, y: k.y + k.h / 2, hp: k.hp });
  s.bricks = s.bricks.filter((o) => o !== k);
  s.events.push({ type: 'smash', id: k.id, kind: k.kind, r: k.r, x: k.x + k.w / 2, y: k.y + k.h / 2 });
  if (k.kind === '*') {
    const kind = POWERS[Math.floor(s.rand() * POWERS.length)];
    s.powers.push({ kind, x: k.x + k.w / 2, y: k.y + k.h / 2 });
  }
}

function catchPower(s, q) {
  if (q.kind === 'wide' || q.kind === 'slow') s.timers[q.kind] = POWER_SECS[q.kind];
  if (q.kind === 'life') s.lives = Math.min(MAX_LIVES, s.lives + 1);
  if (q.kind === 'multi' && s.balls.length) {
    const b = s.balls[0], sp = Math.hypot(b.vx, b.vy), a0 = Math.atan2(b.vx, -b.vy);
    for (const da of [-0.45, 0.45]) {
      const a = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, a0 + da));
      s.balls.push({ x: b.x, y: b.y, vx: Math.sin(a) * sp, vy: -Math.abs(Math.cos(a) * sp) });
    }
  }
  s.events.push({ type: 'power', kind: q.kind, x: q.x });
}

export const starsFor = (lives) => Math.max(0, Math.min(3, lives));

function finish(s, won) {
  s.phase = 'done';
  s.result = { won, lives: s.lives, stars: won ? starsFor(s.lives) : 0, left: left(s), secs: s.t };
  s.events.push({ type: 'done', ...s.result });
}

// ---- A robot player (for the tests, and ?demo) ------------------------------------------------

/** Where a jawbreaker will cross the paddle line, bouncing off the side walls (bricks ignored). */
export function landing(b) {
  if (b.vy <= 0) return null;
  const y = PADDLE.y - PADDLE.h / 2 - BALL_R;
  const t = (y - b.y) / b.vy;
  if (t < 0) return null;
  const span = BOARD.w - 2 * BALL_R;
  let x = b.x - BALL_R + b.vx * t;
  x = ((x % (2 * span)) + 2 * span) % (2 * span);
  if (x > span) x = 2 * span - x;
  return { x: x + BALL_R, t };
}

export function autoplay(s) {
  if (s.phase === 'serve') {
    if (s.t + s.sinceHit === 0 || s.rand() < 0.05) launch(s);
    return;
  }
  if (s.phase !== 'play') return;
  // The jawbreaker that will get here first.
  let best = null;
  for (const b of s.balls) {
    const l = landing(b);
    if (l && (!best || l.t < best.t)) best = l;
  }
  if (!best) {
    // Nothing coming: fetch a treat, or wait in the middle under the balls.
    const q = s.powers.find((p) => p.y > 300);
    aim(s, q ? q.x : s.balls[0]?.x ?? BOARD.w / 2);
    return;
  }
  // Hit it with the side that sends it towards the bricks that are left
  // (and a little differently each time, so it never loops for ever).
  const targets = s.bricks.filter((k) => k.hp !== Infinity);
  const tx = targets.length ? targets.reduce((n, k) => n + k.x + k.w / 2, 0) / targets.length : BOARD.w / 2;
  const want = Math.max(-0.7, Math.min(0.7, (tx - best.x) / 400)) + Math.sin(s.t * 1.7) * 0.25;
  aim(s, best.x - want * (s.paddle.w / 2) * 0.8);
}
