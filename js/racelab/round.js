// Fair Race: the rules (no DOM). A candy kart race round a fairground track,
// seen from above. The kart goes by itself; steer it (point, or the arrow
// keys) to grab prize boxes and sprinkle pads, or let go and it follows the
// road. Prize boxes give a sprinkle boost, a gumball to bump the kart ahead
// (it just spins and giggles) or a syrup puddle to drop behind. Every racer
// finishes; stars come from your place.

export const SPACING = 10;     // track samples this far apart (px)
export const KART_R = 17;
export const MAX = 290;        // top speed on the road (px/s)
export const OFF = 0.45;       // ...on the grass, as a share of that
export const ACCEL = 240;
export const TURN = 2.9;       // rad/s at full steer
export const BOOST = 1.55;     // speed while boosted, as a share of MAX
export const BOOST_S = 1.1;
export const SPIN_S = 0.9;
export const AIR_S = 0.55;
export const COUNT_S = 3;
export const SHOT_SPEED = 560;
export const BOX_BACK = 3;     // a prize box comes back after this long (s)
export const FAR = 120;        // past the road edge, a kart is nudged back this far out

/** The racers, in start order after you. */
export const RACERS = Object.freeze([
  { name: 'You', colour: 'pink', animal: 'bear' },
  { name: 'Bunny', colour: 'mint', animal: 'bunny' },
  { name: 'Froggy', colour: 'lemon', animal: 'frog' },
  { name: 'Piggy', colour: 'blue', animal: 'pig' },
  { name: 'Kitty', colour: 'grape', animal: 'cat' },
]);

const OVAL = [[200, 550], [320, 300], [800, 230], [1280, 300], [1400, 550], [1280, 800], [800, 870], [320, 800]];
const ROUNDED = [[220, 300], [800, 220], [1380, 300], [1440, 620], [1300, 880], [800, 900], [300, 880], [160, 600]];
const BEAN = [[200, 420], [500, 200], [900, 260], [1300, 200], [1500, 480], [1350, 850], [950, 900], [800, 640], [600, 900], [280, 820]];
const TWISTY = [[150, 500], [300, 200], [600, 300], [750, 150], [1050, 250], [1300, 150], [1500, 400], [1350, 650], [1500, 900], [1100, 950], [850, 750], [600, 950], [300, 900]];
const HAIRPIN = [[180, 250], [1400, 250], [1500, 450], [1400, 620], [500, 620], [450, 760], [600, 900], [1400, 900], [1500, 1100], [300, 1150], [120, 800]];
const EIGHT = [[300, 300], [600, 220], [800, 500], [1000, 780], [1300, 700], [1400, 500], [1300, 300], [1000, 220], [800, 500], [600, 780], [300, 700], [200, 500]];
const CANYON = [[200, 300], [700, 180], [900, 420], [1200, 180], [1500, 350], [1450, 700], [1150, 900], [900, 700], [600, 950], [250, 800]];
const WHEEL = [[200, 600], [250, 250], [700, 150], [1100, 300], [1500, 150], [1900, 300], [1950, 700], [1600, 1000], [1200, 850], [800, 1050], [400, 1000]];
const CUP = [[150, 450], [400, 180], [800, 300], [1100, 150], [1500, 300], [1600, 650], [1350, 800], [1500, 1050], [1000, 1100], [800, 850], [500, 1100], [200, 900]];
const GRAND = [[200, 700], [200, 300], [600, 150], [900, 400], [1200, 150], [1700, 200], [2000, 500], [1800, 850], [2000, 1150], [1500, 1250], [1200, 1000], [900, 1250], [450, 1200]];

/**
 * Levels. Feature spots are [t, side]: t is how far round the track (0 to 1)
 * and side is across it (-1 one edge, 1 the other).
 */
export const LEVELS = Object.freeze([
  { name: 'Fairground Loop', say: 'Ready, steady, go! Drive over the sprinkle pads to zoom', blurb: 'A first race round the fair',
    track: OVAL, width: 160, laps: 2, racers: 3, ai: [0.9, 0.84], pads: [[0.12, 0], [0.62, 0]], items: [] },
  { name: 'Prize Boxes', say: 'Drive through a prize box, then press Use it!', blurb: 'Prize boxes give you a boost',
    track: ROUNDED, width: 150, laps: 2, racers: 3, ai: [0.94, 0.88], pads: [[0.4, 0.4]], boxes: [0.2, 0.7], items: ['boost'] },
  { name: 'Gumball Bump', say: 'A gumball bumps the kart ahead. They just spin and giggle!', blurb: 'Gumballs bump the racer ahead',
    track: BEAN, width: 150, laps: 2, racers: 4, ai: [0.96, 0.92, 0.86], pads: [[0.1, -0.4], [0.55, 0.4]], boxes: [0.25, 0.75], items: ['boost', 'gumball'] },
  { name: 'Syrup Slick', say: 'Sticky syrup slows you down. Steer round it!', blurb: 'Steer round the syrup',
    track: OVAL, width: 160, laps: 3, racers: 4, ai: [0.97, 0.93, 0.88], pads: [[0.62, 0]], boxes: [0.3, 0.8],
    puddles: [[0.12, -0.45, 40], [0.18, 0.45, 40], [0.5, 0, 46]], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Twisty Taffy', say: 'So many bends! Let go and the kart follows the road', blurb: 'A wiggly, twisty track',
    track: TWISTY, width: 150, laps: 2, racers: 4, ai: [0.95, 0.91, 0.87], pads: [[0.08, 0], [0.5, 0]], boxes: [0.3, 0.72], items: ['boost', 'gumball'] },
  { name: 'Gumdrop Bumpers', say: 'Boing! Big gumdrops bounce you about', blurb: 'Bouncy gumdrops on the road',
    track: ROUNDED, width: 160, laps: 3, racers: 4, ai: [0.96, 0.92, 0.88], pads: [[0.05, 0.4]], boxes: [0.45, 0.9],
    bumpers: [[0.15, -0.35], [0.22, 0.35], [0.6, 0], [0.68, -0.72], [0.68, 0.72]], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Jelly Jumps', say: 'Hit a jelly ramp and fly right over the syrup!', blurb: 'Fly off the jelly ramps',
    track: BEAN, width: 150, laps: 2, racers: 4, ai: [1, 0.95, 0.9], boxes: [0.45, 0.9], jumps: [0.12, 0.6],
    puddles: [[0.14, 0, 52], [0.62, 0, 52]], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Ice Cream Rink', say: 'Wheee, it\'s slippy! Turn early', blurb: 'Slidey ice cream road',
    track: ROUNDED, width: 170, laps: 2, racers: 4, ai: [0.92, 0.88, 0.84], ice: true, pads: [[0.6, 0]], boxes: [0.3, 0.85], items: ['boost', 'gumball'] },
  { name: 'Chocolate Shortcut', say: 'Spot the wafer bridge? It\'s a shortcut!', blurb: 'Find the shortcut bridge',
    track: HAIRPIN, width: 140, laps: 2, racers: 4, ai: [1.02, 0.97, 0.92], bridge: [0.084, 0.38], boxes: [0.3, 0.62], pads: [[0.45, 0]], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Crossroads', say: 'The road crosses itself. Keep going straight!', blurb: 'A figure-of-eight track',
    track: EIGHT, width: 140, laps: 2, racers: 5, ai: [1.02, 0.98, 0.94, 0.9], pads: [[0.2, 0], [0.7, 0]], boxes: [0.08, 0.58], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Night Fair', say: 'The fair lights are on! Follow your headlights', blurb: 'A race by fair lights',
    track: TWISTY, width: 150, laps: 2, racers: 4, ai: [0.99, 0.95, 0.9], night: true, pads: [[0.08, 0]], boxes: [0.3, 0.72], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Candy Canyon', say: 'A narrow road with gumdrops. Take it steady!', blurb: 'Narrow road, big bumpers',
    track: CANYON, width: 115, laps: 2, racers: 4, ai: [0.99, 0.95, 0.9], pads: [[0.05, 0], [0.55, 0]], boxes: [0.3, 0.8],
    bumpers: [[0.2, 0.55], [0.42, -0.55], [0.68, 0.55]], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Big Wheel', say: 'A big long track, past the big wheel', blurb: 'The longest track yet',
    track: WHEEL, width: 150, laps: 2, racers: 5, ai: [0.98, 0.95, 0.91, 0.87], pads: [[0.1, 0], [0.45, 0], [0.75, 0]], boxes: [0.25, 0.6, 0.9],
    jumps: [0.35], puddles: [[0.37, 0, 52]], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Everything Cup', say: 'Ramps, bumpers, syrup, the lot!', blurb: 'A bit of everything',
    track: CUP, width: 150, laps: 2, racers: 5, ai: [1.04, 1, 0.95, 0.9], pads: [[0.05, 0], [0.55, 0]], boxes: [0.25, 0.75],
    bumpers: [[0.4, -0.62], [0.43, 0.62]], jumps: [0.65], puddles: [[0.67, 0, 52], [0.9, 0.4, 40]], items: ['boost', 'gumball', 'syrup'] },
  { name: 'Fair Grand Prix', say: 'The big race of the fair. Three laps!', blurb: 'The big race, three laps',
    track: GRAND, width: 150, laps: 3, racers: 5, ai: [0.98, 0.95, 0.91, 0.87], ice: false, pads: [[0.05, 0], [0.4, 0], [0.7, 0]], boxes: [0.2, 0.55, 0.85],
    bumpers: [[0.3, -0.75], [0.3, 0.75]], jumps: [0.62], puddles: [[0.64, 0, 52]], items: ['boost', 'gumball', 'syrup'] },
]);

export const starsFor = (place) => (place <= 1 ? 3 : place === 2 ? 2 : 1);
export const placeWord = (n) => ['1st', '2nd', '3rd', '4th', '5th'][n - 1] ?? `${n}th`;

// ---- Random numbers (the same every try with a seed) ----
function rngFrom(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---- The track ----

/** A smooth closed road through the control points, sampled every SPACING px. */
export function buildTrack(ctrl, width) {
  const dense = [];
  const n = ctrl.length;
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  // Even spacing.
  const pts = [];
  let carry = 0;
  for (let i = 0; i < dense.length; i++) {
    const [ax, ay] = dense[i], [bx, by] = dense[(i + 1) % dense.length];
    const seg = Math.hypot(bx - ax, by - ay);
    let d = carry;
    while (d < seg) {
      const t = d / seg;
      pts.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t });
      d += SPACING;
    }
    carry = d - seg;
  }
  const N = pts.length;
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    pts[i].a = Math.atan2(b.y - a.y, b.x - a.x);
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); }
  return { pts, N, half: width / 2, len: N * SPACING, box: { minX, minY, maxX, maxY } };
}

/** The point on the track at t (0 to 1 round), moved across it by side (-1 to 1 of the half width). */
export function spot(track, t, side = 0) {
  const p = track.pts[((Math.round(t * track.N) % track.N) + track.N) % track.N];
  const nx = -Math.sin(p.a), ny = Math.cos(p.a);
  return { x: p.x + nx * side * track.half, y: p.y + ny * side * track.half, a: p.a };
}

/** The nearest track sample to (x, y), looking no more than a third of a lap either side of hint. */
export function nearest(track, x, y, hint) {
  const { pts, N } = track;
  const span = Math.floor(N / 3);
  let best = hint, bd = Infinity;
  for (let k = -span; k <= span; k++) {
    const i = (((hint + k) % N) + N) % N;
    const d = (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, d: Math.sqrt(bd) };
}

function segDist(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = clamp(((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
}

/** Is (x, y) on the wafer bridge (the shortcut)? */
export function onBridge(s, x, y) {
  const b = s.bridge;
  return !!b && segDist(x, y, b.a, b.b) < b.w / 2;
}

// ---- A round ----

export function newRound(index = 0, seed = 1) {
  const L = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
  const track = buildTrack(L.track, L.width);
  const rng = rngFrom(seed * 7919 + index * 131);
  const karts = [];
  for (let k = 0; k < L.racers; k++) {
    // A grid behind the line: two by two.
    const row = Math.floor(k / 2), side = k % 2 ? 0.45 : -0.45;
    const back = 4 + row * 6;
    const i = track.N - back;
    const p = track.pts[i];
    const nx = -Math.sin(p.a), ny = Math.cos(p.a);
    karts.push({
      id: k, me: k === 0, ...RACERS[k],
      x: p.x + nx * side * track.half, y: p.y + ny * side * track.half, a: p.a, vx: 0, vy: 0, v: 0,
      idx: i, prog: i - track.N, done: false, finishT: 0,
      item: null, spin: 0, spinA: 0, boost: 0, air: 0, padWait: 0,
      skill: k === 0 ? 1 : L.ai[k - 1] ?? 0.9, lane: side, laneT: 1 + rng() * 2, itemWait: 0, bridge: false,
    });
  }
  const b = L.bridge ? { a: spot(track, L.bridge[0]), b: spot(track, L.bridge[1]), w: 90 } : null;
  return {
    index, level: L, track, rng, phase: 'count', t: 0, count: COUNT_S, events: [],
    karts, me: karts[0], laps: L.laps, steer: null, aim: null, robot: false, place: L.racers,
    pads: (L.pads ?? []).map(([t, side]) => spot(track, t, side)),
    boxes: (L.boxes ?? []).flatMap((t) => [-0.55, 0, 0.55].map((side) => ({ ...spot(track, t, side), back: 0 }))),
    puddles: (L.puddles ?? []).map(([t, side, r]) => ({ ...spot(track, t, side), r, fixed: true })),
    bumpers: (L.bumpers ?? []).map(([t, side]) => ({ ...spot(track, t, side), r: 26 })),
    jumps: (L.jumps ?? []).map((t) => spot(track, t, 0)),
    bridge: b,
    shots: [],
  };
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** Steer: -1 (left) to 1 (right), or null to let go (the kart follows the road). */
export function steer(s, v) {
  s.steer = v == null ? null : clamp(v, -1, 1);
}

/** Steer toward a point (where a finger or the mouse is held), or null to let go. */
export function aimAt(s, x, y) {
  s.aim = x == null ? null : { x, y };
}

/** Use the prize you're holding. */
export function useItem(s) {
  if (s.phase !== 'play') return false;
  return fire(s, s.me);
}

const ITEMS = Object.freeze({ boost: '🍬', gumball: '🔴', syrup: '🍯' });
export const itemIcon = (item) => ITEMS[item] ?? '';

/** Total laps of progress needed, in track samples. */
const goal = (s) => s.laps * s.track.N;
export const progress = (s) => clamp(s.me.prog / goal(s), 0, 1);
export const lapOf = (s, k = s.me) => clamp(Math.floor(k.prog / s.track.N) + 1, 1, s.laps);

/** Everyone in race order: finished first (by time), then by how far round. */
export function order(s) {
  return [...s.karts].sort((a, b) => (a.done !== b.done ? (a.done ? -1 : 1) : a.done ? a.finishT - b.finishT : b.prog - a.prog));
}

function fire(s, k) {
  if (!k.item) return false;
  const item = k.item;
  k.item = null;
  if (item === 'boost') {
    k.boost = BOOST_S * 1.5;
    if (k.me) s.events.push({ type: 'boost' });
  } else if (item === 'gumball') {
    const ahead = order(s);
    const at = ahead.indexOf(k);
    const target = at > 0 ? ahead[at - 1] : null;
    s.shots.push({ x: k.x + Math.cos(k.a) * 26, y: k.y + Math.sin(k.a) * 26, a: k.a, owner: k.id, target: target && target.prog - k.prog < s.track.N / 2 ? target.id : null, life: 2.6 });
    if (k.me) s.events.push({ type: 'shoot' });
  } else if (item === 'syrup') {
    s.puddles.push({ x: k.x - Math.cos(k.a) * 34, y: k.y - Math.sin(k.a) * 34, r: 30, owner: k.id, life: 12 });
    if (k.me) s.events.push({ type: 'drop' });
  }
  return true;
}

function spinOut(s, k, by) {
  if (k.spin > 0 || k.air > 0) return;
  k.spin = SPIN_S;
  if (k.me || by === s.me.id) s.events.push({ type: 'bonk', me: k.me });
}

/** The point a driver aims for: a little way up the road, on its lane. */
function lookPoint(s, k, lane) {
  const { pts, N, half } = s.track;
  const ahead = Math.round((70 + k.v * 0.32) / SPACING);
  const p = pts[(k.idx + ahead) % N];
  const nx = -Math.sin(p.a), ny = Math.cos(p.a);
  return { x: p.x + nx * lane * half, y: p.y + ny * lane * half };
}

function turnToward(k, x, y, gain = 2.6) {
  const want = Math.atan2(y - k.y, x - k.x);
  return clamp(wrapAngle(want - k.a) * gain, -1, 1);
}

/** Something worth steering for (a box when empty-handed, a pad), up the road. */
function treat(s, k) {
  const { N } = s.track;
  let best = null, bd = Infinity;
  const look = (list, ok) => {
    for (const o of list) {
      if (!ok(o)) continue;
      const near = nearest(s.track, o.x, o.y, k.idx);
      const ahead = (near.i - k.idx + N) % N;
      if (ahead < 6 || ahead > 40) continue;
      if (ahead < bd) { bd = ahead; best = o; }
    }
  };
  if (!k.item) look(s.boxes, (b) => b.back <= 0);
  look(s.pads, () => true);
  return best;
}

/** The lane (across the road) that misses the syrup coming up, if any. */
function dodge(s, k, lane, syrup = true) {
  const { N, half } = s.track;
  for (const p of [...s.bumpers, ...(syrup ? s.puddles : [])]) {
    if (p.owner === k.id) continue;
    const near = nearest(s.track, p.x, p.y, k.idx);
    const ahead = (near.i - k.idx + N) % N;
    if (ahead < 2 || ahead > 26) continue;
    const pt = s.track.pts[near.i];
    const side = ((p.x - pt.x) * -Math.sin(pt.a) + (p.y - pt.y) * Math.cos(pt.a)) / half;
    const r = (p.r + KART_R + 6) / half;
    if (Math.abs(lane - side) < r) return side > 0 ? clamp(side - r, -0.8, 0.8) : clamp(side + r, -0.8, 0.8);
  }
  return lane;
}

/** How a driver steers this frame: the robot (and other racers) aim cleverly; you, if not steering, follow the road. */
function drive(s, k, dt) {
  if (k.me && !s.robot) {
    if (s.aim) return turnToward(k, s.aim.x, s.aim.y, 3);
    if (s.steer != null) return s.steer;
    const p = lookPoint(s, k, dodge(s, k, 0, false));
    return turnToward(k, p.x, p.y, 2.4);
  }
  // Racers (and the robot): the shortcut, a treat, a lane, round syrup.
  const L = s.level;
  if (L.bridge) {
    const N = s.track.N;
    const ta = Math.round(L.bridge[0] * N);
    const before = (ta - k.idx + N) % N;
    if (!k.bridge && before > 0 && before < 8 && (k.me || s.rng() < 0.5)) k.bridge = true;
    if (k.bridge) {
      const b = s.bridge.b;
      if (Math.hypot(k.x - b.x, k.y - b.y) < 50 || before > 30 && before < N - 60) k.bridge = false;
      else return turnToward(k, b.x, b.y, 3);
    }
  }
  k.laneT -= dt;
  if (k.laneT <= 0) {
    k.laneT = 1.5 + s.rng() * 2.5;
    k.lane = (s.rng() * 2 - 1) * 0.45;
  }
  let lane = k.lane;
  const want = (k.me || s.rng() < 0.5) ? treat(s, k) : null;
  if (want) {
    const near = nearest(s.track, want.x, want.y, k.idx);
    const pt = s.track.pts[near.i];
    lane = clamp(((want.x - pt.x) * -Math.sin(pt.a) + (want.y - pt.y) * Math.cos(pt.a)) / s.track.half, -0.8, 0.8);
  }
  lane = dodge(s, k, lane);
  const p = lookPoint(s, k, lane);
  return turnToward(k, p.x, p.y);
}

/** Should this driver use its prize now? */
function thinkItem(s, k, dt) {
  if (!k.item) return;
  if (k.me && !s.robot) return;
  if (!k.me) {
    k.itemWait -= dt;
    if (k.itemWait > 0) return;
  }
  const ord = order(s), at = ord.indexOf(k);
  const ahead = at > 0 ? ord[at - 1] : null, behind = ord[at + 1];
  if (k.item === 'gumball' && (!ahead || ahead.prog - k.prog > 60) && !(k.me && !ahead)) { if (!k.me) k.itemWait = 0.5; if (k.me) return; }
  if (k.item === 'syrup' && k.me && !(behind && k.prog - behind.prog < 25)) return;
  fire(s, k);
}

export function step(s, dt) {
  if (s.phase === 'done') return;
  s.t += dt;
  if (s.phase === 'count') {
    const before = Math.ceil(s.count);
    s.count -= dt;
    if (s.count <= 0) { s.phase = 'play'; s.events.push({ type: 'go' }); } else if (Math.ceil(s.count) !== before) s.events.push({ type: 'beep', n: Math.ceil(s.count) });
    return;
  }
  const { track } = s;
  const { N, half } = track;
  const me = s.me;
  for (const k of s.karts) {
    k.boost = Math.max(0, k.boost - dt);
    k.air = Math.max(0, k.air - dt);
    k.padWait = Math.max(0, k.padWait - dt);
    if (k.spin > 0) { k.spin = Math.max(0, k.spin - dt); k.spinA += dt * 14; } else k.spinA = 0;

    const turn = k.spin > 0 ? 0 : drive(s, k, dt);
    k.a = wrapAngle(k.a + turn * TURN * dt * clamp(k.v / 140, 0.35, 1));

    const near = nearest(track, k.x, k.y, k.idx);
    const road = near.d < half || onBridge(s, k.x, k.y) || k.air > 0;
    // The others ease off when far ahead of you and speed up when far behind, so it stays a race.
    const band = k.me ? 1 : clamp(1 + ((me.prog - k.prog) / N) * 0.5, 0.85, 1.15);
    let top = MAX * k.skill * band * (road ? 1 : OFF);
    if (k.done && !k.me) top *= 0.6;
    if (k.boost > 0) top = Math.max(top, MAX * BOOST);
    if (k.spin > 0) top = 40;
    let sticky = false;
    for (const p of s.puddles) if (p.fixed && k.air <= 0 && Math.hypot(p.x - k.x, p.y - k.y) < p.r + 4) sticky = true;
    if (sticky && k.boost <= 0) top *= 0.5;
    k.v += clamp(top - k.v, -ACCEL * 2.2 * dt, ACCEL * dt);

    const grip = s.level.ice ? 2.2 : 14;
    const tx = Math.cos(k.a) * k.v, ty = Math.sin(k.a) * k.v;
    const g = Math.min(1, grip * dt);
    k.vx += (tx - k.vx) * g;
    k.vy += (ty - k.vy) * g;
    k.x += k.vx * dt;
    k.y += k.vy * dt;

    // Never lost: past the edge of the grass, nudged back.
    const n2 = nearest(track, k.x, k.y, near.i);
    if (n2.d > half + FAR && !onBridge(s, k.x, k.y)) {
      const p = track.pts[n2.i];
      const f = (half + FAR) / n2.d;
      k.x = p.x + (k.x - p.x) * f;
      k.y = p.y + (k.y - p.y) * f;
      k.vx *= 0.6; k.vy *= 0.6; k.v *= 0.8;
    }
    // Progress round the lap.
    let dIdx = n2.i - k.idx;
    if (dIdx > N / 2) dIdx -= N;
    if (dIdx < -N / 2) dIdx += N;
    const lapBefore = Math.floor(k.prog / N);
    k.prog += dIdx;
    k.idx = n2.i;
    if (k.me && !k.done && Math.floor(k.prog / N) > lapBefore && lapBefore >= 0 && k.prog < goal(s)) s.events.push({ type: 'lap', lap: lapBefore + 2, of: s.laps });
    if (!k.done && k.prog >= goal(s)) {
      k.done = true;
      k.finishT = s.t;
    }

    // Sprinkle pads, jelly ramps, prize boxes, gumdrops, syrup.
    if (k.padWait <= 0) for (const p of s.pads) {
      if (Math.hypot(p.x - k.x, p.y - k.y) < 38) { k.boost = BOOST_S; k.padWait = 0.6; if (k.me) s.events.push({ type: 'boost' }); }
    }
    if (k.air <= 0) for (const j of s.jumps) {
      if (Math.hypot(j.x - k.x, j.y - k.y) < half * 0.9 && Math.abs(wrapAngle(k.a - j.a)) < 1.4 && segDist(k.x, k.y, { x: j.x - Math.cos(j.a + 1.57) * half, y: j.y - Math.sin(j.a + 1.57) * half }, { x: j.x + Math.cos(j.a + 1.57) * half, y: j.y + Math.sin(j.a + 1.57) * half }) < 14) {
        k.air = AIR_S;
        k.v = Math.max(k.v, MAX * 1.1);
        if (k.me) s.events.push({ type: 'jump' });
      }
    }
    for (const b of s.boxes) {
      if (b.back > 0 || k.item || Math.hypot(b.x - k.x, b.y - k.y) > 30) continue;
      b.back = BOX_BACK;
      const list = s.level.items.length ? s.level.items : ['boost'];
      k.item = list[Math.floor(s.rng() * list.length)];
      k.itemWait = 0.8 + s.rng() * 2.5;
      if (k.me) s.events.push({ type: 'item', item: k.item });
    }
    for (const b of s.bumpers) {
      const dx = k.x - b.x, dy = k.y - b.y, d = Math.hypot(dx, dy);
      if (k.air > 0 || d > b.r + KART_R || d === 0) continue;
      const nx = dx / d, ny = dy / d;
      k.x = b.x + nx * (b.r + KART_R + 1);
      k.y = b.y + ny * (b.r + KART_R + 1);
      const dot = k.vx * nx + k.vy * ny;
      if (dot < 0) { k.vx -= 1.8 * dot * nx; k.vy -= 1.8 * dot * ny; }
      k.v *= 0.75;
      if (k.me) s.events.push({ type: 'boing' });
    }
    for (let i = s.puddles.length - 1; i >= 0; i--) {
      const p = s.puddles[i];
      if (p.fixed || p.owner === k.id || k.air > 0 || k.spin > 0) continue;
      if (Math.hypot(p.x - k.x, p.y - k.y) < p.r + KART_R * 0.5) {
        s.puddles.splice(i, 1);
        spinOut(s, k, p.owner);
        if (k.me) s.events.push({ type: 'splash' });
      }
    }
    thinkItem(s, k, dt);
  }

  // Karts nudge each other aside.
  for (let i = 0; i < s.karts.length; i++) {
    for (let j = i + 1; j < s.karts.length; j++) {
      const a = s.karts[i], b = s.karts[j];
      if (a.air > 0 || b.air > 0) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= KART_R * 2 || d === 0) continue;
      const push = (KART_R * 2 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
    }
  }

  // Gumballs roll after their kart.
  for (let i = s.shots.length - 1; i >= 0; i--) {
    const g = s.shots[i];
    g.life -= dt;
    const target = g.target != null ? s.karts[g.target] : null;
    if (target) g.a += clamp(wrapAngle(Math.atan2(target.y - g.y, target.x - g.x) - g.a), -5 * dt, 5 * dt);
    g.x += Math.cos(g.a) * SHOT_SPEED * dt;
    g.y += Math.sin(g.a) * SHOT_SPEED * dt;
    let gone = g.life <= 0;
    for (const k of s.karts) {
      if (gone || k.id === g.owner || k.air > 0) continue;
      if (Math.hypot(k.x - g.x, k.y - g.y) < KART_R + 9) { spinOut(s, k, g.owner); gone = true; }
    }
    if (gone) s.shots.splice(i, 1);
  }
  for (const b of s.boxes) b.back = Math.max(0, b.back - dt);
  for (let i = s.puddles.length - 1; i >= 0; i--) {
    const p = s.puddles[i];
    if (p.fixed) continue;
    p.life -= dt;
    if (p.life <= 0) s.puddles.splice(i, 1);
  }

  const ord = order(s);
  s.place = ord.indexOf(me) + 1;
  if (me.done) {
    s.phase = 'done';
    const stars = starsFor(s.place);
    s.stars = stars;
    s.events.push({ type: 'done', stars, place: s.place, of: s.karts.length, time: s.t });
  }
}

/** The robot player (for ?demo and tests): picks up treats, dodges syrup, takes shortcuts and uses prizes. */
export function autoplay(s) {
  s.robot = true;
}
