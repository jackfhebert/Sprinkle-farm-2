// Snail Crossing: the rules (no DOM). A road-crossing game. The Giant
// Hungry Snail would much rather eat healthy vegetables than our candy, but
// the veggie garden is across the candy-cart roads and the sticky syrup
// river. Hop him one square at a time: dodge the carts, and ride the
// floating cookies (and the gummy turtles, which sometimes dip under)
// across the syrup. Each vegetable at the top he reaches, he eats; eat them
// all and he's full.
//
// Bumped by a cart, stuck in the syrup, or carried off the edge on a
// cookie: that costs one of 3 tries, and he goes back to the start (the
// vegetables he's eaten stay eaten). Out of tries, try again (nothing is
// lost). Stars for tries left. There's no clock.
//
// Standing still near candy for a few seconds, he nibbles it till it's
// gone (just for fun: it doesn't change the score).
//
// Levels 11 to 15 bend the rules: wobbly lanes (carts and cookies that
// speed up, slow down, even swing back and forth), jelly trampolines on the
// grass (land on one and BOING: up two rows), and dancing veggies (the
// garden slides along, wrapping round).
//
// Rows: 0 is the garden at the top, then the level's lanes, then the start
// grass at the bottom. Columns 0..W-1. An object's x is its left edge;
// the snail fills [x, x + 1). Time in seconds.

export const W = 13;
export const LIVES = 3;
export const HOP_SECS = 0.15;
export const OUCH_SECS = 1.2;
export const MUNCH_AFTER = 3;

const grass = () => ({ t: 'grass' });
const road = (v, len, gap, kind = 'cart') => ({ t: 'road', v, len, gap, kind });
const syrup = (v, len, gap, kind = 'cookie', dive = 0) => ({ t: 'syrup', v, len, gap, kind, dive });
/** A wobbly lane: on top of its speed it swings wob cells back and forth every per seconds. */
const wobbly = (lane, wob, per) => ({ ...lane, wob, per });
/** Grass with jelly trampolines in these columns. */
const pads = (...xs) => ({ t: 'grass', pads: xs });

/**
 * The levels. homes: the garden columns with a vegetable. lanes: top
 * (just under the garden) to bottom (just above the start). v: cells a
 * second (+ to the right); len, gap: in cells. dive: a turtle lane's
 * seconds between dips. garden: the veggies slide along at this speed.
 */
export const LEVELS = Object.freeze([
  {
    name: 'First Crossing', say: 'Hop across to the veggies! Arrow keys.', homes: [2, 6, 10],
    lanes: [grass(), road(1.2, 2, 4), road(-1.0, 1, 4)],
  },
  {
    name: 'Busy Road', say: 'Lots of candy carts. Wait for a gap!', homes: [2, 6, 10],
    lanes: [road(1.4, 2, 4), road(-1.2, 1, 3), grass(), road(1.6, 3, 5, 'truck'), road(-1.2, 2, 4)],
  },
  {
    name: 'Syrup Stream', say: 'Ride the cookies across the syrup!', homes: [2, 6, 10],
    lanes: [syrup(1.0, 4, 3), syrup(-1.1, 3, 3), grass(), road(1.4, 2, 4), road(-1.5, 1, 3)],
  },
  {
    name: 'Sticky River', say: 'A wide river. Hop cookie to cookie.', homes: [2, 6, 10],
    lanes: [syrup(1.1, 4, 3), syrup(-1.0, 3, 3), syrup(1.4, 5, 4), syrup(-1.2, 3, 3), grass(), road(1.5, 2, 4)],
  },
  {
    name: 'Rush Hour', say: 'So many carts!', homes: [2, 6, 10],
    lanes: [grass(), road(1.8, 2, 3), road(-2.0, 1, 3), road(1.6, 3, 4, 'truck'), road(-2.4, 1, 4), road(2.0, 2, 4)],
  },
  {
    name: 'Gummy Turtles', say: 'Turtles dip under. Watch for bubbles!', homes: [2, 6, 10],
    lanes: [syrup(1.0, 4, 3), syrup(-1.2, 3, 3, 'turtle', 6), syrup(1.2, 4, 3), syrup(-1.4, 2, 3, 'turtle', 5), grass(), road(1.8, 2, 4), road(-1.6, 1, 3)],
  },
  {
    name: 'Both Ways', say: 'Roads and river, both ways!', homes: [2, 6, 10],
    lanes: [syrup(1.3, 4, 3), syrup(-1.2, 3, 3), syrup(1.5, 3, 3), grass(), road(-1.8, 2, 4), road(2.0, 1, 3), road(-1.6, 3, 5, 'truck')],
  },
  {
    name: 'Speedy Carts', say: 'Zoom! The carts are fast.', homes: [2, 6, 10],
    lanes: [syrup(1.2, 4, 3), syrup(-1.4, 4, 3), grass(), road(2.6, 2, 5), road(-3.0, 1, 5), road(2.4, 3, 6, 'truck'), road(-2.8, 1, 5)],
  },
  {
    name: 'Long Way Home', say: 'Five veggies this time!', homes: [1, 4, 6, 8, 11],
    lanes: [syrup(-1.2, 4, 3), syrup(1.3, 3, 3), syrup(-1.5, 4, 4), grass(), road(1.8, 2, 4), road(-2.0, 1, 3), road(1.6, 3, 5, 'truck'), grass(), road(-2.2, 2, 4), road(2.0, 1, 3)],
  },
  {
    name: 'The Big Crossing', say: 'Everything! Get him to his dinner!', homes: [1, 4, 6, 8, 11],
    lanes: [syrup(-1.1, 4, 3), syrup(1.2, 3, 3, 'turtle', 6), syrup(-1.4, 4, 3), syrup(1.5, 2, 3, 'turtle', 5), grass(), road(2.2, 2, 4), road(-2.4, 1, 3), road(2.0, 3, 5, 'truck'), road(-2.6, 1, 4)],
  },
  {
    name: 'Wobbly Carts', say: 'The carts speed up and slow down!', homes: [2, 6, 10],
    lanes: [grass(), wobbly(road(1.2, 2, 4), 1.2, 4), wobbly(road(-1.0, 1, 3), 1.0, 3), grass(), wobbly(road(1.0, 3, 5, 'truck'), 1.6, 5), wobbly(road(-1.3, 2, 4), 1.2, 3.5)],
  },
  {
    name: 'Ping-Pong River', say: 'The cookies swing back and forth!', homes: [2, 6, 10],
    lanes: [wobbly(syrup(0, 4, 3), 2.2, 6), wobbly(syrup(0, 3, 3), 1.8, 4.5), wobbly(syrup(0.5, 4, 3), 1.6, 5), grass(), road(1.6, 2, 4), road(-1.8, 1, 3)],
  },
  {
    name: 'Boing Boing', say: 'Jelly trampolines bounce you up two rows!', homes: [2, 6, 10],
    lanes: [syrup(1.1, 4, 3), syrup(-1.2, 3, 3), pads(3, 9), road(1.8, 2, 4), pads(1, 6, 11), road(-2.0, 1, 3), road(1.6, 3, 5, 'truck')],
  },
  {
    name: 'Dancing Veggies', say: 'The veggies are dancing! Hop up when one comes by.', homes: [1, 5, 9], garden: 0.8,
    lanes: [syrup(1.2, 4, 3), syrup(-1.3, 3, 3), grass(), road(1.8, 2, 4), road(-2.0, 1, 3), road(1.6, 3, 5, 'truck')],
  },
  {
    name: 'Topsy-Turvy', say: 'Everything is wobbly! Good luck, snail!', homes: [1, 4, 7, 10], garden: -0.6,
    lanes: [wobbly(syrup(0, 4, 3), 2, 5), wobbly(syrup(-0.8, 3, 3, 'turtle', 6), 1, 4), pads(2, 7, 11), wobbly(road(1.4, 2, 4), 1.2, 4), pads(0, 5, 9), wobbly(road(-1.6, 1, 3), 1.2, 3), road(1.6, 3, 5, 'truck')],
  },
]);

/** The vegetables in the garden, in order (carrot, lettuce, broccoli, tomato, pea pod). */
export const VEGGIES = ['carrot', 'lettuce', 'broccoli', 'tomato', 'peas'];

/** A seeded random (the candy on the grass is in the same places every time). */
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

/** All the rows of a level: the garden, the lanes, the start. */
export function rowsOf(L) {
  // A grassy bank always sits under the garden, so the snail can line up
  // with a veggie without riding off the edge of the board.
  const bank = L.lanes[0].t === 'grass' ? [] : [grass()];
  return [{ t: 'garden' }, ...bank, ...L.lanes, { t: 'grass', start: true }];
}

export function newRound(index) {
  const level = LEVELS[index];
  const rows = rowsOf(level);
  const rand = rng(911 * (index + 1));
  // Candy dropped on the grass (for nibbling).
  const treats = [];
  rows.forEach((r, y) => {
    if (r.t !== 'grass') return;
    const n = r.start ? 2 : 1 + Math.floor(rand() * 2);
    for (let i = 0; i < n; i++) {
      let x = Math.floor(rand() * W);
      if (r.start && Math.abs(x - Math.floor(W / 2)) < 2) x = (x + 4) % W;
      if (!treats.some((q) => q.x === x && q.y === y)) treats.push({ x, y, kind: Math.floor(rand() * 4), bite: 0 });
    }
  });
  const s = {
    index, level, rows, treats,
    homes: level.homes.map((x, i) => ({ x, veg: VEGGIES[i % VEGGIES.length], eaten: false })),
    x: 0, y: 0, hopT: 0, from: null, queue: null, dir: 'up',
    lives: LIVES, phase: 'play', ouchT: 0, t: 0, idle: 0, hops: 0,
    events: [], result: null,
  };
  toStart(s);
  return s;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

function toStart(s) {
  s.x = Math.floor(W / 2);
  s.y = s.rows.length - 1;
  s.hopT = 0;
  s.from = null;
  s.queue = null;
  s.dir = 'up';
  s.idle = 0;
  s.bounced = false;
}

/** How far a lane's things have moved by time t (with a wobble, if it has one). */
export const shift = (lane, t) => lane.v * t + (lane.wob ? lane.wob * Math.sin((2 * Math.PI * t) / lane.per) : 0);
/** How fast a lane's things are moving at time t (cells a second, + to the right). */
export const speedAt = (lane, t) => lane.v + (lane.wob ? lane.wob * ((2 * Math.PI) / lane.per) * Math.cos((2 * Math.PI * t) / lane.per) : 0);

/** Where a veggie is along the garden at time t (dancing veggies slide and wrap round). */
export function homeX(s, h, t = s.t) {
  const v = s.level.garden ?? 0;
  if (!v) return h.x;
  return ((h.x + v * t) % W + W) % W;
}
/** The veggie (not eaten yet) in this garden column right now, if any. */
const homeAt = (s, col) => s.homes.find((h) => !h.eaten && Math.round(homeX(s, h)) % W === col);

/** Is there a jelly trampoline at (x, y)? */
export const padAt = (s, x, y) => Boolean(s.rows[y]?.pads?.includes(Math.round(x)));

/** Where the things in a lane are at time t: [{ x, len, under }]. */
export function objectsAt(lane, t) {
  if (lane.t !== 'road' && lane.t !== 'syrup') return [];
  const step = lane.len + lane.gap;
  const n = Math.ceil((W + lane.len) / step) + 1;
  const loop = n * step;
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = ((((i * step + shift(lane, t)) % loop) + loop) % loop) - lane.len;
    let under = false, sinking = 0;
    if (lane.dive) {
      const ph = (((t + i * 1.3) % lane.dive) + lane.dive) % lane.dive / lane.dive;
      under = ph > 0.75 && ph < 0.95;
      sinking = ph > 0.6 && ph <= 0.75 ? (ph - 0.6) / 0.15 : under ? 1 : 0;
    }
    out.push({ x, len: lane.len, under, sinking });
  }
  return out;
}

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Hop (one square). A press during a hop waits for it to finish. */
export function hop(s, d) {
  if (!DIRS[d] || s.phase !== 'play') return false;
  if (s.hopT > 0) { s.queue = d; return true; }
  const [dx, dy] = DIRS[d];
  s.dir = d;
  const ny = s.y + dy;
  if (ny >= s.rows.length) return false;
  let nx = s.x + dx;
  if (nx < -0.25 || nx > W - 0.75) return false;
  if (ny === 0) {
    // The garden: only into a vegetable he hasn't eaten yet.
    const col = Math.round(nx);
    const home = homeAt(s, col);
    if (!home) { s.events.push({ type: 'bump', x: col }); return false; }
    s.from = { x: s.x, y: s.y };
    s.x = col; s.y = 0;
    s.hopT = HOP_SECS;
    s.idle = 0;
    s.hops++;
    home.eaten = true;
    home.ateAt = col;
    s.events.push({ type: 'home', x: col, veg: home.veg, left: s.homes.filter((h) => !h.eaten).length });
    if (s.homes.every((h) => h.eaten)) return finish(s, true), true;
    s.phase = 'yum';
    s.ouchT = 1.0;
    return true;
  }
  // Landing on solid ground snaps to the grid; on the syrup he stays where he lands on the cookie.
  if (s.rows[ny].t !== 'syrup') nx = Math.max(0, Math.min(W - 1, Math.round(nx)));
  s.from = { x: s.x, y: s.y };
  s.x = nx; s.y = ny;
  s.hopT = HOP_SECS;
  s.idle = 0;
  s.hops++;
  s.events.push({ type: 'hop', d });
  return true;
}

/** What would happen to a snail at (x, y) at time t: 'ok', 'ride' (and the speed), or why not. */
export function check(s, x, y, t, margin = 0) {
  const lane = s.rows[y];
  if (lane.t === 'road') {
    for (const o of objectsAt(lane, t)) if (x + 0.8 + margin > o.x + 0.05 && x + 0.2 - margin < o.x + o.len - 0.05) return { bad: 'cart' };
    return { ok: true };
  }
  if (lane.t === 'syrup') {
    const c = x + 0.5;
    for (const o of objectsAt(lane, t)) if (!o.under && o.sinking < (margin ? 0.5 : 2) && c >= o.x - 0.15 + margin && c <= o.x + o.len + 0.15 - margin) return { ok: true, v: speedAt(lane, t) };
    return { bad: 'syrup' };
  }
  return { ok: true };
}

export function step(s, dt) {
  if (s.phase === 'ouch' || s.phase === 'yum') {
    s.t += dt;
    s.ouchT -= dt;
    if (s.ouchT <= 0) { s.phase = 'play'; toStart(s); }
    return;
  }
  if (s.phase !== 'play') return;
  s.t += dt;
  if (s.hopT > 0) {
    s.hopT = Math.max(0, s.hopT - dt);
    if (s.hopT === 0) {
      s.from = null;
      if (padAt(s, s.x, s.y) && !s.bounced) bounce(s);
      else { s.bounced = false; if (s.queue) { const q = s.queue; s.queue = null; hop(s, q); } }
    }
  } else s.idle += dt;
  nibble(s, dt);
  const c = check(s, s.x, s.y, s.t);
  if (c.bad) return ouch(s, c.bad);
  if (c.v) {
    s.x += c.v * dt;
    if (s.from) s.from.x += c.v * dt;
    if (s.x < -0.4 || s.x > W - 0.6) return ouch(s, 'edge');
  }
}

/** Landed on a jelly trampoline: BOING, up two rows (or one, to the garden; or none if there's no veggie there). */
function bounce(s) {
  s.queue = null;
  s.bounced = true;
  const to = s.y - 2;
  if (to <= 0) {
    // Into the garden, if a veggie is right above (else just a little boing on the spot).
    s.events.push({ type: 'boing', x: s.x, y: s.y, to: s.y });
    if (s.y - 1 === 0 && homeAt(s, Math.round(s.x))) hop(s, 'up');
    return;
  }
  s.events.push({ type: 'boing', x: s.x, y: s.y, to });
  s.from = { x: s.x, y: s.y };
  s.y = to;
  if (s.rows[to].t !== 'syrup') s.x = Math.max(0, Math.min(W - 1, Math.round(s.x)));
  s.hopT = HOP_SECS * 2;
  s.dir = 'up';
  s.hops++;
}

function ouch(s, why) {
  s.lives--;
  s.events.push({ type: 'ouch', why, x: s.x, y: s.y, lives: s.lives });
  if (s.lives <= 0) return finish(s, false);
  s.phase = 'ouch';
  s.ouchT = OUCH_SECS;
}

export const starsFor = (lives) => Math.max(0, Math.min(3, lives));

function finish(s, won) {
  s.phase = 'done';
  const eaten = s.homes.filter((h) => h.eaten).length;
  s.result = { won, lives: s.lives, stars: won ? starsFor(s.lives) : 0, eaten, homes: s.homes.length, secs: s.t };
  s.events.push({ type: 'done', ...s.result });
}

/** Still for a while next to candy: he nibbles it, bit by bit, till it's gone. Just for fun. */
export const NIBBLE_SECS = 4;
function nibble(s, dt) {
  if (s.idle < MUNCH_AFTER) return;
  const q = treatNear(s);
  if (!q) return;
  q.bite = Math.min(1, (q.bite ?? 0) + dt / NIBBLE_SECS);
  if (q.bite >= 1) {
    s.treats.splice(s.treats.indexOf(q), 1);
    s.events.push({ type: 'nibbled', x: q.x, y: q.y });
  }
}

/** Candy within reach of a snail standing still on the grass (for nibbling), or null. */
export function treatNear(s) {
  if (s.phase !== 'play' || s.hopT > 0 || s.rows[s.y]?.t !== 'grass') return null;
  let best = null, bd = 1.6;
  for (const q of s.treats) {
    const d = Math.hypot(q.x - s.x, (q.y - s.y) * 1.2);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

// ---- A robot player (for the tests, and ?demo) ------------------------------------------------

/** Is a snail that hops to (x, y) now still fine for the next `ahead` seconds, standing still? */
function safeFor(s, x, y, ahead, from = 0) {
  let px = x;
  for (let dt = from; dt <= ahead + 1e-9; dt += 0.05) {
    const c = check(s, px, y, s.t + dt, 0.3);
    if (c.bad) return false;
    if (c.v) { px += c.v * 0.05; if (px < -0.3 || px > W - 0.7) return false; }
  }
  return true;
}

export function autoplay(s) {
  if (s.phase !== 'play' || s.hopT > 0 || s.queue) return;
  const want = s.homes.filter((h) => !h.eaten).map((h) => Math.round(homeX(s, h)) % W);
  if (!want.length) return;
  const target = want.reduce((a, b) => (Math.abs(b - s.x) < Math.abs(a - s.x) ? b : a));
  const opts = [];
  const add = (d, score) => {
    const [dx, dy] = DIRS[d];
    const ny = s.y + dy;
    if (ny < 0 || ny >= s.rows.length) return;
    let nx = s.x + dx;
    if (nx < -0.25 || nx > W - 0.75) return;
    if (ny === 0) {
      if (!want.includes(Math.round(nx))) return;
      return opts.push({ d, score: 100 });
    }
    if (s.rows[ny].t !== 'syrup') nx = Math.max(0, Math.min(W - 1, Math.round(nx)));
    // A trampoline: it's where he bounces to that matters.
    if (padAt(s, nx, ny) && ny - 2 > 0) {
      if (!safeFor(s, nx, ny - 2, 0.75, HOP_SECS * 2)) return;
      return opts.push({ d, score: score + 2 - Math.abs(nx - target) * 0.3 });
    }
    if (padAt(s, nx, ny)) return; // a boing under the garden goes nowhere useful
    if (!safeFor(s, nx, ny, 0.55)) return;
    opts.push({ d, score: score - Math.abs(nx - target) * 0.3 });
  };
  add('up', 3);
  add('left', 0.6);
  add('right', 0.6);
  add('down', -2.5);
  const stay = safeFor(s, s.x, s.y, s.rows[s.y].t === 'syrup' ? 1 : 0.4);
  if (stay) opts.push({ d: null, score: 0.5 - Math.abs(s.x - target) * 0.3 + (s.y === 1 ? 0.2 : 0) });
  if (!opts.length) {
    // Nothing is safe for long: take whichever stays safe longest.
    let best = null, bt = -1;
    for (const d of ['up', 'left', 'right', 'down', null]) {
      const [dx, dy] = d ? DIRS[d] : [0, 0];
      const ny = s.y + dy;
      if (ny <= 0 || ny >= s.rows.length) continue;
      let nx = s.x + dx;
      if (nx < -0.25 || nx > W - 0.75) continue;
      if (s.rows[ny].t !== 'syrup') nx = Math.max(0, Math.min(W - 1, Math.round(nx)));
      let t = 0;
      while (t < 1.5 && safeFor(s, nx, ny, t + 0.05)) t += 0.1;
      if (t > bt) { bt = t; best = d; }
    }
    if (best) hop(s, best);
    return;
  }
  opts.sort((a, b) => b.score - a.score);
  if (opts[0].d) hop(s, opts[0].d);
}
