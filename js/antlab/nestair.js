// The Cloud-Whale Observatory's adventure levels (airmaps.js): the things only they have.
// Pure rules, no DOM; nest.js calls these. In a map:
//
// air: it's all up in the clouds.
// movers with sink and drift: [dx, dy]: a balloon's basket. It only sets off with you in it, that way, that far. It
//   waits while you jump about, and goes home once you've stepped off.
// sails: [x, y, dir]: run into one the way it's blowing, and it throws you.
// beetles: here they're storm-sheep. Bounce on one and your hair goes frizzy (me.fuzz): your next jump's a very long one.
// rods: [[x, y], [x, y]]: with frizzy hair, get near either end and you zip along to the other.
// forks: [x, y, note], and movers with note: [y, y, y]: teacups. Ting a fork, and every cup in the hat floats to where
//   that note keeps it (me.note).
// breezes: [x, y, w, h, push]: wind that carries you along when you're off the ground. (It's always calm by a lantern.)
// lenses: { kind, x, y }: a brass ring. Hold down by it, and it turns till it's lined up. Then something's made.
import { cleared, moverAt } from './nest.js';
import { make } from './nestwind.js';

export const SAIL = 13.4, PUFF = 8.6;        // how high and how far a sail throws you
export const LEAP = 9;                       // how far a frizzy jump goes
export const ZIP = 17;                       // how fast you go along a rod
export const TURN = 1.3;                     // seconds to turn a lens
const RIDE = 2.6;

/** In a balloon's basket? Off it goes. (Part of moving about, so the robot does it too.) */
export function ferry(s, h) {
  const p = s.me, m = p.on == null ? null : s.map.movers[p.on];
  if (!m?.drift) { if (p.sink && (p.ground || p.rope)) p.sink = null; return; }
  const was = p.sink?.i === p.on ? p.sink.d : 0, d = Math.min(m.sink, was + (m.speed ?? RIDE) * h), dx = m.drift[0] * (d - was); if (!was) s.events.push({ type: 'castOff' }); else if (was < m.sink && d >= m.sink) s.events.push({ type: 'docked' });
  if (cleared(s, p.x + dx, p.y - 0.01)) p.x += dx; p.sink = { i: p.on, d };
}
export const basketAt = (s, i, m, d = s.me.sink?.i === i ? s.me.sink.d : 0) => ({ x: m.from[0] + m.drift[0] * d, y: m.from[1] + m.drift[1] * d });
export const cupAt = (s, m) => ({ x: m.x, y: m.note[s.me.note ?? 0] });
/** Into a sail? */
export function sailing(s, side) {
  const p = s.me; if (p.push || p.low || p.bubble) return false;
  const q = s.map.sails.find(([x, y, dir]) => side === dir && Math.abs(p.x - x - 0.5) < 0.5 && p.y <= y + 0.05 && p.y > y - 2.4); if (!q) return false;
  Object.assign(p, { vy: -SAIL, push: q[2] * PUFF, vx: q[2] * PUFF, ground: false, cut: true, pogo: false, on: null }); (s.puffs ??= [])[s.map.sails.indexOf(q)] = s.t; s.events.push({ type: 'puff', x: q[0] + 0.5, y: q[1], i: s.map.sails.indexOf(q) }); return true;
}
/** A frizzy jump: up as usual, and a very long way along. */
export function frizzy(s) { const p = s.me; if (!p.fuzz) return; p.push = p.dir * LEAP; p.vx = p.push; p.fuzz = false; s.events.push({ type: 'zapJump', x: p.x, y: p.y }); }
export const railLong = ([[x0, y0], [x1, y1]]) => Math.hypot(x1 - x0, y1 - y0);
/** Frizzy, and near a rod? */
export function grabRod(s) {
  const p = s.me; if (!p.fuzz || p.bubble) return false;
  for (const [i, q] of s.map.rods.entries()) for (const [e, dir] of [[q[0], 1], [q[1], -1]]) if (Math.abs(p.x - e[0]) < 0.9 && Math.abs(p.y - 0.8 - e[1]) < 1.1) { Object.assign(p, { zap: { i, dir, d: dir > 0 ? 0 : railLong(q) }, fuzz: false, vx: 0, vy: 0, ground: false, pogo: false, low: false, on: null, push: 0 }); s.events.push({ type: 'zip' }); return true; }
  return false;
}
export function zipping(s, h) {
  const p = s.me, z = p.zap, q = s.map.rods[z.i], long = railLong(q), d = z.d + z.dir * ZIP * h, k = Math.max(0, Math.min(1, d / long)), at = [0, 1].map((n) => q[0][n] + (q[1][n] - q[0][n]) * k), way = Math.sign(q[1][0] - q[0][0]) * z.dir;
  Object.assign(p, { x: at[0], y: at[1] + 1.2, dir: way || p.dir, zap: { ...z, d } });
  if (d <= 0 || d >= long) Object.assign(p, { zap: null, vx: way * 4, vy: -4, cut: true });
}
/** By a tuning fork? */
export function ting(s) {
  const p = s.me; if (!p.ground) return;
  for (const [x, y, n] of s.map.forks) if (Math.abs(p.x - x - 0.5) < 0.5 && p.y === y && (p.note ?? 0) !== n) { p.note = n; s.rang = { x, y, n, t: s.t }; s.events.push({ type: 'ting', x: x + 0.5, y, n }); }
}
/** The wind, where you are: how much it pushes. */
const calm = (s, p) => s.map.lanterns.some(([c, r]) => Math.abs(p.x - c - 0.5) < 2.2 && p.y <= r + 0.5 && p.y > r - 4.5);
export const breeze = (s) => { const p = s.me; const b = s.map.breezes?.find((q) => p.x >= q[0] && p.x < q[0] + q[2] && p.y > q[1] && p.y <= q[1] + q[3]); return b && !calm(s, p) ? b[4] ?? 0 : 0; };
/** Which lens are you by? */
export const lensBy = (s) => (s.map.lenses ?? []).find((q) => Math.abs(s.me.x - q.x - 0.5) < 0.9 && s.me.y === q.y) ?? null;
export function airStep(s, h) {
  const p = s.me, m = s.map; s.turn ??= {};
  const q = m.lenses && p.low && p.ground ? lensBy(s) : null;
  if (q && !s.made[q.kind]) { const was = s.turn[q.kind] ?? 0; s.turn[q.kind] = was + h / TURN; if (Math.floor(was * 5) !== Math.floor(s.turn[q.kind] * 5)) s.events.push({ type: 'cranking', x: q.x, y: q.y }); if (s.turn[q.kind] >= 1) make(s, q.kind, 'lens'); }
  // (where everything's drawn: it glides there)
  s.glides ??= []; (m.movers ?? []).forEach((o, i) => { if (!o.drift && !o.note) return; const to = moverAt(s, i), at = s.glides[i] ??= { ...to }, far = Math.hypot(to.x - at.x, to.y - at.y), go = p.on === i ? 99 : 16 * h, k = far <= go ? 1 : go / far; at.x += (to.x - at.x) * k; at.y += (to.y - at.y) * k; });
}
