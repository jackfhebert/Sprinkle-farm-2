// Sugar Ants: boards that aren't a plain grid of squares with a square-cornered path (pure, no DOM).
//
//   curvy: true   square tiles, but the path swoops: a smooth line through the level's corners.
//                 Any tile it runs over is path.
//   bendy: true   an ordinary path (the very same tiles), with its corners rounded off.
//   hex: true     a honeycomb. Every tile has six neighbours, and every other row sits half a tile along.
//                 (On its side, for a phone, it's every other column.) The path goes from comb to comb.
//
// A tile is still [col, row] everywhere. mid() says where one is, and cellIn() which one is under a point.
import { TILE } from './round.js';

export const ROW = Math.sqrt(3) / 2;           // how far apart a honeycomb's rows are (in tiles)
export const TALL = 2 / Math.sqrt(3);          // how tall a comb is
const LEAN = TALL - ROW, STEP = 10, WIDE = 0.68; // (px between a curve's points; how near its line is path, in tiles)

/** Which rows of a honeycomb sit half a tile along, once it's been mirrored. */
export const shiftOf = ({ flipX, flipY, down }) => 1 ^ (flipX ? 1 : 0) ^ (flipY && down % 2 === 0 ? 1 : 0);
/** How big a honeycomb is: [w, h] in px. */
export const combSize = (cols, rows, tall) => { const [a, b] = tall ? [rows, cols] : [cols, rows], wh = [(a + 0.5) * TILE, (b * ROW + LEAN) * TILE]; return tall ? wh.reverse() : wh; };
/** The middle of a tile. comb: { shift, tall }, or null for squares. */
export function middle(comb, c, r) {
  if (!comb) return { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE };
  const [a, b] = comb.tall ? [r, c] : [c, r], along = (a + 0.5 + (((b % 2) + 2) % 2 === comb.shift ? 0.5 : 0)) * TILE, over = (b * ROW + TALL / 2) * TILE;
  return comb.tall ? { x: over, y: along } : { x: along, y: over };
}
export const mid = (s, c, r) => middle(s.comb, c, r);
/** The tile under a point. */
export function cellIn(s, x, y) {
  if (!s.comb) return [Math.floor(x / TILE), Math.floor(y / TILE)];
  const [a, b] = s.comb.tall ? [y, x] : [x, y], r0 = Math.floor(b / TILE / ROW); let best = [-1, -1], near = Infinity;
  for (let q = r0 - 1; q <= r0 + 1; q++) for (let p = Math.floor(a / TILE) - 1; p <= a / TILE + 1; p++) {
    const cell = s.comb.tall ? [q, p] : [p, q], m = middle(s.comb, ...cell), d = Math.hypot(m.x - x, m.y - y); if (d < near) { near = d; best = cell; }
  }
  return best;
}
/** Everybody next door: four ways on squares, six on a honeycomb (always in the same turning order). */
export function around(s, c, r) {
  if (!s.comb) return [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => [c + x, r + y]);
  const p = middle(s.comb, c, r), turn = s.comb.tall ? Math.PI / 6 : 0;
  return Array.from({ length: 6 }, (_, i) => cellIn(s, p.x + Math.cos(turn + i * Math.PI / 3) * TILE, p.y + Math.sin(turn + i * Math.PI / 3) * TILE));
}

// ---- Paths ---------------------------------------------------------------------------------------------
/** A honeycomb path: every comb from corner to corner, as straight as it goes. (As the level's drawn: odd rows along.) */
export function combWalk(points) {
  const comb = { shift: 1, tall: false }, out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = middle(comb, ...points[i - 1]), b = middle(comb, ...points[i]), n = Math.round(Math.max(Math.abs(b.y - a.y) / ROW, Math.abs(b.x - a.x) / 1, Math.hypot(b.x - a.x, b.y - a.y)) / TILE) * 4;
    for (let k = 1; k <= n; k++) { const cell = cellIn({ comb }, a.x + (b.x - a.x) * k / n + 0.01, a.y + (b.y - a.y) * k / n + 0.01); if (cell.join() !== out.at(-1).join()) out.push(cell); }
  }
  return out;
}
/** A smooth line through these points: { x, y } about every 10px. */
export function swoop(pts) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c.x - b.x, c.y - b.y) / STEP));
    // (centripetal, so it never loops back on itself at a tight corner)
    const gap = (p, q) => Math.max(1e-3, Math.hypot(q.x - p.x, q.y - p.y) ** 0.5), t0 = 0, t1 = t0 + (i ? gap(a, b) : gap(b, c)), t2 = t1 + gap(b, c), t3 = t2 + (i < pts.length - 2 ? gap(c, d) : gap(b, c));
    const p0 = i ? a : { x: 2 * b.x - c.x, y: 2 * b.y - c.y }, p3 = i < pts.length - 2 ? d : { x: 2 * c.x - b.x, y: 2 * c.y - b.y };
    const mix = (p, q, u, v, t) => ({ x: (p.x * (v - t) + q.x * (t - u)) / (v - u), y: (p.y * (v - t) + q.y * (t - u)) / (v - u) });
    for (let k = 1; k <= n; k++) { const t = t1 + (t2 - t1) * k / n, A = mix(p0, b, t0, t1, t), B = mix(b, c, t1, t2, t), C = mix(c, p3, t2, t3, t); out.push(mix(mix(A, B, t0, t2, t), mix(B, C, t1, t3, t), t1, t2, t)); }
  }
  return out;
}
/** Round off a square-cornered line. */
export function rounded(pts, r = 0.85 * TILE) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1], p = Math.hypot(b.x - a.x, b.y - a.y), q = Math.hypot(c.x - b.x, c.y - b.y), k = Math.min(r, p / 2, q / 2); if (!k) continue;
    const from = { x: b.x + (a.x - b.x) * k / p, y: b.y + (a.y - b.y) * k / p }, to = { x: b.x + (c.x - b.x) * k / q, y: b.y + (c.y - b.y) * k / q };
    for (let n = 0; n <= 7; n++) { const t = n / 7, u = 1 - t, d = u * u + 2 * u * t * Math.SQRT1_2 + t * t; out.push({ x: (u * u * from.x + 2 * u * t * Math.SQRT1_2 * b.x + t * t * to.x) / d, y: (u * u * from.y + 2 * u * t * Math.SQRT1_2 * b.y + t * t * to.y) / d }); } // (a quarter of a circle)
  }
  out.push(pts.at(-1)); return out;
}
/** The square tiles a line runs over, in the order it gets to them. */
export function under(points, cols, rows) {
  const first = new Map();
  for (const [i, p] of points.entries()) {
    const n = points[i + 1] ?? p; // (it may just nip a corner between two points)
    for (let q = 1; q < 6; q++) { const c = Math.floor((p.x + (n.x - p.x) * q / 6) / TILE), r = Math.floor((p.y + (n.y - p.y) * q / 6) / TILE), k = `${c},${r}`; if (!first.has(k)) first.set(k, { i, c, r }); }
    const c0 = Math.floor(p.x / TILE), r0 = Math.floor(p.y / TILE);
    for (let c = Math.max(0, c0 - 1); c <= Math.min(cols - 1, c0 + 1); c++) for (let r = Math.max(0, r0 - 1); r <= Math.min(rows - 1, r0 + 1); r++) {
      const k = `${c},${r}`; if (!first.has(k) && ((c === c0 && r === r0) || Math.hypot((c + 0.5) * TILE - p.x, (r + 0.5) * TILE - p.y) < WIDE * TILE)) first.set(k, { i, c, r });
    }
  }
  return [...first.values()].sort((a, b) => a.i - b.i).map(({ c, r }) => [c, r]);
}
