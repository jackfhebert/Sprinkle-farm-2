// The Backwards Harvest's adventure levels (dreammaps.js): the things only they have.
// Pure rules, no DOM; nest.js calls these. In a map:
//
// nap: it's the middle of the night, and everybody's sleepwalking.
// jars: here they're squashed apples. Jump on one and it UN-squashes, into a ladder of apples (a span with a rope).
// twins: { kind, a: [x, y], b: [x, y] }: two buttons, and only one of you. But your Echo Twin does whatever you did
//   three seconds ago: stand on one, then run and stand on the other.
// movers with sink: a marshmallow. Stand on it and down it goes, ever so slowly, as far as that. Get off, and up it pops.
// clocks: [x, y, to]: a music box (1) sends the whole chimney to sleep, an alarm clock (0) wakes it up. Asleep, the
//   moonbeams (vents) lift you and the clouds (swaps with a 1) hold you. Awake, the biscuits (swaps with a 0) do.
// tunes: { kind, x, y, stones: [[x, y], ...] }: singing stones. Touch them from low to high, and something opens.
import { make } from './nestwind.js';

export const LATE = 3;                       // how far behind you your twin is (seconds)
export const SINK = 2.2;                     // how fast a marshmallow goes down
const NEAR = 0.75;

/** Where your twin is: { x, y, dir, ground, vx }, or null if there isn't one yet. */
export const twinAt = (s) => { const q = s.steps?.[0]; return q && s.t - q.t >= LATE - 0.1 ? q : null; };
const on = (p, [x, y]) => Boolean(p?.ground) && Math.abs(p.x - x) < NEAR && Math.abs(p.y - y) < 0.1;
/** Which of these two buttons are down just now? */
export const pressed = (s, q) => [q.a, q.b].map((at) => (on(s.me, at) ? 'me' : on(twinAt(s), at) ? 'twin' : null));
function echo(s) {
  const p = s.me; if (p.bubble) { s.steps = []; return; }
  (s.steps ??= []).push({ t: s.t, x: p.x, y: p.y, dir: p.dir, ground: p.ground, vx: p.vx, low: p.low, gait: p.gait, rope: p.rope });
  while (s.steps.length && s.t - s.steps[0].t > LATE) s.steps.shift();
  for (const q of s.map.twins) {
    if (s.made[q.kind]) continue; const down = pressed(s, q), n = down.filter(Boolean).length;
    if (n === 2) { make(s, q.kind, 'twin'); continue; }
    s.pads ??= {}; if (n && !s.pads[q.kind]) s.events.push({ type: 'pad', x: s.me.x, y: s.me.y }); s.pads[q.kind] = n;
  }
}
/** Standing on a marshmallow? Down you go. (Part of moving about, so the robot does it too.) */
export function sinking(s, h) {
  const p = s.me, m = p.on == null ? null : s.map.movers[p.on];
  if (!m?.sink) { p.sink = null; return; }
  const was = p.sink?.i === p.on ? p.sink.d : 0; if (!was) s.events.push({ type: 'squish' });
  p.sink = { i: p.on, d: Math.min(m.sink, was + SINK * h) };
}
/** Where a marshmallow's top is. */
export const marshAt = (s, i, m) => ({ x: m.from[0], y: m.from[1] + (s.me.sink?.i === i ? s.me.sink.d : 0) });
/** By a music box or an alarm clock? p.odd: everybody's asleep. */
export function windUp(s) {
  const p = s.me; if (!p.ground) return;
  for (const [x, y, to] of s.map.clocks) if (Math.abs(p.x - x - 0.5) < 0.5 && p.y === y && Boolean(p.odd) !== Boolean(to)) { p.odd = Boolean(to); s.events.push({ type: to ? 'lullaby' : 'alarm', x: x + 0.5, y }); }
}
/** Touching a singing stone? */
function sing(s) {
  const p = s.me; if (p.bubble) return; s.tune ??= {}; let any = null;
  for (const q of s.map.tunes) q.stones.forEach(([x, y], i) => {
    if (Math.abs(p.x - x) > 0.7 || Math.abs(p.y - y) > 0.6) return; any = `${q.kind}${i}`;
    if (s.singing === any || s.made[q.kind]) return;
    const n = s.tune[q.kind] ?? 0, right = i === n || i < n; // (humming one you've done already is fine)
    s.tune[q.kind] = right ? Math.max(n, i + 1) : i === 0 ? 1 : 0; s.sang = { kind: q.kind, i, t: s.t };
    s.events.push({ type: 'note', x, y, i, right, n: s.tune[q.kind], of: q.stones.length }); if (s.tune[q.kind] === q.stones.length) make(s, q.kind, 'tune');
  });
  s.singing = any;
}
export function napStep(s, h) {
  if (s.map.twins) echo(s);
  if (s.map.tunes) sing(s);
  (s.dips ??= []); (s.map.movers ?? []).forEach((m, i) => { if (m.sink) { const to = s.me.sink?.i === i ? s.me.sink.d : 0, was = s.dips[i] ?? 0; s.dips[i] = to >= was ? to : Math.max(to, was - 12 * h); } });
}
