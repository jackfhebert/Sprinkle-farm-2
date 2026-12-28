// Choc Drop: the toys that arrive in levels 41 to 50 (pure, no DOM). toys.js calls in here.
//
//   cold chocolate (a spout with cold: true, or d.cold): thick and slow, and it sticks to slopes.
//   candles / coolers { x0, y0, x1, y1 }: warm it up, or cool it down.
//   soda { x0, x1, y, rise, give }: a tank. Chocolate that lands in it makes the soda rise (rise px for give drops).
//   moulds with float: { sink, give, x0, x1 }: bobs on the soda, sinks as it fills, and a placed fan blows it along.
//   rafts { x0, y0, x1, y1 }: wafers that float: they go up with the soda.
//   bubbles { x, y, r, vx, vy, every, top, hold }: a bubble pipe. Chocolate that touches a bubble rides in it. Tap: pop!
//   belts { x0, y0, x1, y1, speed, flip }: carry chocolate along. Ones that flip turn round when you tap.
import { DT, FLOOR } from './round.js';
import { BREEZE } from './tricks.js';

export const COLD = { drag: 5, grip: 0.12 }, BELT_GRIP = 0.16, ICE = 80; // (how near an ice cube you've placed cools it)

export function setUpFizz(s) {
  s.boats = s.level.moulds.map(() => ({ dx: 0, vx: 0, low: 0 }));
  s.soaked = 0; s.up = 0;
  s.bubbles = []; s.blown = (s.level.bubbles ?? []).map(() => 0.2); s.bubbleId = 0;
}

// ---- Where things are now ----------------------------------------------------------------------------------------------
export const surface = (s) => s.level.soda.y - (s.up ?? 0);
/** A floating mould, bobbing. */
export function afloat(s, m, i, t = s.t) {
  const b = s.boats?.[i] ?? { dx: 0, low: 0 };
  return { ...m, x: m.x + b.dx, y: m.y - (s.up ?? 0) + b.low + Math.sin(t * 2.2) * 3 };
}
/** Whatever's sitting on a raft pushes the soda up too. */
const aboardRafts = (s) => { const q = s.level.soda; return s.drops.filter((d) => !d.wet && d.x > q.x0 && d.x < q.x1 && Math.hypot(d.vx, d.vy) < 400 && d.y > surface(s) - 200).length; };
export const raftNow = (s, r) => ({ x0: r.x0, y0: r.y0 - (s.up ?? 0), x1: r.x1, y1: r.y1 - (s.up ?? 0), w: 14 });
export const beltDir = (s, b) => (b.flip && s.way ? -1 : 1);
export function fizzWalls(s) {
  const L = s.level, out = [];
  for (const b of L.belts ?? []) {
    const n = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), v = b.speed * beltDir(s, b);
    out.push({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, w: 22, belt: [(b.x1 - b.x0) / n * v, (b.y1 - b.y0) / n * v] });
  }
  for (const r of L.rafts ?? []) out.push(raftNow(s, r));
  const q = L.soda; if (q) out.push({ x0: q.x0, y0: q.y - 20 - q.rise, x1: q.x0, y1: FLOOR + 10, w: 14 }, { x0: q.x1, y0: q.y - 20 - q.rise, x1: q.x1, y1: FLOOR + 10, w: 14 });
  return out;
}

// ---- Each step ---------------------------------------------------------------------------------------------------------
const inBox = (q, d) => d.x > q.x0 && d.x < q.x1 && d.y > q.y0 && d.y < q.y1;
/** Before the chocolate moves: boats and bubbles (whoever's aboard goes along). boatsNow: the moulds as they are. */
export function fizzStep(s, mouldsNow) {
  const L = s.level, ds = s.drops;
  if (L.soda) {
    const was = mouldsNow(s, s.t - DT), up = s.up; s.up += Math.min(DT * 60, Math.max(0, Math.min(1, (s.soaked + (L.rafts ? aboardRafts(s) : 0)) / L.soda.give) * L.soda.rise - up));
    L.moulds.forEach((m, i) => {
      if (!m.float) return; const f = m.float, b = s.boats[i], w = was[i], aboard = ds.filter((d) => d.x > w.x && d.x < w.x + w.w && d.y > w.y - 4 && d.y < w.y + w.h);
      const low = Math.min(1, aboard.length / f.give) * f.sink; b.low += Math.max(-DT * 60, Math.min(DT * 60, low - b.low));
      let push = 0; for (const p of s.planks) if (p.kind === 'fan') { const c = Math.cos(p.a), n = Math.sin(p.a), x = w.x + w.w / 2 - p.x, y = w.y + 30 - p.y, along = x * c + y * n; if (along > 0 && along < BREEZE.long * 2.2 && Math.abs(y * c - x * n) < BREEZE.wide * 0.7) push += c * 1100; }
      b.vx = (b.vx + push * DT) * (1 - 0.9 * DT); b.dx += b.vx * DT;
      if (b.dx < f.x0 - m.x || b.dx + m.w > f.x1 - m.x) { b.dx = Math.max(f.x0 - m.x, Math.min(f.x1 - m.x - m.w, b.dx)); b.vx *= -0.2; }
      const now = mouldsNow(s, s.t)[i]; for (const d of aboard) { d.x += now.x - w.x; d.y += now.y - w.y; }
    });
  }
  (L.bubbles ?? []).forEach((q, i) => {
    if (s.t >= s.blown[i]) { s.blown[i] += q.every; s.bubbles.push({ id: s.bubbleId++, x: q.x, y: q.y, r: q.r, q, n: 0 }); }
  });
  for (const b of s.bubbles) {
    const mx = (b.q.vx + Math.sin(s.t * 3 + b.id) * 6) * DT, my = b.q.vy * DT; b.x += mx; b.y += my; b.n = 0;
    for (const d of ds) if (d.in === b.id) { b.n += 1; d.x += mx; d.y += my; }
    if (b.y < b.q.top) burst(s, b);
  }
  s.bubbles = s.bubbles.filter((b) => !b.gone);
}
function burst(s, b) { b.gone = true; for (const d of s.drops) if (d.in === b.id) { d.in = null; d.free = 0.5; d.vx = b.q.vx * 0.4; d.vy = 0; } s.events.push({ type: 'burst', x: b.x, y: b.y, n: b.n }); }
/** Pop the bubble you tapped (or, with no spot, the fullest one highest up). */
export function pop(s, x, y) {
  if (s.phase !== 'pour' || !s.bubbles.length) return false;
  const b = x == null ? s.bubbles.filter((q) => q.n).sort((p, q) => p.y - q.y)[0] : s.bubbles.filter((q) => Math.hypot(q.x - x, q.y - y) < q.r + 26).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
  if (!b) return false; burst(s, b); s.bubbles = s.bubbles.filter((q) => q !== b); return true;
}
/** Each drop, before it moves. */
export function fizzPull(s, d) {
  const L = s.level;
  if (L.candles && d.cold && L.candles.some((q) => inBox(q, d))) { d.cold = false; s.events.push({ type: 'melt', x: d.x, y: d.y }); }
  if (L.coolers && !d.cold && L.coolers.some((q) => inBox(q, d))) d.cold = true;
  if (L.kit?.ice && !d.cold && s.planks.some((p) => p.kind === 'ice' && Math.hypot(p.x - d.x, p.y - d.y) < ICE)) d.cold = true;
  if (d.cold) { d.vx *= 1 - COLD.drag * DT; d.vy *= 1 - COLD.drag * DT; }
  if (L.soda && d.x > L.soda.x0 && d.x < L.soda.x1 && d.y > surface(s) + 4) { // (in the soda: down it drifts)
    if (!d.wet && !L.moulds.some((m, i) => { const q = m.float ? afloat(s, m, i) : m; return d.x > q.x && d.x < q.x + q.w && d.y > q.y && d.y < q.y + q.h; })) { d.wet = true; s.soaked += 1; s.events.push({ type: 'plop', x: d.x, y: surface(s) }); }
    if (d.wet) { d.vx *= 1 - 5 * DT; d.vy *= 1 - 7 * DT; }
  }
  if (d.free > 0) d.free -= DT;
  if (!L.bubbles) return;
  if (d.in == null && !(d.free > 0)) for (const b of s.bubbles) if (b.n < b.q.hold && Math.hypot(d.x - b.x, d.y - b.y) < b.r) { d.in = b.id; b.n += 1; break; }
  if (d.in != null) { // (floating about inside, never past the skin)
    const b = s.bubbles.find((q) => q.id === d.in); if (!b) { d.in = null; return; }
    const dx = b.x - d.x, dy = b.y + b.r * 0.2 - d.y, n = Math.hypot(dx, dy) || 1, out = Math.max(0, n - b.r * 0.72);
    d.vx = d.vx * 0.9 + dx / n * out * 8; d.vy = d.vy * 0.9 + dy / n * out * 8;
  }
}
export const lightness = (d) => (d.in != null ? 0 : 1);
