// The Toybox Coup's adventure levels (windmaps.js): the things only they have.
// Pure rules, no DOM; nest.js calls these. In a map:
//
// toy: the watchers are toys. The marching ones ('worker') run down every few seconds, and can't see till they're wound.
// movers with lift: [y, y, ...]: a button you stand on. Up and down take you from floor to floor. It waits at
//   whichever floor is under you. With swing: [x, y, long, far]: a pendulum: ride on top, or get bumped.
//   With chime: [every, first]: a cuckoo's perch: out for one chime, in for the next.
// birds: [x, y, dir, phase]: cuckoos that pop out at head height on the chime. Duck!
// belts: [x, y, w, speed]: they carry you along.
// spans: things that aren't there until you make them: { kind, shelf: [x, y, w] } or { kind, rope: [x, top, bottom] }.
//   Made by cranks: { kind, key, x, y } (you need that brass key), balls: { kind, x, y, to } (push it along till it
//   drops off the edge and unrolls), or cards: { kind, x, y, w } (land on one with your pogo, and up it flips).
// wool: [x, y, w]: soft floor. You bounce.
import { moverAt } from './nest.js';
import { knockOver } from './nestwet.js';

const TAU = Math.PI * 2;
export const CHIME = 4;        // seconds from one chime to the next
export const LIFT = 7;         // how fast a button goes up
export const BIRD = 0.9, BEAK = 2.3; // how long a cuckoo's out, and how far
export const PUSH = 2.6;       // how fast you can push a ball of yarn
export const BALL = 0.9;       // how big it is
export const FLASH = 9;        // seconds: the plug, the pink flash, and down you go
const WOUND = 5.6, RUNS = 8.4; // a toy goes for this long, out of this long

/** The tiles that aren't there yet: tile -> { kind, as }. */
export function overlay(map) {
  if (!map.spans) return null;
  const over = new Array(map.cols * map.rows).fill(null), put = (c, r, kind, as) => { over[r * map.cols + c] = { kind, as }; };
  for (const { kind, shelf, rope, block } of map.spans) {
    if (block) for (let i = 0; i < block[2] * block[3]; i++) put(block[0] + i % block[2], block[1] + Math.floor(i / block[2]), kind, '.');
    if (shelf) for (let i = 0; i < shelf[2]; i++) put(shelf[0] + i, shelf[1], kind, '=');
    if (rope) for (let r = rope[1]; r < rope[2]; r++) put(rope[0], r, kind, r === rope[1] ? 'T' : '|');
  }
  return over;
}
/** Everything there is to make in a map. */
export const makings = (map) => [...(map.cranks ?? []), ...(map.balls ?? []), ...(map.cards ?? []), ...(map.plates ?? []), ...(map.jars ?? []), ...(map.creases ?? []), ...(map.dryers ?? []), ...(map.twins ?? []), ...(map.tunes ?? []), ...(map.lenses ?? []), ...(map.bells ?? []), ...(map.duet ? [map.duet] : [])];
export function make(s, kind, how = null) {
  if (s.made[kind]) return;
  s.made[kind] = true; s.madeAt[kind] = s.t; s.lost = 0;
  const q = makings(s.map).find((o) => o.kind === kind);
  s.events.push({ type: 'made', kind, how: how ?? (q.to != null ? 'yarn' : s.map.plates ? 'plate' : q.w ? 'card' : 'crank'), x: q.to ?? q.x ?? q.b[0], y: q.y ?? q.b[1] });
}

// ---- Things that move ---------------------------------------------------------------------------------
/** Where the button is: on its way with you, or at the floor under you. */
const liftY = (s, i, m) => (s.me.lift?.i === i ? s.me.lift.y : m.lift.find((y) => s.me.y <= y + 0.2) ?? m.lift.at(-1));
export function windMover(s, i, m, clock) {
  if (m.lift) return { x: m.x, y: liftY(s, i, m) };
  if (m.swing) { const [x, y, long, far] = m.swing, a = far * Math.sin((clock / m.period + (m.phase ?? 0)) * TAU); return { x: x + Math.sin(a) * long, y: y + Math.cos(a) * long }; }
  return { x: m.from[0], y: m.from[1] };
}
/** Is it there to stand on? (A cuckoo's perch comes and goes.) */
export const isOut = (m, clock) => m.chime == null || Math.floor(clock / CHIME + m.chime) % 2 === 0;
/** Standing on a button, and you want to go up or down? */
export function callLift(s, way) {
  const p = s.me, m = s.map.movers[p.on]; if (!m?.lift) return false;
  const at = m.lift.findIndex((y) => Math.abs(y - p.y) < 0.3), to = m.lift[at + way];
  if (at < 0 || to == null) return false;
  Object.assign(p, { lift: { i: p.on, y: p.y, to }, vx: 0, vy: 0, low: false, pogo: false, push: 0 });
  s.events.push({ type: 'liftGo', way });
  return true;
}
export function lifting(s, h) {
  const p = s.me, l = p.lift, d = l.to - l.y, m = s.map.movers[l.i], step = LIFT * h, there = Math.abs(d) <= step, y = there ? l.to : l.y + Math.sign(d) * step;
  Object.assign(p, { y, x: p.x + Math.max(-4 * h, Math.min(4 * h, m.x - p.x)), vx: 0, vy: 0, ground: true, on: l.i });
  p.lift = there ? null : { ...l, y };
  if (there) s.events.push({ type: 'liftIn' });
}
/** The floor's moving: how much further along you get in h seconds. (Not right by a lantern: that's a safe spot.) */
export function beltPush(s, h) { const p = s.me, b = (s.map.belts ?? []).find(([x, y, w]) => p.y === y && p.x > x - 0.2 && p.x < x + w + 0.2); return b && !s.map.lanterns.some(([x, y]) => y === p.y && Math.abs(x + 0.5 - p.x) < 0.8) ? b[3] * h : 0; }
/** Something's in the way: a ball of yarn. Push it, if it wants to go that way. Gives back where you get to. */
export function pushYarn(s, nx, h) {
  const p = s.me;
  for (const [i, b] of (s.map.balls ?? []).entries()) {
    if (s.made[b.kind] || p.y <= b.y - BALL * 1.7 || p.y > b.y + 0.1) continue;
    const x = s.balls[i], gap = BALL + 0.3, side = Math.sign(x - p.x);
    if (Math.abs(nx - x) >= gap || Math.sign(nx - p.x) !== side) continue; // (walking away from it is always fine)
    const way = Math.sign(b.to - b.x);
    if (side !== way || !p.ground) return Math.abs(p.x - x) < gap ? p.x : x - side * gap;
    const to = p.x + side * Math.min(Math.abs(nx - p.x), PUSH * h);
    s.balls[i] = side > 0 ? Math.max(x, to + gap) : Math.min(x, to - gap); p.pushing = 0.2;
    if ((s.balls[i] - b.to) * way >= 0) make(s, b.kind);
    return to;
  }
  return nx;
}
/** Came down on something soft? The speed you go back up with, or 0. */
export function woolly(s, fell, up) { const p = s.me; return fell > 5 && !p.pogo && (s.map.wool ?? []).some(([x, y, w]) => p.y === y && p.x > x && p.x < x + w) ? (up ? 16 : Math.min(8, fell * 0.55)) : 0; }
/** Came down on a card with your pogo? */
export function flip(s) { const p = s.me; for (const c of s.map.cards ?? []) if (!s.made[c.kind] && p.y === c.y && p.x > c.x && p.x < c.x + c.w) { make(s, c.kind); return true; } return false; }

// ---- Everything else --------------------------------------------------------------------------------------
/** Is this toy wound up just now? */
export const wound = (s, a) => !s.map.toy || a.kind !== 'worker' || ['chase', 'dizzy', 'dance', 'gummed'].includes(a.st) || (s.t + a.id * 2.3) % RUNS < WOUND;
/** How far out a cuckoo is: 0 to 1. */
export const birdOut = (s, [, , , phase = 0]) => { const k = ((s.clock + phase) % CHIME) / BIRD; return k < 1 ? Math.min(1, Math.sin(k * Math.PI) * 1.6) : 0; };
export function windStep(s, h) {
  const p = s.me, m = s.map;
  if (m.chimes && Math.floor(s.clock / CHIME) !== Math.floor((s.clock - h) / CHIME)) s.events.push({ type: 'chime' });
  if (p.bubble) return;
  p.pushing = Math.max(0, (p.pushing ?? 0) - h);
  for (const c of m.cranks ?? []) {
    if (s.made[c.kind] || Math.abs(p.x - c.x) > 0.6 || Math.abs(p.y - c.y) > 0.4) continue;
    if (s.keys.find((k) => k.kind === c.key).got) make(s, c.kind); else if (s.t - s.nagged.locked > 4) { s.nagged.locked = s.t; s.events.push({ type: 'noKey', x: c.x, y: c.y }); }
  }
  if (p.lift) return;
  // Out of the way! Pendulums and cuckoos only ever bump you.
  for (const [i, o] of (m.movers ?? []).entries()) {
    if (!o.swing || p.on === i) continue;
    const b = moverAt(s, i), was = moverAt(s, i, s.clock - h);
    if (Math.abs(p.x - b.x) < o.wide / 2 + 0.1 && p.y > b.y + 0.5 && p.y - (p.low ? 0.8 : 1.4) < b.y + 1.1) knockOver(s, Math.sign(b.x - was.x) || 1, 'swing');
  }
  for (const q of m.birds ?? []) {
    const [x, y, dir] = q, k = birdOut(s, q), dx = (p.x - x) * dir;
    if (k > 0.3 && !p.low && dx > -0.2 && dx < BEAK * k + 0.3 && p.y > y - 0.9 && p.y - 1.4 < y - 0.9) knockOver(s, dir, 'cuckoo');
  }
}
