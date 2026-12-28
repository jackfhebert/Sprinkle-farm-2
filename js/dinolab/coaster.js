// Dino Dash: the roller coaster's rules (no DOM). The dino rides a cookie
// cart on a track that can loop right over itself, so the track here is a
// curve measured along its own length, not a height for each x like the
// other levels (round.js, which hands its coaster levels over to us).
//
// The cart has no engine: racing down makes it faster, climbing makes it
// slower, and rubbing takes a little all the way along. Tap to hop off the
// rails (not in a loop: the rails hold on). Too slow for a hill? It rolls
// back, and gets a push that's sure to be enough. Nothing here costs a heart.
//
// Units: px and seconds, h is up. d is how far along the track the cart is.

/** Much gentler than the runner's gravity, so there's room for big hills. */
export const COASTER_G = 900;
/** Rubbing: this much slowing (px/s/s), whatever the speed. */
export const RUB = 8;
export const START_V = 240;
export const HOP_V = 480;
/** Too slow to hop, below this. */
export const HOP_MIN = 60;
/** How far the middle of the cart is off the rails, and how far it reaches for candy. */
export const CART_MID = 34, CART_REACH = 50;
/** Coming up to a loop (this many seconds away): no hops, and down you come. */
export const LOOP_NEAR = 0.35;
const SAMPLE = 6;            // the curve is made of points this far apart
const SUB = 1 / 240;         // small steps inside each step, so slow frames ride the same
const TAU = Math.PI * 2;
const smooth = (k) => k * k * (3 - 2 * k);

/**
 * Level 66's track. Pieces, end to end: { flat }, { up / down, over } (a
 * slope that high, that long) and { loop } (its radius). row: candy along
 * the rails; hop: an arc of candy to hop for, starting this far along the
 * piece (0 to 1); egg: a golden egg over the arc.
 */
export const COOKIE_CART = Object.freeze({
  start: 560,
  pieces: [
    { flat: 500 }, { down: 560, over: 1300, row: true }, { flat: 260 },
    { up: 380, over: 900 }, { flat: 140, row: true }, { down: 380, over: 900 },
    { flat: 1000, hop: 0.12 },
    { up: 200, over: 700, row: true }, { down: 200, over: 700 },
    { up: 160, over: 600 }, { flat: 260, hop: 0.3, egg: true }, { down: 160, over: 600 },
    { flat: 1300, hop: 0.4 },
    { up: 390, over: 1100 }, { flat: 160, row: true }, { down: 390, over: 1000 },
    { flat: 600 }, { loop: 160, row: true }, { flat: 500 },
    { up: 150, over: 600 }, { down: 150, over: 600 },
    { flat: 1000, hop: 0.12 },
    { up: 240, over: 700 }, { flat: 700, row: true },
  ],
});

/** Lay the pieces end to end: a curve of points { x, h, a (angle), d }, and what's along it. */
export function buildTrack({ start, pieces }) {
  const pts = [{ x: 0, h: start, a: 0, d: 0 }];
  const loops = [], marks = [];
  let turns = 0; // whole turns so far: the angle keeps counting up through a loop
  const add = (x, h, a) => {
    const p = pts[pts.length - 1];
    pts.push({ x, h, a, d: p.d + Math.hypot(x - p.x, h - p.h) });
  };
  for (const p of pieces) {
    const { x, h, d } = pts[pts.length - 1];
    if (p.loop) {
      const r = p.loop, shift = r * 0.9, n = Math.ceil((TAU * r) / SAMPLE);
      for (let i = 1; i <= n; i++) {
        const q = (i / n) * TAU;
        add(x + r * Math.sin(q) + (shift * q) / TAU, h + r * (1 - Math.cos(q)),
          turns * TAU + unwind(Math.atan2(r * Math.sin(q), r * Math.cos(q) + shift / TAU), q));
      }
      turns++;
      loops.push({ d0: d, d1: pts[pts.length - 1].d, x0: x, x1: x + shift, r, h });
    } else {
      const len = p.flat ?? p.over, rise = p.up ?? -(p.down ?? 0), n = Math.ceil(len / SAMPLE);
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        add(x + len * k, h + rise * smooth(k), turns * TAU + Math.atan((rise * 6 * k * (1 - k)) / len));
      }
    }
    marks.push({ ...p, d0: d, d1: pts[pts.length - 1].d });
  }
  const last = pts[pts.length - 1];
  return {
    pts, loops, marks, length: last.d, endX: last.x,
    low: Math.min(...pts.map((p) => p.h)),
    // The points outside the loops, where there's just one height for each x.
    floor: pts.filter((p) => !loops.some((l) => p.d > l.d0 && p.d < l.d1)),
  };
}
/** The angle a, plus whole turns, nearest to q. */
function unwind(a, q) { return a + TAU * Math.round((q - a) / TAU); }

const between = (list, key, v) => {
  let lo = 0, hi = list.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m][key] <= v) lo = m; else hi = m; }
  const a = list[lo], b = list[hi];
  const k = Math.max(0, Math.min(1, (v - a[key]) / (b[key] - a[key] || 1)));
  return { x: a.x + (b.x - a.x) * k, h: a.h + (b.h - a.h) * k, a: a.a + (b.a - a.a) * k, d: a.d + (b.d - a.d) * k };
};
/** The point this far along the track. */
export const trackAt = (T, d) => between(T.pts, 'd', d);
/** The rails under x (a loop counts as its bottom). */
export const floorAt = (T, x) => between(T.floor, 'x', x);
export const loopAt = (T, d) => T.loops.find((l) => d > l.d0 && d < l.d1) ?? null;

/** How long a level's track is from left to right (where the flag is). */
export const FLAG_BACK = 240; // the flag is this far before the very end
export const coasterLength = (def) => Math.round(buildTrack(def).endX - FLAG_BACK);

export function newCoaster(index, level) {
  const T = buildTrack(level.coaster);
  const s = {
    index, level, endless: false, coaster: true, track: T,
    d: 0, v: START_V, x: 0, h: T.pts[0].h, vx: 0, vy: 0, a: 0, tilt: 0, air: false, duck: false,
    energy0: 0, rolled: false, stillT: 0, pushes: 0, loops: 0, topSpeed: 0,
    speed: START_V, hearts: 3, bumps: 0, stomps: 0, pillows: 0,
    got: 0, total: 0, golden: 0, candies: [], hops: [], hopAt: 0,
    // (The runner's things: none of them on a coaster.)
    obstacles: [], land: [], bridges: [], bubbles: [], currents: [],
    phase: 'run', t: 0, events: [],
  };
  const candy = (x, h, gold = false) => { if (x > level.length - 40) return; const value = gold ? 5 : 1; s.candies.push({ x, h, gold, value, got: false }); s.total += value; };
  // How fast a cart that just rolls is going, this far along.
  const coast = (d) => Math.sqrt(Math.max(0, START_V ** 2 + 2 * COASTER_G * (T.pts[0].h - trackAt(T, d).h) - 2 * RUB * d));
  for (const m of T.marks) {
    if (m.row) {
      const n = Math.max(2, Math.round((m.d1 - m.d0) / 130));
      for (let i = 0; i < n; i++) {
        const p = trackAt(T, m.d0 + ((i + 0.5) / n) * (m.d1 - m.d0));
        candy(p.x - Math.sin(p.a) * CART_MID, p.h + Math.cos(p.a) * CART_MID);
      }
    }
    if (m.hop != null) {
      const d = m.d0 + m.hop * (m.d1 - m.d0), p = trackAt(T, d), v = coast(d);
      s.hops.push(d);
      for (const q of [0.29, 0.41, 0.53, 0.65, 0.77]) candy(p.x + v * q, p.h + CART_MID + HOP_V * q - (COASTER_G * q * q) / 2);
      if (m.egg) candy(p.x + v * 0.53, p.h + CART_MID + 168, true);
    }
  }
  // The very top of the gauges: the most energy a level starts with, and a hop.
  s.cap = START_V ** 2 / 2 + COASTER_G * (T.pts[0].h - T.low) + HOP_V ** 2 / 2;
  return s;
}

const ev = (s, type, extra = {}) => s.events.push({ type, x: s.x, h: s.h, ...extra });

/** The two energies now (per bit of cart), measured from the lowest rails. */
export function energy(s) {
  const kinetic = (s.air ? s.vx ** 2 + s.vy ** 2 : s.v ** 2) / 2;
  const potential = COASTER_G * (s.h - s.track.low);
  return { kinetic, potential, total: kinetic + potential };
}
/** The same for the gauges: 0 to 1, all on one scale. */
export function gauges(s) {
  const e = energy(s), f = (v) => Math.max(0, Math.min(1, v / s.cap));
  return { kinetic: f(e.kinetic), potential: f(e.potential), total: f(e.total) };
}

/** The next loop, if the cart's nearly there. */
const loopNear = (s, vx) => s.track.loops.find((l) => l.x0 >= s.x && l.x0 - s.x < vx * LOOP_NEAR && !(s.d > l.d0));

/** Tap: hop off the rails. (Not in a loop or just before one, or rolling back.) */
export function hopCart(s) {
  if (s.phase !== 'run' || s.air || s.v < HOP_MIN) return false;
  if (loopAt(s.track, s.d) || loopNear(s, s.v)) return false;
  const p = trackAt(s.track, s.d);
  s.energy0 = energy(s).total;
  s.vx = s.v * Math.cos(p.a); s.vy = s.v * Math.sin(p.a) + HOP_V;
  s.air = true;
  ev(s, 'jump');
  return true;
}

/** Back on the rails at a point, with just the energy it had before the hop: a hop never costs speed, or gains any. */
function touchDown(s, p) {
  s.v = Math.sqrt(Math.max(0, 2 * (s.energy0 - COASTER_G * (p.h - s.track.low))));
  s.air = false; s.d = p.d; s.x = p.x; s.h = p.h; s.vx = 0; s.vy = 0;
  s.tilt = s.a - p.a; s.a = p.a;
  ev(s, 'land');
}

/** A push that's sure to be enough for everything still ahead. */
function push(s) {
  let need = 0;
  for (const p of s.track.pts) if (p.d > s.d) need = Math.max(need, 2 * (COASTER_G * (p.h - s.h) + RUB * (p.d - s.d)));
  s.v = Math.max(s.v, Math.sqrt(need + START_V ** 2));
  s.rolled = false; s.stillT = 0; s.pushes++;
  ev(s, 'push');
}

function ride(s, dt) {
  const T = s.track;
  const pull = (d) => -COASTER_G * Math.sin(trackAt(T, d).a);
  const was = s.d;
  s.v += (pull(s.d) * dt) / 2;
  s.d = Math.max(0, Math.min(T.length, s.d + s.v * dt));
  s.v += (pull(s.d) * dt) / 2;
  s.v -= Math.sign(s.v) * Math.min(Math.abs(s.v), RUB * dt);
  if (s.d <= 0 && s.v < 0) s.v = 0;
  const p = trackAt(T, s.d);
  s.x = p.x; s.h = p.h; s.a = p.a;
  for (const l of T.loops) {
    if (was <= l.d0 && s.d > l.d0) ev(s, 'loopIn');
    if (was < l.d1 && s.d >= l.d1) { s.loops++; ev(s, 'loopOut'); }
  }
  // Too slow: back it rolls, then a push once it's rolling forwards again.
  // (The same if it comes to rest somewhere flat.)
  if (s.v < 0 && !s.rolled) { s.rolled = true; ev(s, 'rollback'); }
  s.stillT = Math.abs(s.v) < 8 ? s.stillT + dt : 0;
  if ((s.rolled && s.v >= 0) || s.stillT > 0.3) push(s);
}

function fly(s, dt) {
  const T = s.track;
  // The rails before a loop pull the cart down onto them, in time to go round.
  const g = COASTER_G * (loopNear(s, s.vx) ? 6 : 1);
  s.h += s.vy * dt - (g * dt * dt) / 2;
  s.vy -= g * dt;
  s.x += s.vx * dt;
  const l = T.loops.find((q) => s.d <= q.d0 && s.x >= q.x0);
  const p = l ? trackAt(T, l.d0) : floorAt(T, s.x);
  if (l || s.h <= p.h) { touchDown(s, p); return; }
  s.d = p.d;
  // Tip gently the way it's flying.
  const way = unwind(Math.atan2(s.vy, s.vx) * 0.6, p.a);
  s.a += (way - s.a) * Math.min(1, dt * 6);
}

/** The middle of the cart. */
export const cartMid = (s) => ({ x: s.x - Math.sin(s.a) * CART_MID, h: s.h + Math.cos(s.a) * CART_MID });

export function stepCoaster(s, dt) {
  if (s.phase !== 'run') return;
  const n = Math.max(1, Math.ceil(dt / SUB - 1e-6)), q = dt / n;
  for (let i = 0; i < n; i++) {
    s.t += q;
    s.tilt *= Math.exp(-q * 12);
    if (s.air) fly(s, q); else ride(s, q);
    const m = cartMid(s);
    for (const c of s.candies) {
      if (c.got || Math.abs(c.x - m.x) > CART_REACH || Math.hypot(c.x - m.x, c.h - m.h) > CART_REACH) continue;
      c.got = true; s.got += c.value;
      if (c.gold) s.golden++;
      ev(s, c.gold ? 'golden' : 'candy', { cx: c.x, ch: c.h });
    }
    s.speed = s.air ? Math.hypot(s.vx, s.vy) : Math.abs(s.v);
    s.topSpeed = Math.max(s.topSpeed, s.speed);
    if (s.x >= s.level.length) { s.phase = 'won'; ev(s, 'finish'); return; }
  }
}

/** Where the camera wants to look: with the cart, but steady in a loop, and not up and down with every hop. */
export function lookAt(s) {
  const l = !s.air && loopAt(s.track, s.d);
  if (l) return { x: l.x0 + ((l.x1 - l.x0) * (s.d - l.d0)) / (l.d1 - l.d0), h: l.h + (s.h - l.h) / 2 };
  if (s.air) return { x: s.x, h: (s.h + floorAt(s.track, s.x).h) / 2 };
  return { x: s.x, h: s.h };
}

/** The robot player: hops for each arc of candy. */
export function autoCoaster(s) {
  while (s.hopAt < s.hops.length && s.d >= s.hops[s.hopAt]) { hopCart(s); s.hopAt++; }
}
