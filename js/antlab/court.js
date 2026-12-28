// Sugar Ants, The Wax Tax: tow bees and the courthouse steps (pure, no DOM).
// round.js calls in here; the levels are in arc1.js.
//
//   Tether-Tow Bees: two bees with a wax chest on strings between them. The
//   chest holds three candies. Whoever gets ahead waits for the other. Pop
//   one, and the other wobbles on very slowly with the whole chest.
//   Bramble Snippers: garden shears that go for the strings first. Snip! The
//   chest drops, and they're two ordinary bees.
//   Wax Shield: a tilted shield. Bees who come close bounce off it, back the way they came: down the steps,
//   or (on a path) back along it. Tow bees go together, chest and all.
import { ANTS, antAt, gap, inAir, isUnder, routeLength } from './round.js';

export const WOBBLE = 0.45;         // how fast one tow bee goes with the whole chest
export const TOW_APART = 15;        // how far each is from the middle (px)
export const SLACK = 3;             // one can get this far ahead of the other
export const TRACK_EVERY = 0.4, TRACK_KEEP = 9; // bees remember where they've just been
export const BOUNCE_SECS = 0.6;
export const SKIP_BACK = 120;       // how far back along a path a shield sends a bee (px)

export const mate = (s, a) => (a.tow ? s.ants.find((o) => o !== a && o.tow === a.tow) : null);
/** Two of them set off together. */
export function yoke(a, b) { a.tow = b.tow = `t${a.id}`; a.lane = -1; b.lane = 1; }
/** Still got the chest, but on its own? */
export const alone = (s, a) => Boolean(a.tow) && !mate(s, a);
const along = (s, a) => (a.dir > 0 ? a.d : 2 * routeLength(s, a) - a.d);
/** Is it waiting for the other one to catch up? */
export function waitsForMate(s, a) { const b = mate(s, a); return Boolean(b) && along(s, a) > along(s, b) + SLACK; }
/** How many candies this one takes: a pair fills one chest between them, and without its chest it's just the one. */
export const chestOf = (s, a, n) => (!a.tow ? 1 : mate(s, a)?.carry ? 0 : n);
/** One's popped: the other keeps the chest. True if there was somebody to keep it. */
export function handOver(s, a) {
  const b = mate(s, a);
  if (!b) return false;
  const p = antAt(s, b);
  s.events.push({ type: 'wobble', id: b.id, x: p.x, y: p.y });
  if (!a.carry) return false;
  b.carry += a.carry; b.dir = -1;
  return true;
}
/** Where the chests are: { x, y, full, ants }. */
export function chests(s) {
  const out = [], done = new Set();
  for (const a of s.ants) {
    if (!a.tow || done.has(a.tow)) continue;
    done.add(a.tow);
    const b = mate(s, a), p = antAt(s, a), q = b ? antAt(s, b) : p;
    out.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 + (b ? 13 : 17), full: Boolean(a.carry || b?.carry), ants: b ? [p, q] : [p], id: a.tow });
  }
  return out;
}

/** The snippers' turn. Strings come first; otherwise they nip whoever's closest to home. */
export function snip(s, t, st, near, target, hurt) {
  const a = near.find((o) => o.tow && o.carry) ?? near.find((o) => o.tow) ?? target, p = antAt(s, a);
  t.aim = Math.atan2(p.y - t.y, p.x - t.x);
  s.events.push({ type: 'snip', x: p.x, y: p.y, tx: t.x, ty: t.y, string: Boolean(a.tow) });
  if (a.tow) {
    for (const o of [mate(s, a), a]) {
      if (!o) continue;
      if (o.carry) { s.loose.push({ id: -o.id, x: p.x, y: p.y, n: o.carry }); s.events.push({ type: 'loose', n: o.carry, x: p.x, y: p.y }); o.carry = 0; }
      o.tow = null;
    }
  }
  hurt(s, a, st.dmg);
}

/** Bees on the steps remember where they've been, so a shield can send them back there. */
export function track(s, a, h) {
  if (a.trackDir !== a.dir) { a.trackDir = a.dir; a.track = []; a.trackT = 0; }
  a.trackT += h;
  if (a.trackT < TRACK_EVERY) return;
  a.trackT = 0;
  a.track.push({ x: a.x, y: a.y });
  if (a.track.length > TRACK_KEEP) a.track.shift();
}
/** A Wax Shield's turn: the nearest bee who hasn't bounced off it yet (each way). True if one did. */
export function bounce(s, t, st, hurt) {
  let to = null, close = st.range;
  for (const a of s.ants) {
    if (!ANTS[a.kind].wings || ANTS[a.kind].boss || inAir(a) || a.fling || a.skip || (s.open && !a.track?.length) || isUnder(s, a) || a.bounced?.has(`${t.id}:${a.dir}`)) continue;
    const d = gap(s, t, antAt(s, a));
    if (d <= close) { close = d; to = a; }
  }
  if (!to) return false;
  (to.bounced ??= new Set()).add(`${t.id}:${to.dir}`);
  if (!s.open) {
    for (const a of [to, mate(s, to)]) if (a) a.skip = { from: a.d, to: Math.max(0, Math.min(routeLength(s, a) - 1, a.d - to.dir * SKIP_BACK)), t: 0 };
    return boing(s, t, st, hurt, to);
  }
  const back = to.track[0];
  to.track = [];
  to.nap = 0; to.k = 0; to.to = null;
  to.fling = { x: back.x, y: back.y, fx: to.x, fy: to.y, t: 0, whee: true };
  return boing(s, t, st, hurt, to);
}
function boing(s, t, st, hurt, to) {
  const p = antAt(s, to);
  t.aim = Math.atan2(p.y - t.y, p.x - t.x);
  s.events.push({ type: 'boing', x: p.x, y: p.y, tx: t.x, ty: t.y });
  hurt(s, to, st.dmg);
  return true;
}
/** Bouncing back along a path. */
export function skipping(a, h) {
  const q = a.skip;
  q.t += h;
  const k = Math.min(1, q.t / BOUNCE_SECS);
  a.d = q.from + (q.to - q.from) * k;
  if (k >= 1) a.skip = null;
}
/** How high up it is, mid-bounce (px). */
export const skipHeight = (a) => (a.skip ? Math.sin(Math.min(1, a.skip.t / BOUNCE_SECS) * Math.PI) * 34 : 0);
/** On its way through the air. */
export function tossed(a, h) {
  const f = a.fling;
  f.t += h;
  const k = Math.min(1, f.t / BOUNCE_SECS);
  a.x = f.fx + (f.x - f.fx) * k; a.y = f.fy + (f.y - f.fy) * k; a.k = k;
  if (k >= 1) { a.fling = null; a.to = null; }
}
