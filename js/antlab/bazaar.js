// Sugar Ants, The Sugar-Microbe Bazaar: sorting, not popping (pure, no DOM). round.js calls
// in here; the levels are in arc5.js.
//
//   Paths that start the same way split at a FORK. With nothing there, everybody goes the painted way.
//   A Sieve Gate sits on a fork: tiny ones one way, chubby ones the other. Tap it to swap them.
//   A Magnet Post pulls its own colour down whichever way is nearest to it.
//   The right stall pays double. The wrong one makes a fuss, and two fusses cost a pearl.
//   Shoppers, crystals and pearls are friends: only clumps, mites and hiccups want popping.
//   Foam that's popped any way but softly swells into a wall. A sponge is soft.
import { ANTS, TILE, TOWERS, antAt, canBuildHere, gap, hurtAnt, pointAt, reach, routeLength, towerStats, upgradeCost } from './round.js';
import { sendBack } from './tide.js';

export const FUSS = 2, WOOZY = 2, WALL_SECS = 9, WALL_TAPS = 3, WALL_WIDE = 30;
export const HOLD = 3, IN_SECS = 2.6, HANDS = 26;                        // a gate held shut; how long the dragon breathes in; how fast things float up
export const WHOLE = 24, GOO_SECS = 7;                                     // a Jelly-Macro left whole this long starts to dribble
export const HOP = 3, STUCK = 7;                                           // an amoeba's bounce, in tiles; how long anybody waits behind a booth
export const WEAK = 3, WEAK_REACH = 0.5, WARN = 4, LATE = 7;                 // a wobble; rush hour: what's opening next, and how long a shut stall still says yes
export const SNEEZE = 100, PUFF = 7, FLING = 170, SLID = 10, GIGGLES = 18;
export const HEATS = Object.freeze(['warm', 'fizz', 'steam']);
export const HUES = Object.freeze(['r', 'b', 'g', 'y', 'p', 'w']);
/** Towers that this file does the work for. */
export const DROP_HELPERS = new Set(['sieve', 'magpost', 'prism', 'amoeba', 'sponge', 'blower']);

const k = (a) => ANTS[a.kind];
const tell = (s, type, p, more = {}) => s.events.push({ type, x: p.x, y: p.y, ...more });
const mid = ([c, r]) => ({ c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE });
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
/** Somebody nobody should pop. */
export const calm = (a) => Boolean(k(a).calm);

// ---- Setting up ------------------------------------------------------------------------------------------
export function openDrop(s, turned) {
  const L = s.level, spot = (p) => mid(turned(p));
  s.shut = new Set(); s.foam = []; s.goo = []; s.wild = []; s.fuss = 0; s.sold = 0; s.missed = 0; s.giggles = 0;
  const box = ([c0, r0, c1, r1]) => { const [a, b] = [turned([c0, r0]), turned([c1, r1])]; return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
  const shut = ([c0, r0, c1, r1]) => { for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) if (!s.path.keys.has(`${c},${r}`)) s.shut.add(`${c},${r}`); };
  s.stalls = L.stalls.map(([want, at], i) => ({ ...spot(at), i, want, first: want, open: true, late: 0 }));
  for (const rt of s.path.routes) { const p = rt.points.at(-1); rt.stall = s.stalls.findIndex((q) => far(q, p) < 5); }
  findForks(s);
  if (L.planet) { const b = box(L.planet); shut(b); s.planet = { x: (b[0] + b[2] + 1) / 2 * TILE, y: (b[1] + b[3] + 1) / 2 * TILE, r: Math.min(b[2] - b[0], b[3] - b[1]) / 2 * TILE + 14, weak: 0 }; }
  if (L.booths) s.booths = L.booths.map(spot);
  if (L.steam) { const b = box(L.steam); s.steam = { x0: b[0] * TILE, y0: b[1] * TILE, x1: (b[2] + 1) * TILE, y1: (b[3] + 1) * TILE, every: L.steam[4], puff: 0 }; }
  if (L.nose) { const p = spot(L.nose), q = spot([L.nose[0] + 1, L.nose[1] + 1]); s.nose = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, tickle: 0, boom: 0 }; shut(box([L.nose[0], L.nose[1], L.nose[0] + 1, L.nose[1] + 1])); }
  if (L.dragon) { const p = spot(L.dragon), q = spot([L.dragon[0] + 1, L.dragon[1] + 1]); s.dragon = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, laugh: 0 }; shut(box([L.dragon[0], L.dragon[1], L.dragon[0] + 1, L.dragon[1] + 1])); }
  if (L.boil) { s.heatIs = 'warm'; }
  for (const q of s.shut) s.rocks.delete(q);
  for (const f of s.forks) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) s.rocks.delete(`${f.c + dc},${f.r + dr}`); // (room for magnets)
  s.rockList = s.rockList.filter(([c, r]) => s.rocks.has(`${c},${r}`));
  if (L.rush) for (const q of s.stalls) q.open = q.i === 0;
}
/** Every place where paths that started together split up. s.forksOn[route]: the ones on that route, in order. */
function findForks(s) {
  const rts = s.path.routes, by = new Map(), at = new Map();
  s.forksOn = rts.map(() => []);
  rts.forEach((rt, i) => {
    let key = rt.cells[0].join();
    for (let n = 1; n < rt.cells.length - 1; n++) {
      key += `;${rt.cells[n]}`;
      if (!by.has(key)) by.set(key, { c: rt.cells[n][0], r: rt.cells[n][1], d: n * TILE, ways: new Map() });
      const f = by.get(key), next = rt.cells[n + 1], w = next.join();
      if (!f.ways.has(w)) f.ways.set(w, { next, routes: [] });
      f.ways.get(w).routes.push(i);
    }
  });
  s.forks = [];
  for (const f of by.values()) {
    if (f.ways.size < 2) continue;
    const k0 = `${f.c},${f.r}`;
    if (!at.has(k0)) { const spot = { ...mid([f.c, f.r]), outs: [] }; at.set(k0, spot); s.forks.push(spot); }
    const spot = at.get(k0);
    for (const w of f.ways.values()) if (!spot.outs.some((o) => o.next.join() === w.next.join())) spot.outs.push({ next: w.next, ...mid(w.next) });
    const ways = spot.outs.map((o) => f.ways.get(o.next.join())).filter(Boolean);
    for (const w of ways) for (const i of w.routes) s.forksOn[i].push({ d: f.d, spot, ways });
  }
  for (const list of s.forksOn) list.sort((p, q) => p.d - q.d);
}
export const forkAt = (s, c, r) => s.forks?.find((f) => f.c === c && f.r === r);
/** Can this one go here? (null: ask the usual rules) */
export function dropSpot(s, c, r, kind) {
  if (s.shut.has(`${c},${r}`)) return false;
  const on = s.path.keys.has(`${c},${r}`), free = !s.towers.some((t) => t.c === c && t.r === r);
  if (kind === 'sieve') return Boolean(forkAt(s, c, r)) && !s.level.points && free;
  if (kind === 'amoeba') { const p = mid([c, r]); return on && free && !forkAt(s, c, r) && ![...s.hills, ...s.stalls, ...(s.booths ?? [])].some((q) => far(q, p) < TILE * 0.9); }
  return null;
}
export function newKit(s, t) {
  if (t.kind === 'magpost') { const want = s.stalls.map((q) => q.want).filter((h) => HUES.includes(h)), had = s.towers.filter((o) => o.kind === 'magpost').map((o) => o.hue); t.hue = guess(s, t, want) ?? want.find((h) => !had.includes(h)) ?? want[0] ?? 'r'; }
  if (t.kind === 'blower') t.at = s.nose && far(t, s.nose) < towerStats('blower', 1).range ? 'nose' : 'path';
}
/** A colour that would come right with a magnet just here. */
function guess(s, t, want) {
  for (const f of s.forks) if (far(f, t) <= towerStats('magpost', 1).range) {
    const o = near(f.outs, t);
    if (o === f.outs[0]) continue;
    for (const q of s.stalls) if (want.includes(q.want) && f.outs[shortest(s, f, [q])] === o) return q.want;
  }
  return null;
}
const near = (outs, p) => outs.reduce((a, b) => (far(b, p) < far(a, p) ? b : a));
/** Does this way out of a fork lead to that stall (without going round again)? */
export const leads = (s, f, o, stall) => s.forksOn.some((list, i) => s.path.routes[i].stall === stall.i && list.some((q) => q.spot === f && q.ways.some((w) => w.next.join() === o.next.join() && w.routes.includes(i))));

// ---- Which way? ---------------------------------------------------------------------------------------------
export const gateOn = (s, f) => s.towers.find((t) => t.kind === 'sieve' && t.c === f.c && t.r === f.r);
export const magReach = (s, t) => towerStats('magpost', t.level).range * (s.planet?.weak > 0 ? WEAK_REACH + 0.15 * (t.level - 1) : 1) * (s.heatIs === 'steam' ? 1.2 : 1);
/** Where somebody goes at a fork: one of f.ways. */
export function way(s, a, f) {
  const outs = f.ways, gate = gateOn(s, f.spot), hue = k(a).hue;
  if (hue && !gate?.points) {
    const m = s.towers.filter((t) => t.kind === 'magpost' && t.hue === hue && far(t, f.spot) <= magReach(s, t)).sort((p, q) => far(p, f.spot) - far(q, f.spot))[0];
    if (m) { const o = outs.map((w) => ({ w, g: far(mid(w.next), m) })).sort((p, q) => p.g - q.g); return (a.mite ? o.at(-1) : o[0]).w; }
    if (a.mite && !(s.breathing > 0)) return outs.at(-1);
  }
  if (s.breathing > 0 && !(gate?.level > 1)) return outs.reduce((p, q) => (q.next[1] < p.next[1] ? q : p)); // (whoooosh, up it goes. A magnet keeps hold of its own)
  if (gate && !(s.heatIs === 'steam' && gate.level < 2)) return gate.points ? outs[gate.flip ? outs.length - 1 : 0] : outs[(k(a).bulk > 1) !== Boolean(gate.flip) ? outs.length - 1 : 0];
  if (k(a).tourist) return outs[(a.id * 7 + f.spot.c) % 3 ? 0 : outs.length - 1]; // (they're lost)
  return outs[0];
}
/** Pushed back past a fork? It'll have to choose again. */
function choose(s, a) {
  if (a.chose != null && a.d < a.chose - 6) a.chose = a.d;
  for (const f of s.forksOn[a.route ?? 0]) {
    if (f.d <= (a.chose ?? -1) || a.d < f.d - 3) continue;
    const g = gateOn(s, f.spot);
    if (g?.held > 0) { a.d = Math.min(a.d, f.d - 3); return true; }
    const w = way(s, a, f);
    if (g) { g.sorted = s.time; g.last = f.ways.indexOf(w); }
    a.route = w.routes[0]; a.chose = f.d;
    return choose(s, a); // (a different route has different forks further on)
  }
  return false;
}
/** Not going anywhere just now? */
export function waiting(s, a, h) {
  if (choose(s, a) || a.woozy > 0 || a.busy > 0) return true;
  const p = pointAt(s, a.d, a.route), q = pointAt(s, a.d + 30, a.route);
  if (s.foam.some((w) => far(w, q) < WALL_WIDE && far(w, p) > 12)) return true;
  if (s.booths?.some((b) => far(b, q) < 24 && far(b, p) > 12)) {
    a.stuck = (a.stuck ?? 0) + h;
    if (a.stuck > STUCK) { lose(s, a, 'flat'); }
    return true;
  }
  return false;
}
export function flow(s, a) {
  let q = 1;
  const p = pointAt(s, a.d, a.route);
  if (s.goo.some((g) => far(g, p) < 26) && !k(a).pair) q *= 0.5;
  if (s.heatIs === 'warm') q *= 0.72; else if (s.heatIs === 'steam') q *= 1.25;
  if (s.steam && inside(s.steam, p)) q *= 1.15;
  if (s.planet?.weak > 0) q *= 1.3;
  if (s.breathing > 0) q *= p.dy < 0 ? 1.5 : p.dy > 0 ? 0.4 : 0.8;
  return q;
}
const inside = (b, p) => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1;

// ---- At the stalls --------------------------------------------------------------------------------------------
/** Is this the right stall? */
export function suits(s, stall, a, now = false) {
  const q = k(a);
  if (stall.want === 'plop' || q.pair) return false;
  if (a.kind === 'bear') return true;
  if (stall.want === 'any') return stall.open || stall.late > 0;
  if (stall.want === 'exit') return Boolean(q.tourist);
  if (!now && stall.late > 0 && stall.was && fits(stall.was, q)) return true; // (it's only just slid away)
  return fits(stall.want, q);
}
function fits(want, q) {
  if (want === 'small' || want === 'big') return !q.hue && !q.tourist && (q.bulk > 1) === (want === 'big');
  return q.hue === want;
}
function fuss(s, n, p, why) {
  s.missed += 1; s.fuss += n;
  let lost = 0;
  while (s.fuss >= FUSS && s.candies > 0) { s.fuss -= FUSS; s.candies -= 1; s.stolen += 1; lost++; }
  tell(s, 'fuss', p, { why, lost, left: s.candies });
}
function lose(s, a, why) { const p = antAt(s, a); s.ants = s.ants.filter((o) => o !== a); fuss(s, 1, p, why); }
/** Somebody's got to the end of the path. */
export function arrive(s, a) {
  const stall = s.stalls[s.path.routes[a.route].stall], q = k(a);
  s.ants = s.ants.filter((o) => o !== a);
  if (a.kind === 'clump') return fuss(s, FUSS, stall, 'clump');
  if (a.kind === 'hiccup') return fuss(s, Math.min(6, 2 + (a.inside?.length ?? 0)), stall, 'hiccup');
  if (!q.calm || a.kind === 'spore') return;
  if (!suits(s, stall, a)) return fuss(s, q.pair ? 2 : 1, stall, stall.want === 'plop' ? 'plop' : q.pair ? 'whole' : stall.want === 'any' ? 'closed' : 'wrong');
  const sugar = q.sugar * (a.kind === 'bear' ? (a.bumped ? 0 : 1) : 2);
  s.sugar += sugar; s.sold += 1; stall.happy = s.time;
  tell(s, 'sold', stall, { kind: a.kind, sugar, bear: a.kind === 'bear' });
}

// ---- Hits ------------------------------------------------------------------------------------------------------
/** Should this tower aim at that one? */
export function aimAt(s, t, a) {
  if (a.gulped || a.kind === 'spore' || (calm(a) && !(a.mite && t.kind === 'lollipop'))) return false;
  return clear(s, t, antAt(s, a));
}
/** Nothing soapy in the way? */
export function clear(s, t, p) {
  return !s.foam.some((w) => { const L = far(t, p) || 1, u = ((w.x - t.x) * (p.x - t.x) + (w.y - t.y) * (p.y - t.y)) / (L * L); return u > 0.12 && u < 0.92 && far(w, { x: t.x + (p.x - t.x) * u, y: t.y + (p.y - t.y) * u }) < 22; });
}
/** How much of a hit gets through (0: none at all). */
export function dropHit(s, a, dmg, how) {
  if (how === 'soft') return dmg;
  if (a.kind === 'spore') { s.ants = s.ants.filter((o) => o !== a); swell(s, antAt(s, a)); return 0; }
  if (a.mite) { a.mite = false; a.hit = 0.15; s.sugar += 1; tell(s, 'miteOff', antAt(s, a)); return 0; }
  if (!calm(a)) return a.kind === 'hiccup' && s.hills.some((q) => far(q, antAt(s, a)) < TILE * 3.5) ? dmg * 1.6 : dmg; // (it's softest by the spout)
  a.hit = 0.15;
  if (a.woozy > 0 || a.sorry > s.time) return 0;
  a.woozy = WOOZY; a.bumped = true; a.sorry = s.time + 5;
  fuss(s, 1, antAt(s, a), 'bumped');
  return 0;
}
function swell(s, p) { s.foam.push({ x: p.x, y: p.y, t: WALL_SECS, taps: 0 }); tell(s, 'swelled', p); }

// ---- Towers ------------------------------------------------------------------------------------------------------
const TRICKS = {
  sieve(s, t, st, who, h) { t.held = Math.max(0, (t.held ?? 0) - h); },
  magpost(s, t, st) {
    for (const a of s.ants) if (a.mite && k(a).hue !== t.hue && far(antAt(s, a), t) <= magReach(s, t)) { a.mite = false; t.pull = s.time; tell(s, 'miteOff', antAt(s, a), { shoved: true }); }
  },
  prism(s, t, st, who) {
    if (t.cool > 0) return;
    const a = who(st.range).filter((o) => k(o).pair).sort((p, q) => q.d - p.d)[0];
    if (!a) return;
    t.cool = st.every; const p = antAt(s, a); t.aim = Math.atan2(p.y - t.y, p.x - t.x); t.lit = s.time; t.hitAt = p;
    s.ants = s.ants.filter((o) => o !== a);
    [...k(a).pair].forEach((hue, i) => { s.spare(s, `half${hue}`, a.route, Math.max(4, a.d - i * 26)); const b = s.ants.at(-1); b.chose = a.chose; b.slide = { dx: i ? -9 : 9, dy: -9, t: 0.35, of: 0.35, up: true }; b.busy = 0.35; });
    s.sugar += 1; tell(s, 'halved', p, { kind: a.kind });
  },
  amoeba(s, t, st) {
    if (t.cool > 0) return;
    const a = s.ants.find((o) => !o.slide && !(o.bounced ?? []).includes(t.id) && far(pointAt(s, o.d, o.route), t) < 15);
    if (!a) return;
    t.cool = st.every; t.boing = s.time; (a.bounced ??= []).push(t.id); a.stuck = 0;
    leap(s, a, HOP * TILE); tell(s, 'bounceOn', t);
  },
  sponge(s, t, st, who) {
    if (t.cool > 0) return;
    const w = s.wild.find((q) => far(q, t) <= st.range), f = s.foam.find((q) => far(q, t) <= st.range), a = who(st.range).filter((o) => o.kind === 'spore').sort((p, q) => q.d - p.d)[0];
    const at = w ?? (a && antAt(s, a)) ?? f, big = !at && who(st.range).find((o) => !calm(o));
    if (!at && !big) return;
    t.cool = st.every; const p = at ?? antAt(s, big); t.aim = Math.atan2(p.y - t.y, p.x - t.x); t.wiped = s.time; t.hitAt = { x: p.x, y: p.y };
    if (w) s.wild = s.wild.filter((q) => q !== w); else if (a) s.ants = s.ants.filter((q) => q !== a); else if (f) { f.t -= 4; return; } else { hurtAnt(s, big, st.dmg * (big.kind === 'hiccup' ? 2 : 1), 'soft'); return; }
    s.sugar += 1; tell(s, 'soaked', p, { sugar: 1 });
  },
  blower(s, t, st, who, h) {
    if (t.at === 'nose' && s.nose && far(s.nose, t) <= st.range + 20) {
      t.aim = Math.atan2(s.nose.y - t.y, s.nose.x - t.x);
      if (t.cool > 0) return;
      t.cool = st.every; t.puffed = s.time; if (s.nose.tickle > 4) tell(s, 'tissue', s.nose);
      s.nose.tickle = Math.max(0, s.nose.tickle - PUFF * (1 + 0.6 * (t.level - 1)));
      return;
    }
    for (const w of s.wild) if (far(w, t) <= st.range) { const g = far(w, t) || 1; w.vx += (w.x - t.x) / g * 170 * h; w.vy += (w.y - t.y) / g * 170 * h; t.puffed = s.time; t.aim = Math.atan2(w.y - t.y, w.x - t.x); }
    if (t.cool > 0) return;
    const bad = who(st.range).filter((a) => a.kind === 'clump' || a.kind === 'mite');
    if (!bad.length) return;
    t.cool = st.every; t.puffed = s.time; const p = antAt(s, bad[0]); t.aim = Math.atan2(p.y - t.y, p.x - t.x);
    for (const a of bad) { if (!(a.blew > s.time)) { a.blew = s.time + 4; sendBack(s, a, st.push); } hurtAnt(s, a, st.dmg, 'soft'); }
    tell(s, 'gust', t, { range: st.range, n: bad.length });
  },
};
/** Up in the air and down again, this much further on. */
function leap(s, a, by) {
  const from = antAt(s, a), next = s.forksOn[a.route].find((f) => f.d > (a.chose ?? -1) && f.d > a.d);
  a.d = Math.min(a.d + by, routeLength(s, a) - 6, next ? next.d - 4 : Infinity); a.slide = null; // (never over a fork)
  const to = antAt(s, a);
  a.slide = { dx: from.x - to.x, dy: from.y - to.y, t: 0.55, of: 0.55, up: true }; a.busy = 0.55;
}

// ---- The clock ------------------------------------------------------------------------------------------------------
export function dropTime(s, h) {
  const L = s.level;
  for (const a of [...s.ants]) {
    for (const q of ['busy', 'woozy']) if (a[q] > 0) a[q] = Math.max(0, a[q] - h);
    if (a.slide) { a.slide.t -= h; if (a.slide.t <= 0) a.slide = null; }
    const q = k(a);
    if (q.pair) {
      const was = a.whole ?? 0; a.whole = was + h;
      if (a.whole > WHOLE && Math.floor(a.whole / 1.5) > Math.floor(was / 1.5)) { const p = pointAt(s, a.d, a.route); s.goo.push({ x: p.x, y: p.y, t: GOO_SECS }); if (was <= WHOLE + 1.5) tell(s, 'dribble', p); }
    } else if (a.kind === 'mite') {
      const p = antAt(s, a), to = s.ants.find((o) => k(o).hue && !o.mite && !(o.spared > s.time) && far(antAt(s, o), p) < 30);
      if (to) { s.ants = s.ants.filter((o) => o !== a); to.mite = true; to.spared = s.time + 1; tell(s, 'clung', p); }
    } else if (a.kind === 'hiccup') {
      const p = antAt(s, a); a.inside ??= [];
      if (a.inside.length < 5) for (const o of [...s.ants]) if (o !== a && calm(o) && a.inside.length < 5 && !(o.freed > s.time) && far(antAt(s, o), p) < 34) { s.ants = s.ants.filter((e) => e !== o); a.inside.push(o); tell(s, 'gulped', p, { n: a.inside.length }); }
    }
  }
  s.breathing = Math.max(0, (s.breathing ?? 0) - h);
  if (L.breath && Math.floor((s.waveT + IN_SECS) / L.breath) > (s.breaths ?? 0)) { s.breaths = Math.floor((s.waveT + IN_SECS) / L.breath); s.breathing = IN_SECS; tell(s, 'breathIn', { x: s.W / 2, y: 0 }); }
  if (s.planet) { s.planet.weak = Math.max(0, s.planet.weak - h); const n = Math.floor(s.waveT / L.wobble); if (n > (s.wobbles ?? 0)) { s.wobbles = n; s.planet.weak = WEAK; tell(s, 'wobble', s.planet); } }
  if (s.steam) { s.steam.puff = Math.max(0, s.steam.puff - h); const n = Math.floor(s.waveT / s.steam.every); if (n > (s.puffs ?? 0)) { s.puffs = n; s.steam.puff = 1; for (const a of s.ants) if (!a.slide && inside(s.steam, antAt(s, a)) && !s.booths?.some((b) => { const p = antAt(s, a), q = pointAt(s, a.d + 60, a.route); return far(b, p) < 80 || far(b, q) < 50; })) leap(s, a, 44); tell(s, 'puffUp', { x: (s.steam.x0 + s.steam.x1) / 2, y: s.steam.y1 }); } }
  if (L.rush) rush(s, h);
  if (L.boil) { for (const q of s.stalls) q.late = Math.max(0, q.late - h); const i = Math.floor(s.waveT / L.boil) % 3, now = HEATS[i]; if (now !== s.heatIs) boil(s, now); if (now === 'fizz' && Math.floor(s.waveT / 2.4) > (s.fizzes ?? 0)) { s.fizzes = Math.floor(s.waveT / 2.4); for (const a of s.ants) if (a.id % 3 === s.fizzes % 3 && !a.slide && !(a.woozy > 0)) leap(s, a, 40); } }
  if (s.dragon) s.dragon.laugh = Math.max(0, s.dragon.laugh - h);
  if (s.nose) sniffle(s, h);
  if (L.wild) wild(s, h);
  for (const list of [s.foam, s.goo]) for (const q of list) q.t -= h;
  s.foam = s.foam.filter((q) => q.t > 0); s.goo = s.goo.filter((q) => q.t > 0);
  for (const t of s.towers) {
    if (!DROP_HELPERS.has(t.kind)) continue;
    t.cool -= h;
    TRICKS[t.kind](s, t, towerStats(t.kind, t.level), (range) => s.ants.filter((a) => gap(s, antAt(s, a), t) <= reach(s, t, range) && clear(s, t, antAt(s, a))), h);
  }
}
/** Popped a hiccup? Everybody it swallowed gets out again. */
export function letOut(s, a) {
  const from = antAt(s, a), start = a.chose > 0 ? Math.min(a.d, a.chose - 12) : a.d; // (back before the last fork, so they can choose again)
  (a.inside ?? []).forEach((o, i) => {
    const d = Math.max(4, start - i * 20); Object.assign(o, { d, route: a.route, chose: d, freed: s.time + 8, slide: null, busy: 0.6 });
    const to = antAt(s, o); o.slide = { dx: from.x - to.x, dy: from.y - to.y, t: 0.6, of: 0.6, up: true }; s.ants.push(o);
  });
  if (a.inside?.length) tell(s, 'letOut', antAt(s, a), { n: a.inside.length });
}
/** Who's open? The stalls take turns, near ones and far ones. */
export const TURNS = Object.freeze([0, 2, 1, 3, 0, 3, 1, 2]);
function rush(s, h) {
  const [every] = s.level.rush, at = Math.max(0, s.waveT) + (s.wave - 1) * 15 * 3, i = Math.floor(at / every), now = TURNS[i % 8], next = TURNS[(i + 1) % 8], soon = every - at % every < WARN;
  for (const q of s.stalls) {
    if (q.open && q.i !== now) { q.late = LATE; tell(s, 'closing', q); }
    if (!q.open && q.i === now) tell(s, 'opening', q);
    q.open = q.i === now; q.late = Math.max(0, q.late - h);
    if (soon && !q.next && q.i === next) tell(s, 'nextUp', q);
    q.next = soon && q.i === next;
  }
}
/** The stalls slide about to stay dry: FIZZ swaps the first two, STEAM the others too. */
function boil(s, now) {
  s.heatIs = now;
  const w = s.stalls.map((q) => q.first), swap = (i, j) => { [w[i], w[j]] = [w[j], w[i]]; };
  if (now === 'fizz') swap(0, 1); if (now === 'steam') swap(2, 3);
  let n = 0; for (const q of s.stalls) if (q.want !== w[q.i]) { q.slid = s.time; q.was = q.want; q.late = SLID; q.want = w[q.i]; n++; }
  tell(s, 'boil', { x: s.W / 2, y: s.H / 2 }, { heat: now, n });
}
function sniffle(s, h) {
  const n = s.nose; n.boom = Math.max(0, n.boom - h);
  if (!s.ants.length) return;
  n.tickle += s.level.tickly * (1 + 0.16 * (s.wave - 1)) * h;
  if (n.tickle < SNEEZE) return;
  n.tickle = 0; n.boom = 1.2;
  for (const a of s.ants) { sendBack(s, a, FLING, 0.7, true); if (calm(a)) a.woozy = 1; }
  tell(s, 'achoo', n); fuss(s, FUSS, n, 'achoo');
}
function wild(s, h) {
  const n = Math.floor(s.waveT / s.level.wild);
  if (n > (s.wilds ?? 0) && s.ants.length) {
    s.wilds = n; const i = n * 5 + s.wave * 3, a = s.ants.filter((o) => k(o).tourist)[0], p = a ? antAt(s, a) : { x: s.W / 2, y: s.H / 2 };
    const from = i % 2 ? { x: s.W + 10, y: s.H * (0.2 + (i % 5) * 0.14) } : { x: s.W * (0.3 + (i % 5) * 0.14), y: i % 4 ? -10 : s.H + 10 }, g = far(p, from) || 1;
    s.wild.push({ ...from, vx: (p.x - from.x) / g * 42, vy: (p.y - from.y) / g * 42, id: n, age: 0 });
    tell(s, 'drifting', from);
  }
  for (const w of s.wild) {
    w.age += h; w.x += w.vx * h; w.y += w.vy * h; const v = Math.hypot(w.vx, w.vy); if (v > 110) { w.vx *= 110 / v; w.vy *= 110 / v; }
    for (const a of s.ants) if (k(a).tourist && !(a.woozy > 0) && !(a.sorry > s.time) && far(antAt(s, a), w) < 26) { a.woozy = 3; a.sorry = s.time + 6; w.gone = true; s.goo.push({ x: w.x, y: w.y, t: 3 }); a.helmets = (a.helmets ?? 0) + 1; fuss(s, 1, w, 'helmet'); break; }
  }
  s.wild = s.wild.filter((w) => !w.gone && w.age < 40 && w.x > -60 && w.y > -60 && w.x < s.W + 60 && w.y < s.H + 60);
}

// ---- Taps ---------------------------------------------------------------------------------------------------------------
/** Tap a tower: what happened, or false (then it's just picked, as usual). */
export function tapTower(s, t) {
  if (t.kind === 'sieve') {
    if (s.level.breath && s.breathing > 0) { t.held = Math.max(t.held ?? 0, HOLD); tell(s, 'held', t); return 'held'; }
    if (!s.level.points && !s.level.boil && s.phase !== 'wave') return false; // (between waves: the usual card, with a button)
    return flipGate(s, t);
  }
  return false;
}
export function flipGate(s, t) { t.flip = !t.flip; t.flipped = s.time; tell(s, 'flipped', t, { flip: t.flip }); return 'flipped'; }
/** A magnet's next colour (only ones there's a stall for). */
export function nextHue(s, t, hue) {
  const all = HUES.filter((q) => s.stalls.some((o) => o.first === q));
  t.hue = hue ?? all[(all.indexOf(t.hue) + 1) % all.length]; t.pull = s.time; tell(s, 'hue', t, { hue: t.hue }); return t.hue;
}
export function turnBlower(s, t) { t.at = t.at === 'nose' ? 'path' : 'nose'; tell(s, 'turned', t, { at: t.at }); return t.at; }
/** Something on the board to tap. */
export function prod(s, x, y) {
  const p = { x, y }, f = s.foam.find((q) => far(q, p) < 34);
  if (f) { f.taps += 1; tell(s, 'squeak', f, { left: WALL_TAPS - f.taps }); if (f.taps >= WALL_TAPS) s.foam = s.foam.filter((q) => q !== f); return 'squeak'; }
  if (s.breathing > 0) { const g = s.forks.map((q) => gateOn(s, q)).find((t) => t && far(t, p) < 40); if (g) return tapTower(s, g); }
  if (s.dragon && far(s.dragon, p) < 60) {
    if (s.phase !== 'wave') return 'dragonNap'; if (s.dragon.laugh > 0.4) return 'laughing';
    s.dragon.laugh = 1.2; s.giggles += 1; tell(s, 'giggle', s.dragon, { n: s.giggles, of: GIGGLES });
    if (s.giggles % GIGGLES === 0) { s.sugar += 15; for (const a of [...s.ants]) if (!calm(a)) { sendBack(s, a, FLING, 0.7, true); hurtAnt(s, a, 14, 'soft'); } tell(s, 'happySneeze', s.dragon, { sugar: 15 }); }
    return 'giggle';
  }
  if (s.nose && far(s.nose, p) < 60) return 'nose';
  return false;
}
/** Everything a new wave needs. */
export function newStream(s) { Object.assign(s, { breaths: 0, wobbles: 0, puffs: 0, wilds: 0, fizzes: 0, breathing: 0 }); if (s.level.boil && s.heatIs !== 'warm') boil(s, 'warm'); }
/** A wave's over. */
export function mopUp(s) {
  Object.assign(s, { foam: [], goo: [], wild: [], breathing: 0 });
  if (s.planet) s.planet.weak = 0;
  if (s.nose) s.nose.tickle = Math.min(s.nose.tickle, 40);
  for (const t of s.towers) t.held = 0;
}

// ---- The robot (it plays these levels in the tests, and sorts like somebody sensible would) --------------------------------
/** Which way out of a fork this kind should go, or -1 if it doesn't matter. */
export function wants(s, f, kind) {
  const a = { kind }, right = s.stalls.filter((q) => suits(s, q, a, true));
  return right.length ? shortest(s, f, right) : -1;
}
/** The quickest way out of a fork to one of these stalls (-1: there isn't one). */
export function shortest(s, f, stalls) {
  let best = -1, len = Infinity;
  s.forksOn.forEach((list, i) => { const rt = s.path.routes[i]; if (stalls.some((q) => q.i === rt.stall)) for (const q of list) if (q.spot === f && rt.length - q.d < len) { len = rt.length - q.d; best = f.outs.findIndex((o) => q.ways.some((w) => w.next.join() === o.next.join() && w.routes.includes(i))); } });
  return best;
}
/** How a gate ought to be set just now (null: no idea). */
export function setting(s, t) {
  const f = forkAt(s, t.c, t.r);
  if (t.points) { const q = s.stalls.find((o) => o.next) ?? s.stalls.find((o) => o.open), i = shortest(s, f, [q]); return i < 0 ? null : i > 0; }
  const tiny = wants(s, f, s.level.wild ? 'tourant' : 'dot'), big = wants(s, f, s.level.wild ? 'bag' : 'bub');
  return tiny === big ? null : tiny > 0 || big === 0;
}
/** Gates, magnets, prisms and pads first, where they belong. Then something for the clumps. */
export function dropBuild(s, build, upgrade) {
  const only = s.level.only, has = (q) => only.includes(q), can = (q) => s.sugar >= TOWERS[q].cost, n = (q) => s.towers.filter((t) => t.kind === q).length;
  const free = (kind, ok) => { const out = []; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (canBuildHere(s, c, r, kind)) { const p = mid([c, r]); if (ok(p)) out.push(p); } return out; };
  const cover = (p, range) => s.path.cells.filter((c) => far(mid(c), p) < range).length;
  const kinds = new Set(s.level.waves.slice(0, s.wave + 1).flat().map(([q]) => q)); for (const q of [...kinds]) if (ANTS[q].pair) for (const h of ANTS[q].pair) kinds.add(`half${h}`);
  const put = (kind, p) => p && can(kind) && build(s, kind, p.c, p.r);
  if (has('prism') && [...kinds].some((q) => ANTS[q].pair)) { const rt = s.level.waves.flat().find(([q]) => ANTS[q].pair)[3] ?? 0, f = s.forksOn[rt][0], before = s.path.routes[rt].cells.slice(1, f.d / TILE), see = (p) => before.filter((c) => far(mid(c), p) < 80).length; while (n('prism') < 1 + Math.floor(s.wave / 2) && can('prism')) if (!put('prism', free('prism', (p) => far(p, f.spot) > 90 && see(p)).sort((p, q) => see(q) - see(p) || far(p, f.spot) - far(q, f.spot))[0])) break; }
  if (has('sieve')) for (const f of s.forks) { const w = new Set([...kinds].filter((q) => !ANTS[q].hue && ANTS[q].calm && q !== 'bear' && q !== 'spore').map((q) => wants(s, f, q))); w.delete(-1); if ((w.size > 1 || (w.size && [...w][0] !== 0)) && !gateOn(s, f)) { if (!put('sieve', f)) return; } }
  for (const t of s.towers) if (t.kind === 'sieve') { const q = setting(s, t); if (q != null) t.flip = q; }
  if (has('amoeba')) for (const b of s.booths) if (!s.towers.some((t) => t.kind === 'amoeba' && far(t, b) < TILE * 2.6) && [...kinds].some((q) => ANTS[q].hue && s.stalls.some((o) => o.want === ANTS[q].hue && (Math.abs(o.x - b.x) < 5 || Math.abs(o.y - b.y) < 5)))) { const rt = s.path.routes.find((q) => q.cells.some((c) => c[0] === b.c && c[1] === b.r)), i = rt.cells.findIndex((c) => c[0] === b.c && c[1] === b.r); if (!put('amoeba', mid(rt.cells[i - 1])) && !put('amoeba', mid(rt.cells[i - 2]))) return; }
  if (has('magpost')) for (const f of s.forks) for (const [i, o] of f.outs.entries()) if (i) for (const kind of kinds) {
    const hue = ANTS[kind].hue; if (!hue || wants(s, f, kind) !== i || s.towers.some((t) => t.kind === 'magpost' && t.hue === hue && far(t, f) <= towerStats('magpost', t.level).range && near(f.outs, t) === o)) continue;
    const p = free('magpost', (q) => far(q, f) <= TOWERS.magpost.range * 0.98 && near(f.outs, q) === o && !s.forks.some((g) => g !== f && far(g, q) <= TOWERS.magpost.range)).sort((a, b) => far(a, o) - far(b, o) || far(b, f.outs[0]) - far(a, f.outs[0]))[0];
    if (!put('magpost', p)) return; s.towers.at(-1).hue = hue;
  }
  if (has('blower') && s.nose) while (n('blower') < 2 + Math.floor(s.wave / 2)) if (!put('blower', free('blower', (p) => far(p, s.nose) < TOWERS.blower.range).sort((p, q) => cover(q, 100) - cover(p, 100))[0])) break;
  const fight = ['lollipop', ...(has('sponge') && ([...kinds].some((q) => q === 'spore' || q === 'hiccup') || s.level.wild) ? ['sponge'] : [])];
  for (let i = 0; i < 40; i++) {
    const kind = n('sponge') < n('lollipop') / 2 && fight[1] ? 'sponge' : 'lollipop';
    if (n('lollipop') + n('sponge') < 3 + s.wave * 1.5) { if (!put(kind, free(kind, (p) => !s.forks.some((f) => far(p, f) < TILE * 1.6)).sort((p, q) => cover(q, 115) - cover(p, 115))[0])) break; } else break;
  }
  for (const t of [...s.towers].sort((a, b) => a.level - b.level)) if (['lollipop', 'sponge', 'blower', 'prism'].includes(t.kind) || (t.kind === 'amoeba' && s.wave > 1) || (t.kind === 'sieve' && (s.level.breath || s.level.boil))) { const c = upgradeCost(t, s); if (c != null && s.sugar >= c) upgrade(s, t); }
}
/** One look at the board, and maybe a tap. */
export function mind(s) {
  for (const t of s.towers) {
    if (t.kind === 'sieve') { if (s.level.breath && s.breathing > 0 && !(t.held > 0) && t.level < 2) return tapTower(s, t); const q = setting(s, t); if (q != null && q !== Boolean(t.flip)) return flipGate(s, t); }
    if (t.kind === 'magpost' && s.level.boil) { const f = s.forks.find((q) => far(q, t) <= towerStats('magpost', t.level).range), o = f && near(f.outs, t), q = f && s.stalls.find((e) => HUES.includes(e.want) && f.outs[shortest(s, f, [e])] === o); if (q && q.want !== t.hue) return nextHue(s, t, q.want); }
  }
  if (s.foam.length) return prod(s, s.foam[0].x, s.foam[0].y);
  if (s.dragon && s.dragon.laugh <= 0.4 && s.phase === 'wave') return prod(s, s.dragon.x, s.dragon.y);
  return false;
}
