// Cupcake Rally: the rules (no DOM). A candy take on a bat-and-ball tennis
// game. A cupcake bounces across a long picnic table between your tray (at
// the bottom) and a friendly gummy bear's (at the top). Slide your tray
// under the cupcake to bat it back; where it hits the tray sets the angle
// (the middle sends it straight, the ends send it off to the side), and it
// gets a little quicker with each hit. Get it past the bear for a point;
// one that gets past you is a miss (it just comes back). There's no losing:
// reach the level's points to finish, and stars count the misses.
//
// The table is W = 420 wide and H = 640 long, y down. Times in seconds.

export const W = 420;
export const H = 640;
/** Where the trays are (their middle line). */
export const YOU_Y = H - 50;
export const BEAR_Y = 50;
/** How thick a tray is (half), and the cupcake's radius. */
export const TRAY_T = 8;
export const BALL_R = 15;
/** The bear's tray is this wide (half). */
export const BEAR_W = 46;
/** How fast your tray can slide (px/s). */
export const TRAY_V = 1400;
/** A new cupcake waits this long before it's served. */
export const SERVE = 1.1;

const D = { goal: 4, speed: 230, max: 420, bear: 200, miss: 0.35, pw: 58, balls: 1, bumpers: [], bricks: 0, spin: 0, wind: 0, gate: 0, ghost: false, jelly: false };
const L = (name, blurb, say, o) => Object.freeze({ name, blurb, say, ...D, ...o });
const B = (x, y, r = 22, move = 0) => ({ x, y, r, move });

/**
 * The levels. goal: points to win; speed/max: the cupcake's speed at a
 * serve and at most (px/s); bear: how fast the bear's tray slides; miss:
 * how often the bear misjudges one; pw: your tray's half width; balls:
 * cupcakes at once; bumpers: gumdrops that bounce it ([x, y, r, move], move
 * slides them side to side); bricks: rows of sprinkle bricks across the
 * middle that pop when hit; spin: the cupcake curves the way your tray was
 * sliding; wind: blows it sideways; gate: a wafer wall across the middle
 * with a sliding gap this wide; ghost: it fades in the middle of the
 * table; jelly: a jelly strip across the middle slows it down.
 */
export const LEVELS = Object.freeze([
  L('First Rally', 'A slow cupcake.', 'Slide your tray to bat the cupcake!', { goal: 3, speed: 210, max: 330, bear: 170, miss: 0.45, pw: 66 }),
  L('Quicker Cupcake', 'A bit faster.', 'A quicker cupcake!', { goal: 4, speed: 240, max: 380 }),
  L('Busy Bear', 'The bear is quicker too.', 'The bear is getting good!', { goal: 4, speed: 250, max: 400, bear: 260, miss: 0.3 }),
  L('Gumdrop Bumpers', 'Bumpers bounce it about.', 'Boing! Gumdrop bumpers', { goal: 4, bumpers: [B(120, 280), B(300, 360)] }),
  L('Two Cupcakes', 'Two at once!', 'Two cupcakes at once!', { goal: 5, balls: 2, speed: 210, max: 340, miss: 0.4 }),
  L('Sprinkle Wall', 'Pop through the bricks.', 'Bat it through the sprinkle wall!', { goal: 4, bricks: 2 }),
  L('Curly Cupcake', 'It curls the way you slide.', 'Slide as you hit: it curls!', { goal: 4, spin: 1 }),
  L('Windy Picnic', 'The wind blows it sideways.', 'Windy! It drifts sideways', { goal: 4, wind: 90 }),
  L('Sliding Gate', 'Get it through the gap.', 'Find the gap in the gate!', { goal: 3, gate: 200, miss: 0.45 }),
  L('Three Cupcakes', 'Three at once!', 'Three cupcakes!', { goal: 6, balls: 3, speed: 200, max: 320, miss: 0.45, pw: 64 }),
  L('Sneaky Cupcake', 'It fades in the middle.', 'Sneaky! It fades away and back', { goal: 4, ghost: true }),
  L('Wandering Bumpers', 'The bumpers slide about.', 'The bumpers are moving!', { goal: 4, bumpers: [B(110, 260, 22, 70), B(310, 380, 22, 70), B(210, 320, 18, 0)] }),
  L('Jelly Middle', 'It slows in the jelly.', 'Wobbly jelly slows it down', { goal: 5, jelly: true, speed: 280, max: 460 }),
  L('Speedy Rally', 'Fast cupcakes!', 'Speedy! Get ready', { goal: 5, speed: 300, max: 500, bear: 300, miss: 0.3 }),
  L('Cupcake Party', 'A bit of everything!', 'Cupcake party!', { goal: 6, balls: 2, bumpers: [B(120, 320, 20, 60), B(300, 320, 20, 60)], spin: 1, wind: 50, miss: 0.4 }),
]);

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stars for a finish: up to 1 miss 3, up to 3 misses 2, more 1. */
export const starsFor = (misses) => (misses <= 1 ? 3 : misses <= 3 ? 2 : 1);

function newBall(s, id, wait = SERVE) {
  return { id, x: W / 2, y: H / 2, vx: 0, vy: 0, wait, curve: 0, speed: s.level.speed, last: null, hits: 0 };
}

function bricks(n) {
  const out = [];
  const cols = 7, bw = W / cols;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < cols; c++) out.push({ x: c * bw + 3, y: H / 2 - n * 11 + r * 22, w: bw - 6, h: 16, c: (c + r) % 6 });
  }
  return out;
}

export function newRound(index = 0, seed = 1) {
  const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
  const s = {
    index, level, rand: rng(seed * 7919 + index * 104729 + 11),
    you: { x: W / 2, w: level.pw, vx: 0 },
    bear: { x: W / 2, w: BEAR_W, vx: 0, err: 0 },
    balls: [],
    bumpers: level.bumpers.map((b, i) => ({ ...b, id: i, x0: b.x })),
    bricks: bricks(level.bricks),
    input: { target: null, dir: 0 },
    score: 0, misses: 0, hits: 0, goal: level.goal,
    t: 0, phase: 'play', stars: 0, nextId: 1,
    events: [],
  };
  for (let i = 0; i < level.balls; i++) s.balls.push(newBall(s, s.nextId++, SERVE + i * 1.4));
  return s;
}

export const progress = (s) => Math.max(0, Math.min(1, s.score / s.goal));

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** The gap in the gate: its middle x (the gap is level.gate wide). */
export const gateGap = (s) => W / 2 + Math.sin(s.t * 0.8) * (W / 2 - s.level.gate / 2 - 12);
export const GATE_Y = H / 2;
/** The jelly strip's top and bottom. */
export const JELLY = [H * 0.4, H * 0.6];

function serve(s, b) {
  // Served toward the bear, a little to one side, so you have time to get ready.
  const a = (s.rand() - 0.5) * 0.9;
  b.speed = s.level.speed;
  b.vx = Math.sin(a) * b.speed;
  b.vy = -Math.cos(a) * b.speed;
  b.curve = 0;
  s.bear.err = (s.rand() - 0.5) * s.bear.w * 0.6; // the bear always gets a serve back
  s.events.push({ type: 'serve', id: b.id });
}

/** Bat a ball off a tray: where it lands on the tray sets the angle. */
function bat(s, b, tray, up, who) {
  const off = Math.max(-1, Math.min(1, (b.x - tray.x) / tray.w));
  const ang = off * 1.0;
  b.speed = Math.min(s.level.max, b.speed * 1.06);
  b.vx = Math.sin(ang) * b.speed;
  b.vy = (up ? -1 : 1) * Math.cos(ang) * b.speed;
  b.curve = s.level.spin ? Math.max(-1, Math.min(1, tray.vx / 900)) * 260 * s.level.spin : 0;
  b.hits++;
  b.last = who;
  if (who === 'you') s.hits++;
  s.events.push({ type: 'hit', who, id: b.id, x: b.x, y: b.y, off });
  if (who === 'you') bearPlan(s, b);
}

/** The bear decides where to go for a ball heading its way (and now and then gets it wrong). */
function bearPlan(s, b) {
  const bear = s.bear;
  if (s.rand() < s.level.miss) {
    const side = s.rand() < 0.5 ? -1 : 1;
    bear.err = side * (bear.w + BALL_R + 12 + s.rand() * 30);
  } else {
    bear.err = (s.rand() - 0.5) * bear.w * 0.9;
  }
}

/** Where a ball will cross line y, bouncing off the side walls (ignoring everything else). */
export function crossAt(b, y) {
  if ((y - b.y) * b.vy <= 0) return null;
  const t = (y - b.y) / b.vy;
  const span = W - 2 * BALL_R;
  let x = b.x - BALL_R + b.vx * t;
  x = ((x % (2 * span)) + 2 * span) % (2 * span);
  if (x > span) x = 2 * span - x;
  return { x: x + BALL_R, t };
}

function moveTray(tray, to, vmax, dt) {
  const before = tray.x;
  const d = to - tray.x;
  tray.x += Math.max(-vmax * dt, Math.min(vmax * dt, d));
  tray.x = Math.max(tray.w * 0.5, Math.min(W - tray.w * 0.5, tray.x));
  tray.vx = dt ? (tray.x - before) / dt : 0;
}

function stepBall(s, b, dt) {
  const L0 = s.level;
  if (b.wait > 0) {
    b.wait -= dt;
    if (b.wait <= 0) serve(s, b);
    return;
  }
  // wind and curl push it sideways
  if (L0.wind) b.vx += L0.wind * Math.sin(s.t * 0.5) * dt;
  if (b.curve) { b.vx += b.curve * dt; b.curve *= Math.exp(-dt * 0.8); }
  // keep it heading up or down the table at a steady speed
  if (Math.abs(b.vy) < b.speed * 0.45) b.vy = Math.sign(b.vy || 1) * b.speed * 0.45;
  const k = b.speed / Math.hypot(b.vx, b.vy);
  b.vx *= k; b.vy *= k;
  const slow = L0.jelly && b.y > JELLY[0] && b.y < JELLY[1] ? 0.55 : 1;
  const px = b.x, py = b.y;
  b.x += b.vx * dt * slow;
  b.y += b.vy * dt * slow;
  // side walls
  if (b.x < BALL_R) { b.x = BALL_R; b.vx = Math.abs(b.vx); s.events.push({ type: 'wall', id: b.id }); }
  if (b.x > W - BALL_R) { b.x = W - BALL_R; b.vx = -Math.abs(b.vx); s.events.push({ type: 'wall', id: b.id }); }
  // trays
  const you = s.you, bear = s.bear;
  if (b.vy > 0 && py <= YOU_Y - TRAY_T - BALL_R + 1 && b.y >= YOU_Y - TRAY_T - BALL_R && Math.abs(b.x - you.x) <= you.w + BALL_R * 0.6) {
    b.y = YOU_Y - TRAY_T - BALL_R;
    bat(s, b, you, true, 'you');
  } else if (b.vy < 0 && py >= BEAR_Y + TRAY_T + BALL_R - 1 && b.y <= BEAR_Y + TRAY_T + BALL_R && Math.abs(b.x - bear.x) <= bear.w + BALL_R * 0.6) {
    b.y = BEAR_Y + TRAY_T + BALL_R;
    bat(s, b, bear, false, 'bear');
  }
  // bumpers
  for (const q of s.bumpers) {
    const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy);
    if (d < q.r + BALL_R && d > 0) {
      const nx = dx / d, ny = dy / d;
      const dot = b.vx * nx + b.vy * ny;
      if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; }
      b.x = q.x + nx * (q.r + BALL_R + 0.5);
      b.y = q.y + ny * (q.r + BALL_R + 0.5);
      s.events.push({ type: 'boing', id: q.id, x: q.x, y: q.y });
    }
  }
  // sprinkle bricks
  for (let i = s.bricks.length - 1; i >= 0; i--) {
    const r = s.bricks[i];
    const cx = Math.max(r.x, Math.min(r.x + r.w, b.x)), cy = Math.max(r.y, Math.min(r.y + r.h, b.y));
    if (Math.hypot(b.x - cx, b.y - cy) < BALL_R) {
      s.bricks.splice(i, 1);
      if (cx === r.x || cx === r.x + r.w) b.vx = -b.vx; else b.vy = -b.vy;
      b.x = px; b.y = py;
      s.events.push({ type: 'brick', x: r.x + r.w / 2, y: r.y + r.h / 2, c: r.c, left: s.bricks.length });
      break;
    }
  }
  // the gate: a wall across the middle with a gap (the bear's cupcakes come back through it)
  if (L0.gate && b.vy < 0 && (py - GATE_Y) * (b.y - GATE_Y) <= 0) {
    const g = gateGap(s);
    if (Math.abs(b.x - g) > L0.gate / 2 - BALL_R * 0.5) {
      b.vy = -b.vy;
      b.y = py;
      s.events.push({ type: 'gate', x: b.x });
    }
  }
  // out at an end?
  if (b.y < -BALL_R * 2) {
    s.score++;
    s.events.push({ type: 'score', id: b.id, x: b.x, score: s.score });
    Object.assign(b, newBall(s, b.id));
  } else if (b.y > H + BALL_R * 2) {
    s.misses++;
    s.events.push({ type: 'miss', id: b.id, x: b.x, misses: s.misses });
    Object.assign(b, newBall(s, b.id));
  }
}

export function step(s, dt) {
  if (s.phase === 'done') return;
  s.t += dt;
  // bumpers slide
  for (const q of s.bumpers) if (q.move) q.x = q.x0 + Math.sin(s.t * 0.9 + q.id * 2) * q.move;
  // your tray follows your finger (or the keys)
  const you = s.you;
  if (s.input.dir) moveTray(you, you.x + s.input.dir * 1000, TRAY_V * 0.45, dt);
  else if (s.input.target != null) moveTray(you, s.input.target, TRAY_V, dt);
  else you.vx = 0;
  // the bear goes for the ball heading its way soonest
  let goal = W / 2, soon = Infinity;
  for (const b of s.balls) {
    if (b.wait > 0 || b.vy >= 0) continue;
    const c = crossAt(b, BEAR_Y + TRAY_T + BALL_R);
    if (c && c.t < soon) { soon = c.t; goal = c.x + s.bear.err; }
  }
  moveTray(s.bear, goal, soon < Infinity ? s.level.bear : s.level.bear * 0.4, dt);
  // two little steps, so a quick cupcake can't skip through a tray
  for (const b of s.balls) { stepBall(s, b, dt / 2); stepBall(s, b, dt / 2); }
  if (s.score >= s.goal) {
    s.phase = 'done';
    s.stars = starsFor(s.misses);
    s.events.push({ type: 'done', won: true, stars: s.stars, misses: s.misses, score: s.score, hits: s.hits });
  }
}

/**
 * The robot player (for the demo and tests): slides under the cupcake that
 * will reach you first, hitting it a little off-centre, away from the bear.
 */
export function autoplay(s) {
  let best = null;
  for (const b of s.balls) {
    if (b.wait > 0 || b.vy <= 0) continue;
    const c = crossAt(b, YOU_Y - TRAY_T - BALL_R);
    if (c && (!best || c.t < best.t)) best = c;
  }
  if (!best) { s.input.target = W / 2; return; }
  const away = best.x < s.bear.x ? 1 : -1; // hit it so it goes away from the bear
  s.input.target = best.x + away * s.you.w * 0.45;
}
