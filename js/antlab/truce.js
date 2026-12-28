// Sugar Ants, The Wax Tax: bees, and the ants who are on your side now (pure,
// no DOM). round.js calls in here; the levels are in arc1.js.
//
// A bee is either flying or on foot. Flying, it's over everything on the
// ground: caramel, splashes and knights can't touch it (lollipops can). On foot
// it's slower, and anything can. A bee's walks is how many more seconds it
// has to stay on foot (0: flying; Infinity: for good).
//
//   Pollen Net: pulls down a few flying bees at once. They land on the
//   path and walk for a bit, then take off again. Each bee is only netted once
//   on its way in and once on its way out, so it always gets somewhere.
//   Ant Guardhouse: ant knights who patrol the path. Each stops one walking
//   bee and bonks it, then needs a rest; a knight only stops a bee once each way.
//   Lullaby Boombox: everybody it points at goes slowly, in the air or not, and
//   now and then one of them lies down for a nap (once each way).
//
// Judge Hornet is a mini-boss. Every so often he stops to bang his gavel, and
// stamps a bit of grass: nothing can be built there until he's popped, or the
// wave's over. Nobody else sets off while he's at it.
import { ANTS, TILE, antAt, aloft, canBuildHere, delta, gap, hurtAnt, isUnder, pointAt, routeLength, towerStats } from './round.js';

import { TOW_APART } from './court.js';

export const WALK_PACE = 0.7;       // a bee on foot goes at this much of its flying speed
export const GLIDE_SECS = 0.45;     // coming down, or going up
export const NET_WIDE = 62;         // a net catches bees this close to the one it's thrown at (px: a bit over a tile)
export const KNIGHT_REST = 2.2;     // after holding a bee, a knight gets its breath back
const KNIGHT_RUN = 95, KNIGHT_WALK = 34, KNIGHT_BEAT = 62, KNIGHT_ARMS = 20;
const IN_LINE = 11;                 // bees fly three across

/** Is there a way over the top on this level (a wall to fly over, or wax bridges)? */
export const overhead = (s) => Boolean(s.level.wall || s.level.comb);
export const inAir = (a) => Boolean(ANTS[a.kind].wings) && !a.walks;

/** Where a bee is: three across, gliding for a moment when it lands or takes off. */
export function beeAt(s, a) {
  const p = pointAt(s, a.d, a.route ?? 0), rt = s.path.routes[a.route ?? 0];
  if (rt?.air && rt.points.length === 2) { // (a straight line: which way it really goes)
    const [from, to] = [rt.points[0], rt.points[rt.points.length - 1]], len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    p.dx = (to.x - from.x) / len; p.dy = (to.y - from.y) / len;
  }
  const side = a.tow && a.lane ? a.lane * TOW_APART : ((a.id % 3) - 1) * IN_LINE, k = a.glide ? a.glide.t / GLIDE_SECS : 0;
  return { ...p, x: p.x - p.dy * side + (a.glide?.dx ?? 0) * k, y: p.y + p.dx * side + (a.glide?.dy ?? 0) * k };
}

/** The nearest place on a route to a point: { d (along it), off (px away) }. */
export function nearestOn(rt, p) {
  let best = { d: 0, off: Infinity };
  for (let i = 1; i < rt.points.length; i++) {
    const a = rt.points[i - 1], b = rt.points[i], len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)));
    const off = Math.hypot(a.x + (b.x - a.x) * k - p.x, a.y + (b.y - a.y) * k - p.y);
    if (off < best.off) best = { d: rt.seg[i - 1] + len * k, off };
  }
  return best;
}
/** The nearest route on the ground (or in the air) to a point. */
function nearestRoute(s, p, air) {
  let best = null;
  s.path.routes.forEach((rt, route) => {
    if (Boolean(rt.air) !== air || rt.under) return;
    const q = nearestOn(rt, p);
    if (!best || q.off < best.off) best = { route, ...q };
  });
  return best;
}
/** Swap a bee between the air and the ground, from where it is now. */
function change(s, a, walks) {
  const from = antAt(s, a), to = nearestRoute(s, from, !walks && overhead(s));
  a.walks = walks;
  if (to && Boolean(s.path.routes[a.route ?? 0]?.air) !== Boolean(s.path.routes[to.route].air)) { a.route = to.route; a.d = to.d; }
  a.glide = null;
  const at = antAt(s, a);
  a.glide = { dx: from.x - at.x, dy: from.y - at.y, t: GLIDE_SECS };
}
export function land(s, a, secs) {
  if (!inAir(a)) return;
  change(s, a, secs);
  s.events.push({ type: 'landed', id: a.id });
}

/** Up it goes, if it's on foot. */
export function takeWing(s, a) { if (a.walks && !s.level.noFly) { change(s, a, 0); s.events.push({ type: 'takeOff', id: a.id }); } }
/** A bee sets off: on foot, if its wings are wet. */
export function setOff(s, a) { a.walks = s.level.noFly || a.wax > 0 || s.wave <= (s.level.dew ?? 0) ? Infinity : 0; }
/** It's got a candy: too heavy to fly with wet wings. */
export function loaded(s, a) { if (s.level.dew) land(s, a, Infinity); }
/** A bee's own clock: gliding, and when it can fly again. */
export function beeTime(s, a, h) {
  if (a.glide) { a.glide.t -= h; if (a.glide.t <= 0) a.glide = null; }
  if (!a.walks || a.walks === Infinity || a.held) return;
  a.walks = Math.max(0, a.walks - h);
  if (!a.walks) { change(s, a, 0); s.events.push({ type: 'takeOff', id: a.id }); }
}

/** Which bees a net can catch, out of these. */
export const nettable = (list) => list.filter((a) => inAir(a) && a.netted !== a.dir);
/** Throw a net at this bee, and catch whoever's flying next to it. */
export function castNet(s, t, st, target, near) {
  const p = antAt(s, target);
  const caught = near.filter((a) => gap(s, antAt(s, a), p) <= NET_WIDE).slice(0, st.catch);
  for (const a of caught) { a.netted = a.dir; land(s, a, st.down); hurtAnt(s, a, st.dmg); }
  s.events.push({ type: 'net', x: t.x, y: t.y, tx: p.x, ty: p.y, n: caught.length });
}

/** A guardhouse's knights, waiting on the nearest bit of path. */
export function post(s, t) {
  const at = nearestRoute(s, t, false);
  t.post = at && at.off <= towerStats('guard', t.level).range ? at : null;
  t.knights = [0, 1].map((i) => ({ i, t: i * Math.PI, foe: null, hold: 0, rest: 0, cool: 0, met: new Set(), ...beat(s, t, i * Math.PI, i) }));
}
/** Where a knight's patrol takes it. */
function beat(s, t, phase, i) {
  if (!t.post) return { x: t.x + (i ? 14 : -14), y: t.y + 20 };
  const L = s.path.routes[t.post.route].length;
  const { x, y } = pointAt(s, Math.max(TILE, Math.min(L - TILE, t.post.d + (i ? 1 : -1) * KNIGHT_BEAT * 0.6 + Math.sin(phase) * KNIGHT_BEAT * 0.5)), t.post.route);
  return { x, y };
}
function go(k, to, len) {
  const dx = to.x - k.x, dy = to.y - k.y, d = Math.hypot(dx, dy);
  if (d > 0.5) k.face = Math.atan2(dy, dx);
  const m = d <= len ? 1 : len / d;
  k.x += dx * m; k.y += dy * m;
}
const canStop = (s, a) => !ANTS[a.kind].fly && !ANTS[a.kind].boss && a.kind !== 'queen' && !ANTS[a.kind].hop && !(a.balloon > 0) && !aloft(a) && !isUnder(s, a)
  && a.d > TILE * 0.6 && a.d < routeLength(s, a) - TILE * 0.6;

/** Every knight's turn. Whoever is being held this moment has held set. */
export function knights(s, h) {
  for (const a of s.ants) a.held = false;
  for (const t of s.towers) {
    if (t.kind !== 'guard') continue;
    if (!t.knights) post(s, t);
    const st = towerStats('guard', t.level);
    for (const k of t.knights) {
      k.cool -= h;
      if (k.foe != null) {
        const a = s.ants.find((o) => o.id === k.foe), p = a && antAt(s, a);
        k.hold -= h;
        if (!a || !canStop(s, a) || k.hold <= 0 || Math.hypot(p.x - k.x, p.y - k.y) > KNIGHT_ARMS * 2) { k.foe = null; k.rest = a ? KNIGHT_REST : 0.3; continue; }
        a.held = true;
        k.face = Math.atan2(p.y - k.y, p.x - k.x);
        if (k.cool <= 0) { k.cool = st.every; s.events.push({ type: 'clash', x: (p.x + k.x) / 2, y: (p.y + k.y) / 2 }); hurtAnt(s, a, st.dmg); }
        continue;
      }
      if (k.rest > 0) { k.rest -= h; continue; }
      let foe = null, near = Infinity;
      for (const a of s.ants) {
        if (a.held || !canStop(s, a) || k.met.has(`${a.id}:${a.dir}`)) continue;
        const p = antAt(s, a);
        if (gap(s, p, t) > st.range) continue;
        const d = Math.hypot(p.x - k.x, p.y - k.y);
        if (d < near) { near = d; foe = { a, p }; }
      }
      if (!foe) { k.t += h * 1.1; go(k, beat(s, t, k.t, k.i), KNIGHT_WALK * h); continue; }
      go(k, foe.p, KNIGHT_RUN * h);
      if (near <= KNIGHT_ARMS) { k.foe = foe.a.id; k.hold = st.hold; k.met.add(`${foe.a.id}:${foe.a.dir}`); foe.a.held = true; }
    }
  }
}

// ---- The Lullaby Boombox ---------------------------------------------------------------------------
const CONE = 0.95; // how far to each side it plays (radians)

/** Every boombox's turn: who can hear it (lull: how much of their speed they keep), and who nods off. */
export function lullabies(s, h) {
  for (const a of s.ants) { a.lull = 1; if (a.nap) a.nap = Math.max(0, a.nap - h); }
  for (const t of s.towers) {
    if (t.kind !== 'boombox') continue;
    const st = towerStats('boombox', t.level);
    t.cool -= h;
    const near = s.ants.filter((a) => !isUnder(s, a)).map((a) => ({ a, way: delta(s, t, antAt(s, a)) })).filter((q) => Math.hypot(q.way.dx, q.way.dy) <= st.range);
    t.playing = near.length > 0;
    if (!near.length) continue;
    // It turns to face whoever's closest, and stays on them.
    const front = near.reduce((p, q) => (Math.hypot(q.way.dx, q.way.dy) < Math.hypot(p.way.dx, p.way.dy) ? q : p));
    t.aim = Math.atan2(front.way.dy, front.way.dx);
    const heard = near.filter((q) => Math.cos(Math.atan2(q.way.dy, q.way.dx) - t.aim) >= Math.cos(CONE)).map((q) => q.a);
    for (const a of heard) a.lull = Math.min(a.lull, ANTS[a.kind].boss ? 0.8 : st.slow);
    if (t.cool > 0) continue;
    const sleepy = heard.find((a) => !ANTS[a.kind].boss && a.kind !== 'queen' && !a.held && !a.nap && a.napped !== a.dir);
    if (!sleepy) continue;
    t.cool = st.every;
    sleepy.napped = sleepy.dir;
    sleepy.nap = st.nap;
    if (inAir(sleepy)) land(s, sleepy, st.nap + 1);
    const p = antAt(s, sleepy);
    s.events.push({ type: 'nap', id: sleepy.id, x: p.x, y: p.y });
  }
}

// ---- Judge Hornet ------------------------------------------------------------------------------------
export const GAVEL_EVERY = 9, GAVEL_SECS = 1.5, STAMPS = 5;

export const inSession = (s) => s.ants.some((a) => a.stamping);
/** The judge's turn: walk, stop, bang, stamp. */
export function judges(s, h) {
  for (const a of s.ants) {
    if (a.kind !== 'judge') continue;
    const was = a.stamping;
    a.gavel = (a.gavel ?? GAVEL_EVERY * 0.55) + h;
    a.stamping = a.gavel % GAVEL_EVERY > GAVEL_EVERY - GAVEL_SECS;
    if (a.stamping && !was) stamp(s);
  }
}
/** Stamp a free bit of grass near the path, picked at random. */
function stamp(s) {
  s.stamps ??= [];
  if (s.stamps.length >= STAMPS) return;
  const free = [];
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    if (canBuildHere(s, c, r) && s.path.cells.some(([x, y]) => Math.abs(x - c) <= 1 && Math.abs(y - r) <= 1)) free.push([c, r]);
  }
  if (free.length < 12) return; // (always plenty of room left)
  const [c, r] = free[Math.floor(s.pickRoute() * free.length)];
  s.stamps.push([c, r]);
  s.rocks.add(`${c},${r}`);
  s.events.push({ type: 'stamp', x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
}
/** Every stamp rubs off. */
export function pardon(s) {
  if (!s.stamps?.length) return;
  for (const p of s.stamps) s.rocks.delete(p.join());
  s.stamps = [];
  s.events.push({ type: 'pardon' });
}
