// The Sugar-Microbe Bazaar's adventure levels (dropmaps.js): the things only they have.
// Pure rules, no DOM; nest.js calls these. In a map:
//
// drop: we're inside a drop of syrup. floaty: how heavy you are in here (1 is the usual).
// membranes: [x, y, high]: walls so sticky you hang on. Jump, and you're off like a slingshot.
// posts: [x, y, w, high]: something solid standing in the middle of a room.
// dew: [kind, x, y]: dewdrops. A 'blue' one makes you tiny, a 'pink' one puffs you up. A lantern puts you right.
// bars: [x, y, high]: crystal bars. Only somebody tiny gets through.
// plates: { kind, x, y, w }: a big button in the floor. It takes somebody puffed up to push it down, and that
//   makes a span. A span with block: [x, y, w, high] is a crystal gate that melts away.
// hoops: [x, y, vx, vy]: rings of fizz. Go through one, and off you fly.
// movers with rise: [x, from, to]: bubbles that go up and up, like a moving staircase.
import { make } from './nestwind.js';

export const CLING_SLIP = 0.5;               // how fast you slip down a sticky wall
export const SLING = 8.5, FLING_UP = 12.4;   // off you go: across, and up
export const HEAVY = 0.72;                   // how well you jump, puffed up
const RING = 0.95;                           // how near a hoop is near enough

/** How hard things fall in here. */
export const pull = (s) => s.map.floaty ?? 1;
/** How well you jump. */
export const spring = (p) => (p.size > 0 ? HEAVY : 1);
/** Where a rising bubble is, and whether it's a bubble just now (it pops at the top). */
const riseK = (m, clock) => (((clock / m.period + (m.phase ?? 0)) % 1) + 1) % 1;
export const riseAt = (m, clock) => { const [x, from, to] = m.rise, k = riseK(m, clock); return { x: x + Math.sin(k * 19 + (m.phase ?? 0) * 7) * 0.25, y: from + (to - from) * k }; };
export const risen = (m, clock) => { const k = riseK(m, clock); return k > 0.03 && k < 0.97; };

/** Dewdrops, lanterns and plates: how big are you now? */
export function sizeUp(s) {
  const p = s.me; let size = p.size ?? 0;
  for (const q of s.map.dew ?? []) if (Math.abs(p.x - q[1] - 0.5) < 0.6 && Math.abs(p.y - q[2]) < 1.2) size = q[0] === 'blue' ? -1 : 1;
  if (size && s.map.lanterns.some((q) => Math.abs(p.x - q[0] - 0.5) < 0.5 && p.y < q[1] + 0.2 && p.y > q[1] - 1.5)) size = 0;
  if (size < 1 && p.size !== size && inBars(s)) size = p.size; // (not half-way through some bars!)
  if (size !== (p.size ?? 0)) { p.size = size; if (size) p.pogo = false; s.events.push({ type: 'size', size, x: p.x, y: p.y }); }
  if (p.ground && size > 0) for (const q of s.map.plates ?? []) if (!s.made[q.kind] && p.y === q.y && p.x > q.x && p.x < q.x + q.w) make(s, q.kind);
}
/** In among some crystal bars? */
export const inBars = (s) => (s.map.bars ?? []).some(([x, y, h]) => s.me.x > x - 0.35 && s.me.x < x + 1.35 && s.me.y > y && s.me.y <= y + h + 0.01);
/** Through a hoop? Off you fly. */
export function hoop(s) {
  const p = s.me, i = s.map.hoops.findIndex((q) => Math.abs(p.x - q[0]) < RING && Math.hypot(p.x - q[0], p.y - 0.7 - q[1]) < RING);
  if (i < 0) { p.hoop = null; return; }
  if (p.hoop === i || p.rope) return;
  const [, , vx, vy] = s.map.hoops[i];
  Object.assign(p, { hoop: i, vx, vy, push: vx, cut: true, ground: false, on: null, pogo: false, low: false, cling: 0 });
  if (vx) p.dir = Math.sign(vx);
  s.events.push({ type: 'hoop', i });
}
/** Is there sticky wall just here, on this side? */
const sticky = (s, side) => { const p = s.me, x = Math.floor(p.x + side * 0.45); return s.map.membranes.some(([mx, my, h]) => mx === x && p.y > my + 0.3 && p.y - 0.9 < my + h); };
/** Holding on to a sticky wall. True if that's all you're doing. */
export function clinging(s, side, fresh, keys, h, room) {
  const p = s.me;
  if (!p.cling) {
    if (p.ground || !side || p.vy < -5 || p.low || !sticky(s, side)) return false;
    Object.assign(p, { cling: side, vx: 0, vy: 0, push: 0, pogo: false, cut: true, dir: side, on: null });
    s.events.push({ type: 'cling', side });
  }
  if (fresh.up) { // (twaaang)
    const way = -p.cling;
    Object.assign(p, { cling: 0, vx: way * SLING, push: way * SLING, vy: -FLING_UP * Math.sqrt(pull(s)), cut: true, dir: way });
    s.events.push({ type: 'sling' });
    return false;
  }
  if (keys.down || side === -p.cling || !sticky(s, p.cling)) { p.x -= p.cling * 0.06; p.cling = 0; return false; }
  const y = p.y + CLING_SLIP * h;
  if (room(p.x, y)) p.y = y; else p.cling = 0;
  return Boolean(p.cling);
}
