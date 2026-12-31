// Jawbreaker Bounce: the rules (no DOM). A breakout game. The Jawbreaker
// Hail left one big jawbreaker behind: bounce it off your wafer paddle to
// smash the candy bricks at the top. Some bricks take two or three hits,
// licorice ones never break, and the sparkly ones drop a treat to catch
// (a wider paddle, more jawbreakers, slow motion, or an extra try).
// Miss the jawbreaker and it costs one of 3 tries; out of tries, try again
// (nothing is lost). Clear every brick that can break to win. Stars for
// tries left.
//
// Five strange levels bend the rules: a gumball moon whose pull bends the
// jawbreaker's path (it gets sleepy, and pulls less, if nothing's been hit
// for a while), shy sweets that hop to an empty spot the first time they're
// hit, a jawbreaker that grows with every smash (a snowball), and a round
// room with the paddle going round the edge (treats float outwards).
//
// From level 27 on the box has holes in its walls (gaps, levels.js): fly out of
// one, and that's a try gone. A guard paddle slides along in front of each hole.
//
// Units: px on a board BOARD.w x BOARD.h, y down. Time in seconds.

import { MORE } from './levels.js';

export const BOARD = Object.freeze({ w: 960, h: 640 });
export const LIVES = 3;
export const MAX_LIVES = 5;
export const BALL_R = 10;
export const PADDLE = Object.freeze({ y: 600, h: 18, w: 140, wide: 210 });
export const GUARD_IN = 16;   // how far in from the edge a guard paddle sits (its middle)
export const GUARD_W = 14;    // and how thick it is
export const BRICK = Object.freeze({ w: 72, h: 28, gap: 4, cols: 12, top: 70 });
const LEFT = (BOARD.w - BRICK.cols * (BRICK.w + BRICK.gap) + BRICK.gap) / 2;
const MAX_ANGLE = (62 * Math.PI) / 180;   // off the paddle, from straight up
const MIN_VY = 0.3;                        // never too flat (a share of the speed)
const SPEEDUP = 0.012, MAX_SPEEDUP = 0.25; // a little faster with every brick
const POWER_FALL = 170;
const POWERS = ['wide', 'multi', 'slow', 'life'];
const HELP_AFTER = 8; // seconds with no hits before the paddle helps aim
const POWER_SECS = { wide: 14, slow: 10 };
export const MAX_R = 38;     // the biggest a snowball gets
const SLEEPY_AFTER = 5;      // seconds with no hits before the moon gets sleepy
const SLEEPY_PULL = 0.3;     // and how much it still pulls
const HOP_CLEAR = 110;       // a shy sweet hops at least this far from any jawbreaker

/**
 * The levels. rows: 12 characters each, top down:
 *   .  nothing        1  a candy brick      2  a wrapped sweet (2 hits)
 *   3  rock candy (3 hits)   #  licorice (never breaks)   *  sparkly: drops a treat
 *   s  a shy sweet: the first hit makes it hop somewhere else
 * speed: the jawbreaker's speed in px/s.
 * moon: { x, y, r, pull }: a gumball moon pulling the jawbreaker (pull / distance²).
 * grow: how much bigger the jawbreaker gets with each smash (up to MAX_R).
 * round: { x, y, R }: a round room, the paddle going round its edge.
 * (Bricks that would sit on the moon or outside a round room are left out.)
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
    name: 'Candy Castle', say: 'Storm the candy castle!', speed: 400,
    rows: ['2.2......2.2', '222..**..222', '2*12211221*2', '211111111112', '2111*11*1112', '.1111..1111.'],
  },
  {
    name: 'Speedy Sweets', say: 'Zoom! A fast one.', speed: 500,
    rows: ['222222222222', '111111111111', '1*11111111*1', '111111111111', '222222222222', '111111111111'],
  },
  {
    name: 'The Big Jawbreaker', say: 'Everything! Smash it all!', speed: 470,
    rows: ['#.33333333.#', '#.3222*223.#', '..32111123..', '#*32111123*#', '..32211223..', '#.33333333.#', '............', '..##....##..'],
  },
  {
    name: 'Gumball Moon', say: 'A gumball moon pulls the jawbreaker round!', speed: 380,
    moon: { x: 480, y: 212, r: 44, pull: 1.0e7 },
    rows: ['...111111...', '..12222221..', '.12......21.', '.1........1.', '*1........1*', '.1........1.', '.12......21.', '..12222221..', '...11..11...'],
  },
  {
    name: 'Shy Sweets', say: 'Shy sweets hop away the first time you hit them!', speed: 400,
    rows: ['222222222222', 's.s.s.s.s.s.', '............', '.s.s.s.s.s.s', '............', '111*1111*111'],
  },
  {
    name: 'Snowball', say: 'Every smash makes the jawbreaker bigger!', speed: 380, grow: 0.5,
    rows: ['111111111111', '122222222221', '1111*11*1111', '111111111111', '122222222221'],
  },
  {
    name: 'Round Room', say: 'A round room! Your paddle goes round the edge.', speed: 340,
    round: { x: 480, y: 322, R: 300 },
    rows: ['............', '............', '............', '............', '....2112....', '...111111...', '..12*22*21..', '..11222211..', '..12*22*21..', '...111111...', '....2112....'],
  },
  {
    name: 'Candy Planet', say: 'Shy sweets round a gumball moon!', speed: 340,
    round: { x: 480, y: 322, R: 300 }, moon: { x: 480, y: 322, r: 40, pull: 6.0e6 },
    rows: ['............', '............', '............', '....1ss1....', '...2*11*2...', '...1s11s1...', '...211112...', '...s1111s...', '...211112...', '...1s11s1...', '...2*11*2...', '....1ss1....'],
  },
  ...MORE,
]);

const HP = { 1: 1, 2: 2, 3: 3, '*': 1, '#': Infinity, s: 1 };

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

/** Where a brick in row r, column c goes. */
export const cellRect = (r, c) => ({ x: LEFT + c * (BRICK.w + BRICK.gap), y: BRICK.top + r * (BRICK.h + BRICK.gap), w: BRICK.w, h: BRICK.h });

/** Can a brick go in this cell? (Not on the moon, and inside a round room with room to get round it.) */
export function cellOK(L, r, c) {
  const k = cellRect(r, c);
  if (L.moon) {
    const nx = Math.max(k.x, Math.min(k.x + k.w, L.moon.x)), ny = Math.max(k.y, Math.min(k.y + k.h, L.moon.y));
    if (Math.hypot(nx - L.moon.x, ny - L.moon.y) < L.moon.r + BALL_R * 2.5) return false;
  }
  if (L.round) {
    for (const [x, y] of [[k.x, k.y], [k.x + k.w, k.y], [k.x, k.y + k.h], [k.x + k.w, k.y + k.h]]) {
      if (Math.hypot(x - L.round.x, y - L.round.y) > L.round.R - 70) return false;
    }
  }
  return true;
}

export function bricksFor(L) {
  const out = [];
  L.rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (!HP[ch] || !cellOK(L, r, c)) return;
    out.push({ id: out.length, r, c, kind: ch, ...cellRect(r, c), hp: HP[ch], max: HP[ch], shy: ch === 's' });
  }));
  return out;
}

export function newRound(index, seed = 1) {
  const level = LEVELS[index];
  const s = {
    index, level,
    bricks: bricksFor(level),
    paddle: { x: BOARD.w / 2, target: BOARD.w / 2, w: PADDLE.w, a: Math.PI / 2, ta: Math.PI / 2, y: 380, ty: 380 },
    size: BALL_R,      // the jawbreaker's size (a snowball grows)
    keys: 0,           // -1 left, 1 right (arrow keys)
    keysY: 0,          // -1 up, 1 down (for the guards)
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

/** How far from a round room's middle a jawbreaker touches the paddle. */
const rimIn = (s) => s.level.round.R - PADDLE.h / 2 - s.size;
/** An angle, put between -π and π. */
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Half the paddle's width as an angle, in a round room. */
export const halfArc = (s) => s.paddle.w / 2 / s.level.round.R;

/** Sit the held jawbreaker on the paddle. */
function hold(s, b) {
  const O = s.level.round;
  if (O) { b.x = O.x + Math.cos(s.paddle.a) * (rimIn(s) - 1); b.y = O.y + Math.sin(s.paddle.a) * (rimIn(s) - 1); } else { b.x = s.paddle.x; b.y = PADDLE.y - PADDLE.h / 2 - s.size; }
}

/** A new jawbreaker sitting on the paddle. */
function serve(s) {
  s.balls = [{ x: 0, y: 0, vx: 0, vy: 0, held: true }];
  hold(s, s.balls[0]);
  s.phase = 'serve';
}

/** Off it goes (click, Space or a tap). */
export function launch(s) {
  if (s.phase !== 'serve') return false;
  const sp = speedOf(s);
  if (s.level.round) {
    // Straight in towards the middle, give or take.
    const a = s.paddle.a + Math.PI + (s.rand() - 0.5) * 0.5;
    for (const b of s.balls) { b.held = false; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; }
  } else {
    const a = (s.rand() - 0.5) * 0.5 + (s.paddle.x < BOARD.w / 2 ? 0.15 : -0.15);
    for (const b of s.balls) { b.held = false; b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; }
  }
  s.phase = 'play';
  s.events.push({ type: 'launch' });
  return true;
}

/** Where the paddle should go (the mouse, or a finger). In a round room it goes round to the pointer's side. */
export function aim(s, x, y) {
  const O = s.level.round;
  if (O) { if (y != null && Math.hypot(x - O.x, y - O.y) > 4) s.paddle.ta = Math.atan2(y - O.y, x - O.x); return; }
  s.paddle.target = Math.max(0, Math.min(BOARD.w, x));
  if (y != null) s.paddle.ty = y;
}

/** In a round room: put the paddle at this angle round the edge. */
export function aimAngle(s, a) {
  s.paddle.ta = a;
}

/** The hole in this wall ('l', 'r' or 't'), if there's one just here. */
export const holeAt = (s, wall, at) => { const g = s.level.gaps?.[wall]; return Boolean(g && at > g[0] && at < g[1]); };
/** Where each guard paddle's middle is: { l, r, t } (the ones there are). */
export function guards(s) {
  const out = {}, half = (s.level.guard ?? 0) / 2, p = s.paddle;
  for (const [wall, g] of Object.entries(s.level.gaps ?? {})) { const v = wall === 't' ? p.x : p.y, a = g[0] + half * 0.7, b = g[1] - half * 0.7; out[wall] = a > b ? (g[0] + g[1]) / 2 : Math.max(a, Math.min(b, v)); }
  return out;
}
/** The guards go up and down to where you point (or with the up and down arrows). */
function slideGuards(s, dt) {
  const p = s.paddle;
  if (s.keysY) { p.y += s.keysY * 700 * dt; p.ty = p.y; } else { const d = p.ty - p.y, mv = 2200 * dt; p.y += Math.abs(d) <= mv ? d : Math.sign(d) * mv; }
  p.y = Math.max(0, Math.min(PADDLE.y, p.y));
}
/** Off a guard, and back into the box. True if one stopped it. */
function guarded(s, b, R) {
  const at = guards(s), reach = GUARD_IN + GUARD_W / 2 + R, half = s.level.guard / 2 + R;
  const sp = Math.hypot(b.vx, b.vy), edge = 0.85; // (how far to the side the ends of it send you)
  for (const wall of Object.keys(at)) {
    const off = ((wall === 't' ? b.x : b.y) - at[wall]) / half;
    const near = wall === 'l' ? b.x < reach && b.x > 0 && b.vx < 0 : wall === 'r' ? b.x > BOARD.w - reach && b.x < BOARD.w && b.vx > 0 : b.y < reach && b.y > 0 && b.vy < 0;
    if (!near || Math.abs(off) > 1) continue;
    const a = off * edge, into = Math.cos(a) * sp, along = Math.sin(a) * sp;
    if (wall === 't') { b.vy = into; b.vx = along; b.y = reach; } else { b.vx = wall === 'l' ? into : -into; b.vy = along; b.x = wall === 'l' ? reach : BOARD.w - reach; if (Math.abs(b.vy) < sp * MIN_VY) { b.vy = (Math.sign(b.vy) || 1) * sp * MIN_VY; b.vx = Math.sign(b.vx) * Math.sqrt(sp * sp - b.vy * b.vy); } }
    // Between a guard and a wall it could go round and round for ever, so after a while with no hits the guard sends it
    // roughly the way of a brick (never quite the same way twice, in case there's licorice in the way).
    if (s.sinceHit > HELP_AFTER) {
      const k = nearestBrick(s, b.x, b.y), out = wall === 'l' ? 0 : wall === 'r' ? Math.PI : Math.PI / 2;
      const turn = k ? wrapA(Math.atan2(k.y + k.h / 2 - b.y, k.x + k.w / 2 - b.x) - out) + (s.rand() - 0.5) * 0.7 : (s.rand() - 0.5) * 2.4;
      const to = out + Math.max(-1.25, Math.min(1.25, turn));
      b.vx = Math.cos(to) * sp; b.vy = Math.sin(to) * sp;
      s.events.push({ type: 'nudge' });
    }
    s.events.push({ type: 'paddle', x: b.x, guard: wall });
    return true;
  }
  return false;
}

const clampPaddle = (s) => { s.paddle.x = Math.max(s.paddle.w / 2, Math.min(BOARD.w - s.paddle.w / 2, s.paddle.x)); };

export function step(s, dt) {
  if (s.phase !== 'play' && s.phase !== 'serve') return;
  // The paddle: arrow keys push it, otherwise it slides to where you point.
  const p = s.paddle;
  const O = s.level.round;
  p.w = s.timers.wide > 0 ? PADDLE.wide : PADDLE.w;
  if (O) {
    // Round the edge: the arrow keys go round, otherwise it swings to where you point.
    if (s.keys) { p.a = wrapA(p.a - s.keys * (900 / O.R) * dt); p.ta = p.a; } else {
      const d = wrapA(p.ta - p.a), mv = (2600 / O.R) * dt;
      p.a = wrapA(p.a + (Math.abs(d) <= mv ? d : Math.sign(d) * mv));
    }
    p.x = O.x + Math.cos(p.a) * O.R;
  } else {
    if (s.keys) { p.x += s.keys * 900 * dt; p.target = p.x; } else {
      const d = p.target - p.x, mv = 2600 * dt;
      p.x += Math.abs(d) <= mv ? d : Math.sign(d) * mv;
    }
    clampPaddle(s);
    if (s.level.gaps) slideGuards(s, dt);
  }
  for (const k of Object.keys(s.timers)) s.timers[k] = Math.max(0, s.timers[k] - dt);
  if (s.phase === 'serve') {
    for (const b of s.balls) hold(s, b);
    return;
  }
  s.t += dt;
  s.sinceHit += dt;
  // Treats falling (floating outwards, in a round room).
  for (const q of s.powers) { q.x += (q.dx ?? 0) * POWER_FALL * dt; q.y += (q.dy ?? 1) * POWER_FALL * dt; }
  s.powers = s.powers.filter((q) => {
    if (O) {
      const d = Math.hypot(q.x - O.x, q.y - O.y);
      if (d > O.R - PADDLE.h * 1.5 && d < O.R + PADDLE.h && Math.abs(wrapA(Math.atan2(q.y - O.y, q.x - O.x) - p.a)) < (p.w / 2 + 16) / O.R) { catchPower(s, q); return false; }
      return d < O.R + 40;
    }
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
    s.events.push({ type: 'miss', lives: s.lives, out: Boolean(s.flewOut) });
    s.flewOut = false;
    if (s.lives <= 0) return finish(s, false);
    s.powers = [];
    s.timers = { wide: 0, slow: 0 };
    serve(s);
  }
}

/** Is the moon sleepy (nothing hit for a while)? Then it hardly pulls. */
export const sleepy = (s) => s.sinceHit > SLEEPY_AFTER;

function move(s, b, dt) {
  const R = s.size;
  const M = s.level.moon;
  if (M) {
    // The moon pulls (the jawbreaker keeps its speed, only its path bends).
    const dx = M.x - b.x, dy = M.y - b.y, d = Math.max(Math.hypot(dx, dy), M.r + R);
    const sp = Math.hypot(b.vx, b.vy);
    const a = (M.pull / (d * d)) * (sleepy(s) ? SLEEPY_PULL : 1);
    b.vx += (dx / d) * a * dt;
    b.vy += (dy / d) * a * dt;
    const k = sp / (Math.hypot(b.vx, b.vy) || 1);
    b.vx *= k; b.vy *= k;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (M) {
    // And bounces off it.
    const dx = b.x - M.x, dy = b.y - M.y, d = Math.hypot(dx, dy) || 1;
    if (d < M.r + R) {
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
      if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; bonk(s, 'moon'); }
      b.x = M.x + nx * (M.r + R);
      b.y = M.y + ny * (M.r + R);
    }
  }
  const p = s.paddle;
  const O = s.level.round;
  if (O) {
    // A round room: the paddle is on the edge, and there are no walls.
    const dx = b.x - O.x, dy = b.y - O.y, d = Math.hypot(dx, dy);
    const rim = rimIn(s);
    if (d >= rim && b.vx * dx + b.vy * dy > 0 && d < O.R + R) {
      const ang = Math.atan2(dy, dx), diff = wrapA(ang - p.a), half = halfArc(s);
      if (Math.abs(diff) <= half + R / O.R) {
        const off = Math.max(-1, Math.min(1, diff / half));
        let a = Math.atan2(-dy, -dx) - off * MAX_ANGLE;
        const sp = Math.hypot(b.vx, b.vy);
        // (Round here a path can miss every brick for ever, so the paddle helps whatever's left.)
        const k = s.sinceHit > HELP_AFTER ? nearestBrick(s, b.x, b.y) : null;
        if (k) { a = Math.atan2(k.y + k.h / 2 - b.y, k.x + k.w / 2 - b.x); s.events.push({ type: 'nudge' }); }
        b.vx = Math.cos(a) * sp;
        b.vy = Math.sin(a) * sp;
        b.x = O.x + Math.cos(ang) * rim;
        b.y = O.y + Math.sin(ang) * rim;
        s.events.push({ type: 'paddle', x: b.x });
        return;
      }
    }
    if (d > O.R + R * 3) { b.gone = true; return; }
  } else {
  // Walls and the top.
  if (s.level.gaps) {
    if (b.out) { if (b.x < -R * 3 || b.x > BOARD.w + R * 3 || b.y < -R * 3 || b.y > BOARD.h + R * 3) { b.gone = true; s.flewOut = true; } return; }
    if (b.x < 0 || b.x > BOARD.w || b.y < 0) { b.out = true; s.events.push({ type: 'out', x: b.x, y: b.y }); return; }
    if (guarded(s, b, R)) return;
  }
  if (b.x < R && !holeAt(s, 'l', b.y)) { b.x = R; b.vx = Math.abs(b.vx); bonk(s, 'wall'); }
  if (b.x > BOARD.w - R && !holeAt(s, 'r', b.y)) { b.x = BOARD.w - R; b.vx = -Math.abs(b.vx); bonk(s, 'wall'); }
  if (b.y < R && !holeAt(s, 't', b.x)) { b.y = R; b.vy = Math.abs(b.vy); bonk(s, 'wall'); }
  // The paddle: where it lands sets the angle (the middle sends it straight up).
  const top = PADDLE.y - PADDLE.h / 2;
  if (b.vy > 0 && b.y + R >= top && b.y - R < PADDLE.y + PADDLE.h / 2 && Math.abs(b.x - p.x) <= p.w / 2 + R) {
    const off = Math.max(-1, Math.min(1, (b.x - p.x) / (p.w / 2)));
    let a = off * MAX_ANGLE;
    const sp = Math.hypot(b.vx, b.vy);
    // The last few bricks can take ages to hit: after a while with no hits,
    // the paddle gives the jawbreaker a nudge their way.
    const k = s.sinceHit > HELP_AFTER && left(s) <= 6 ? nearestBrick(s, b.x, PADDLE.y - PADDLE.h / 2 - R) : null;
    if (k) {
      a = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, Math.atan2(k.x + k.w / 2 - b.x, b.y - (k.y + k.h / 2))));
      s.events.push({ type: 'nudge' });
    }
    b.vx = Math.sin(a) * sp;
    b.vy = -Math.cos(a) * sp;
    b.y = top - R;
    s.events.push({ type: 'paddle', x: b.x });
    return;
  }
  if (b.y > BOARD.h + R * 2) { b.gone = true; return; }
  }
  // Bricks: one at a time.
  for (const k of s.bricks) {
    if (b.x + R < k.x || b.x - R > k.x + k.w || b.y + R < k.y || b.y - R > k.y + k.h) continue;
    const cx = Math.max(k.x, Math.min(k.x + k.w, b.x)), cy = Math.max(k.y, Math.min(k.y + k.h, b.y));
    let dx = b.x - cx, dy = b.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 > R * R) continue;
    if (d2 < 1e-6) {
      // Centre inside the brick: push out the shortest way.
      const l = b.x - k.x, r = k.x + k.w - b.x, t = b.y - k.y, u = k.y + k.h - b.y, m = Math.min(l, r, t, u);
      dx = m === l ? -1 : m === r ? 1 : 0;
      dy = m === t ? -1 : m === u ? 1 : 0;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      b.vx = Math.sign(dx) * Math.abs(b.vx);
      b.x = dx > 0 ? k.x + k.w + R : k.x - R;
    } else {
      b.vy = Math.sign(dy || 1) * Math.abs(b.vy);
      b.y = dy > 0 ? k.y + k.h + R : k.y - R;
    }
    hit(s, k);
    if (s.level.gaps && s.sinceHit > HELP_AFTER) { // (licorice again: off at a slightly different angle, so it doesn't loop)
      const turn = (s.rand() - 0.5) * 0.5, c = Math.cos(turn), z = Math.sin(turn);
      [b.vx, b.vy] = [b.vx * c - b.vy * z, b.vx * z + b.vy * c];
    }
    break;
  }
  // Never too flat: it always comes back down to the paddle (in a round room, any way is fine).
  if (O) return;
  const sp = Math.hypot(b.vx, b.vy);
  if (Math.abs(b.vy) < sp * MIN_VY) {
    b.vy = Math.sign(b.vy || 1) * sp * MIN_VY;
    b.vx = Math.sign(b.vx || 1) * Math.sqrt(Math.max(0, sp * sp - b.vy * b.vy));
  }
}

const CLOSE = Array.from({ length: 24 }, (_, i) => (i + 1) / 25); // (how closely the way to a brick's looked at, in the levels with holes)
/** The breakable brick that's easiest to aim at from (x, y0) (a clear straight line, nearest first). */
function nearestBrick(s, x, y0) {
  const ks = s.bricks.filter((k) => k.hp !== Infinity);
  const clear = (k) => {
    const tx = k.x + k.w / 2, ty = k.y + k.h;
    return !s.bricks.some((o) => o !== k && (s.level.gaps ? CLOSE : [0.25, 0.5, 0.75, 0.9]).some((f) => {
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
  if (k.hp !== Infinity || !s.level.gaps) s.sinceHit = 0; // (with holes about, licorice can keep it going round and round)
  if (k.hp === Infinity) return s.events.push({ type: 'bonk', what: 'licorice', x: k.x + k.w / 2, y: k.y + k.h / 2 });
  if (k.shy && hop(s, k)) return;
  k.hp--;
  s.hits++;
  if (k.hp > 0) return s.events.push({ type: 'crack', id: k.id, x: k.x + k.w / 2, y: k.y + k.h / 2, hp: k.hp });
  s.bricks = s.bricks.filter((o) => o !== k);
  s.events.push({ type: 'smash', id: k.id, kind: k.kind, r: k.r, x: k.x + k.w / 2, y: k.y + k.h / 2 });
  if (s.level.grow && s.size < MAX_R) {
    s.size = Math.min(MAX_R, s.size + s.level.grow);
    s.events.push({ type: 'grow', size: s.size });
  }
  if (k.kind === '*') {
    const kind = POWERS[Math.floor(s.rand() * POWERS.length)];
    const x = k.x + k.w / 2, y = k.y + k.h / 2;
    const O = s.level.round;
    if (O) {
      // In a round room it floats outwards.
      const d = Math.hypot(x - O.x, y - O.y);
      const a = d > 1 ? Math.atan2(y - O.y, x - O.x) : s.rand() * Math.PI * 2;
      s.powers.push({ kind, x, y, dx: Math.cos(a), dy: Math.sin(a) });
    } else s.powers.push({ kind, x, y });
  }
}

/** A shy sweet's first hit: it hops to an empty spot away from the jawbreakers (and isn't shy any more). */
function hop(s, k) {
  k.shy = false;
  const L = s.level;
  const rows = L.rows.length + (L.round ? 0 : 2);
  const spots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < BRICK.cols; c++) {
    if (!cellOK(L, r, c) || s.bricks.some((o) => o.r === r && o.c === c)) continue;
    const q = cellRect(r, c);
    if (s.balls.some((b) => Math.hypot(q.x + q.w / 2 - b.x, q.y + q.h / 2 - b.y) < HOP_CLEAR)) continue;
    spots.push({ r, c, ...q });
  }
  if (!spots.length) return false;
  const to = spots[Math.floor(s.rand() * spots.length)];
  const from = { x: k.x, y: k.y };
  Object.assign(k, { r: to.r, c: to.c, x: to.x, y: to.y });
  s.events.push({ type: 'hop', id: k.id, fx: from.x, fy: from.y, x: k.x, y: k.y });
  return true;
}

function catchPower(s, q) {
  if (q.kind === 'wide' || q.kind === 'slow') s.timers[q.kind] = POWER_SECS[q.kind];
  if (q.kind === 'life') s.lives = Math.min(MAX_LIVES, s.lives + 1);
  if (q.kind === 'multi' && s.balls.length && s.level.round) {
    const b = s.balls[0], a0 = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy);
    for (const da of [-0.45, 0.45]) s.balls.push({ x: b.x, y: b.y, vx: Math.cos(a0 + da) * sp, vy: Math.sin(a0 + da) * sp });
  } else if (q.kind === 'multi' && s.balls.length) {
    const b = s.balls[0], sp = Math.hypot(b.vx, b.vy), a0 = Math.atan2(b.vx, -b.vy);
    for (const da of [-0.45, 0.45]) {
      const a = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, a0 + da));
      s.balls.push({ x: b.x, y: b.y, vx: Math.sin(a) * sp, vy: -Math.abs(Math.cos(a) * sp) });
    }
  }
  s.events.push({ type: 'power', kind: q.kind, x: q.x, y: q.y });
}

export const starsFor = (lives) => Math.max(0, Math.min(3, lives));

function finish(s, won) {
  s.phase = 'done';
  s.result = { won, lives: s.lives, stars: won ? starsFor(s.lives) : 0, left: left(s), secs: s.t };
  s.events.push({ type: 'done', ...s.result });
}

// ---- A robot player (for the tests, and ?demo) ------------------------------------------------

/** Where a jawbreaker will cross the paddle line, bouncing off the side walls (bricks ignored). */
export function landing(b, r = BALL_R) {
  if (b.vy <= 0) return null;
  const y = PADDLE.y - PADDLE.h / 2 - r;
  const t = (y - b.y) / b.vy;
  if (t < 0) return null;
  const span = BOARD.w - 2 * r;
  let x = b.x - r + b.vx * t;
  x = ((x % (2 * span)) + 2 * span) % (2 * span);
  if (x > span) x = 2 * span - x;
  return { x: x + r, t };
}

/** In a round room: where (and when) a jawbreaker will reach the paddle's circle, in a straight line. */
export function rimLanding(s, b) {
  const O = s.level.round, rim = rimIn(s);
  const px = b.x - O.x, py = b.y - O.y;
  const A = b.vx * b.vx + b.vy * b.vy, B2 = px * b.vx + py * b.vy, C = px * px + py * py - rim * rim;
  const disc = B2 * B2 - A * C;
  if (A === 0 || disc < 0) return null;
  const t = (-B2 + Math.sqrt(disc)) / A;
  if (t < 0) return null;
  const x = b.x + b.vx * t, y = b.y + b.vy * t;
  return { x, y, a: Math.atan2(y - O.y, x - O.x), t };
}

export function autoplay(s) {
  if (s.phase === 'serve') {
    if (s.t + s.sinceHit === 0 || s.rand() < 0.05) launch(s);
    return;
  }
  if (s.phase !== 'play') return;
  const targets = s.bricks.filter((k) => k.hp !== Infinity);
  const tx = targets.length ? targets.reduce((n, k) => n + k.x + k.w / 2, 0) / targets.length : BOARD.w / 2;
  const O = s.level.round;
  if (O) {
    let best = null;
    for (const b of s.balls) {
      const l = rimLanding(s, b);
      if (l && (!best || l.t < best.t)) best = l;
    }
    if (!best) return;
    // Send it back towards the bricks that are left.
    const ty = targets.length ? targets.reduce((n, k) => n + k.y + k.h / 2, 0) / targets.length : O.y;
    const want = Math.atan2(ty - best.y, tx - best.x), normal = best.a + Math.PI;
    const off = Math.max(-0.7, Math.min(0.7, wrapA(normal - want) / MAX_ANGLE)) + Math.sin(s.t * 1.7) * 0.25;
    aimAngle(s, wrapA(best.a - off * halfArc(s) * 0.8));
    return;
  }
  // Holes in the box: whichever's flying at one soonest, get a guard there.
  let y = null;
  if (s.level.gaps) {
    let soon = Infinity;
    for (const b of s.balls) for (const wall of ['l', 'r']) {
      const t = s.level.gaps[wall] && !b.out ? ((wall === 'l' ? GUARD_IN + s.size : BOARD.w - GUARD_IN - s.size) - b.x) / b.vx : -1;
      if (t > 0 && t < soon) { soon = t; y = b.y + b.vy * t; }
    }
  }
  // The jawbreaker that will get here first.
  let best = null;
  for (const b of s.balls) {
    const l = landing(b, s.size);
    if (l && (!best || l.t < best.t)) best = l;
  }
  if (!best) {
    // Nothing coming: fetch a treat, or wait in the middle under the balls.
    const q = s.powers.find((p) => p.y > 300);
    // (A hole in the top: be under where the first one will get to.)
    const up = s.level.gaps?.t && s.balls.filter((b) => b.vy < 0 && !b.out).sort((m, n) => m.y / m.vy - n.y / n.vy).at(-1);
    aim(s, up ? up.x - (up.vx / up.vy) * (up.y - GUARD_IN) : q ? q.x : s.balls[0]?.x ?? BOARD.w / 2, y);
    return;
  }
  // Hit it with the side that sends it towards the bricks that are left
  // (and a little differently each time, so it never loops for ever).
  const want = Math.max(-0.7, Math.min(0.7, (tx - best.x) / 400)) + Math.sin(s.t * 1.7) * 0.25;
  aim(s, best.x - want * (s.paddle.w / 2) * 0.8, y);
}
