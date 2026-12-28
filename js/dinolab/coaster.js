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
// Boost (from the fizz tank, filled by candy) and fizzy strips add energy.
// Gaps in the track have to be hopped: miss one and a bubble carries the cart
// back to the last flag, which sets it off again; the third time, the bubble
// carries it over. Cannons fire it through the air to the next bit of track.
//
// Each track has its own gravity (g): on the Moon a hop floats and a boost
// lifts you high; on Jupiter it's the other way round. Some cannons you aim:
// they swing up and down, and a tap fires. Too flat or too steep falls short.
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
/** Each fizz adds this much energy (a 122 px climb here; much more on the Moon, less on Jupiter), over this long. */
export const FIZZ = 110000, FIZZ_SECS = 0.5, TANK = 3;
export const CANDY_FIZZ = 1 / 8; // a candy fills this much of a bubble
/** Just off the end of the track, there's still this long to hop. */
export const COYOTE = 0.13;
/** Fall this far below a gap's edge, and it's a miss. After this many misses at one gap, the bubble carries you over. */
export const MISS_DROP = 170, MISSES = 3;
export const BUBBLE_SECS = 1.1, COUNTDOWN = 1.2;
/** A cannon you aim: it swings between these angles, up and down again in this long; left alone for three swings, it fires itself. */
export const AIM_LOW = (12 * Math.PI) / 180, AIM_HIGH = (80 * Math.PI) / 180, AIM_SWING = 4;
/** Gravity on the Moon and on Jupiter (not to scale, but the right way round). */
export const MOON_G = 330, JUPITER_G = 1700;
const PULL = 5400;           // how hard the rails before a loop pull the cart down
const LIP_HOP = 0.22;        // the robot hops this many seconds before a gap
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

/** The rest of the coaster. More pieces: { gap } (seconds wide, at a good speed) and { cannon, secs } (up / down: where the far side is), and
 * boost, strip, flag: how far along a piece a boost is meant, a fizzy strip or a checkpoint flag is. */
const hill = (h, over = h * 2.6, top = {}, f = 140) => [{ up: h, over }, { flat: f, ...top }, { down: h, over }];
export const TRACKS = Object.freeze({
  loops: { start: 640, pieces: [
    { flat: 420, row: true }, { down: 300, over: 800 }, { flat: 500 }, { loop: 110, row: true }, { flat: 1000, hop: 0.3 },
    ...hill(200, 600, { row: true }), { down: 340, over: 900, row: true }, { flat: 500 }, { loop: 170, row: true }, { flat: 1100, hop: 0.3 },
    ...hill(330, 850, { hop: 0.3, egg: true }, 260), { flat: 1000 }, { loop: 205, row: true }, { flat: 1000, hop: 0.3 },
    ...hill(180, 600), { flat: 900, hop: 0.2 }, { up: 200, over: 650 }, { flat: 700, row: true },
  ] },
  fizz: { start: 420, pieces: [
    { flat: 420, row: true }, { down: 420, over: 1050, row: true }, { flat: 1100, hop: 0.15, flag: 0.95 },
    { flat: 500, boost: 0.6 }, ...hill(470, 1200, { row: true }), { flat: 1200, hop: 0.15 },
    ...hill(180, 550, { row: true }), { flat: 900, strip: 0.3, flag: 0.15 }, ...hill(330, 850, { hop: 0.3, egg: true }, 260), { flat: 900, row: true },
    { flat: 600, boost: 0.1 }, { loop: 215, row: true }, { flat: 1100, hop: 0.3, flag: 0.95 },
    { flat: 500, boost: 0.5 }, { up: 715, over: 1650 }, { flat: 700, row: true },
  ] },
  lollipops: { start: 560, pieces: [
    { flat: 420, row: true }, { down: 560, over: 1300, row: true }, { flat: 600 }, { loop: 130, row: true }, { flat: 260 }, { loop: 160, row: true },
    { flat: 1500, hop: 0.3, flag: 0.8, boost: 0.92 }, ...hill(590, 1400, { row: true }), { flat: 800 },
    { loop: 120, row: true }, { flat: 220 }, { loop: 170, row: true }, { flat: 220 }, { loop: 215, row: true },
    { flat: 1400, hop: 0.35, flag: 0.95 }, ...hill(260, 700, { hop: 0.3, egg: true }, 260), { flat: 900, flag: 0.5 },
    { flat: 300, boost: 0.3 }, ...hill(635, 1450, { row: true }), { flat: 700 }, { loop: 215, row: true }, { flat: 1000, hop: 0.3 }, { up: 200, over: 600 }, { flat: 650, row: true },
  ] },
  gaps: { start: 460, pieces: [
    { flat: 420, row: true }, { down: 300, over: 850, row: true }, { flat: 1000, flag: 0.25 }, { gap: 0.36 }, { flat: 1300, row: true },
    ...hill(150, 500), { flat: 1200, flag: 0.3 }, { gap: 0.42 }, { flat: 1300, row: true },
    { down: 160, over: 500 }, { flat: 1100, flag: 0.2 }, { gap: 0.45, egg: true }, { flat: 1400, strip: 0.75 },
    ...hill(260, 700, { row: true }), { flat: 1200, flag: 0.3 }, { gap: 0.5 }, { flat: 1500, boost: 0.8 }, { up: 520, over: 1300 }, { flat: 700, row: true },
  ] },
  drop: { start: 520, pieces: [
    { flat: 420, row: true }, { down: 260, over: 700 }, { flat: 1000, flag: 0.2 }, { gap: 0.42 }, { flat: 1200, row: true },
    { flat: 500, boost: 0.5 }, { up: 280, over: 750 }, { flat: 300, row: true }, { down: 540, over: 1200, row: true }, { flat: 1100, flag: 0.15 }, { gap: 0.52 }, { flat: 1500, row: true },
    { flat: 500, boost: 0.4 }, { up: 620, over: 1450 }, { flat: 300, row: true }, { down: 620, over: 1350, row: true }, { flat: 1100, flag: 0.15 }, { gap: 0.56, egg: true }, { flat: 1500, hop: 0.6 },
    { up: 260, over: 700 }, { flat: 700, row: true },
  ] },
  leap: { start: 560, pieces: [
    { flat: 420, row: true }, { down: 560, over: 1300, row: true }, { flat: 900, flag: 0.3 }, { loop: 150, row: true }, { flat: 800 }, { gap: 0.46 }, { flat: 1600, row: true, boost: 0.85 },
    ...hill(580, 1400, { row: true }), { flat: 1000, flag: 0.5 }, { loop: 180, row: true }, { flat: 800 }, { gap: 0.48, egg: true }, { flat: 1500 },
    ...hill(420, 1000, { row: true }), { flat: 900, flag: 0.4 }, { loop: 190, row: true }, { flat: 700, boost: 0.5 }, { up: 585, over: 1400 }, { flat: 200, row: true }, { down: 335, over: 850 }, { flat: 1000, flag: 0.15 }, { gap: 0.52 }, { flat: 1500 }, { flat: 700, row: true },
  ] },
  cannon: { start: 300, pieces: [
    { flat: 420, row: true }, { down: 300, over: 800, row: true }, { flat: 1000, hop: 0.12, egg: true }, { flat: 260, flag: 0.2 },
    { cannon: 1300, up: 300, secs: 1.9 }, { down: 100, over: 400 }, { flat: 900, row: true }, { down: 200, over: 600 }, { flat: 1300, flag: 0.3 },
    { gap: 0.45 }, { flat: 1600, row: true, boost: 0.85 }, { up: 560, over: 1350 }, { flat: 400, flag: 0.3 },
    { cannon: 1700, up: 60, secs: 2 }, { down: 620, over: 1400, row: true }, { flat: 800 }, { loop: 190, row: true }, { flat: 1200, hop: 0.3 }, { flat: 260, flag: 0.2 },
    { cannon: 2000, up: 200, secs: 2.4 }, { flat: 1200, row: true },
  ] },
  sky: { start: 500, pieces: [
    { flat: 500, row: true }, { cannon: 1300, up: 200, secs: 1.8 }, { down: 300, over: 800, row: true }, { flat: 1100, flag: 0.2 }, { gap: 0.48 }, { flat: 1600, row: true, boost: 0.85 }, { up: 600, over: 1400 }, { flat: 400, flag: 0.3 },
    { cannon: 1500, down: 100, secs: 1.8 }, { down: 650, over: 1450, row: true }, { flat: 700, flag: 0.5 }, { loop: 180, row: true }, { flat: 850 }, { gap: 0.5, egg: true }, { flat: 1500, row: true }, { flat: 200 },
    { cannon: 1500, up: 450, secs: 2.1 }, { down: 150, over: 500 }, { flat: 1000, flag: 0.2 }, { gap: 0.52, down: 80 }, { flat: 1500, boost: 0.85 }, { up: 540, over: 1300 }, { flat: 400, flag: 0.3 },
    { cannon: 1500, up: 50, secs: 2 }, { flat: 1000, row: true },
  ] },
  moon: { g: MOON_G, start: 560, pieces: [
    { flat: 400, row: true }, { down: 560, over: 1300, row: true }, { flat: 2500, hop: 0.06, egg: true },
    ...hill(260, 800, { row: true }), { flat: 900, flag: 0.25 }, { gap: 0.42 }, { flat: 1500, row: true },
    { loop: 150, row: true }, { flat: 1000, flag: 0.4, boost: 0.7 }, ...hill(620, 1400, { row: true }), { flat: 900, flag: 0.25 }, { gap: 0.5, egg: true }, { flat: 1700, row: true },
    { up: 200, over: 650 }, { flat: 650, row: true },
  ] },
  jupiter: { g: JUPITER_G, start: 420, pieces: [
    { flat: 420, row: true }, { down: 420, over: 1050, row: true }, { flat: 1000, hop: 0.3 }, ...hill(300, 800, { hop: 0.3, egg: true }, 260), { flat: 1100, flag: 0.3 }, { gap: 0.42 }, { flat: 1100, row: true },
    { loop: 130, row: true }, { flat: 1000, flag: 0.4, boost: 0.7 }, ...hill(405, 1000, { row: true }), { flat: 1100, flag: 0.3 }, { gap: 0.48 }, { flat: 1200, row: true },
    { loop: 170, row: true }, { flat: 1000, flag: 0.4, boost: 0.7 }, ...hill(445, 1100, { row: true }), { flat: 1100, flag: 0.3 }, { gap: 0.5, egg: true }, { flat: 1200, row: true }, { loop: 180, row: true }, { flat: 1000, hop: 0.3 }, { up: 260, over: 700 }, { flat: 700, row: true },
  ] },
  aim: { start: 300, pieces: [
    { flat: 420, row: true }, { down: 300, over: 800, row: true }, { flat: 500 },
    { cannon: 1200, aim: 1150 }, { flat: 1300, row: true }, ...hill(150, 500, { row: true }), { flat: 500 },
    { cannon: 1150, aim: 1150, up: 200 }, { flat: 700, row: true }, { down: 200, over: 600 }, { loop: 130, row: true }, { flat: 700 },
    { cannon: 1330, aim: 1150 }, { flat: 1500, row: true },
  ] },
  sharp: { start: 460, pieces: [
    { flat: 420, row: true }, { down: 460, over: 1100, row: true }, { flat: 500 },
    { cannon: 850, aim: 1150, up: 400, hint: 0.4 }, { flat: 700, row: true }, { down: 100, over: 400, row: true }, { flat: 400 },
    { cannon: 1500, aim: 1150, down: 200, hint: 0.4 }, { flat: 700, row: true }, { down: 100, over: 400 }, { loop: 160, row: true }, { flat: 1000, flag: 0.2 }, { gap: 0.45 }, { flat: 1400, row: true },
    { cannon: 1250, aim: 1150, up: 100, hint: 0.4 }, { flat: 1300, row: true },
  ] },
  moonshot: { g: MOON_G, start: 480, pieces: [
    { flat: 400, row: true }, { down: 480, over: 1100, row: true }, { flat: 500 },
    { cannon: 1050, aim: 640 }, { flat: 900, row: true }, { flat: 600, flag: 0.2 }, { gap: 0.4 }, { flat: 1500, row: true },
    { cannon: 850, aim: 700, up: 400, hint: 0.5 }, { flat: 500, row: true }, { down: 400, over: 1000, row: true }, { loop: 150, row: true }, { flat: 600 },
    { cannon: 1300, aim: 700, hint: 0.5 }, { flat: 1300, row: true },
  ] },
  thunder: { start: 420, pieces: [
    { flat: 420, row: true }, { down: 420, over: 1000, row: true }, { flat: 900, strip: 0.3 }, { up: 420, over: 1000, row: true }, { flat: 300 },
    { cannon: 1100, up: 380, secs: 1.8 }, { flat: 500, row: true }, { down: 800, over: 1700, row: true }, { flat: 900, flag: 0.4 }, { loop: 260, row: true }, { flat: 1100 }, { gap: 0.5, egg: true }, { flat: 1700, row: true },
    { flat: 500, boost: 0.3 }, ...hill(975, 2100, { row: true }), { flat: 900, flag: 0.4 }, { loop: 220, row: true }, { flat: 300 }, { loop: 270, row: true }, { flat: 1000 }, { gap: 0.52 }, { flat: 1600, row: true }, { flat: 200, flag: 0.3 },
    { cannon: 1900, up: 500, secs: 2.4 }, { flat: 1100, row: true },
  ] },
});

/**
 * Lay the pieces end to end: a curve of points { x, h, a (angle), d }, and
 * what's along it. As it goes it keeps the energy a good ride has left
 * (plan), so candy arcs, flags and pushes all know a good speed.
 */
export function buildTrack({ start, pieces, g = COASTER_G }) {
  const pts = [{ x: 0, h: start, a: 0, d: 0 }];
  const T = { g, slow: COASTER_G / g, pts, loops: [], marks: [], gaps: [], cannons: [], flags: [], strips: [], boosts: [], plan: [{ d: 0, e: START_V ** 2 / 2 + g * start }] };
  let turns = 0; // whole turns so far: the angle keeps counting up through a loop
  const add = (x, h, a, hole = false) => {
    const p = pts[pts.length - 1];
    pts.push({ x, h, a, d: p.d + Math.hypot(x - p.x, h - p.h), ...(hole ? { hole } : null) });
  };
  const more = (d, e) => T.plan.push({ d, e: planAt(T, d) + e });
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
      T.loops.push({ d0: d, d1: pts[pts.length - 1].d, x0: x, x1: x + shift, r, h });
    } else if (p.gap || p.cannon) {
      const w = p.gap ? Math.round(p.gap * T.slow * planV(T, d)) : p.cannon, rise = p.up ?? -(p.down ?? 0);
      add(x + w, h + rise, turns * TAU, true);
      const hole = { d0: d, d1: pts[pts.length - 1].d, x0: x, x1: x + w, h0: h, h1: h + rise };
      if (p.gap) T.gaps.push(hole);
      else {
        // Fired so that it comes down just on the next bit of track.
        // (One you aim is always as strong: only the angle changes. best is the middle of the angles that make it.)
        const aim = p.aim ? aimFor(p.aim, w, rise, g) : null;
        const vx = aim ? p.aim * Math.cos(aim.best) : w / p.secs, secs = w / vx;
        const vy = aim ? p.aim * Math.sin(aim.best) : rise / secs + (g * secs) / 2;
        T.cannons.push({ ...hole, secs, vx, vy, aim, power: p.aim, hint: p.hint ?? 1 });
        T.plan.push({ d, e: (vx * vx + vy * vy) / 2 + T.g * h });
        T.plan.push({ d: hole.d1, e: (vx * vx) / 2 + T.g * hole.h1 });
      }
    } else {
      const len = p.flat ?? p.over, rise = p.up ?? -(p.down ?? 0), n = Math.ceil(len / SAMPLE);
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        add(x + len * k, h + rise * smooth(k), turns * TAU + Math.atan((rise * 6 * k * (1 - k)) / len));
      }
    }
    const d1 = pts[pts.length - 1].d, along = (k) => d + k * (d1 - d);
    if (p.boost != null) { T.boosts.push(along(p.boost)); more(along(p.boost), FIZZ); }
    if (p.strip != null) { T.strips.push({ d: along(p.strip), len: 200 }); more(along(p.strip), FIZZ); }
    if (p.flag != null) T.flags.push(along(p.flag));
    T.marks.push({ ...p, d0: d, d1 });
  }
  // The tops still to climb: hills, and the insides of loops.
  T.tops = T.marks.filter((m) => m.loop || (m.up && !m.gap && !m.cannon)).map((m) => {
    const d = m.loop ? (m.d0 + m.d1) / 2 : m.d1;
    return { d, h: trackAt(T, d).h };
  });
  const last = pts[pts.length - 1];
  T.length = last.d; T.endX = last.x;
  T.low = Math.min(...pts.map((p) => p.h));
  // The points outside the loops, where there's just one height for each x.
  T.floor = pts.filter((p) => !T.loops.some((l) => p.d > l.d0 && p.d < l.d1));
  return T;
}
/** Which angles carry a shot this fast over a gap w wide, to a far side this much higher: { from, to, best }. */
function aimFor(v, w, rise, g) {
  let from = null, to = null;
  for (let a = AIM_LOW; a <= AIM_HIGH; a += 0.004) {
    const secs = w / (v * Math.cos(a));
    if (v * Math.sin(a) * secs - (g * secs * secs) / 2 < rise) continue;
    from ??= a; to = a;
  }
  return { from, to, best: (from + to) / 2 };
}
/** Where a cannon you aim is pointing, this long after the cart gets in: it swings slowly up and down. */
export const aimAngle = (secs) => AIM_LOW + (AIM_HIGH - AIM_LOW) * (0.5 - 0.5 * Math.cos((TAU * secs) / AIM_SWING));
/** The energy (from h = 0) a good ride has left, this far along; and its speed. */
function planAt(T, d) {
  let q = T.plan[0];
  for (const p of T.plan) if (p.d <= d) q = p;
  return q.e - RUB * (d - q.d);
}
export const planV = (T, d) => Math.sqrt(Math.max(0, 2 * (planAt(T, d) - T.g * trackAt(T, d).h)));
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

/** The gap (or cannon's flight) under x, if there is one. */
export const holeAt = (T, x) => T.gaps.find((g) => x > g.x0 && x < g.x1) ?? T.cannons.find((g) => x > g.x0 && x < g.x1) ?? null;

/** How long a level's track is from left to right (where the flag is). */
export const FLAG_BACK = 240; // the flag is this far before the very end
export const coasterLength = (def) => Math.round(buildTrack(def).endX - FLAG_BACK);

export function newCoaster(index, level) {
  const T = buildTrack(level.coaster);
  const s = {
    index, level, endless: false, coaster: true, track: T,
    d: 0, v: START_V, x: 0, h: T.pts[0].h, vx: 0, vy: 0, a: 0, tilt: 0, air: false, duck: false,
    energy0: 0, heat: 0, rolled: false, rolls: 0, far: 0, stillT: 0, pushes: 0, loops: 0, topSpeed: 0,
    boost: !!level.boost, fizz: level.boost ? 1 : 0, boostT: 0, boosts: 0, strip: 0, // (Boost, if the level has it)
    flags: 0, misses: 0, missed: T.gaps.map(() => 0), offT: 9, gap: null,             // flags passed; the gap it's over
    wait: null, shot: null, aimed: null, bubble: null, aimMisses: {},                                          // in a cannon; fired; in a bubble
    speed: START_V, hearts: 3, bumps: 0, stomps: 0, pillows: 0,
    got: 0, total: 0, golden: 0, candies: [], hops: [], hopAt: 0, boostAt: 0,
    // (The runner's things: none of them on a coaster.)
    obstacles: [], land: [], bridges: [], bubbles: [], currents: [],
    phase: 'run', t: 0, events: [],
  };
  const candy = (x, h, gold = false) => { if (x > level.length - 40) return; const value = gold ? 5 : 1; s.candies.push({ x, h, gold, value, got: false }); s.total += value; };
  const arc = (d, qs) => { const p = trackAt(T, d), v = planV(T, d); for (const k of qs) { const q = k * T.slow; candy(p.x + v * q, p.h + CART_MID + HOP_V * q - (T.g * q * q) / 2); } return [p, v]; };
  for (const m of T.marks) {
    if (m.row) {
      const n = Math.max(2, Math.round((m.d1 - m.d0) / 130));
      for (let i = 0; i < n; i++) {
        const p = trackAt(T, m.d0 + ((i + 0.5) / n) * (m.d1 - m.d0));
        candy(p.x - Math.sin(p.a) * CART_MID, p.h + Math.cos(p.a) * CART_MID);
      }
    }
    if (m.hop != null) {
      const d = m.d0 + m.hop * (m.d1 - m.d0);
      s.hops.push(d);
      const [p, v] = arc(d, [0.29, 0.41, 0.53, 0.65, 0.77]);
      if (m.egg) candy(p.x + v * 0.53 * T.slow, p.h + CART_MID + HOP_V ** 2 / (2 * T.g) + 40, true);
    }
    if (m.gap) {
      // An arc of candy over the gap shows where to hop.
      const d = m.d0 - planV(T, m.d0) * LIP_HOP * T.slow;
      s.hops.push(d);
      const [p, v] = arc(d, [0.3, 0.43, 0.56, 0.69]);
      if (m.egg) candy(p.x + v * 0.53 * T.slow, p.h + CART_MID + HOP_V ** 2 / (2 * T.g) + 40, true);
    }
    if (m.cannon) {
      const c = T.cannons.find((q) => q.d0 === m.d0), n = Math.round(c.secs * 5);
      for (let i = 1; i < n; i++) { const q = (i / n) * c.secs; candy(c.x0 + c.vx * q, c.h0 + CART_MID + c.vy * q - (T.g * q * q) / 2); }
    }
  }
  // The very top of the gauges: the most energy a good ride ever has, and a hop (and a boost to spare).
  s.cap = Math.max(...T.plan.map((q) => q.e)) - T.g * T.low + HOP_V ** 2 / 2 + (s.boost ? FIZZ : 0);
  return s;
}

const ev = (s, type, extra = {}) => s.events.push({ type, x: s.x, h: s.h, ...extra });

/** The two energies now (per bit of cart), measured from the lowest rails. */
export function energy(s) {
  let kinetic = (s.bubble || s.wait ? 0 : s.air ? s.vx ** 2 + s.vy ** 2 : s.v ** 2) / 2;
  const potential = s.track.g * (s.h - s.track.low);
  // (Being pulled down before a loop isn't energy it gets to keep.)
  if (s.air) kinetic = Math.min(kinetic, Math.max(0, s.energy0 + HOP_V ** 2 / 2 - potential));
  return { kinetic, potential, total: kinetic + potential };
}
/** The energy it takes to get over the next hill or loop (rubbing and all), or null if a cannon comes first. */
export function hillNeeds(s) {
  const top = s.track.tops.find((p) => p.d > s.d), can = s.track.cannons.find((c) => c.d0 >= s.d);
  if (!top || s.shot || s.aimed || (can && can.d0 < top.d)) return null;
  return s.track.g * (top.h - s.track.low) + RUB * (top.d - s.d);
}
/**
 * The same for the gauges: 0 to 1, all on one scale. heat is what rubbing
 * and soft landings have taken so far; hill is what the next climb needs
 * (null if there isn't one), and enough says if there's that much.
 */
export function gauges(s) {
  const e = energy(s), need = hillNeeds(s), f = (v) => Math.max(0, Math.min(1, v / s.cap));
  return { kinetic: f(e.kinetic), potential: f(e.potential), total: f(e.total), heat: f(s.heat), hill: need == null ? null : f(need), enough: need == null || e.total >= need };
}

/** The next loop (or cannon), if the cart's nearly there. */
const loopNear = (s, vx) => [...s.track.loops, ...s.track.cannons].find((l) => l.x0 >= s.x && l.x0 - s.x < vx * LOOP_NEAR && !(s.d > l.d0));

/** Tap: hop off the rails; or fire, in a cannon you aim. (Not in a loop or just before one, or rolling back.) */
export function hopCart(s) {
  if (s.phase === 'run' && s.wait?.aim && s.wait.t > 0.35) { shoot(s, aimAngle(s.wait.t)); return true; }
  if (s.phase !== 'run' || s.wait || s.bubble || s.shot || s.aimed) return false;
  if (s.air) {
    // Just off the edge of a gap: not too late.
    if (s.offT > COYOTE) return false;
    s.offT = 9; s.h = s.gap.h0; s.vy = HOP_V;
    ev(s, 'jump');
    return true;
  }
  if (s.v < HOP_MIN || loopAt(s.track, s.d) || loopNear(s, s.v)) return false;
  leave(s, HOP_V);
  ev(s, 'jump');
  return true;
}
function leave(s, up) {
  const p = trackAt(s.track, s.d);
  s.energy0 = energy(s).total;
  s.vx = s.v * Math.cos(p.a); s.vy = s.v * Math.sin(p.a) + up;
  s.air = true; s.offT = 9;
}

/** The Boost button: a bubble of fizz from the tank, and off you go. */
export function boostCart(s) {
  if (!s.boost || s.phase !== 'run' || s.wait || s.bubble || s.shot || s.aimed || s.boostT > 0 || s.fizz < 1) return false;
  s.fizz--; s.boosts++;
  s.boostT = FIZZ_SECS;
  if (s.v < 0) { s.v = -s.v; s.rolled = false; }
  ev(s, 'boost');
  return true;
}
/** Boosting (or on a fizzy strip): a bit more energy, up to the top of the gauges. */
function fizzUp(s, dt) {
  if (s.boostT <= 0) return;
  const q = Math.min(dt, s.boostT);
  s.boostT -= dt;
  const e = Math.min((FIZZ / FIZZ_SECS) * q, Math.max(0, s.cap * 0.98 - energy(s).total));
  if (s.air) { s.vx = Math.sqrt(s.vx ** 2 + 2 * e); s.energy0 += e; } else if (s.v >= 0) s.v = Math.sqrt(s.v ** 2 + 2 * e);
}

/** Back on the rails at a point, with just the energy it had before the hop: a hop never costs speed, or gains any. */
function touchDown(s, p) {
  s.v = Math.sqrt(Math.max(0, 2 * (s.energy0 - s.track.g * (p.h - s.track.low))));
  s.air = false; s.gap = null; s.shot = null; s.aimed = null; s.offT = 9; s.d = p.d; s.x = p.x; s.h = p.h; s.vx = 0; s.vy = 0;
  s.tilt = s.a - p.a; s.a = p.a;
  ev(s, 'land');
}

/** A push that's sure to be enough for everything up to the next cannon: over the hills, and fast enough for the gaps. */
function push(s) {
  const T = s.track, end = T.cannons.find((c) => c.d0 >= s.d)?.d0 ?? T.length;
  let need = START_V ** 2;
  const want = (d, h, v) => { need = Math.max(need, v * v + 2 * (s.track.g * (h - s.h) + RUB * (d - s.d))); };
  for (const p of T.pts) if (p.d > s.d && p.d <= end) want(p.d, p.h, START_V * 0.8);
  for (const g of T.gaps) if (g.d0 >= s.d && g.d0 < end) want(g.d0, g.h0, planV(T, g.d0));
  s.v = Math.max(s.v, Math.sqrt(need));
  s.rolled = false; s.rolls = 0; s.stillT = 0; s.pushes++;
  ev(s, 'push');
}

/** Into a bubble, off to a place on the track (d), and off again at a good speed. */
function carry(s, d, over) {
  s.bubble = { x: s.x, h: s.h, d, t: 0, over };
  s.air = false; s.gap = null; s.aimed = null; s.v = 0; s.vx = 0; s.vy = 0; s.boostT = 0;
  ev(s, over ? 'bubbleOver' : 'bubbleBack');
}
function miss(s) {
  if (s.aimed) {
    // Back into the cannon, with a tip. (After a few misses, it aims itself.)
    const c = s.aimed, a = s.aimAt;
    s.misses++; s.aimMisses[c.d0] = (s.aimMisses[c.d0] ?? 0) + 1;
    carry(s, c.d0, false);
    s.bubble.cannon = c;
    ev(s, 'aimMiss', { steep: a > c.aim.best });
    return;
  }
  const i = s.track.gaps.indexOf(s.gap);
  s.misses++; s.missed[i]++;
  const over = s.missed[i] >= MISSES;
  carry(s, over ? s.gap.d1 + 40 : [0, ...s.track.flags].filter((d) => d < s.gap.d0).pop(), over);
}
function float(s, dt) {
  const B = s.bubble, p = trackAt(s.track, B.d);
  B.t = Math.min(1, B.t + dt / BUBBLE_SECS);
  const k = smooth(B.t);
  s.x = B.x + (p.x - B.x) * k;
  s.h = B.h + (p.h - B.h) * k + Math.sin(Math.PI * k) * 90;
  s.a += (p.a - s.a) * Math.min(1, dt * 8);
  if (B.t < 1) return;
  s.bubble = null;
  s.d = B.d; s.x = p.x; s.h = p.h; s.a = p.a; s.tilt = 0;
  if (B.cannon) { loadUp(s, B.cannon); return; }
  s.v = Math.max(START_V, planV(s.track, B.d));
  if (s.boost) s.fizz = Math.max(s.fizz, 1);
  s.rolled = false; s.stillT = 0;
  // (The robot has another go at whatever is ahead.)
  s.hopAt = s.hops.findIndex((d) => d > s.d); if (s.hopAt < 0) s.hopAt = s.hops.length;
  s.boostAt = s.track.boosts.findIndex((d) => d > s.d); if (s.boostAt < 0) s.boostAt = s.track.boosts.length;
  ev(s, 'go');
}
/** Fire a cannon you aim: always as hard, whatever the angle. */
function shoot(s, a) {
  const c = s.wait.cannon;
  s.wait = null; s.aimed = c; s.aimAt = a; s.air = true; s.offT = 9; s.rolls = 0;
  s.vx = c.power * Math.cos(a); s.vy = c.power * Math.sin(a);
  s.energy0 = c.power ** 2 / 2 + s.track.g * (s.h - s.track.low);
  ev(s, 'fire', { angle: Math.round((a * 180) / Math.PI) });
}
/** In the cannon: 3, 2, 1... (or, in one you aim, swinging up and down until you tap) */
function countdown(s, dt) {
  if (s.wait.aim) {
    s.wait.t += dt;
    if (s.wait.t > AIM_SWING * 3) shoot(s, s.wait.cannon.aim.best);
    return;
  }
  const W = s.wait, was = Math.ceil(W.t / (COUNTDOWN / 3));
  W.t -= dt;
  const n = Math.ceil(W.t / (COUNTDOWN / 3));
  if (n !== was && n > 0) ev(s, 'count', { n });
  if (W.t > 0) return;
  const c = W.cannon;
  s.wait = null; s.shot = c; s.air = true; s.rolls = 0;
  s.vx = c.vx; s.vy = c.vy;
  s.energy0 = (c.vx ** 2 + c.vy ** 2) / 2 + s.track.g * (s.h - s.track.low);
  ev(s, 'fire');
}

function ride(s, dt) {
  const T = s.track;
  const pull = (d) => -s.track.g * Math.sin(trackAt(T, d).a);
  const was = s.d;
  s.v += (pull(s.d) * dt) / 2;
  // (Rolling back, it bounces off the last flag, or the edge of a gap behind.)
  const back = Math.max(0, ...T.flags.slice(0, s.flags), ...[...T.gaps, ...T.cannons].map((g) => g.d1).filter((d) => d <= was));
  s.d = Math.max(back, Math.min(T.length, s.d + s.v * dt));
  s.v += (pull(s.d) * dt) / 2;
  // Rubbing: a little speed turns to heat.
  const quick = s.v;
  s.v -= Math.sign(s.v) * Math.min(Math.abs(s.v), RUB * dt);
  s.heat += (quick ** 2 - s.v ** 2) / 2;
  if (s.d <= back && s.v < 0) { s.v = -s.v; ev(s, 'bounce'); }
  const gap = T.gaps.find((g) => was <= g.d0 && s.d > g.d0);
  if (gap) {
    // Off the edge.
    s.d = gap.d0; s.x = gap.x0; s.h = gap.h0;
    leave(s, 0); s.gap = gap; s.offT = 0;
    return;
  }
  const can = T.cannons.find((c) => was <= c.d0 && s.d >= c.d0);
  if (can) { loadUp(s, can); return; }
  const p = trackAt(T, s.d);
  s.x = p.x; s.h = p.h; s.a = p.a;
  for (const l of T.loops) {
    if (was <= l.d0 && s.d > l.d0) ev(s, 'loopIn');
    if (was < l.d1 && s.d >= l.d1) { s.loops++; ev(s, 'loopOut'); }
  }
  // Too slow: back it rolls, then a push once it's rolling forwards again.
  // (The same if it comes to rest somewhere flat.)
  if (s.v < 0 && !s.rolled) {
    if (s.d > s.far + 400) s.rolls = 0; // (somewhere new)
    s.rolled = true; s.rolls++; s.far = Math.max(s.far, s.d);
    // (Where there's Boost, the tank fills up: have a go yourself first.)
    if (s.boost && s.rolls < 2) s.fizz = TANK;
    ev(s, 'rollback', { fizz: s.boost && s.rolls < 2 });
  }
  s.stillT = Math.abs(s.v) < 8 ? s.stillT + dt : 0;
  if (s.rolled && s.v >= 0) { if (s.boost && s.rolls < 2) s.rolled = false; else push(s); }
  if (s.stillT > 0.3) push(s);
}
function loadUp(s, c) {
  s.air = false; s.gap = null; s.d = c.d0; s.x = c.x0; s.h = c.h0; s.v = 0; s.vx = 0; s.vy = 0; s.boostT = 0; s.aimed = null;
  if (c.aim && (s.aimMisses[c.d0] ?? 0) < MISSES) { s.wait = { cannon: c, t: 0, aim: true }; ev(s, 'aim'); return; }
  s.wait = { cannon: c, t: COUNTDOWN };
  ev(s, 'load'); ev(s, 'count', { n: 3 });
}

/** Down on the rails. After a cannon, onto a big marshmallow, which soaks up the fall: heat. */
function setDown(s, p) {
  const c = s.shot ?? s.aimed;
  touchDown(s, p);
  if (!c) return;
  const v = Math.min(s.v, c.vx);
  s.heat += (s.v ** 2 - v ** 2) / 2;
  s.v = v;
  ev(s, 'shotDown');
}

function fly(s, dt) {
  const T = s.track, was = s.x;
  // The rails before a loop (or a cannon) pull the cart down onto them, in time.
  const g = !s.shot && !s.aimed && loopNear(s, s.vx) ? PULL : T.g;
  s.h += s.vy * dt - (g * dt * dt) / 2;
  s.vy -= g * dt;
  s.x += s.vx * dt;
  s.offT += dt;
  const flying = () => { const a = floorAt(T, s.x).a; s.a += (unwind(Math.atan2(s.vy, s.vx) * 0.6, a) - s.a) * Math.min(1, dt * 6); };
  if (s.shot) {
    if (s.x >= s.shot.x1) { setDown(s, trackAt(T, s.shot.d1)); } else { s.d = floorAt(T, s.x).d; flying(); }
    return;
  }
  const can = T.cannons.find((c) => c !== s.aimed && was <= c.x0 && s.x >= c.x0);
  if (can) { loadUp(s, can); return; }
  const gap = (s.aimed ? [s.aimed] : T.gaps).find((q) => s.x > q.x0 && was < q.x1);
  if (gap) {
    if (s.gap !== gap) s.gap = gap;
    s.d = Math.min(gap.d1 - 1, gap.d0 + ((s.x - gap.x0) / (gap.x1 - gap.x0)) * (gap.d1 - gap.d0));
    if (s.x < gap.x1) {
      if (s.h < Math.max(T.low - 46, Math.min(gap.h0, gap.h1) - MISS_DROP)) { miss(s); return; } // (or down at the grass)
      flying(); return;
    }
    // The far edge: near enough counts; lower than that, it bumps down into the gap.
    if (s.h < gap.h1 - 45) { s.x = gap.x1 - 1; s.vx = 0; return; }
    if (s.h <= gap.h1) { setDown(s, trackAt(T, gap.d1)); return; }
    s.gap = null;
  }
  const l = T.loops.find((q) => s.d <= q.d0 && s.x >= q.x0);
  const p = l ? trackAt(T, l.d0) : floorAt(T, s.x);
  if (l || s.h <= p.h) { setDown(s, p); return; }
  s.d = p.d;
  flying(); // tip gently the way it's going
}

/** The middle of the cart. */
export const cartMid = (s) => ({ x: s.x - Math.sin(s.a) * CART_MID, h: s.h + Math.cos(s.a) * CART_MID });

export function stepCoaster(s, dt) {
  if (s.phase !== 'run') return;
  const n = Math.max(1, Math.ceil(dt / SUB - 1e-6)), q = dt / n;
  for (let i = 0; i < n; i++) {
    s.t += q;
    s.tilt *= Math.exp(-q * 12);
    const was = s.d;
    fizzUp(s, q);
    if (s.bubble) float(s, q); else if (s.wait) countdown(s, q); else if (s.air) fly(s, q); else ride(s, q);
    if (!s.bubble) {
      while (s.flags < s.track.flags.length && s.d >= s.track.flags[s.flags]) { s.flags++; ev(s, 'flag'); }
      if (!s.air && s.track.strips.some((r) => was <= r.d && s.d > r.d)) { s.boostT = FIZZ_SECS; ev(s, 'strip'); }
    }
    const m = cartMid(s);
    for (const c of s.candies) {
      if (c.got || Math.abs(c.x - m.x) > CART_REACH || Math.hypot(c.x - m.x, c.h - m.h) > CART_REACH) continue;
      c.got = true; s.got += c.value;
      if (c.gold) s.golden++;
      if (s.boost) s.fizz = Math.min(TANK, s.fizz + c.value * CANDY_FIZZ);
      ev(s, c.gold ? 'golden' : 'candy', { cx: c.x, ch: c.h });
    }
    s.speed = s.bubble || s.wait ? 0 : s.air ? Math.hypot(s.vx, s.vy) : Math.abs(s.v);
    s.topSpeed = Math.max(s.topSpeed, s.speed);
    if (s.x >= s.level.length && !s.bubble) { s.phase = 'won'; ev(s, 'finish'); return; }
  }
}

/** Where the camera wants to look: with the cart, but steady in a loop, and not up and down with every hop. */
export function lookAt(s) {
  const l = !s.air && loopAt(s.track, s.d);
  if (l) return { x: l.x0 + ((l.x1 - l.x0) * (s.d - l.d0)) / (l.d1 - l.d0), h: l.h + (s.h - l.h) / 2 };
  if (s.gap || s.bubble || s.aimed || s.shot || s.wait) return { x: s.x, h: s.h + 40 };
  if (s.air) return { x: s.x, h: (s.h + floorAt(s.track, s.x).h) / 2 };
  return { x: s.x, h: s.h };
}

/** The robot player: hops for each arc of candy and each gap, and boosts where it's needed. */
export function autoCoaster(s) {
  if (s.wait?.aim) { if (Math.abs(aimAngle(s.wait.t) - s.wait.cannon.aim.best) < 0.05) hopCart(s); return; }
  while (s.hopAt < s.hops.length && s.d >= s.hops[s.hopAt]) { hopCart(s); s.hopAt++; }
  while (s.boost && s.boostAt < s.track.boosts.length && s.d >= s.track.boosts[s.boostAt]) { boostCart(s); s.boostAt++; }
}
