// Sugar Ants, The Wax Tax: receipt moths, ant decoys and the Royal Comb
// Tribunal (pure, no DOM). round.js calls in here; the levels are in arc1.js.
//
//   Receipt Moth: hard to spot in the dark unless a Lantern Lolly shines on
//   it. It takes no candy, but if its Late Fee gets to the basket, every bee
//   hurries for a while.
//   Ant Decoys: tap the candy basket and an ant in a candy costume runs out
//   along the path. The first few bees to meet it carry it... nowhere: they go
//   home happy, with a wrapper.
//   The Tribunal: ant stampers walk to the Queen Bee's gavel box, and it takes
//   five stamps to win. (Tap one to give it a push: it slips past bees for a
//   moment.) The Queen Bee makes her bees hurry, until the syrup comes up
//   through the floor. Then she's on your side, and bonks whoever's closest to home.
import { ANTS, TILE, antAt, gap, hurtAnt, isUnder, pointAt, routeLength } from './round.js';
import { courierAt } from './pollen.js';

export const FEE_SECS = 10, FEE_FAST = 1.6;
export const DECOY_COST = 9, DECOY_LURES = 3, DECOY_SPEED = 80, DECOY_MOST = 3, DECOY_NEAR = 34, DECOY_SUGAR = 2;
export const PUSH_SECS = 1.3, PUSH_FAST = 2.4, PUSH_REST = 4;
export const ROYAL_EVERY = 9, ROYAL_SECS = 3.5, ROYAL_FAST = 1.3, ROYAL_HELP = 5, ROYAL_BONKS = 3, ROYAL_DMG = 12;

// ---- The Late Fee ----------------------------------------------------------------------------------
export function lateFee(s, a) {
  const p = antAt(s, a);
  s.ants = s.ants.filter((o) => o !== a);
  s.fee = FEE_SECS;
  s.events.push({ type: 'lateFee', x: p.x, y: p.y });
}
/** How much faster bees go just now. */
export const hurry = (s) => (s.fee > 0 ? FEE_FAST : 1) * (s.royal?.t > 0 && !s.royal.ours ? ROYAL_FAST : 1);

// ---- Ant decoys ------------------------------------------------------------------------------------
export const canDecoy = (s) => Boolean(s.level.decoys) && s.phase === 'wave' && s.sugar >= DECOY_COST && (s.decoys?.length ?? 0) < DECOY_MOST;
const lurable = (s, a) => a.dir > 0 && !a.carry && !a.tow && !a.nap && !a.held && !ANTS[a.kind].boss && a.kind !== 'moth' && !isUnder(s, a);
/** Off it goes, down the path with the most bees coming. */
export function sendDecoy(s) {
  if (!canDecoy(s)) return false;
  const busy = s.path.routes.map((rt, q) => (rt.air ? -1 : s.ants.filter((a) => lurable(s, a) && (a.route ?? 0) === q).length));
  const route = busy.indexOf(Math.max(...busy)), d = s.path.routes[route].length - TILE * 0.7;
  s.sugar -= DECOY_COST;
  (s.decoys ??= []).push({ route, d, left: DECOY_LURES });
  s.events.push({ type: 'decoy', ...pointAt(s, d, route) });
  return true;
}
export function decoys(s, h) {
  s.fee = Math.max(0, (s.fee ?? 0) - h);
  for (const c of s.decoys ?? []) {
    c.d -= DECOY_SPEED * h;
    const p = pointAt(s, Math.max(0, c.d), c.route);
    for (const a of s.ants) {
      if (!c.left) break;
      if (!lurable(s, a) || gap(s, antAt(s, a), p) > DECOY_NEAR) continue;
      c.left -= 1;
      a.dir = -1; a.duped = true;
      s.sugar += DECOY_SUGAR;
      s.events.push({ type: 'duped', x: p.x, y: p.y, sugar: DECOY_SUGAR });
    }
    if (!c.left) s.events.push({ type: 'tada', x: p.x, y: p.y });
  }
  if (s.decoys?.length) s.decoys = s.decoys.filter((c) => c.left && c.d > TILE);
}

// ---- The Royal Comb Tribunal -------------------------------------------------------------------------
/** Is the contract stamped enough times (or doesn't this level need it)? */
export const allStamped = (s) => !s.level.stamps || s.mail.posted >= s.level.stamps;
/** Tap a stamper for a push. */
export function pushStamper(s, x, y) {
  if (!s.level.stamps || s.phase !== 'wave') return false;
  let best = null, near = TILE * 0.9;
  for (const c of s.mail.out) {
    if (c.wait > 0 || c.dir < 0) continue;
    const p = courierAt(s, c), d = Math.hypot(p.x - x, p.y - y);
    if (d < near) { near = d; best = { c, p }; }
  }
  if (!best) return false;
  if (best.c.tired > 0) return 'tired';
  best.c.push = PUSH_SECS; best.c.tired = PUSH_REST;
  s.events.push({ type: 'push', x: best.p.x, y: best.p.y });
  return true;
}
/** The Queen Bee's turn, up on her throne. */
export function royalty(s, h) {
  if (!s.throne) return;
  const q = (s.royal ??= { t: 0, cool: ROYAL_EVERY * 0.6, ours: false });
  if (!q.ours && s.wave >= s.level.joins) { q.ours = true; q.t = 0; q.cool = ROYAL_HELP; s.events.push({ type: 'queenJoins', x: s.throne.x, y: s.throne.y }); }
  q.t = Math.max(0, q.t - h);
  q.cool -= h;
  if (q.cool > 0 || !s.ants.length) return;
  if (!q.ours) { q.cool = ROYAL_EVERY; q.t = ROYAL_SECS; s.events.push({ type: 'royalBuzz', x: s.throne.x, y: s.throne.y }); return; }
  q.cool = ROYAL_HELP; q.t = 0.8;
  const home = (a) => (a.dir > 0 ? a.d : 2 * routeLength(s, a) - a.d) / routeLength(s, a);
  for (const a of [...s.ants].sort((m, n) => home(n) - home(m)).slice(0, ROYAL_BONKS)) {
    const p = antAt(s, a);
    s.events.push({ type: 'royalHelp', x: s.throne.x, y: s.throne.y, tx: p.x, ty: p.y });
    hurtAnt(s, a, ROYAL_DMG * s.level.tough);
  }
}
