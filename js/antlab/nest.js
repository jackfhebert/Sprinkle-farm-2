// Sugar Ants, the sneaking levels (Into the Anthill and the ones under it),
// seen from the side. The farmer sneaks through the anthill, past ants as big
// as he is, to find all 10 candies, then rides the fizz chute out. Pure rules,
// no DOM; nestmaps.js has the maps.
// Everything is measured in tiles; y grows downwards, and somebody's (x, y)
// is the middle of their feet. Getting caught only means floating back to the
// last lantern in a bubble: every candy and key you found stays found.

import { HOMES, MAPS } from './nestmaps.js';
import { hotStep } from './nesthot.js';
import { ENDING, blows, bouncers, landOnSlide, ontoSlide, sliding, tickle, tubesNow, valve, wetStep } from './nestwet.js';
import { FLASH, beltPush, callLift, flip, isOut, lifting, makings, overlay, pushYarn, windMover, windStep, woolly, wound } from './nestwind.js';
import { SLIDY, bonkDryer, chase, foldHere, slippy, splosh, springy, swapped } from './nestink.js';
import { blown, handAt, inCloud, muffled, musicStep, pace, powder, touchMusic, twang } from './nestmusic.js';
import { airStep, basketAt, breeze, cupAt, ferry, frizzy, grabRod, sailing, ting, zipping } from './nestair.js';
import { marshAt, napStep, sinking, windUp } from './nestnap.js';
import { clinging, hoop, pull, riseAt, risen, sizeUp, spring } from './nestdrop.js';
export { HOMES, MAPS, slippy };
export const CANDIES = 10;
export const STAR_CAUGHT = [2, 6]; // caught at most this often for 3 and 2 stars

const RUN = 5.2, SNEAK = 2.1, CLIMB = 3.8, GRAV = 27, FALL = 15;
const JUMP = 11.8, BOING = 15.8, BOP = 8.2, LATE = 0.15; // jump; pogo with jump held; pogo without
const HALF = 0.28, TALL = 1.45, LOW = 0.82;
export const SIGHT = 5.5, SIGHT_LOW = 3;     // how far an ant sees you, and when you're ducking
export const HOME = 1.1;                     // how far your lantern's glow keeps you safe
const NOTICE = 0.55;                         // seconds of being seen before "Hey!"
const PERCH = 2.6;                           // an owl on a perch looks the other way this often (seconds)
const WALK = 1.5, SEEK = 2.5, CHASE = 3.7;
const DIZZY = 5, BUBBLE = 1.7, SAFE = 1.4;
export const QUEEN_WAIT = 1.7, QUEEN_LOOK = 3.2; // her eyes open: this long to hide, then she looks about

const MARCH = 3;                             // walking in a costume
const OFFBEAT = 0.8;                         // and how long you can move when the choir isn't singing
const WONDER = 1.5;                          // a teacher's first look at an ant who isn't marching (seconds)
export const CART = 6;                       // how fast a cart rolls
const REACH = 1.35;                          // how far over your feet your hands hold on
const PULL = 0.32;                           // seconds to pull yourself up a ledge
const SWIM = 3.3, FLOAT = 0.75;              // how fast you swim; how deep you sit in the syrup
export const CRUMBLE = 0.7, MEND = 3;        // a crumbly biscuit lasts this long, and is back after this
export const SHOTS = 3, STUCK = 9;           // a gum blaster's shots; how long gum holds an ant (seconds)
export const GLIDE = 2.3;                    // how fast you sink, gliding
const TUBE = 15;                             // and how fast a honey-tube is
export const LAMP = 0.8, DROP = 0.45, STARS = 9; // how long the lamplight takes to find you; how long a chandelier falls, and crows see stars
export const LOOKOUT = 7;                    // seconds at the Burglar's window
const EMPTY = 11, WAIT = 0.55, SEAT = 0.35;  // coming to fetch you; before it sets off; how high you sit

// ---- The map -----------------------------------------------------------------------------------

const at = (m, c, r) => r * m.cols + c;
/** The tiles: # earth, ~ cracker, = shelf, % crumbly shelf, | rope, T top of a rope (a shelf too), D a door's place, "," a hidden room (and the way in), . air. */
function carve(m) {
  const g = new Array(m.cols * m.rows).fill('#');
  for (const [x, y, w, h] of m.rooms) for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) g[at(m, c, r)] = '.';
  for (const [x, y, w, h] of m.posts ?? []) for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) g[at(m, c, r)] = '#';
  for (const { wall, room } of m.secrets ?? []) for (const [x, y, w, h] of [wall, room]) for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) g[at(m, c, r)] = ',';
  for (const [x, y, h] of m.bars ?? []) for (let r = y; r < y + h; r++) g[at(m, x, r)] = 'H';
  for (const { block } of m.spans ?? []) if (block) for (let r = block[1]; r < block[1] + block[3]; r++) for (let c = block[0]; c < block[0] + block[2]; c++) g[at(m, c, r)] = 'X';
  for (const d of m.doors) for (let r = d.y; r < d.y + d.high; r++) g[at(m, d.x, r)] = 'D';
  for (const [x, top, bottom] of m.ropes) for (let r = top; r < bottom; r++) g[at(m, x, r)] = r === top ? 'T' : '|';
  for (const [x, y, w] of m.shelves) for (let c = x; c < x + w; c++) g[at(m, c, y)] = '=';
  for (const [x, y, w, odd] of m.swaps ?? []) for (let c = x; c < x + w; c++) g[at(m, c, y)] = odd ? 'b' : 'a';
  for (const [x, y, w] of m.crumbly ?? []) for (let c = x; c < x + w; c++) g[at(m, c, y)] = '%';
  for (const [x, y, w] of m.crackers) for (let c = x; c < x + w; c++) g[at(m, c, y)] = '~';
  return g;
}

// ---- A game ------------------------------------------------------------------------------------

/** saved: what `saveOf` gave back, to carry on where you were. which: a map (0 is Into the Anthill). */
export function newNest(saved = null, which = 0) {
  const map = MAPS[which];
  const has = (list, i) => Array.isArray(list) && list.includes(i);
  const s = {
    map, which, spans: (map.movers ?? []).map(spanOf), tiles: carve(map), t: 0, clock: 0, phase: 'play', events: [],
    candies: map.candies.map(([x, y], id) => ({ id, x, y, got: has(saved?.candies, id) })),
    keys: map.keys.map(([kind, x, y]) => ({ kind, x, y, got: has(saved?.keys, kind) })),
    cubes: map.cubes.flatMap(([x, y, n]) => Array.from({ length: n }, (_, i) => ({ x: x + i, y }))).map((q, id) => ({ ...q, id, got: has(saved?.cubes, id) })),
    doors: map.doors.map((d) => ({ ...d, open: has(saved?.doors, d.kind) })),
    ants: map.folk.map(([kind, x, y, lo = x, hi = x, dir = 1], id) => ({ id, kind, x, y, lo, hi, dir, st: kind === 'sleeper' ? 'sleep' : 'walk', t: 0, see: 0, gait: 0 })),
    queen: map.queen ? { ...map.queen, stir: 0, awake: 0 } : null,
    levers: Object.fromEntries((map.levers ?? []).map((l) => [l.kind, has(saved?.levers, l.kind) ? 1 : 0])),
    carts: (map.tracks ?? []).map(() => ({ way: 0, d: 0, v: 0, dir: 0, st: 'idle', t: 0 })),
    secrets: (map.secrets ?? []).map((_, i) => has(saved?.secrets, i)),
    baby: map.baby ? { x: map.baby[0], y: map.baby[1], got: Boolean(saved?.baby) } : null,
    crumbs: {}, // crumbly biscuits you've stood on: tile -> seconds (over 0: about to go; under: gone)
    gum: Math.max(0, Math.min(9, Math.floor(saved?.gum) || 0)), shots: [],
    blasters: (map.blasters ?? []).map(([x, y]) => ({ x, y, away: 0 })),
    monster: map.monster ? { ...map.monster, st: 'drift', t: 0, dir: 1, vx: 0, vy: 0 } : null,
    lantern: map.lanterns[saved?.lantern] ? saved.lantern : 0,
    caught: Math.max(0, Math.floor(saved?.caught) || 0), secs: Math.max(0, saved?.secs || 0),
    lost: 0, // seconds since you last found something
    nagged: { locked: -9, notYet: -9, gate: -9 }, // when it last told you
  };
  const [x, y] = map.lanterns[s.lantern];
  s.over = overlay(map); s.made = Object.fromEntries(makings(map).filter((q) => has(saved?.made, q.kind)).map((q) => [q.kind, true])); s.madeAt = {}; s.balls = (map.balls ?? []).map((b) => b.x);
  s.rolling = {}; s.records = []; // pearls on their way to a door, and records playing
  s.drops = (map.chandeliers ?? []).map(() => 0); // seconds since each one was let go (0: it's up there)
  s.me = { faint: false, glare: 0, x: x + 0.5, y, vx: 0, vy: 0, dir: 1, ground: true, low: false, rope: false, pogo: false, hid: false, bubble: null, safe: SAFE, gait: 0, cut: false, was: {}, dressed: false, cart: null, off: null, push: 0, hang: null, swim: false, on: null, leap: false, since: 9, tube: null, glide: false };
  return s;
}
/** What to remember, so nothing you found is ever lost. */
export const saveOf = (s) => ({
  candies: s.candies.filter((c) => c.got).map((c) => c.id), keys: s.keys.filter((k) => k.got).map((k) => k.kind), cubes: s.cubes.filter((c) => c.got).map((c) => c.id),
  doors: s.doors.filter((d) => d.open).map((d) => d.kind), lantern: s.lantern, caught: s.caught, secs: Math.round(s.secs), levers: Object.keys(s.levers).filter((k) => s.levers[k]),
  secrets: s.secrets.flatMap((got, i) => (got ? [i] : [])), baby: Boolean(s.baby?.got), gum: s.gum, made: Object.keys(s.made),
});
export const found = (s) => s.candies.filter((c) => c.got).length;
/** Got everything you need for the way out? (The music box needs its pieces too.) */
export const ready = (s) => found(s) === CANDIES && (s.map.pieces ?? s.map.shards ?? []).every((k) => s.keys.find((q) => q.kind === k).got);
export const pieces = (s) => (s.map.pieces ?? s.map.shards ?? []).filter((k) => s.keys.find((q) => q.kind === k).got).length;
export const takeEvents = (s) => s.events.splice(0);
export function summary(s) {
  const stars = s.caught <= STAR_CAUGHT[0] ? 3 : s.caught <= STAR_CAUGHT[1] ? 2 : 1;
  return { won: s.phase === 'won', stars: s.phase === 'won' ? stars : 0, caught: s.caught, secs: Math.floor(s.secs), cubes: s.cubes.filter((c) => c.got).length, allCubes: s.cubes.length };
}
export const roomAt = (s, x, y) => s.map.rooms.find(([rx, ry, w, h]) => x >= rx && x < rx + w && y - 0.5 >= ry && y - 0.5 < ry + h) ?? null;

export const tileAt = (s, x, y) => { const c = Math.floor(x), r = Math.floor(y); return c < 0 || r < 0 || c >= s.map.cols || r >= s.map.rows ? '#' : tileNow(s, at(s.map, c, r)); };
/** (a bridge that's been made, or whatever was there before) */
const tileNow = (s, n) => { const o = s.over && s.over[n]; return o && s.made[o.kind] ? o.as : s.tiles[n]; };
export function solidAt(s, x, y) {
  const k = tileAt(s, x, y);
  if (k === '#' || k === '~' || k === 'X') return true;
  if (k === 'H') return !(s.me.size < 0);
  if (k !== 'D') return false;
  for (const d of s.doors) if (!d.open && Math.floor(x) === d.x && y >= d.y && y < d.y + d.high) return true;
  return false;
}
const isRope = (k) => k === '|' || k === 'T';
const isShelf = (k) => k === '=' || k === 'T';
const holds = (s, x, y) => { const k = tileAt(s, x, y); return isShelf(k) || swapped(k, s.me) || (k === '%' && !((s.crumbs[at(s.map, Math.floor(x), Math.floor(y))] ?? 0) < 0)); };
/** Is there room for you with your feet here? (Asked many times a step, so it looks at each tile only once.) */
function roomFor(s, x, y, high) { return clearUp(s, x - HALF, y, high) && clearUp(s, x + HALF, y, high); }
function clearUp(s, x, y, high) {
  for (let up = 0.02, last = NaN; ; up += 0.7) {
    const u = up < high ? up : high, r = Math.floor(y - u);
    if (r !== last && solidAt(s, x, y - u)) return false;
    if (u === high) return true; last = r;
  }
}

/** Room to stand here? */
export const cleared = (s, x, y) => roomFor(s, x, y, s.me.low ? LOW : TALL);

// ---- Things that move by the clock --------------------------------------------------------------

/** Where a sliding biscuit (or a balloon, or a snowball) is: the middle of its top. */
export function moverAt(s, i, clock = s.clock) {
  const m = s.map.movers[i];
  if (m.rise) return riseAt(m, clock);
  if (m.tick) return handAt(m, clock);
  if (m.drift) return basketAt(s, i, m);
  if (m.note) return cupAt(s, m);
  if (m.sink) return marshAt(s, i, m);
  if (m.lift || m.swing || m.chime != null) return windMover(s, i, m, clock);
  if (m.ring) { const [x, y, wide, high] = m.ring, a = (clock / m.period + (m.phase ?? 0)) * Math.PI * 2; return { x: x + Math.cos(a) * wide, y: y + Math.sin(a) * high }; }
  const { from: [x0, y0], to: [x1, y1], period } = m, k = (1 - Math.cos(clock / period * Math.PI * 2)) / 2;
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k };
}
/** The box the middle of a mover's top never leaves ([left, right, top, bottom]), if that's easy to say: nobody outside it can land there. */
function spanOf(m) {
  if (m.sink && !m.drift) return null;
  const box = (x, wide, y, high) => [x - Math.abs(wide), x + Math.abs(wide), y - Math.abs(high), y + Math.abs(high)];
  if (m.drift) { const [x, y] = m.from, x1 = x + m.drift[0] * m.sink, y1 = y + m.drift[1] * m.sink; return [Math.min(x, x1), Math.max(x, x1), Math.min(y, y1), Math.max(y, y1)]; }
  if (m.note) return [m.x, m.x, Math.min(...m.note), Math.max(...m.note)];
  if (m.rise) return [m.rise[0] - 0.3, m.rise[0] + 0.3, Math.min(m.rise[1], m.rise[2]), Math.max(m.rise[1], m.rise[2])];
  if (m.tick) return box(m.tick[0], m.tick[2], m.tick[1], m.tick[2]);
  if (m.lift) return [m.x, m.x, -Infinity, Infinity];
  if (m.swing) { const [x, y, long, far] = m.swing; return Math.abs(far) < Math.PI / 2 ? [x - Math.sin(Math.abs(far)) * long, x + Math.sin(Math.abs(far)) * long, y + Math.cos(far) * long, y + long] : box(x, long, y, long); }
  if (m.chime != null) return box(m.from[0], 0, m.from[1], 0);
  if (m.ring) return box(m.ring[0], m.ring[2], m.ring[1], m.ring[3]);
  return [Math.min(m.from[0], m.to[0]), Math.max(m.from[0], m.to[0]), Math.min(m.from[1], m.to[1]), Math.max(m.from[1], m.to[1])];
}
/** The top of the syrup: it waits at high tide and at low tide, and slides between. */
export function tide(s, clock = s.clock) {
  const { high, low, period } = s.map.syrup, w = -Math.cos(clock / period * Math.PI * 2) * 1.5, k = (Math.max(-1, Math.min(1, w)) + 1) / 2;
  return low + (high - low) * k;
}
const inPool = (s, x, y) => Boolean(s.map.syrup?.pools.some(([rx, ry, w, h]) => x >= rx && x < rx + w && y > ry && y <= ry + h + 0.01));
/** How deep your feet are in syrup (0: dry). */
export const depth = (s, x, y) => (inPool(s, x, y) ? Math.max(0, y - tide(s)) : 0);
/** Is the band playing? Then nobody hears a thing. */
export const loud = (s) => Boolean(s.map.drums && s.t % s.map.drums.period < s.map.drums.loud);

// ---- You ---------------------------------------------------------------------------------------

// (moveMe runs more often than anything else, so what it needs little functions for is out here: that keeps it quick.)
const ventBy = (s, p) => s.map.vents.find((v) => Math.abs(p.x - v[0] - 0.5) < 0.6 && p.y <= v[1] + 0.01 && p.y > v[1] - v[2] && blows(s, v) && (!s.map.clocks || p.odd));
const pegBy = (s, p) => s.map.pegs.some(([x, y]) => Math.abs(p.x - x - 0.5) < 0.4 && p.y === y);
const roomIn = (s) => (x, y) => roomFor(s, x, y - 0.01, TALL);
/** One step of walking, jumping, climbing and bouncing. Nobody else in it, so a robot can try things out. */
export function moveMe(s, keys, h) {
  const p = s.me, was = p.was;
  const side = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const fresh = { up: keys.up && !was.up, pogo: keys.pogo && !was.pogo, down: keys.down && !was.down };
  p.was = { up: Boolean(keys.up), pogo: Boolean(keys.pogo), down: Boolean(keys.down) };
  p.glide = false;
  if (p.faint) { if (side || fresh.up || !p.ground) { p.faint = false; s.events.push({ type: 'getUp' }); } else { p.vx = 0; p.low = true; return; } } // (dead to the world)
  if (side) p.dir = side;

  if (p.tube) { whoosh(s, h); return; }
  if (p.slide) { sliding(s, fresh.up, h); return; }
  if (p.lift) { lifting(s, h); return; }
  if (p.zap) { zipping(s, h); return; }
  if (s.map.rods && grabRod(s)) return;
  if (s.map.sails && side) sailing(s, side);
  if (s.map.pipes) blown(s);
  if (s.map.bells) touchMusic(s);
  if (p.ground && p.on != null && (fresh.up || fresh.down) && callLift(s, fresh.up ? -1 : 1)) return;
  if (side && p.ground && s.map.slides && ontoSlide(s, side)) return;
  if (fresh.down && p.ground && s.map.tubes && intoTube(s)) return;
  if (p.cart != null) { ride(s, keys, fresh); return; }
  if (board(s)) return;
  if (p.hang) { hanging(s, keys, side, h); return; }
  if (s.map.dew) sizeUp(s);
  if (s.map.hoops) hoop(s);
  if (p.on != null && s.map.movers[p.on].rise && !risen(s.map.movers[p.on], s.clock)) { p.on = null; p.ground = false; s.events.push({ type: 'popped' }); }
  if (p.on != null) { // a ride on a moving biscuit
    const a = moverAt(s, p.on, s.clock - h * pace(s)), b = moverAt(s, p.on);
    if (roomFor(s, p.x + b.x - a.x, b.y - 0.01, p.low ? LOW : TALL)) p.x += b.x - a.x;
    p.y = b.y;
  }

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
    if (go > 0 && s.map.soggy && Math.floor(y) > Math.floor(p.y - 1e-6) && !isRope(tileAt(s, p.x, y)) && holds(s, p.x, y)) { p.y = Math.floor(y); p.rope = false; p.ground = true; return; } // (down on a deck)
    p.y = y;
    if (!isRope(tileAt(s, p.x, y - 0.05)) && !isRope(tileAt(s, p.x, y - 0.9))) p.rope = false; // (off the end of it)
    return;
  }
  if (swimming(s, keys, side, fresh, h)) return;
  if (s.map.membranes && clinging(s, side, fresh, keys, h, roomIn(s))) return;

  if (keys.down && p.pogo) p.pogo = false; // (down puts it away: time to duck, or climb)
  else if (fresh.pogo) { p.pogo = !p.pogo; p.leap = false; p.since = 9; p.low = false; undress(s); s.events.push({ type: 'pogo', on: p.pogo }); }
  // On the pogo, a tap of jump counts whenever it comes: just after a little
  // bounce it makes it a big one, and in the air it's saved for the next.
  p.since += h;
  if (p.pogo && fresh.up) {
    if (p.since < LATE && p.vy < 0) { p.vy -= BOING - BOP; p.since = 9; s.events.push({ type: 'boing', big: true }); noise(s, 6.5); } else p.leap = true;
  }
  // Ducking: slow and quiet, and it fits where ants don't.
  const want = keys.down && p.ground;
  p.low = want || (p.low && !roomFor(s, p.x, p.y, TALL));
  if (p.low && p.dressed && !roomFor(s, p.x, p.y, TALL)) undress(s);
  const high = p.low ? LOW : TALL;

  const top = p.low ? SNEAK : p.dressed ? MARCH : RUN, push = !p.ground ? 26 : s.map.slick && slippy(s) ? SLIDY : 40;
  if (p.ground) p.push = 0;
  const goal = (p.push ? p.push + side * 2.6 : side * top) + (s.map.breezes && !p.ground ? breeze(s) : 0); // (jumping out of a cart, you fly along with it)
  p.vx += Math.max(-push * h, Math.min(push * h, goal - p.vx));
  if (fresh.up && p.ground && !p.low && !p.pogo) { p.vy = -JUMP * spring(p) * (s.map.rulers ? springy(s) : 1); p.ground = false; p.cut = false; if (s.map.swaps && !s.map.clocks) p.odd = !p.odd; undress(s); s.events.push({ type: 'jump' }); if (s.map.rods) frizzy(s); if (s.map.prongs) twang(s); }
  if (!keys.up && !p.cut && p.vy < -4 && !p.pogo) { p.vy *= 0.5; p.cut = true; } // (a little tap: a little hop)
  p.vy = Math.min(FALL, p.vy + GRAV * pull(s) * h);
  const vent = s.map.vents.length ? ventBy(s, p) : null;
  if (s.map.glider && keys.up && !p.ground && !p.pogo && p.vy > GLIDE) { p.vy = GLIDE; p.glide = true; p.push = 0; } // (a canopy soon stops you whooshing along)
  if (vent && !keys.down && (!s.map.choir || loud(s))) { p.vy += (-7.5 - p.vy) * Math.min(1, h * 9); p.cut = true; p.pogo = false; undress(s); }

  // Sideways, then up and down.
  let nx = p.x + p.vx * h + (p.ground && s.map.belts ? beltPush(s, h) : 0);
  if (s.map.balls) nx = pushYarn(s, nx, h);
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
      if (hard || (holds(s, p.x + dx, ny + 1e-6) && p.y <= r + 0.02)) floor = Math.min(floor ?? 99, r);
    }
    p.on = null;
    for (let i = 0; i < (s.map.movers?.length ?? 0); i++) {
      const span = s.spans[i], near = s.map.movers[i].wide / 2 + 0.2; if (span && (p.x < span[0] - near || p.x > span[1] + near || p.y > span[3] + 0.2 || ny < span[2] - 0.01)) continue;
      const m = moverAt(s, i);
      if (isOut(s.map.movers[i], s.clock) && (!s.map.movers[i].rise || risen(s.map.movers[i], s.clock)) && Math.abs(p.x - m.x) < s.map.movers[i].wide / 2 + 0.15 && p.y <= m.y + 0.16 && ny >= m.y - 0.001 && (floor == null || m.y < floor || (s.map.movers[i].lift && m.y === floor))) { floor = m.y; p.on = i; }
    }
    const boings = p.vy > 1 ? bouncers(s) : []; for (let i = 0; i < boings.length; i++) if (Math.abs(p.x - boings[i][0]) < 0.9 && p.y <= boings[i][1] - 0.85 && ny >= boings[i][1] - 0.95) { // a jelly beetle: boing!
      const [x, y] = boings[i];
      p.y = y - 0.95; p.vy = keys.up ? -20 : -15.5; p.cut = true; p.pogo = false;
      if (s.map.jars) splosh(s, x, y); if (s.map.rods && !s.map.plain?.some((q) => q[0] === x && q[1] === y)) p.fuzz = true;
      s.events.push({ type: 'bounce', x, y, i });
      return;
    }
    if (floor == null && s.map.slides && landOnSlide(s, ny)) return;
    if (floor == null && grab(s, side, ny)) return;
    if (floor != null) { ny = floor; p.vy = 0; p.ground = true; p.cut = true; }
  } else if (!roomFor(s, p.x, ny, high)) { ny = p.y; p.vy = 0; p.cut = true; }
  if (p.vy < 0) p.on = null;
  p.y = ny;
  if (s.map.movers) { tickle(s, h); if (s.map.nap) sinking(s, h); if (s.map.air) ferry(s, h); }
  if (s.map.forks) ting(s);
  if (p.ground && s.map.puffs) powder(s, fell);
  if (s.map.clocks) windUp(s);
  if (s.map.dryers) bonkDryer(s);
  if (s.map.creases && p.low && p.ground) foldHere(s);
  if (p.ground && s.map.crumbly) for (const dx of [-HALF, HALF]) if (tileAt(s, p.x + dx, p.y + 0.05) === '%') { const n = at(s.map, Math.floor(p.x + dx), Math.floor(p.y + 0.05)); if (s.crumbs[n] == null) { s.crumbs[n] = CRUMBLE; s.events.push({ type: 'crumbly', x: Math.floor(p.x + dx) + 0.5, y: p.y }); } }
  if (p.ground && !p.dressed && !p.pogo && !p.low && s.map.pegs && pegBy(s, p)) { p.dressed = true; s.events.push({ type: 'dressed' }); }
  const soft = p.ground && s.map.wool ? woolly(s, fell, keys.up) : 0;
  if (soft) { p.vy = -soft; p.ground = false; p.cut = true; s.events.push({ type: 'soft', big: soft > 9 }); return; }
  if (p.ground && p.pogo) {
    if (s.map.cards) flip(s);
    const big = Boolean(keys.up || p.leap);
    p.vy = (big ? -BOING : -BOP) * spring(p); p.ground = false; p.cut = true; p.leap = false; p.since = big ? 9 : 0;
    s.events.push({ type: 'boing', big });
    noise(s, big ? 6.5 : 4);
  } else if (p.ground && fell > 13.5) { s.events.push({ type: 'thump' }); noise(s, 4); }
}

/** Falling past the edge of some ground, pushing towards it? Hold on! */
function grab(s, side, ny) {
  const p = s.me;
  if (!side || p.low) return false;
  const c = Math.floor(p.x + side * (HALF + 0.14)), r = Math.round(ny - REACH);
  if (Math.abs(ny - REACH - r) > 0.22 || !solidAt(s, c + 0.5, r + 0.5) || solidAt(s, c + 0.5, r - 0.5) || solidAt(s, p.x, r - 0.5)) return false;
  if (!roomFor(s, c + 0.5 - side * 0.15, r, TALL)) return false;
  Object.assign(p, { hang: { side, x: c + 0.5 - side * 0.15, y: r, t: 0 }, y: r + REACH, vx: 0, vy: 0, pogo: false, swim: false, push: 0, cut: true, dir: side });
  s.events.push({ type: 'grab' });
  return true;
}
/** Holding on to a ledge: up (or towards it) pulls you up, down lets go. */
function hanging(s, keys, side, h) {
  const p = s.me, g = p.hang;
  if (!g.t && (keys.down || side === -g.side)) { p.hang = null; p.x -= g.side * 0.12; p.vy = 1; return; }
  if (!g.t && !keys.up && side !== g.side) return;
  if (!g.t) { g.x0 = p.x; g.y0 = p.y; }
  p.hang = { ...g, t: g.t + h / PULL };
  const k = Math.min(1, p.hang.t);
  p.y = g.y0 + (g.y - g.y0) * Math.min(1, k * 1.5);
  p.x = g.x0 + (g.x - g.x0) * Math.max(0, k * 3 - 2);
  if (k >= 1) Object.assign(p, { hang: null, x: g.x, y: g.y, ground: true, vy: 0 });
}
/** In deep syrup you swim: you float up on your own, down dives, and a jump at the top hops you out. */
function swimming(s, keys, side, fresh, h) {
  const p = s.me, deep = s.map.syrup ? depth(s, p.x, p.y) : 0;
  if (deep < (p.swim ? FLOAT - 0.3 : FLOAT)) { p.swim = false; return false; }
  if (!p.swim) { p.swim = true; s.events.push({ type: 'plop' }); undress(s); }
  if (fresh.pogo) s.events.push({ type: 'noPogo' });
  Object.assign(p, { pogo: false, low: false, on: null, push: 0, ground: false });
  const top = deep < FLOAT + 0.3;
  if (fresh.up && top) { p.vy = -9.6; p.swim = false; p.cut = true; p.y -= 0.35; s.events.push({ type: 'splash' }); return true; }
  const goal = keys.down ? SWIM : keys.up ? -SWIM * 1.15 : -2.4;
  p.vx += Math.max(-14 * h, Math.min(14 * h, side * SWIM - p.vx));
  p.vy += Math.max(-22 * h, Math.min(22 * h, goal - p.vy));
  p.gait += (Math.abs(p.vx) + 1.5) * h * 2;
  const nx = p.x + p.vx * h;
  if (roomFor(s, nx, p.y - 0.01, TALL)) p.x = nx; else p.vx = 0;
  let ny = p.y + p.vy * h;
  if (p.vy < 0 && inPool(s, p.x, ny)) ny = Math.max(ny, Math.min(p.y, tide(s) + FLOAT)); // (no higher than the top)
  if (solidAt(s, p.x - HALF, ny + 1e-6) || solidAt(s, p.x + HALF, ny + 1e-6)) { ny = Math.floor(ny + 1e-6); p.vy = 0; } else if (!roomFor(s, p.x, ny - 0.01, TALL)) { ny = p.y; p.vy = 0; }
  if (side && top && grab(s, side, ny)) return true;
  if (ny < tide(s) + FLOAT + 0.05) p.vy = Math.max(p.vy, 0);
  p.y = ny;
  return true;
}
/** Into a honey-tube, if you're ducking at the end of one. */
function intoTube(s) {
  const p = s.me;
  for (const [i, pts] of tubesNow(s).entries()) for (const [dir, [x, y]] of [[1, pts[0]], [-1, pts[pts.length - 1]]]) {
    if (Math.abs(p.x - x) > 0.6 || Math.abs(p.y - y) > 0.1) continue;
    Object.assign(p, { tube: { i, dir, d: dir > 0 ? 0 : trackLong(pts) }, vx: 0, vy: 0, pogo: false, low: false, ground: false });
    s.events.push({ type: 'tube' });
    return true;
  }
  return false;
}
/** Along the tube, and out of the other end. */
function whoosh(s, h) {
  const p = s.me, pts = tubesNow(s)[p.tube.i], L = trackLong(pts), d = p.tube.d + p.tube.dir * TUBE * h, end = p.tube.dir > 0 ? d >= L : d <= 0;
  const q = alongTrack(pts, Math.max(0, Math.min(L, d)));
  p.x = q.x; p.y = q.y;
  p.tube = end ? null : { ...p.tube, d };
  if (end) { p.ground = true; s.events.push({ type: 'tubeOut', x: q.x, y: q.y }); }
}
/** Off it falls (there's always another on the peg). A Buzz-Mask stays on, unless they've found you out. */
function undress(s, sure = false) {
  if (!s.me.dressed || (s.map.costume === 'mask' && !sure)) return;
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
  if (p.vy < 0 || p.rope || p.hang) return false;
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
    if (near && s.pulling !== l.kind) { s.map.chandeliers?.forEach((c, i) => { if (c.kind === l.kind && !s.drops[i]) s.drops[i] = 0.001; }); s.levers[l.kind] ^= 1; valve(s, l.kind); s.pulling = l.kind; s.events.push({ type: 'lever', kind: l.kind, on: s.levers[l.kind], x: l.x, y: l.y }); } else if (!near && s.pulling === l.kind && Math.abs(p.x - l.x) > 0.8) s.pulling = null;
  }
}

/** You made a noise: sleepers near enough wake up, and walkers come to see. */
export function noise(s, far) {
  const p = s.me, q = s.queen; far = muffled(s, far);
  if (loud(s) || !far) return;
  for (const a of s.ants) {
    if (Math.hypot(a.x - p.x, (a.y - p.y) * 1.4) > far) continue;
    if (a.st === 'sleep') { a.st = 'awake'; a.t = 3.6; a.dir = Math.sign(p.x - a.x) || 1; s.events.push({ type: 'woke', x: a.x, y: a.y }); } else if (a.st === 'walk' || a.st === 'pause' || a.st === 'huh') { a.st = 'seek'; a.tx = Math.max(a.lo, Math.min(a.hi, p.x)); a.dir = Math.sign(p.x - a.x) || a.dir; }
  }
  if (q && inHall(s, p.x, p.y) && !q.awake && Math.abs(p.x - q.x) < (q.far ?? 11)) {
    q.stir += far > 6 ? 0.5 : 0.3;
    if (q.stir >= 1) { q.stir = 1; q.awake = QUEEN_WAIT + QUEEN_LOOK; s.events.push({ type: 'queen' }); } else s.events.push({ type: 'stir' });
  }
}
const inHall = (s, x, y) => { const [rx, ry, w, h] = s.queen.room; return x >= rx && x < rx + w && y > ry && y <= ry + h; };

// ---- The ants ----------------------------------------------------------------------------------

/** How far ants see you here: in the dark your light gives you away, unless you cover it. */
export const sight = (s, low = false) => (s.map.dark ? (low ? 1.6 : 7) : low ? SIGHT_LOW : SIGHT);
/** Out of it: seeing stars, or stuck in bubblegum. */
const away = (a) => a.st === 'dizzy' || a.st === 'gummed' || a.st === 'dance';
/** How far an ant can see along its row before a wall, up to `far`. */
export function sightline(s, a, far = sight(s)) {
  for (let d = 0.5; d < far; d += 0.25) if (solidAt(s, a.x + a.dir * d, a.y - 1.1) || tileAt(s, a.x + a.dir * d, a.y - 1.1) === ',') return d;
  return far;
}
/** In the glow of your lantern (where you float back to) nobody sees you or catches you. */
export function atHome(s) {
  const [x, y] = s.map.lanterns[s.lantern];
  return Math.abs(s.me.x - x - 0.5) < HOME && s.me.y <= y + 0.1 && s.me.y > y - 3;
}
function sees(s, a) {
  const p = s.me;
  if ((p.faint && a.st !== 'chase') || p.hid || p.tube || p.slide || p.cart != null || atHome(s) || p.bubble || p.safe > 0 || p.swim || a.st === 'sleep' || away(a) || (s.clouds && inCloud(s))) return false;
  if (p.dressed && s.map.costume === 'barrel') { if (Math.abs(p.vx) < 0.3 && p.ground) return false; } // (barrels don't walk)
  else if (p.dressed && s.map.choir) { if (loud(s) || (Math.abs(p.vx) < 0.8 && p.ground)) return false; } // (still, or in time with the song: just another bee)
  else if (p.dressed && !(a.kind === 'teacher' && Math.abs(p.vx) < 1 && !p.rope)) return false; // (just another ant)
  const dx = p.x - a.x, dy = p.y - a.y;
  if (a.st !== 'chase' && dx * a.dir < -0.2) return false;
  const far = sight(s, p.low) + (a.st === 'chase' ? 2 : 0);
  if (Math.abs(dx) > far || dy > 0.9 || dy < -1.9) return false;
  for (let d = 0.25; d < Math.abs(dx); d += 0.25) if (solidAt(s, a.x + Math.sign(dx) * d, a.y - 0.9) || tileAt(s, a.x + Math.sign(dx) * d, a.y - 0.9) === ',') return false;
  return true;
}
function moveAnt(s, a, h) {
  const p = s.me;
  a.t -= h;
  const go = (speed) => { const x = a.x + a.dir * speed * h; a.x = Math.max(a.lo, Math.min(a.hi, x)); a.gait += speed * h * 2.2; return a.x === x; };
  if (!wound(s, a)) { a.see = 0; a.t += h; a.still = true; return; } // (run down: click!)
  a.still = false;
  const seen = sees(s, a);
  a.see = Math.max(0, Math.min(1, a.see + (seen ? h / (!p.dressed ? NOTICE : s.map.choir ? OFFBEAT : WONDER) : -h * 1.2)));
  if (p.dressed && seen && a.see > 0.3 && !a.asked) { a.asked = true; s.events.push({ type: 'hmm' }); } else if (!a.see) a.asked = false;
  a.hi5 = Math.max(0, (a.hi5 ?? 0) - h);
  if (p.dressed && !a.hi5 && a.st === 'walk' && Math.abs(p.x - a.x) < 1.6 && Math.abs(p.y - a.y) < 0.5) { a.hi5 = 5; s.events.push({ type: 'hello', x: a.x, y: a.y }); }
  if (a.see >= 1 && a.st !== 'chase') { undress(s, true); a.st = 'chase'; a.t = 2.2; s.events.push({ type: 'spotted', x: a.x, y: a.y }); }
  if (a.kind === 'perch' && a.st === 'walk') { a.gait += h; if (a.gait > PERCH) { a.gait = 0; a.dir = -a.dir; } } else if (a.st === 'walk') { if (!go(WALK)) { a.st = 'pause'; a.t = 1; } } else if (a.st === 'pause') { if (a.t <= 0) { a.dir = a.x >= a.hi ? -1 : a.x <= a.lo ? 1 : -a.dir; a.st = 'walk'; } } else if (a.st === 'chase') {
    if (seen) a.t = 2.2;
    if (Math.abs(p.x - a.x) > 0.2 && !p.hid) a.dir = Math.sign(p.x - a.x);
    if (Math.abs(p.x - a.x) > 0.3) go(CHASE);
    if (a.t <= 0 || p.hid || p.dressed || p.cart != null || atHome(s)) { a.st = 'huh'; a.t = 1.8; a.see = 0; s.events.push({ type: 'lost', x: a.x, y: a.y }); }
  } else if (a.st === 'seek') {
    if (Math.abs(a.tx - a.x) < 0.25 || !go(SEEK)) { a.st = 'huh'; a.t = 1.8; } else a.dir = Math.sign(a.tx - a.x);
  } else if (a.st === 'awake') {
    if (a.t < 1.8 && a.t + h >= 1.8) a.dir = -a.dir;
    if (a.t <= 0) a.st = 'sleep';
  } else if ((a.st === 'huh' || away(a)) && a.t <= 0) { a.st = a.kind === 'sleeper' ? 'sleep' : 'walk'; }

  // Touching: a bop on the head, or a bubble ride.
  if (p.bubble || p.hid || (p.faint && a.st !== 'chase') || p.tube || p.slide || p.dressed || p.cart != null || p.safe > 0 || atHome(s) || away(a)) return;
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
  Object.assign(p, { vx: 0, vy: 0, pogo: false, rope: false, low: false, hid: false, dressed: false, cart: null, push: 0, hang: null, swim: false, on: null, tube: null, slide: null, lift: null, tickle: 0, faint: false, glare: 0, size: 0, cling: 0, hoop: null, odd: s.map.clocks ? p.odd : false, sink: null, fuzz: false, zap: null });
  if (['ant', 'lamp', 'queen', 'king', 'monster'].includes(by)) s.caught += 1; // (a bump in a mine cart is nobody catching you)
  for (const a of s.ants) if (a.st === 'chase' || a.st === 'seek') { a.st = 'huh'; a.t = 1.5; a.see = 0; }
  s.events.push({ type: 'caught', by });
}

// ---- A step ------------------------------------------------------------------------------------

export const SUNRISE = 13; // seconds of sunrise, with everybody dancing
export const LULLABY = 11; // seconds: the King nods off, and then the party
/** The monster in the syrup: he swims after you, forgets why, and has a rest. */
function moveMonster(s, h) {
  const m = s.monster, p = s.me, [rx, ry, w, high] = m.room, dx = p.x - m.x, dy = p.y - 0.7 - m.y;
  m.t -= h;
  const near = p.swim && Math.hypot(dx, dy) < 8;
  if (m.st === 'drift' && near && m.t <= 0) { m.st = 'chase'; m.t = 3.4; s.events.push({ type: 'monster' }); } else if (m.st === 'chase' && (m.t <= 0 || !p.swim)) { m.st = 'huh'; m.t = 3; s.events.push({ type: 'forgot', x: m.x, y: m.y }); } else if (m.st === 'huh' && m.t <= 0) { m.st = 'drift'; m.t = 1.5; }
  let vx = 0, vy = 0;
  if (m.st === 'chase') { const n = Math.hypot(dx, dy) || 1; vx = dx / n * 2.7; vy = dy / n * 2.7; } else if (m.st === 'drift') { if (m.x < rx + 3) m.dir = 1; if (m.x > rx + w - 3) m.dir = -1; vx = m.dir * 1.1; vy = Math.sin(s.t * 0.7) * 0.4; }
  m.vx += (vx - m.vx) * Math.min(1, h * 2.5); m.vy += (vy - m.vy) * Math.min(1, h * 2.5);
  if (m.st === 'chase' && Math.abs(dx) > 0.4) m.dir = Math.sign(dx);
  m.x = Math.max(rx + 2, Math.min(rx + w - 2, m.x + m.vx * h));
  m.y = Math.max(Math.min(tide(s) + 1.5, ry + high - 1.3), Math.min(ry + high - 1.3, m.y + m.vy * h));
  if (m.st === 'chase' && p.swim && !p.bubble && p.safe <= 0 && Math.abs(p.x - m.x - m.dir) < 1.1 && Math.abs(p.y - 0.7 - m.y) < 1.1) { m.st = 'huh'; m.t = 4; bubbleUp(s, 'monster'); }
}
/** Play-Dead Cloak: duck, press Faint, and down you go, till you walk or jump. */
function playDead(s, keys) {
  const p = s.me;
  if (keys.gum && !s.gumHeld && !p.bubble && !p.faint && p.ground && p.on == null && p.cart == null) {
    if (p.low) { Object.assign(p, { faint: true, vx: 0, pogo: false }); s.events.push({ type: 'faint' }); } else s.events.push({ type: 'duckFirst' });
  }
  s.gumHeld = Boolean(keys.gum);
}
/** Is this lamp on? */
export const lit = (s, l) => s.levers[l.kind] === l.on;
/** Barn lamps: stand in the light too long and it's found you. */
function lamps(s, h) {
  const p = s.me, l = s.map.lamps.find((q) => lit(s, q) && p.x > q.x0 && p.x < q.x1 && p.y <= q.y + 0.1 && p.y > q.y - q.high);
  if (!l || p.hid || p.faint || p.bubble || p.safe > 0 || atHome(s)) { p.glare = Math.max(0, p.glare - h * 2); return; }
  if (!p.glare) s.events.push({ type: 'glare' });
  p.glare += h / LAMP;
  if (p.glare >= 1) bubbleUp(s, 'lamp');
}
/** Chandeliers come down (they're only sponge cake), and go up again when the crows have got over it. */
function chandeliers(s, h) {
  s.map.chandeliers.forEach((c, i) => {
    if (!s.drops[i]) return;
    const was = s.drops[i], now = s.drops[i] = was + h;
    if (was < DROP && now >= DROP) {
      s.events.push({ type: 'chandelier', x: c.x, y: c.y });
      for (const a of s.ants) if (Math.abs(a.y - c.y) < 0.5 && Math.abs(a.x - c.x) < 4.5) { a.st = 'dizzy'; a.t = STARS; a.see = 0; }
    }
    if (now > DROP + STARS + 1) s.drops[i] = 0;
  });
}
/** Bubblegum: pop! And whoever it hits is stuck for a bit. */
function blast(s, keys, h) {
  const p = s.me;
  if (keys.gum && !s.gumHeld && !p.bubble) {
    if (s.gum > 0) { s.gum -= 1; s.shots.push({ x: p.x + p.dir * 0.5, y: p.y - (p.low ? 0.4 : 0.8), dir: p.dir, left: 9 }); s.events.push({ type: 'gum' }); } else if (s.map.blasters) s.events.push({ type: 'noGum' });
  }
  s.gumHeld = Boolean(keys.gum);
  s.shots = s.shots.filter((b) => {
    b.x += b.dir * 12 * h; b.left -= 12 * h;
    const a = s.ants.find((q) => !away(q) && Math.abs(q.x - b.x) < 0.6 && b.y > q.y - 1.7 && b.y < q.y + 0.1);
    if (a) { a.st = 'gummed'; a.t = STUCK; a.see = 0; s.events.push({ type: 'gummed', x: a.x, y: a.y }); return false; }
    if (b.left <= 0 || solidAt(s, b.x, b.y)) { s.events.push({ type: 'splat', x: b.x, y: b.y }); return false; }
    return true;
  });
  for (const g of s.blasters) {
    g.away = Math.max(0, g.away - h);
    if (!g.away && s.gum < SHOTS && Math.abs(p.x - g.x) < 0.7 && Math.abs(p.y - g.y) < 0.9 && !p.bubble) { s.gum = SHOTS; g.away = 14; s.events.push({ type: 'blaster', x: g.x, y: g.y }); }
  }
}

export function step(s, keys, h) {
  s.t += h;
  const p = s.me;
  s.clock += h * pace(s);
  if (s.phase === 'out' && s.map.pieces) { s.outT += h; if (s.outT > LULLABY) { s.phase = 'won'; s.events.push({ type: 'win' }); } return; }
  if (s.phase === 'out' && (s.map.window || s.map.ending)) { s.outT += h; if (s.outT > (s.map.window ? LOOKOUT : s.map.ending === 'shrunk' ? FLASH : s.map.ending === 'sunrise' ? SUNRISE : ENDING)) { s.phase = 'won'; s.events.push({ type: 'win' }); } return; }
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
    if (tileAt(s, p.x, p.y - 0.5) === ',') s.map.secrets.forEach(({ wall, room }, i) => { if (!s.secrets[i] && [wall, room].some(([x, y, w, k]) => p.x >= x && p.x < x + w && p.y > y && p.y <= y + k + 0.5)) { s.secrets[i] = true; s.lost = 0; s.events.push({ type: 'secret', x: p.x, y: p.y }); } });
    const hid = p.low && p.ground && s.map.mushrooms.some(([x, y]) => Math.abs(p.x - x - 0.5) < 0.75 && Math.abs(p.y - y) < 0.1);
    if (hid && !p.hid) s.events.push({ type: 'hide' });
    p.hid = hid;
    if (p.ground && !p.low && Math.abs(p.vx) > 1 && tileAt(s, p.x, p.y + 0.1) === '~') { if ((p.crunch = (p.crunch ?? 0) - h) <= 0) { p.crunch = 0.34; s.events.push({ type: 'crunch', x: p.x, y: p.y }); noise(s, 5); } }
    pickUp(s);
  }
  if (s.map.chases) { const by = chase(s, h); if (by) bubbleUp(s, by); }
  wetStep(s, keys, h);
  if (s.map.pools) hotStep(s);
  if (s.map.toy) windStep(s, h);
  if (s.map.nap) napStep(s, h);
  if (s.map.air) airStep(s, h);
  if (s.map.music) musicStep(s, h);
  for (const k of Object.keys(s.crumbs)) { const was = s.crumbs[k]; s.crumbs[k] -= h; if (was > 0 && s.crumbs[k] <= 0) s.events.push({ type: 'crumble', x: (k % s.map.cols) + 0.5, y: Math.floor(k / s.map.cols) }); if (s.crumbs[k] < -MEND) delete s.crumbs[k]; }
  if (s.map.cloak) playDead(s, keys); else blast(s, keys, h);
  if (s.map.lamps) lamps(s, h);
  if (s.map.chandeliers) chandeliers(s, h);
  if (s.monster) moveMonster(s, h);
  for (const a of s.ants) moveAnt(s, a, h);
  // The Queen: noise makes her stir, then her eyes open, then she looks about.
  const q = s.queen;
  if (!q) return;
  if (q.awake) {
    const was = q.awake;
    q.awake = Math.max(0, q.awake - h);
    if (was > QUEEN_LOOK && q.awake <= QUEEN_LOOK) s.events.push({ type: 'queenLooks' });
    if (q.awake && q.awake < QUEEN_LOOK && !p.hid && !atHome(s) && !p.bubble && p.safe <= 0 && inHall(s, p.x, p.y) && Math.abs(p.x - q.x) < (q.far ?? 13)) bubbleUp(s, q.king ? 'king' : 'queen');
    if (!q.awake) { q.stir = 0; s.events.push({ type: 'queenSleeps' }); }
  } else if (q.restless) { // (the King can't sleep: he opens his eyes every so often, noise or no noise)
    if (inHall(s, p.x, p.y)) q.stir += h / q.restless;
    if (q.stir >= 1) { q.stir = 1; q.awake = QUEEN_WAIT + QUEEN_LOOK; s.events.push({ type: 'queen' }); }
  } else q.stir = Math.max(0, q.stir - h * 0.09);
}

/** Candy, keys, sugar cubes, doors, lanterns and the way out: whatever you're touching. */
export function pickUp(s) {
  const p = s.me, near = (o, r = 0.85) => Math.abs(p.x - o.x) < r - 0.1 && Math.abs(p.y - 0.6 - (o.y - 0.5)) < r + 0.15;
  for (const c of s.candies) if (!c.got && near(c)) { c.got = true; s.lost = 0; s.events.push({ type: 'candy', id: c.id, x: c.x, y: c.y, n: found(s) }); }
  for (const k of s.keys) if (!k.got && near(k)) { k.got = true; s.lost = 0; s.events.push({ type: s.map.pieces?.includes(k.kind) ? 'piece' : s.map.shards ? 'shard' : 'key', kind: k.kind, x: k.x, y: k.y }); }
  if (s.baby && !s.baby.got && near(s.baby)) { s.baby.got = true; s.events.push({ type: 'baby', x: s.baby.x, y: s.baby.y }); }
  for (const c of s.cubes) if (!c.got && near(c, 0.7)) { c.got = true; s.events.push({ type: 'cube', x: c.x, y: c.y }); }
  for (const d of s.doors) {
    if (d.open || Math.abs(p.x - d.x - 0.5) > 1.1 || p.y <= d.y || p.y > d.y + d.high) continue;
    if (s.keys.find((k) => k.kind === d.kind)?.got) { d.open = true; s.lost = 0; s.events.push({ type: 'door', kind: d.kind }); } else if (s.t - s.nagged.locked > 4) { s.nagged.locked = s.t; s.events.push({ type: 'locked', kind: d.kind }); }
  }
  s.map.lanterns.forEach(([x, y], i) => { if (i !== s.lantern && Math.abs(p.x - x - 0.5) < 0.6 && p.y < y + 0.6 && p.y > y - 3) { s.lantern = i; // (jumping past lights it too)
    s.events.push({ type: 'lantern', x: x + 0.5, y }); } });
  const { chute } = s.map;
  if (Math.abs(p.x - chute.x - 0.5) < 0.6 && Math.abs(p.y - chute.y) < 0.4) {
    if (ready(s)) { s.phase = 'out'; s.outT = 0; p.pogo = p.low = false; p.dressed = false; p.x = chute.x + 0.5; s.events.push({ type: 'out' }); } else if (s.t - s.nagged.notYet > 4) { s.nagged.notYet = s.t; s.events.push({ type: 'notYet', left: CANDIES - found(s), pieces: ((s.map.pieces ?? s.map.shards)?.length ?? 0) - pieces(s) }); }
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
  for (const q of s.map.pearls ?? []) if (!s.doors.find((d) => d.kind === q.door).open) { const l = s.map.levers.find((o) => o.kind === q.lever); put({ x: l.x, y: l.y }, 'valve'); }
  for (const q of makings(s.map)) if (!s.made[q.kind] && !(q.key && !s.keys.find((k) => k.kind === q.key).got)) put({ x: q.x + (q.w ?? 0) / 2, y: q.y }, 'wind');
  if (ready(s)) { goals.clear(); put({ x: s.map.chute.x + 0.5, y: s.map.chute.y }, 'out'); }
  const shut = (c, r) => { const k = tileNow(s, at(s.map, c, r)); return k === '#' || k === '~' || k === 'X' || s.doors.some((d) => !d.open && !s.keys.find((q) => q.kind === d.kind)?.got && c === d.x && r >= d.y && r < d.y + d.high); };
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
