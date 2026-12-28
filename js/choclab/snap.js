// Choc Drop: the toys that arrive in levels 51 to 60 (pure, no DOM). toys.js calls in here.
//
//   dominoes { x, y, n, gap, h, door: { x0, y0, x1, y1 } }: wafers in a row on a shelf (dir -1: they fall left).
//     Chocolate on the first knocks them all down, and the last one opens the door.
//   bridges { x0, y0, x1, y1, sag, give, max }: liquorice. It sags with what's on it, and past max one end lets go.
//   a spout with bag: { len, amp, period, late }: a bag of chocolate swinging on a string. Tap to snip it.
//   hung { x, y, len }: a wafer on two strings. Snip one, and that end drops.
//   a spout with pops: true: popping candy. A moment after it lands: BANG, and whatever's near goes flying.
import { DT, DROP_R } from './round.js';

export const FALL = 0.16, SEGS = 10, HANG = 0.46, BANG = { fuse: 1, r: 95, push: 620, crack: 150 };
const TAU = Math.PI * 2;

export function setUpSnap(s) {
  const L = s.level;
  s.toppled = (L.dominoes ?? []).map(() => 0);
  s.sagging = (L.bridges ?? []).map(() => ({ load: 0, at: 0.5, off: 0 }));
  s.cut = L.spouts.map(() => 0);
  s.hang = (L.hung ?? []).map(() => ({ side: 0, k: 0 }));
}

// ---- Where things are now ----------------------------------------------------------------------------------------------
/** Domino number i: from its foot to its top. */
export function dominoNow(q, k, i) {
  const dir = q.dir ?? 1, lean = Math.max(0, Math.min(1, (k - i * FALL) / (FALL * 1.8))) * (i === q.n - 1 ? 1.5 : 1.12), x = q.x + dir * i * q.gap;
  return [x, q.y, x + dir * Math.sin(lean) * q.h, q.y - Math.cos(lean) * q.h];
}
/** How far down the last domino is, 0 to 1 (it opens the door). */
export const doorOpen = (q, k) => Math.max(0, Math.min(1, (k - (q.n - 1) * FALL - FALL * 1.2) / 0.4));
export const doorNow = (q, k) => { const d = q.door, o = doorOpen(q, k); return { x0: d.x0, y0: d.y0, x1: d.x1 + (d.x0 - d.x1) * o, y1: d.y1 + (d.y0 - d.y1) * o }; };
/** The bridge, as a line of points: sagging most where the weight is; hanging from its left end once it's let go. */
export function bridgeNow(q, st) {
  const pts = [], low = Math.min(1.2, st.load / q.give) * q.sag, c = Math.max(0.2, Math.min(0.8, st.at)), n = Math.hypot(q.x1 - q.x0, q.y1 - q.y0), swing = Math.min(1, st.off) ** 2;
  for (let i = 0; i <= SEGS; i++) {
    const k = i / SEGS, dip = k < c ? 1 - (1 - k / c) ** 2 : 1 - ((k - c) / (1 - c)) ** 2, x = q.x0 + (q.x1 - q.x0) * k, y = q.y0 + (q.y1 - q.y0) * k + dip * low;
    const a = Math.atan2(q.y1 - q.y0, q.x1 - q.x0) * (1 - swing) + Math.PI / 2 * swing, r = n * k; // (hanging)
    pts.push(swing > 0 ? [x * (1 - swing) + (q.x0 + Math.cos(a) * r) * swing, y * (1 - swing) + (q.y0 + Math.sin(a) * r) * swing] : [x, y]);
  }
  return pts;
}
/** A bag on its string. */
export function bagNow(sp, t) { const b = sp.bag, a = b.amp * Math.cos(t * TAU / b.period + (b.at ?? 0)), w = -b.amp * TAU / b.period * Math.sin(t * TAU / b.period + (b.at ?? 0)); return { x: sp.x + Math.sin(a) * b.len, y: Math.cos(a) * b.len, a, vx: Math.cos(a) * b.len * w, vy: -Math.sin(a) * b.len * w }; }
export function hungNow(q, st) {
  const a = st.side * HANG * st.k * (2 - st.k), hold = q.x - st.side * q.len / 2; // (it turns about the end that's still tied)
  if (!st.side) return [q.x - q.len / 2, q.y, q.x + q.len / 2, q.y];
  const far = [hold + st.side * Math.cos(a) * q.len, q.y + Math.abs(Math.sin(a)) * q.len]; return st.side > 0 ? [hold, q.y, ...far] : [...far, hold, q.y];
}
export function snapWalls(s) {
  const L = s.level, out = [], put = ([x0, y0, x1, y1], w, more) => out.push({ x0, y0, x1, y1, w, ...more });
  (L.dominoes ?? []).forEach((q, i) => { const k = s.toppled?.[i] ?? 0; for (let j = 0; j < q.n; j++) put(dominoNow(q, k, j), 12, j === 0 && k === 0 ? { domino: i } : {}); if (doorOpen(q, k) < 1) out.push({ ...doorNow(q, k), w: 16 }); });
  (L.bridges ?? []).forEach((q, i) => { const p = bridgeNow(q, s.sagging?.[i] ?? { load: 0, at: 0.5, off: 0 }); for (let j = 0; j < SEGS; j++) put([...p[j], ...p[j + 1]], 12); });
  (L.hung ?? []).forEach((q, i) => put(hungNow(q, s.hang?.[i] ?? { side: 0, k: 0 }), 14));
  return out;
}

// ---- Tapping -----------------------------------------------------------------------------------------------------------
/** Every string there is to snip: { x, y0, y1, do }. The numbers on the keys go in this order. */
export function strings(s) {
  const out = [];
  s.level.spouts.forEach((sp, i) => { if (sp.bag && !s.cut[i]) { const b = bagNow(sp, s.phase === 'build' ? 0 : s.t); out.push({ x0: sp.x, y0: 0, x1: b.x, y1: b.y, bag: i }); } });
  (s.level.hung ?? []).forEach((q, i) => { if (!s.hang[i].side) for (const side of [-1, 1]) { const x = q.x + side * (q.len / 2 - 8); out.push({ x0: x, y0: 0, x1: x, y1: q.y, hung: i, side }); } });
  return out;
}
/** Snip the string nearest a tap, or string number n (by key). */
export function snip(s, x, y, n = 0) {
  if (s.phase !== 'pour') return false; const all = strings(s); let q = all[n];
  if (x != null) { const far = (r) => { const ex = r.x1 - r.x0, ey = r.y1 - r.y0, k = Math.max(0, Math.min(1, ((x - r.x0) * ex + (y - r.y0) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(x - r.x0 - ex * k, y - r.y0 - ey * k); }; q = all.map((r) => [far(r), r]).filter(([d]) => d < 90).sort((a, b) => a[0] - b[0])[0]?.[1]; }
  if (!q) return false;
  if (q.bag != null) s.cut[q.bag] = s.t; else s.hang[q.hung].side = q.side;
  s.events.push({ type: 'snip', x: q.x1, y: q.y1 }); return true;
}

// ---- Each step ---------------------------------------------------------------------------------------------------------
/** How many should be out of a bag by now: none, or the lot. (It's not tied very well: in the end it drops by itself.) */
export function outOfBag(s, sp, i) { if (!s.cut[i] && s.t >= (sp.bag.late ?? 12)) { s.cut[i] = s.t; s.events.push({ type: 'snip', x: sp.x, y: 60 }); } return s.cut[i] ? sp.n : 0; }
/** Where drop number j starts, in the bag. */
export function inBag(s, sp, i, j) { const b = bagNow(sp, s.cut[i]), r = Math.sqrt(j) * DROP_R * 1.15, a = j * 2.4; return { x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r, vx: b.vx, vy: b.vy, air: 0.3 }; }
export function snapStep(s) {
  const L = s.level, ds = s.drops;
  (L.dominoes ?? []).forEach((q, i) => { if (s.toppled[i] > 0) { const was = doorOpen(q, s.toppled[i]); s.toppled[i] += DT; if (was === 0 && doorOpen(q, s.toppled[i]) > 0) s.events.push({ type: 'gate', x: q.door.x0, y: q.door.y0 }); } });
  (L.bridges ?? []).forEach((q, i) => {
    const st = s.sagging[i]; if (st.off) { st.off = Math.min(1, st.off + DT / 0.5); return; }
    const p = bridgeNow(q, st), yAt = (x) => { const k = (x - q.x0) / (q.x1 - q.x0) * SEGS, j = Math.max(0, Math.min(SEGS - 1, Math.floor(k))); return p[j][1] + (p[j + 1][1] - p[j][1]) * (k - j); };
    let n = 0, sum = 0; for (const d of ds) if (d.x > q.x0 && d.x < q.x1) { const up = yAt(d.x) - d.y; if (up > 0 && up < 90 && Math.abs(d.vy) < 500) { n += 1; sum += (d.x - q.x0) / (q.x1 - q.x0); } }
    st.load += (n - st.load) * DT * 4; if (n) st.at += (sum / n - st.at) * DT * 3;
    if (q.max && st.load > q.max) { st.off = 1e-6; s.events.push({ type: 'unhook', x: q.x1, y: q.y1 }); }
  });
  for (const st of s.hang) if (st.side) st.k = Math.min(1, st.k + DT / 0.45);
  for (const d of ds) if (d.fuse > 0 && (d.fuse -= DT) <= 0) bang(s, d);
}
function bang(s, d) {
  const L = s.level; d.gone = true; s.events.push({ type: 'bang', x: d.x, y: d.y });
  for (const o of s.drops) { const dx = o.x - d.x, dy = o.y - d.y, n = Math.hypot(dx, dy); if (o === d || n > BANG.r) continue; const k = BANG.push * (1 - n / BANG.r * 0.6); o.vx += dx / (n || 1) * k; o.vy += dy / (n || 1) * k - 160; o.air = 0.12; if (o.pops && !(o.fuse > 0.12)) o.fuse = 0.12; }
  (L.biscuits ?? []).forEach((b, i) => { const ex = b.x1 - b.x0, ey = b.y1 - b.y0, k = Math.max(0, Math.min(1, ((d.x - b.x0) * ex + (d.y - b.y0) * ey) / (ex * ex + ey * ey))); if (s.hp[i] > 0 && Math.hypot(b.x0 + ex * k - d.x, b.y0 + ey * k - d.y) < BANG.r) { s.hp[i] -= BANG.crack; if (s.hp[i] <= 0) s.events.push({ type: 'crumble', i, x: b.x0, y: b.y0 }); } });
}
/** Chocolate's touching these: the first domino? Popping candy that's landed? */
export function snapTouch(s, touching) {
  for (const [d, w] of touching) { if (w.domino != null && !s.toppled[w.domino]) { s.toppled[w.domino] = 1e-6; s.events.push({ type: 'topple', x: d.x, y: d.y }); } if (d.pops && !d.fuse) d.fuse = BANG.fuse; }
}
