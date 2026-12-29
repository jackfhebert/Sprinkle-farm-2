// The Saltwater Postal Service's adventure levels (seamaps.js): the things
// only they have. Pure rules, no DOM; nest.js calls these. In a map:
//
// tilt: { period, push }: the ship rocks, and slides you about unless you duck (that's holding on).
// soggy: the ladders are slippery, so you slip down when you stop.
// rollers: { pts, every, speed, kind }: barrels (or junk mail) along pts for ever, one every so many
//   seconds. A bump only knocks you over. Land on one and you bounce.
// breath: { period, push }: a whale breathing in and out, which pushes you about in the air.
// gramophones: [x, y, far]: walk up to one, and everybody near enough has to dance.
// slides: water slides, as points. They whoosh you off the end; jump off half-way if you like.
// tubes: { lever, ways } goes one way or the other, by a valve.
// pearls: { lever, pts, door }: that valve sends a pearl along pts, and it opens the door.
// jellies: { from, to, period }: jellyfish to bounce on, going up and down.
// movers with ring: [x, y, wide, high] go round and round. With nose: a sleepy sea dragon: stand on it
//   and it tickles, and she sneezes you up in the air.
// ending: 'party' or 'dawn': what happens once you've got everything to the way out.
import { jarTops } from './nestink.js';
import { alongTrack, atHome, cleared, moverAt, tileAt, trackLong } from './nest.js';

const TAU = Math.PI * 2;
export const RECORD = 9;       // seconds a record plays
export const TICKLE = 0.9, SNEEZE = 19; // how long before she sneezes, and how fast you go up
export const SPLASH = 11;      // how fast a water slide gets
export const PEARL = 11;       // and how fast a pearl rolls
export const ENDING = 9;       // seconds of party (or of dawn)
const OOF = 0.9, SLIP = 0.9;   // after a bump, nothing bumps you for this long; how fast you slip down a wet ladder

/** Which way the ship leans: -1 to 1. */
export const lean = (s) => (s.map.tilt ? Math.sin(s.clock / s.map.tilt.period * TAU) : 0);
/** Breathing out (over 0) or in. */
export const breath = (s) => (s.map.breath ? Math.sin(s.clock / s.map.breath.period * TAU) : 0);
/** Is this geyser blowing just now? (Some never stop.) */
export const blows = (s, [, , , period]) => !period || s.clock % period < period * 0.55;
/** Where a jellyfish is. */
export const jellyAt = (s, j) => { const k = (1 - Math.cos(s.clock / j.period * TAU)) / 2; return [j.from[0] + (j.to[0] - j.from[0]) * k, j.from[1] + (j.to[1] - j.from[1]) * k]; };
/** Everything you can bounce on: the ones that stay put, then the jellyfish. */
export const bouncers = (s) => (s.map.jars ? [...(s.map.beetles ?? []), ...jarTops(s.map)] : s.map.jellies ? [...(s.map.beetles ?? []), ...s.map.jellies.map((j) => jellyAt(s, j))] : s.map.beetles ?? []);
/** The tubes as they are now: each one's points. */
export const tubesNow = (s) => (s.map.tubes ?? []).map((q) => (q.ways ? q.ways[s.levers[q.lever]] : q));

/** Everything that's rolling: [{ x, y, dx, dy, d, kind, n }]. */
export function rollers(s) {
  return (s.map.rollers ?? []).flatMap((r, n) => {
    const L = trackLong(r.pts), out = [];
    for (let d = (s.clock % r.every) * r.speed, k = Math.floor(s.clock / r.every); d < L; d += r.every * r.speed, k--) out.push({ ...alongTrack(r.pts, d), d, kind: r.kind, n: n * 1000 + ((k % 1000) + 1000) % 1000 });
    return out;
  });
}
/** By a lantern (or jumping up and down beside one). */
const holding = ({ me: p, map }) => map.lanterns.some(([x, y]) => Math.abs(p.x - x - 0.5) < 1.2 && p.y <= y + 0.2 && p.y > y - 5);
const steady = (s) => { const p = s.me; return p.oof || p.slide || p.tube || p.swim || p.hang || p.lift || atHome(s) || holding(s); };
/** Bump! It only knocks you over. */
export function knockOver(s, way, kind) {
  const p = s.me;
  if (steady(s)) return;
  Object.assign(p, { oof: OOF, vx: way * 6, vy: -6, cut: true, ground: false, rope: false, pogo: false, low: false, on: null, dir: -way });
  s.events.push({ type: 'tumble', x: p.x, y: p.y, kind });
}
function bump(s) {
  const p = s.me;
  if (steady(s)) return;
  for (const b of rollers(s)) {
    if (Math.abs(p.x - b.x) > 0.72 || p.y < b.y - 1 || p.y - (p.low ? 0.8 : 1.4) > b.y - 0.1) continue;
    if (p.vy > 1 && p.y < b.y - 0.5) { p.vy = p.was.up ? -14 : -9; p.cut = true; p.ground = false; p.pogo = false; s.events.push({ type: 'hopOn', x: b.x, y: b.y, kind: b.kind }); return; }
    const way = Math.abs(b.dx) > 0.3 ? Math.sign(b.dx) : Math.sign(p.x - b.x) || 1;
    knockOver(s, way, b.kind);
    return;
  }
}

// ---- Water slides (part of moving about, so the robot does them too) ------------------------------------
/** Walked on to the top of one? */
export function ontoSlide(s, side) {
  const p = s.me, i = (s.map.slides ?? []).findIndex(([[x, y], [x1]]) => side === Math.sign(x1 - x) && Math.abs(p.x - x) < 0.35 && Math.abs(p.y - y) < 0.1);
  if (i < 0) return false;
  on(s, i, 0, 3);
  return true;
}
function on(s, i, d, v) { Object.assign(s.me, { slide: { i, d, v }, pogo: false, low: false, ground: false, on: null, push: 0, rope: false }); s.events.push({ type: 'slide', i }); }
/** Fell on to one, on the way down to ny? */
export function landOnSlide(s, ny) {
  const p = s.me;
  for (const [i, pts] of (s.map.slides ?? []).entries()) for (let j = 1; j < pts.length; j++) {
    const a = pts[j - 1], b = pts[j], k = (p.x - a[0]) / (b[0] - a[0]); if (!(k >= 0 && k <= 1)) continue;
    const y = a[1] + (b[1] - a[1]) * k;
    if (p.y <= y + 0.12 && ny >= y - 0.001 && cleared(s, p.x, y - 0.1)) { let d = 0; for (let n = 1; n < j; n++) d += Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]); on(s, i, d + Math.hypot(b[0] - a[0], b[1] - a[1]) * k, 4); return true; }
  }
  return false;
}
export function sliding(s, jump, h) {
  const p = s.me, l = p.slide, pts = s.map.slides[l.i], L = trackLong(pts), v = Math.min(SPLASH, l.v + 9 * h), d = Math.min(L, l.d + v * h), q = alongTrack(pts, d);
  Object.assign(p, { x: q.x, y: q.y, vx: 0, vy: 0, dir: Math.sign(q.dx) || p.dir });
  p.slide = { i: l.i, d, v };
  const off = jump && cleared(s, p.x, p.y - 0.1);
  if (d < L && !off) return;
  Object.assign(p, { slide: null, push: q.dx * v, vx: q.dx * v, vy: off ? -11.8 : q.dy * v, cut: true, ground: false });
  s.events.push({ type: 'whee', x: p.x, y: p.y });
}
/** Standing on a sleepy nose. */
export function tickle(s, h) {
  const p = s.me, m = p.on == null ? null : s.map.movers[p.on];
  if (!m?.nose) { if (p.ground) p.tickle = 0; return; }
  p.tickle = (p.tickle ?? 0) + h;
  if (p.tickle < TICKLE) return;
  const { x, y } = moverAt(s, p.on);
  Object.assign(p, { tickle: 0, vy: -SNEEZE, cut: true, ground: false, on: null, pogo: false, low: false });
  s.events.push({ type: 'achoo', x, y });
}

// ---- Everything else --------------------------------------------------------------------------------------
/** A valve's been turned: off goes a pearl, unless its door is open already. */
export function valve(s, kind) {
  for (const q of s.map.pearls ?? []) if (q.lever === kind && !s.doors.find((d) => d.kind === q.door).open && s.rolling[q.door] == null) { s.rolling[q.door] = 0; s.events.push({ type: 'pearl', door: q.door }); }
}
/** One step of all that. keys: what's held. */
export function wetStep(s, keys, h) {
  const p = s.me, m = s.map;
  for (const q of m.pearls ?? []) {
    if (s.rolling[q.door] == null) continue;
    s.rolling[q.door] += PEARL * h;
    if (s.rolling[q.door] < trackLong(q.pts)) continue;
    delete s.rolling[q.door];
    const d = s.doors.find((o) => o.kind === q.door); d.open = true; s.lost = 0;
    s.events.push({ type: 'pearlIn', kind: q.door, x: d.x + 0.5, y: d.y + d.high });
  }
  (m.gramophones ?? []).forEach(([x, y, far], i) => {
    s.records[i] = Math.max(-3, (s.records[i] ?? -3) - h);
    if (p.bubble || s.records[i] > -3 || Math.abs(p.x - x) > 0.8 || Math.abs(p.y - y) > 0.5) return;
    s.records[i] = RECORD;
    for (const a of s.ants) if (Math.hypot(a.x - x, a.y - y) < far) Object.assign(a, { st: 'dance', t: RECORD, see: 0 });
    s.events.push({ type: 'music', x, y });
  });
  if (m.clerk && !s.met && !p.bubble && Math.abs(p.x - m.clerk[0]) < 3 && Math.abs(p.y - m.clerk[1]) < 1) { s.met = true; s.events.push({ type: 'clerk', x: m.clerk[0], y: m.clerk[1] }); }
  if (p.bubble) return;
  // Pushed about by the sea, the wind, or a whale. (Never through a wall.)
  // (nor when he's by a lantern: that's something to hold on to)
  const push = holding(s) || p.slide || p.tube || p.hang || p.rope || p.swim ? 0 : p.ground ? (p.low ? 0 : lean(s) * (m.tilt?.push ?? 0)) : breath(s) * (m.breath?.push ?? 0);
  if (push && cleared(s, p.x + push * h, p.y - 0.01)) p.x += push * h;
  if (m.soggy && p.rope && !keys.up && !keys.down && '|T'.includes(tileAt(s, p.x, p.y + 0.3))) p.y += SLIP * h;
  p.oof = Math.max(0, (p.oof ?? 0) - h);
  if (m.rollers) bump(s);
}
