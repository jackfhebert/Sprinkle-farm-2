// Sugar Ants, Candy Rings (pure, no DOM): a little planet with rings that
// slowly turn. Towers ride the rings; the ants' lanes run between them and
// stay put, with a candy bridge wherever they cross a ring. Everything is
// measured in board px around the middle of the board.

const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const PLANET = 50;           // the planet's radius
export const SPAN = 280;            // from the middle to the edge of everything
export const RING_HALF = 25;        // half a ring's width
export const LANES = [82, 166, 250]; // the lanes, inside to outside
/** The rings: how far out, how many places for towers, and how fast they turn (radians a second; below 0: the other way). */
export const RINGS = [{ r: 124, n: 11, speed: 0.17 }, { r: 208, n: 18, speed: -0.1 }];

const at = (s, r, a) => ({ x: s.W / 2 + Math.cos(a) * r, y: s.H / 2 + Math.sin(a) * r });
/** The way in from an anthill: [lane, from, to] in degrees, outside to inside, then up onto the planet. */
export function wayIn(s, legs) {
  const out = [];
  for (const [lane, from, to] of legs) {
    const n = Math.max(1, Math.round(Math.abs(to - from) / 6));
    for (let i = 0; i <= n; i++) out.push(at(s, LANES[lane], (from + (to - from) * i / n) * DEG));
  }
  out.push({ x: s.W / 2, y: s.H / 2 });
  return out;
}
/** Where a way in crosses the rings: [{ ring, a }] (a in radians). */
export const bridgesOf = (legs) => legs.slice(1).map(([lane, from]) => ({ ring: lane, a: from * DEG }));
export const newRings = () => RINGS.map((o) => ({ ...o, a: 0, v: o.speed }));
/** Place i on ring q, right now. */
export const seat = (s, q, i) => at(s, s.rings[q].r, s.rings[q].a + (i / s.rings[q].n) * TAU);
/** Turn the rings (each eases up to its speed, so a flip is a swing and not a jerk). */
export function turnRings(s, h) {
  for (const o of s.rings) { o.v += (o.speed - o.v) * Math.min(1, h * 2.5); o.a = (o.a + o.v * h) % TAU; }
  for (const t of s.towers) Object.assign(t, seat(s, t.r, t.c));
}
/** How high something walking here is: over a bridge, or up on the planet. */
export function heightAt(s, x, y) {
  const d = Math.hypot(x - s.W / 2, y - s.H / 2);
  if (d < PLANET) return Math.sqrt(PLANET * PLANET - d * d);
  const o = RINGS.find((q) => Math.abs(d - q.r) < RING_HALF + 8);
  return o ? Math.cos(((d - o.r) / (RING_HALF + 8)) * Math.PI / 2) * 30 : 0;
}

/** The view: looking down at a slant, so the rings are ovals. */
export function makeOrbit(s, W, H, pad) {
  const room = H - pad.top - pad.bottom, flat = Math.min(0.88, Math.max(0.7, room / W)), up = Math.sqrt(1 - flat * flat);
  const k = Math.min((W - 10) / 2 / SPAN, room / (2 * SPAN * flat + 40));
  const cx = W / 2, cy = pad.top + room / 2 + 12 * k;
  return {
    k, cx, cy, flat, up, amount: 1, cos: flat,
    project: (x, y, h = 0) => ({ x: cx + (x - s.W / 2) * k, y: cy + ((y - s.H / 2) * flat - h * up) * k, f: k }),
    unproject: (sx, sy) => ({ x: s.W / 2 + (sx - cx) / k, y: s.H / 2 + (sy - cy) / k / flat }),
  };
}
