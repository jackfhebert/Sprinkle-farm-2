// Sugar Ants, The Cloud-Whale Observatory: a sky full of whales to steer (pure, no DOM).
// round.js calls in here; the levels are in arc8.js.
//
//   Nobody here is an enemy. Sky Whales come in at the edge and swim straight on. A Wind Chime sings one
//   way (there are eight), and any whale in reach turns that way. Get them round the candy-floss gardens
//   and through the Sunset Arch. Bumping a garden costs a candy, and so does a whale that wanders off.
//   Spark-Fleas ride on whales and make them sneeze. Tap a whale to build on its back: first a feather
//   duster, then a little chime that puts it straight again after a sneeze.
//   Storm-Sheep crackle: every arc between two of them hits the nearest chime, unless a Grounding Rod
//   gets it. Then it's sugar, and the chimes by the rod sing louder. Comet Moths sit on the brightest
//   chime (not under a dark cloud, and they like a Lantern Flower better). Tangle-Clouds get in the way.
//   Airships sail straight across. Lost babies follow the flower, or anybody big.
//   Everybody up here has their own x and y (see antAt in round.js), and a heading: h.
import { CANDIES, TILE, canBuildHere, reach, towerStats } from './round.js';

const TAU = Math.PI * 2, EDGE = 34;
export const SWIMMERS = new Set(['skywhale', 'mamawhale', 'cumulus']);
export const TURN = 1.5, BIG_TURN = 0.55;               // how fast a whale can turn (radians a second)
export const PULL = 120, HOME = 40;                     // how near the arch is near enough to see it; and to be through it
export const PATIENCE = 70;                             // seconds a whale swims about before it gives up
export const SNEEZE = 4.2, DUST = 1.1, SWAT = 74;       // seconds between sneezes (for one flea), and between dustings; how near a flea can fly to a duster
export const DOCKS = [5, 7];                            // what the two docks on a whale's back cost
export const CRACKLE = 2.6, ARC = 150, FRIZZ = 5;       // how often sheep crackle; how far; how long a chime's hair stands on end
export const LOUD = 7, ZOOM = 1.45, TREAT = 2;          // a chime by a charged rod: how long, how much quicker whales go, and what they tip you
export const CHAIN = 185;                               // rods this near each other are linked up
export const PERCH = 6, LURE = 170, FLOWER_SPEED = 150;
export const SNAG = 66, SNAGGED = 0.35, TUGS = 3;       // a tangle-cloud: how near is stuck in it, how slow that is, how many taps
export const BOUNCE = 46, TRIO = 3;
export const BABY_WAIT = 34, FOLLOW = 84;

const tell = (s, type, p, more = {}) => s.events.push({ type, x: p.x, y: p.y, ...more });
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const mid = ([c, r]) => ({ c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
/** The short way round from one heading to another. */
export const bend = (from, to) => { let d = (to - from) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const wayOf = (t) => (t.way ?? 0) * TAU / 8;
const lose = (s, p, why) => { if (s.candies <= 0) return; s.candies -= 1; s.stolen += 1; tell(s, 'crumbs', p, { why, left: s.candies }); };
const gone = (s, a) => { s.ants = s.ants.filter((o) => o !== a); };

// ---- Setting up ----------------------------------------------------------------------------------------
export function openSky(s, turned) {
  const L = s.level, dirOf = (at, dir) => { const a = turned(at), b = turned([at[0] + dir[0], at[1] + dir[1]]); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  s.doors = L.doors.map((d) => ({ ...mid(turned(d.at)), h: dirOf(d.at, d.dir), lay: d.lay ?? 0, for: d.for ?? null }));
  s.arch = { ...mid(turned(L.arch.at)), h: dirOf(L.arch.at, L.arch.dir ?? [1, 0]), n: 0, need: L.arch.need ?? 0 };
  s.gardens = L.gardens.map(([c, r, lay = 0]) => ({ ...mid(turned([c, r])), lay, at: -9 }));
  s.shades = new Set((L.shades ?? []).map((q) => turned(q).join()));
  s.flower = L.flower ? { ...mid(turned(L.flower)), to: null } : null; s.snags = (L.snags ?? []).map((q) => mid(turned(q)));
  s.backs = (L.backs ?? []).map(([a, b], i) => { const p = turned(a), q = turned(b); return { c0: Math.min(p[0], q[0]), r0: Math.min(p[1], q[1]), c1: Math.max(p[0], q[0]), r1: Math.max(p[1], q[1]), i, dx: 0, dy: 0, h: dirOf(a, [1, 0]) }; });
  Object.assign(s, { arcs: [], home: [], podT: 0, rodeo: 0, swept: -9, turns: {} });
  // The whole sky's yours to build on (but not in a garden, the arch, or right where they come in).
  s.path.keys.clear(); s.path.cells.length = 0;
  const keep = (p) => { const k = `${p.c},${p.r}`; s.rocks.add(k); s.rockList = s.rockList.filter((q) => q.join() !== k); };
  for (const p of [...s.gardens, s.arch, ...s.doors]) keep(p);
  if (s.backs.length) for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (!backOf(s, c, r)) keep({ c, r });
}
/** Which whale's back is this square on? */
export const backOf = (s, c, r) => s.backs.find((b) => c >= b.c0 && c <= b.c1 && r >= b.r0 && r <= b.r1) ?? null;
/** A new chime sings at the arch, more or less. */
export function hangUp(s, t) { t.back = backOf(s, t.c, t.r); if (t.kind === 'chime') { t.way = (Math.round(Math.atan2(s.arch.y - t.y, s.arch.x - t.x) / TAU * 8) + 8) % 8; t.lay = 0; } if (t.back) ride(t); }
const ride = (t) => { t.x = (t.c + 0.5) * TILE + t.back.dx; t.y = (t.r + 0.5) * TILE + t.back.dy; };
export function turnChime(s, t) { t.way = ((t.way ?? 0) + 1) % 8; t.turnedAt = s.time; tell(s, 'chimeTurn', t); return t.way; }
/** Three altitudes: high, middle or low. */
export function liftChime(s, t) { t.lay = ((t.lay ?? 0) + 1) % 3; t.turnedAt = s.time; tell(s, 'chimeLift', t); return t.lay; }
/** Somebody comes in. */
export function takeOff(s, a) {
  const what = SWIMMERS.has(a.kind) || a.kind === 'babywhale' ? null : a.kind, mine = s.doors.map((d, i) => i).filter((i) => s.doors[i].for === what), any = mine.length ? mine : s.doors.map((d, i) => i), n = s.turns[what] ?? 0;
  const i = a.route != null && a.route >= 0 && a.asked ? a.route : any[n % any.length]; s.turns[what] = n + 1;
  const d = s.doors[i] ?? s.doors[0]; Object.assign(a, { door: i, x: d.x - Math.cos(d.h) * EDGE, y: d.y - Math.sin(d.h) * EDGE, h: d.h, lay: d.lay, shield: 0, route: 0, wait: 0, fleas: 0, docks: 0, itch: 0, met: new Set() });
  if (a.kind === 'stormsheep') a.y += ((a.id * 37) % 44) - 22;
}
export const skyAt = (a) => ({ x: a.x ?? 0, y: a.y ?? 0, dx: Math.cos(a.h ?? 0), dy: Math.sin(a.h ?? 0) });

// ---- Steering ----------------------------------------------------------------------------------------------
export const singing = (t) => t.kind === 'chime' && !(t.frizz > 0) && !t.moth;
export const sings = (s, t) => reach(s, t);
/** Which way does everything round here say to go? A heading, or null. (deaf: only a trio will do) */
export function told(s, p, { lay = 0, deaf = false, chimes = s.towers.filter(singing) } = {}) {
  const near = far(p, s.arch); if (near < PULL && (!s.arch.need || s.arch.n >= s.arch.need)) return Math.atan2(s.arch.y - p.y, s.arch.x - p.x);
  let x = 0, y = 0, n = 0;
  for (const t of chimes) { if (s.level.tiers && t.lay !== lay) continue; const d = far(p, t), R = sings(s, t) + (deaf ? 26 : 0); if (d > R) continue; const w = 1.15 - d / R; n += 1; x += Math.cos(wayOf(t)) * w; y += Math.sin(wayOf(t)) * w; }
  if (!n || (deaf && n < TRIO) || Math.hypot(x, y) < 0.05) return null;
  return Math.atan2(y, x);
}
const steer = (a, to, rate, h) => { const d = bend(a.h, to), m = rate * h; a.h += Math.max(-m, Math.min(m, d)); };
const out = (s, a, m) => a.x < -m || a.y < -m || a.x > s.W + m || a.y > s.H + m;
/** Where a whale from this door would swim, if nothing got in its way: { points, bumps, home }. extra: chimes that aren't there yet. */
export function trail(s, i, { extra = [], kind = 'skywhale', h = 1 / 30, spare = 0 } = {}) {
  const d = s.doors[i], deaf = kind === 'cumulus', v = PACE[kind], a = { x: d.x - Math.cos(d.h) * EDGE, y: d.y - Math.sin(d.h) * EDGE, h: d.h }, chimes = [...s.towers.filter((t) => t.kind === 'chime'), ...extra], points = [{ x: a.x, y: a.y }], bumps = new Set(), big = SIZE[kind];
  const gate = { ...s, arch: { ...s.arch, need: 0 } }; let close = Infinity;
  for (let k = 0; k < PATIENCE / h; k++) {
    const to = told(gate, a, { lay: d.lay, deaf, chimes }); if (to != null) steer(a, to, deaf ? BIG_TURN : TURN, h);
    a.x += Math.cos(a.h) * v * h; a.y += Math.sin(a.h) * v * h; if (k % Math.round(0.3 / h) === 0) points.push({ x: a.x, y: a.y }); close = Math.min(close, far(a, s.arch));
    s.gardens.forEach((g, j) => { if ((!s.level.tiers || g.lay === d.lay) && far(g, a) < big + spare) bumps.add(j); });
    if (far(a, s.arch) < HOME) return { points, bumps: bumps.size, home: true, close: 0 };
    if (out(s, a, EDGE + 6)) break;
  }
  return { points, bumps: bumps.size, home: false, close };
}
const PACE = { skywhale: 46, mamawhale: 38, cumulus: 26 }, SIZE = { skywhale: 41, mamawhale: 45, cumulus: 62 };

function swimming(s, h) {
  const chimes = s.towers.filter(singing), open = !s.arch.need || s.arch.n >= s.arch.need;
  for (const a of [...s.ants]) {
    if (!SWIMMERS.has(a.kind)) continue;
    const deaf = a.kind === 'cumulus'; a.wait += h; for (const k of ['dash', 'daze', 'spun']) if (a[k] > 0) a[k] = Math.max(0, a[k] - h);
    const to = told(s, a, { lay: a.lay, deaf, chimes }); a.hears = to != null;
    if (deaf && to == null && chimes.some((t) => far(t, a) < sings(s, t)) && !(s.time - (a.said ?? -9) < 6)) { a.said = s.time; tell(s, 'speakUp', a); }
    if (deaf && to != null && !a.heard) { a.heard = true; tell(s, 'heardYou', a); }
    a.snagged = s.ants.some((o) => o.kind === 'tanglecloud' && o.anchor && far(o, a) < SNAG);
    if (chimes.some((t) => t.loud > 0 && far(t, a) < sings(s, t))) { if (!a.zoomed) { a.zoomed = true; tell(s, 'zoom', a); } a.zoom = 1.5; } else if (a.zoom > 0) a.zoom -= h;
    // (quicker or slower, it's always the same way round: it turns as much quicker as it swims)
    const k = (a.zoom > 0 ? ZOOM : 1) * (a.snagged ? SNAGGED : 1), rate = (deaf ? BIG_TURN : TURN * PACE[a.kind] / PACE.skywhale) * k;
    if (to != null && !(a.dash > 0)) steer(a, to, rate, h); else if (a.docks > 1 && a.keep != null && !(a.dash > 0)) { steer(a, a.keep, TURN, h); if (Math.abs(bend(a.h, a.keep)) < 0.05) a.keep = null; }
    const queue = !open && far(a, s.arch) < PULL * 0.8, v = PACE[a.kind] * (a.dash > 0 ? 2.1 : k) * (queue ? 0.12 : 1); if (queue) a.wait -= h;
    a.x += Math.cos(a.h) * v * h; a.y += Math.sin(a.h) * v * h;
    fleasOn(s, a, h);
    for (const g of s.gardens) if (!a.met.has(g) && (!s.level.tiers || g.lay === a.lay) && far(g, a) < SIZE[a.kind]) { a.met.add(g); g.at = s.time; lose(s, g, 'bump'); }
    if (open && far(a, s.arch) < HOME) { through(s, a); continue; }
    if (a.wait > 3 && out(s, a, EDGE + 8)) { gone(s, a); lose(s, { x: Math.max(30, Math.min(s.W - 30, a.x)), y: Math.max(40, Math.min(s.H - 20, a.y)) }, 'stray'); continue; }
    if (a.wait > PATIENCE) { gone(s, a); lose(s, a, 'bored'); }
  }
}
const TIP = { skywhale: 5, mamawhale: 6, cumulus: 14, babywhale: 5 };
function through(s, a) {
  const tip = TIP[a.kind] + (a.zoomed ? TREAT : 0); gone(s, a); s.sugar += tip; s.stats.popped += 1; s.home.push({ x: a.x, y: a.y, kind: a.kind, id: a.id, h: a.h, t: 0 }); tell(s, 'whaleHome', s.arch, { kind: a.kind, sugar: tip });
  for (const b of s.ants.filter((o) => o.pal === a.id)) through(s, b);
}

// ---- Fleas, and building on a whale's back ----------------------------------------------------------------------
function fleasOn(s, a, h) {
  if (a.docks) { a.dust = (a.dust ?? 0) + h; if (a.dust > DUST && a.fleas) { a.dust = 0; a.fleas -= 1; s.sugar += 1; tell(s, 'dusted', a); } }
  if (!a.fleas) { a.itch = 0; return; }
  a.itch += h * (1 + (a.fleas - 1) * 0.35) * (a.kind === 'cumulus' ? 0.5 : 1); if (a.itch < SNEEZE) return;
  a.itch = 0; a.sneezes = (a.sneezes ?? 0) + 1; a.keep ??= a.h; a.h += ((a.id + a.sneezes) % 2 ? 1 : -1) * (0.9 + ((a.id * 7 + a.sneezes * 3) % 5) * 0.1); a.dash = 0.55; tell(s, 'sneeze', a);
}
function fleas(s, h) {
  const whales = s.ants.filter((o) => SWIMMERS.has(o.kind));
  for (const a of s.ants.filter((o) => o.kind === 'sparkflea')) {
    a.wait += h; const w = whales.filter((o) => o.fleas < 4).sort((p, q) => far(p, a) - far(q, a))[0];
    if (whales.some((o) => o.docks && far(o, a) < SWAT) && !a.scared) { a.scared = 1.4; s.sugar += 1; tell(s, 'dusted', a); gone(s, a); continue; }
    if (!w) { if (!s.queue.some((q) => SWIMMERS.has(q.kind)) || a.wait > 30) { gone(s, a); continue; } a.h += h * 2.4; a.x += Math.cos(a.h) * 34 * h; a.y += Math.sin(a.h) * 34 * h; if (out(s, a, 0)) a.h = Math.atan2(s.H / 2 - a.y, s.W / 2 - a.x); continue; }
    a.h = Math.atan2(w.y - a.y, w.x - a.x) + Math.sin(a.wait * 9 + a.id) * 0.5; a.x += Math.cos(a.h) * 96 * h; a.y += Math.sin(a.h) * 96 * h;
    if (far(a, w) < 24) { gone(s, a); w.fleas += 1; tell(s, 'hopOnBack', w); }
  }
}
/** Build on a whale's back. Says what happened. */
export function dock(s, a) {
  if (!SWIMMERS.has(a.kind)) return false; if (a.docks >= DOCKS.length) return 'dockFull'; const cost = DOCKS[a.docks]; if (s.sugar < cost) return 'dockPoor';
  s.sugar -= cost; a.docks += 1; a.dust = 0; if (a.docks > 1) a.keep = null; tell(s, 'docked', a, { n: a.docks }); return 'dock';
}

// ---- Storm-Sheep, and what to do with lightning --------------------------------------------------------------------
/** All the rods linked up with this one (it included). */
export function linkUp(s, t) { const rods = s.towers.filter((q) => q.kind === 'rod'), seen = new Set([t]), todo = [t]; while (todo.length) { const p = todo.pop(); for (const q of rods) if (!seen.has(q) && far(p, q) <= CHAIN) { seen.add(q); todo.push(q); } } return [...seen]; }
function sheep(s, h) {
  const flock = s.ants.filter((a) => a.kind === 'stormsheep');
  for (const a of flock) { a.wait += h; const bob = Math.sin(a.wait * 2.2 + a.id); a.x += Math.cos(a.h) * 40 * h - Math.sin(a.h) * bob * 9 * h; a.y += Math.sin(a.h) * 40 * h + Math.cos(a.h) * bob * 9 * h; if (a.wait > 3 && out(s, a, EDGE)) gone(s, a); }
  for (const q of s.arcs) q.t += h; s.arcs = s.arcs.filter((q) => q.t < 0.55);
  if (!flock.length) { s.buzz = 0; return; }
  s.buzz = (s.buzz ?? 0) + h; if (s.buzz < CRACKLE) return; s.buzz = 0;
  const done = new Set();
  flock.forEach((a, i) => { const b = flock.slice(i + 1).filter((o) => !done.has(o.id) && far(a, o) < ARC).sort((p, q) => far(a, p) - far(a, q))[0]; if (!b || done.has(a.id)) return; done.add(a.id); done.add(b.id); s.arcs.push({ a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, t: 0 }); bolt(s, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); });
}
function bolt(s, p) {
  const by = (k) => s.towers.filter((t) => t.kind === k).sort((a, b) => far(a, p) - far(b, p)), rod = by('rod').find((t) => far(t, p) <= reach(s, t));
  if (rod) {
    s.arcs.push({ a: p, b: { x: rod.x, y: rod.y - 26 }, t: 0, safe: true }); s.sugar += 1; rod.hum = s.time; tell(s, 'grounded', rod);
    for (const t of s.towers) if (t.kind === 'chime' && far(t, rod) <= reach(s, rod)) t.loud = LOUD;
    if (s.arch.need && s.arch.n < s.arch.need) { s.arch.n += 1; if (s.arch.n >= s.arch.need) tell(s, 'archOpen', s.arch); }
    if (s.level.rodeo) { const all = linkUp(s, rod); if (all.length >= 4) { s.rodeo += 1; for (const q of all) q.hum = s.time; if (s.rodeo >= s.level.rodeo) yeeHaw(s, all); } }
    return;
  }
  const t = by('chime').find((q) => far(q, p) <= ARC); if (!t) return;
  s.arcs.push({ a: p, b: { x: t.x, y: t.y - 14 }, t: 0 }); t.frizz = FRIZZ; tell(s, 'frizzed', t);
}
/** Static Rodeo: every flea in the sky, gone. */
function yeeHaw(s, rods) { s.rodeo = 0; s.swept = s.time; let n = 0; for (const a of [...s.ants]) { if (a.fleas) { n += a.fleas; a.fleas = 0; } if (a.kind === 'sparkflea') { n += 1; gone(s, a); } } s.sugar += n; s.ropes = rods.map((q) => ({ x: q.x, y: q.y })); tell(s, 'yeehaw', { x: s.W / 2, y: s.H / 2 }, { n }); }

// ---- Moths, tangles, airships and lost babies ---------------------------------------------------------------------------
const shaded = (s, t) => s.shades.has(`${t.c},${t.r}`);
function moths(s, h) {
  for (const t of s.towers) if (t.moth && !s.ants.some((a) => a.id === t.moth)) t.moth = null;
  for (const a of s.ants.filter((o) => o.kind === 'cometmoth')) {
    a.wait += h; const leave = () => { a.on = null; a.off = true; a.h = Math.atan2(a.y - s.H / 2, a.x - s.W / 2); }, go = (p, v) => { a.h = Math.atan2(p.y - a.y, p.x - a.x); const m = Math.min(v * h, far(a, p)); a.x += Math.cos(a.h) * m; a.y += Math.sin(a.h) * m; };
    if (a.off) { a.x += Math.cos(a.h) * 90 * h; a.y += Math.sin(a.h) * 90 * h; if (out(s, a, EDGE)) gone(s, a); continue; }
    if (s.flower && far(s.flower, a) < LURE) { const t = s.towers.find((q) => q.moth === a.id); if (t) t.moth = null; a.on = null; if (!a.lured) { a.lured = true; tell(s, 'lured', a); } a.happy = (a.happy ?? 0) + h; const w = a.wait * 2.2 + a.id; go({ x: s.flower.x + Math.cos(w) * 34, y: s.flower.y - 12 + Math.sin(w) * 22 }, 150); if (a.happy > 8) { s.sugar += 2; tell(s, 'mothHappy', a, { sugar: 2 }); leave(); } continue; }
    if (a.on) { const t = s.towers.find((q) => q.id === a.on); if (!t || t.moth !== a.id) { a.on = null; continue; } a.sat += h; a.x = t.x; a.y = t.y - 20; if (a.sat > PERCH) { t.moth = null; t.mothed = s.time; a.on = null; a.sits = (a.sits ?? 0) + 1; if (a.sits > 1) leave(); } continue; }
    const t = s.towers.filter((q) => q.kind === 'chime' && !q.moth && !shaded(s, q) && !(s.time - (q.mothed ?? -99) < 9)).sort((p, q) => (q.level + (q.loud > 0 ? 1 : 0)) - (p.level + (p.loud > 0 ? 1 : 0)) || far(p, a) - far(q, a))[0];
    if (!t) { if (a.wait > 5) leave(); else { a.x += Math.cos(a.h) * 60 * h; a.y += Math.sin(a.h) * 60 * h; } continue; }
    go({ x: t.x, y: t.y - 20 }, 74); if (far(a, { x: t.x, y: t.y - 20 }) < 6) { t.moth = a.id; a.on = t.id; a.sat = 0; tell(s, 'mothOn', t); }
  }
}
const bumpers = (s) => s.towers.filter((t) => t.kind === 'cushion');
/** Boing, off a cushion. */
function boing(s, a) {
  if (a.boing > 0) return false; const t = bumpers(s).find((q) => far(q, a) < BOUNCE * (1 + 0.15 * (q.level - 1))); if (!t) return false;
  const n = Math.atan2(a.y - t.y, a.x - t.x), dot = Math.cos(a.h - n); a.h = dot < 0 ? Math.atan2(Math.sin(a.h) - 2 * dot * Math.sin(n), Math.cos(a.h) - 2 * dot * Math.cos(n)) : n; a.boing = 0.6; t.boing = s.time; tell(s, 'boingCloud', t, { kind: a.kind }); return true;
}
function drifters(s, h) {
  const whales = s.ants.filter((o) => SWIMMERS.has(o.kind)), busy = whales.length || s.queue.some((q) => SWIMMERS.has(q.kind));
  for (const a of [...s.ants]) {
    if (a.boing > 0) a.boing -= h;
    if (a.kind === 'stormsheep') boing(s, a);
    if (a.kind === 'skyship') {
      a.wait += h; if (boing(s, a) && !a.gave) { a.gave = true; s.sugar += 3; tell(s, 'parcel', a, { sugar: 3 }); }
      a.x += Math.cos(a.h) * 52 * h; a.y += Math.sin(a.h) * 52 * h;
      for (const w of whales) if (!w.met.has(a.id) && far(w, a) < SIZE[w.kind] * 0.95) { w.met.add(a.id); w.h += ((a.id + w.id) % 2 ? 1 : -1) * 0.9; w.spun = 1; a.h += 0.6; tell(s, 'bonk', a); lose(s, a, 'bonk'); }
      for (const o of s.ants) if (o.kind === 'stormsheep' && !(o.boing > 0) && far(o, a) < 36) { o.h += 0.8; o.boing = 2; tell(s, 'baa', o); }
      if (a.wait > 3 && out(s, a, EDGE)) gone(s, a);
    }
    if (a.kind === 'tanglecloud') {
      a.wait += h; a.left ??= TUGS; if (boing(s, a)) { a.anchor = false; a.off = true; }
      if (!busy) { a.anchor = false; a.off = true; }
      if (a.off) { a.x += Math.cos(a.h) * 70 * h; a.y += Math.sin(a.h) * 70 * h; if (out(s, a, EDGE) || a.wait > 90) gone(s, a); continue; }
      if (a.anchor) continue; a.spot ??= s.snags[a.id % s.snags.length] ?? { x: s.W / 2, y: s.H / 2 }; const g = far(a, a.spot); if (g < 6) { a.anchor = true; tell(s, 'anchored', a); continue; } a.h = Math.atan2(a.spot.y - a.y, a.spot.x - a.x); a.x += Math.cos(a.h) * Math.min(g, 44 * h); a.y += Math.sin(a.h) * Math.min(g, 44 * h);
    }
    if (a.kind === 'babywhale') baby(s, a, whales, h);
  }
}
function baby(s, a, whales, h) {
  a.wait += h; const mama = whales.find((w) => w.id === a.pal), near = whales.filter((w) => far(w, a) < FOLLOW).sort((p, q) => far(p, a) - far(q, a))[0];
  if (mama) { const line = s.ants.filter((o) => o.pal === mama.id), i = line.indexOf(a), b = 46 + (i >> 1) * 26, side = i % 2 ? 0.5 : -0.5, x = mama.x - Math.cos(mama.h + side) * b, y = mama.y - Math.sin(mama.h + side) * b, g = Math.hypot(x - a.x, y - a.y); if (g > 3) { a.h = Math.atan2(y - a.y, x - a.x); const m = Math.min(g, 92 * h); a.x += Math.cos(a.h) * m; a.y += Math.sin(a.h) * m; } else a.h = mama.h; return; }
  a.pal = null; if (near) { a.pal = near.id; tell(s, 'foundMama', a); return; }
  const f = s.flower && far(s.flower, a) < LURE ? s.flower : null; if (f && !a.saw) { a.saw = true; tell(s, 'sawFlower', a); }
  if (f) { const g = far(f, a); if (g > 24) { steer(a, Math.atan2(f.y - a.y, f.x - a.x), 4, h); a.x += Math.cos(a.h) * 74 * h; a.y += Math.sin(a.h) * 74 * h; } a.wait -= h * 0.6; } else { a.h += Math.sin(a.wait * 0.9 + a.id) * 0.5 * h; a.x += Math.cos(a.h) * 26 * h; a.y += Math.sin(a.h) * 26 * h; if (a.wait > 2 && out(s, a, -26)) steer(a, Math.atan2(s.H / 2 - a.y, s.W / 2 - a.x), 5, h); }
  if (a.wait > BABY_WAIT + (whales.length || s.queue.some((q) => SWIMMERS.has(q.kind)) ? 14 : 0)) { gone(s, a); lose(s, a, 'baby'); }
}
/** Pull the flower along (it's only a flower: it floats after your finger). */
export function pullFlower(s, x, y) { if (!s.flower) return false; s.flower.to = { x: Math.max(20, Math.min(s.W - 20, x)), y: Math.max(20, Math.min(s.H - 20, y)) }; return true; }
function floating(s, h) { const f = s.flower; if (!f?.to) return; const g = far(f, f.to), m = Math.min(g, FLOWER_SPEED * h); if (g < 1) { f.to = null; return; } f.x += (f.to.x - f.x) / g * m; f.y += (f.to.y - f.y) / g * m; }

// ---- Tapping -----------------------------------------------------------------------------------------------------------
/** Something up here to tap? Says what happened, or false. */
export function tapSky(s, x, y) {
  const p = { x, y }, near = (list, r) => list.filter((q) => far(q, p) < r).sort((a, b) => far(a, p) - far(b, p))[0];
  const t = near(s.ants.filter((a) => a.kind === 'tanglecloud'), 40); if (t) { t.left = (t.left ?? TUGS) - 1; t.tug = s.time; if (t.left > 0) { tell(s, 'tug', t); return 'tug'; } s.sugar += 2; tell(s, 'untangled', t, { sugar: 2 }); gone(s, t); return 'untangled'; }
  const z = near(s.towers.filter((q) => q.frizz > 0), 30); if (z) { z.frizz = 0; tell(s, 'smoothed', z); return 'smoothed'; }
  if (s.level.docks) { const w = near(s.ants.filter((a) => SWIMMERS.has(a.kind)), 38); if (w) return dock(s, w); }
  return false;
}

// ---- The clock --------------------------------------------------------------------------------------------------------------
export function podTime(s, h) {
  s.podT += h;
  for (const b of s.backs) { b.dx = Math.sin(s.podT * 0.5 + b.i * 2) * 13; b.dy = Math.sin(s.podT * 0.8 + b.i * 1.7) * 7; }
  for (const t of s.towers) { if (t.back) ride(t); for (const k of ['frizz', 'loud']) if (t[k] > 0) t[k] = Math.max(0, t[k] - h); }
  if (s.arch.need && s.arch.n < s.arch.need) { s.arch.slow = (s.arch.slow ?? 0) + h; if (s.arch.slow > 5) { s.arch.slow = 0; s.arch.n += 1; if (s.arch.n >= s.arch.need) tell(s, 'archOpen', s.arch); } }
  for (const q of s.home) q.t += h; if (s.home.length) s.home = s.home.filter((q) => q.t < 1.6);
  floating(s, h); swimming(s, h); fleas(s, h); sheep(s, h); moths(s, h); drifters(s, h);
}
/** (between waves you can still pull the flower about) */
export function podRest(s, h) { floating(s, h); }
export function clearSky(s) { if (!s.level.pod) return; s.arcs = []; for (const t of s.towers) { t.frizz = 0; t.loud = 0; t.moth = null; } }
export const skyLost = (s) => s.stolen >= CANDIES;

// ---- A robot that builds (for the tests) -------------------------------------------------------------------------------------
/** Which doors do the whales use (so far, or ever), and is one of them Grandpa Cumulus? [door, kind] */
export function crossings(s, waves = s.level.waves) {
  const all = new Map(), mine = s.doors.map((d, i) => i).filter((i) => !s.doors[i].for);
  for (const wave of waves) for (const [kind,,, door] of wave) if (SWIMMERS.has(kind)) for (const i of door == null ? mine : [door]) all.set(`${i}${kind === 'cumulus'}`, [i, kind === 'cumulus' ? kind : 'skywhale']);
  return [...all.values()];
}
/** How badly would the whales do with these chimes? 0: they all get home, and nobody bumps into anything. */
export function worry(s, extra = [], list = crossings(s)) {
  let n = 0; for (const [i, kind] of list) { const q = trail(s, i, { extra, kind, h: 0.15, spare: 7 }); n += q.bumps * 2 + (q.home ? 0 : 4 + q.close / 250); } return n;
}
/** Think about it: a whole lot of chimes that gets everybody home. */
function scheme(s, spots) {
  let seed = 11 + s.levelIndex * 7 + s.cols; const roll = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const lays = s.level.tiers ? 3 : 1, most = s.level.tiers ? 8 : 6, pick = () => ({ kind: 'chime', level: 1, loud: 0, ...spots[roll(spots.length)], way: roll(8), lay: roll(lays) }), list = crossings(s), cost = (set) => worry(s, set, list) + set.length * 0.12;
  let best = [], low = cost(best);
  for (let turn = 0; turn < 12 && low >= 1.4; turn++) {
    let set = [pick(), pick()], now = cost(set);
    for (let i = 0; i < 2600; i++) {
      const next = set.map((q) => ({ ...q })), k = roll(next.length || 1), how = roll(10);
      if (!next.length || (how < 2 && next.length < most)) next.push(pick()); else if (how === 2) next.splice(k, 1); else if (how < 6) next[k].way = (next[k].way + (roll(2) ? 1 : 7)) % 8; else if (how < 9) { const near = spots.filter((p) => Math.abs(p.c - next[k].c) < 2 && Math.abs(p.r - next[k].r) < 2); Object.assign(next[k], near[roll(near.length)]); } else next[k] = pick();
      if (new Set(next.map((q) => `${q.c},${q.r}`)).size < next.length) continue;
      const n = cost(next), heat = 1.2 * (1 - i / 2600); if (n <= now || roll(1000) / 1000 < Math.exp((now - n) / Math.max(0.02, heat))) { set = next; now = n; if (n < low) { low = n; best = next.map((q) => ({ ...q })); } }
    }
  }
  return best;
}
export function podBuild(s, build) {
  const L = s.level, plan = L.plan ?? ['chime'], cells = []; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (canBuildHere(s, c, r, 'chime')) cells.push(mid([c, r]));
  s.scheme ??= scheme(s, cells); const list = crossings(s, [L.waves[s.wave] ?? []]);
  while (s.scheme.length && s.sugar >= 10) { const q = s.scheme.map((o) => ({ o, n: worry(s, [o], list) })).sort((a, b) => a.n - b.n)[0].o; s.scheme = s.scheme.filter((o) => o !== q); const t = build(s, 'chime', q.c, q.r); if (t) { t.way = q.way; t.lay = q.lay; } }
  if (s.scheme.length) return;
  // Then the helpers: a rod by each lot of chimes, a cushion where the airships come in.
  for (const kind of plan) {
    if (kind === 'chime') continue; const most = L.rods && kind === 'rod' ? L.rods : kind === 'rod' ? 2 : 3, mine = () => s.towers.filter((t) => t.kind === kind); if (mine().length >= most) continue;
    const st = towerStats(kind, 1); let best = null, top = 0.5;
    for (const p of cells) { if (!canBuildHere(s, p.c, p.r, kind)) continue; let n = 0; if (kind === 'rod') { for (const t of s.towers) if (t.kind === 'chime' && far(t, p) < st.range * 0.8) n += 1; n += 0.6; for (const t of mine()) n *= L.rodeo ? (far(t, p) < CHAIN * 0.95 && far(t, p) > 90 ? 1.6 : 0.3) : far(t, p) < 180 ? 0.2 : 1; for (const d of s.doors) if (d.for === 'stormsheep') { const k = (p.x - d.x) * Math.cos(d.h) + (p.y - d.y) * Math.sin(d.h), e = Math.abs(-(p.x - d.x) * Math.sin(d.h) + (p.y - d.y) * Math.cos(d.h)); if (k > 0 && e < st.range * 0.8) n += 1; } } else for (const d of s.doors) if (d.for === 'skyship') { const k = (p.x - d.x) * Math.cos(d.h) + (p.y - d.y) * Math.sin(d.h), e = Math.abs(-(p.x - d.x) * Math.sin(d.h) + (p.y - d.y) * Math.cos(d.h)); if (k > 40 && k < 170 && e < 14 && !mine().some((t) => far(t, d) < 190)) n += 2 - k / 300; } if (n > top) { top = n; best = p; } }
    if (best) build(s, kind, best.c, best.r);
  }
}
