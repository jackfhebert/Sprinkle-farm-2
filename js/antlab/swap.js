// Sugar Ants, playing the other side: what's special about each arc's "now you're them!" level (pure, no DOM).
// They're Ant Raids (raid: true) by the simple rules in plain.js; round.js calls in here, and the levels are in extras.js.
//
//   deliver: one way. Whoever gets to the end has done it (eggs, toys, whales...), and there's no walking back.
//   trick: { does, label, secs, rest, say }  one big button. It works on everybody who's out, then has to rest.
//       hide    nobody can touch them (flying high, diving)      tiptoe  the same, but slowly
//       still   the same, but they stop dead                     zoom    much faster
//       wind    everybody's key is wound right up                hush    every tower stops for a bit
//       puff    blows whoever's on patrol out of the way, and everybody goes faster
//   patrol: [{ kind, route, from, to, speed, does }]  somebody going up and down the path (from, to: how far along, 0 to 1).
//       bonk: sends home whoever they bump into. tangle: holds them up. hollow: only bothers ones with no colour.
//   keys: { secs, slow, spots }  they run down (or get cold), and go slowly or stop. A warm spot puts it right.
//   list: [{ name, icon, need }]  a shopping list: how many from the stall at the end of each path.
//   paint: [[c, r], ...]  puddles. Towers can't see an outline, but an outline can't pick anything up either.
//   crow: secs  every rooster crows at once, this often.
//   breeze: secs  the wind's behind one path at a time, and it changes this often.
//   quieten: { need }  moths hush the towers they go past. When it's all quiet, you've done it.
import { ANTS, TILE, antAt, gap, pointAt, routeLength } from './round.js';

export const PATROL_NEAR = 26, TANGLE_SECS = 1.5, TANGLE_REST = 5, PUFFED = 5, SELF_WIND = 2.5, SWEEP = 3.5;
export const ZOOM = 1.9, TIPTOE = 0.55, TAIL_WIND = 1.6, HEAD_WIND = 0.75, HUSH_NEAR = 96, SPOT_NEAR = 34;
const HIDES = new Set(['hide', 'tiptoe', 'still']);
const far = (s, p, q) => gap(s, p, q);
const tell = (s, type, p, more = {}) => s.events.push({ type, x: p.x, y: p.y, ...more });

/** What a new round needs. turned: a tile, the way round this board is. */
export function openSwap(s, turned) {
  const L = s.level, at = (q) => { const [c, r] = turned(q); return { c, r, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE }; };
  s.candies = Math.max(s.candies, L.goal ?? 0); // (enough for everything there is to carry)
  s.swap = {
    on: 0, rest: 0, crowed: 0, crowing: false, got: (L.list ?? []).map(() => 0),
    patrols: (L.patrol ?? []).map((q, i) => ({ ...q, id: i, d: s.path.routes[q.route ?? 0].length * (q.from + q.to) / 2, dir: 1, stun: 0 })),
    puddles: (L.paint ?? []).map(at), spots: (L.keys?.spots ?? []).map(at),
  };
}
/** Is this level one-way? */
export const oneWay = (s) => Boolean(s.level.letters || s.level.deliver);
/** The trick: how long's left of it, how long till the next. */
export const trickOn = (s) => (s.swap?.on > 0 ? s.level.trick.does : null);
export const canTrick = (s) => Boolean(s.level.trick) && s.phase === 'raid' && s.swap.rest <= 0;
export function tryTrick(s) {
  if (!canTrick(s)) return false;
  const q = s.level.trick; s.swap.on = q.secs; s.swap.rest = q.secs + q.rest;
  if (q.does === 'wind') for (const a of s.ants) if (a.key != null) a.key = s.level.keys.secs;
  if (q.does === 'puff') for (const p of s.swap.patrols) p.stun = PUFFED;
  tell(s, 'trick', s.basket, { does: q.does }); return true;
}
/** Somebody sets off. */
export function kitOut(s, a) {
  if (s.level.keys) a.key = s.level.keys.secs;
  if (s.level.paint) a.blank = true;
}
/** Can nobody touch it just now? (towers, or whoever's on patrol) */
export const safe = (s, a) => Boolean(s.swap) && (HIDES.has(trickOn(s)) || Boolean(a.blank));
/** Are all the towers taking a break? (or this one, for good) */
export const quiet = (s, t) => Boolean(s.swap) && (trickOn(s) === 'hush' || Boolean(t.quiet));
/** The path with the wind behind it, or -1. */
export const windPath = (s) => (s.level.breeze ? Math.floor(s.raidT / s.level.breeze) % s.path.routes.filter((rt) => !rt.air).length : -1);
/** How long till the roosters crow (seconds), or null. */
export const crowIn = (s) => (s.level.crow ? s.level.crow - (s.raidT % s.level.crow) : null);

/** Once a tick. knock(a): send it home. */
export function swapTime(s, h, knock) {
  const w = s.swap, L = s.level; w.on = Math.max(0, w.on - h); w.rest = Math.max(0, w.rest - h);
  if (L.crow) { const n = Math.floor(s.raidT / L.crow); w.crowing = n > w.crowed; w.crowed = n; if (w.crowing) tell(s, 'crowAll', s.basket); }
  if (L.breeze) { const n = windPath(s); if (w.wind != null && w.wind !== n) tell(s, 'breeze', pointAt(s, s.path.routes[n].length / 2, n), { route: n }); w.wind = n; }
  for (const q of w.patrols) {
    if (q.stun > 0) { q.stun = Math.max(0, q.stun - h); continue; }
    const rt = s.path.routes[q.route ?? 0], a = rt.length * q.from, b = rt.length * q.to; q.d += q.dir * q.speed * h; if (q.d >= b) { q.d = b; q.dir = -1; } else if (q.d <= a) { q.d = a; q.dir = 1; }
  }
  for (const a of [...s.ants]) {
    const p = antAt(s, a);
    if (a.key != null) { if (w.spots.some((q) => far(s, p, q) < SPOT_NEAR)) { if (a.key < L.keys.secs * 0.7) tell(s, 'topUp', p); a.key = L.keys.secs; } else { const was = a.key; a.key = Math.max(0, a.key - h); if (was > 0 && !a.key) tell(s, 'ranDown', p); } }
    if (a.key === 0 && !L.keys.slow) { a.idle = (a.idle ?? 0) + h; if (a.idle >= SELF_WIND) { a.idle = 0; a.key = L.keys.secs / 2; } } else a.idle = 0; // (nobody gets stuck: it finds its own key in the end)
    if (a.blank && w.puddles.some((q) => far(s, p, q) < SPOT_NEAR)) { a.blank = false; a.painted = ['r', 'y', 'b'][a.id % 3]; tell(s, 'splosh', p, { hue: a.painted }); }
    if (L.quieten && !a.still) for (const t of s.towers) if (!t.quiet && far(s, p, t) <= HUSH_NEAR) { t.hushed = (t.hushed ?? 0) + h * (ANTS[a.kind].boss || a.kind === 'gobbler' ? 2.5 : 1); if (t.hushed >= L.quieten.need) { t.quiet = true; tell(s, 'shushed', t, { n: s.towers.filter((q) => q.quiet).length, of: s.goal }); } }
    a.snag = Math.max(0, (a.snag ?? 0) - h);
    if (HIDES.has(trickOn(s))) continue;
    for (const q of w.patrols) {
      if (q.stun > 0 || (q.does === 'hollow' && !a.blank)) continue;
      const at = pointAt(s, q.d, q.route ?? 0); if (far(s, at, p) > PATROL_NEAR) continue;
      if (q.does === 'tangle') { if (!a.snag) { a.still = TANGLE_SECS; a.snag = TANGLE_REST; tell(s, 'snagged', p); } } else { tell(s, 'rubbed', p, { kind: q.kind }); knock(a, p); if (q.does === 'hollow') q.stun = SWEEP; break; } // (the Badger stops to sweep up, so the next few can slip by)
    }
  }
}
/** How fast somebody goes: 0 is stopped. */
export function swapPace(s, a) {
  const on = trickOn(s), L = s.level; let k = on === 'zoom' ? ZOOM : on === 'tiptoe' ? TIPTOE : on === 'still' ? 0 : on === 'puff' ? 1.4 : 1;
  if (a.key === 0) k *= L.keys.slow; if (L.breeze) k *= windPath(s) === (a.route ?? 0) ? TAIL_WIND : HEAD_WIND;
  return k;
}
/** At the end of the path: what does it bring back? (null: whatever it can carry) */
export function picksUp(s, a) {
  if (a.blank) { tell(s, 'noColour', antAt(s, a)); return 0; }
  const L = s.level.list; if (!L) return null;
  const i = a.route ?? 0, out = s.ants.filter((o) => (o.route ?? 0) === i).reduce((n, o) => n + (o.carry ?? 0), 0), left = L[i].need - s.swap.got[i] - out;
  if (left <= 0) tell(s, 'soldOut', antAt(s, a), { name: L[i].name }); return Math.max(0, left);
}
/** Home with something off the list. */
export function ticks(s, a) { if (s.level.list && a.carry) s.swap.got[a.route ?? 0] += a.carry; }
/** How many are done, when it isn't things carried home. */
export const hushedAll = (s) => Boolean(s.level.quieten) && s.towers.every((t) => t.quiet);

/** For the robot: which path wants somebody most? (null: whichever's safest) */
export function wantedPath(s) {
  if (s.level.list) { const left = s.level.list.map((q, i) => q.need - s.swap.got[i] - s.ants.filter((a) => (a.route ?? 0) === i).length - s.queue.filter((q2) => q2.route === i).length); return left.indexOf(Math.max(...left)); }
  if (s.level.quieten) { let best = null, most = 0; s.path.routes.forEach((rt, i) => { if (rt.air) return; const n = s.towers.filter((t) => !t.quiet && Array.from({ length: Math.floor(rt.length / 30) }, (_, k) => pointAt(s, k * 30, i)).some((p) => far(s, p, t) < HUSH_NEAR * 0.8)).length; if (n > most) { most = n; best = i; } }); return best; }
  if (s.level.breeze) return windPath(s);
  return null;
}
/** ...and is now a good time for the trick? seen(a): can a tower reach it. */
export function goodTime(s, seen) {
  if (!canTrick(s) || !s.ants.length) return false; const does = s.level.trick.does;
  if (does === 'wind') return s.ants.filter((a) => a.key < 1).length >= Math.max(1, s.ants.length / 3);
  if (s.level.crow) return crowIn(s) < 0.6 && s.ants.some(seen);
  if (does === 'puff' || s.level.paint) return s.swap.patrols.some((q) => !q.stun && s.ants.some((a) => (does === 'puff' || a.blank) && far(s, pointAt(s, q.d, q.route ?? 0), antAt(s, a)) < 64));
  return s.ants.filter(seen).length >= Math.min(3, s.ants.length);
}
/** How far along somebody is, 0 to 1 (for the pictures). */
export const along = (s, a) => a.d / routeLength(s, a);
