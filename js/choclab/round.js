// Choc Drop: the rules (no DOM). The chocolate fountain has sprung a leak!
// Warm chocolate is about to pour onto the crops at the bottom. Before it
// pours, place wafer planks (drag, tilt) and draw a little candy wall with
// the chocolate-proof pen, so the chocolate runs into the candy mould
// instead. Then pour, and watch it go: the chocolate is lots of little
// drops that roll, pile up and slosh. Stars for how much ends up in the
// mould. Nothing is lost: move things and pour again.
//
// Later levels bring marshmallows (it runs round them), fans (blow it sideways), pipes,
// two fountains, white chocolate (it wants its own mould) and a spinning
// lollipop.
//
// The last five levels bend the rules: bouncy chocolate, chocolate that
// falls up (into a mould hanging upside down; too high and it floats off
// into the sky), magic holes (in one, out the other), gravity that wobbles
// down, up and down again before settling, and a topsy-turvy finale.
//
// Levels 16 to 30 each bring a toy (toys.js): some are played while it pours.
// From 31, there are toys you place yourself (tricks.js). They're kept with the planks, with a kind.
//
// Units: px on a board BOARD.w x BOARD.h, y down. Time in seconds.

import { TOY_LEVELS } from './toylevels.js';
import { TRICK_LEVELS } from './tricklevels.js';
import { FIZZ_LEVELS } from './fizzlevels.js';
import { SNAP_LEVELS } from './snaplevels.js';
import { inBag, outOfBag } from './snap.js';
import { BELT_GRIP, COLD } from './fizz.js';
import { KIT, MAGNET, kindOf, kitLeft } from './tricks.js';
import { afterBumps, batchOf, jellyWall, mouldsNow, pouredBy, pullOn, push, setUp, stir, toyStep, toyWalls } from './toys.js';

export const BOARD = Object.freeze({ w: 1200, h: 700 });
/** The crops: chocolate that gets this low has spilled. */
export const FLOOR = BOARD.h - 24;
export const DROP_R = 6;           // a drop of chocolate
export const GRAVITY = 1500;
export const DT = 1 / 120;         // one physics step
export const PLANK_LEN = 320, PLANK_W = 14;
export const PEN_W = 10;
export const WALL_W = 16;
const ITER = 2;                    // pushes apart per step
const DAMP = 0.15;                 // air drag (a share of speed per second)
const WALL_BOUNCE = 0.05, WALL_SLIP = 0.015;
/** Upside-down levels: chocolate this high has floated away. */
export const SKY = 20;
export const HOLE_R = 34;          // a magic hole
const CELL = DROP_R * 2;

/** Share of the chocolate in the right mould for each star (1 star wins the level). */
export const STAR_AT = [0.4, 0.65, 0.85];

/**
 * The levels. spouts: where chocolate pours from ({ x, y, vx, vy, n: drops,
 * c: 'milk' | 'white' }). moulds: { x, y (top), w, h, c? } (c: only that
 * chocolate counts). walls: fixed [x0, y0, x1, y1]. marshmallows: big soft
 * round lumps { x, y, r } (it runs round them). fans: { x0, y0, x1, y1, fx, fy } (a push, px/s^2). spinners:
 * spinning lollipops { x, y, len, speed (rad/s) }. planks: how many wafer
 * planks; ink: how much pen (px). hint: a placement that works (the tests
 * check it gets 3 stars).
 * The weird ones: bounce: how bouncy the chocolate is on walls (0..1);
 * gravity: px/s^2 (negative falls up; a mould with up: true hangs open at
 * the bottom); wobble: { period, secs }: gravity swings down, up and back
 * every period for secs, then stays down (lid: true puts a ceiling on top);
 * holes: magic holes { ax, ay, bx, by }: chocolate in at a pops out at b.
 */
export const LEVELS = Object.freeze([
  {
    name: 'First Pour', say: 'Drag the plank under the chocolate!',
    spouts: [{ x: 300, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 620, y: 520, w: 230, h: 150 }],
    walls: [], planks: 1, ink: 0,
    hint: { planks: [{ x: 371, y: 197, a: 0.37 }] },
  },
  {
    name: 'Zig Zag', say: 'Two planks this time.',
    spouts: [{ x: 900, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 90, y: 520, w: 230, h: 150 }],
    walls: [], planks: 2, ink: 0,
    hint: { planks: [{ x: 835, y: 209, a: -0.45 }, { x: 525, y: 398, a: -0.24 }] },
  },
  {
    name: 'Mind the Gap', say: 'Draw a bridge with the pen!',
    spouts: [{ x: 260, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 880, y: 520, w: 230, h: 150 }],
    walls: [[60, 250, 520, 360], [660, 380, 840, 440]], planks: 0, ink: 220,
    hint: { ink: [[[490, 350], [670, 372]]] },
  },
  {
    name: 'Marshmallow Hill', say: 'Send it all one way round!',
    spouts: [{ x: 500, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 760, y: 520, w: 250, h: 150 }],
    walls: [], marshmallows: [{ x: 500, y: 330, r: 90 }], planks: 1, ink: 0,
    hint: { planks: [{ x: 540, y: 210, a: 0.27 }] },
  },
  {
    name: 'Fan Breeze', say: 'The fan blows the chocolate along.',
    spouts: [{ x: 200, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 880, y: 520, w: 230, h: 150 }],
    walls: [], fans: [{ x0: 340, y0: 160, x1: 880, y1: 520, fx: 1500, fy: 0 }], planks: 1, ink: 0,
    hint: { planks: [{ x: 267, y: 163, a: 0.26 }] },
  },
  {
    name: 'Pipe Dream', say: 'Get it into the pipe.',
    spouts: [{ x: 950, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 120, y: 520, w: 230, h: 150 }],
    walls: [[560, 250, 300, 430], [640, 250, 380, 430]], planks: 2, ink: 0,
    hint: { planks: [{ x: 877, y: 166, a: -0.41 }, { x: 732, y: 208, a: -0.07 }] },
  },
  {
    name: 'Two Fountains', say: 'Two leaks! Catch them both.',
    spouts: [{ x: 180, y: 70, vx: 0, vy: 60, n: 130, c: 'milk' }, { x: 1020, y: 70, vx: 0, vy: 60, n: 130, c: 'milk' }],
    moulds: [{ x: 485, y: 520, w: 230, h: 150 }],
    walls: [], planks: 2, ink: 0,
    hint: { planks: [{ x: 238, y: 248, a: 0.53 }, { x: 947, y: 311, a: -0.41 }] },
  },
  {
    name: 'Milk and White', say: 'Each chocolate to its own mould!',
    spouts: [{ x: 520, y: 70, vx: 0, vy: 60, n: 130, c: 'white' }, { x: 680, y: 70, vx: 0, vy: 60, n: 130, c: 'milk' }],
    moulds: [{ x: 130, y: 520, w: 230, h: 150, c: 'white' }, { x: 840, y: 520, w: 230, h: 150, c: 'milk' }],
    walls: [[600, 300, 600, 676]], planks: 2, ink: 0,
    hint: { planks: [{ x: 470, y: 250, a: -0.3 }, { x: 730, y: 250, a: 0.3 }] },
  },
  {
    name: 'Spinning Lolly', say: 'Watch out for the spinning lolly!',
    spouts: [{ x: 300, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 880, y: 520, w: 230, h: 150 }],
    walls: [], spinners: [{ x: 600, y: 420, len: 220, speed: 1.6 }], planks: 2, ink: 0,
    hint: { planks: [{ x: 377, y: 139, a: 0.41 }, { x: 666, y: 264, a: 0.2 }] },
  },
  {
    name: 'The Big Bake', say: 'Everything! You can do it.',
    spouts: [{ x: 160, y: 70, vx: 0, vy: 60, n: 120, c: 'white' }, { x: 1040, y: 70, vx: 0, vy: 60, n: 120, c: 'milk' }],
    moulds: [{ x: 330, y: 520, w: 210, h: 150, c: 'white' }, { x: 660, y: 520, w: 210, h: 150, c: 'milk' }],
    walls: [[600, 430, 600, 676]], marshmallows: [{ x: 600, y: 330, r: 60 }],
    fans: [{ x0: 40, y0: 300, x1: 300, y1: 460, fx: 900, fy: 0 }], planks: 2, ink: 160,
    hint: { planks: [{ x: 140, y: 160, a: 0.21 }, { x: 1007, y: 253, a: -0.2 }], ink: [] },
  },
  // ---- Off the rails: each bends one rule, then all of them at once. ----
  {
    name: 'Bouncy Choc', say: 'This chocolate bounces!',
    spouts: [{ x: 250, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 820, y: 470, w: 260, h: 200 }],
    walls: [], bounce: 0.7, planks: 2, ink: 0,
    hint: { planks: [{ x: 287, y: 152, a: 0.41 }, { x: 619, y: 326, a: 0.25 }] },
  },
  {
    name: 'Upside Down', say: 'Uh oh, it falls up!',
    spouts: [{ x: 380, y: 620, vx: 0, vy: -60, n: 200, c: 'milk' }],
    moulds: [{ x: 640, y: 30, w: 260, h: 150, up: true }],
    walls: [], gravity: -GRAVITY, planks: 1, ink: 0,
    hint: { planks: [{ x: 433, y: 399, a: -0.36 }] },
  },
  {
    name: 'Magic Holes', say: 'In one hole, out the other!',
    spouts: [{ x: 950, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 90, y: 520, w: 230, h: 150 }],
    walls: [[520, 120, 520, 676]], holes: [{ ax: 720, ay: 560, bx: 320, by: 150 }], planks: 2, ink: 0,
    hint: { planks: [{ x: 1002, y: 199, a: -1 }, { x: 996, y: 176, a: -0.64 }] },
  },
  {
    name: 'Wobbly Gravity', say: 'Gravity goes down, up, down!',
    spouts: [{ x: 300, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 820, y: 520, w: 240, h: 150 }],
    walls: [], wobble: { period: 3, secs: 9 }, lid: true, planks: 2, ink: 0,
    hint: { planks: [{ x: 297, y: 112, a: 0.45 }, { x: 610, y: 204, a: 0.1 }] },
  },
  {
    name: 'Topsy-Turvy', say: 'Bouncy, wobbly and magic!',
    spouts: [{ x: 160, y: 70, vx: 0, vy: 60, n: 200, c: 'milk' }],
    moulds: [{ x: 880, y: 520, w: 240, h: 150 }],
    walls: [], marshmallows: [{ x: 600, y: 380, r: 70 }], holes: [{ ax: 330, ay: 470, bx: 1000, by: 150 }],
    wobble: { period: 4, secs: 8 }, lid: true, bounce: 0.3, planks: 3, ink: 0,
    hint: { planks: [{ x: 142, y: 403, a: 0.5 }, { x: 1160, y: 477, a: -0.52 }, { x: 699, y: 256, a: 0.05 }] },
  },
  ...TOY_LEVELS,
  ...TRICK_LEVELS,
  ...FIZZ_LEVELS,
  ...SNAP_LEVELS,
]);

// ---- Building --------------------------------------------------------------------------------

/** A seeded random, so a pour is the same every time. */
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

export function newRound(index) {
  const level = LEVELS[index];
  const s = {
    index, level,
    planks: [],      // { x, y, a } wafer planks placed
    ink: [],         // strokes: [[x, y], ...]
    phase: 'build',  // build -> pour -> done
    drops: [], spilled: 0, made: 0, t: 0, quiet: 0,
    auto: null,      // what "Show me" does while it pours: [[when, 'flip'] or [when, 'tip', which way], ...]
    events: [],
  };
  setUp(s);
  return s;
}

export function takeEvents(s) {
  const e = s.events;
  s.events = [];
  return e;
}

/** A plank's two ends. */
export function plankEnds(p) {
  const len = KIT[kindOf(p)].len, dx = Math.cos(p.a) * len / 2, dy = Math.sin(p.a) * len / 2;
  return [p.x - dx, p.y - dy, p.x + dx, p.y + dy];
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Put down (or move) a plank, or another toy from the level's kit. It's kept on the board, above the crops. */
export function placePlank(s, i, x, y, a, kind = kindOf(s.planks[i] ?? {})) {
  if (s.phase !== 'build') return false;
  const p = { x: clamp(x, 40, BOARD.w - 40), y: clamp(y, 60, FLOOR - 40), a: Math.atan2(Math.sin(a), Math.cos(a)), ...(kind !== 'plank' && { kind }) };
  if (i >= s.planks.length) {
    if (kitLeft(s, kind) < 1) return false;
    s.planks.push(p);
  } else s.planks[i] = p;
  return true;
}
export function removePlank(s, i) {
  if (s.phase !== 'build' || !s.planks[i]) return false;
  s.planks.splice(i, 1);
  return true;
}

export const strokeLen = (st) => st.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - st[i - 1][0], p[1] - st[i - 1][1]) : 0), 0);
/** Pen left to draw with. */
export const inkLeft = (s) => Math.max(0, (s.level.ink ?? 0) - s.ink.reduce((n, st) => n + strokeLen(st), 0));

/** Draw a stroke (cut short when the pen runs out). Returns the stroke kept, or null. */
export function addStroke(s, pts) {
  if (s.phase !== 'build' || pts.length < 2) return null;
  let left = inkLeft(s);
  const out = [pts[0]];
  for (let i = 1; i < pts.length && left > 0; i++) {
    const [x0, y0] = out[out.length - 1], [x1, y1] = pts[i];
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (d < 1) continue;
    if (d <= left) { out.push([clamp(x1, 0, BOARD.w), clamp(y1, 40, FLOOR - 10)]); left -= d; } else {
      const k = left / d;
      out.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]);
      left = 0;
    }
  }
  if (out.length < 2 || strokeLen(out) < 8) return null;
  s.ink.push(out);
  return out;
}
export function removeStroke(s, i) {
  if (s.phase !== 'build' || !s.ink[i]) return false;
  s.ink.splice(i, 1);
  return true;
}

/** Use the level's hint: the planks and pen lines that work. */
export function useHint(s) {
  if (s.phase !== 'build') return;
  s.planks = (s.level.hint.planks ?? []).map((p) => ({ ...p }));
  s.ink = (s.level.hint.ink ?? []).map((st) => st.map((p) => [...p]));
  s.auto = s.level.hint.live ?? null;
}

// ---- The board's solid bits ---------------------------------------------------------------------

/** A mould: an open cup, as three walls. */
export function mouldWalls(m) {
  if (m.up) return [[m.x, m.y, m.x, m.y + m.h], [m.x + m.w, m.y, m.x + m.w, m.y + m.h], [m.x, m.y, m.x + m.w, m.y]];
  return [[m.x, m.y, m.x, m.y + m.h], [m.x + m.w, m.y, m.x + m.w, m.y + m.h], [m.x, m.y + m.h, m.x + m.w, m.y + m.h]];
}

/** A spinning lollipop's stick, now. */
export function spinnerEnds(sp, t) {
  const a = sp.speed * t, dx = Math.cos(a) * sp.len / 2, dy = Math.sin(a) * sp.len / 2;
  return [sp.x - dx, sp.y - dy, sp.x + dx, sp.y + dy];
}

/** Every wall now: { x0, y0, x1, y1, w (thickness), spin? } */
export function walls(s) {
  const L = s.level, out = [];
  for (const [x0, y0, x1, y1] of L.walls ?? []) out.push({ x0, y0, x1, y1, w: WALL_W });
  for (const m of mouldsNow(s)) for (const [x0, y0, x1, y1] of mouldWalls(m)) out.push({ x0, y0, x1, y1, w: 12 });
  for (const p of s.planks) {
    const [x0, y0, x1, y1] = plankEnds(p), kind = kindOf(p);
    if (kind === 'plank') out.push({ x0, y0, x1, y1, w: PLANK_W });
    else if (kind === 'jelly') out.push(jellyWall(x0, y0, x1, y1));
    else if (kind === 'magnet') out.push({ x0: p.x, y0: p.y, x1: p.x, y1: p.y, w: MAGNET.r * 2 });
  }
  for (const st of s.ink) for (let i = 1; i < st.length; i++) out.push({ x0: st[i - 1][0], y0: st[i - 1][1], x1: st[i][0], y1: st[i][1], w: PEN_W });
  // A marshmallow: a wall that's just a fat dot.
  for (const m of L.marshmallows ?? []) out.push({ x0: m.x, y0: m.y, x1: m.x, y1: m.y, w: m.r * 2 });
  for (const sp of L.spinners ?? []) { const [x0, y0, x1, y1] = spinnerEnds(sp, s.t); out.push({ x0, y0, x1, y1, w: 14, spin: sp }); }
  out.push(...toyWalls(s));
  // A lid on top.
  if (L.lid) out.push({ x0: -200, y0: -10, x1: BOARD.w + 200, y1: -10, w: 20 });
  // The sides of the board.
  out.push({ x0: -10, y0: -200, x1: -10, y1: BOARD.h, w: 20 }, { x0: BOARD.w + 10, y0: -200, x1: BOARD.w + 10, y1: BOARD.h, w: 20 });
  return out;
}

// ---- Pouring ------------------------------------------------------------------------------------

export function pour(s) {
  if (s.phase !== 'build') return false;
  s.phase = 'pour';
  s.drops = [];
  s.spilled = 0;
  s.made = 0;
  s.t = 0;
  s.quiet = 0;
  s.lost = [];
  setUp(s);
  s.rand = rng(4242 + s.index);
  s.events.push({ type: 'pour' });
  return true;
}

/** Back to building, keeping the planks and pen lines. */
export function again(s) {
  s.phase = 'build';
  s.drops = [];
  s.spilled = 0;
  s.made = 0;
  s.t = 0;
  s.auto = null;
  setUp(s);
}

const EMIT_RATE = 70; // drops a second from each spout

/** Gravity now (px/s^2, down is +): wobbly levels swing it down, up and back, then settle down. */
export function gravityAt(L, t) {
  if (L.wobble && t < L.wobble.secs) return GRAVITY * Math.cos((2 * Math.PI * t) / L.wobble.period);
  return L.gravity ?? GRAVITY;
}

export function step(s) {
  if (s.phase !== 'pour') return;
  const L = s.level;
  s.t += DT;
  // New drops from each spout.
  for (const [k, sp] of L.spouts.entries()) {
    const want = sp.bag ? outOfBag(s, sp, k) : sp.batches ? pouredBy(sp, s.t, EMIT_RATE) : Math.min(sp.n, Math.floor(s.t * EMIT_RATE));
    const have = s.drops.filter((d) => d.src === k).length + (s.lost?.[k] ?? 0);
    for (let i = have; i < want; i++) {
      s.drops.push({ x: sp.x + (s.rand() - 0.5) * 10, y: sp.y, vx: sp.vx + (s.rand() - 0.5) * 30, vy: sp.vy, c: sp.batches ? batchOf(sp, i) : sp.c, src: k, ...(sp.cold && { cold: true }), ...(sp.pops && { pops: true }), ...(sp.bag && inBag(s, sp, k, i)) });
      s.made++;
    }
  }
  const ds = s.drops;
  const g = gravityAt(L, s.t);
  toyStep(s);
  for (let i = ds.length - 1; i >= 0; i--) if (ds[i].gone) { s.lost[ds[i].src] = (s.lost[ds[i].src] ?? 0) + 1; ds.splice(i, 1); } // (popped)
  // Move.
  for (const d of ds) {
    if (d.ice) { d.px = d.x; d.py = d.y; continue; }
    if (d.air > 0) d.air -= DT;
    pullOn(s, d);
    if (d.in == null) d.vy += g * DT;
    for (const f of L.fans ?? []) {
      if (d.x > f.x0 && d.x < f.x1 && d.y > f.y0 && d.y < f.y1) { d.vx += f.fx * DT; d.vy += f.fy * DT; }
    }
    d.vx *= 1 - DAMP * DT;
    d.vy *= 1 - DAMP * DT;
    d.px = d.x; d.py = d.y; d.kick = false;
    d.x += d.vx * DT;
    d.y += d.vy * DT;
    // Magic holes: in at one, out at the other (going the same way).
    for (const h of L.holes ?? []) {
      if ((d.x - h.ax) ** 2 + (d.y - h.ay) ** 2 < HOLE_R * HOLE_R) {
        const ox = h.bx - h.ax, oy = h.by - h.ay;
        d.x += ox; d.y += oy; d.px += ox; d.py += oy;
        s.events.push({ type: 'whoosh', x: h.bx, y: h.by });
        break;
      }
    }
  }
  const W = walls(s);
  const bounce = L.bounce ?? WALL_BOUNCE, touching = L.biscuits || L.frosts || L.sleepers || L.dominoes || L.spouts.some((sp) => sp.pops) ? [] : null;
  for (let it = 0; it < ITER; it++) {
    pushApart(ds, L.mix);
    for (const d of ds) if (!d.ice && d.in == null) hitWalls(d, W, bounce, touching);
  }
  if (touching) afterBumps(s, touching);
  // Speed from how far each drop really moved, so a pile comes to rest;
  // but never faster than it was going (pushes mustn't make splashes).
  for (const d of ds) {
    if (d.kick || d.ice) continue;
    const vx = (d.x - d.px) / DT, vy = (d.y - d.py) / DT;
    const was = Math.hypot(d.vx, d.vy), now = Math.hypot(vx, vy);
    const k = now > was && now > 0 ? was / now : 1;
    d.vx = vx * k;
    d.vy = vy * k;
  }

  // Spilled onto the crops?
  let spilledNow = 0;
  for (let i = ds.length - 1; i >= 0; i--) {
    const d = ds[i];
    if (d.y > FLOOR || (L.gravity < 0 && d.y < SKY)) {
      ds.splice(i, 1);
      s.spilled++;
      spilledNow++;
      s.lost[d.src] = (s.lost[d.src] ?? 0) + 1;
      s.events.push({ type: 'splat', x: d.x, c: d.c, up: d.y < SKY });
    }
  }
  // Done when everything's poured and it's all settled (or it's been a while).
  const allOut = L.spouts.every((sp, k) => s.drops.filter((d) => d.src === k).length + (s.lost[k] ?? 0) >= sp.n);
  // Moving: by how far drops really went this step (resting in a pile,
  // their speed and the pushes cancel out). A few always jiggle.
  const fast = (d) => (d.x - d.px) ** 2 + (d.y - d.py) ** 2 > (40 * DT) ** 2;
  const moving = ds.filter(fast).length > Math.max(2, ds.length * 0.03);
  const wobbling = L.wobble && s.t < L.wobble.secs;
  s.quiet = allOut && !moving && !wobbling ? s.quiet + DT : 0;
  if (allOut && ((s.quiet > 0.6 && !ds.some((d) => d.fuse > 0)) || s.t > (L.secs ?? 16) + (L.wobble?.secs ?? 0))) finish(s);
}

const firstIn = new Int32Array(4096), bucket = (k) => (k + (k / 4096 | 0) * 63) & 4095;
let cellOf = new Float64Array(512), nextIn = new Int32Array(512);
function pushApart(ds, mix) {
  // Who's in which cell: from a bucket's first drop on to the next one in it (several cells can share a bucket).
  if (cellOf.length < ds.length) { cellOf = new Float64Array(ds.length * 2); nextIn = new Int32Array(ds.length * 2); }
  firstIn.fill(-1);
  for (let i = ds.length - 1; i >= 0; i--) {
    const k = cellOf[i] = Math.floor(ds[i].x / CELL) * 4096 + Math.floor(ds[i].y / CELL), b = bucket(k);
    nextIn[i] = firstIn[b]; firstIn[b] = i;
  }
  const R2 = DROP_R * 2;
  for (let i = 0; i < ds.length; i++) {
    const a = ds[i];
    const cx = Math.floor(a.x / CELL), cy = Math.floor(a.y / CELL);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const k = (cx + ox) * 4096 + cy + oy;
        for (let j = firstIn[bucket(k)]; j >= 0; j = nextIn[j]) {
          if (j <= i || cellOf[j] !== k) continue;
          const b = ds[j];
          if (a.air > 0 || b.air > 0 || a.in !== b.in) continue;
          let dx = b.x - a.x, dy = b.y - a.y;
          let d2 = dx * dx + dy * dy;
          if (d2 >= R2 * R2) continue;
          if (d2 < 1e-6) { dx = 0.01 * (i % 3 - 1) || 0.01; dy = 0.01; d2 = dx * dx + dy * dy; }
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (R2 - d) * 0.5;
          if (mix) stir(a, b);
          if (a.ice || b.ice) { // (frozen chocolate stays put)
            if (a.ice && b.ice) continue;
            const o = a.ice ? b : a, m = a.ice ? 1 : -1, v = (o.vx * nx + o.vy * ny) * m;
            o.x += nx * push * 2 * m; o.y += ny * push * 2 * m;
            if (v < 0) { o.vx -= nx * v * m; o.vy -= ny * v * m; }
            continue;
          }
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
          // Sticky: take the bounce out (chocolate is gooey).
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) {
            const j2 = vn * 0.5;
            a.vx += nx * j2; a.vy += ny * j2;
            b.vx -= nx * j2; b.vy -= ny * j2;
          }
        }
      }
    }
  }
}

function hitWalls(d, W, bouncy, touching) {
  for (const w of W) {
    const far = DROP_R + w.w / 2 + 0.01; // (most walls are nowhere near)
    if ((d.x < w.x0 - far && d.x < w.x1 - far) || (d.x > w.x0 + far && d.x > w.x1 + far) || (d.y < w.y0 - far && d.y < w.y1 - far) || (d.y > w.y0 + far && d.y > w.y1 + far)) continue;
    const ex = w.x1 - w.x0, ey = w.y1 - w.y0;
    const len2 = ex * ex + ey * ey || 1;
    const k = Math.max(0, Math.min(1, ((d.x - w.x0) * ex + (d.y - w.y0) * ey) / len2));
    const px = w.x0 + ex * k, py = w.y0 + ey * k;
    let dx = d.x - px, dy = d.y - py;
    const reach = DROP_R + w.w / 2;
    const d2 = dx * dx + dy * dy;
    if (d2 >= reach * reach) continue;
    let dist = Math.sqrt(d2);
    if (dist < 1e-6) { dx = -ey; dy = ex; dist = Math.hypot(dx, dy) || 1; }
    const nx = dx / dist, ny = dy / dist;
    d.x = px + nx * reach;
    d.y = py + ny * reach;
    touching?.push([d, w]);
    const bounce = w.bounce ?? bouncy;
    // The wall's own speed there (a spinning lolly flicks things).
    let wx = 0, wy = 0;
    if (w.spin) { const om = w.spin.speed; wx = -om * (py - w.spin.y); wy = om * (px - w.spin.x); d.kick = true; }
    if (w.belt) { [wx, wy] = w.belt; d.kick = true; }
    if (w.rotor) { const om = w.rotor.om; wx = -om * (py - w.q.y); wy = om * (px - w.q.x); }
    const rvx = d.vx - wx, rvy = d.vy - wy;
    const vn = rvx * nx + rvy * ny;
    if (w.hop && vn < 40) { // (jelly: boing!)
      const up = Math.max(w.hop, -vn * bounce);
      d.vx = rvx + (up - vn) * nx; d.vy = rvy + (up - vn) * ny; d.kick = true; d.air = 0.4; // (up through the ones still coming down)
      continue;
    }
    if (vn < 0) {
      if (w.rotor) { push(w, px, py, nx, ny, -vn); if (Math.abs(w.rotor.om) > 0.6) d.kick = true; }
      const tvx = rvx - vn * nx, tvy = rvy - vn * ny, slip = w.belt ? BELT_GRIP : d.cold ? COLD.grip : WALL_SLIP;
      d.vx = wx + tvx * (1 - slip) - vn * nx * bounce;
      d.vy = wy + tvy * (1 - slip) - vn * ny * bounce;
      // A real bounce (bouncy levels): keep the new speed this step.
      if (bounce > 0.2 && vn < -120) d.kick = true;
    }
  }
}

/** Is a drop in this mould? */
export const inMould = (m, d) => d.x > m.x && d.x < m.x + m.w && d.y > m.y - DROP_R && d.y < m.y + m.h;

/** How the pour went: drops in the right moulds, in the wrong one, spilled, and the share saved. */
export function tally(s) {
  // (full: how many drops make 100%, where a toy keeps some, or the cups only want so many)
  const total = s.level.full ?? s.level.spouts.reduce((n, sp) => n + sp.n, 0);
  let good = 0, wrong = 0;
  const moulds = mouldsNow(s), got = moulds.map(() => 0);
  for (const d of s.drops) {
    const i = moulds.findIndex((mm) => inMould(mm, d)), m = moulds[i];
    if (!m || d.ice) continue;
    if (m.want && got[i] >= m.want) continue; // (this one's had enough)
    if (d.pops) wrong++; else if (!m.c || m.c === d.c) { good++; got[i]++; } else wrong++;
  }
  return { total, good, wrong, got, spilled: s.spilled, share: Math.min(1, good / total) };
}

export function starsFor(share) {
  return STAR_AT.filter((k) => share >= k - 1e-9).length;
}

function finish(s) {
  s.phase = 'done';
  const t = tally(s);
  s.result = { ...t, stars: starsFor(t.share), won: starsFor(t.share) > 0 };
  s.events.push({ type: 'done', ...s.result });
}

/** Run a whole pour without drawing (tests, and checking hints). */
export function runPour(s, maxSecs = 40) {
  pour(s);
  for (let i = 0; i < maxSecs / DT && s.phase === 'pour'; i++) step(s);
  return s.result;
}
