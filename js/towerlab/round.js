// Gumball Tower: the rules (no DOM). A ladder-climbing game. The Giant
// Gumball's machine sits at the top of a tower of sloping candy planks and
// keeps rolling gumballs down them. Climb up (walk with the arrows, climb
// ladders with up and down, Space to jump) and turn the crank to switch it
// off.
//
// No losing: a gumball that bonks you sends you back to where you last got
// to (a moment dizzy, then a moment safe), and costs a star at the end: no
// bonks 3 stars, one or two 2, more 1. Jumping over a gumball and picking up
// sprinkles add to your sprinkles, just for fun. A lollipop mallet smashes
// gumballs for a few seconds (but you can't climb while you hold it).
//
// The world is W units wide; y goes up. Planks ("segs") are one-way: you
// stand on top and can jump up through them. Plank k sits at about k * FH
// and slopes down towards its open end, where gumballs drop to the plank
// below; the ground is flat and they roll off its end into the jar.
//
// The last five levels bend what a climbing game is:
//   build  no ladders: click where you want one (the gumballs use them too).
//   flip   touch the star and up is down: walk under the planks and fall
//          upwards off their ends.
//   ball   you're the gumball: roll down to the jar three times without
//          bonking the little climbers on their way up.
//   melt   a tall tower that melts into cotton candy cloud from the bottom.
//          Keep climbing; if the cloud catches you it puffs you up (a bonk).
//   globe  inside the machine: hop up wobbly ledges of gumballs inside the
//          glass globe while more pour in from the top.

export const W = 14;                 // the tower's width
export const FH = 3;                 // plank to plank
export const SLOPE = 0.6;            // a plank's drop end to end
export const GAP = 1.6;              // the open end of each plank
export const GRAV = 14;
export const JUMP = 6.5;             // jump speed: up about 1.5, for nearly a second
export const JUMP_H = (JUMP * JUMP) / (2 * GRAV);
export const WALK = 3.2;
export const CLIMB = 2.4;
export const BODY = 0.32;            // the climber's size (radius)...
export const BODY_UP = 0.45;         // ...round a point this far above the feet
export const BODY_AIR = 0.22;        // tucked up in a jump: a kinder size to clear gumballs
export const DIZZY = 0.9;            // after a bonk: a moment dizzy...
export const SAFE = 2.2;             // ...and this long safe
export const MALLET_SECS = 9;
export const LIFT_PAUSE = 1.2;
export const LIFT_SPEED = 1.5;
const LADDER_ROLL = 2.6;             // gumballs rolling down a ladder
export const GLOBE = { cx: 7, cy: 7.6, R: 7.4 };

/** Gumball kinds: size and speed (times the level's speed). */
export const KINDS = {
  ball: { r: 0.34, speed: 1 },
  big: { r: 0.5, speed: 0.7 },
  little: { r: 0.24, speed: 1.5 },
  bouncy: { r: 0.32, speed: 1, bounce: true },
};

export const LEVELS = [
  { name: 'Up the Ladder', floors: 4, every: 4.5, speed: 1.8, say: 'Arrows to walk. Up to climb the ladders!' },
  { name: 'Hop Over', floors: 4, every: 2.8, speed: 2.1, sprinkles: 3, say: 'Space to jump over the gumballs!' },
  { name: 'Broken Ladders', floors: 5, every: 3, speed: 2.2, broken: 3, ladderRoll: 0.3, say: 'Broken ladders don\'t go up. Gumballs roll down ladders!' },
  { name: 'Lollipop Mallet', floors: 5, every: 2.4, speed: 2.2, mallets: 2, ladderRoll: 0.2, say: 'Grab a lollipop mallet and bonk the gumballs!' },
  { name: 'Taffy Belts', floors: 5, every: 3, speed: 2.2, belts: [1, 3], ladderRoll: 0.2, say: 'Taffy belts push you along!' },
  { name: 'Lollipop Lifts', floors: 5, every: 3, speed: 2.2, lifts: [1, 3], ladderRoll: 0.2, say: 'Stand on a lift to ride up!' },
  { name: 'Bouncy Balls', floors: 5, every: 2.8, speed: 2.2, bouncy: 0.5, ladderRoll: 0.2, say: 'Bouncy gumballs! Boing boing!' },
  { name: 'Syrup Puddles', floors: 5, every: 2.6, speed: 2.3, syrup: 4, mallets: 1, ladderRoll: 0.2, say: 'Sticky syrup slows everyone down.' },
  { name: 'Big and Little', floors: 6, every: 2.4, speed: 2.3, sizes: true, ladderRoll: 0.25, say: 'Big slow gumballs, little fast ones!' },
  { name: 'The Big Machine', floors: 7, every: 2.3, speed: 2.3, broken: 2, mallets: 2, belts: [2, 5], lifts: [3], bouncy: 0.25, sizes: true, syrup: 2, ladderRoll: 0.25, say: 'All the way to the top of the big machine!' },
  // ---- The strange ones ----
  { name: 'Ladder Maker', floors: 5, every: 3, speed: 2.2, build: 6, ladderRoll: 0.45, say: 'No ladders! Click to build your own.' },
  { name: 'Upside Down', floors: 5, every: 2.6, speed: 2.2, flip: true, say: 'Touch the star. Now up is down!' },
  { name: 'You Are the Gumball', floors: 5, speed: 2.3, ball: true, laps: 3, climbers: 4, say: 'You\'re the gumball! Roll to the jar. Don\'t bonk anyone!' },
  { name: 'Melting Tower', floors: 9, every: 2.8, speed: 2.2, melt: 0.3, ladderRoll: 0.15, say: 'The tower is melting! Keep climbing!' },
  { name: 'Inside the Machine', every: 1.5, speed: 2, globe: true, bouncy: 0.4, say: 'Inside the gumball machine! Hop up to the crank.' },
  // ---- Gumball Roller (16 to 30): now you roll the gumballs! ----
  // roll: a robot climber heads for the crank; you tap the machine (or Space)
  // to roll a gumball (ammo of them, one back every `every` seconds), pick
  // which kind, and tap ladders to make them chutes the gumballs roll down
  // (chutes at a time). A gumball bonk sends the climber down a floor.
  // goal: bonks to win; dodge: how often the climber jumps a gumball.
  ...[
    { name: 'Roll Them Down', floors: 4, goal: 3, ammo: 3, every: 2, dodge: 0.05, chutes: 0, say: 'You roll the gumballs now! Tap the machine' },
    { name: 'Ladder Chutes', floors: 4, goal: 4, ammo: 3, every: 2, dodge: 0.35, chutes: 1, say: 'Tap a ladder: gumballs roll down it!' },
    { name: 'Jumpy Climber', floors: 5, goal: 4, ammo: 3, every: 1.8, dodge: 0.55, chutes: 1, say: 'This climber jumps well. Roll two close together!' },
    { name: 'Pick a Size', floors: 5, goal: 5, ammo: 3, every: 1.8, dodge: 0.5, chutes: 1, kinds: ['ball', 'big', 'little'], say: 'Pick big slow ones or little fast ones' },
    { name: 'Two Chutes', floors: 5, goal: 5, ammo: 4, every: 1.8, dodge: 0.55, chutes: 2, say: 'Two ladder chutes now!' },
    { name: 'Boing Boing', floors: 5, goal: 5, ammo: 3, every: 1.8, dodge: 0.6, chutes: 1, kinds: ['ball', 'bouncy'], say: 'Bouncy gumballs are hard to jump!' },
    { name: 'Belt Ride', floors: 5, goal: 5, ammo: 3, every: 1.7, dodge: 0.6, chutes: 1, belts: [1, 3], say: 'Taffy belts carry the climber along' },
    { name: 'Lollipop Lift', floors: 5, goal: 5, ammo: 3, every: 1.7, dodge: 0.6, chutes: 1, lifts: [2], say: 'The climber rides a lift. Time it!' },
    { name: 'Mallet Trouble', floors: 5, goal: 5, ammo: 4, every: 1.6, dodge: 0.6, chutes: 2, mallets: 2, say: 'Mallets smash gumballs! Wait till it\'s gone' },
    { name: 'Sticky Syrup', floors: 6, goal: 6, ammo: 4, every: 1.6, dodge: 0.65, chutes: 2, syrup: 4, kinds: ['ball', 'little'], say: 'Syrup slows the climber down' },
    { name: 'Tall Tower', floors: 7, goal: 6, ammo: 4, every: 1.6, dodge: 0.65, chutes: 2, kinds: ['ball', 'big', 'little'], say: 'A tall tower! Plenty of time' },
    { name: 'Speedy Climber', floors: 6, goal: 6, ammo: 4, every: 1.5, dodge: 0.65, chutes: 2, quick: 1.3, say: 'A speedy climber!' },
    { name: 'Gumball Party', floors: 6, goal: 7, ammo: 5, every: 1.4, dodge: 0.7, chutes: 2, kinds: ['ball', 'big', 'little', 'bouncy'], say: 'Every kind of gumball!' },
    { name: 'Three Chutes', floors: 7, goal: 7, ammo: 5, every: 1.4, dodge: 0.75, chutes: 3, broken: 2, mallets: 1, say: 'Three chutes, and broken ladders' },
    { name: 'The Big Roll', floors: 7, goal: 8, ammo: 5, every: 1.4, dodge: 0.75, chutes: 3, quick: 1.2, belts: [2, 5], lifts: [3], mallets: 1, kinds: ['ball', 'big', 'little', 'bouncy'], say: 'The biggest tower! Everything at once' },
  ].map((o) => ({ roll: true, speed: 2.3, sprinkles: 0, kinds: ['ball'], ...o, dodge: Math.min(0.97, o.dodge + 0.4), every: o.every * 1.5 })),
];
/** Is this level played as the gumball roller? */
export const isRoll = (s) => Boolean(s?.level?.roll);

/** A small seeded random number maker (0..1), so a level can be made again. */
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

// ---- Shapes ------------------------------------------------------------------------------------------

/** How high plank p is at x (sinking ledges sink by p.off). */
export function segY(p, x) {
  const k = p.x1 === p.x0 ? 0 : (x - p.x0) / (p.x1 - p.x0);
  return p.y0 + (p.y1 - p.y0) * k - (p.off || 0);
}
const inSeg = (p, x, m = 0) => x >= p.x0 - m && x <= p.x1 + m;
/** Which way a gumball rolls on p: downhill (0 on the flat). */
const downhill = (p) => (p.y1 < p.y0 - 1e-6 ? 1 : p.y1 > p.y0 + 1e-6 ? -1 : 0);

/** A lift's height at time t: wait at the bottom, ride up, wait, ride down. */
export function liftY(l, t) {
  const span = l.yHi - l.yLo;
  const move = span / LIFT_SPEED;
  const cyc = 2 * (LIFT_PAUSE + move);
  let u = (((t + l.phase) % cyc) + cyc) % cyc;
  if (u < LIFT_PAUSE) return l.yLo;
  u -= LIFT_PAUSE;
  if (u < move) return l.yLo + (span * u) / move;
  u -= move;
  if (u < LIFT_PAUSE) return l.yHi;
  u -= LIFT_PAUSE;
  return l.yHi - (span * u) / move;
}
const liftRising = (l, t) => liftY(l, t + 0.02) > liftY(l, t) + 1e-6;

/** Half the globe's width at height y (Inside the Machine). */
export function globeHalf(y) {
  const d = y - GLOBE.cy;
  return Math.sqrt(Math.max(0, GLOBE.R * GLOBE.R - d * d));
}

// ---- Making a level ------------------------------------------------------------------------------------

export function newRound(index, tries = 1, opts = {}) {
  const L = opts.level ?? LEVELS[index];
  const rand = rng((opts.seed ?? 4000 + index * 31) + 0);
  const s = {
    index, tries, level: L, t: 0, phase: 'play',
    segs: [], ladders: [], lifts: [], balls: [], sprinkleBits: [], mallets: [], stars: [],
    bonks: 0, sprinkles: 0, mallet: 0, kit: L.build ?? 0, laps: 0,
    meltY: -1.5, ver: 0, nextId: 1, spawnT: 2, inp: { dx: 0, dy: 0 }, jumpQ: 0,
    events: [], climbers: [], me: null, you: null,
    // gumballs' own choices (rolling down ladders, bounces) change from try to try
    rand: rng((opts.seed ?? 77) * 7919 + tries * 104729 + index),
  };
  if (L.globe) makeGlobe(s, L, rand);
  else makeTower(s, L, rand);
  if (L.ball) {
    s.you = newBall(s, 'ball', s.machine.x + s.machine.dir * 0.9, s.top.id);
    s.you.r = 0.4;
    s.you.you = true;
    const spots = [[0, 1], [1, 4], [2, 9], [3, 6], [1, 10]];
    for (let i = 0; i < (L.climbers ?? 3); i++) {
      const [f, x] = spots[i % spots.length];
      const p = s.floors[f];
      s.climbers.push(newBody(s, Math.max(p.x0 + 0.6, Math.min(p.x1 - 0.6, x)), p));
    }
  } else {
    s.me = newBody(s, s.startX, s.segs[0]);
  }
  if (L.roll) Object.assign(s, { ammo: L.ammo, reload: 0, pick: 0, ups: 0, rolled: 0, chuteOrder: [] });
  s.topY = Math.max(...s.segs.map((p) => Math.max(p.y0, p.y1)));
  return s;
}

function newBody(s, x, p) {
  const b = { id: s.nextId++, x, y: segY(p, x), vx: 0, vy: 0, up: 1, state: 'stand', on: { kind: 'seg', id: p.id }, face: 1, dizzy: 0, safe: 0, wait: 0, patience: 0, lad: -1, climbDir: 0 };
  b.cp = { x, y: b.y, on: p.id, up: 1 };
  b.home = { x, on: p.id };
  return b;
}

function newBall(s, kind, x, segId) {
  const p = s.segs[segId];
  return { id: s.nextId++, kind, r: KINDS[kind].r, x, y: segY(p, x), vx: 0, vy: 0, state: 'roll', on: segId, dir: downhill(p) || 1, seen: [], hopT: 0.6 + s.rand(), hopped: false, lad: -1 };
}

function addSeg(s, p) {
  const seg = { id: s.segs.length, off: 0, belt: 0, syrup: [], ...p };
  s.segs.push(seg);
  return seg;
}

function makeTower(s, L, rand) {
  const F = L.floors;
  s.floors = [addSeg(s, { x0: 0, x1: W, y0: 0, y1: 0, floor: 0 })];
  for (let k = 1; k < F; k++) {
    const base = k * FH;
    s.floors.push(addSeg(s, k % 2
      ? { x0: 0, x1: W - GAP, y0: base + SLOPE / 2, y1: base - SLOPE / 2, floor: k }
      : { x0: GAP, x1: W, y0: base - SLOPE / 2, y1: base + SLOPE / 2, floor: k }));
  }
  const top = s.floors[F - 1];
  s.top = top;
  // The machine sits at the top plank's high end and rolls gumballs downhill.
  const dir = downhill(top);
  const mx = dir > 0 ? top.x0 + 1 : top.x1 - 1;
  s.machine = { x: mx, y: segY(top, mx), dir, seg: top.id };
  s.crank = { x: mx + dir * 2, seg: top.id };
  s.startX = 1;

  // Ladders (or a lift) between each plank and the next.
  const lifts = new Set(L.lifts ?? []);
  let prev = [s.startX];
  for (let k = 0; k < F - 1; k++) {
    const A = s.floors[k], B = s.floors[k + 1];
    let lo = Math.max(A.x0, B.x0) + 1.2, hi = Math.min(A.x1, B.x1) - 1.2;
    if (k === F - 2) { // keep the way up away from the machine
      if (dir > 0) lo = Math.max(lo, mx + 3.5); else hi = Math.min(hi, mx - 3.5);
    }
    const spots = spread(rand, lo, hi, prev, lifts.has(k) ? 1 : 1 + (L.broken ? 1 : 0) + (k % 2 && F > 4 ? 1 : 0));
    if (lifts.has(k)) {
      const x = spots[0];
      s.lifts.push({ id: s.lifts.length, x, w: 1.4, lo: A.id, hi: B.id, yLo: segY(A, x), yHi: segY(B, x), phase: rand() * 6 });
      prev = [x];
      continue;
    }
    if (!L.build && !L.flip) {
      spots.forEach((x, i) => s.ladders.push({ id: s.ladders.length, x, bot: A.id, top: B.id, broken: false, _i: i }));
      prev = spots;
    }
  }
  // Some ladders are broken (never a plank's only way up).
  if (L.broken) {
    const can = s.ladders.filter((l) => s.ladders.some((m) => m !== l && m.bot === l.bot && !m.broken));
    for (let i = 0; i < L.broken && can.length; i++) {
      const l = can.splice(Math.floor(rand() * can.length), 1)[0];
      if (s.ladders.filter((m) => m.bot === l.bot && !m.broken).length > 1) l.broken = true;
    }
  }
  for (const l of s.ladders) delete l._i;

  // Things on the planks.
  const away = (x, k) => s.ladders.every((l) => (l.bot !== s.floors[k].id && l.top !== s.floors[k].id) || Math.abs(l.x - x) > 1);
  const spot = (k, m = 1) => {
    const p = s.floors[k];
    for (let i = 0; i < 30; i++) {
      const x = p.x0 + m + rand() * (p.x1 - p.x0 - 2 * m);
      if (away(x, k) && Math.abs(x - s.machine.x) > 2.5) return x;
    }
    return (p.x0 + p.x1) / 2;
  };
  for (let k = 1; k < F; k++) {
    for (let i = 0; i < (L.sprinkles ?? 2); i++) {
      const x = spot(k, 0.8);
      s.sprinkleBits.push({ x, y: segY(s.floors[k], x) + 0.5, got: false });
    }
  }
  const mids = [];
  for (let k = 1; k < F - 1; k++) mids.push(k);
  for (let i = 0; i < (L.mallets ?? 0) && mids.length; i++) {
    const k = mids.splice(Math.floor(rand() * mids.length), 1)[0];
    const x = spot(k, 1.5);
    s.mallets.push({ x, y: segY(s.floors[k], x) + 0.75, got: false });
  }
  for (const k of L.belts ?? []) if (s.floors[k]) s.floors[k].belt = (k % 2 ? 1 : -1) * 0.9;
  for (let i = 0; i < (L.syrup ?? 0); i++) {
    const p = s.floors[1 + Math.floor(rand() * (F - 2))];
    const a = p.x0 + 1 + rand() * (p.x1 - p.x0 - 4);
    p.syrup.push([a, a + 2]);
  }
  if (L.flip) s.stars.push({ x: 3.5, y: 0.6, on: s.floors[0].id });
}

/** n spots between lo and hi, at least 3 apart, and away from the last plank's. */
function spread(rand, lo, hi, prev, n) {
  let best = null, bestScore = -1;
  for (let tries = 0; tries < 60; tries++) {
    const xs = [];
    for (let i = 0; i < n; i++) xs.push(lo + rand() * Math.max(0, hi - lo));
    xs.sort((a, b) => a - b);
    let ok = true;
    for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] < 3) ok = false;
    if (!ok && tries < 50) continue;
    const score = Math.min(...xs.map((x) => Math.min(...prev.map((p) => Math.abs(p - x)))));
    if (score > bestScore) { best = xs; bestScore = score; }
    if (score >= 4) break;
  }
  return best;
}

function makeGlobe(s, L, rand) {
  const { cx } = GLOBE;
  const y0 = 0.6;
  const half = globeHalf(y0 + 0.5) - 0.2;
  // The floor, with a chute in the middle where gumballs drop out.
  s.floors = [addSeg(s, { x0: cx - half, x1: cx - 0.7, y0, y1: y0, floor: 0 }), addSeg(s, { x0: cx + 0.7, x1: cx + half, y0, y1: y0, floor: 0 })];
  s.startX = cx - half + 0.8;
  let c = cx - 1.6;
  const N = 12;
  let ledge = null;
  for (let k = 1; k <= N; k++) {
    const y = y0 + k * 0.95;
    const lim = globeHalf(y + 0.5) - 1.9;
    if (k > 1) {
      let step = (0.9 + rand() * 0.8) * (rand() < 0.5 ? -1 : 1);
      if (Math.abs(c + step - cx) > lim) step = -step;
      c = Math.max(cx - lim, Math.min(cx + lim, c + step));
    }
    ledge = addSeg(s, { x0: c - 1.5, x1: c + 1.5, y0: y, y1: y, floor: k, sink: true, ledge: true });
  }
  s.top = ledge;
  s.machine = { x: cx, y: 14.2, dir: 0, globe: true };
  s.crank = { x: (ledge.x0 + ledge.x1) / 2, seg: ledge.id };
  for (let k = 2; k < N; k += 2) {
    const p = s.segs[k + 1];
    s.sprinkleBits.push({ x: (p.x0 + p.x1) / 2 + (rand() - 0.5), y: p.y0 + 0.5, got: false });
  }
}

// ---- Input ------------------------------------------------------------------------------------------------------

const ev = (s, e) => s.events.push(e);
export function takeEvents(s) {
  const out = s.events;
  s.events = [];
  return out;
}
/** Hold arrows: dx left/right, dy up/down (-1..1). */
export function setMove(s, dx, dy) { s.inp = { dx: Math.sign(dx), dy: Math.sign(dy) }; }
export function jump(s) { s.jumpQ = 0.15; }

/** Ladder Maker: put a ladder up from the plank under (x, y) to the one above. */
export function placeLadder(s, x, y) {
  if (!s.level.build || s.phase === 'done') return false;
  if (s.kit <= 0) { ev(s, { type: 'noKit' }); return false; }
  const A = surfaceBelow(s, x, y);
  const B = A && canPlace(s, A, x);
  if (!B) { ev(s, { type: 'noBuild', x, y }); return false; }
  s.ladders.push({ id: s.ladders.length, x, bot: A.id, top: B.id, broken: false, made: true });
  s.kit--;
  s.ver++;
  ev(s, { type: 'build', x, y: segY(A, x) });
  return true;
}
function surfaceBelow(s, x, y) {
  let best = null;
  for (const p of s.segs) if (!p.gone && inSeg(p, x) && segY(p, x) <= y + 0.3 && (!best || segY(p, x) > segY(best, x))) best = p;
  return best;
}
/** The plank a new ladder at x on A would reach, or null. */
function canPlace(s, A, x) {
  if (!inSeg(A, x, -0.5)) return null;
  let B = null;
  for (const p of s.segs) if (!p.gone && p !== A && inSeg(p, x, -0.5) && segY(p, x) > segY(A, x) + 1 && (!B || segY(p, x) < segY(B, x))) B = p;
  if (!B || segY(B, x) - segY(A, x) > FH + 1) return null;
  if (B.id === s.machine.seg && Math.abs(x - s.machine.x) < 1.6) return null;
  if (s.ladders.some((l) => l.bot === A.id && Math.abs(l.x - x) < 1)) return null;
  return B;
}

// ---- Surfaces -------------------------------------------------------------------------------------------------

const surfOk = (s, on) => (on.kind === 'seg' ? !s.segs[on.id].gone : true);
function surfY(s, on, x) { return on.kind === 'seg' ? segY(s.segs[on.id], x) : liftY(s.lifts[on.id], s.t); }
function inSurf(s, on, x) {
  if (on.kind === 'seg') return inSeg(s.segs[on.id], x);
  const l = s.lifts[on.id];
  return Math.abs(x - l.x) <= l.w / 2;
}
/** The first surface crossed going from height ya to yb at x (in the way gravity pulls: up > 0 down). */
function landOn(s, x, ya, yb, up, lifts) {
  let best = null;
  const better = (y) => !best || (up > 0 ? y > best.y : y < best.y);
  for (const p of s.segs) {
    if (p.gone || !inSeg(p, x)) continue;
    const y = segY(p, x);
    if ((up > 0 ? y <= ya + 0.02 && y >= yb : y >= ya - 0.02 && y <= yb) && better(y)) best = { kind: 'seg', id: p.id, y };
  }
  if (lifts && up > 0) {
    for (const l of s.lifts) {
      if (Math.abs(x - l.x) > l.w / 2) continue;
      const y = liftY(l, s.t);
      if (y <= ya + 0.05 && y >= yb - 0.05 && better(y)) best = { kind: 'lift', id: l.id, y };
    }
  }
  return best;
}
const inSyrup = (p, x) => p.syrup.some(([a, b]) => x >= a && x <= b);

function clampX(s, x, y) {
  if (s.level.globe) {
    const h = globeHalf(y + 0.5) - BODY;
    return Math.max(GLOBE.cx - h, Math.min(GLOBE.cx + h, x));
  }
  return Math.max(BODY, Math.min(W - BODY, x));
}

// ---- Bodies (you, or the climbers in You Are the Gumball) ------------------------------------------------------

function arrive(s, b) {
  b.lad = -1;
  b.climbDir = 0;
  if (b.on.kind !== 'seg') return;
  const y = segY(s.segs[b.on.id], b.x);
  if (y > b.cp.y + 0.3) b.cp = { x: b.x, y, on: b.on.id, up: b.up };
}

function toAir(b, vx, vy) { b.state = 'air'; b.vx = vx; b.vy = vy; b.lad = -1; }

/** Back to where you last got to (or the lowest plank left, in the melting tower). */
function toCheckpoint(s, b) {
  let p = s.segs[b.cp.on];
  let x = b.cp.x;
  if (p.gone || segY(p, x) < s.meltY + 0.8) {
    const left = s.segs.filter((q) => !q.gone && Math.min(q.y0, q.y1) > s.meltY + 1).sort((a, c) => Math.min(a.y0, a.y1) - Math.min(c.y0, c.y1));
    p = left[0] ?? s.top;
    x = Math.max(p.x0 + 1, Math.min(p.x1 - 1, x));
    b.cp = { x, y: segY(p, x), on: p.id, up: b.up };
  }
  b.x = x;
  b.y = segY(p, x);
  b.up = b.cp.up;
  b.state = 'stand';
  b.on = { kind: 'seg', id: p.id };
  b.vx = b.vy = 0;
  b.lad = -1;
  b.climbDir = 0;
}

function stepBody(s, b, inp, dt, me) {
  if (b.wait > 0) {
    b.wait -= dt;
    if (b.wait <= 0) { // a climber who reached the top starts again at the bottom
      const p = s.segs[b.home.on];
      Object.assign(b, { x: b.home.x, y: segY(p, b.home.x), state: 'stand', on: { kind: 'seg', id: p.id }, up: 1, vx: 0, vy: 0, lad: -1, safe: 1, wait: 0 });
      b.cp = { x: b.x, y: b.y, on: p.id, up: 1 };
    }
    return;
  }
  if (b.safe > 0) b.safe -= dt;
  if (b.dizzy > 0) { b.dizzy -= dt; return; }
  const mallet = me && s.mallet > 0;
  if (b.state === 'stand') {
    if (!surfOk(s, b.on)) { toAir(b, 0, 0); return; }
    const p = b.on.kind === 'seg' ? s.segs[b.on.id] : null;
    const belt = p?.belt ?? 0;
    if (inp.jump) {
      toAir(b, inp.dx * WALK + belt, JUMP * b.up);
      if (me) ev(s, { type: 'jump' });
      return;
    }
    if (inp.dy && !mallet && b.up > 0 && p) {
      const L = s.ladders.find((l) => !l.broken && !l.gone && Math.abs(b.x - l.x) < 0.4 && (inp.dy > 0 ? l.bot === p.id : l.top === p.id));
      if (L) {
        b.state = 'climb';
        b.lad = L.id;
        b.x = L.x;
        b.climbDir = inp.dy;
        return;
      }
    }
    const slow = p && inSyrup(p, b.x) ? 0.45 : 1;
    const vx = inp.dx * WALK * slow + belt;
    if (inp.dx) b.face = inp.dx;
    b.x = clampX(s, b.x + vx * dt, b.y);
    if (!inSurf(s, b.on, b.x)) {
      const q = b.on.kind === 'lift' ? landOn(s, b.x, b.y + 0.1, b.y - 0.1, 1, false) : null;
      if (q) b.on = { kind: 'seg', id: q.id };
      else { toAir(b, vx, 0); return; }
    }
    b.y = surfY(s, b.on, b.x);
    // Lifts: one rising under your feet carries you; at its stop you step off onto the plank.
    if (b.on.kind === 'seg' && b.up > 0) {
      for (const l of s.lifts) {
        if (Math.abs(b.x - l.x) > l.w / 2 || !liftRising(l, s.t)) continue;
        const y = liftY(l, s.t);
        if (y >= b.y - 0.03 && y <= b.y + 0.2) { b.on = { kind: 'lift', id: l.id }; b.y = y; break; }
      }
    } else if (b.on.kind === 'lift') {
      const l = s.lifts[b.on.id];
      const y = liftY(l, s.t);
      const end = y === l.yHi ? l.hi : y === l.yLo ? l.lo : -1;
      if (end >= 0 && inSeg(s.segs[end], b.x)) { b.on = { kind: 'seg', id: end }; b.y = segY(s.segs[end], b.x); arrive(s, b); }
    }
    return;
  }
  if (b.state === 'climb') {
    const L = s.ladders[b.lad];
    if (!L || L.gone) { toAir(b, 0, 0); return; }
    const yb = segY(s.segs[L.bot], L.x), yt = segY(s.segs[L.top], L.x);
    const dy = inp.dy || 0;
    if (dy) b.climbDir = dy;
    b.y += dy * CLIMB * dt;
    if (b.y >= yt) { b.y = yt; b.state = 'stand'; b.on = { kind: 'seg', id: L.top }; arrive(s, b); }
    else if (b.y <= yb) {
      b.y = yb;
      b.state = 'stand';
      b.on = { kind: 'seg', id: L.bot };
      if (s.segs[L.bot].gone) toAir(b, 0, 0);
      else arrive(s, b);
    }
    return;
  }
  // In the air: falling the way gravity pulls (up for an upside-down you).
  b.vy -= GRAV * b.up * dt;
  const nx = clampX(s, b.x + b.vx * dt, b.y);
  if (nx !== b.x + b.vx * dt) b.vx = 0;
  b.x = nx;
  const ny = b.y + b.vy * dt;
  if (b.vy * b.up < 0) {
    const hit = landOn(s, b.x, b.y, ny, b.up, b.up > 0);
    if (hit) {
      b.y = hit.y;
      b.state = 'stand';
      b.on = { kind: hit.kind, id: hit.id };
      b.vx = b.vy = 0;
      arrive(s, b);
      return;
    }
  }
  b.y = ny;
  if (b.y < -4 || b.y > s.topY + 8) { toCheckpoint(s, b); if (me) ev(s, { type: 'whoops' }); }
}

// ---- Gumballs ----------------------------------------------------------------------------------------------

const speedOf = (s, g) => s.level.speed * KINDS[g.kind].speed;

function stepBall(s, g, dt, ctl) {
  if (g.state === 'roll') {
    const p = s.segs[g.on];
    if (p.gone) { g.state = 'air'; g.vy = 0; return; }
    let dir = downhill(p) || g.dir || 1;
    if (ctl && !downhill(p) && ctl.dx) dir = ctl.dx;
    g.dir = dir;
    let sp = speedOf(s, g) * (inSyrup(p, g.x) ? 0.5 : 1);
    if (ctl) sp *= Math.max(0.3, 1 + 0.8 * (ctl.dx || 0) * dir);
    g.vx = dir * sp;
    const ox = g.x;
    g.x += g.vx * dt;
    if (s.level.globe) {
      const lim = globeHalf(g.y + g.r) - g.r;
      if (Math.abs(g.x - GLOBE.cx) > lim) { g.x = GLOBE.cx + Math.sign(g.x - GLOBE.cx) * lim; g.dir = -dir; }
    }
    if (ctl && g.x < g.r) { g.x = g.r; g.dir = 1; }
    // Down a ladder? (the you-gumball: hold down at the top of one)
    for (const L of s.ladders) {
      if (L.broken || L.gone || L.top !== p.id) continue;
      const cross = (ox - L.x) * (g.x - L.x) <= 0;
      if (ctl ? ctl.dy < 0 && Math.abs(g.x - L.x) < 0.35 : cross && !g.seen.includes(L.id) && (g.seen.push(L.id), L.chute || s.rand() < (s.level.ladderRoll || 0))) {
        g.state = 'lad';
        g.lad = L.id;
        g.x = L.x;
        return;
      }
    }
    if (ctl?.jump) { g.state = 'air'; g.vy = JUMP; return; }
    if (KINDS[g.kind].bounce) {
      g.hopT -= dt;
      if (g.hopT <= 0) { g.hopT = 1 + s.rand() * 0.7; g.state = 'air'; g.vy = 4.2; return; }
    }
    if (!inSeg(p, g.x)) { g.state = 'air'; g.vy = 0; return; }
    g.y = segY(p, g.x);
    return;
  }
  if (g.state === 'lad') {
    const L = s.ladders[g.lad];
    g.y -= LADDER_ROLL * dt;
    const yb = segY(s.segs[L.bot], L.x);
    if (g.y <= yb) { g.y = yb; g.state = 'roll'; g.on = L.bot; g.seen.push(L.id); }
    return;
  }
  g.vy -= GRAV * dt;
  g.x += g.vx * dt;
  // The tower's sides (open at the bottom right, where the jar is).
  if (!s.level.globe && g.y > 1 && (g.x < g.r || g.x > W - g.r)) { g.x = g.x < g.r ? g.r : W - g.r; g.vx = -g.vx * 0.4; }
  if (s.level.globe) {
    const lim = globeHalf(g.y + g.r) - g.r;
    if (Math.abs(g.x - GLOBE.cx) > lim) { g.x = GLOBE.cx + Math.sign(g.x - GLOBE.cx) * lim; g.vx = -g.vx * 0.6; }
  }
  const ny = g.y + g.vy * dt;
  if (g.vy < 0) {
    const hit = landOn(s, g.x, g.y, ny, 1, false);
    if (hit) {
      g.y = hit.y;
      g.state = 'roll';
      g.on = hit.id;
      const p = s.segs[hit.id];
      if (!downhill(p)) g.dir = Math.sign(g.vx) || (s.rand() < 0.5 ? -1 : 1);
      return;
    }
  }
  g.y = ny;
}

function spawn(s) {
  const L = s.level;
  let kind = 'ball';
  const r = s.rand();
  if (L.sizes && r < 0.3) kind = 'big';
  else if (L.sizes && r < 0.6) kind = 'little';
  else if (L.bouncy && s.rand() < L.bouncy) kind = 'bouncy';
  let g;
  if (s.machine.globe) {
    g = { id: s.nextId++, kind, r: KINDS[kind].r, x: GLOBE.cx + (s.rand() - 0.5) * 3, y: s.machine.y - 0.6, vx: (s.rand() - 0.5) * 2, vy: 0, state: 'air', on: -1, dir: 1, seen: [], hopT: 0.6 + s.rand(), hopped: false, lad: -1 };
  } else {
    g = newBall(s, kind, s.machine.x + s.machine.dir * 0.9, s.machine.seg);
  }
  g.color = Math.floor(s.rand() * 6);
  s.balls.push(g);
  ev(s, { type: 'spawn', kind });
}

// ---- Each tick ------------------------------------------------------------------------------------------------

export function step(s, dt) {
  if (s.phase === 'done') return;
  const L = s.level;
  if (s.t === 0) ev(s, { type: 'go' });
  s.t += dt;
  s.lastDt = dt;
  const inp = { dx: s.inp.dx, dy: s.inp.dy, jump: s.jumpQ > 0 };
  if (s.jumpQ > 0) s.jumpQ = Math.max(0, s.jumpQ - dt);

  if (L.ball) stepGumballMode(s, inp, dt);
  else {
    const me = s.me;
    const wasStand = me.state === 'stand';
    if (L.roll) {
      // The climber is a robot (a little quicker on some levels).
      const ai = aiInput(s, me, { dodge: dodgeNow(s) });
      Object.assign(inp, ai);
      stepBody(s, me, inp, dt * (L.quick ?? 1), true);
    } else stepBody(s, me, inp, dt, true);
    if (inp.jump && wasStand && me.state === 'air') s.jumpQ = 0;
    if (s.mallet > 0) { s.mallet -= dt; if (s.mallet <= 0) { s.mallet = 0; ev(s, { type: 'malletEnd' }); } }
    s.spawnT -= dt;
    if (L.roll) {
      if (s.ammo < L.ammo) { s.reload += dt; if (s.reload >= L.every) { s.reload = 0; s.ammo++; } }
    } else if (s.spawnT <= 0 && s.balls.length < (L.max ?? 8)) { spawn(s); s.spawnT = L.every * (0.7 + 0.6 * s.rand()); }
    for (const g of s.balls) stepBall(s, g, dt, null);
    meet(s, me);
    pickups(s, me);
    if (L.melt) melt(s, me, dt);
    if (L.globe) for (const p of s.segs) if (p.sink) {
      const on = me.state === 'stand' && me.on.kind === 'seg' && me.on.id === p.id;
      p.off = on ? Math.min(0.3, p.off + 0.35 * dt) : Math.max(0, p.off - 0.25 * dt);
      if (on) me.y = segY(p, me.x);
    }
    // Gone: off the bottom (into the jar), or into the cloud.
    s.balls = s.balls.filter((g) => {
      if (g.y < -2 || (L.melt && g.y < s.meltY)) { if (g.y < -2) ev(s, { type: 'jar' }); return false; }
      return true;
    });
    if (me.state === 'stand' && me.on.kind === 'seg' && me.on.id === s.crank.seg && Math.abs(me.x - s.crank.x) < 0.7) {
      if (!L.roll) finish(s);
      else {
        // Up at the crank! It turns it once (no harm done), then starts again from the bottom.
        s.ups++;
        ev(s, { type: 'climbed', x: me.x, y: me.y, ups: s.ups });
        me.cp = { x: s.startX, y: 0, on: s.floors[0].id, up: 1 };
        toCheckpoint(s, me);
        me.safe = SAFE;
      }
    }
  }
}

/** You and the gumballs: a bonk, a smash with the mallet, or a hop over one. */
function meet(s, me) {
  const bx = me.x, by = me.y + BODY_UP * me.up;
  const size = me.state === 'air' ? BODY_AIR : BODY;
  let hit = null;
  s.balls = s.balls.filter((g) => {
    const gx = g.x, gy = g.y + g.r;
    const d = Math.hypot(bx - gx, by - gy);
    if (s.mallet > 0 && d < g.r + BODY + 0.45 && me.dizzy <= 0) {
      s.sprinkles += 2;
      ev(s, { type: 'smash', x: gx, y: gy });
      return false;
    }
    if (!hit && d < g.r + size && me.safe <= 0 && me.dizzy <= 0) {
      hit = { x: gx, y: gy };
      return true;
    }
    if (me.state === 'air' && me.up > 0 && !g.hopped && Math.abs(bx - gx) < 0.35 && gy < me.y && me.y - gy < 1.8) {
      g.hopped = true;
      s.sprinkles++;
      ev(s, { type: 'hop', x: gx, y: gy });
    }
    return true;
  });
  if (hit) bonk(s, me, hit.x, hit.y);
}

function bonk(s, me, x, y) {
  s.bonks++;
  ev(s, { type: 'bonk', x, y, bonks: s.bonks });
  if (s.level.roll) {
    // Down a floor (from the highest it got to).
    const f = Math.max(0, (s.segs[me.cp.on].floor ?? 0) - 1);
    const p = s.floors[f];
    const cx = Math.max(p.x0 + 0.8, Math.min(p.x1 - 0.8, me.x));
    me.cp = { x: cx, y: segY(p, cx), on: p.id, up: 1 };
  }
  toCheckpoint(s, me);
  me.dizzy = DIZZY;
  me.safe = SAFE;
  if (s.level.roll && s.bonks >= s.level.goal) finish(s);
  // No bonking straight away again: gumballs right by where you come back go poof.
  s.balls = s.balls.filter((g) => {
    if (Math.hypot(g.x - me.x, g.y - me.y) > 2.5) return true;
    ev(s, { type: 'poof', x: g.x, y: g.y + g.r });
    return false;
  });
}

function pickups(s, me) {
  const bx = me.x, by = me.y + BODY_UP * me.up;
  for (const p of s.sprinkleBits) {
    if (!p.got && Math.hypot(p.x - bx, p.y - by) < 0.65) { p.got = true; s.sprinkles++; ev(s, { type: 'sprinkle', x: p.x, y: p.y }); }
  }
  for (const m of s.mallets) {
    if (!m.got && Math.hypot(m.x - bx, m.y - by) < 0.75) { m.got = true; s.mallet = MALLET_SECS; ev(s, { type: 'mallet', x: m.x, y: m.y }); }
  }
  for (const st of s.stars) {
    if (me.up > 0 && Math.hypot(st.x - bx, st.y - by) < 0.7) {
      me.up = -1;
      me.y += 0.1;
      toAir(me, 0, 1.5);
      ev(s, { type: 'flip', x: st.x, y: st.y });
    }
  }
}

function melt(s, me, dt) {
  if (s.t < 3) return;
  s.meltY += s.level.melt * dt;
  for (const p of s.segs) {
    if (!p.gone && Math.max(p.y0, p.y1) < s.meltY) { p.gone = true; s.ver++; ev(s, { type: 'melt', seg: p.id }); }
  }
  for (const l of s.ladders) if (!l.gone && s.segs[l.top].gone) l.gone = true;
  if (me.y < s.meltY + 0.05 && me.dizzy <= 0) {
    s.bonks++;
    toCheckpoint(s, me);
    me.dizzy = DIZZY;
    me.safe = SAFE;
    ev(s, { type: 'puff', x: me.x, y: me.y, bonks: s.bonks });
  }
}

function stepGumballMode(s, inp, dt) {
  const g = s.you;
  if (g.wait > 0) {
    g.wait -= dt;
    if (g.wait <= 0) Object.assign(g, newBall(s, 'ball', s.machine.x + s.machine.dir * 0.9, s.machine.seg), { r: 0.4, you: true, id: g.id, wait: 0 });
  } else {
    stepBall(s, g, dt, inp);
    if (inp.jump && g.state === 'air') s.jumpQ = 0;
    const ground = s.floors[0];
    if (g.state === 'roll' && g.on === ground.id && g.x >= W - 0.45) {
      s.laps++;
      ev(s, { type: 'lap', laps: s.laps });
      if (s.laps >= (s.level.laps ?? 3)) { finish(s); return; }
      g.wait = 0.8;
      g.y = -10;
    }
    if (g.y < -2 && !g.wait) { g.wait = 0.5; }
  }
  for (const c of s.climbers) {
    stepBody(s, c, aiInput(s, c, { dodge: 0 }), dt, false);
    if (c.state === 'stand' && c.on.kind === 'seg' && c.on.id === s.crank.seg && Math.abs(c.x - s.crank.x) < 0.7 && !c.wait) {
      c.wait = 1.2;
      ev(s, { type: 'wave', x: c.x, y: c.y });
    }
    if (g.wait > 0 || c.wait > 0) continue;
    const d = Math.hypot(c.x - g.x, c.y + BODY_UP - (g.y + g.r));
    if (d < g.r + BODY && c.safe <= 0 && c.dizzy <= 0) {
      s.bonks++;
      c.dizzy = 1.4;
      c.safe = 2.6;
      ev(s, { type: 'bonk', x: c.x, y: c.y + BODY_UP, bonks: s.bonks });
    } else if (g.state === 'air' && Math.abs(c.x - g.x) < 0.35 && g.y > c.y + 0.3 && g.y - c.y < 2.2 && c.hopBy !== g.id + s.laps * 1000) {
      c.hopBy = g.id + s.laps * 1000;
      s.sprinkles++;
      ev(s, { type: 'hop', x: c.x, y: c.y + 1 });
    }
  }
  for (const p of s.sprinkleBits) {
    if (!p.got && !g.wait && Math.hypot(p.x - g.x, p.y - (g.y + g.r)) < 0.65) { p.got = true; s.sprinkles++; ev(s, { type: 'sprinkle', x: p.x, y: p.y }); }
  }
}

function finish(s) {
  s.phase = 'done';
  ev(s, { type: 'done', won: true, stars: starsNow(s), bonks: s.bonks, sprinkles: s.sprinkles, t: s.t });
}

/** Stars by bonks: none 3, one or two 2, more 1. */
export const starsNow = (s) => (s.level.roll ? (s.ups === 0 ? 3 : s.ups === 1 ? 2 : 1) : s.bonks === 0 ? 3 : s.bonks <= 2 ? 2 : 1);

/** How far along (0..1), for the HUD. */
export function progress(s) {
  if (s.phase === 'done') return 1;
  if (s.level.ball) return Math.min(1, s.laps / (s.level.laps ?? 3));
  if (s.level.roll) return Math.min(1, s.bonks / s.level.goal);
  const goal = segY(s.segs[s.crank.seg], s.crank.x);
  return Math.max(0, Math.min(1, s.me.y / goal));
}

// ---- The robot player -----------------------------------------------------------------------------------------
// Finds a way up (ladders, lifts, hops up through ledges, walking off ends,
// the flip star) and goes, jumping gumballs on the way. It proves every
// level can be climbed; it also drives the little climbers in You Are the
// Gumball (who never jump: hopping over them is up to you).

function edgesFrom(s, up) {
  const key = `${s.ver}:${up}:${s.ladders.length}`;
  s._graph ??= {};
  if (s._graph[key]) return s._graph[key];
  const out = new Map();
  const add = (a, e) => { if (!out.has(a)) out.set(a, []); out.get(a).push(e); };
  const live = s.segs.filter((p) => !p.gone);
  if (up > 0) {
    for (const l of s.ladders) {
      if (l.broken || l.gone) continue;
      add(l.bot, { to: l.top, kind: 'ladder', x: l.x, ax: l.x, id: l.id });
      add(l.top, { to: l.bot, kind: 'down', x: l.x, ax: l.x, id: l.id });
    }
    for (const l of s.lifts) {
      add(l.lo, { to: l.hi, kind: 'lift', x: l.x, ax: l.x, id: l.id });
      add(l.hi, { to: l.lo, kind: 'lift', x: l.x, ax: l.x, id: l.id });
    }
    for (const A of live) for (const B of live) {
      if (A === B) continue;
      const lo = Math.max(A.x0, B.x0) + 0.3, hi = Math.min(A.x1, B.x1) - 0.3;
      if (hi < lo) continue;
      const xm = (lo + hi) / 2;
      const dy = B.y0 + (B.y1 - B.y0) * ((xm - B.x0) / (B.x1 - B.x0)) - (A.y0 + (A.y1 - A.y0) * ((xm - A.x0) / (A.x1 - A.x0)));
      if (dy > 0.2 && dy < JUMP_H - 0.25) add(A.id, { to: B.id, kind: 'up', x: xm, ax: xm, lo, hi });
    }
    for (const st of s.stars) {
      const hit = landOn(s, st.x, segY(s.segs[st.on], st.x) + 0.2, 99, -1, false);
      if (hit) add(st.on, { to: hit.id, toUp: -1, kind: 'flip', x: st.x, ax: st.x });
    }
  }
  for (const A of live) {
    for (const [end, side] of [[A.x0, -1], [A.x1, 1]]) {
      const ex = end + side * 0.45;
      if (ex < 0.2 || ex > W - 0.2) continue;
      if (s.level.globe && Math.abs(ex - GLOBE.cx) > globeHalf(segY(A, end) + 0.5) - 0.4) continue;
      const ey = segY(A, end);
      const hit = landOn(s, ex, ey - 0.05 * up, up > 0 ? -10 : 99, up, false);
      if (hit && hit.id !== A.id) add(A.id, { to: hit.id, kind: 'drop', x: end, ax: ex, side });
    }
  }
  s._graph = { [key]: out };
  return out;
}

/** The first step on the cheapest way from where b stands to the crank. */
function plan(s, b) {
  if (b.on.kind !== 'seg') return null;
  const goal = s.crank.seg;
  if (b.on.id === goal) return { kind: 'goal', x: s.crank.x };
  const best = new Map();
  const open = [{ seg: b.on.id, up: b.up, x: b.x, c: 0, first: null }];
  best.set(`${b.on.id}:${b.up}`, 0);
  const mid = (id) => { const p = s.segs[id]; return (p.y0 + p.y1) / 2; };
  let high = open[0];
  while (open.length) {
    open.sort((a, c) => a.c - c.c);
    const n = open.shift();
    if (n.seg === goal) return n.first;
    if (mid(n.seg) > mid(high.seg) + 0.1) high = n;
    for (const e of edgesFrom(s, n.up).get(n.seg) ?? []) {
      const ex = e.kind === 'up' ? Math.max(e.lo, Math.min(e.hi, n.x)) : e.x;
      const c = n.c + Math.abs(ex - n.x) + (e.kind === 'lift' ? 4 : e.kind === 'drop' ? 1.5 : 2);
      const up = e.toUp ?? n.up;
      const k = `${e.to}:${up}`;
      if (best.has(k) && best.get(k) <= c) continue;
      best.set(k, c);
      open.push({ seg: e.to, up, x: e.ax, c, first: n.first ?? { ...e, x: ex } });
    }
  }
  // No way to the top yet (Ladder Maker): as high as it can get, then build.
  return high.first ?? { kind: 'stuck' };
}

/** A gumball about to roll into b (on b's level, coming its way). */
function threat(s, b, balls) {
  const cy = b.y + BODY_UP;
  for (const g of balls) {
    if (g.wait > 0) continue;
    const gy = g.y + g.r;
    if (Math.abs(gy - cy) > 0.9) continue;
    const rel = g.x - b.x;
    const closing = -Math.sign(rel) * (g.vx || 0);
    const gap = Math.abs(rel) - g.r - BODY;
    if (gap > -0.05 && closing > 0 && gap < 0.45 + closing * 0.3) return g;
  }
  return null;
}

function ladderClear(s, L, balls) {
  const yb = segY(s.segs[L.bot], L.x), yt = segY(s.segs[L.top], L.x);
  return !balls.some((g) => (g.state === 'lad' && g.lad === L.id)
    || (g.state === 'roll' && g.on === L.top && Math.abs(g.x - L.x) < 3 && Math.sign(L.x - g.x) === Math.sign(g.vx))
    || (g.state === 'air' && Math.abs(g.x - L.x) < 1.2 && g.y > yb - 0.5 && g.y < yt + 3));
}
function columnClear(s, x, balls) {
  return !balls.some((g) => (g.state === 'air' && Math.abs(g.x - x) < 1.4)
    || (g.state === 'roll' && Math.abs(g.x - x) < 2.5 && Math.sign(x - g.x) === Math.sign(g.vx)));
}

/** What the robot presses this frame for body b. */
export function aiInput(s, b, opts = {}) {
  const inp = { dx: 0, dy: 0, jump: false };
  const balls = s.level.ball ? [s.you] : s.balls;
  const dt = s.lastDt || 1 / 60;
  if (b.dizzy > 0 || b.wait > 0) return inp;
  const mallet = b === s.me && s.mallet > 0;
  if (b.state === 'climb') {
    inp.dy = b.climbDir || 1;
    const L = s.ladders[b.lad];
    if (inp.dy > 0 && balls.some((g) => g.state === 'lad' && g.lad === L.id && g.y > b.y)) inp.dy = -1;
    return inp;
  }
  if (b.state === 'air') return inp;
  let e = plan(s, b);
  if (e?.kind === 'stuck') e = null;
  if (!e && s.level.build && s.kit > 0 && b === s.me) {
    const A = s.segs[b.on.id];
    for (let d = 0; d < W; d += 0.25) {
      for (const x of [b.x + d, b.x - d]) {
        if (!e && canPlace(s, A, x) && ladderClearAt(s, x, balls)) { placeLadder(s, x, segY(A, x) + 0.3); e = plan(s, b); if (e?.kind === 'stuck') e = null; }
      }
      if (e) break;
    }
  }
  if (!e) return inp;
  let tx = e.x;
  if (e.kind === 'drop') tx = e.x + e.side * 0.6;
  const near = Math.abs(tx - b.x) < 0.1;
  if (!near) inp.dx = Math.sign(tx - b.x);
  let waiting = false;
  if (e.kind === 'ladder' || e.kind === 'down') {
    if (Math.abs(e.x - b.x) < 0.12) {
      inp.dx = 0;
      if (mallet || (!ladderClear(s, s.ladders[e.id], balls) && b.patience < 4)) waiting = true;
      else { inp.dy = e.kind === 'ladder' ? 1 : -1; b.climbDir = inp.dy; }
    }
  } else if (e.kind === 'lift') {
    if (Math.abs(e.x - b.x) < 0.25) { inp.dx = 0; waiting = true; }
  } else if (e.kind === 'up') {
    if (Math.abs(e.x - b.x) < 0.15) { inp.dx = 0; inp.jump = true; }
  } else if (e.kind === 'drop') {
    if (Math.abs(b.x - e.x) < 0.6 && Math.sign(tx - b.x) === e.side && !columnClear(s, e.x + e.side * 0.6, balls) && b.patience < 4) { inp.dx = 0; waiting = true; }
  } else if (e.kind === 'goal' && near) inp.dx = 0;
  b.patience = waiting ? b.patience + dt : 0;
  // Dodge: jump over (towards) a gumball about to roll into you.
  if (b.up > 0 && !mallet) {
    const g = threat(s, b, balls);
    if (g) {
      if (b.skipDodge === undefined) b.skipDodge = !opts.always && s.rand() > (opts.dodge ?? 1);
      if (!b.skipDodge) { inp.jump = true; inp.dy = 0; inp.dx = Math.sign(g.x - b.x); }
    } else b.skipDodge = undefined;
  }
  return inp;
}
function ladderClearAt(s, x, balls) {
  return !balls.some((g) => Math.abs(g.x - x) < 1.5);
}

/** The robot plays: sets the input for this frame. */
export function autoplay(s) {
  if (s.phase === 'done') return;
  if (s.level.ball) {
    const g = s.you;
    const inp = { dx: g.dir || 1, dy: 0 };
    if (g.state === 'roll' && g.on === s.floors[0].id) inp.dx = 1;
    let hop = false;
    if (g.state === 'roll' && !g.wait) {
      for (const c of s.climbers) {
        if (c.dizzy > 0 || c.wait > 0 || c.safe > 0) continue;
        const rel = c.x - g.x;
        if (Math.abs(c.y + BODY_UP - (g.y + g.r)) < 0.9 && Math.sign(rel) === Math.sign(g.vx) && Math.abs(rel) - g.r - BODY < 0.4 + Math.abs(g.vx) * 0.2) hop = true;
      }
    }
    s.inp = inp;
    if (hop) s.jumpQ = 0.05;
    return;
  }
  const inp = aiInput(s, s.me, { always: true });
  s.inp = { dx: inp.dx, dy: inp.dy };
  if (inp.jump) s.jumpQ = 0.05;
}

// ---- Gumball Roller: rolling the gumballs ------------------------------------------------------------------------

/** Most of your gumballs on the tower at once. */
export const ROLL_MAX = 6;
/** How often the climber jumps a gumball now: each trip to the top tires it a little. */
export const dodgeNow = (s) => Math.max(0.15, s.level.dodge - 0.18 * (s.ups ?? 0));

/** Roll a gumball of the picked kind out of the machine (if one's ready). */
export function rollBall(s) {
  const L = s.level;
  if (!L.roll || s.phase === 'done' || s.ammo <= 0) return false;
  if (s.balls.length >= ROLL_MAX) { ev(s, { type: 'full' }); return false; }
  s.ammo--;
  s.rolled++;
  const kind = L.kinds[s.pick] ?? 'ball';
  const g = newBall(s, kind, s.machine.x + s.machine.dir * 0.9, s.machine.seg);
  g.color = s.rolled % 6;
  s.balls.push(g);
  ev(s, { type: 'spawn', kind, mine: true });
  return true;
}
/** Pick which kind of gumball to roll next. */
export function pickKind(s, i) {
  if (!s.level.roll || i < 0 || i >= s.level.kinds.length) return false;
  s.pick = i;
  return true;
}
/** The ladder at (x, y), if there's one there. */
export function ladderAt(s, x, y) {
  let best = null, bd = 0.8;
  for (const l of s.ladders) {
    if (l.broken || l.gone) continue;
    const yb = segY(s.segs[l.bot], l.x), yt = segY(s.segs[l.top], l.x);
    if (y < yb - 0.4 || y > yt + 0.6) continue;
    const d = Math.abs(x - l.x);
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}
/** Make a ladder a chute (gumballs always roll down it), or not; only so many at once. */
export function toggleChute(s, id) {
  const L = s.level;
  const l = s.ladders[id];
  if (!L.roll || !l || !L.chutes) return false;
  if (l.chute) {
    l.chute = false;
    s.chuteOrder = s.chuteOrder.filter((k) => k !== id);
  } else {
    l.chute = true;
    s.chuteOrder.push(id);
    while (s.chuteOrder.length > L.chutes) s.ladders[s.chuteOrder.shift()].chute = false;
  }
  ev(s, { type: 'chute', id, on: l.chute, x: l.x, y: segY(s.segs[l.top], l.x) });
  return true;
}
/** Tap: the machine rolls a gumball; a ladder becomes a chute. */
export function tapRoll(s, x, y) {
  if (!s.level.roll) return false;
  if (Math.hypot(x - s.machine.x, y - (s.machine.y + 0.8)) < 1.4) return rollBall(s);
  const l = ladderAt(s, x, y);
  return l ? toggleChute(s, l.id) : rollBall(s);
}

/**
 * A robot roller (for the tests): makes a chute of the ladder just above
 * the climber, and rolls gumballs a moment apart, picking little ones when
 * the climber is near the top.
 */
export function autoRoll(s) {
  const L = s.level;
  if (!L.roll || s.phase === 'done') return;
  const me = s.me;
  const f = s.segs[me.cp.on].floor ?? 0;
  if (L.chutes) {
    const want = s.ladders.find((l) => !l.broken && s.segs[l.bot].floor === f && !l.chute);
    if (want && !s.ladders.some((l) => l.chute && s.segs[l.bot].floor === f)) toggleChute(s, want.id);
  }
  s.botT = (s.botT ?? 0) - (s.lastDt || 1 / 60);
  if (s.botT > 0 || s.ammo <= 0) return;
  const little = L.kinds.indexOf('little'), bouncy = L.kinds.indexOf('bouncy');
  pickKind(s, f >= L.floors - 3 && little >= 0 ? little : bouncy >= 0 && s.rolled % 2 ? bouncy : 0);
  rollBall(s);
  s.botT = 0.6;
}
