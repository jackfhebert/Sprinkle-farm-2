// Sugar Ants level 112, Into the Anthill: a one-off, seen from the side. The
// farmer sneaks through the giant anthill, past ants as big as he is, to find
// all 10 stolen candies, then rides the fizz chute out. Pure rules, no DOM.
// Everything is measured in tiles; y grows downwards, and somebody's (x, y)
// is the middle of their feet. Getting caught only means floating back to the
// last lantern in a bubble: every candy and key you found stays found.

export const COLS = 69, ROWS = 37;
export const CANDIES = 10;
export const NAME = 'Into the Anthill';
export const STAR_CAUGHT = [2, 6]; // caught at most this often for 3 and 2 stars

const RUN = 5.2, SNEAK = 2.1, CLIMB = 3.8, GRAV = 27, FALL = 15;
const JUMP = 11.8, BOING = 15.8, BOP = 8.2; // jump; pogo with jump held; pogo without
const HALF = 0.28, TALL = 1.45, LOW = 0.82;
export const SIGHT = 5.5, SIGHT_LOW = 3;     // how far an ant sees you, and when you're ducking
export const HOME = 1.1;                     // how far your lantern's glow keeps you safe
const NOTICE = 0.55;                         // seconds of being seen before "Hey!"
const WALK = 1.5, SEEK = 2.5, CHASE = 3.7;
const DIZZY = 5, BUBBLE = 1.7, SAFE = 1.4;
export const QUEEN_WAIT = 1.7, QUEEN_LOOK = 3.2; // her eyes open: this long to hide, then she looks about

// ---- The anthill -------------------------------------------------------------------------------

/** Rooms: [x, y, wide, high, name]. The floor is the row under each one. */
export const ROOMS = [
  [2, 3, 17, 5, 'The Front Door'], [19, 5, 8, 3, 'Snore Corner'], [27, 3, 14, 9, 'The Big Hallway'],
  [41, 9, 6, 3, 'The Pink Door'], [47, 5, 18, 7, 'The Sugar Pantry'],
  [18, 15, 22, 5, 'The Nursery'], [12, 19, 6, 1, 'A Tiny Tunnel'], [4, 15, 8, 5, 'The Cosy Nook'],
  [40, 17, 8, 3, 'The Crossing'], [48, 13, 18, 9, 'The Mushroom Farm'],
  [44, 25, 22, 5, 'The Guard Room'], [36, 27, 8, 3, 'The Blue Door'], [8, 24, 28, 10, 'The Queen\'s Hall'],
];
/** Liquorice ropes: [x, the floor they go down through, the floor at the bottom]. */
export const ROPES = [[33, 12, 20], [64, 22, 30]];
/** Cookie shelves (you can jump up through them): [x, y, wide]. */
export const SHELVES = [
  [9, 6, 3], [28, 10, 2], [36, 8, 3], [52, 10, 3], [56, 8, 3], [5, 17, 2], [9, 17, 2],
  [51, 16, 4], [59, 16, 4], [50, 28, 3], [32, 32, 3], [11, 32, 3], [14, 30, 2], [17, 28, 6],
];
/** Cracker floors: they crunch, unless you tiptoe. */
export const CRACKERS = [[23, 20, 5], [15, 34, 13]];
/** Mushrooms to duck behind. */
export const MUSHROOMS = [[13, 8], [29, 12], [38, 12], [49, 12], [55, 12], [61, 12], [30, 20], [8, 20], [44, 20], [50, 22], [61, 22], [47, 30], [54, 30], [60, 30], [13, 34], [30, 34]];
export const LANTERNS = [[4, 8], [31, 12], [48, 12], [35, 20], [10, 20], [46, 20], [62, 30], [42, 30], [37, 30]];
export const DOORS = [{ kind: 'pink', x: 44, y: 9, high: 3 }, { kind: 'blue', x: 40, y: 27, high: 3 }];
/** Fizz vents blow you up: [x, floor, how high]. */
export const VENTS = [[57, 22, 7]];
export const CHUTE = { x: 10, y: 34 };
const CANDY_AT = [[10.5, 6], [37.5, 8], [57.5, 8], [63.5, 12], [23.5, 20], [10, 17], [61, 16], [51.5, 28], [22.5, 34], [20, 28]];
const KEY_AT = [['pink', 6, 17], ['blue', 52.5, 16]];
/** Sugar cubes, a trail of extras: [x, floor, how many]. */
const CUBES = [[6, 8, 3], [16, 8, 3], [24, 8, 2], [32, 10.6, 3], [42, 12, 2], [50, 12, 3], [52, 10, 3], [36, 20, 3], [19, 20, 2], [13, 20, 4], [5, 20, 3], [41, 20, 3], [51, 22, 3], [56.5, 19, 2], [59, 16, 1], [48, 30, 3], [57, 30, 3], [37.5, 30, 2], [32, 32, 3], [11, 32, 3], [14.5, 30, 1], [17, 28, 2]];
/** Who lives here: [kind, x, floor, walks from, to, facing]. */
const FOLK = [
  ['worker', 16, 8, 13, 17.5, 1], ['sleeper', 23, 8], ['worker', 37, 12, 34, 40, 1],
  ['guard', 53, 12, 50, 57, 1], ['worker', 62, 12, 58.5, 63.5, -1],
  ['sleeper', 21, 20], ['sleeper', 26, 20], ['sleeper', 37, 20], ['worker', 7, 20, 5, 8, 1], ['worker', 43, 20, 41, 44, -1],
  ['worker', 53, 22, 49, 56, 1], ['guard', 60, 22, 58, 63, -1],
  ['guard', 57, 30, 52, 60, 1], ['worker', 48, 30, 45, 51.5, -1],
];
export const QUEEN = { x: 20, y: 34, room: [8, 24, 28, 10] };

const at = (c, r) => r * COLS + c;
/** The tiles: # earth, ~ cracker, = shelf, | rope, T top of a rope (a shelf too), . air. */
function carve() {
  const g = new Array(COLS * ROWS).fill('#');
  for (const [x, y, w, h] of ROOMS) for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) g[at(c, r)] = '.';
  for (const [x, top, bottom] of ROPES) for (let r = top; r < bottom; r++) g[at(x, r)] = r === top ? 'T' : '|';
  for (const [x, y, w] of SHELVES) for (let c = x; c < x + w; c++) g[at(c, y)] = '=';
  for (const [x, y, w] of CRACKERS) for (let c = x; c < x + w; c++) g[at(c, y)] = '~';
  return g;
}

// ---- A game ------------------------------------------------------------------------------------

/** saved: what `saveOf` gave back, to carry on where you were. */
export function newNest(saved = null) {
  const has = (list, i) => Array.isArray(list) && list.includes(i);
  const s = {
    tiles: carve(), t: 0, phase: 'play', events: [],
    candies: CANDY_AT.map(([x, y], id) => ({ id, x, y, got: has(saved?.candies, id) })),
    keys: KEY_AT.map(([kind, x, y]) => ({ kind, x, y, got: has(saved?.keys, kind) })),
    cubes: CUBES.flatMap(([x, y, n]) => Array.from({ length: n }, (_, i) => ({ x: x + i, y }))).map((q, id) => ({ ...q, id, got: has(saved?.cubes, id) })),
    doors: DOORS.map((d) => ({ ...d, open: has(saved?.doors, d.kind) })),
    ants: FOLK.map(([kind, x, y, lo = x, hi = x, dir = 1], id) => ({ id, kind, x, y, lo, hi, dir, st: kind === 'sleeper' ? 'sleep' : 'walk', t: 0, see: 0, gait: 0 })),
    queen: { ...QUEEN, stir: 0, awake: 0 },
    lantern: LANTERNS[saved?.lantern] ? saved.lantern : 0,
    caught: Math.max(0, Math.floor(saved?.caught) || 0), secs: Math.max(0, saved?.secs || 0),
    lost: 0, // seconds since you last found something
    nagged: { locked: -9, notYet: -9 }, // when it last told you
  };
  const [x, y] = LANTERNS[s.lantern];
  s.me = { x: x + 0.5, y, vx: 0, vy: 0, dir: 1, ground: true, low: false, rope: false, pogo: false, hid: false, bubble: null, safe: SAFE, gait: 0, cut: false, was: {} };
  return s;
}
/** What to remember, so nothing you found is ever lost. */
export const saveOf = (s) => ({
  candies: s.candies.filter((c) => c.got).map((c) => c.id), keys: s.keys.filter((k) => k.got).map((k) => k.kind), cubes: s.cubes.filter((c) => c.got).map((c) => c.id),
  doors: s.doors.filter((d) => d.open).map((d) => d.kind), lantern: s.lantern, caught: s.caught, secs: Math.round(s.secs),
});
export const found = (s) => s.candies.filter((c) => c.got).length;
export const takeEvents = (s) => s.events.splice(0);
export function summary(s) {
  const stars = s.caught <= STAR_CAUGHT[0] ? 3 : s.caught <= STAR_CAUGHT[1] ? 2 : 1;
  return { won: s.phase === 'won', stars: s.phase === 'won' ? stars : 0, caught: s.caught, secs: Math.floor(s.secs), cubes: s.cubes.filter((c) => c.got).length, allCubes: s.cubes.length };
}
export const roomAt = (x, y) => ROOMS.find(([rx, ry, w, h]) => x >= rx && x < rx + w && y - 0.5 >= ry && y - 0.5 < ry + h) ?? null;

export const tileAt = (s, x, y) => { const c = Math.floor(x), r = Math.floor(y); return c < 0 || r < 0 || c >= COLS || r >= ROWS ? '#' : s.tiles[at(c, r)]; };
export function solidAt(s, x, y) {
  const k = tileAt(s, x, y);
  if (k === '#' || k === '~') return true;
  return s.doors.some((d) => !d.open && Math.floor(x) === d.x && y >= d.y && y < d.y + d.high);
}
const isRope = (k) => k === '|' || k === 'T';
const isShelf = (k) => k === '=' || k === 'T';
/** Is there room for you with your feet here? */
function roomFor(s, x, y, high) {
  for (const dx of [-HALF, HALF]) for (let up = 0.02; ; up += 0.7) { const u = Math.min(up, high); if (solidAt(s, x + dx, y - u)) return false; if (u === high) break; }
  return true;
}

// ---- You ---------------------------------------------------------------------------------------

/** One step of walking, jumping, climbing and bouncing. Nobody else in it, so a robot can try things out. */
export function moveMe(s, keys, h) {
  const p = s.me, was = p.was, press = (k) => keys[k] && !was[k];
  const side = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const fresh = { up: press('up'), pogo: press('pogo') };
  p.was = { up: Boolean(keys.up), pogo: Boolean(keys.pogo) };
  if (side) p.dir = side;

  // Ropes: up or down to climb, left or right to step off.
  const here = isRope(tileAt(s, p.x, p.y - 0.05)) || isRope(tileAt(s, p.x, p.y - 0.9)), below = isRope(tileAt(s, p.x, p.y + 0.05));
  if (!p.rope && !side && ((keys.up && here && p.vy > -4) || (keys.down && below))) { p.rope = true; p.pogo = false; p.low = false; }
  if (p.rope && side && !keys.up && !keys.down && roomFor(s, p.x + side * 0.3, p.y, TALL)) { p.rope = false; p.vy = -3; }
  if (p.rope) {
    const mid = Math.floor(p.x) + 0.5, go = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    p.x += Math.max(-3 * h, Math.min(3 * h, mid - p.x));
    p.vx = 0; p.vy = 0; p.ground = false; p.cut = true;
    p.gait += Math.abs(go) * h * 9;
    const y = p.y + go * CLIMB * h;
    if (go > 0 && solidAt(s, p.x, y)) { p.y = Math.floor(y); p.rope = false; p.ground = true; return; }
    if (go < 0 && !isRope(tileAt(s, p.x, y - 0.02))) { p.y = Math.ceil(y - 0.02); p.rope = false; p.ground = true; return; }
    p.y = y;
    return;
  }

  if (keys.down && p.pogo) p.pogo = false; // (down puts it away: time to duck, or climb)
  else if (fresh.pogo) { p.pogo = !p.pogo; p.low = false; s.events.push({ type: 'pogo', on: p.pogo }); }
  // Ducking: slow and quiet, and it fits where ants don't.
  const want = keys.down && p.ground;
  p.low = want || (p.low && !roomFor(s, p.x, p.y, TALL));
  const high = p.low ? LOW : TALL;

  const top = p.low ? SNEAK : RUN, push = p.ground ? 40 : 26;
  const goal = side * top;
  p.vx += Math.max(-push * h, Math.min(push * h, goal - p.vx));
  if (fresh.up && p.ground && !p.low && !p.pogo) { p.vy = -JUMP; p.ground = false; p.cut = false; s.events.push({ type: 'jump' }); }
  if (!keys.up && !p.cut && p.vy < -4 && !p.pogo) { p.vy *= 0.5; p.cut = true; } // (a little tap: a little hop)
  p.vy = Math.min(FALL, p.vy + GRAV * h);
  const vent = VENTS.find(([x, y, n]) => Math.abs(p.x - x - 0.5) < 0.6 && p.y <= y + 0.01 && p.y > y - n);
  if (vent && !keys.down) { p.vy += (-7.5 - p.vy) * Math.min(1, h * 9); p.cut = true; p.pogo = false; }

  // Sideways, then up and down.
  const nx = p.x + p.vx * h;
  if (roomFor(s, nx, p.y - 0.01, high)) p.x = nx; else p.vx = 0;
  if (p.ground && p.vx) p.gait += Math.abs(p.vx) * h * 2.6;
  let ny = p.y + p.vy * h;
  const fell = p.vy;
  p.ground = false;
  if (p.vy >= 0) {
    let floor = null;
    for (const dx of [-HALF, HALF]) {
      const r = Math.floor(ny + 1e-6), hard = solidAt(s, p.x + dx, ny + 1e-6);
      if (hard || (isShelf(tileAt(s, p.x + dx, ny + 1e-6)) && p.y <= r + 0.02)) floor = Math.min(floor ?? 99, r);
    }
    if (floor != null) { ny = floor; p.vy = 0; p.ground = true; p.cut = true; }
  } else if (!roomFor(s, p.x, ny, high)) { ny = p.y; p.vy = 0; p.cut = true; }
  p.y = ny;
  if (p.ground && p.pogo) {
    p.vy = keys.up ? -BOING : -BOP; p.ground = false; p.cut = true;
    s.events.push({ type: 'boing', big: Boolean(keys.up) });
    noise(s, keys.up ? 6.5 : 4);
  } else if (p.ground && fell > 13.5) { s.events.push({ type: 'thump' }); noise(s, 4); }
}

/** You made a noise: sleepers near enough wake up, and walkers come to see. */
export function noise(s, far) {
  const p = s.me, q = s.queen;
  for (const a of s.ants) {
    if (Math.hypot(a.x - p.x, (a.y - p.y) * 1.4) > far) continue;
    if (a.st === 'sleep') { a.st = 'awake'; a.t = 3.6; a.dir = Math.sign(p.x - a.x) || 1; s.events.push({ type: 'woke', x: a.x, y: a.y }); } else if (a.st === 'walk' || a.st === 'pause' || a.st === 'huh') { a.st = 'seek'; a.tx = Math.max(a.lo, Math.min(a.hi, p.x)); a.dir = Math.sign(p.x - a.x) || a.dir; }
  }
  if (inHall(s, p.x, p.y) && !q.awake && Math.abs(p.x - q.x) < 11) {
    q.stir += far > 6 ? 0.5 : 0.3;
    if (q.stir >= 1) { q.stir = 1; q.awake = QUEEN_WAIT + QUEEN_LOOK; s.events.push({ type: 'queen' }); } else s.events.push({ type: 'stir' });
  }
}
const inHall = (s, x, y) => { const [rx, ry, w, h] = s.queen.room; return x >= rx && x < rx + w && y > ry && y <= ry + h; };

// ---- The ants ----------------------------------------------------------------------------------

/** How far an ant can see along its row before a wall, up to `far`. */
export function sightline(s, a, far = SIGHT) {
  for (let d = 0.5; d < far; d += 0.25) if (solidAt(s, a.x + a.dir * d, a.y - 1.1)) return d;
  return far;
}
/** In the glow of your lantern (where you float back to) nobody sees you or catches you. */
export function atHome(s) {
  const [x, y] = LANTERNS[s.lantern];
  return Math.abs(s.me.x - x - 0.5) < HOME && s.me.y <= y + 0.1 && s.me.y > y - 3;
}
function sees(s, a) {
  const p = s.me;
  if (p.hid || atHome(s) || p.bubble || p.safe > 0 || a.st === 'sleep' || a.st === 'dizzy') return false;
  const dx = p.x - a.x, dy = p.y - a.y;
  if (a.st !== 'chase' && dx * a.dir < -0.2) return false;
  const far = (p.low ? SIGHT_LOW : SIGHT) + (a.st === 'chase' ? 2 : 0);
  if (Math.abs(dx) > far || dy > 0.9 || dy < -1.9) return false;
  for (let d = 0.25; d < Math.abs(dx); d += 0.25) if (solidAt(s, a.x + Math.sign(dx) * d, a.y - 0.9)) return false;
  return true;
}
function moveAnt(s, a, h) {
  const p = s.me;
  a.t -= h;
  const go = (speed) => { const x = a.x + a.dir * speed * h; a.x = Math.max(a.lo, Math.min(a.hi, x)); a.gait += speed * h * 2.2; return a.x === x; };
  const seen = sees(s, a);
  a.see = Math.max(0, Math.min(1, a.see + (seen ? h / NOTICE : -h * 1.2)));
  if (a.see >= 1 && a.st !== 'chase') { a.st = 'chase'; a.t = 2.2; s.events.push({ type: 'spotted', x: a.x, y: a.y }); }
  if (a.st === 'walk') { if (!go(WALK)) { a.st = 'pause'; a.t = 1; } } else if (a.st === 'pause') { if (a.t <= 0) { a.dir = a.x >= a.hi ? -1 : a.x <= a.lo ? 1 : -a.dir; a.st = 'walk'; } } else if (a.st === 'chase') {
    if (seen) a.t = 2.2;
    if (Math.abs(p.x - a.x) > 0.2 && !p.hid) a.dir = Math.sign(p.x - a.x);
    if (Math.abs(p.x - a.x) > 0.3) go(CHASE);
    if (a.t <= 0 || p.hid || atHome(s)) { a.st = 'huh'; a.t = 1.8; a.see = 0; s.events.push({ type: 'lost', x: a.x, y: a.y }); }
  } else if (a.st === 'seek') {
    if (Math.abs(a.tx - a.x) < 0.25 || !go(SEEK)) { a.st = 'huh'; a.t = 1.8; } else a.dir = Math.sign(a.tx - a.x);
  } else if (a.st === 'awake') {
    if (a.t < 1.8 && a.t + h >= 1.8) a.dir = -a.dir;
    if (a.t <= 0) a.st = 'sleep';
  } else if ((a.st === 'huh' || a.st === 'dizzy') && a.t <= 0) { a.st = a.kind === 'sleeper' ? 'sleep' : 'walk'; }

  // Touching: a bop on the head, or a bubble ride.
  if (p.bubble || p.hid || p.safe > 0 || atHome(s) || a.st === 'dizzy') return;
  const high = p.low ? LOW : TALL, dx = Math.abs(p.x - a.x);
  if (dx > 0.62 || p.y <= a.y - 1.45 || p.y - high >= a.y) return;
  if (p.vy > 1 && p.y < a.y - 0.75) {
    p.vy = s.me.was.up ? -13 : -9; p.cut = true; p.ground = false;
    if (a.kind === 'guard') { a.see = 0.6; a.dir = Math.sign(p.x - a.x) || a.dir; s.events.push({ type: 'clonk', x: a.x, y: a.y }); } else { a.st = 'dizzy'; a.t = DIZZY; a.see = 0; s.events.push({ type: 'bonk', x: a.x, y: a.y }); }
    return;
  }
  if (a.st === 'sleep') { if (!p.low) { a.st = 'awake'; a.t = 3.6; a.dir = Math.sign(p.x - a.x) || 1; s.events.push({ type: 'woke', x: a.x, y: a.y }); } return; }
  if (a.st === 'awake' && a.t > 2.7) return; // (still rubbing its eyes)
  bubbleUp(s, 'ant');
}
/** Float back to the last lantern because you asked to (nobody caught you). */
export function goBack(s) { bubbleUp(s, 'you'); s.caught -= 1; s.events.length = 0; }
function bubbleUp(s, by) {
  const p = s.me, [x, y] = LANTERNS[s.lantern];
  p.bubble = { t: 0, x0: p.x, y0: p.y, x1: x + 0.5, y1: y };
  Object.assign(p, { vx: 0, vy: 0, pogo: false, rope: false, low: false, hid: false });
  s.caught += 1;
  for (const a of s.ants) if (a.st === 'chase' || a.st === 'seek') { a.st = 'huh'; a.t = 1.5; a.see = 0; }
  s.events.push({ type: 'caught', by });
}

// ---- A step ------------------------------------------------------------------------------------

export function step(s, keys, h) {
  s.t += h;
  const p = s.me;
  if (s.phase === 'out') { p.y -= (3 + s.outT * 9) * h; s.outT += h; if (s.outT > 2.6) { s.phase = 'won'; s.events.push({ type: 'win' }); } return; }
  if (s.phase !== 'play') return;
  s.secs += h; s.lost += h;
  p.safe = Math.max(0, p.safe - h);
  if (p.bubble) {
    const b = p.bubble;
    b.t += h / BUBBLE;
    const k = Math.min(1, b.t), e = k * k * (3 - 2 * k);
    p.x = b.x0 + (b.x1 - b.x0) * e; p.y = b.y0 + (b.y1 - b.y0) * e - Math.sin(k * Math.PI) * 1.2;
    if (k >= 1) { p.bubble = null; p.x = b.x1; p.y = b.y1; p.ground = true; p.safe = SAFE; s.events.push({ type: 'back' }); }
  } else {
    moveMe(s, keys, h);
    const hid = p.low && p.ground && MUSHROOMS.some(([x, y]) => Math.abs(p.x - x - 0.5) < 0.75 && Math.abs(p.y - y) < 0.1);
    if (hid && !p.hid) s.events.push({ type: 'hide' });
    p.hid = hid;
    if (p.ground && !p.low && Math.abs(p.vx) > 1 && tileAt(s, p.x, p.y + 0.1) === '~') { if ((p.crunch = (p.crunch ?? 0) - h) <= 0) { p.crunch = 0.34; s.events.push({ type: 'crunch', x: p.x, y: p.y }); noise(s, 5); } }
    pickUp(s);
  }
  for (const a of s.ants) moveAnt(s, a, h);
  // The Queen: noise makes her stir, then her eyes open, then she looks about.
  const q = s.queen;
  if (q.awake) {
    const was = q.awake;
    q.awake = Math.max(0, q.awake - h);
    if (was > QUEEN_LOOK && q.awake <= QUEEN_LOOK) s.events.push({ type: 'queenLooks' });
    if (q.awake && q.awake < QUEEN_LOOK && !p.hid && !p.bubble && p.safe <= 0 && inHall(s, p.x, p.y) && Math.abs(p.x - q.x) < 13) bubbleUp(s, 'queen');
    if (!q.awake) { q.stir = 0; s.events.push({ type: 'queenSleeps' }); }
  } else q.stir = Math.max(0, q.stir - h * 0.09);
}

/** Candy, keys, sugar cubes, doors, lanterns and the way out: whatever you're touching. */
export function pickUp(s) {
  const p = s.me, near = (o, r = 0.85) => Math.abs(p.x - o.x) < r - 0.1 && Math.abs(p.y - 0.6 - (o.y - 0.5)) < r + 0.15;
  for (const c of s.candies) if (!c.got && near(c)) { c.got = true; s.lost = 0; s.events.push({ type: 'candy', id: c.id, x: c.x, y: c.y, n: found(s) }); }
  for (const k of s.keys) if (!k.got && near(k)) { k.got = true; s.lost = 0; s.events.push({ type: 'key', kind: k.kind, x: k.x, y: k.y }); }
  for (const c of s.cubes) if (!c.got && near(c, 0.7)) { c.got = true; s.events.push({ type: 'cube', x: c.x, y: c.y }); }
  for (const d of s.doors) {
    if (d.open || Math.abs(p.x - d.x - 0.5) > 1.1 || p.y <= d.y || p.y > d.y + d.high) continue;
    if (s.keys.find((k) => k.kind === d.kind).got) { d.open = true; s.lost = 0; s.events.push({ type: 'door', kind: d.kind }); } else if (s.t - s.nagged.locked > 4) { s.nagged.locked = s.t; s.events.push({ type: 'locked', kind: d.kind }); }
  }
  LANTERNS.forEach(([x, y], i) => { if (i !== s.lantern && Math.abs(p.x - x - 0.5) < 0.6 && p.y < y + 0.6 && p.y > y - 3) { s.lantern = i; // (jumping past lights it too)
    s.events.push({ type: 'lantern', x: x + 0.5, y }); } });
  if (Math.abs(p.x - CHUTE.x - 0.5) < 0.6 && Math.abs(p.y - CHUTE.y) < 0.4) {
    if (found(s) === CANDIES) { s.phase = 'out'; s.outT = 0; p.pogo = p.low = false; p.x = CHUTE.x + 0.5; s.events.push({ type: 'out' }); } else if (s.t - s.nagged.notYet > 4) { s.nagged.notYet = s.t; s.events.push({ type: 'notYet', left: CANDIES - found(s) }); }
  }
}

/**
 * Which way next? The nearest thing you can get to (a candy, a key, or the
 * way out), and a spot a little way along the road there: { x, y, what }.
 */
export function hint(s, ahead = 6) {
  const goals = new Map(), put = (o, what) => goals.set(at(Math.floor(o.x), Math.floor(o.y - 0.5)), { ...o, what });
  for (const c of s.candies) if (!c.got) put(c, 'candy');
  for (const k of s.keys) if (!k.got) put(k, 'key');
  if (found(s) === CANDIES) { goals.clear(); put({ x: CHUTE.x + 0.5, y: CHUTE.y }, 'out'); }
  const shut = (c, r) => { const k = s.tiles[at(c, r)]; return k === '#' || k === '~' || s.doors.some((d) => !d.open && !s.keys.find((q) => q.kind === d.kind).got && c === d.x && r >= d.y && r < d.y + d.high); };
  const from = at(Math.floor(s.me.x), Math.floor(s.me.y - 0.5)), came = new Map([[from, -1]]), q = [from];
  for (let i = 0; i < q.length; i++) {
    const n = q[i], c = n % COLS, r = Math.floor(n / COLS);
    if (goals.has(n)) {
      const road = [];
      for (let k = n; k !== -1; k = came.get(k)) road.unshift(k);
      if (road.length <= ahead) return goals.get(n);
      const k = road[ahead];
      return { x: (k % COLS) + 0.5, y: Math.floor(k / COLS) + 1, what: goals.get(n).what, far: true };
    }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c2 = c + dc, r2 = r + dr, k = at(c2, r2);
      if (c2 < 0 || r2 < 0 || c2 >= COLS || r2 >= ROWS || came.has(k) || shut(c2, r2)) continue;
      came.set(k, n); q.push(k);
    }
  }
  return null;
}
