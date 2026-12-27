// Sugar Ants, the sneaking levels (Into the Anthill and the ones under it),
// seen from the side. The farmer sneaks through the anthill, past ants as big
// as he is, to find all 10 candies, then rides the fizz chute out. Pure rules,
// no DOM; nestmaps.js has the maps.
// Everything is measured in tiles; y grows downwards, and somebody's (x, y)
// is the middle of their feet. Getting caught only means floating back to the
// last lantern in a bubble: every candy and key you found stays found.

import { MAPS } from './nestmaps.js';
export { MAPS };
export const CANDIES = 10;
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

const MARCH = 3;                             // walking in a costume
const WONDER = 1.5;                          // a teacher's first look at an ant who isn't marching (seconds)
export const CART = 6;                       // how fast a cart rolls
const EMPTY = 11, WAIT = 0.55, SEAT = 0.35;  // coming to fetch you; before it sets off; how high you sit

// ---- The map -----------------------------------------------------------------------------------

const at = (m, c, r) => r * m.cols + c;
/** The tiles: # earth, ~ cracker, = shelf, | rope, T top of a rope (a shelf too), . air. */
function carve(m) {
  const g = new Array(m.cols * m.rows).fill('#');
  for (const [x, y, w, h] of m.rooms) for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) g[at(m, c, r)] = '.';
  for (const [x, top, bottom] of m.ropes) for (let r = top; r < bottom; r++) g[at(m, x, r)] = r === top ? 'T' : '|';
  for (const [x, y, w] of m.shelves) for (let c = x; c < x + w; c++) g[at(m, c, y)] = '=';
  for (const [x, y, w] of m.crackers) for (let c = x; c < x + w; c++) g[at(m, c, y)] = '~';
  return g;
}

// ---- A game ------------------------------------------------------------------------------------

/** saved: what `saveOf` gave back, to carry on where you were. which: a map (0 is Into the Anthill). */
export function newNest(saved = null, which = 0) {
  const map = MAPS[which];
  const has = (list, i) => Array.isArray(list) && list.includes(i);
  const s = {
    map, which, tiles: carve(map), t: 0, phase: 'play', events: [],
    candies: map.candies.map(([x, y], id) => ({ id, x, y, got: has(saved?.candies, id) })),
    keys: map.keys.map(([kind, x, y]) => ({ kind, x, y, got: has(saved?.keys, kind) })),
    cubes: map.cubes.flatMap(([x, y, n]) => Array.from({ length: n }, (_, i) => ({ x: x + i, y }))).map((q, id) => ({ ...q, id, got: has(saved?.cubes, id) })),
    doors: map.doors.map((d) => ({ ...d, open: has(saved?.doors, d.kind) })),
    ants: map.folk.map(([kind, x, y, lo = x, hi = x, dir = 1], id) => ({ id, kind, x, y, lo, hi, dir, st: kind === 'sleeper' ? 'sleep' : 'walk', t: 0, see: 0, gait: 0 })),
    queen: map.queen ? { ...map.queen, stir: 0, awake: 0 } : null,
    levers: Object.fromEntries((map.levers ?? []).map((l) => [l.kind, has(saved?.levers, l.kind) ? 1 : 0])),
    carts: (map.tracks ?? []).map(() => ({ way: 0, d: 0, v: 0, dir: 0, st: 'idle', t: 0 })),
    lantern: map.lanterns[saved?.lantern] ? saved.lantern : 0,
    caught: Math.max(0, Math.floor(saved?.caught) || 0), secs: Math.max(0, saved?.secs || 0),
    lost: 0, // seconds since you last found something
    nagged: { locked: -9, notYet: -9, gate: -9 }, // when it last told you
  };
  const [x, y] = map.lanterns[s.lantern];
  s.me = { x: x + 0.5, y, vx: 0, vy: 0, dir: 1, ground: true, low: false, rope: false, pogo: false, hid: false, bubble: null, safe: SAFE, gait: 0, cut: false, was: {}, dressed: false, cart: null, off: null, push: 0 };
  return s;
}
/** What to remember, so nothing you found is ever lost. */
export const saveOf = (s) => ({
  candies: s.candies.filter((c) => c.got).map((c) => c.id), keys: s.keys.filter((k) => k.got).map((k) => k.kind), cubes: s.cubes.filter((c) => c.got).map((c) => c.id),
  doors: s.doors.filter((d) => d.open).map((d) => d.kind), lantern: s.lantern, caught: s.caught, secs: Math.round(s.secs), levers: Object.keys(s.levers).filter((k) => s.levers[k]),
});
export const found = (s) => s.candies.filter((c) => c.got).length;
export const takeEvents = (s) => s.events.splice(0);
export function summary(s) {
  const stars = s.caught <= STAR_CAUGHT[0] ? 3 : s.caught <= STAR_CAUGHT[1] ? 2 : 1;
  return { won: s.phase === 'won', stars: s.phase === 'won' ? stars : 0, caught: s.caught, secs: Math.floor(s.secs), cubes: s.cubes.filter((c) => c.got).length, allCubes: s.cubes.length };
}
export const roomAt = (s, x, y) => s.map.rooms.find(([rx, ry, w, h]) => x >= rx && x < rx + w && y - 0.5 >= ry && y - 0.5 < ry + h) ?? null;

export const tileAt = (s, x, y) => { const c = Math.floor(x), r = Math.floor(y); return c < 0 || r < 0 || c >= s.map.cols || r >= s.map.rows ? '#' : s.tiles[at(s.map, c, r)]; };
export function solidAt(s, x, y) {
  const k = tileAt(s, x, y);
  if (k === '#' || k === '~') return true;
  for (const d of s.doors) if (!d.open && Math.floor(x) === d.x && y >= d.y && y < d.y + d.high) return true;
  return false;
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

  if (p.cart != null) { ride(s, keys, fresh); return; }
  if (board(s)) return;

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
  else if (fresh.pogo) { p.pogo = !p.pogo; p.low = false; undress(s); s.events.push({ type: 'pogo', on: p.pogo }); }
  // Ducking: slow and quiet, and it fits where ants don't.
  const want = keys.down && p.ground;
  p.low = want || (p.low && !roomFor(s, p.x, p.y, TALL));
  if (p.low && p.dressed && !roomFor(s, p.x, p.y, TALL)) undress(s);
  const high = p.low ? LOW : TALL;

  const top = p.low ? SNEAK : p.dressed ? MARCH : RUN, push = p.ground ? 40 : 26;
  if (p.ground) p.push = 0;
  const goal = p.push ? p.push + side * 2.6 : side * top; // (jumping out of a cart, you fly along with it)
  p.vx += Math.max(-push * h, Math.min(push * h, goal - p.vx));
  if (fresh.up && p.ground && !p.low && !p.pogo) { p.vy = -JUMP; p.ground = false; p.cut = false; undress(s); s.events.push({ type: 'jump' }); }
  if (!keys.up && !p.cut && p.vy < -4 && !p.pogo) { p.vy *= 0.5; p.cut = true; } // (a little tap: a little hop)
  p.vy = Math.min(FALL, p.vy + GRAV * h);
  const vent = s.map.vents.find(([x, y, n]) => Math.abs(p.x - x - 0.5) < 0.6 && p.y <= y + 0.01 && p.y > y - n);
  if (vent && !keys.down) { p.vy += (-7.5 - p.vy) * Math.min(1, h * 9); p.cut = true; p.pogo = false; undress(s); }

  // Sideways, then up and down.
  let nx = p.x + p.vx * h;
  if (gateStops(s, nx)) { nx = p.x; p.vx = 0; }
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
  if (p.ground && !p.dressed && !p.pogo && !p.low && (s.map.pegs ?? []).some(([x, y]) => Math.abs(p.x - x - 0.5) < 0.4 && p.y === y)) { p.dressed = true; s.events.push({ type: 'dressed' }); }
  if (p.ground && p.pogo) {
    p.vy = keys.up ? -BOING : -BOP; p.ground = false; p.cut = true;
    s.events.push({ type: 'boing', big: Boolean(keys.up) });
    noise(s, keys.up ? 6.5 : 4);
  } else if (p.ground && fell > 13.5) { s.events.push({ type: 'thump' }); noise(s, 4); }
}

/** Off it falls (there's always another on the peg). */
function undress(s) {
  if (!s.me.dressed) return;
  s.me.dressed = false;
  s.events.push({ type: 'undressed', x: s.me.x, y: s.me.y });
}
/** Ants only! Is this step in through a gate, without a costume? */
function gateStops(s, nx) {
  const p = s.me;
  for (const g of s.map.gates ?? []) {
    if (p.dressed || p.y <= g.y || p.y > g.y + g.high) continue;
    const edge = g.side > 0 ? g.x - HALF : g.x + 1 + HALF; // (as far as you may go)
    if ((p.x - edge) * g.side > 0.01 || (nx - edge) * g.side <= 0) continue;
    if (s.t - s.nagged.gate > 4) { s.nagged.gate = s.t; s.events.push({ type: 'antsOnly' }); }
    return true;
  }
  return false;
}

// ---- Mine carts --------------------------------------------------------------------------------

const lengths = new Map();
/** How long some rails are. */
export function trackLong(pts) {
  if (!lengths.has(pts)) lengths.set(pts, pts.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - pts[i][0], y - pts[i][1]), 0));
  return lengths.get(pts);
}
/** Where a cart is, this far along its rails: { x, y, dx, dy }. */
export function alongTrack(pts, d) {
  for (let i = 1; ; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.hypot(x1 - x0, y1 - y0);
    if (d <= n || i === pts.length - 1) { const k = Math.min(1, d / n); return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, dx: (x1 - x0) / n, dy: (y1 - y0) / n }; }
    d -= n;
  }
}
export function cartAt(s, i) {
  const c = s.carts[i];
  if (!c.at || c.atWay !== c.way || c.atD !== c.d) { c.at = alongTrack(s.map.tracks[i].ways[c.way], c.d); c.atWay = c.way; c.atD = c.d; } // (worked out once a move)
  return c.at;
}

/** Step or drop into a cart. */
function board(s) {
  const p = s.me;
  if (!s.carts.length) return false;
  if (p.off != null) { const c = cartAt(s, p.off); if (Math.abs(p.x - c.x) > 1.2 || Math.abs(p.y - c.y) > 3) p.off = null; }
  if (p.vy < 0 || p.rope) return false;
  const i = s.carts.findIndex((c, j) => {
    if (j === p.off || c.st === 'fetch' || c.st === 'gone') return false;
    const q = cartAt(s, j);
    return Math.abs(p.x - q.x) < (c.st === 'go' ? 1 : 0.5) && p.y > q.y - 0.9 && p.y < q.y + 0.2;
  });
  if (i < 0) return false;
  undress(s);
  Object.assign(p, { cart: i, pogo: false, low: false, ground: false, push: 0, vx: 0, vy: 0 });
  s.carts[i].t = 0;
  sit(s);
  s.events.push({ type: 'aboard', track: i });
  return true;
}
function sit(s) { const q = cartAt(s, s.me.cart); s.me.x = q.x; s.me.y = q.y - SEAT; }
/** In a cart: duck, or jump out. */
function ride(s, keys, fresh) {
  const p = s.me, c = s.carts[p.cart], q = cartAt(s, p.cart);
  sit(s);
  p.low = Boolean(keys.down);
  if (fresh.up && !p.low) {
    p.push = c.st === 'go' ? q.dx * c.dir * c.v : 0;
    Object.assign(p, { cart: null, vx: p.push, vy: -JUMP, cut: false, ground: false });
    s.events.push({ type: 'jump' });
  }
}
/** The carts roll: off with you in one, back to fetch you, or beside another. */
export function moveCarts(s, h) {
  const p = s.me;
  s.carts.forEach((c, i) => {
    const tr = s.map.tracks[i], mine = p.cart === i, oneWay = tr.crash || tr.pace;
    let L = trackLong(tr.ways[c.way]);
    c.t += h;
    if (c.st === 'gone') { if (c.t > 1.6 && (!tr.pace || Math.abs(p.x - cartAt(s, i).x) > 5)) Object.assign(c, { st: 'idle', d: 0, t: 0, v: 0 }); return; }
    if (c.st === 'idle') {
      if (tr.pace) { const o = s.carts[tr.pace.of]; if ((o.st === 'go' && o.d >= tr.pace.from) || (mine && c.t > WAIT)) Object.assign(c, { st: 'go', dir: 1, v: CART }); } else if (mine && c.t > WAIT) {
        if (!c.d && tr.lever) c.way = s.levers[tr.lever];
        Object.assign(c, { st: 'go', dir: c.d ? -1 : 1, v: 0 });
        s.events.push({ type: 'roll', track: i });
      } else if (!mine && !oneWay && p.ground && p.off !== i) {
        // Waiting at a stop where the cart isn't? It comes to get you.
        const near = ([x, y]) => Math.abs(p.x - x) < 3.5 && Math.abs(p.y - y) < 0.6, start = near(tr.ways[0][0]), way = tr.ways.findIndex((w) => near(w[w.length - 1]));
        if (start ? c.d > 0 : way >= 0 && (c.d === 0 || c.way !== way)) Object.assign(c, { st: 'fetch', to: start ? null : way, v: 0 });
      }
      return;
    }
    if (c.st === 'fetch') {
      if (c.to != null && !c.d) c.way = c.to;
      L = trackLong(tr.ways[c.way]);
      c.dir = c.to === c.way ? 1 : -1;
      c.v = Math.min(EMPTY, c.v + 14 * h);
      c.d = Math.max(0, Math.min(L, c.d + c.dir * c.v * h));
      if ((c.to == null && !c.d) || (c.to === c.way && c.d === L)) Object.assign(c, { st: 'idle', v: 0, t: 0 });
      return;
    }
    // Rolling along. Mind your head!
    const x0 = cartAt(s, i).x;
    c.v = Math.min(CART, c.v + 9 * h);
    c.d = Math.max(0, Math.min(L, c.d + c.dir * c.v * h));
    const x1 = cartAt(s, i).x;
    if (mine && !p.low) for (const [track, bx] of s.map.beams ?? []) if (track === i && (x0 - bx) * (x1 - bx) <= 0 && x0 !== x1) { bubbleUp(s, 'beam'); return; }
    if (c.d > 0 && c.d < L) return;
    if (tr.crash) { s.events.push({ type: 'smash', x: x1, y: cartAt(s, i).y }); Object.assign(c, { st: 'gone', t: 0, v: 0 }); if (mine) bubbleUp(s, 'crash'); return; }
    Object.assign(c, { st: tr.pace ? 'gone' : 'idle', t: 0, v: 0 });
    if (mine) { const q = cartAt(s, i); Object.assign(p, { cart: null, off: i, x: q.x, y: q.y, vx: 0, vy: 0, ground: true, low: false }); s.events.push({ type: 'arrive', track: i }); }
  });
}
/** Levers flip when you get to them. */
function levers(s) {
  const p = s.me;
  for (const l of s.map.levers ?? []) {
    const near = Math.abs(p.x - l.x) < 0.5 && Math.abs(p.y - l.y) < 0.4;
    if (near && s.pulling !== l.kind) { s.levers[l.kind] ^= 1; s.pulling = l.kind; s.events.push({ type: 'lever', kind: l.kind, on: s.levers[l.kind], x: l.x, y: l.y }); } else if (!near && s.pulling === l.kind && Math.abs(p.x - l.x) > 0.8) s.pulling = null;
  }
}

/** You made a noise: sleepers near enough wake up, and walkers come to see. */
export function noise(s, far) {
  const p = s.me, q = s.queen;
  for (const a of s.ants) {
    if (Math.hypot(a.x - p.x, (a.y - p.y) * 1.4) > far) continue;
    if (a.st === 'sleep') { a.st = 'awake'; a.t = 3.6; a.dir = Math.sign(p.x - a.x) || 1; s.events.push({ type: 'woke', x: a.x, y: a.y }); } else if (a.st === 'walk' || a.st === 'pause' || a.st === 'huh') { a.st = 'seek'; a.tx = Math.max(a.lo, Math.min(a.hi, p.x)); a.dir = Math.sign(p.x - a.x) || a.dir; }
  }
  if (q && inHall(s, p.x, p.y) && !q.awake && Math.abs(p.x - q.x) < 11) {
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
  const [x, y] = s.map.lanterns[s.lantern];
  return Math.abs(s.me.x - x - 0.5) < HOME && s.me.y <= y + 0.1 && s.me.y > y - 3;
}
function sees(s, a) {
  const p = s.me;
  if (p.hid || p.cart != null || atHome(s) || p.bubble || p.safe > 0 || a.st === 'sleep' || a.st === 'dizzy') return false;
  if (p.dressed && !(a.kind === 'teacher' && Math.abs(p.vx) < 1 && !p.rope)) return false; // (just another ant)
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
  a.see = Math.max(0, Math.min(1, a.see + (seen ? h / (p.dressed ? WONDER : NOTICE) : -h * 1.2)));
  if (p.dressed && seen && a.see > 0.3 && !a.asked) { a.asked = true; s.events.push({ type: 'hmm' }); } else if (!a.see) a.asked = false;
  a.hi5 = Math.max(0, (a.hi5 ?? 0) - h);
  if (p.dressed && !a.hi5 && a.st === 'walk' && Math.abs(p.x - a.x) < 1.6 && Math.abs(p.y - a.y) < 0.5) { a.hi5 = 5; s.events.push({ type: 'hello', x: a.x, y: a.y }); }
  if (a.see >= 1 && a.st !== 'chase') { undress(s); a.st = 'chase'; a.t = 2.2; s.events.push({ type: 'spotted', x: a.x, y: a.y }); }
  if (a.st === 'walk') { if (!go(WALK)) { a.st = 'pause'; a.t = 1; } } else if (a.st === 'pause') { if (a.t <= 0) { a.dir = a.x >= a.hi ? -1 : a.x <= a.lo ? 1 : -a.dir; a.st = 'walk'; } } else if (a.st === 'chase') {
    if (seen) a.t = 2.2;
    if (Math.abs(p.x - a.x) > 0.2 && !p.hid) a.dir = Math.sign(p.x - a.x);
    if (Math.abs(p.x - a.x) > 0.3) go(CHASE);
    if (a.t <= 0 || p.hid || p.dressed || p.cart != null || atHome(s)) { a.st = 'huh'; a.t = 1.8; a.see = 0; s.events.push({ type: 'lost', x: a.x, y: a.y }); }
  } else if (a.st === 'seek') {
    if (Math.abs(a.tx - a.x) < 0.25 || !go(SEEK)) { a.st = 'huh'; a.t = 1.8; } else a.dir = Math.sign(a.tx - a.x);
  } else if (a.st === 'awake') {
    if (a.t < 1.8 && a.t + h >= 1.8) a.dir = -a.dir;
    if (a.t <= 0) a.st = 'sleep';
  } else if ((a.st === 'huh' || a.st === 'dizzy') && a.t <= 0) { a.st = a.kind === 'sleeper' ? 'sleep' : 'walk'; }

  // Touching: a bop on the head, or a bubble ride.
  if (p.bubble || p.hid || p.dressed || p.cart != null || p.safe > 0 || atHome(s) || a.st === 'dizzy') return;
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
export function goBack(s) { bubbleUp(s, 'you'); s.events.length = 0; }
function bubbleUp(s, by) {
  const p = s.me, [x, y] = s.map.lanterns[s.lantern];
  p.bubble = { t: 0, x0: p.x, y0: p.y, x1: x + 0.5, y1: y };
  Object.assign(p, { vx: 0, vy: 0, pogo: false, rope: false, low: false, hid: false, dressed: false, cart: null, push: 0 });
  if (by === 'ant' || by === 'queen') s.caught += 1; // (a bump in a mine cart is nobody catching you)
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
    moveCarts(s, h);
    if (p.bubble) return;
    moveMe(s, keys, h);
    levers(s);
    const hid = p.low && p.ground && s.map.mushrooms.some(([x, y]) => Math.abs(p.x - x - 0.5) < 0.75 && Math.abs(p.y - y) < 0.1);
    if (hid && !p.hid) s.events.push({ type: 'hide' });
    p.hid = hid;
    if (p.ground && !p.low && Math.abs(p.vx) > 1 && tileAt(s, p.x, p.y + 0.1) === '~') { if ((p.crunch = (p.crunch ?? 0) - h) <= 0) { p.crunch = 0.34; s.events.push({ type: 'crunch', x: p.x, y: p.y }); noise(s, 5); } }
    pickUp(s);
  }
  for (const a of s.ants) moveAnt(s, a, h);
  // The Queen: noise makes her stir, then her eyes open, then she looks about.
  const q = s.queen;
  if (!q) return;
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
  s.map.lanterns.forEach(([x, y], i) => { if (i !== s.lantern && Math.abs(p.x - x - 0.5) < 0.6 && p.y < y + 0.6 && p.y > y - 3) { s.lantern = i; // (jumping past lights it too)
    s.events.push({ type: 'lantern', x: x + 0.5, y }); } });
  const { chute } = s.map;
  if (Math.abs(p.x - chute.x - 0.5) < 0.6 && Math.abs(p.y - chute.y) < 0.4) {
    if (found(s) === CANDIES) { s.phase = 'out'; s.outT = 0; p.pogo = p.low = false; p.dressed = false; p.x = chute.x + 0.5; s.events.push({ type: 'out' }); } else if (s.t - s.nagged.notYet > 4) { s.nagged.notYet = s.t; s.events.push({ type: 'notYet', left: CANDIES - found(s) }); }
  }
}

/**
 * Which way next? The nearest thing you can get to (a candy, a key, or the
 * way out), and a spot a little way along the road there: { x, y, what }.
 */
export function hint(s, ahead = 6) {
  const { cols, rows } = s.map, goals = new Map(), put = (o, what) => goals.set(at(s.map, Math.floor(o.x), Math.floor(o.y - 0.5)), { ...o, what });
  for (const c of s.candies) if (!c.got) put(c, 'candy');
  for (const k of s.keys) if (!k.got) put(k, 'key');
  if (found(s) === CANDIES) { goals.clear(); put({ x: s.map.chute.x + 0.5, y: s.map.chute.y }, 'out'); }
  const shut = (c, r) => { const k = s.tiles[at(s.map, c, r)]; return k === '#' || k === '~' || s.doors.some((d) => !d.open && !s.keys.find((q) => q.kind === d.kind).got && c === d.x && r >= d.y && r < d.y + d.high); };
  const from = at(s.map, Math.floor(s.me.x), Math.floor(s.me.y - 0.5)), came = new Map([[from, -1]]), q = [from];
  for (let i = 0; i < q.length; i++) {
    const n = q[i], c = n % cols, r = Math.floor(n / cols);
    if (goals.has(n)) {
      const road = [];
      for (let k = n; k !== -1; k = came.get(k)) road.unshift(k);
      if (road.length <= ahead) return goals.get(n);
      const k = road[ahead];
      return { x: (k % cols) + 0.5, y: Math.floor(k / cols) + 1, what: goals.get(n).what, far: true };
    }
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c2 = c + dc, r2 = r + dr, k = at(s.map, c2, r2);
      if (c2 < 0 || r2 < 0 || c2 >= cols || r2 >= rows || came.has(k) || shut(c2, r2)) continue;
      came.set(k, n); q.push(k);
    }
  }
  return null;
}
